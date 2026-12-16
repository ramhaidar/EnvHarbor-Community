# Startup Launch Time Optimization — Plan

**Goal:** cut the portable start from ~7.4 s (single-file exe) and ~2.0 s (extracted app) to a visible main window within ~1 s, without changing portable data-root semantics.

**Spec:** `docs/specs/2026-12-16-startup-launch-time.md`

**Architecture:** two independent costs, fixed in that order. (1) The single-file NSIS portable re-extracts 623 MB into `%TEMP%` on every launch; replace that per-launch extraction with a cache-aware portable bootstrap, or stop shipping the re-extracting artifact as the portable. (2) The app's own boot path creates the main window only after `Application.init()` finishes awaiting language load, server-directory preflight and plugin refresh; move window creation ahead of non-paint-critical init and let those steps finish in the background.

**Tech Stack:** Electron 45.7.0, TypeScript, electron-builder NSIS portable target, existing `scripts/community-*` test suites.

## Global Constraints

- Do not change dependency versions or `yarn.lock`.
- Do not weaken release, licence, signing or evidence gates.
- No release candidate, build or publish without explicit owner authorization in the session.
- Keep `PORTABLE_EXECUTABLE_DIR`, `EnvHarbor-Community-Portable.json` and `EnvHarbor-Community-Data` contracts unchanged.
- Never delete or revert files created by the other live session (`Portabilitas-USB-tanpa-env-var`).

## Review Focus

- A partially extracted cache is executed instead of being repaired — test R2 with a truncated marker and a missing file.
- The bootstrap writes outside the portable folder (registry, `%APPDATA%`, `%TEMP%` after first run) — test folder-removal cleanliness.
- The deferred init changes what the renderer sees on first mount (plugin modules, global server data) — test plugin list and module list on a packaged run.
- The existing `test:community` and `test:zip`-related suites still pass.

---

### Task 1: Record the baseline measurement tool

**Files:**
- Create (not tracked): `tmp/startup-measure/measure-startup.ps1` (the script used on 2026-12-16, prints `T_WINDOW_MS` plus per-second CPU of every `EnvHarbor*` process)
- Reference in plan only; nothing under `scripts/` is registered yet.

- [x] Measurement script lives at `tmp/startup-measure/measure-startup.ps1` (git-ignored); recorded `T_WINDOW_MS`: single-file portable 7480/7442 ms, extracted ZIP layout 1967 ms (before changes).
- [x] Numbers recorded in the plan and session handoff.

### Task 2: Retire the single-file portable, ZIP is the portable distribution

**Decision (owner, 2026-12-16):** the single-file `EnvHarbor-Community-Portable-*.exe` is retired; the extractable ZIP (`EnvHarbor-Community-*-win64-portable.zip`) is the only portable artifact. The release pipeline already publishes only the ZIP and builds the payload manifest from the installer.

**Files:**
- Modify: `configs/electron-builder.win.community.ts` (drop the `portable` target and block)
- Modify: `scripts/app-builder-win-community.ts` (only `nsis`; `portable` throws)
- Modify: `package.json` (drop `build:win:community:portable`)
- Modify: `docs/guide/portable.md`, `docs/development/tooling-index.md`
- Tests: `scripts/community-builder-config-test.ts`, `scripts/community-branding-assets-test.ts`

- [x] Community Windows build config requests only the `nsis` target.
- [x] Target selector rejects `--target=portable` with an explanatory error.
- [x] Builder config tests assert the portable target is absent.
- [x] Release chain updated to the Setup-only build: `scripts/community-release-artifacts.ts` (expected artifacts, names, metadata paths, checksums), `scripts/assemble-community-zip.ts` provenance manifest requirement, `docs/guide/installation.md`. Tests: `community-release-artifacts-test` (retired portable exe now fails as unexpected), `community-zip-cli-test` (provenance no longer requires the portable exe). `validate:release-artifacts` on the local build reports only the missing native-source bundle (release-path-only input).
- [x] `docs/guide/portable.md` names the ZIP as the portable distribution.

### Task 2b (superseded, not built): cache-aware portable launcher

The Go bootstrap launcher described in the first draft of this plan is no longer needed; the ZIP launch already skips per-launch extraction.

### Task 3: Move main-window creation ahead of plugin refresh

**Files:**
- Modify: `src/main/Application.ts` (`init()`)
- Create: `src/main/StartupTrace.ts` (env-gated `FLYENV_STARTUP_TRACE` phase marks, inactive unless set)
- Tests: new `scripts/startup-window-order-test.ts` (registered in `test:community` and `test:startup-window-order`)

**Interfaces:**
- `Application.init()` keeps language load, `serverDirectoryInitialization`, `updateGlobalConfig()` and `setProxy()` on the blocking path (the renderer reads `window.Server` on `APP-Ready-To-Show`).
- `pluginManager.refresh()` now runs through `refreshPluginsAtStartup()` without `await` on the normal path; `preparePluginRuntimeSmoke()` keeps the awaited order because the smoke harness acts on loaded plugins.
- The late result reaches renderers through `syncPlugins()` → `APP-Update-Global-Server` → `GlobalIPCOn` → `syncRendererPluginModules()` (existing plugin hot-sync path; `AppModules` is reactive).

- [x] Verified the renderer updates its module list when `APP-Update-Global-Server` arrives after mount: `GlobalIPCOn.ts` compares `server.Plugins` and calls `syncRendererPluginModules()`; `AppModules` is a reactive array and routes are registered in `syncRendererPluginModules()`.
- [x] Moved the plugin scan off the blocking path (`void this.refreshPluginsAtStartup()` in `init()`), with `scripts/startup-window-order-test.ts` guarding the source order.
- [x] Measured: moving the plugin scan did not change window time (1723 ms without trace overhead runs, 1728/1828 ms traced); the scan was not the blocking cost. Residual breakdown below.
- [x] Reduced the residual: `module.enableCompileCache(path.join(app.getPath('userData'), 'compile-cache'))` in `src/main/index.ts` after the portable userData root is resolved and before the `Launcher` import (cache stays inside the portable data folder), date-fns removed from `AppLog`, lazy axios in `PluginManager`, Windows privilege snapshot started without blocking `init()` (`snapshot()` published asynchronously; renderer keeps its own IPC snapshot request). Traced: main graph import 895 → 152–156 ms; `init:end` at 228–307 ms; `ready-to-show` 622–718 ms.

### Task 4: Measure and verify

**Files:**
- None in tracked source; results go to the session handoff.

- [ ] `corepack yarn test:community` passes — not run in full (killed after 5 minutes without completing); the touched suites in `test:community` (`community-builder-config`, `community-branding-assets`, `community-build-entrypoint`, `community-zip-*`, `release-safety`, `startup-cpu-policy`) pass, 164 tests total.
- [x] With owner authorization: `yarn build:win:community` built the installer and `release-community/win-unpacked`; the rebuilt app was extracted and measured (three rebuilds, four measurement runs).
- [x] Window ≤ 1000 ms: met — `T_WINDOW_MS` 875, 900, 972 ms (three warm runs, ZIP layout with marker, traced). Final phase marks: module start 0, launcher import 152–156 ms, init end 228–307 ms, window opened 282–354 ms, ready-to-show 622–718 ms, renderer initialized 861–957 ms.
- [x] `EnvHarbor-Community-Data` stays beside `EnvHarbor.exe` for the ZIP layout.
