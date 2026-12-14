# Packaged GUI Acceptance Sweep

Scope: the packaged portable build (`EnvForge-Community-Portable-4.21.1.exe`), run
from a normal user session on Windows 11 x64. Every item below was observed directly;
anything not observed is listed as NOT RUN rather than assumed.

Evidence images are in `docs/release/evidence/historical-envforge/`. That folder is labelled historical because these are EnvForge-era screenshots, not EnvHarbor ones.

## Executed

| # | Step | Observed | Verdict |
| --- | --- | --- | --- |
| 1 | Launch portable exe from a folder containing no prior data | window opens; `EnvForge-Community-Data\` created beside the exe with `logs`, `user.json`, `mcp.json`, `Preferences`, `Local State`, cache dirs | PASS (`01-portable-first-launch.png`) |
| 2 | First-run onboarding dialog | shows "Welcome to EnvForge Community", module-preference choices, and a "Show all modules" / "Customize modules" pair; nothing is installed by choosing either | PASS |
| 3 | Dismiss onboarding with "Show all modules" | window shows the module sidebar grouped as Console (Startup Groups), Site (Site, MkCert), AI Coding (Antigravity CLI, Claude Code, Codex, GitHub Copilot CLI, Kimi, OpenCode), AI, and Settings | PASS (`02-portable-module-navigation.png`) |
| 4 | Settings → Setting tab | Language selector currently `en - English`, Theme `Dark Theme`, Server Proxy block with a disabled "Use Proxy" switch, "Display AI Assistant" on, "Display Floating Tool Button" and "Auto Update" rows present | PASS (rendered) |
| 5 | Settings → License tab | green notice: "Local development and community plugin sources do not require a FlyEnv license. A license is optional and applies only to the official plugin catalog and other premium extras."; activation status "License not activated"; a device UUID is displayed | PASS — the community licence message is accurate and does not imply a trial (`03-license-page-community-notice.png`) |
| 6 | Settings → About tab | title "EnvForge Community", version "4.21.1", text "EnvForge Community — based on FlyEnv; not endorsed by upstream.", and an application tile image | PASS for text and version (`04-about-page.png`) |

## Defects observed in this sweep

| ID | Defect | Evidence | Status |
| --- | --- | --- | --- |
| G1 | The Settings page still offers an **Auto Update** row in a build that never checks for updates (`shouldCheckForUpdates()` is false). The control cannot do anything. | Settings → Setting, item 4 | OPEN — either hide the row in community builds or relabel it as unavailable |
| G2 | The About tile image could not be attributed to the new EnvForge asset in this run: the executable under test was built before the identity assets were added. The tile must be re-checked in the rebuilt candidate. | About tab | OPEN — verify after rebuild |

G1 is a real honesty problem rather than a cosmetic one: a settings control that
promises updates in a build with no update feed misleads the user. It is recorded, not
fixed here, because changing the settings surface needs a locale key change across 34
locales and should be done with the same review as the remaining settings work.

## Not run

These are the parts of a full acceptance sweep that this review did **not** execute.
They stay NOT RUN; none may be inferred from the passes above.

| Area | Why NOT RUN |
| --- | --- |
| Installing a runtime or service version (PHP, Nginx, MySQL, Redis, …) | requires downloading vendor binaries; no download was performed in this session |
| Starting/stopping a managed service and confirming it serves traffic | depends on an installed version |
| Native Redis lifecycle end to end | same |
| Packaged Sharp image compression through the UI | the add-files control calls `dialog.showOpenDialog` without a parent; in two attempts the accessibility layer reported an unlabeled modal and no picker rendered, so no image could be added. The packaged sharp module itself was exercised instead, see sweep 3 |
| Packaged `node-pty` terminal interaction through the UI | no terminal session was driven in the app; the packaged node-pty was exercised instead, see sweep 3 |
| Plugin install from a community registry, including checksum rejection | needs a live registry and a crafted archive |
| Official plugin catalogue authorisation path | needs a legitimate FlyEnv licence; testing it without one would be a licence-bypass test |
| Language switch across all 34 locales in the UI | only `en` was observed |
| Tray menu and tray icon rendering | the tray icon was not inspected in this session |
| Installer (NSIS) run: install, upgrade over an existing install, uninstall | not executed in this session; see `docs/release/upgrade-persistence-report.md` |
| Clean-machine installation | no Windows Sandbox or VM available; BLOCKED |
| Official/community side-by-side | no legitimate FlyEnv installation available; BLOCKED |

## Method note

The app exposes no accessibility tree to the automation layer (Electron renders its own
UI and reports "no interactive elements"), so this sweep used window screenshots plus
coordinate clicks, and saved the screen region of the app window with
`System.Drawing.CopyFromScreen`. Two portable instances were running at the same time;
the captured window belonged to the instance rooted at `D:\tmp\envforge-proxy\B dengan
spasi\Copy – Uji\`, identified by its pid. Instance identity is therefore recorded by
window pid, not by counting `EnvForge.exe` processes.

## 2026-12-07, late — packaged re-verification after remediation

Fresh portable build `4.21.1` launched from `D:\tmp\envforge-rc` with its own data root.
Everything below was observed in the running application, not inferred from source.

| Check | Method | Result |
| --- | --- | --- |
| Branding survives packaging | window title, taskbar icon, sidebar, About tab | "EnvForge Community", version 4.21.1, EnvForge mark, statement "based on FlyEnv; not endorsed by upstream" |
| First-run onboarding | clicked "Apply and start" | module groups appeared (Console, Site, Web Server, Language & Runtime, Database, Cache, Other) |
| Authorization prompt | UAC option chosen | the prompt explains that a protected hosts file write needs elevation; no helper install was required |
| Legacy site list migration | seeded a legacy `host.json` (1537 B fixture) into `EnvForge-Community-Data/server/`, launched, inspected the file system | `host.json` became a version-2 envelope (850 B) containing both records, checksum recomputed and valid; a recovery copy `host.recovery-2026-12-07T21-56-21-901Z-49f06cbd.json` (1537 B) was written beside it |
| Site page renders migrated data | opened Site | `http://legacy-alpha.test` with PHP 8.3; the second record is a Node project and the page defaults to the "PHP Projects" filter, which is existing behaviour, not data loss |
| Auto Update setting | Settings tab | renders the "no update service" text for community builds; no switch is offered |
| Feedback export | opened Send Message, typed a message, pressed OK | **defect found**: nothing was written and the toast said "Fail" |
| Feedback export after the fix | same flow on the rebuilt package | report written to the Downloads folder, the full path shown in the message, the folder revealed; no submission is claimed anywhere in the flow |

