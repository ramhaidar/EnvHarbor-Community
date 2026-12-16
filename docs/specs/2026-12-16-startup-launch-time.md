# Startup Launch Time Optimization — Specification

**Status:** Drafted 2026-12-16 from measured evidence on the community build `4.21.2` (Electron 45.7.0), Windows 11 x64, 8 logical cores. Plan: `docs/plans/2026-12-16-startup-launch-time.md`.

**Owner decision (2026-12-16):** the single-file portable executable is retired; the portable distribution is the extractable ZIP. Requirements R1–R3, goal G2 and the corresponding single-file success criterion below are superseded (not implemented); see the plan Task 2 decision.

## 1. Problem

Opening the portable EnvHarbor takes several seconds before the GUI appears. The user target is a visible, usable main window within about one second ("berasa snappy").

## 2. Measured baseline (2026-12-16)

Both artifacts shipped in `release-community/` were launched on the same machine, sampling process CPU from `Win32_Process`/`Get-Process`:

| Artifact | Time to visible main window | Notes |
|---|---|---|
| `EnvHarbor-Community-Portable-4.21.2.exe` (single-file NSIS portable) | 7480 ms, 7442 ms (two runs) | Launcher stub consumed 13.8–14.0 CPU-seconds before the app existed |
| Extracted app started directly with the ZIP portable marker (`EnvHarbor.exe` + `EnvHarbor-Community-Portable.json`) | 1967 ms | No extraction step |

Why the single-file portable is slow: `app-builder-lib`'s `portable.nsi` template unconditionally runs `RMDir /r $INSTDIR` and `File /r` into `%TEMP%\<unpackDirName>` on every launch, then deletes it after the app exits. Every start therefore decompresses and writes the full 623 MB unpacked application (175 MB compressed) before `EnvHarbor.exe` starts. This is not configurable in electron-builder's `portable` target: `unpackDirName`, `useZip` and `splashImage` all keep the per-launch extraction, and the generic `nsis.script` option is ignored for the portable target (`NsisTarget.js` always reads `portable.nsi`).

The remaining application boot path was measured and then reduced. First traced breakdown (env-gated `FLYENV_STARTUP_TRACE`, 2026-12-16, rebuilt community app extracted at `D:\tmp\eh-run`): Electron/Node boot to main module start ~230 ms, dynamic import of the `Launcher` chunk and its module graph ~895 ms, Electron `ready` ~25 ms, `Application.init()` ~190–225 ms (Windows privilege snapshot await 144–161 ms), window creation + `loadFile` call ~46 ms, `loadFile` → `ready-to-show` (renderer bundle load) ~305–367 ms, `APP-Ready-To-Show` → renderer mounted ~243 ms; visible window 1.6–1.8 s. Changes that closed the gap: plugin scan moved off the blocking path (`refreshPluginsAtStartup()` + `APP-Update-Global-Server` hot sync, measured neutral), Node compile cache enabled before the dynamic entry import (`module.enableCompileCache()` in `src/main/index.ts` under the resolved `userData` folder; main graph import 895 → ~150 ms on subsequent launches), `date-fns` removed from `AppLog` (local timestamp formatter), `axios` made lazy in `PluginManager`, and the Windows privilege snapshot deferred past window creation (renderer requests a fresh snapshot over IPC after mount; startup publish still happens). Final traced runs: main graph import 152–156 ms, constructor ~30–50 ms, `init()` 40–105 ms, window create/load call ~50–55 ms, `ready-to-show` at 622–718 ms, renderer mounted 861–957 ms; `T_WINDOW_MS` 875, 900, 972 ms (three warm runs).

## 3. Goals

- G1 Portable ZIP launch: main window visible and interactive within 1000 ms of process start on a warm machine.
- G2 (superseded): Single-file portable launch: first launch after copy may extract once (bounded by payload size); every later launch reaches the window within 1000 ms plus normal app boot, with no repeated extraction or repeated temp write. Superseded by the owner decision to retire the single-file portable in favor of the ZIP distribution.
- G3 No CPU storm while waiting: see the sibling CPU specification; launch work must not saturate all cores.
- G4 Portable semantics preserved: `PORTABLE_EXECUTABLE_DIR` data root beside the executable, no elevation, no registry writes, single-instance behaviour unchanged, no official FlyEnv data read or migrated.

## 4. Non-goals

- Development mode (`yarn dev`) start time.
- Installed (NSIS) build start time beyond not regressing.
- Service start/stop performance.
- Public release publishing; this work never creates a release candidate by itself.

## 5. Requirements

- R1 (extraction cache, superseded): The single-file portable must extract its application payload only when the cached runtime for that exact app version is absent or incomplete. Cache location stays inside the portable folder, under the existing portable data root (`<exeDir>\EnvHarbor-Community-Data\runtime\<version>\`), so removing the portable folder removes everything. Superseded: the single-file portable is retired and the ZIP is extracted once by the user.
- R2 (atomicity, superseded): Extraction writes to a sibling staging directory and renames into place on success. A partial cache from a crash or power loss is detected by a marker file (version + digest) and repaired on the next launch; it must never run half-extracted files. Superseded with R1.
- R3 (cleanup, superseded): A cache directory for a different version is removed after the first successful launch of the new version. At most one previous version is kept if removal fails. Superseded with R1.
- R4 (app boot ordering): Creating and showing the main window must not wait for work the first paint does not need (plugin scan and refresh, MCP startup, fork manager warm-up). Any data that arrives after the window exists must reach the renderer through existing broadcast paths; if a piece cannot be delivered that way without changing behaviour, it stays on the blocking path and is recorded as a limitation.
- R5 (measurement): A repeatable, non-shipped measurement procedure exists (script under `tmp/` or `scripts/`) that reports time-to-visible-window for the portable ZIP-layout extract (and, for the baseline, the retired single-file portable) and CPU per process for the first 10 seconds.
- R6 (contract safety): No change to dependency versions or `yarn.lock`; no weakening of release, licence, or signing gates; portable/zip distribution tests keep passing; `docs/guide/portable.md` reflects any artifact or folder change.

## 6. Success criteria

- Direct launch of the portable artifact reaches a visible window in ≤ 1000 ms on the reference machine. Met: 875, 900, 972 ms (`T_WINDOW_MS`, three warm runs on the rebuilt community ZIP-layout extract).
- Single-file portable reaches a visible window in ≤ 1000 ms on every launch after the first extraction for a version; the first launch reports extraction cost separately. (Superseded: single-file portable retired.)
- No new files outside the portable folder; no elevation prompt added; existing community and portable test suites pass.

## 7. Open constraints

- Packaging a release candidate needs explicit owner authorization; implementation may land verified by unit tests and a locally built unpacked directory, with the packaged-artifact measurement recorded as pending authorization.
- Changing the shipped artifacts (for example retiring the single-file portable in favor of the ZIP distribution, as decided by the owner on 2026-12-16) changes release composition and needs the release records updated in the same change.
