# Packaged GUI acceptance — seventeenth candidate (2026-12-09)

Scope: interactive GUI observations on the preserved seventeenth candidate, run in this session with a computer-use driver. This is a developer-host sweep, not a clean Windows VM, and it does not close K4, K5, K7 or the plugin lifecycle.

**Update 2026-12-14:** the About "Send Message" feedback form was removed in favour of a GitHub Issues link (https://github.com/ramhaidar/EnvHarbor-Community/issues); row G-10 and the `envforge-feedback-*.txt` evidence below describe the seventeenth candidate as shipped and are retained as history.

## Candidate and environment

| Field | Value |
|---|---|
| Artifact | `EnvForge-Community-Portable-4.21.1.exe`, 155,171,251 bytes |
| SHA-256 | `9c81e731f3cc47a54851a0dd36f580ec3f0c19b0c7864c47343ea48d1e68a27d` (verified in `D:\Mise\builds\seventeenth\` and again after copying to the disposable directory) |
| Test directory | `D:\Mise\temp\gui-qual-20261209T0700Z\` |
| Time | 2026-12-09 between 06:57Z and 07:04Z |
| Privilege | standard non-elevated user; no installer run, nothing elevated |
| Engine | Electron 39.8.10 / Chrome 142.0.7444.265 (read from the app's own feedback export) |
| Extraction path | `%TEMP%\EnvForge-Community-Portable-4.21.1\` — the packaged app serves from `file:///D:/Mise/temp/EnvForge-Community-Portable-4.21.1/resources/app.asar/dist/render/index.html` |
| Data root | `D:\Mise\temp\gui-qual-20261209T0700Z\EnvForge-Community-Data` (adjacent to the executable; isolated per launch directory) |

`%APPDATA%\envforge-community` was **not** written by this run: its `LastWriteTime` is 2026-12-08 09:27:11, earlier than the launch, and every child entry predates it. That matches the ENV-01 result and is the isolation observation for this candidate.

## Observations

| # | Action | Observable result | Outcome |
|---|---|---|---|
| G-01 | Launch the copied portable from the disposable directory | Window titled `EnvForge Community`; 7 processes under the launcher; no error dialog | PASS |
| G-02 | First-run stack chooser | Title `EnvForge Community`, heading "Choose your technology stacks", cards PHP / Node.js / Java / Python / Go / .NET / Ruby / Rust plus an AI Coding section (Antigravity CLI, Claude Code, Codex, GitHub Copilot CLI, Kimi, OpenCode), "Apply and start" enabled, original asset set rendered, no blank panes | PASS |
| G-03 | "Show all modules" then inspect the navigation tree | Dialog closed and the sidebar exposed every module group: AI, Container Runtime, Network Tunnel, Web Server, Language & Runtime, Database Server, Cache & Message Queue, Service Governance, Email Server, DNS Server, FTP Server, Search Engine, Object Storage, Other, plus Site / MkCert / Startup Groups / Settings | PASS |
| G-04 | Open Redis module | Tabs Service / Version / Configuration / Log; the Version table lists Redis 8.12.2 … 7.4.11 with an `Install` action per row, `Installed` column empty; Configuration renders the config editor | PASS (page), Start/Stop NOT RUN |
| G-05 | Open Tools and search "compress" | TOOLS tree (Code, Development, …) and tool grid render; the search returns `Image Compression`; opening it shows Batch Processing / Basic Configuration / Compression Configuration | PASS |
| G-06 | Set Save Location through the folder picker | Field is read-only and accepted `D:\Mise\temp\gui-qual-20261209T0700Z\fixtures\dest` from the picker | PASS |
| G-07 | Add Image → `fixtures\a\shot.png` | One row appears with `png`, 640×480, 3.54 KB | PASS |
| G-08 | Add the colliding file `fixtures\b\shot.png`, then the folder `fixtures\b`, then a distinct file `fixtures\b\other.png` | Each dialog closed, the table stayed at one row, no toast or error appeared | **NOT PASS — anomaly, not yet diagnosed** |
| G-09 | About tab | `EnvForge Community`, Version 4.21.1, "based on FlyEnv; not endorsed by upstream", original identity icon | PASS |
| G-10 | About → "Send Message" → fill EMail/Message → OK | Toast: "Feedback was saved to your Downloads folder. Nothing was sent to any server." File `envforge-feedback-1796799771022.txt` (419 bytes) contains the header, `Version: 4.21.1`, the Electron 39.8.10 user agent, the typed email and message | PASS |
| G-11 | Clean shutdown | `CloseMainWindow`, then targeted termination of the 7 PIDs started at 13:57 local; `remaining=0`, `launcher=0`; no pre-existing EnvForge process existed to disturb | PASS |

## What was not observed, and why

- **Compression execution and colliding-name rejection (G-08).** The second and later additions never produced a row, so the batch could not be started with two files sharing the basename `shot.png`. The collision planner itself is covered by `image-compress-dialog-test.ts` (25/25) and by the sixteenth-build GUI report, but that is not a packaged observation of this candidate. The driver's own reliability is part of the uncertainty: the first add completed through the dialog's Enter path, the later ones through the dialog's Open button, and no app-side log was available to distinguish a refused selection from a mis-driven dialog. Reproduce by hand or by drag-and-drop before filing this as a product defect.
- **Redis Start/Stop and the occupied-port notification.** The portable data root has no managed Redis library, and the Version tab offers only network `Install` actions; no local-library registration was exercised. `D:\laragonzo\bin\redis\redis-x64-7.4.0\redis-server.exe` is present on the host and was used for the headless REDIS-02a evidence, but it is not registered in this build. The packaged modal and the Open-Configuration recovery therefore stay NOT RUN.
- **Interactive node-pty.** No terminal surface exists in this build's UI (no Tools entry, no Console pane that spawns a shell). node-pty was already proven under Electron 39.8.10 headlessly (`conpty.node` built from source, `cmd.exe` spawned with exit 0, §0.10); that evidence stands and is not a GUI observation.
- **Installer lifecycle, clean machine, coexistence, plugin lifecycle.** Out of scope here: no installer was run, this is a developer host, and no fixture or clearance exists.

## Clean-up

The disposable directory is retained as evidence: the portable copy, `fixtures\a\shot.png`, `fixtures\b\shot.png`, `fixtures\b\other.png`, the sentinel `fixtures\dest\shot.png` (29 bytes, never overwritten), the adjacent data root and `envforge-feedback-1796799771022.txt` (moved out of `D:\Downloads`). Nothing was written to the preserved candidates, the repository or `%APPDATA%`. No process, port or scheduled task was left behind.