### The feedback defect and what changed

The first packaged attempt used the inherited native save dialog plus a renderer file
write. In the packaged build that path answered "Fail" and wrote nothing, which is
exactly the class of failure a code review cannot see. The community branch now:

- resolves the Downloads directory through the existing `app.getPath` bridge,
- writes `envforge-feedback-<timestamp>.txt` with the existing strict `fs.writeFile`
  bridge (it rejects instead of reporting a silent success),
- shows the saved path, reveals the file, and never says the report was sent,
- has no dependency on a native dialog or on main-process window state.

`scripts/community-feedback-test.ts` (7 tests, registered in `test:community`) pins all
of that: no `IPC.send` inside the community branch, no `showSaveDialog`, a local write, a
`MessageError` on failure, the untouched upstream branch, the main-process refusal, and
the per-locale message. A mutation that removes the write makes the suite fail.

**Update 2026-12-14:** the feedback form described above was removed (branch `chore/remove-dead-feedback`): the About tab now links to https://github.com/ramhaidar/EnvHarbor-Community/issues and no report is written to Downloads. The rows above remain as the historical record for those builds.

### Still not run against this build

| Check | Why |
| --- | --- |
| Redis start/stop cycle | covered only by the earlier sweep; not repeated on this build |
| Plugin install/remove from a community registry | needs a live registry and a crafted archive |
| Feedback export | not attempted on this build; covered by the earlier sweep |
| Tray icon review | only the window title-bar icon and the packaged `32x32@1x/2x` assets were seen |
| Per-service relocation for anything except Redis | see `portable-relocation.md` |
| Installer upgrade over an existing installation | not executed; install, launch and uninstall are recorded below |

## Sweep 2 — rebuilt candidate (2026-12-08)

Artifacts under test: the seventh build, `EnvForge-Community-Setup-4.21.1.exe`
`00bb91f9…b4d2` and `EnvForge-Community-Portable-4.21.1.exe` `90b08dcc…e77b5`.
The eighth and ninth builds (`c7c41803…0449` / `26942c84…724a`) differ only in the recovery-message
wording fixed under G3; that fix is pinned by a test but was not re-observed in the GUI. Every
row below was observed in this session on this build; images were inspected on screen
but not written to `docs/release/evidence/`, so the evidence cited is the observed text
and the file-system state.

| # | Step | Observed | Verdict |
| --- | --- | --- | --- |
| S1 | Silent NSIS install into an isolated directory | `EnvForge-Community-Setup-4.21.1.exe /S /D=D:\tmp\envforge-accept\app` exited 0 and laid down `EnvForge.exe`, `Uninstall EnvForge.exe`, the Electron licences and the Electron runtime DLLs | PASS |
| S2 | Launch the installed app | window titled `EnvForge Community`; `file:///…/app/resources/app.asar/dist/render/index.html#/startup-group` | PASS |
| S3 | First-run stacks dialog | "Choose your technology stacks" with PHP, Node.js, Java, Python, Go, .NET, Ruby, Rust, plus "Show all modules" and "Apply and start" | PASS |
| S4 | Show all modules, then apply | sidebar renders every group (Console, Site, AI Coding, AI, Container Runtime, Network Tunnel, Web Server, Language & Runtime, Database Server, Cache & Message Queue, Service Governance, Email, DNS, FTP, Search, Object Storage, Other, Settings) | PASS |
| S5 | Uninstall entry written by the installer | HKCU `…\Uninstall\66f3bdf0-…`: `DisplayName EnvForge Community 4.21.1`, `DisplayVersion 4.21.1`, publisher `EnvForge Community contributors`, `UninstallString … /currentuser`, `QuietUninstallString … /currentuser /S` | PASS |
| S6 | Redis module: start on the default port | the app found the machine's pre-existing Redis 7.4.0 (`D:\laragonzo`); its start attempt reached the log `Failed listening on port 6379 (tcp), aborting` because another Redis already owned 6379 — the failure was reported in the Log tab instead of being hidden | PASS as error surfacing; the environment was occupied |
| S7 | Redis: relocate to a free port | Configuration tab holds `port 6379`; changed to `6390`, saved ("Save File Ctrl + s" → `Success` toast). The config file lives at `D:\tmp\envforge-accept\EnvForge-Community-Data\server\redis\envforge-app-redis-7.conf`, with `pidfile`, `logfile` and `dir` all under the same isolated data root | PASS |
| S8 | Redis: start, PING, stop | after Start, `6390` was `LISTENING` (pid 5272) and `redis-cli -p 6390 ping` returned `PONG`; after Stop the port closed and `redis-cli` reported "No connection could be made" | PASS |
| S9 | Uninstall | the wizard's "Next >" ran the uninstall; afterwards the install directory, the HKCU uninstall key and the Start Menu shortcut were all gone | PASS |
| S10 | Portable exe with a seeded unreadable site store | seeded `EnvForge-Community-Data\server\host.json` = `[{"id":1,"name":"legacy.local","port":"eighty"}]` (SHA-256 `ff7ca313…72a28`), launched the portable exe, opened Site | UI: "The site failed to load, the original site data has been backed up to host.back.json…" — the pre-fix wording, see G3; `host.json` kept the identical SHA-256; two recovery copies `host.recovery-2026-12-07T23-02-13-325Z-c041175d.json` and `…-566Z-bb12816f.json`, each holding the exact original bytes; marker `host.json.recovery-required` present | PASS in the packaged build |
| S11 | Portable data isolation | that run wrote `EnvForge-Community-Data\` beside the executable (`server\`, `apache\`, `cache\`, `mariadb\`, `memcached\`, `mongodb\`, …) and used it for the Redis config, log and pidfile | PASS |
| S12 | Upgrade over an existing installation | not attempted in this session | NOT RUN |

## Sweep 3 — ninth build, tools UI and packaged native modules (2026-12-08)

Artifact under test: the portable ninth build, `26942c84…724a`, run from
`D:\tmp\envforge-t4` with a disposable data root.

| # | Step | Observed | Verdict |
| --- | --- | --- | --- |
| T1 | Portable launch and first-run stacks dialog | window `EnvForge Community`; the stacks dialog offered the eight stacks plus "Show all modules" and "Apply and start" | PASS |
| T2 | Tools panel from the floating button | the TOOLS panel opened with the catalogue (Code Playground, JSON Parse, QR Code Generator, Timestamp Conversion, …) and the Development group list | PASS |
| T3 | Image Compression page | opened with Batch Processing, Basic Configuration, Compression Configuration and Image Effects tabs; "Save Location" accepted `D:\tmp\envforge-t4\out` through the folder picker | PASS |
| T4 | Add an image through the UI | the add-files control calls `dialog.showOpenDialog` without a parent window; two attempts left the accessibility layer reporting an unlabeled modal and no picker was rendered, so no image could be added | NOT RUN — limitation recorded, not a pass |
| T5 | Sharp inside the packaged runtime | `release-community/win-unpacked/EnvForge.exe` run with `ELECTRON_RUN_AS_NODE=1`: `106,456`-byte PNG → `1,021`-byte 160×100 JPEG; `sharp 0.35.5`, `vips 8.18.7`; runtime Electron `39.8.10`, Node `22.22.1`; module resolved from `app.asar` | PASS |
| T6 | node-pty inside the packaged runtime | same runtime spawned `cmd.exe`; received `pty-ok` then `Microsoft Windows [Version 10.0.26200.6584]`; exit code 0 | PASS |
| T7 | Packaged icon assets | `dist/electron/static/32x32@1x.png`, `32x32@2x.png`, `32x32_active@1x.png` and the `envforge/` variants are inside `app.asar`; the window title bar renders the EnvForge icon | PASS for the app icon; tray review NOT RUN |

The two runtime probes prove the shipped native binaries load and work under the packaged
Electron ABI, which is what a packaged-artifact check needs to rule out. They are not a
substitute for driving the same features through the UI, and the report says so.

### Defects and observations from sweep 2

| ID | Observation | Status |
| --- | --- | --- |
| G3 | The build under test still named `host.back.json` in the recovery message, a file the store no longer writes; the real copies are `host.recovery-<stamp>-<nonce>.json`. | FIXED — `hostParseErr` in all 34 locales now names `host.recovery-*.json`, and `test:community-host-store` asserts the message matches the file the store actually creates |
| G4 | `QuietUninstallString … /currentuser /S` did not run quietly: invoking it opened the uninstall wizard, which then completed normally once "Next >" was pressed. | HISTORICAL (ninth build) — resolved in tenth+ builds via `build/installer.community.nsh` (`/S /currentuser` + `customUnInit`) |
| G5 | Starting Redis while another process owns the configured port fails with a log-tab message. The message is honest, but the UI gives no prompt to change the port. | HISTORICAL (ninth build) — code & unit tests resolved (`RedisStartError.ts` + modal prompt); live `redis-server.exe` GUI test NOT RUN on this host |

## Sweep 4 — tenth/eleventh builds, Image Compression, colliding-name protection, Feedback export, and NSIS lifecycle (2026-12-08)

Historical Sweeps 1–3 above remain preserved for the builds they tested. Sweep 4 records
acceptance on the remediated tenth and eleventh builds:

| # | Step | Observed | Verdict |
| --- | --- | --- | --- |
| U1 | Image Compression Add Image picker (tenth build) | clicked `Add Image`, selected single (`sample1.png`, 256×256) and multiple (`sample1.png`, `sample2.png`, 512×512) PNGs, compressed to `D:\tmp\envforge-gui-accept\out`, verified decoded PNGs and unchanged source SHA-256 hashes, cancelled picker with no false error/success | PASS |
| U2 | Colliding-basename batch compression & existing-file protection (eleventh build) | selected cross-drive `D:\tmp\envforge-collision-gui\in\a\dup.png` (256×256) and `C:\Users\FishyPasta\AppData\Local\Temp\dup.png` (512×512) with pre-existing `out\dup.png` (`existing-out-sentinel`); produced `out\dup-1.png` (256×256, 14,712 B) and `out\dup-2.png` (512×512, 33,862 B) while leaving `out\dup.png` untouched | PASS |
| U3 | Feedback export (tenth build) | Settings → About → Send Message wrote `D:\Downloads\envforge-feedback-1796698951743.txt` (364 B) and displayed local-save confirmation without claiming submission | PASS |
| U4 | NSIS silent install, upgrade persistence, and silent `QuietUninstallString` (tenth build) | `/S /D=D:\tmp\envforge-nsis-accept\app` exited 0; upgrade over existing install exited 0 with user data marker preserved; `QuietUninstallString` (`"…\Uninstall EnvForge.exe" /S /currentuser`) exited 0 with no wizard, removed install dir & HKCU key, and preserved `%APPDATA%\EnvForge-Community` | PASS |
| U5 | Module navigation & Plugin Market (tenth build) | navigated `Site`, `Antigravity CLI`, `Nginx`, `NodeJS`, `MySQL`, `Redis`, `Settings/About/Plugin Market`; Plugin Market reported no plugins from added sources | PASS (navigation); live plugin install NOT RUN |

Note on twelfth through fifteenth builds: Subsequent Image Output Concurrency Hardening, Image Persistence Hardening, Final Atomic Persistence Corrections, and Final Destination Lock Concurrency Audit (serialized `.recovering` stale-lock recovery with token/PID re-verification, v2 `lstat` `dev`/`ino` temp-output ownership verification + conservative v1 recovery, verified dead-owner `.envforge-lock.tmp.*` residue cleanup with partial/arbitrary residue preserved, fail-closed non-overwrite `link()` finalization, explicit overwrite cross-process protection, streaming `pipeline.toFile` for standard compression while watermark/texture overlay paths still use `toBuffer()` intermediates, bounded concurrency `max(1, min(4, cpus().length))`, and 0-byte user sentinel preservation) were verified via automated cross-process regression tests (`scripts/image-compress-dialog-test.ts`, 24/24 pass), packaged build/artifact validation (`corepack yarn build:win:community` + `corepack yarn validate:release-artifacts`), and a portable GUI smoke launch on the fifteenth build (`EnvForge-Community-Portable-4.21.1.exe` opened `EnvForge Community` and created `EnvForge-Community-Data` beside the executable), while interactive GUI sweeps U1–U5 remain preserved from the tenth and eleventh builds. Clean-machine VM/Sandbox, official/community side-by-side, live Redis, and live plugin registry sweeps remain `BLOCKED`/`NOT RUN`.
