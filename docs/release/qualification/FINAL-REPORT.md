# EnvForge Community 4.21.1 — Final Qualification and Compliance Handoff

Date: 2026-12-08, reconciled 2026-12-10 (UTC)
Repository: `D:\GitHub\FlyEnv` · branch `master`.

**Update 2026-12-14:** the About feedback form was removed in favour of a GitHub Issues link (https://github.com/ramhaidar/EnvHarbor-Community/issues); every `feedback export` result below is historical evidence for the build it names and no longer describes current behaviour.

**Current measured state, 2026-12-11 (upstream FlyEnv v4.21.2 integrated, source only).** Local only, and on a branch rather than `master`: worktree `D:\GitHub\EnvHarbor-v4.21.2-int`, branch `integration/flyenv-v4.21.2`, base `7836e0bfcbf2f08e2682ce6a626142b801d4edf9`, upstream merge `c5b78802ad5255b98702606019f28565340a5ae5`. No push, tag, dispatch, upload, build or publication. The upstream base moved from `133368e290f945c35d6464f17880f66890f91920` to `be374583a64117bd349038aa2613ef19384aa91f` (`v4.21.2`, 22 upstream commits, 121 files) and `package.json` plus the builder `buildVersion` read `4.21.2`; the dependency ranges, the `engines` range, `yarn.lock` and Electron 39.8.10 are unchanged, because taking the upstream ranges while the lockfile stays frozen makes `yarn deps:install` fail at the frozen-lockfile check while the fork ranges install in 75 s. Accepted: Homebrew keep-or-clean old versions with Cellar-scoped cleanup, MySQL/MariaDB backup hardening without argv passwords, PostgreSQL startup diagnosis from `pg.log`, frpc host-config editor with plugin 0.4.9, locale keys. Excluded: upstream release automation, version-build workflows and upstream README/AGENTS/RELEASE_NOTES. Provenance is now a checked artifact — `docs/development/upstream-sync.json`, `check:upstream-sync --verify-git --require-tag`, and `.codex/skills/envharbor-upstream-sync/SKILL.md` — and both workflows run the layout and provenance guards. Local green: `test:community` 430/430, `test:plugin-policy` 71/71, `test:native-compliance` 68/68, `test:community-zip` 46/46, `test:community-workflows` 33/33, `test:community-release-artifacts` 25/25, `test:repo-layout` 11/11, `test:upstream-sync` 12/12, `test:archive-tool` 9/9, `test:service-start-diagnostics` 12/12, `test:postgresql-startup-diagnosis` 12/12, `test:helper` (contract, Go test, vet), actionlint 1.7.7, `git diff --check`, and `tsc --noEmit` 53 = the same-toolchain `master` baseline of 53. Two known-red or absent results, neither introduced here: `test:homebrew-upgrade` fails at `scripts/homebrew-upgrade-admission-test.ts:50` on Windows for POSIX fixture paths against a `sep`-based check (identical on `master`; `test:homebrew-keep-old-versions` exercises the same coordinator with native paths and passes), and no 4.21.2 build exists. So this pass advances the **source** only: runner execution, packaged qualification and rights clearance are all still `NOT RUN`/absent, and the acceptance matrix and its totals are unchanged.

**Previous measured state, 2026-12-11T03:32Z (build 22 pass).** Local only: HEAD `7d5b26a594501b06df6e57e616b3e2b60ffb7011` on `master`, `origin` `https://github.com/ramhaidar/EnvHarbor.git`, no commit, push, tag, dispatch, upload or publication. Build 22 is the first **EnvHarbor** candidate: one packaging build from the frozen snapshot `E:\EnvHarbor-builds\source-22` (4744 files, manifest-verified against the working tree) exited 0 in 486.41 s ending `release artifacts for 4.21.1 validated`, and its artifacts are preserved in `E:\EnvHarbor-builds\candidate-22` — Setup `5f8a522a…` 156,615,822 B, Portable `45ac96ba…` 156,360,320 B, libvips source `5176aedd…` 28,065,483 B, native source `b1173db6…` 142,151,149 B and a release-qualified ZIP `6247f761…` 211,288,926 B with 388 members whose payload identity came from an independent 7-Zip extraction of the hash-verified Portable (304 files, 0 problems); `sha256sum -c` 5/5 and 4/4 OK, no updater descriptor, metadata 4.21.1 with `EnvHarbor Community contributors`. The three reproduced migration defects are fixed and covered by 27 tests, and a disposable real-shaped root was migrated with the source left byte-identical before the portable build started against the migrated root (§0.25). Accepted in this pass: branding, portable relocation into a spaces/non-ASCII path, root isolation, the migration smoke, actionlint 1.7.12, and the Redis code path on both MSYS2 runtimes (`HOST_PROOF_OK`). NOT RUN for candidate 22: the installer run, packaged Redis UI, image compression, Capturer, feedback export, plugin source-status panel, packaged ConPTY and a packaged locale sweep. Totals do not move: **85 rows — 70 PASS, 4 NOT RUN, 10 BLOCKED, 1 ACCEPTED (unsigned), 0 FAIL**. Verdict unchanged: `BLOCKED FOR PUBLIC RELEASE`.

**Previous measured state, 2026-12-10T13:45Z (build 20 pass).** Unchanged: HEAD `5db15714922d5c8230f376bbf3cc899f0c9317ab`, no push, tag, dispatch, upload or publication; `origin/master` was not re-queried in this pass and every remote figure below stays as previously measured. New in this pass, all local: build 20 was packaged from the isolated copy `D:\Mise\builds\twentieth-src` into its own directory `D:\Mise\builds\twentieth-dist` — Setup `5e06f277…` 156,652,178 B, Portable `58b6d713…` 156,373,044 B, libvips source `1f14bfe0…` 28,065,480 B, native source `f3193f62…` 142,150,031 B and a **release-qualified ZIP** `5f5e55e5…` 211,309,316 B with 388 members whose payload identity comes from a 304-entry manifest with 0 problems (§0.21). The packaged Redis rows moved: 8.12.2 and 7.4.11 both start, serve `PING`/`SET`/`SAVE`, stop and restart with a single success verdict per start and no false failure, and a real occupied port is refused with the classified `[REDIS_PORT_COLLISION:PORT=6379]` message while the unrelated listener keeps its data — but the collision **dialog never renders**, so row 4.8 stays PARTIAL on that one observation. The configuration page saves, and a freed port recovers. The Portable artifact relocates into a root containing spaces and non-ASCII characters with its own per-root conf token. Verdict unchanged: `BLOCKED FOR PUBLIC RELEASE`.

**Previous measured state, 2026-12-10T11:20Z (build 19 pass).** Unchanged: HEAD `5db15714922d5c8230f376bbf3cc899f0c9317ab`, no push, tag, dispatch, upload or publication; `origin/master` was not re-queried in this pass and every remote figure below stays as previously measured. New in this pass, all local: build 19 exists as an **isolated rebuild from a source copy** (`D:\Mise\builds\nineteenth-src`), exit 0 in 342.61 s ending `release artifacts for 4.21.1 validated`, published into its own directory `D:\Mise\builds\nineteenth-dist` with Setup `037847df…` 156,651,089 B, Portable `b07a0774…` 156,371,955 B, libvips source `2b20f23c…` 28,065,480 B, native source `35058474…` 142,150,575 B and a **release-qualified ZIP** `6ea86500…` 211,308,892 B with 388 members whose payload identity came from an independent 7-Zip extraction of the Setup (304 files, 0 problems) — §0.19. The packaged rows moved: row 4.2's `start → PING → SET → SAVE → stop → restart` lifecycle now **runs** in the packaged application on both shipped runtimes and on a relocated path containing spaces and non-ASCII characters, but the collision notification is still generic and the start verdict logs a false failure while the service is actually serving, so the row stays **BLOCKED** on that evidence gap; row 4.16 (Capturer window restore) **PASSES** packaged, including the hide-window and cancel paths; row 4.3's node-pty half now has a packaged ConPTY round trip with a marker and a clean exit, leaving only the GUI terminal, which no reachable Windows surface exposes without Docker. Verdict unchanged: `BLOCKED FOR PUBLIC RELEASE`.

**Previous measured state, 2026-12-10 (this pass).** Unchanged: HEAD `5db15714922d5c8230f376bbf3cc899f0c9317ab`, `origin/master` still `ea5fb897` (re-verified read-only with `git ls-remote`), no push, tag, dispatch, upload or publication. New in this pass, all local: the eighteenth payload identity is **established** — the preserved Setup installer was extracted independently with 7-Zip 19.00 to a disposable directory, its 304-file manifest matches `win-unpacked` with zero problems, and the preserved ZIP differs from that payload only by `DISTRIBUTION-README.txt` (§0.17.1); the ZIP assembler no longer publishes under the release name before validation and a listing-only run can never report qualification (§0.17.2); packaged GUI row 4.2 now has collision evidence and a reproduced runtime defect that stops the managed start (§0.17.3); row 4.3's window-manager half was driven through the shipped Capturer (§0.17.4) while node-pty could not be reached without an installed language runtime; row 4.1 stays PASS. Verdict unchanged: `BLOCKED FOR PUBLIC RELEASE`.

**Previous measured state, 2026-12-10 (earlier pass).** Unchanged: HEAD `5db15714922d5c8230f376bbf3cc899f0c9317ab`, `origin/master` still `ea5fb897` (re-verified read-only with `git ls-remote`), no push, tag, dispatch, upload or publication. New in that pass: the ZIP assembler's three shortcomings are fixed with tests and the preserved archive was rechecked only through a disposable copy (§0.16.4); packaged GUI row 4.1 is **PASS** — a real `Save Location` selection commits and the compress run writes new bytes while the sources stay identical (`gui-row-4-1-image-compress-2026-12-09.md`); row 4.3 keeps Sharp verified end to end and stays **PARTIAL** for node-pty and window-manager (`gui-row-4-3-native-modules-2026-12-09.md`); row 4.2 stays **BLOCKED** with a specific prerequisite, not a missing-runtime claim (`redis-qualification.md`).

**Previous measured state, 2026-12-09T14:00Z.** Unchanged: HEAD `5db15714922d5c8230f376bbf3cc899f0c9317ab`, `origin/master` still `ea5fb897` (re-verified read-only with `git ls-remote`), working tree documentation edits only, no push, tag, dispatch, upload or publication. New in that pass: the eighteenth candidate now has a verified extractable ZIP (§0.16.4); packaged GUI row 4.1 was PARTIAL (`gui-row-4-1-image-compress-2026-12-09.md`), row 4.2 was NOT RUN (the candidate ships no Redis runtime), and row 4.3 was PARTIAL (`gui-row-4-3-native-modules-2026-12-09.md`). Verdict unchanged.

**Current measured state, 2026-12-09T11:45Z (previous pass, kept as measured).** HEAD `5db15714922d5c8230f376bbf3cc899f0c9317ab` — the owner-authorized local commit of the plugin source-status correction (§0.16.1), one commit on top of `ea5fb897dd6a1b24122ec3ff6146ee3675287cc4`. Nothing was pushed: `origin/master` is still `ea5fb897`, so the fix exists locally only. The working tree carries documentation edits only. The eighteenth candidate was built from that commit in an isolated worktree (§0.16.2) and the packaged plugin status rows now PASS (§0.16.3). No push, tag, dispatch, upload or publication happened in this pass.

**Historical measured state, 2026-12-09T06:57Z (previous pass).** HEAD `6399752ed3ed670a7adc87a9207921963afe46a0`, working tree **clean**, same `origin`, `origin/master` equal to HEAD, `git ls-remote --symref origin HEAD` returning `ref: refs/heads/master HEAD` at `6399752e`, and an authenticated API call reporting `"visibility":"public"`, `"private":false`, `"fork":true`, `"pushed_at":"2026-12-09T06:52:17Z"`. The dependency-installation wrapper and the canonical release command were **committed and pushed by another party** in the commits listed in §1.4; this session made no commit, push, tag, dispatch or publish, and reverted nothing.

**Historical entry states, kept as the state they recorded.** §0.5 entered at HEAD `f4b378ff`; §0.6 committed `5ba31fc5` with `PUSH=NO` and recorded the remote at `f4b378ff`, 1 commit behind. §1.2's `8b963412`/16-ahead figures were measured against an earlier `origin` (`ramhaidar/FlyEnv`). None of those figures is current.
Frozen candidates: **fifteenth** `release-community/` (source `ddb8ce18a01070c1eca9872f211eefaab2525925`); **sixteenth** `D:\Mise\builds\sixteenth\` (built at `c3e8d691` with a dirty tree, §12); **seventeenth** `D:\Mise\builds\seventeenth\` (source `5ba31fc5` plus the uncommitted archive listing buffer fix, §0.7); **eighteenth** `D:\Mise\builds\eighteenth-dist\` (source `5db15714`, Setup `e838a966…` 156,645,808 B, Portable `fdceebdb…` 156,366,674 B, ZIP `cbdd9927…` 211,305,724 B with 388 members, libvips source `fedb9a97…` 28,065,483 B, native source `4cc50274…` 142,150,084 B, §0.16.2). All hashes were re-verified byte-identical with `sha256sum -c SHA256SUMS.txt` (exit 0) in this pass; the eighteenth ZIP and its manifest were never rewritten.
Verdict: **`BLOCKED FOR PUBLIC RELEASE`**. The layers are separated:
- `APPLICATION FREEZE` — held for this pass: no application source changed. The range `5ba31fc5..HEAD` is no longer source-empty and the earlier sentence saying so was wrong: it contains 46 paths, including `src/main/plugins/PluginManager.ts`, `src/main/core/IPCHandler.ts`, `src/shared/plugin/PluginSourceStatus.ts`, two Vue/controller files and `src/lang/en/setup.json` from the owner-authorized plugin source-status correction (`5db15714`, §0.16.1). What is still true: `yarn.lock`, Electron `39.8.10`, `plugins/*`, the licence declarations and the four frozen binaries are unchanged, and the only `src/` edits in the whole programme are A1/A2 (§0.4) plus that one committed correction. Nothing new was edited in this pass beyond `scripts/assemble-community-zip.ts`, `scripts/community-zip-cli-test.ts` and documentation.
- `LOCAL TECHNICAL QUALIFICATION` — **366/366, exit 0** (`test:community`) is the current figure, measured after the finalization tests were added in this pass; the four requested suites also pass on their own (`test:community-zip` **43/43**, `test:release-safety` 12/12, `test:community-workflows` 33/33, `test:community-release-artifacts` 25/25) and `git diff --check` is clean. `tsc --noEmit` reports 59 errors, all pre-existing and none in the files touched here. **360/360 is the previous figure**; **38/38 was the ZIP suite before the six finalization regressions**, and the earlier `37/37` figure is superseded. **332/332** and **292/292** remain historical.
- `PACKAGING AND CORRESPONDING SOURCE` — the canonical `build:win:community:release` command (§0.0, `DIRECT-REMEDIATION.md`) provisions the nine pinned archives, captures the Rust vendor payload and assembles the native source before packaging, so the §0.8 clean-runner sequence defect is closed **at source level**. A native `--prepare-only` run with nine pinned archives and 357 crates is reported complete in this assignment's accepted evidence; no log of it is held in this repository and it was not re-executed here. **Actual GitHub runner execution remains NOT RUN.** The plugin source-status correction is committed (`5db15714`) and was re-tested in the packaged eighteenth binary, where the row PASSES (§0.16.3); the seventeenth candidate still shows the false `Connected` status because that binary predates the fix. The remaining packaged GUI items are the Redis GUI lifecycle, which is blocked by a reproduced runtime defect rather than a missing runtime (§0.17.3), and the packaged node-pty row, which no shipped Windows surface exposes without an installed language runtime (§0.17.4).
- `LEGAL AND ENVIRONMENTAL CLEARANCE` — K1 (licence metadata is now uniformly BSD-3-Clause since the owner decision of 2026-12-11; the legal opinion is still absent), K2 (plugins, plus the remaining corresponding-source and DLL-replacement obligations) and K6 (name) remain open. K4 is now **PARTIAL** (Sandbox evidence exists; standard-user/UAC/SmartScreen and a really clean OS do not) and K5 is **PARTIAL** (coexistence and uninstall independence observed; the rights question remains). K7 remains fully blocked. `LEGAL_CLEARANCE=false` everywhere; the source tree is public, which is itself distribution (§1.4).
- `PUBLIC RELEASE` — blocked; `PUBLICATION_AUTHORIZED=false`.
- `PACKAGED GUI` — packaged sweeps completed for two candidates. Seventeenth (`packaged-gui-seventeenth.md`, §0.13, §0.14): branding, navigation, feedback export, installer/uninstaller, simultaneous official install and shutdown PASS, but its plugin source-status row FAILS (a failing source renders `Connected`, §0.15) because that binary predates the fix. Eighteenth (§0.16.3): the same row now PASSES in the packaged binary — `Not checked yet` while a request is in flight, `Connected` only for the officially retrieved registry (13 items), `Unavailable` with a sanitized detail for both a refused connection and an untrusted certificate, unchanged after refresh and after an application restart. Image compression (§0.16.4, `gui-row-4-1-image-compress-2026-12-09.md`): row 4.1 is **PASS** — a real folder selection commits to `Save Location` and the run rewrites each input with new bytes while the sources stay byte-identical; the earlier "colliding names remain an undiagnosed anomaly" line described an automation path, not a product defect, and is superseded. Row 4.3 (§0.16.4, §0.17.4): Sharp is verified end to end including a real encode; the window-manager half is now driven through the shipped Capturer against a disposable marker window, and the row stays **PARTIAL** only for node-pty, which no shipped Windows UI state reachable here exposes without an installed language runtime. Row 4.2 (§0.17.3) is **BLOCKED by a runtime defect, not by a missing runtime**: the authorized app-managed Redis 8.12.2 download succeeded and the occupied-port collision behaves correctly (managed start refused, unrelated listener still answering), but the msys2 `redis-server.exe` cannot open the absolute conf path the application passes, reproduced outside the UI, so the start → `PING` → `SET` → `SAVE` → stop lifecycle is unproven through the UI. Installer lifecycle, standard-user VM rows, coexistence and plugin lifecycle remain out of scope here.

Earlier in this work a protected heading read `TECHNICAL QUALIFICATION FAILED — frozen candidate preserved;
defect approval required`. That heading is superseded, not erased: the ten concurrent failures it recorded
are still in §4.1, and the corrected harness evidence that replaced the verdict is in §3 and §4.1. Nothing
here says the candidate is releasable; the release gate is still closed.

No dependency, lockfile or licence field was changed this session. Application source changed only via the
two owner-authorized A1/A2 edits (§0.4). Compliance material was added under `build/legal/`, test/build
tooling was added and fixed, and documentation was reconciled. The packaged binaries are untouched.

---

## 0.0 Direct tooling correction — 2026-12-09 (after seventeenth build)

The source-only changes described in `DIRECT-REMEDIATION.md` supersede the implementation
status in §§0.8–0.9: `build:win:community:release` is now the shared canonical local/CI
command; it provisions archives, captures Rust sources with the pinned toolchain, prepares
and validates native source before packaging, then builds and validates the complete
candidate. `--prepare-only` runs the source path without packaging. The archive listing
buffer fix from the seventeenth build is retained and covered by a real >1 MiB listing test.
The reviewed lockfile digest and crate count are checked independently of bundle metadata.

**Evidence boundary:** 11 new orchestration tests and 114 selected native/archive/artifact
regression tests passed in the Linux review environment (the latter using the installed
TypeScript loader, not a Windows Yarn installation). The actual Cargo download/capture,
Windows aggregate, full build and GitHub runner have NOT RUN in this pass. Do not mark
§0.8 clean-runner qualification PASS until the real workflow succeeds. No application
source, Electron dependency, licence declaration, yarn.lock, prior binary or Git state was
changed. No new candidate was built. All legal and environmental gates remain open.
The historical seventeenth-build provenance remains `5ba31fc5` plus the uncommitted
archive-tool buffer fix; these subsequent tooling edits did not produce that candidate.

## 0. Corrective tooling pass — 2026-12-08T09:32Z (this pass)

This pass closed reproducible tooling defects in the release pipeline. It did **not** change dependencies,
the lockfile, licence declarations, or either frozen candidate; application source changed only through the
two owner-authorized A1/A2 edits (§0.4). Full command/exit evidence is in `session-ledger.md`.

### 0.1 Fixes landed (with tests)

| Area | Change | Tests |
|---|---|---|
| Native corresponding-source validation | `validateNativeSourceBundle` parses `SOURCE-MANIFEST.json`, extracts the bundle into a bounded temp dir, and verifies each selected component's **actual bytes** against both the manifest record and the trusted pin; it requires the four LGPL/MPL licence texts (`LGPL-2.1.txt`, `LGPL-3.0.txt`, `GPL-3.0.txt`, `MPL-1.1.txt`) plus `SOURCE-MANIFEST.json` (four texts, not five — `Apache-2.0-sharp-win32-x64.txt` ships in the packaged payload but is not part of this source bundle), rejects duplicate/missing components and unsafe members (traversal, absolute path, symlink, hard link), and fails closed with no success manifest | `native-source-validation-test.ts` (12) |
| Strict candidate gate | `validateReleaseDirectory` requires the native source bundle in strict mode; `--historical` (alias `--without-native-compliance`) is the only waiver and still validates whatever is supplied | `community-release-artifacts-test.ts` (25) |
| Native source preparation | new `yarn prepare:native-source --out=… --cache=…` assembles and verifies; a missing input fails closed with the component id and pinned URL; it refuses a non-empty output directory lacking the ownership marker, so the shipped `--out=release-community` cannot add a file to the frozen fifteenth candidate | `release-safety-test.ts` (12) |
| Build output safety | guarded marker-owned output; refuses to delete a non-empty `release-community/`, a frozen path, or a junction into one | `release-safety-test.ts` |
| Update descriptors | the build runner strips electron-builder's `latest*.yml`/`*.blockmap` from the owned output before validation | `release-safety-test.ts` |
| Workflow asset parity | the native source is added to checksums, upload, the required-asset check and `gh release create`, and preparation runs before strict validation. **Superseded 2026-12-09 (§0.5):** this row previously recorded that the prepare step was gated on a seeded cache, that a clean runner therefore skipped it, and that 4 of 9 archives had no pinned checksum so automatic download was not implementable. All of that is now implemented: the gate is gone, provisioning runs unconditionally, and every archive resolves to a trusted pin | `community-workflows-test.ts` (33) |
| File-identity hypothesis | test-only characterization of >2^53 precision loss plus a real-filesystem probe; no `src/` edit | `image-identity-precision-test.ts` (4) |

### 0.2 Measured results this pass

- `yarn test:community` — **292/292, exit 0** (2026-12-09, after the provisioning and Rust-vendor suites were added). The previous pass closed at **260/260, exit 0**; 257/257 was the figure across 20 consecutive Bash + 20 consecutive PowerShell runs before the ownership-guard and gate-agreement tests were added (pre-A1/A2: 248, see §0.4). Companion aggregates on 2026-12-09: `test:native-compliance` 65/65, `test:plugin-policy` 55/55, `test:community-workflows` 33/33, `test:community-release-artifacts` 25/25, `test:community-zip` 9/9, `test:release-safety` 12/12, all exit 0.
- `yarn test:community` **re-run at the shipping state, 2026-12-09T04:2xZ** — **292/292, 0 fail, exit 0**, recorded against `HEAD 5ba31fc5061e8a103a30371bb6a42a226cba9a03` with `scripts/lib/archive-tool.ts` still modified in the working tree. This matters because the earlier 292 figure predates that file's change, and `test:community` includes `archive-tool-test.ts` plus suites that import the module. Same count, but this run covers the tree that produced the seventeenth candidate.
- `validate:release-artifacts --dir=<disposable sixteenth copy>` — **exit 0**; the native source `66402b8…` is now in `SHA256SUMS.txt`.
- Hardened validator on the real sixteenth native bundle (read-only) — **0 problems, 9 components**.
- Frozen fifteenth — strict **fails** (missing notices + native source); `--historical` fails on exactly the two update descriptors. Both are expected historical outcomes; the frozen directories were not modified.

### 0.3 Still blocked — **superseded 2026-12-09 (§0.5, §0.7, §0.8); this list is kept as the state it recorded**

Failure A and Failure B were diagnosed and then **patched under the owner's A1/A2 grant** (§0.4); they are no
longer open. The blocked items as recorded here on 2026-12-08 were:

- **librsvg 2.63.2 Rust crate sources** are still incomplete (need a `cargo vendor --locked` capture).
- **Clean-runner native-source provisioning is not implemented.** The workflow prepare step fails closed, but
the cache it reads is never populated, and 4 of the 9 required archives (`exif`, `fribidi`, `pango`, `rsvg`)
have no pinned `sourceSha256`, so a verifiable automatic download cannot be added without first recording
their exact upstream bytes. Until then the release workflow cannot produce a current candidate on a clean
runner. This is a prerequisite, not a closed gap, and it is not worked around by relaxing validation.
- All K1/K2/K4/K6/K7 legal and environmental gates are open.

**Both technical items above are now stale and must not be quoted as current.** The Rust crates were captured (357 of them, bound to the archive's own `Cargo.lock`, §0.5); all nine archives carry a trusted pin, four of them through `reviewedArchiveSha256` with recorded provenance (§0.5); provisioning measured 9/9 cold and 9/9 offline. What is genuinely still open - and was *not* on this list - is that the workflow has no step producing the Rust payload, so a clean runner fails at the preflight (§0.8). The legal/environmental gates are still open as stated.

See `owner-decisions-packet-2026-12-08.md` for the single consolidated decision request.

### 0.4 A1/A2 production patches (owner-authorized 2026-12-08)

The owner authorized A1 (identity) and A2 (lock liveness) only, via an `ask_user_question` answer on
2026-12-08 (option "Authorize A1+A2 patches (Recommended)"; operative text "Authorize A1+A2 production
patches only", plus the A1/A2 requirements and the mandatory verification below; the answer is a toolResult
record, not a user-role message — see `session-ledger.md` "Grant audit"). Exactly two production files
changed:
`ImagePathSafety.ts` **+17/−7** and `ImageDestinationLock.ts` **+67/−3** (full hunks in
`docs/release/qualification/a1-a2-diffs.diff`). `yarn.lock`, Electron `39.8.10`, the frozen candidates and
all other `src/` files are untouched; no build was run.

**Failure A — precision mechanism proven; the reported aggregate reproduction not captured.** This host's
NTFS volume returns inodes above `2^53-1` (observed: `23925373021956210`, `10133099163133764`).
`fileIdentityKey` built `inode:${dev}:${ino}` from `statSync(path)` numbers, and a double cannot represent
every 64-bit file id: an odd or otherwise non-representable id rounds to a neighbour, so two distinct files
**can** collapse to one key — a necessary mechanism for the reported "two distinct files share filesystem
identity" symptom. No aggregate run captured that specific failure, so as a root cause for it this remains a
code-derived hypothesis, not a reproduction, consistent with packet row A1 and
`image-lock-liveness-investigation.md`. The fix calls `statSync(targetPath, { bigint: true })` and formats the
exact ids as decimal strings via the new `formatFileIdentity(dev, ino)`. Safety guards are preserved: missing
file → `undefined`, non-file (directory or junction) → `undefined`, zero inode → `undefined`, any stat error →
`undefined`. A genuine hard link still collapses to one key; two distinct files with identical bytes never do.

**Failure B — destination-lock `EPERM`.** `attachTempOutputToLock` replaced the lock with a plain `rename`,
which a concurrent reader's open handle can make fail with `EPERM`/`EACCES` on Windows. Publishing now goes
through `publishLockMetadataRetry`, which retries **only** `EPERM`/`EACCES`, re-reads and re-verifies
token+pid ownership before **every** attempt (a lost lock is never overwritten), uses a bounded 6-attempt /
10 ms-linear backoff, and rethrows (fail-closed) on exhaustion or any non-transient error. The initial
ownership check and temp-file cleanup are unchanged.

**Tests, RED → GREEN.** `scripts/image-identity-lock-fix-test.ts` did not load before the exports existed
(RED); after the patch it is 9/9. `scripts/image-identity-precision-test.ts` is 4/4 and pins the corrected
production path to the exact BigInt id on the real filesystem. Existing `image-compress-dialog-test.ts`
stays 25/25 with every assertion preserved.

**Verification actually run after the patch — zero product failures.**

| Gate | Result |
|---|---|
| Full `test:community`, Bash, 20 consecutive | **20/20 pass** (257/257 tests each) |
| Full `test:community`, PowerShell, 20 consecutive | **20/20 pass** |
| Concurrent image stress, 20 rounds × 3 parallel | **20/20 rounds, 0 failures** |
| `image-identity-precision-test.ts` alone, 10× | **10/10 pass** |

Two earlier loops, run before the probe test was corrected, failed 18/20 and then 2/20 — exclusively on
`image-identity-precision-test.ts`, a defective assertion in my own new probe test, never on a product
path. Each was fixed on evidence and the 20 + 20 + stress gates were re-run clean. No assertion was
suppressed and no run was selectively rerun to obtain green.

---

### 0.5 Native-source provisioning (F1) — implemented, measured 2026-12-09

**Measured baseline for this section:** entry `2026-12-09T03:19Z`, HEAD `f4b378ffb4f7a0d7e59a688fbb537b0b71a45cc8`, branch `master`, working tree clean at entry, `origin/master` tracking ref `f4b378ff` (left-right `0 0`). Every figure below was measured after that point, in this tree, and the working tree now additionally carries this pass's uncommitted tooling and documentation changes. No GitHub Actions run, no packaging build and no commit was performed.

**The defect.** `community-release.yml` ran `prepare:native-source` only when `hashFiles('.native-source-cache/*')` was non-empty, and no step in the workflow filled that cache. A clean runner therefore skipped preparation entirely, and the release could not produce corresponding source however the rest of the pipeline behaved. Separately, **four of the nine** LGPL/MPL archives — `exif`, `fribidi`, `pango` and `rsvg` — carried `sourceSha256: ''` because the recipe publishes no checksum for them (cairo, glib, heif, proxy-libintl and vips always carried a recipe checksum; cairo's is `a95ae4f5…`), and the validator skipped the pin check when the pin was blank, so a self-consistent forged archive plus a matching rewritten manifest passed that portion of validation.

**What changed, and how it was verified.**

| Change | Evidence |
| --- | --- |
| `scripts/lib/native-source-provision.ts`: deterministic provisioner — trusted pin or hard failure, every cache hit re-hashed, unique temp file, hash-from-disk before atomic rename, explicit per-pin redirect allowlist, HTTPS-only, bounded size and time, offline verify mode naming missing component ids | `scripts/native-source-provision-test.ts`, 14/14 pass |
| `scripts/provision-native-source.ts` + `yarn provision:native-source` | real cold-cache run below |
| Four blank pins replaced by a separately named `reviewedArchiveSha256` with recorded provenance; `trustedSourcePin()` is now the single source of truth and a blank pin is a hard failure | `native-source-validation-test.ts` negative controls: no-pin, pin-mismatch, self-consistent forged bundle |
| `librsvg` Rust crate sources: `rustCrateSource` had been a prose sentence the validator never read. It is now a structured payload (Cargo.lock + `RUST-VENDOR-MANIFEST.json` + `rust-vendor/` bijection) that strict validation requires, with an explicit `historical` mode for the sixteenth artifact | `scripts/rust-vendor-test.ts`, 12/12 pass |
| `scripts/capture-rust-vendor.ts` + `yarn capture-rust-vendor` | captured **357 crates**; `Cargo.lock` sha256 `e79e2a2735a0b5b151bb4133becd3008223fabedd34a8b787a872edab9854941`, identical to the lockfile inside the pinned librsvg 2.63.2 archive; toolchain `rustc 1.100.1 (20ddd0171 2026-11-25)` |
| Helper module pins were fabricated: `24a71ba4…`, `8b0d9e4c…` matched neither the checked-in notices nor `go.sum`, and were never compared to anything. Corrected to the raw upstream licence bytes (`cf248820…` go-winio v0.6.2, `2d36597f…` x/sys v0.10.0), which are byte-identical to the checked-in notices, plus the `go.sum` `h1:` digest as an independent module-level anchor; the comparison is now enforced | `native-compliance-test.ts`: drift and CRLF-transform cases |
| Workflow: provisioning and a Rust-vendor preflight run before packaging; the `hashFiles` gate is gone; preparation assembles verified inputs with `--no-provision` | `community-workflows-test.ts`, 33/33 pass |

**Measured cold-cache provisioning, 9 of 9 (real network, real bytes).** `yarn provision:native-source --cache=<disposable>`: cairo `a95ae4f5…` (recipe pin, fetched with the curl transport), exif `32e59145…`, fribidi `ab015bb0…`, glib `b67a1cf3…`, heif `fd903606…`, pango `67b20e56…`, proxy-libintl `f7a1cbd7…`, rsvg `39fd9027…`, vips `5024b4b3…` — all nine matched their pins. The immediate `--offline` re-verification of the same cache passed 9/9 in 0.77 s with no network access. The four previously unpinned archives were independently re-fetched from their pinned URLs and reproduced the historic bytes exactly, which is what the recorded provenance states.

**Two real defects this measurement found, both fixed.** GitLab answered `406` to Node's fetch for cairo's URL and `200` to curl for the same URL and headers, so a fetch-only provisioner could not obtain cairo at all; the module now drives curl itself (no `-L`, so every hop still passes the allowlist). GitHub answers the libheif release-asset download with a redirect to `release-assets.githubusercontent.com`, which was not an allowed origin, so libheif could not be provisioned; the host is now listed for `github.com` pins. Both were found by running the provisioner against the live origins, not by reasoning about it.

**What this does not establish.** No GitHub Actions run has executed (the workflow change is static and locally tested only). No packaging build had run when this section was written — one has since (§0.7). Provisioning proves that pinned upstream bytes are obtainable and verified from a clean cache; it says nothing about the Rust crate payload, which the workflow preflight requires but no step produces (§0.8). It does not establish redistribution rights for any component, and the release verdict is unchanged: **BLOCKED FOR PUBLIC RELEASE**.

### 0.6 Owner grants recorded 2026-12-09, and what was done with them

The owner's answer to the consolidated packet, recorded verbatim:

```
COMMIT_LOCAL=YES
PUSH=NO
CI_DISPATCH=NO
BUILD_17=YES
PUBLICATION_DESTINATION=ramhaidar/EnvForge-Community
PUBLICATION_REF=master
PUBLICATION_AUTHORIZED=NO
LEGAL_CLEARANCE=NO
```

**Local commit — done.** `5ba31fc5` (`feat(release): provision pinned native sources and capture librsvg Rust crates`), 21 files, 1,879 insertions, 74 deletions, parent `f4b378ff`, working tree clean afterwards. The earlier "16-file" figure in §0.5 counted modified tracked files only; the diff is 21 paths because five of them are new files (`scripts/lib/native-source-provision.ts`, `scripts/provision-native-source.ts`, `scripts/capture-rust-vendor.ts`, `scripts/native-source-provision-test.ts`, `scripts/rust-vendor-test.ts`). Every path was reviewed before staging and staged by explicit path — no `git add -A`, no amend, no reset. Nothing in the commit is a credential, a downloaded archive, a generated executable or personal data. The `PRIVATE KEY` text does appear in the tree in places that are all test fixtures, negative detectors or documentation, never a real key: `community-release-artifacts-test.ts:249` and `community-release-artifacts.ts:159` (the retired-header scan and its fixture), `community-host-store-test.ts`, `plugins/opensearch/tests/tls.test.ts`, and two Go tests that encode a throwaway PEM block (`unix_business_test.go`, `unix_ca_test.go`). None of those files is part of this commit except the two `community-release-artifacts*` entries, which are the detector and its fixture.

**Remote verification (read-only, no push).** `origin` is `https://github.com/ramhaidar/EnvForge-Community.git`; `git ls-remote --symref origin HEAD` reports `ref: refs/heads/master HEAD` with `f4b378ff` and `refs/heads/master` at `f4b378ff`, equal to this clone's tracking ref. Local `HEAD` is therefore exactly **1 commit ahead** of the remote, and that commit is not published. Repository visibility was not read: it needs an authenticated API call, and nothing in this pass was authorized to make one.

**Not done, by explicit instruction:** no push, no workflow dispatch, no tag, no release, no upload. `PUBLICATION_AUTHORIZED=NO` and `LEGAL_CLEARANCE=NO` mean the technical work below does not move the release verdict.

### 0.7 Seventeenth build — built, validated, preserved 2026-12-09

Provenance: isolated worktree at `D:\Mise\builds\seventeenth-src` checked out from commit `5ba31fc5`, **plus one uncommitted release-tooling fix** described below. `yarn install --frozen-lockfile` (lockfile unchanged), `node_modules` never copied from another tree, and the build ran via `yarn build:win:community` with `BUILD_EXIT=0` in 5 min 9 s. The fifteenth (`release-community/`) and sixteenth (`D:\Mise\builds\sixteenth\`) were not written to; the fifteenth's two executables still hash to `424a60a3…` and `02e007b3…`, matching §1.1.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `EnvForge-Community-Setup-4.21.1.exe` | 155,450,375 | `31be3e338c0ddebd49b06e690f51236fdcd95dedd5e4b7afbc683278e73393e2` |
| `EnvForge-Community-Portable-4.21.1.exe` | 155,171,251 | `9c81e731f3cc47a54851a0dd36f580ec3f0c19b0c7864c47343ea48d1e68a27d` |
| `EnvForge-Community-libvips-8.18.7-source.tar.gz` | 28,065,474 | `cfc2df6713ce205e7e9087c2d504830fac0e661432be7654ec8b4f842f4725cf` |
| `EnvForge-Community-native-source-8.18.7.tar.gz` | 142,153,312 | `5ee9d8cc41b9db80be6ed7f5fc11f6209fb7fd4beab3de558356a84c97f57703` |

Candidate preserved at `D:\Mise\builds\seventeenth\`; `SHA256SUMS.txt` written by the strict validator, which exited 0.

**Verified on the packaged candidate, not inferred:** no `latest*.yml` or `*.blockmap` anywhere in the release directory; `win-unpacked/resources/legal/licenses/` carries the five licence texts, `COMPLIANCE-MANIFEST.json` and the 32 notices; `win-unpacked/resources/app.asar.unpacked/node_modules/@img/sharp-win32-x64/lib/` carries `libvips-42.dll` and `libvips-cpp-8.18.7.dll`; the asar still contains the A1 literals (`No images selected for compression`, `Save location is required before starting compression`, `Backup directory is required when overwrite source files is enabled`) and the A2 literal `envforge-image-recovery-lock`, so both patches are in the payload even though the bundle is minified. The native-source bundle contains the nine archives, `Cargo.lock`, `RUST-VENDOR-MANIFEST.json` and 357 `rust-vendor/` crate directories.

**GUI acceptance.** The packaged portable executable launched and rendered its first-run screen: window `EnvForge Community`, branded module chooser listing Site/PHP/Node.js/Java/Python/Go/.NET/Ruby/Rust and the AI Coding section, `Apply and start` active, no missing assets or blank panes. This is a launch-and-render check, not a full interactive acceptance pass; K7 still calls for an independent clean-environment observer.

**A new defect this build found, and the fix that is NOT yet committed.** Assembly failed first with `tar listing failed … spawnSync C:\WINDOWS\System32\tar.exe ENOBUFS`: Node's default 1 MiB `maxBuffer` is exceeded by `tar -tzf` once 357 vendored crates are inside the bundle, and the error surfaces as an opaque buffer overflow rather than a tar error. `scripts/lib/archive-tool.ts` now passes a bounded 64 MiB `maxBuffer` on the three listing calls. With that change the bundle assembled and verified. **The fix is left uncommitted deliberately** — the owner's commit grant covered the reviewed 21-path diff, and this one is a separate change that should be reviewed on its own. The candidate above is therefore built from `5ba31fc5` plus that uncommitted tooling change; that provenance must be carried with it.

**What this does not prove.** The build is unsigned (`CSC_IDENTITY_AUTO_DISCOVERY=false`), it was not installed through the NSIS installer, no clean VM or Sandbox run exists, and nothing has been uploaded. The verdict remains **BLOCKED FOR PUBLIC RELEASE**.

### 0.8 Clean-runner path is still not executable — confirmed defect, 2026-12-09

§0.5 and §0.7 said the only things left were a GitHub Actions run and a packaging build. **That was wrong, and this section records the correction.** Verified against the workflow and `package.json`:

- The provisioning step (`.github/workflows/community-release.yml:262-272`) runs `yarn provision:native-source`, and that command fills **only the nine archives**. `scripts/provision-native-source.ts` has no Rust handling at all.
- The next step, "Preflight the librsvg Rust crate sources" (`:274-286`), hard-fails when `.native-source-cache/rust-vendor`, `.native-source-cache/Cargo.lock` or `.native-source-cache/rust-toolchain.txt` is absent.
- **No workflow step creates those three paths.** `yarn capture-rust-vendor` (`package.json:105`) is never invoked anywhere in `.github/`; its only mention there is a comment at `:280` describing it. There is no `actions/cache` restore either.

Consequence, stated plainly: on a clean runner the job now fails at the preflight, before packaging — which is a better failure than the old silent skip, but it is still a failure. The corresponding-source path is executable **on this machine only**, because the Rust payload was captured by hand into `node_modules/.cache/native-compliance` and, for the seventeenth build, copied into the isolated checkout's `.native-source-cache`. My own §0.7 run reproduced exactly that shape: the payload was copied in, never produced by a pipeline step.

What closing it requires (not done, and not authorized): either invoke `capture-rust-vendor` in the workflow before the preflight, or cache the payload between runs and populate it once. Either choice needs a decision about network access and time on the runner, so it is a change to propose, not to smuggle in.

**This does not invalidate measured results.** The nine-archive provisioner really did run 9/9 cold and 9/9 offline; the Rust vendor really was captured with 357 crates bound to the archive's `Cargo.lock`; the seventeenth candidate really was built and validated. What was overstated is that a clean runner could do the same unaided.

### 0.9 Requirement §3.2 (standard release sequence, canonical command) — not done

The task required one defined standard release sequence and, if `build:win:community` stays binary-only, an explicit canonical full-release command. Confirmed absent: `package.json` offers only `build:win:community`, `build:win:community:nsis` and `build:win:community:portable`, with no full-release script; `scripts/run-community-build.mjs:76` assembles the libvips source bundle and never the native-source bundle, so build plus source assembly plus validation remain three separate manual commands; and no document labels `build:win:community` as binary-only or names a canonical sequence. The ordered list exists only as the workflow's step order, which — per §0.8 — does not currently run end to end on a clean runner. Recorded as an unmet requirement, not as delivered.

### 0.10 Windows dependency installation — both defects fixed, isolated install completes (2026-12-09)

**Root cause, confirmed by isolation.** `@xpf0000/node-window-manager@0.0.16` compiles a C++/WinRT translation unit whose `base.h` routes `WINRT_IMPL_RoOriginateLanguageException` and `WINRT_IMPL_RoGetActivationFactory` through `/alternatename` shims; the real symbols live in `WindowsApp.lib`, and neither the package's build configuration nor node-gyp's default `LINK` includes it. Probe: in a shell initialized by `vcvars64.bat`, appending `WindowsApp.lib` to `LINK` before `node-gyp rebuild` produced exit 0 with both symbols resolved and an addon that loads. Baseline log preserved at `.native-source-cache/diagnostics/baseline-rebuild.log` (`LNK2001` ×2, `LNK1120`).

**Fix landed in the repository (uncommitted).** New `scripts/install-community-deps.mjs` exposes `yarn deps:install`. It initializes the Visual Studio x64 developer environment (explicit `ENVFORGE_VS_INSTALL_DIR`, then `VSINSTALLDIR`/`VCINSTALLDIR`, then standard install paths, then `vswhere`), captures the developer environment through `vcvars64.bat`, resolves `WindowsApp.lib` from `LIB`, the Windows SDK layout or `ENVFORGE_WINDOWS_APP_LIB`, and appends it to `LINK` without duplicating an existing entry. It refuses re-entry, propagates the child exit code, resolves Yarn from `PATH` with a Corepack fallback (this machine has no `yarn` shim, only `corepack`), and spawns a `.cmd` launcher through `cmd.exe` with the canonical quoted form. Both community workflows and the release preflight error now point at this command; `yarn install` is no longer invoked directly by them. Environment lookups are case-insensitive (`getEnv`/`setEnv`) because Windows spells the variable `Path` in cmd- and PowerShell-launched processes while a plain `{ ...process.env }` copy stays case-sensitive: the first version resolved Yarn from `env.PATH`, so `yarn deps:install` refused to install from PowerShell and could only work from a shell that happens to export `PATH`. Reproduced live in the isolated copy and corrected before this report was finalised.

**Tests.** `scripts/community-deps-install-test.ts` is 25/25, and the guarantee is red-green: deleting the single `LINK` append line fails three of them, and reverting the case-insensitive `PATH` lookup fails the two PowerShell cases (`Path` spelling, and a full install whose environment carries `Include`/`Lib`/`Path`). `test:community` is 332/332. `test:plugin-policy`, `test:native-compliance`, `test:community-release-artifacts`, `test:community-workflows`, `test:community-zip` and `test:release-safety` all exit 0; `git diff --check` is clean. `actionlint` is not installed on this host, so workflow YAML was validated only by the workflow test suite.

**Clean-room result for the original defect.** In `D:\Mise\builds\envforge-deps-qual-20261209T061909Z` (source copy, no `node_modules`, no `.git`; the Yarn and Electron download caches were reused, not cold) the dependency compiled: `build/Release/addon.node`, 352,256 bytes, 33 native exports, `captureWindow` is a function. It loads under Node 24 and under Electron 39.8.10 (`ADDON_LOADED_OK`), and `yarn.lock` stayed byte-identical at `5de3efc426b49a6e04854a6ae02215d9b9fd0d8e24024b4211a44e7cb68c7e07` with `electron` still `^39.8.10`. The reported linker failure is therefore resolved in an environment that had no prior `node_modules`.

**Second prerequisite, found by that run, then resolved.** `node-pty@1.2.0-beta.15` sets `SpectreMitigation` in its `binding.gyp`, and the Mise Build Tools toolset had no `VC\Tools\MSVC\14.51.36231\lib\spectre\x64`, so MSBuild failed with `MSB8040` for `conpty.vcxproj` and `conpty_console_list.vcxproj`. That is not caused by this change and cannot be fixed in the repository without weakening a third-party hardening flag or skipping that module's rebuild; the supported fix is the matching Visual Studio component. Measured against the official Visual Studio 18 Release catalog (`VisualStudio.18.Release.chman` → `VisualStudio.vsman`, version 18.13.12501.278): the unversioned `Microsoft.VisualStudio.Component.VC.Runtimes.x86.x64.Spectre` resolves to MSVC 14.52 packages, while the pinned `Microsoft.VisualStudio.Component.VC.14.51.x86.x64.Spectre` depends on `Microsoft.VC.14.51.CRT.x64.Desktop.spectre` 14.51.36254, whose VSIX payload path is `Contents/VC/Tools/MSVC/14.51.36231/lib/spectre/x64` — exactly the installed toolset. That VSIX was downloaded from the catalog URL, its SHA-256 checked against the catalog (`d806ef641124a6ace9cf5c7f8eaf3b83730c8d79dd67177b55accd572361029d`), and its 73 files installed with elevation. The toolset went from 1,599 to 1,672 files and nothing else in it changed: `VCToolsInstallDir` is still `…\14.51.36231\` and `cl` still reports 19.51.36257. The payload was installed directly rather than through `setup.exe modify`, because the instance is not registered with the Visual Studio Installer and the installer route would also pull `Microsoft.VisualStudio.Component.VC.14.51.x86.x64`, a toolset upgrade the authorization forbids. `Get-AuthenticodeSignature` reports `UnknownError` for a VSIX, so integrity rests on the catalog hash. The wrapper still detects a missing directory before installing and stops with the component ID.

**Isolated clean install now completes.** In `D:\Mise\builds\envforge-deps-qual-20261209T1358Z` (fresh source copy, no `node_modules`, no `.git`; the Yarn and Electron download caches were reused, not cold) `corepack yarn deps:install` exits 0 in 83 s: `@electron/rebuild` rebuilds `@xpf0000/node-window-manager`, `dtrace-provider` and `node-pty` at `electronVersion=39.8.10`, producing `build/Release/conpty.node` and `conpty_console_list.node` from source, and `yarn.lock` stays byte-identical at `5de3efc426b49a6e04854a6ae02215d9b9fd0d8e24024b4211a44e7cb68c7e07`. Under Electron 39.8.10 (`process.versions.node` 22.22.1) the window-manager addon loads and `node-pty` spawns `cmd.exe` with exit code 0 and its marker on the pty stream. All eight mandatory suites then pass (§3), and `git diff --check` is clean.

**Consequence.** Both prerequisites are met, so the repository command finishes in an isolated installation on this machine. The verdict does **not** change: the open blockers are legal and organizational (§2.2, §7), and the installation wrapper itself is still uncommitted.

## 0.11 Packaged GUI acceptance — seventeenth candidate (2026-12-09)

First interactive sweep of a packaged candidate in this programme; the earlier "no GUI capability" statements are historical. Full log, environment and clean-up: `packaged-gui-seventeenth.md`.

- **PASS on the packaged portable**, hash `9c81e731…` re-verified after copying to `D:\Mise\temp\gui-qual-20261209T0700Z\`: first-run stack chooser and branding, the complete sidebar after "Show all modules", Redis module page (Service/Version/Configuration/Log), the Tools grid and Image Compression shell, the About page, and feedback export, which wrote `envforge-feedback-1796799771022.txt` with the message and the Electron 39.8.10 user agent and displayed "Nothing was sent to any server". Shutdown was clean: `CloseMainWindow` plus targeted termination of the seven PIDs this launch created, zero remaining, no pre-existing process touched. `%APPDATA%\envforge-community` was not written (its last write, 2026-12-08 09:27:11, predates the run); the data root was adjacent to the executable.
- **NOT PASS, undiagnosed:** after the first image was added, three further adds (colliding basename in another directory, the folder itself, and a distinct filename) closed their dialogs without adding a row and without an error. Compression with colliding names therefore could not be executed in the packaged app. The batch planner is covered by `image-compress-dialog-test.ts` 25/25, but that is not a packaged observation. Reproduce by hand or drag-and-drop before filing it as a product defect; the driver's dialog handling is not excluded as the cause.
- **NOT RUN:** Redis Start/Stop and the occupied-port notification — the portable data root holds no managed Redis library and the Version tab offers only network `Install`; the Laragon 7.4.0 binary used by REDIS-02a is present on the host but not registered in this build. Interactive node-pty — this build exposes no terminal surface; the headless Electron 39.8.10 spawn evidence in §0.10 stands and is not a GUI result. Installer lifecycle, clean machine, coexistence and plugin lifecycle remain out of scope here.

**What this does not establish.** It is one launch on a developer host, not a clean VM; the binary is unsigned; no installer ran; and one packaged surface produced an anomaly that must be reproduced before it is characterised. K4, K5, K7 and the plugin lifecycle are untouched.

## 0.12 Authorized compliance and environment pass — 2026-12-09, second half

Owner grants in force for this pass: `K1_INVESTIGATION`, `K2_COMPLIANCE_REMEDIATION`, `K4_SANDBOX_VM`, `K5_OFFICIAL_FLYENV_TEST`, `K6_TRADEMARK_INVESTIGATION`, `K7_INSPECTION_AND_PREPARATION`, `PL_FIXTURE`, `COMPUTER_USE` = YES. `LEGAL_CLEARANCE`, `BUILD_18_LOCAL`, `CI_DISPATCH`, `COMMIT`, `PUSH`, `TAG`, `PUBLICATION` = NO. No commit, push, tag, dispatch, build, publication or remote change occurred.

**K4 — the environment became available, with one owner gate left.** The host is Windows 11 IoT Enterprise LTSC 26100.1742, 15.8 GB RAM, 8 logical cores, hypervisor not running, no VM tooling installed. `Containers-DisposableClientVM` (Windows Sandbox) **exists** on this image and was disabled; it was enabled by elevated `dism /online /enable-feature /all /norestart`, which completed successfully. `CBS RebootPending` is now true, `WindowsSandbox.exe` is staged but not yet present, `VirtualMachinePlatform` remains disabled until the reboot completes. **No reboot was performed**; it is an owner gate. Until it happens, K4, K5 and the in-sandbox half of PL stay NOT RUN, and this host is still not a clean environment.

**K7 — inspection complete, configuration prepared, nothing applied.** `k7-release-environment-prep.md`. Identity re-verified (HEAD = remote = `6399752e`; public; `admin:true`; plan `pro`; 0 environments; 2 workflows). Two corrections to earlier assumptions: a `mode=validate` dispatch does **not** consume the protected `release` environment (only the publish path references it), and `scripts/release-upload-admission.mjs` hard-codes `allow_binaries=false` for validate on **every** repository, so validate can never upload an artifact — while `dry-run` on a private repository can. Also recorded: `gh` in this working directory resolves to upstream `xpf0000/FlyEnv`, so every remote command must pass `-R ramhaidar/EnvForge-Community`.

**K1 — scope determined, not declared.** `k1-license-evidence.md` §5. One operative licence text exists in the tree (BSD-3-Clause at the root, unchanged since the author added it); `"license": "MIT"` in `package.json` is metadata with no matching licence text, and no file carries an SPDX header. Modified source and compiled binaries can be read as BSD-3-Clause redistribution with the notice retained; binding the author to that reading requires their word. `package.json` was **not** changed; the drafted upstream message quotes a stale commit and must be refreshed before any send, which remains an owner action.

**K2 — formats specified.** `k2-distribution-formats.md`. The installed NSIS build is the only format whose obligations are satisfiable as currently built; the portable satisfies corresponding source but only partially satisfies library replacement, because it re-extracts to `%TEMP%` on each launch; an extractable ZIP would satisfy replacement fully and is not produced today. `plugins/*` carries no licence in any subtree and is public source, so excluding it from a binary does not remove the exposure. Four scoped corrections are proposed; none applied, because each is either a rights declaration or a new packaging surface.

**K6 — screening extended, clearance still impossible here.** `k6-name-search.md` §2-§3. Registry screening could not be repeated: no web-search or trademark API is configured and the registries need interactive sessions. The software namespace was measured instead — 57 GitHub repositories named `envforge`, 4 npm packages, and a live PyPI `envforge`. That is confusion-risk evidence in the same domain, not a clearance opinion.

**PL — fixture built and served, lifecycle not yet run.** Two MIT-0 versions (`1.0.0`, `1.1.0`) generated under `D:\Mise\temp\pl-fixture` with pinned SHA-256s, registries computed from the artifacts, and an HTTPS origin verified serving them byte-identically (`localhost:8443`). PL-01..PL-09 have still not been driven in the packaged app: that is the post-reboot step.

## 0.13 In-sandbox K4 and K5 run — 2026-12-09, after the reboot

Windows Sandbox exists on this host now (`WindowsSandbox.exe` present, `HypervisorPresent = True`) and three scripted runs were executed inside it. Full evidence: `k4-k5-sandbox-run-2026-12-09.md`.

The sandbox is Windows 11 Enterprise LTSC 26100.1591, 8 GB RAM, 8 logical processors, account `WDAGUtilityAccount` in Administrators, and **`EnableLUA = 0`**. That setting decides two matrix rows permanently: UAC and SmartScreen prompt behaviour cannot be observed in a Windows Sandbox, and the sandbox is not a non-admin client.

Candidate integrity was recomputed inside the VM against the read-only mapping and matches every recorded hash, including the native-source archive `5ee9d8cc…` which had not been hashed from a second location before.

**K4, partially observed.** Silent NSIS install exits 0 and lands in `%LOCALAPPDATA%\Programs\EnvForge`; the uninstall record is `EnvForge Community 4.21.1` with an empty install path; Desktop and Start Menu shortcuts carry the product name; the app launches, stays alive, closes, and leaves 0 processes; silent uninstall exits 0 and leaves `%LOCALAPPDATA%\Programs\EnvForge-Community-Data` behind. The portable is a self-extracting launcher: it stages the real application under `%APPDATA%` and creates its data root beside the exe. Still NOT RUN: non-admin, Redis, sharp, node-pty, `@xpf0000/node-window-manager`, and every prompt row. **Corrected 2026-12-09 late:** the earlier line here said `%APPDATA%\flyenv-updater` appears on install and is removed on uninstall. Re-testing with inert sentinels (§0.14) shows the community installer creates neither `flyenv-updater` nor `envforge-updater`, and both sentinel files survived two full install/uninstall cycles unchanged.

**K5, answered for installation and simultaneous running.** The official build came from the official channel only: release `v4.21.2`, asset `FlyEnv-Setup-4.21.2.exe`, 157,099,648 bytes, SHA-256 `bfe35bc5…` equal to the digest the release API publishes. Both products install side by side with distinct directories, uninstall records, shortcuts, roaming and local data roots, no autostart entries and no protocol handlers, and both ran at the same time. The remaining sub-check is independence on uninstall.

**Fixture transport.** `certutil -addstore -f Root` in the VM succeeded and `https://localhost:8443/registry.json` returned 200 (791 bytes) with the artifact at 2840 bytes; `https://127.0.0.1:8443` was rejected because the certificate carries `DNS:localhost` only. The `-user` store variant hangs in this environment and is unnecessary.

**What the sandbox cannot do for us.** Input injection into the VM window fails on this host (`click` cannot move the cursor even at host coordinates), but the packaged renderer is drivable over a debug port, so the plugin lifecycle was exercised programmatically. **This paragraph was wrong and is superseded by §0.14.** The source does persist, and the catalogue fetch is attempted; it is rejected by certificate verification for the private fixture CA. The wrong `<runpath>/server/plugins.json` path is corrected there too. PL-03..PL-09 remain unrun for a different reason.

---

## 0.14 Late 2026-12-09 sandbox runs — corrections and new evidence

Stage letters P–Y in `k4-k5-sandbox-run-2026-12-09.md`; raw transcripts `report-p.txt` … `report-y.txt` under `D:\Mise\temp\pl-fixture`.

**Wrong plugin state path, corrected.** `pluginsRoot = join(dirname(global.Server.BaseDir!), 'plugins')` and `statePath = join(dirname(this.pluginsRoot), 'plugins.json')`, with `global.Server.BaseDir = join(runpath, 'server')`, resolve to `<runpath>/plugins.json` and `<runpath>/plugins/` — not `<runpath>/server/plugins.json`. For the installed build the runpath is `%LOCALAPPDATA%\Programs\EnvForge-Community-Data`, which exists before any plugin activity and carries `mcp\flyenv-mcp-stdio.mjs`.

**The source persists.** After adding `https://localhost:8443/registry.json` the state file holds `{ "version": 2, "plugins": {}, "sources": [ "https://localhost:8443/registry.json" ] }`, and the app's own IPC returns `application:plugin-sources` → `{"code":0,"data":[{"url":"https://localhost:8443/registry.json","official":false}]}`. `application:plugin-installed` → `{"code":0,"data":[]}`.

**The catalogue works, and the fixture is refused at TLS.** With the main process under its Node inspector and `node:http`/`node:https` wrapped, one `application:plugin-market-list` produced two official-registry requests returning 200, and two fixture requests failing with `UNABLE_TO_VERIFY_LEAF_SIGNATURE — unable to verify the first certificate`. The reply carried 13 entries, all `official:true` from `https://oss.macphpstudy.com/plugins/registry.json`, and the fixture server logged no request at all because the handshake never completed. `NODE_EXTRA_CA_CERTS` pointed at the fixture CA, visible to the main process, changed nothing; Electron's Node TLS uses BoringSSL and its own trust bundle, so a private fixture CA is not trusted without a build-level CA injection or disabling verification, and disabling verification is out of bounds. Axes cleared individually: saved state, `validateFetchUrl` URL policy, proxy selection (`netsh winhttp show proxy` = direct, no proxy env), and the Axios transport itself. Axes not reached: HTTP status handling, JSON schema at runtime, platform filtering, `apiVersion`, refresh races. PL-01..PL-10 therefore stay NOT RUN with one prerequisite: a registry served over a chain Electron already trusts.

**A real UI defect, independent of the fixture.** `src/render/components/Setup/Plugins/index.vue:426-444` renders the green dot and `setup.pluginsSourceConnected` for every configured source with no health data behind it. "Connected" means "configured". In the instrumented runs a failing source also produced no `console.warn` in any sink the app keeps, so a broken registry is silent in the UI. A source-status change is proposed in `plugin-qualification.md`, not applied.

**Upgrade over the preserved build — PASS for data preservation.** `D:\Mise\builds\sixteenth\EnvForge-Community-Setup-4.21.1.exe` (155,447,973 B, SHA-256 `8ed29c9651e7b6686dcd5dd0ade77fd760b4e0594c408085801c5b0d7b54069c`) installed and launched; a marker written into `%LOCALAPPDATA%\Programs\EnvForge-Community-Data` and `user.json` (1,447 B, SHA-256 `02e73736a9a31e3877063add1598a1dafb2716aecb400de0a37bbbc044bf81f6`) were recorded; the seventeenth build installed over it (exit 0) and its relaunch left the marker unchanged and `user.json` byte-identical (`FileVersion 4.21.1`, uninstall `InstallLocation` empty). Both artifacts share version 4.21.1, so this proves reinstall data preservation, **not** a version-changing upgrade.

**Updater-cache isolation — no shared-cache deletion reproduced.** Inert sentinels under `%APPDATA%\flyenv-updater` and `%APPDATA%\envforge-updater` survived two full install/uninstall cycles with contents intact (`Uninstall EnvForge.exe`, exit 0 each time, install directory removed). The community installer creates neither directory.

**K2 inventory.** `fs-native-extensions` ships 13 platform prebuild directories (1,375,352 B) in the x64 payload; only `win32-x64` loads. Recorded in `k2-native-component-evidence.md` §2b as a notice/inventory item, not a runtime failure.

**Still open after these runs:** PL-01..PL-10 (trust-chain prerequisite), the image-picker anomaly (native dialog cannot be driven by the debug-port harness, so it is NOT RUN), Redis GUI lifecycle, native-module entry-point checks, portable shutdown harness, CI validate run, and every legal gate.

---

## 0.15 Final closeout pass — source-status correction, TLS chain, uninstall independence (2026-12-09T10:49Z)

### 0.15.1 Plugin source status — diagnosed, fixed at source level, tested

The defect stated in §0.14 is now fixed in source. The renderer no longer prints `Connected` for a source that was never reached; the status is derived from the same registry round that produces the catalogue.

| Path | Change |
|---|---|
| `src/shared/plugin/PluginSourceStatus.ts` (new) | `PluginSourceStatus` (`unknown`/`connected`/`failed`), `PluginSourceFailureCode` (`certificate`, `network`, `timeout`, `http`, `schema`, `blocked`, `unknown`), `classifyPluginSourceError`, `sanitizePluginSourceDetail` (strips userinfo, query, fragment, stack frames, control characters, caps at 200 chars), `pluginSourceStatusLabelKey` |
| `src/main/plugins/PluginManager.ts` | `listCatalogReport()` returns `{ generation, catalog, sources }` from one registry round; `listCatalog()` delegates to it so existing array consumers are unchanged and no second fetch is added. A source removed while its request is in flight is dropped from both lists. `loadCatalog` wraps parse/schema rejection as `Invalid plugin catalog: …` so the failure is classified, not guessed |
| `src/main/core/IPCHandler.ts` | additive `application:plugin-market-report` returning the report; `application:plugin-market-list`, `plugin-sources`, `plugin-installed` and the install/toggle/uninstall handlers are untouched |
| `src/render/components/Setup/Plugins/controller.ts` | `refresh()` consumes the report (catalogue, sources and generation from one call), keeps the `refreshSeq` guard, and maps freshly added/removed sources to `state: 'unknown'` |
| `src/render/components/Setup/Plugins/index.vue` | per-source text label, dot class and, for failures, the sanitized detail line — no colour-only signal |
| `src/lang/en/setup.json` | `pluginsSourceFailed`, `pluginsSourceUnknown`, `pluginsSourceEmpty`, `pluginsSourceChecking`; the other 42 locales inherit through `fallbackLocale` (`src/lang/runtime.ts`) |
| `package.json` | `test:plugin-source-status` added and the file appended to `test:plugin-policy`, which both CI workflows run |

The status is ephemeral; the persisted state schema is unchanged (`version: 2`, `plugins`, `sources`), and no TLS bypass, permissive agent, `rejectUnauthorized=false`, smoke admission or official-market repointing was added.

**TDD record.** `plugins/tests/plugin-source-status.test.ts` was written first and run red: `MODULE_NOT_FOUND`, then three failing assertions — the invalid-schema code, the unconditional `pluginSourceConnected` in `index.vue`, and the missing locale keys — while the manager-level cases already passed. It is now **16/16, exit 0**, covering: populated catalogue, valid empty catalogue, invalid schema, TLS failure with no false `Connected`, timeout vs non-200, partial success across two sources, failure→success recovery with a newer generation, two overlapping refreshes returning self-consistent reports, removal while a request is in flight, official/community separation, canonical source identity, diagnostic redaction, error classification, label mapping, the renderer negative control, and the locale keys. `test:plugin-policy` **71/71, exit 0**; `test:community` **332/332, exit 0**; `vue-tsc --noEmit` reports no error in any file this pass touched (the repository still has pre-existing errors in `src/render/core/Module.ts`, `ModuleCustomer.ts` and `src/render/util/NodeFn.ts`). The seventeenth candidate predates this change and was **not** re-tested for it: packaged status retest is pending a new expressly authorised candidate.

### 0.15.2 Why the fixture cannot be trusted — chain facts, not TLS weakening

The presented chain is **one self-signed certificate**, not an incomplete chain: `certs/fixture.cer` and `certs/fixture-ca.pem` are the same certificate (SHA-256 fingerprint `BD:C7:28…73:35`, serial `22CBAF70…`, subject = issuer = `CN=127.0.0.1`, SAN `DNS:localhost` only, no `basicConstraints`). Measured, in this order:

| Client | Result |
|---|---|
| Node 24, default trust | `DEPTH_ZERO_SELF_SIGNED_CERT` |
| Node 24, `NODE_EXTRA_CA_CERTS=certs/fixture-ca.pem` | **OK 200** |
| Electron 39.8.10 main-process `node:https`, default trust | `UNABLE_TO_VERIFY_LEAF_SIGNATURE` |
| Electron 39.8.10 main-process `node:https`, same `NODE_EXTRA_CA_CERTS` | `UNABLE_TO_VERIFY_LEAF_SIGNATURE` |

So the certificate and the anchor file are valid, and the failing layer is Electron's own TLS trust store: it honours neither the Windows Root store nor `NODE_EXTRA_CA_CERTS` for this chain. That is why the VM Root-store add in §0.14 changed nothing. PL-01..PL-10 remain NOT RUN for one environmental prerequisite: a registry served over a chain the packaged runtime already trusts. Making a private fixture work would need a production change (CA injection or verification bypass), which is out of bounds.

### 0.15.3 Official/community uninstall independence — both orders, fresh sandboxes

Stages Z and Z2, `report-z.txt` and `report-z2.txt`; sandbox OS 10.0.26100, account `WDAGUtilityAccount` (administrator, `EnableLUA=0`), candidate `31be3e33…393e2`, official `FlyEnv-Setup-4.21.2.exe` `bfe35bc5…9de050` (the hash the release API publishes).

| Order | Action | Result |
|---|---|---|
| Z | install both, uninstall Community | Community install directory removed; **official install directory, `FlyEnv.exe`, uninstall record `FlyEnv 4.21.2`, both shortcuts and its data sentinel intact**; official relaunched and stayed up 25 s with 13 owned processes |
| Z2 | install both, uninstall Official | Official install directory and executable removed, its uninstall record gone; **Community install directory, `EnvForge.exe`, uninstall record `EnvForge Community 4.21.1`, both shortcuts and its data sentinels intact**; Community relaunched after the official uninstall and stayed up with 13 owned processes |

Observation, not a defect ruling: the Community uninstall leaves both `%APPDATA%\EnvForge-Community` and `%LOCALAPPDATA%\EnvForge-Community-Data` behind (§0.13 recorded the local half), and the official uninstall likewise left `%APPDATA%\FlyEnv` and `%LOCALAPPDATA%\FlyEnv-Data` behind in Z2 while removing its install directory and uninstall record. The official updater cache `%APPDATA%\flyenv-updater` was present after Z (where the official product stayed installed) and absent after Z2 removed that product, so it is the official uninstaller's own directory to remove; the Community installer creates neither `flyenv-updater` nor `envforge-updater` and its uninstall removed neither (§0.14, stage Y).

### 0.15.4 Repository and CI state re-measured

HEAD `ea5fb897` = `master` = remote `origin/master` (`ramhaidar/EnvForge-Community`, pushed `2026-12-09T10:41:28Z`); the earlier `origin`= `ramhaidar/FlyEnv` note and the `6399752e` figures are historical. `community-release.yml` still takes `version`, `mode` (default `validate`) and `legal_clearance`, and `environment: release` is attached only to the publish path, so `mode=validate` needs no protected environment — but a validate run performs a real packaging build and remains NOT RUN, and the local status fix above is not in the remote tree.

---

## 0.16 Eighteenth candidate — committed fix, isolated build, packaged verification

#### 0.16.1 Local commit

Commit `5db15714922d5c8230f376bbf3cc899f0c9317ab` on `master`, 8 files, 681 insertions, 33 deletions: `src/shared/plugin/PluginSourceStatus.ts` (new), `plugins/tests/plugin-source-status.test.ts` (new), `src/main/plugins/PluginManager.ts`, `src/main/core/IPCHandler.ts`, `src/render/components/Setup/Plugins/controller.ts`, `src/render/components/Setup/Plugins/index.vue`, `src/lang/en/setup.json`, `package.json`. Only those eight paths were staged; the documentation edits in this report and its companions were deliberately left out of that commit. No amend, reset or force operation was used, and nothing was pushed. The mandatory suites were re-run at the exact tree state immediately before committing and all nine exited 0: `test:plugin-source-status` 16/16, `test:plugin-policy` 71/71, `test:deps-install` 25/25, `test:native-compliance` 68/68, `test:community-release-artifacts` 25/25, `test:community-workflows` 33/33, `test:community-zip` 9/9, `test:release-safety` 12/12, `test:community` 332/332; `git diff --check` exited 0.

#### 0.16.2 Isolated build

Worktree `D:\Mise\builds\eighteenth-src`, detached at `5db157149`, clean tree, `release-community/` absent so the canonical empty-output guard passed. `deps:install` exited 0 in 69.8 s and `build:win:community:release` exited 0 in 368.80 s, ending with `release artifacts for 4.21.1 validated`.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `EnvForge-Community-Setup-4.21.1.exe` | 156,645,808 | `e838a9667ec3830175e3c889abf7e9beac99f4d5f50694baf5679f93bbb19d00` |
| `EnvForge-Community-Portable-4.21.1.exe` | 156,366,674 | `fdceebdb30c0e5afdda7e375de7d85af0d39d7a686fdf13159dead0f19f8293e` |
| `EnvForge-Community-libvips-8.18.7-source.tar.gz` | 28,065,483 | `fedb9a970b6d788b951c3e88ab68dcc7d4b84e843f4d6bc2b5d760788d30f70c` |
| `EnvForge-Community-native-source-8.18.7.tar.gz` | 142,150,084 | `4cc502745805c9060b9868eaa0d200e3bf173ce5b0fa61adef084a0adf85ccdf` |

All four hashes were recomputed independently after the build and equal the build's own `SHA256SUMS.txt`. Payload checks: `win-unpacked` `FileVersion 4.21.1`, `ProductVersion 4.21.1.0`, `CompanyName EnvForge Community contributors`; `resources/legal/licenses` holds `LGPL-2.1.txt`, `LGPL-3.0.txt`, `GPL-3.0.txt`, `MPL-1.1.txt`, `Apache-2.0-sharp-win32-x64.txt`, `COMPLIANCE-MANIFEST.json` and 32 notices; there is no `app-update.yml`, no `latest.yml` and no `.blockmap`, so no updater feed descriptor ships; Electron is `39.8.10` and `yarn.lock` is unchanged. The native source bundle carries 21,423 entries including `SOURCE-MANIFEST.json`, `Cargo.lock` and 21,406 vendored crate files; the libvips bundle carries the three pinned archives plus their licence texts. **No ZIP was produced by the seventeenth build**: §0.15.4's finding stood for that candidate, `scripts/community-zip-distribution.ts` has no CLI entry point, so “extractable ZIP if supported” resolved to *not produced by the canonical command*. **Superseded on 2026-12-09T14:00Z**: an assembler CLI now exists (`scripts/assemble-community-zip.ts`, `assemble:community-zip`, `test:community-zip` 9/9) and the eighteenth candidate was packaged as `EnvForge-Community-4.21.1-win64-portable.zip`, 211,305,724 B, SHA-256 `cbdd992799c133137a34b09e08afb5861c483757fb1dc9cba4ed663c9f282fa0`, with `SHA256SUMS.txt` and `PROVENANCE.txt` verified independently and extraction/launch/data-root measured in Windows Sandbox.

The build needed one environment detail that is not a repository defect: the Visual Studio instance is not registered with the VS Installer, so `node-gyp` cannot discover it and `deps:install` failed twice (`Could not find any Visual Studio installation to use`). Running the same canonical command inside `vcvars64.bat` from the installed Build Tools fixed discovery without changing any toolchain, repository file or lockfile.

Prior candidates were untouched: fifteenth `424a60a3…`/`02e007b3…`, sixteenth `8ed29c96…`/`aa91e1aa…`, seventeenth `31be3e33…`/`9c81e731…`, identical before and after the build.

#### 0.16.3 Packaged plugin source-status verification

Installer `e838a966…` was installed silently in two fresh Windows Sandboxes (OS 10.0.26100, `WDAGUtilityAccount`, install exit 0) and driven through the packaged renderer over CDP, with the report read over the new IPC channel.

| Owner requirement | Observation |
|---|---|
| Not checked before connectivity is established | A source pointing at an unroutable host rendered `Not checked yet` at 400, 1200, 3000 and 6000 ms after being added (`report-z4.txt`) |
| Connected after successful retrieval and validation | Official source `state: connected`, `itemCount: 13`, row rendered `Connected` |
| Unavailable when the registry cannot be reached or validated | Refused connection: `state: failed`, `code: network`, detail `connect ECONNREFUSED ::1:8443; connect ECONNREFUSED 127.0.0.1:8443`, row `Unavailable …`; untrusted chain: `code: certificate`, detail `unable to verify the first certificate`, row `Unavailable unable to verify the first certificate`; unroutable host: row `Unavailable connect ETIMEDOUT 10.255.255.1:443` |
| Correct state after refresh and restart | Refresh kept the official source `connected` and moved the third-party source from `network` to `certificate`; after a full application restart the failing source came back `failed/certificate` and never as `Connected`; `plugins.json` kept `version: 2` with the extra source and no fake connection data |
| A failed HTTPS request must never appear Connected | No sample, in any phase, rendered `Connected` for a failing source; the string is absent from every captured row |

One probe-level limitation, recorded rather than hidden: in phase D the IPC report reply did not arrive inside the probe's 18 s window while the unreachable source was still timing out, so that phase's IPC assertion is unproven and only the rendered row is evidence there. The renderer row, not the IPC reply, is what the owner asked about, and it was correct.

#### 0.16.4 Extractable ZIP — assembler corrections and an archive-only recheck (2026-12-10)

The preserved ZIP is unchanged: `D:\Mise\builds\eighteenth-dist\EnvForge-Community-4.21.1-win64-portable.zip`, 211,305,724 bytes, SHA-256 `cbdd992799c133137a34b09e08afb5861c483757fb1dc9cba4ed663c9f282fa0`, 388 members, `sha256sum -c SHA256SUMS.txt` OK for all five entries. Nothing in this subsection overwrote, replaced or re-zipped that file.

The assembler that produced it had three real shortcomings, all now fixed in `scripts/assemble-community-zip.ts` and `scripts/lib/zip-safety.ts` with tests:

1. **Extraction ran before validation.** `assembleExtractableZip()` accumulated `zipMemberProblems()` and `validateZipDistribution()` results and still created the extraction directory and invoked the extractor. It now throws `archive failed validation; nothing was extracted` before `mkdirSync(extractDir)` or any extraction call. Negative control: an injected extractor that records whether it ran, and an absent destination directory.
2. **Duplicate and skipped entries passed.** The duplicate check flagged a repeated normalised key only when the two spellings differed, so identically repeated members passed; `compareTrees()` ignored `extracted.skipped`, so a non-regular or unhashable extracted entry escaped comparison. Both are fixed, with alias coverage for case folding, drive-letter and absolute paths, parent traversal, alternate data streams, trailing dot/space aliases, `./` root entries and links.
3. **The destination was not itself protected, and provenance was overstated.** The archive directory is now checked against the source tree, its build-output parent, `release-community` and every `extraFrozen` candidate after realpath resolution, and published with no-clobber semantics instead of a pre-write existence check. Provenance is split in two: a strict, non-empty `SHA256SUMS.txt` with this version's Setup and Portable entries and re-verified bytes (structural), and *payload identity*, which only a per-file manifest captured from a verified payload extraction can establish. Without that manifest the CLI refuses, or under `--unverified-payload-identity` labels the archive UNVERIFIED and exits non-zero.

Archive-only recheck, into a separate disposable output, no executable rebuilt: `scripts/assemble-community-zip.ts --from D:\Mise\builds\eighteenth-src\release-community\win-unpacked --out D:\Mise\temp\zip-recheck-out --version 4.21.1 --extract D:\Mise\temp\zip-recheck-extract --unverified-payload-identity` produced 211,305,724 bytes, 388 members, SHA-256 `6e4c40a4662dbfa981b06200e80efa6bb6162341345024267bd15e3ab23f695b`, with an empty problem list: member safety, required members, no update descriptor, byte-for-byte tree comparison after extraction, and the packaged compliance validators all passed. The hash differs from the preserved artifact because archive timestamps are not reproducible; the byte size and member count match.

What this does **not** show: that the ZIP payload is the payload of the preserved installer (no payload manifest exists for build 18, so the run is labelled UNVERIFIED by design), that SHA-256 proves authenticity or rights, or that the independently generated ZIP is a release asset. `PUBLICATION_AUTHORIZED` and `LEGAL_CLEARANCE` stay NO.

## 0.17 Final local pass — payload identity, archive finalization, GUI rows (2026-12-10)

### 0.17.1 Payload identity of the eighteenth candidate — established

The question left open in §0.16.4 is now answered, without rebuilding anything. The preserved installer `EnvForge-Community-Setup-4.21.1.exe` (SHA-256 `e838a9667ec3830175e3c889abf7e9beac99f4d5f50694baf5679f93bbb19d00`, 156,645,808 bytes) was listed and then extracted with `node_modules/7zip-bin/win/x64/7za.exe`, 7-Zip 19.00 — the same trusted tool family used earlier, reading the NSIS package directly, no silent install:

```
7za x -y -oD:\Mise\temp\payload18 D:\Mise\builds\eighteenth-dist\EnvForge-Community-Setup-4.21.1.exe
```

Result: 82 folders, 304 files, 617,489,635 bytes uncompressed. The member list was checked before extraction (no parent traversal, no absolute or drive-letter names) and the payload was extracted into a fresh disposable directory outside every frozen candidate.

`renderTreeManifest('D:/Mise/temp/payload18')` produced 304 entries with no manifest problems; manifest SHA-256 `4f7af0dc9147247cb8368fa6b237740120355752b0ef30149d00bcb79de95a24` (stored at `D:\Mise\temp\payload18.manifest.txt`, outside the candidates). `payloadManifestProblems('D:/Mise/builds/eighteenth-src/release-community/win-unpacked', manifest)` returns **0 problems**: every file in `win-unpacked` is byte-identical to the installer payload, and the payload has no extra file.

With equality established, the preserved ZIP was verified against the payload rather than re-created: extracted fresh with `tar.exe` into `D:\Mise\temp\zip18-verify` (305 files) and compared with `compareTrees(payload, extracted)`, which reported exactly one difference — `DISTRIBUTION-README.txt`, the file the distribution adds on purpose. Nothing else differs. The original ZIP keeps its exact bytes; no new archive was produced.

This is payload identity, not publisher authenticity: a locally computed manifest proves the tree and the installer payload agree, and says nothing about who built either, or about rights.

### 0.17.2 Archive finalization — the release name is now earned, not assumed

`scripts/assemble-community-zip.ts` published the archive to its final release name **before** member listing, `zipMemberProblems`, `validateZipDistribution` or any extraction check ran, so a rejected archive could sit on disk as `EnvForge-Community-<version>-win64-portable.zip`, and a run without `--extract` could print success. Both are fixed:

- The archive is built at `.envforge-<pid>-<time>.tmp.zip` inside the output directory and stays there through member checks, distribution checks, extraction, byte comparison, notices, native compliance and updater checks.
- Any failure of the member or distribution checks aborts: the temporary archive is deleted, nothing exists under the release name, and the message starts `archive failed validation; nothing was extracted`.
- A brand-new `releaseQualified` flag is true only when the extraction pass ran and every content check passed. A run without `--extract`, or one whose extraction/byte/compliance checks fail, publishes under a clearly non-release name (`…-portable.listing-only.zip` or `…-portable.NOT-RELEASE.zip`) and reports `releaseQualified: false`.
- `releaseProblems(result)` is the single definition of “qualified” (extraction pass, payload identity, archive and content problems), and the CLI exits 1 whenever it is non-empty — a listing-only or unverified run can never print the success line.
- A failed extraction that leaves no `resources` directory is reported as a problem instead of crashing the validators with `ENOENT`.
- No-clobber publication (`COPYFILE_EXCL`), the frozen-candidate protections and the `--extract` requirement for a qualified result are unchanged; only the archive owned by the current invocation is cleaned up, and existing files are never deleted.

Six regression tests were added to `scripts/community-zip-cli-test.ts`: a malformed listing never yields a final-named file; an extraction/content failure never yields a final-named file (it publishes as `NOT-RELEASE` with `problems` reporting it); a listing-only run is never release-qualified and never takes the release name; an unverified payload never reports release-qualified success; an existing destination sentinel survives; a valid, independently evidenced archive qualifies (the existing round-trip test, still asserting the filtered problem list is empty). The mid-run clobber test now exercises the listing-only publication path, which is where that guard is reachable without a real archive.

Measured after the final edit: `test:community-zip` **43/43**, `test:release-safety` 12/12, `test:community-workflows` 33/33, `test:community-release-artifacts` 25/25, aggregate `test:community` **366/366**, all exit 0; `git diff --check` clean; `tsc --noEmit` 59 errors, all pre-existing and none in the touched files.

### 0.17.3 Redis GUI (row 4.2) — collision PASS, managed start blocked by a runtime defect

The authorized runtime download was used through the application's own Version tab, into an isolated data root (`D:\Mise\temp\redis-data`): Redis 8.12.2, `Redis-8.12.2-Windows-x64-msys2`, `redis-server.exe` 7,393,074 bytes, SHA-256 `a0a6a829…`. Nothing was installed on the host and nothing was redistributed.

Collision phase, PASS. An unrelated loopback listener (host Laragon Redis 7.4.0 binary, `79b9adb7…`, PID recorded, no host change) answered `PONG` on 6379. Clicking Start in the packaged UI on a configuration whose `port` is 6379 failed: the application log records `redis-8.12.2 service failed to start … exit code: 1`, no application-owned `redis-server.exe` existed afterwards, and the unrelated listener still answered `PONG`. The occupied port was therefore detected and the managed service did not start.

Managed start, BLOCKED by a reproduced runtime defect, not by the collision logic. With 6379 freed, Start failed again (`exit code: 1`, empty `redis-8.12.2-start-*.log`). Reproduced outside the UI with the app's own binary and the app's own generated conf: `redis-server.exe <absolute Windows conf path>` prints `Fatal error, can't open config file '/redis-8.12.2/.../D:/Mise/...'` — the msys2 build prefixes the working directory to an absolute path and cannot open it. The same binary started from the conf directory with a **relative** conf name serves normally (`PONG` on 6379). So the managed start fails because of how this msys2 runtime resolves the absolute conf path the application passes (`src/fork/module/Redis/index.ts` runs `serviceStartSpawn` with `execArgs: [runConf]`, an absolute path), not because a port was busy.

Consequences recorded: the Redis lifecycle rows (start → `PING` → `SET` → `SAVE` → stop, and “unrelated listener still answers”) remain **unproven through the UI**. All test processes were stopped afterwards and the temporary conf copy was deleted; no host service was touched.

### 0.17.4 Packaged native UI — Capturer driven, node-pty unreachable

**node-window-manager (Capturer), driven.** In the packaged eighteenth candidate: Tools → Screenshot → “Hide This Window and Screenshot”; a disposable Notepad window containing only `envforge-capturer-marker-2026-12-10T09Z` was selected, and the tool produced a window-scoped capture showing exactly that content, inside an overlay window titled `FlyEnv-Capturer-Window-I3MCDmGbp2IJy9T69RHFs7p0mwGg1WHB` — the window name created by `src/main/core/Capturer.ts`, which calls `windowManager.getWindows`/`getWindowAtPoint`/`getBounds`/`captureWindow`. The capture is scoped to the client window, not the screen, so the native path is exercised rather than Electron `desktopCapturer` alone. Only a disposable marker window was captured; no user window or credential content was involved. Two observations, reported separately from any native defect: the main window was **not restored** after the hide-and-capture round, and no capture file was written to disk by that flow (the result was shown for review only).

**node-pty, not driven — prerequisite missing, not a defect.** In the shipped Windows build the interactive terminal surface is `XTermExec` (`src/render/util/XTermExec.ts`, `src/render/components/XTermExecDialog/index.vue`). Its only non-Podman consumer is `src/render/components/Tools/ProcessControl/SudoKill.ts`, which is a Linux/macOS elevated-kill path and does not exist on Windows. The remaining consumers are language-project run/terminal flows and module install helpers, all of which need an installed language runtime; this data root has none, and installing one is a download this prompt does not authorize (the granted download was Redis, used above). Every other tool in the packaged Tools page (Port Kill, Process Kill, Code Playground, Diff Compare, …) runs through fork/child processes, not `node-pty`. Row 4.3 therefore stays **PARTIAL**: Sharp PASS (row 4.1), window-manager now driven, node-pty shipped and loadable but not exercisable through any shipped Windows UI state reachable here.

### 0.18 Five corrections made after the eighteenth build (2026-12-10)

Everything in §0.17 describes the eighteenth candidate built from `5db157149`. Four product defects were then fixed in source under separate grants, and one earlier PASS was withdrawn. None of the fixes is inside the eighteenth build, so none of them changes a packaged result; all of them are source-only until a new build exists.

#### 0.18.1 Managed Redis start on the shipped MSYS2 runtime — fixed

The §0.17.3 defect is reproduced in four argument forms and fixed as §7 of `redis-qualification.md` records. In short: an absolute Windows conf path is prepended with the working directory by this msys2 build and cannot be opened; a bare conf name with `cwd` set to the managed root starts, serves and writes its database, log and pid file inside the managed root. Because a bare name is not an identity, the name carries a per-root digest, and ownership demands the unique token as a standalone argument, `EXECUTABLE` equal to the canonical `version.bin`, and an optional launch record matching the CIM creation time. Stop fails closed when ownership is uncertain. A failure now separates a configuration that cannot be read from a port collision, in that order.

Evidence: `redis-process-ownership-test.ts` 8/8; `redis-module-live-smoke.ts` on MSYS2 8.12.2 and native 7.4.0 with `daemonize` off and on; `redis-module-windows-scenarios.ts` for two coexisting roots, an unrelated listener that is never adopted, a real bind collision and a successful retry.

**Withdrawn PASS.** §0.17.3 called the packaged collision result a PASS. It is not one, and matrix row 4.8 has been corrected: the managed start was handed a configuration the runtime could not open, so it failed before it could attempt a bind. A refusal for the wrong reason proves nothing about collision detection.

#### 0.18.2 Archive admission — one predicate, one decision

`scripts/assemble-community-zip.ts` computes a single `admissionProblems()` list before the publish name is chosen; `releaseQualified`, the published filename, the success line and the exit code all read that one list, and `identity.verified` is inside the predicate rather than beside it. Three regressions in `scripts/community-zip-cli-test.ts` discriminate the previous behaviour. `test:community-zip` and the aggregate suite pass.

#### 0.18.3 Capturer overlay left the application hidden — fixed

§0.17.4 recorded that the main window was not restored after the hide-and-capture round. `CapturerMainWindowRestore` now owns that decision: the restore fires only if this session hid the window, only once, never on a destroyed window and never on one already visible, and `Capturer.onStopped` is one-shot because the stop path can run twice. `capturer-main-window-restore-test.ts` covers it 6/6. Packaged confirmation needs the next build (row 4.16 was the observation of the defect).

#### 0.18.4 node-pty inside the packaged runtime — exercised

§0.17.4 concluded node-pty was shipped but unreachable. The module is reachable without the UI. In the packaged build-18 extract the binary ships as `resources/app.asar.unpacked/node_modules/node-pty/prebuilds/win32-x64/conpty.node` (no `build/Release`). Driving the packaged Electron binary in Node mode: `cmd.exe /c echo envforge-pty-marker` returned exit 0 with the marker in the ConPTY stream, and an interactive `cmd.exe` accepted `write('echo envforge-pty-input-marker\r')`, echoed and executed it, and propagated `exit 7` as exit code 7, leaving no child processes behind. The application's own terminal window was still not driven, so that observation stays open.

#### 0.18.5 Suites, typecheck and verdict

On the current tree: aggregate `test:community` **381/381**, exit 0; `community-release-artifacts` 25/25 exit 0; `plugin-policy` 71/71 exit 0; `community-deps-install` 25/25; `release-safety` 12/12; `native-compliance` 19/19; `community-workflows` 33/33. `git diff --check` clean. `tsc --noEmit` reports 54 errors, all present at HEAD — the two in `Redis/index.ts` are byte-identical to HEAD and none are in the new or rewritten files.

The matrix now carries 84 counted rows: 69 PASS, 4 NOT RUN, 10 BLOCKED, 1 ACCEPTED (unsigned), 0 FAIL — 78 numbered acceptance rows (row 4.8 carries a PARTIAL cell and is therefore outside the totals vocabulary) plus 7 K-gate rows. The verdict is unchanged: **BLOCKED for public release**, because the open rows are owner gates and environment prerequisites, not product defects. One consolidated request — a rebuild that contains these fixes — is `docs/release/qualification/build-19-request.md`.

---

## 1. Candidate identity and preservation

### 1.1 Artifact hashes — recomputed 2026-12-08, all match the frozen record

| File | Bytes | SHA-256 |
|---|---:|---|
| `release-community/EnvForge-Community-Setup-4.21.1.exe` | 155,302,807 | `424a60a3de8d993bdd2146d3e31d71e311d824c8029e023494a9ab22523bf5ba` |
| `release-community/EnvForge-Community-Portable-4.21.1.exe` | 155,023,673 | `02e007b3badb379ad59d80c2fc0cb9c1c89ebb3aebcb7a26d74636153d0b21b3` |
| `release-community/EnvForge-Community-libvips-8.18.7-source.tar.gz` | 28,065,484 | `025ed83eb64f038eda338c7b629d51128a96ca6671a1a179ee115deeaa1cfa04` |
| `release-community/win-unpacked/EnvForge.exe` | 210,896,896 | `0abb6a1721f41bc06b6c17bdd90e972db0ec6b8b076aabeb1467065646bb9e5d` |
| `src/helper-go/dist/flyenv-helper-windows-amd64-v1.exe` | 4,242,944 | `f061b22e02982634e63b4b7cd6bd9a085ddfb973f408394bafd34f48931d0009` |

`release-community/SHA256SUMS.txt` — `c4bdbe08870c7e0b27f0b9d1d8b0dec2ea4bbd5bc90de2201371107688e592ed`, byte-identical before and after the validator regenerated it.

`yarn.lock` — `5de3efc426b49a6e04854a6ae02215d9b9fd0d8e24024b4211a44e7cb68c7e07`, unchanged, clean both staged and unstaged.

### 1.2 Git state — changed during this session by another party, recorded not reverted

**Exact commit identity, established independently.**

| Ref | Commit | How obtained |
|---|---|---|
| local `HEAD` (`master`), current | `8b963412d34f1b742f9df6ebea4e81ee60ea49d1` | `git rev-parse HEAD`, re-read at the end of the session that wrote this table — **stale, see the correction below** |
| local `HEAD` when the session began | `c3e8d691b014b1dbf1096e62ecba109effab2675` | `git rev-parse HEAD` at start; 11 further commits were added by another party mid-session |
| `origin/master` tracking ref | `178c55c2e4bb027fbdb8d0fbf2c6755d31ae18f4` | `git rev-parse origin/master` — **stale, see the correction below** |
| live `refs/heads/master` on the remote | `178c55c2e4bb027fbdb8d0fbf2c6755d31ae18f4` | `git ls-remote --heads origin master` (read-only) — **stale, see the correction below** |

**Correction, 2026-12-09 (measured, superseding the three rows marked stale).** This table described a different checkout state: `origin` is not `https://github.com/ramhaidar/FlyEnv` here but `https://github.com/ramhaidar/EnvForge-Community.git`; `git ls-remote --symref origin HEAD` reports `ref: refs/heads/master HEAD` at `f4b378ffb4f7a0d7e59a688fbb537b0b71a45cc8`, identical to the local tracking ref; and local `HEAD` is `5ba31fc5061e8a103a30371bb6a42a226cba9a03`, so the remote is **1 commit behind**, not 16. The historical rows are kept because they were true of the state they recorded, but no authorization decision may be taken from them (§0.6, §7.4).

What the old text said, retained for the record: `origin` fetch and push both pointed at `https://github.com/ramhaidar/FlyEnv`, the tracking ref and the live remote agreed, the remote was 16 commits behind local `HEAD`, and the tip `178c55c2` was the pre-session documentation commit. In that state nothing predicted on the remote had changed, and all 16 commits carrying the work existed only locally.

**Divergence that no longer applies.** Every earlier report in this packet names the target repository as `ramhaidar/EnvForge-Community` while that clone's `origin` was `ramhaidar/FlyEnv`. Measured now, `origin` **is** `ramhaidar/EnvForge-Community`, and no remote was added, renamed or re-pointed in either state — the two observations are of different times, not a contradiction to resolve. The unresolved question is only whether to push the single local commit, which is packet row CI-commit and is explicitly refused (`PUSH=NO`).

```
b430b41d  (state at session start)
  ↓ another session / owner created 5 commits, docs-only
14f35b4d  docs(release): refresh acceptance matrix, verdict and known issues
  ↓ one further docs-only commit
178c55c2  docs(qualification): add final qualification and compliance handoff
  ↓ a collaborator committed this session's work in five commits
c3e8d691  docs(release): refresh acceptance totals to 69 rows and 180 tests
  ↓ mid-session, another party committed this session's tooling and docs in 11 more commits
8b963412  docs(release): record the VER-09 harness correction and final verdict   (HEAD now)
```

Files touched by the earlier commits: 7 release documents, 12 new files under `docs/release/qualification/`,
and `.pig/.gitignore` + `.pig/memories/MAIN.md`. All 15 files now in `docs/release/qualification/`, and the
harness file, are tracked at `c3e8d691`. Five commits after `178c55c2` carry this session's work:
`b4f62e4c` and `83fa789e` and `71f1b3cc` (the harness correction), `5e5789a1` (`ver-09-correction.md`),
`c3e8d691` (the 69-row / 180-test totals). The collaborator committed them; this session ran no
`git commit` and left the commits in place per the workspace guard. `scripts/image-compress-dialog-test.ts`
is byte-identical in the working tree and at HEAD (blob `36749d22`). At that point four documents still carried
uncommitted reconciliation edits — `FINAL-REPORT.md`, `qualification-summary.md`,
`test-harness-observations.md` and `release-candidate.md` — and the collaborator's later commits absorbed them. **No `src/`, `package.json`, `yarn.lock` or
packaging change.** Verified `git diff --name-only b430b41d..HEAD` and
`git merge-base --is-ancestor ddb8ce18 HEAD` → still an ancestor.

This session did **not** run `git commit`. The commits are attributed to another party and were left
in place per the workspace guard.

**Mid-session divergence, preserved not reverted.** While this session was running, another party
committed the working tree in 11 commits on top of `c3e8d691`, moving `HEAD` to
`8b963412d34f1b742f9df6ebea4e81ee60ea49d1` and the distance to `origin/master` from 5 to 16:
`15437527` (legal notices + manifest), `e28a00b2` (tar resolution), `cb834538` (native compliance
inventory/validator), `fa7416ca` (source bundle), `b2cf4d4b` (archive-tool refactor), `ac55adb4`
(packaged native compliance), `286ac677` (auto-update descriptor rejection), `3836e96e` (ZIP
distribution), `5093e25a` (`package.json` script entries), `d303b06b` and `8b963412` (doc updates).
All 11 are documentation, tooling and legal material: `git diff --name-only c3e8d691..HEAD -- src
yarn.lock` is empty, so the built artifacts still correspond to the same application source, and the
`package.json` change is script entries only. This session ran no `git commit` before or after that;
the same engine-freeze and lockfile hashes still hold.

**State at the end of this session.** `HEAD` is `8b963412`; nothing was pushed, tagged or dispatched by
this session, and no artifact was added to `release-community/`. Six files remain uncommitted on top of it as of this
reading: `FINAL-REPORT.md`, `qualification-summary.md`, `owner-decisions.md`, `release-acceptance-matrix.md`,
`release-candidate.md` and `scripts/community-workflows-test.ts` — all carrying corrections made after the
last commit. `test-harness-observations.md` is committed and clean, and `release-community/` has no staged
or modified file. Nothing of another party's work was reverted, amended or rebased. This session added
`package.json` script entries plus:

- new tooling: `scripts/lib/archive-tool.ts`, `scripts/native-compliance.ts`,
  `scripts/community-zip-distribution.ts`;
- changed tooling: `scripts/community-release-artifacts.ts`, `scripts/assemble-libvips-source.ts`;
- new tests: `scripts/archive-tool-test.ts`, `scripts/native-compliance-test.ts`,
  `scripts/native-source-bundle-test.ts`, `scripts/community-zip-distribution-test.ts`;
  changed test: `scripts/community-release-artifacts-test.ts`;
- new compliance material: `build/legal/{LGPL-3.0,GPL-3.0,MPL-1.1}.txt`,
  `build/legal/notices/` (32 files), `build/legal/COMPLIANCE-MANIFEST.json`.

**No `src/` change, no `yarn.lock` change** (still `5de3efc4…`, clean staged and unstaged), no packaging
config change, no `release-community/` change. Every frozen artifact hash in §1.1 was re-verified after all
edits and still matches. `git diff --check` is clean.

### 1.4 Provenance of the current tree — measured 2026-12-09T06:57Z

| Field | Observed value |
|---|---|
| `HEAD` | `6399752ed3ed670a7adc87a9207921963afe46a0` — `docs(qualification): record case-insensitive env lookup fix` |
| Working tree | clean; `git status --porcelain` empty; nothing staged |
| `origin` (`fetch` and `push`) | `https://github.com/ramhaidar/EnvForge-Community.git` |
| Local tracking ref `origin/master` | `6399752e` — equal to HEAD, left-right `0 0` |
| Live remote `refs/heads/master` | `6399752e`, read with `git ls-remote --symref origin HEAD` at 06:57Z (read-only) |
| Repository visibility | `public`, `fork: true`, `pushed_at 2026-12-09T06:52:17Z` — read-only authenticated API call at 06:57Z |
| Changed paths since `5ba31fc5` | 26 files, 1,512 insertions, 220 deletions (§list below) |
| Application source in that range | none: `git diff --stat 5ba31fc5..HEAD -- src plugins yarn.lock configs` is empty |

The 26 paths: `.github/workflows/community-ci.yml`, `.github/workflows/community-release.yml`, `COMMUNITY-BUILD.md`, `README.md`, `docs/release/final-verdict.md`, `docs/release/qualification/DIRECT-REMEDIATION.md` (new), `docs/release/qualification/FINAL-REPORT.md`, `docs/release/qualification/session-ledger.md`, `docs/release/release-acceptance-matrix.md`, `docs/release/workflow-dry-run.md`, `package.json`, `scripts/archive-tool-test.ts`, `scripts/assemble-libvips-source.ts`, `scripts/capture-rust-vendor.ts`, `scripts/community-deps-install-test.ts` (new), `scripts/community-full-release-test.mjs` (new), `scripts/community-workflows-test.ts`, `scripts/install-community-deps.mjs` (new), `scripts/lib/archive-tool.ts`, `scripts/lib/native-source-provision.ts`, `scripts/native-compliance-test.ts`, `scripts/native-compliance.ts`, `scripts/prepare-release-output.ts`, `scripts/run-community-build.mjs`, `scripts/run-community-release.mjs` (new), `scripts/rust-vendor-test.ts`. The `package.json` hunks add four script entries (`build:win:community:release`, `deps:install`, `test:deps-install`, and the `test:community` membership change) and nothing else.

**What this means legally, stated without softening.** `PUSH=NO` was granted on 2026-12-09 and this session did not push. The remote nonetheless advanced to `6399752e`, so the tree — including `scripts/install-community-deps.mjs`, the canonical release runner and these qualification documents — is now published source on a public repository. Publishing source is distribution even without a GitHub Release, so this does not improve the K2-plugins or K1 position; it makes the existing exposure current. The plugin subtrees were already public at `ddb8ce18` and were not touched by these commits. Recorded, not reverted, per the workspace guard.

---

## 2. Gate outcome

### 2.1 Acceptance matrix — one authoritative count, enforced by test

| Status | Count |
|---|---:|
| PASS | 60 |
| NOT RUN | 5 |
| BLOCKED | 9 |
| ACCEPTED (unsigned) | 1 |
| FAIL | 0 |
| **Total rows** | **75** |

Rows 5.9–5.12 record compliance material that exists and validates; 5.13 and 5.14 record that it now
ships inside an artifact (the sixteenth build) and that the auto-update descriptors are no longer
accepted. Adding a row is not the same as closing a gate: the shipped corrected build is not published,
and K1, K2-plugins, K4, K5, K6 and K7 are untouched.

Enforced by `scripts/community-workflows-test.ts` → *"the acceptance totals match the matrix rows and
the verdict"*. The test re-derives counts from the matrix rows and cross-checks both `final-verdict.md`
and the `## Final gate counts` block in `qualification-summary.md`, so a declared number that does not
match the rows fails the suite. The summary cross-check was added after a verifier pass found that file
still quoting 69 rows / 54 PASS; a mutation back to `54` fails exactly one test.

### 2.2 Blocking gates and unexecuted gates

The table has nine rows: six are K-gates (K1, K2, K4, K5, K6, K7) plus publication authorisation, and
the last two are gates that are **not run** rather than blocked.

| Gate | Status | What is missing | Who can close it |
|---|---|---|---|
| Publication authorisation | **BLOCKED** | An actual owner decision | Owner only |
| **K1** repository licence | **BLOCKED** | `LICENSE`, `package.json` and `AGENTS.md` all declare BSD-3-Clause (owner decision 2026-12-11); the earlier `MIT` field dated from 2020; legal scope opinion absent | Owner / rights holder |
| **K2** native notices + `plugins/*` rights | **BLOCKED** | notices and corresponding source exist, validate, and ship inside the seventeenth build (verified again 2026-12-09: five licence texts, `COMPLIANCE-MANIFEST.json`, 32 notices under `resources/legal/licenses/`; the native-source archive holds the nine archives, `Cargo.lock` and 357 `rust-vendor/` crates), so the native half is prepared for that artifact. `plugins/*` still declares no licence in any subtree **and is public source**. The remaining replacement obligation is the format: the portable EXE re-extracts to `%TEMP%\<name>\` on every launch, so a user swap of `libvips-42.dll` lasts one session; the ZIP form was not re-tested this pass | Owner / legal |
| **K4** clean machine | **PARTIAL** | Sandbox install/launch/shutdown/uninstall, reinstall data preservation and coexistence runs exist (§0.13, §0.14, §0.15). Not qualified: standard-user/UAC/SmartScreen, a full desktop session with real user prompts, and a genuinely clean OS without the VC++ runtime. The Sandbox account is administrator with `EnableLUA=0` | Owner (standard-user disposable VM) |
| **K5** coexistence | **PARTIAL** | Official 4.21.2 and Community 4.21.1 install side by side, both run, and uninstall independence holds in both orders (§0.15): uninstalling one leaves the other's install directory, uninstall record, shortcuts, data sentinels and launch intact | Owner (rights question only) |
| **K7** protected environment | **BLOCKED** | `release` environment does not exist (`total_count: 0`) | Owner |
| **K6** name | **BLOCKED** | Four adjacent tools use `EnvForge`; no clearance claimed | Owner / counsel |
| Runner execution | **NOT RUN** | Dispatch authorisation only. Repository visibility is `public` at `6399752e` (observed 2026-12-09T06:57Z); the intended ref must be named before any dispatch, and `mode=validate` performs a real packaging build (§5) | Owner |
| Clean-install prerequisite | **PASS** | `Microsoft.VC.14.51.CRT.x64.Desktop.spectre` payload installed into the existing toolset (§7.7); `yarn deps:install` exits 0 in a fresh isolated copy and node-pty plus the window-manager addon run under Electron 39.8.10 (§0.10) | closed 2026-12-09 |
| GUI-observed tests | **PARTIAL** | Packaged sweeps done 2026-12-09 on the seventeenth portable (§0.11, §0.13, §0.14): branding, navigation, Redis page, Tools, About, feedback export, installer/uninstaller and shutdown PASS; simultaneous official install and both starts PASS; **plugin source status FAIL** — a failing third-party source renders `Connected` (§0.15), fixed at source level only. Image picker anomaly undiagnosed. Redis GUI lifecycle, packaged node-pty, packaged window-manager and portable relocation NOT RUN | Owner (remaining rows and a new candidate) |

---

## 3. Tests executed this session

| ID | Command / action | Result | Exit |
|---|---|---|---|
| VER-01 | `sha256sum` over five frozen artifacts + `SHA256SUMS.txt` + `yarn.lock`, re-run after every edit | **PASS** — all still match §1.1 | 0 |
| VER-02 | `corepack yarn test:community` | **Not clean after the sixteenth build.** Before it the suite passed **219/219 in Bash (08:31:13 UTC) and 219/219 in PowerShell (08:32:03 UTC)** — both runs are in the session record, which is the only place they are evidenced. After it, five aggregate runs gave **219/219 once, 217/219 twice and 218/219 twice**, all failures in `image-compress-dialog-test.ts` and all fail-safe. Isolated, that file passes 25/25 three times out of three. See §12.2 — the earlier "219/219" wording in this row overstated the suite | 0 / 1 |
| VER-09 (isolated) | `tsx --test scripts/image-compress-dialog-test.ts` alone | **PASS 25/25** | 0 |
| VER-03 | `corepack yarn test:plugin-policy` | **PASS 55/55** | 0 |
| VER-04 | `corepack yarn test:community-workflows` | **PASS 28/28**, totals test included, re-run after the matrix reached 75 rows and after every totals edit | 0 |
| VER-05 | `corepack yarn test:community-release-artifacts` | **PASS 22/22** (17 originally; three packaged-compliance cases, then two auto-update-descriptor cases). This file is not part of the 219-test aggregate, so its growth does not change that total | 0 |
| VER-06a | `corepack yarn validate:release-artifacts` (default, frozen fifteenth build) | **FAIL by design** — **39** named problems: 37 from the native notice delta plus 2 from the auto-update descriptors now rejected (§12.1) | 1 |
| VER-06b | same with `--without-native-compliance` | **FAIL now** — **2** problems: the waived run skips only native compliance, so it still rejects `latest.yml` and the `.blockmap` that remain in the frozen fifteenth directory (§12.1). It passed exit 0 **before** that rule was added; the row is superseded | 1 |
| VER-10 | `tsx --test scripts/archive-tool-test.ts` | **PASS 8/8** in Bash and PowerShell; mutation kills 1 test | 0 |
| VER-11 | `tsx --test scripts/native-compliance-test.ts` | **PASS 16/16** | 0 |
| VER-12 | `tsx --test scripts/native-source-bundle-test.ts` | **PASS 6/6**; real bundle assembled, 15 members, validation clean | 0 |
| VER-13 | `tsx --test scripts/community-zip-distribution-test.ts` | **PASS 9/9** | 0 |
| VER-14 | `tsx scripts/native-compliance.ts check` | **PASS** — 29 component notices + 2 helper notices + 5 licence texts | 0 |
| VER-08 | `git diff --check`, `yarn.lock` exit-code checks (staged and unstaged) | **PASS** | 0 |
| VER-15 | `actionlint` | **NOT RUN** — not installed in this environment; the workflow structure tests pass and the pinned 1.7.12 run recorded in row 7.12 remains the only lint evidence | — |
| REDIS-01 | `ENVFORGE_REDIS_BIN=…\redis-server.exe corepack yarn tsx scripts/redis-module-live-smoke.ts` | **PASS** — `{"ok":true,"port":60359,"ping":"PONG","exited":true}` | 0 |
| **REDIS-02a** | disposable probe: real `redis-server.exe` holds port P, managed instance configured on P, `startService` called | **PASS** — 2 runs, ports 57254 / 62493, both exit 0 | 0 |
| ENV-01 | hash-verified portable copy launched as standard user; processes/data root/log inspected; owned PIDs closed | **PASS** — title `EnvForge Community`, adjacent data root, 0 writes to `%APPDATA%\envforge-community`, 0 orphans | 0 |

### 3.1 REDIS-02a — the substantive new result

Earlier records said the collision test required a GUI. That was wrong. Reading the code showed
`detectRedisPortCollision` runs inside `buildStartFailureError` in `src/fork/module/Redis/index.ts`
(~line 251), reached from the reject paths at 320/338 driven by `startService` — fork-level, not UI-level.

A disposable probe (written, run, deleted) drove the real module twice against a real occupied port:

```
[REDIS_PORT_COLLISION:PORT=62493] Redis failed to start because port 62493 is already in use by
another process. Open Redis Configuration to choose another port.
Could not create server TCP listening socket 127.0.0.1:62493: bind: No such file or directory
```

Asserted: classified as a collision and not a generic spawn error; the message names the **actual**
conflicting port; no managed process survived; the unrelated fixture still answered `PONG`.

This proves detection, attribution, keep-stopped and unrelated-owner survival **against the real
native binary**. It does **not** prove the packaged modal or the Open-Configuration recovery path —
that row stays NOT RUN.

---

## 4. Test-harness observations (not product defects)

### 4.1 VER-09 — contention harness defects, corrected

Status: **test harness defect, corrected** (was recorded as an open evidence gap). Four timing-dependent
defects were corrected in `scripts/image-compress-dialog-test.ts` only; no application source, lock logic
or lockfile changed. Full record: `docs/release/qualification/ver-09-correction.md`.

Root causes, read from the implementation:

- `beforePublishLock` is awaited *before* `link()` (lock lines 184-190), but the two hooks returned
  `undefined`, so publication proceeded instantly and the pre-publication assertions passed only by racing
  the parent's `SIGKILL`.
- The overwrite race asserted `[0,2]` without synchronising the critical section, so `[0,0]` could mean
  either no overlap or a lock that failed to exclude.
- The stale-recovery racer round counted arrivals, not overlap; racers arriving after a release were
  legitimate sequential winners.
- The non-overwrite race treated a Windows `EPERM` sharing violation in `attachTempOutputToLock` as
  plain failure.

Evidence after correction:

| Run mode | Invocations | Result |
|---|---:|---|
| Isolated file, bash | 3 | 25/25, exit 0 |
| Isolated file, PowerShell | 3 | 25/25, exit 0 |
| Two concurrent isolated copies | 10 | all 25/25, exit 0 |
| `test:community`, bash | 3 | 180/180, exit 0 (the 180-test tree, i.e. **before** the four compliance suites were added; the same command now runs 219 tests, see §3 VER-02 and §12.2) |
| `test:community`, PowerShell | 3 | 180/180, exit 0 (same pre-addition tree and same caveat) |

A/B against the pristine `HEAD` file, 10× concurrently: **10/10 runs failed** (18 stale-recovery, 16
overwrite, 2 non-overwrite failures). Barrier-removal mutation: **red**, `contender must fail … 0 !== 2`.

One residual observation stays open and is not a safety defect: under extreme contention a winner can
abort on a Windows `EPERM` sharing violation while another process reads the same lock file. It fails safe
(no overwrite, no residue) but loses liveness. Changing it requires a production-code decision.


### 4.2 VER-07 — GNU tar vs Windows tar — **fixed this session**

`test:community-release-artifacts` and `validate:release-artifacts` failed when GNU tar resolved before
Windows `tar.exe`, because GNU tar reads `D:\path` as `host:path` and tries to SSH to host `D`.

The controlling variable is **`PATH` order**, and out of the box the shell determines `PATH`. Measured in
this session: in Bash `tar --version` is `GNU tar 1.35` (Git's `usr/bin` is prepended); in PowerShell the
same command is `bsdtar 3.7.2` (`%SystemRoot%\System32` wins). So the same command passes in one shell and
fails in the other for an environmental reason, which is why the failure looked intermittent.

Fixed rather than worked around. `scripts/lib/archive-tool.ts` resolves the tool explicitly: on Windows it
prefers `%SystemRoot%\System32\tar.exe` (bsdtar), falls back to a `PATH` `tar.exe`, and **rejects GNU tar
with an actionable diagnostic** instead of silently misreading the path. All invocations use argument
arrays through `execFileSync`, never a shell, so a path containing spaces, `&` or `;` cannot be re-split.
`scripts/community-release-artifacts.ts` and `scripts/assemble-libvips-source.ts` now go through it.

TDD: the new suite failed with `ERR_MODULE_NOT_FOUND` before the module existed, passed 8/8 after, and a
mutation that disables the GNU-tar rejection kills exactly one test. With GNU tar still first on `PATH`,
`validate:release-artifacts` now exits 0 and `SHA256SUMS.txt` is byte-identical. No global `PATH` change.

One residual observation stays open and is not a safety defect: under extreme contention a winner can
abort on a Windows `EPERM` sharing violation while another process reads the same lock file. It fails safe
(no overwrite, no residue) but loses liveness.

---

## 5. Corrected false claims

Eight factual errors were found and corrected. Each was a claim that looked plausible and was wrong:

| Claim | Correction | Evidence |
|---|---|---|
| "No Redis binary on this host" | 7.4.0 is present at `D:\laragonzo\bin\redis\redis-x64-7.4.0\`, SHA-256 `79b9adb7…` | hash + version check |
| "Redis collision test needs a GUI" | Detection is fork-level and was executed headlessly | code path + REDIS-02a |
| `libimagequant` is GPLv3/commercial | **BSD-2-Clause**, `lovell` fork, `build/libimagequant.mk` in `build-win64-mxe` v8.18.7 | pinned recipe |
| "28 transitive libraries" | `versions.json` records 28 components **including** `libvips`; the authoritative inventory is the upstream `sharp-libvips` notice table, which additionally names `libnsgif` — **29 components** in total. The code now asserts 29 and the validator fails if the table stops mentioning any of them | `versions.json`, upstream notice table, `scripts/native-compliance-test.ts` |
| "`plugins/` source is not redistributed" | Source **is** redistributed by publishing the repo; only the binaries exclude it | electron-builder `files` allowlist |
| `community-release.yml` has an `APPROVED` input | Inputs are `version`, `mode` ∈ {validate, dry-run, publish}, `legal_clearance`; `validate` is the no-upload first run | actual YAML |
| The release legal resources belong in `resources/legal/` | That directory does not exist in this clone. Packaging maps `build/legal` → `resources/legal/licenses` in `configs/electron-builder.win.community.ts`, and the validator reads it from there. New notices were added under `build/legal/notices/` for exactly that reason | `configs/electron-builder.win.community.ts`, `scripts/community-release-artifacts.ts` |
| Every recipe checksum in `build-win64-mxe` is reproducible | Two are not: GitHub re-generated the auto-generated tarballs for `lovell/libimagequant` v2.4.1 and `mozilla/mozjpeg` 0826579, so the pinned checksums no longer match. Both are now flagged with a documentary reason, and the manifest records the hash this repository computed separately from the recipe value instead of quietly preferring one | archive hashes, `COMPLIANCE-MANIFEST.json` |

`workflow-dry-run.md` also separates CI-pinned `ACTIONLINT_VERSION: 1.7.7` from the local 1.7.12.

---

## 6. Independent review findings

Eleven verifier passes and one self-audit, **33 findings: 32 confirmed and fixed, 1 clean pass, 1 accepted
and then retracted on better evidence**. Round 3 found nothing; every other round found real text in the
workspace. Three findings were defects this session introduced while fixing earlier ones, and round 10 is
the one case where a finding should have been rejected: it was accepted on an incomplete audit and
produced a false accusation that seven documents carried for several minutes (§12.3). The record is kept
as it happened rather than tidied.

| Round | Findings | What they were | Note |
|---|---:|---|---|
| 1 | 5 | stale claims about the Redis binary, K11/K15, the headless collision test, "no binaries exercised", matrix 5.7 | all confirmed |
| 2 | 1 | `libimagequant` listed as an unresolved GPL obligation in the rights table | confirmed |
| 3 | 0 | — | clean pass |
| 4 | 4 | overstated VER-02, unreconciled 37/39 validator count, stale "74 rows" and "20 tests", no remote commit ID | all confirmed |
| 5 | 4 | VER-06b recorded PASS after it was superseded, 180-vs-219 aggregate counts, four-vs-five licence texts, false "probes removed" statement | all confirmed |
| 6 | 5 | §8 claiming no build was authorised, the spend recorded as a pending request, stale `HEAD`, the summary's pre-build narrative, matrix 3.1-a without caveat | all confirmed |
| 7 | 3 | §1.2 still saying "5 commits behind", two mutually exclusive uncommitted-file lists, §7.1 framing as a request | all confirmed |
| 8 | 3 | `owner-decisions.md` re-requesting the build, the CI row naming `b430b41d`, the summary's 69/54 totals | all confirmed |
| 9 | 4 | "`master` already equals local HEAD", the summary's VER-06 PASS row, the six-file status list, a dangling sentence | all confirmed; the dangling sentence was introduced by my own edit |
| 10 | 1 | "the build authorization has no record" | **accepted, then retracted** — the grant exists as an `ask_user_question` answer of 2026-12-08T08:37:51Z; the audit only searched user-role records (§12.3) |
| 11 | 3 | summary still calling the grant spent, §9 calling the build "authorized", VER-02 citing an undocumented shell pair | first two were the carry-over damage from round 10 and are reverted; the third is a documentation gap — both runs exist (bash 08:31:13, pwsh 08:32:03) |

### Round 1 — five findings, all confirmed

| # | Finding | Action |
|---|---|---|
| 1 | `release-candidate.md` G4/G5 still claimed the Redis binary was absent | G4/G5 rewritten; G6 corrected to the API-verified environment state |
| 2 | `known-issues.md` K11 contradicted the K15 correction | K11 rewritten, absence claim retracted for Redis |
| 3 | The native collision test was executable headlessly; the blocker was misattributed to the GUI | Disposable probe written, run twice, REDIS-02a recorded PASS |
| 4 | `final-verdict.md` said "no service binaries were exercised" beside its own contradiction | Rewritten; relocation result attributed to matrix 4.6 as earlier evidence |
| 5 | Matrix 5.7 still named `libimagequant` as a BLOCKED library and said "28-library" | 5.7 rewritten |

### Round 2 — one finding, confirmed

`redistribution-report.md` and `known-issues.md` K2 still listed `libimagequant` as an unresolved
obligation, contradicting `libvips-compliance.md`, matrix 5.7 and the K2 evidence record. This matters
because `redistribution-report.md` is the table the owner uses to decide which rights to obtain — it
would have sent the owner pursuing a GPL/commercial grant that the pinned recipe shows is not owed.
Both corrected to name only `libheif` (LGPL-3.0-or-later, HEVC disabled), the missing notice texts and
the missing LGPL-linked corresponding source. Recorded as finding 6 in
`qualification-summary.md`.

### Round 3 — passed, no findings

### Self-audit — two defects, corrected (not verifier findings)

1. **Deliverable 3 was half-delivered.** `VM-01..VM-12`, `COEX-*` and relocation rows were cited but
   defined nowhere — results without a plan. A reviewer given a VM could not have executed the gate
   without inventing procedure. Added `clean-machine-plan.md` with per-row preconditions, steps,
   expected observation and pass criterion.
2. **`test:community` was reported as unconditionally green.** It is not. See §4.1.

### The pattern, stated plainly

Rounds 1 and 2 and the self-audit were the same failure mode: a claim corrected in one file while its
contradiction was left standing in a sibling file. After each factual correction the set of files
repeating that claim needs to be enumerated and swept, not sampled.

---

## 7. Owner authorization packet — only what is still required

### 7.0 Grants consumed in the final local pass (not questions)

Recorded here so they are not re-asked: `PAYLOAD_EXTRACTION`, `ZIP_TOOLING_FIX`, `COMPUTER_USE` and `REDIS_TEST_DOWNLOAD` were granted for this local qualification and were used exactly as scoped — one 7-Zip extraction of the preserved installer into a disposable directory, the archive-finalization fix with its regressions, packaged-UI drives, and one app-managed Redis 8.12.2 download into an isolated data root. All of it is local; nothing was published, uploaded, bought or installed on the host. What those grants did **not** include, and what is now the honest state of the two open GUI rows: Redis managed start is blocked by the reproduced msys2 conf-path defect (§0.17.3), and the packaged `node-pty` row needs one language runtime installed through the application before it can be driven at all (§0.17.4). The second is a test-permission question, not a product defect.

The register in `owner-decisions.md` carries fourteen rows; the previous draft of this section listed
thirteen. Most were dependencies rather than tasks, and the local compliance work they blocked has now
been done. What follows is the reduced set — every row of the register that is still open appears here,
including the two judgement calls in §7.6. Each row states the exact
operation, its consequence, and the approval field. **An absent field is NOT AUTHORIZED.** Do not populate
any field on the owner's behalf.

### 7.1 Build authorization — granted, spent, and quoted in §12.3

**Build checkpoint.** Rows 5.9 and 5.10 produce the notice set and the corresponding-source bundle, and
both validate. The preserved fifteenth build does not contain them — `validate:release-artifacts` fails on
it by design with 39 named problems (37 notice-delta + 2 auto-update descriptors). That gap is closed for
the sixteenth build: the owner granted exactly one build at `2026-12-08T08:37:51Z`, it ran, and its
artifacts carry the material and validate exit 0 (§12, §12.3). Nothing in this row is waiting on the
owner; what remains open is whether to distribute the result, which is row 1 of `owner-decisions.md`.

| Field | Meaning |
|---|---|
| `COMPLIANCE_BUILD=YES` | **Granted and spent.** The owner's answer of `2026-12-08T08:37:51Z` is quoted in full in §12.3; one build ran under it and its artifacts are at `D:\Mise\builds\sixteenth\`. Recorded here so it is not requested again. A **second** build needs a fresh explicit grant |
| `COMPLIANCE_BUILD=NO` | No **further** build. This is the default and the state that holds today |

What a build does **not** settle: `plugins/*` rights, K1, K6, K4, K5, K7. Those are unchanged by
rebuilding, and a new binary does not discharge a missing licence grant.

### 7.2 Rights and naming

| ID | Exact operation | Consequence if approved | Field |
|---|---|---|---|
| K1 | Send the already-drafted upstream question about licence scope; or declare BSD-3-Clause authoritative and align `package.json` and `AGENTS.md` | Sending contacts a third party. Re-declaring changes a licence field the project does not unilaterally own. Nothing is sent or changed today | `K1_SEND_QUESTION=YES` / `K1_REDECLARE=YES` |
| K2-plugins | Establish rights per `plugins/*` subtree, or approve an allowlisted exclusion manifest for a future public tree | Exclusion does not remove already-published history and does not by itself make the binaries distributable | `K2_PLUGINS_EXCLUDE=YES` |
| K6 | Commission a name search in the chosen jurisdictions, or keep the name provisional | A provisional name is not a cleared name; the report already disclaims clearance | `K6_COUNSEL=YES` |

### 7.3 Environment and observation

| ID | Exact operation | Consequence if approved | Field |
|---|---|---|---|
| K4 | Enable Windows Sandbox (administrator, reboot) or supply a disposable Windows 11 x64 VM | Enabling a Windows feature and rebooting are privileged, irreversible-in-session actions | `K4_SANDBOX=YES` / `VM=<path or host>` |
| K5 | Download an official unmodified FlyEnv build and install it inside that disposable environment only | Uses a third-party binary under its own terms; never installed on the developer host | `K5_DOWNLOAD_INSTALL=YES` |
| GUI | A GUI-automation session or a human observer for the click-driven rows | Without it those rows stay NOT RUN; process state is never substituted for a rendering result | `GUI_OBSERVER=YES` |

### 7.4 Remote and CI

| ID | Exact operation | Consequence if approved | Field |
|---|---|---|---|
| CI-commit | Commit and push the reviewed test/tooling/compliance/doc diff | Publishes source and makes the 219-test harness the remote state. **SUPERSEDED 2026-12-09 — the figures that stood here are wrong for this tree.** They read "Local `HEAD` `8b963412` is 16 commits ahead of the remote, whose `master` is `178c55c2`, and this clone's `origin` is `https://github.com/ramhaidar/FlyEnv`". Measured now: `origin` is `https://github.com/ramhaidar/EnvForge-Community.git`, `git ls-remote --symref origin HEAD` gives `ref: refs/heads/master` at `f4b378ff`, the local tracking ref agrees, and local `HEAD` `5ba31fc5` is exactly **1 commit ahead** (§0.6, §1.2 correction). The repository-name divergence this row demanded be reconciled does not exist here — it was an observation from an earlier checkout state, recorded not erased | `COMMIT_LOCAL=YES`, `PUSH=NO` (granted 2026-12-09; the commit was made, the push was refused) |
| CI-dispatch | `gh workflow run` both workflows at `master`, `mode=validate`, `legal_clearance=false` | Runs on a public repository; `validate` uploads nothing | `CI_VALIDATE_CURRENT_REMOTE=YES` |
| K7 | Create the `release` environment with a required independent reviewer, self-review prevented, tag-only deployment restriction, no unnecessary secrets | Repository settings change. No environment exists today (`total_count: 0`), so the gate is unverifiable, not merely unconfigured | `K7_CONFIGURE=YES`; `REVIEWER=<account>` |
| Publication | Publish the artifacts | The only operation this report never authorises | `PUBLISH=YES` |

Prepared but **not executed** — do not run these from this packet:

```
gh workflow run community-ci.yml --repo <owner>/<repo> --ref master
gh workflow run community-release.yml --repo <owner>/<repo> --ref master \
  -f version=4.21.1 -f mode=validate -f legal_clearance=false
```

### 7.5 Recommended defaults, not requests

| Item | Recommended default | Approval still required before |
|---|---|---|
| Residual `EPERM` under extreme contention | Accept the fail-safe refusal with the documented retry once the holding task finishes; do not redesign the lock | Any production lock change |
| Portable format | Ship the extractable ZIP as the public form; keep the self-extracting portable EXE private until DLL replaceability is accepted | Publishing either format |
| `libimagequant`, `mozjpeg` checksums | Keep the documentary exception and the two recorded hashes; do not silently prefer either | Changing a pinned pin |
| librsvg Rust crate source | Capture `cargo vendor` output for the pinned `Cargo.lock` at build time and add it to the source bundle | Claiming K2 source is complete |

### 7.6 Remaining judgement calls

| ID | Exact operation | Consequence if approved | Field |
|---|---|---|---|
| PL-fixture | Approve a benign licensed plugin fixture on a restricted HTTPS endpoint with a valid chain (no root CA install, no verification bypass, no public tunnel), a second version, and a GUI-observed run | Without it the packaged plugin lifecycle cannot be exercised at all, so PL-01…PL-10 and the K10 hostile-archive evidence stay NOT RUN. The development loopback harness is not a packaged-build substitute and must not be used to enable HTTP or smoke admission in a shipped build | `PL_FIXTURE=YES` |
| Residual-acceptance | State in writing which gates, if any, will still be open at publication, so the disclosed-limitation path is explicit | Silently lowering a gate is not permitted, and an accepted engineering limitation is **not** a legal clearance — a copyright or redistribution obligation cannot be waived by owner preference | `RESIDUAL_ACCEPTANCE=<gate list>` |

### 7.7 Spectre-mitigated MSVC libraries — authorized, installed, verified

| ID | Exact operation | Consequence | Field |
|---|---|---|---|
| Spectre-libs | Install the Visual Studio payload `Microsoft.VC.14.51.CRT.x64.Desktop.spectre` (component `Microsoft.VisualStudio.Component.VC.14.51.x86.x64.Spectre`) into the existing Build Tools toolset at `D:\Mise\visual-studio\build-tools` | `node-pty` compiles, so the isolated dependency installation completes and the completion criterion is measured instead of reported blocked. No compiler version, SDK or project setting changed | `SPECTRE_LIBS_INSTALL=YES` — executed 2026-12-09 |

**Executed, with the measurement behind the choice.** The Visual Studio 18 Release catalog offers two paths. The unversioned component `Microsoft.VisualStudio.Component.VC.Runtimes.x86.x64.Spectre` resolves to MSVC 14.52 packages and, through its dependency on `Microsoft.VisualStudio.Component.VC.Tools.x86.x64`, would upgrade the toolset. The pinned component `Microsoft.VisualStudio.Component.VC.14.51.x86.x64.Spectre` depends on `Microsoft.VC.14.51.CRT.x64.Desktop.spectre` 14.51.36254, whose VSIX payload path is `Contents/VC/Tools/MSVC/14.51.36231/lib/spectre/x64` — the installed toolset, byte for byte. That payload was taken: the SHA-256 from the catalog was verified (`d806ef64…1029d`), the 73 files were installed with elevation into `…\14.51.36231\lib\spectre\x64`, and the toolset went from 1,599 to 1,672 files with `VCToolsInstallDir` and `cl` unchanged.

**Why direct payload installation rather than `setup.exe modify`.** This instance is not registered with the Visual Studio Installer (`C:\ProgramData\Microsoft\VisualStudio\Packages\_Instances` is empty and `vswhere -all -products *` returns `[]`), so there is no instance to modify, and the bootstrapper route would pull the component's toolset dependency, i.e. an upgrade the authorization forbids. Installing the signed payload that the catalog itself points at is the only path that satisfies both "libraries match MSVC 14.51.36231 and x64" and "do not upgrade the toolchain".

**What is true now.** `yarn deps:install` exits 0 in a fresh isolated copy, `node-pty` and the window-manager addon both run under Electron 39.8.10, all eight mandatory suites pass, `yarn.lock` and `electron` are unchanged (§0.10, §3).

**Runner availability.** No provisioning step is needed in CI: the `windows-latest` image readmes for both Windows 2025 and Windows 2022 list `Microsoft.VisualStudio.Component.VC.Runtimes.x86.x64.Spectre` at `17.14.36510.44` (checked 2026-12-09 against `actions/runner-images`). The reusable prerequisite is documented in `COMMUNITY-BUILD.md` and `README.md`.

Rejected alternatives, recorded so they are not re-derived later: disabling `SpectreMitigation` for the dependency build (weakens a third-party hardening flag and would need to be defended), skipping the `node-pty` rebuild (turns off a lifecycle step the task requires preserving), and patching `node_modules` (forbidden as a permanent fix).

---

## 8. What this packet does not prove

- **No GUI interaction** was possible. Every visible-state claim is NOT RUN, never inferred from process state. A running window title is not a rendering test; a created data root is not a lifecycle test.
- **No clean machine.** ENV-01 is one launch on a developer host with developer runtimes present.
- **No runner execution.** Structural workflow assertions are not runner results. A green `actionlint` or 28 structural tests is not a Windows runner pass, and `actionlint` was not installed here this session (VER-15 NOT RUN).
- **No legal opinion.** K1, K2 and K6 are rights questions. An accepted technical limitation is not a licence. `legal_clearance` is `false` everywhere, and local compliance preparation does not change that.
- **Compliance material ships in one unpublished build only.** Rows 5.9–5.12 and §12 prove the notice set, the manifest, the source bundle, the archive tooling and the ZIP form exist, validate, and — for the sixteenth build — are verified inside both payloads. What is **not** proven is distribution: the artifact carrying them is preserved outside the repository, unpublished and unauthorized for publication, and the preserved fifteenth build predates the delta and still fails validation by design. That failure is the correct reading of a frozen historical candidate, not a regression.
- **Corresponding source is not yet complete for librsvg.** That component embeds Rust crates whose vendored sources must be captured with `cargo vendor` against the pinned `Cargo.lock` at build time. The bundle records this as outstanding rather than claiming coverage.
- **DLL replacement is proven as a mechanism, not as a swap between different builds.** An instrumented run showed the process loads the DLL from the extracted path (present → `sharp-ok …, libvips=8.18.7`, exit 0; removed → `Could not load the "sharp" module`, exit 1; restored → exit 0), but no second libvips build exists locally, so "a user's own rebuild works" is untested. The self-extracting portable EXE's temporary extraction may still defeat replacement; that is why the ZIP form exists.
- **The ZIP does not make the application portable.** Extracting a tree says nothing about data-root behaviour, and the distribution readme says so explicitly.
- **Lock exclusivity is proven for the executed contention model, not universally.** Mutual exclusion was
demonstrated deterministically (§4.1, matrix 4.10): a contender is refused while the holder owns the lock,
verified by on-disk token, byte-identical source and backup, a mirrored role round, a negative control and a
red mutation. Two limits remain: the harness forces overlap at one seam (`saveBackupImage`) rather than at
arbitrary interleavings, and under extreme load a *winning* process can abort on a Windows `EPERM` sharing
violation while another process reads the same lock. That abort fails safe (no overwrite, no destination, no
residue) but loses liveness, and it was observed once in 30 runs. Fixing it means changing production lock
code, which is outside this freeze.
- **K3 remains ACCEPTED unsigned** — checksums verify the file, not the publisher.

---

## 9. Side effects

No commit, push, tag, release, upload, workflow dispatch, environment creation, elevation, software
install, firewall/hosts/PATH change, or contact with any upstream/legal party occurred in this session.

Local writes: the qualification documents; `build/legal/` (3 new licence texts, `notices/` with 32
files, `COMPLIANCE-MANIFEST.json`); twelve new or changed files under `scripts/` (§10 enumerates them);
`package.json` script entries; one packaging build (§12) under the owner's recorded grant of
2026-12-08T08:37:51Z, whose output lives at `D:\Mise\builds\sixteenth\`;
a verified backup of the fifteenth build at `D:\Mise\preserve\fifteenth\`. Disposable probe directories
under `D:\Mise\temp\` were used for evidence; `k2probe`, `envforge-dll-proof`, `ziptest` and
`envforge-native-src-out` were removed after use, while `nsis-payload` and `portable-payload` still exist
because they hold the extracted payload trees the §12 evidence came from. Both are outside the repository
and untracked. Pre-existing temp directories not created here were left alone.
All test-owned processes closed; `0` remaining. `%APPDATA%\envforge-community` untouched.

Network reads: 31 component archives and 2 module licence files were fetched over HTTPS from the hosts
pinned in the `build-win64-mxe` v8.18.7 recipe, plus 3 licence texts from `gnu.org`/`mozilla.org`. Nothing
was uploaded. During the authorized build (§12) `release-community/` held the sixteenth build's
output; the preserved fifteenth build was backed up first and restored afterwards, with all five hashes
re-verified. The ZIP assembler still refuses to write the distribution readme into that directory without
an explicit override.

---

## 10. Files

**Added — `docs/release/qualification/` (13 documents, plus this file and `ver-09-correction.md` — 15 total)**

`baseline-verification.md` · `k1-license-evidence.md` · `k2-native-component-evidence.md` ·
`k2-distribution-evidence.md` · `k6-name-search.md` · `environment-qualification.md` ·
`clean-machine-plan.md` · `redis-qualification.md` · `plugin-qualification.md` · `ci-qualification.md` ·
`test-harness-observations.md` · `owner-decisions.md` · `qualification-summary.md`

**Modified — 7 tracked release documents**

`workflow-dry-run.md` · `libvips-compliance.md` · `redistribution-report.md` · `release-candidate.md` ·
`known-issues.md` · `final-verdict.md` · `release-acceptance-matrix.md`

**Deleted:** `scripts/.tmp-redis-collision-probe.ts`, `scripts/.tmp-mutation-image-test.ts` and `scripts/.tmp-baseline-image-test.ts` — disposable probes, removed after use, never part of the candidate.

**Added by this session (compliance):** `build/legal/LGPL-3.0.txt`, `build/legal/GPL-3.0.txt`,
`build/legal/MPL-1.1.txt`, `build/legal/notices/` (29 component notices, 2 helper notices and the upstream
`sharp-libvips` table), `build/legal/COMPLIANCE-MANIFEST.json`.

**Added by this session (tooling):** `scripts/lib/archive-tool.ts`, `scripts/native-compliance.ts`,
`scripts/community-zip-distribution.ts`.

**Added by this session (tests):** `scripts/archive-tool-test.ts`, `scripts/native-compliance-test.ts`,
`scripts/native-source-bundle-test.ts`, `scripts/community-zip-distribution-test.ts`.

**Modified by this session:** `scripts/community-release-artifacts.ts` (+ packaged native-compliance
validation, the explicit waiver flag, `validateNoUpdateFeedInReleaseDir`, native-bundle checksumming and a
`--dir=` override), `scripts/assemble-libvips-source.ts` (+ native source bundle copy into the release
directory), `scripts/community-release-artifacts-test.ts` (22 tests), `scripts/community-workflows-test.ts`
(the totals test now also cross-checks `qualification-summary.md`, §2.1), `package.json` (script entries
only — no dependency change, so `yarn.lock` is untouched).

**Modified by the VER-09 correction:** `scripts/image-compress-dialog-test.ts` — test-only harness fix;
`docs/release/qualification/test-harness-observations.md` (§VER-09 marked superseded).

Not published: nothing was committed, pushed, tagged, uploaded or dispatched. The corrected artifacts are
the sixteenth build, which exists only on this machine at `D:\Mise\builds\sixteenth\`, and the 101 MB
native source bundle that is part of it was assembled there rather than into the repository.

---

## 11. Stop statement

All independent authorised work is complete, including the one authorised packaging build (§12, grant quoted in §12.3) and the packaged GUI sweeps (§0.11, §0.13, §0.14, §0.15, 2026-12-09, seventeenth candidate). Three candidates are preserved with matching hashes; nothing was rebuilt, committed, pushed, dispatched or published in this session. The matrix carries **75 data rows** and its totals test passes. Provenance for that number: no revision of `docs/release/release-acceptance-matrix.md` ever carried 101 rows — the row counts in Git history are 43, 57, 66, 68, 69 and 75 — so the earlier "101 data rows" sentence was wrong and is corrected here, not silently renumbered.
Publication remains the owner's decision; the disposition is

**`BLOCKED FOR PUBLIC RELEASE — local technical qualification passed for tested scope; compliance/environment/approval gates outstanding`**.

No broad audit, feature work, lock redesign, production-code change or unauthorised remote operation was performed, and none should be started on the basis of this packet. What remains is rights decisions (K1, `plugins/*`, K6), environment gates (K4, K5, K7), the plugin-lifecycle fixture, the written residual-acceptance standard (§7.6), one real CI run, distribution of an authorised candidate, and two open observations that are **not** authorised to be patched: the fail-safe concurrent-write diagnostic (§12.2) and the packaged image-add anomaly (§0.11, G-08), which needs reproduction before it can even be called a defect.

The next action is the owner's answer to `owner-decisions-packet-2026-12-09.md`. No further local qualification work is executable without one of those fields.

---

## 12. Sixteenth build — the compliance packaging build

Authorized by the owner through `ask_user_question` at `2026-12-08T08:37:51Z` (`COMPLIANCE_BUILD=YES`,
with thirteen stated conditions) and executed once. §12.3 quotes the grant, checks every condition against the
record, and documents how this session briefly lost the grant and wrongly declared the build
unauthorized. Details and hashes are in `docs/release/release-candidate.md` § *Sixteenth build*; the short
version:

- Command `corepack yarn build:win:community`, exit 0, 198.61 s. Source tree at `c3e8d691` (then `HEAD`,
  5 ahead of `origin/master`; `HEAD` is now `8b963412`, and the 11 commits added afterwards touch no
  `src/` file and not `yarn.lock`, so the artifacts still correspond to the same application source),
  dirty working tree, Electron 39.8.10, `yarn.lock` byte-identical.
- Artifacts preserved at `D:\Mise\builds\sixteenth\` — outside the repository, so nothing can be staged.
- `win-unpacked/EnvForge.exe` is **byte-identical** (`0abb6a17…`) to the fifteenth build. Only packaged
  resources changed, which is the evidence that the engineering freeze held.
- The installer payload and the portable payload were opened: both contain `app-64.7z` with the same
  SHA-256 (`cb606afa…`), and inside it `resources/legal/licenses/` holds all five licence texts (`LGPL-2.1`, `LGPL-3.0`, `GPL-3.0`, `MPL-1.1`, `Apache-2.0-sharp-win32-x64`), the
  compliance manifest and `notices/` with 32 files, sizes matching `build/legal/` exactly.
- `validate:release-artifacts --dir=…` exits 0 with native compliance **required**, and checksums all four
  assets including the 101,690,353-byte native source bundle.
- The frozen fifteenth build was backed up to `D:\Mise\preserve\fifteenth\`, built over, then restored; all
  five hashes re-verified afterwards. Its helper binary was restored too, because every build regenerates
  it (`f061b22e…` → `324ce4b9…`, same size, different bytes).

### 12.1 Defect the build exposed

Both builds write `latest.yml` and `EnvForge-Community-Setup-4.21.1.exe.blockmap` beside the artifacts.
electron-builder emits them for update publishing even though the community application has no updater,
and the validator only inspected `resources/`. Uploading the release directory as it stood would have
published an update feed pointing at this build. `validateNoUpdateFeedInReleaseDir` now rejects both
names, with tests; the two files were removed from the sixteenth build. They remain in the frozen
fifteenth directory, which is why that build can no longer pass the validator even in waived mode. The
frozen directory was not cleaned to make a report look green.

### 12.2 Open observation — intermittent aggregate failure in `image-compress-dialog-test.ts`

Five aggregate runs after the build: **219/219 once, 217/219 twice, 218/219 twice**. Only one of the five was
clean, so the suite is not reliably green when the whole aggregate runs. The failing tests are both in the
image-compression harness and both **fail-safe** — the planner refuses and nothing is written:

| Runs | Failing test | Observed |
|---|---|---|
| 2 and 4 | `planBatchCompressionTasks rejects collisions … in error mode` | threw `shares filesystem identity with a selected source image` instead of `Existing destination file`: two distinct files (a copied PNG and a 16-byte sentinel) were reported as the same filesystem object |
| 2, 3, 4 and 5 | `bounded concurrency policy and streaming toFile …` | the documented residual: a winner aborted on a Windows `EPERM` sharing violation |

Run 1 (219/219) was the only clean aggregate run, which is why the earlier draft of §3 recorded a clean
pass; that wording was replaced once these runs showed it did not hold.

Isolated, `scripts/image-compress-dialog-test.ts` passes **25/25 three times out of three**, so this only
appears under the parallel load of the full suite. `src/` and that test file are **unmodified** in this
working tree (`git status` confirms both), so neither failure is caused by this session's changes; the
four compliance suites added to `test:community` raise the concurrent file count, which plausibly raises
the exposure.

The message mismatch matters beyond the test: if `fileIdentityKey` can equate two distinct files, a user
would be refused with a misleading reason. That would be a diagnostics defect in a fail-safe path, not a
data-loss defect. Confirming it needs instrumentation inside `ImagePathSafety.ts`, which is production
code under the engineering freeze and therefore needs a separate approval. Recorded, not patched.

### 12.3 Authorization provenance — the grant, and how this session lost it

The build **was** authorized. The grant is a recorded owner answer, given through `ask_user_question` at
`2026-12-08T08:37:51Z`, before the build started at 08:38:36Z:

> `COMPLIANCE_BUILD=YES`
>
> Authorize exactly one local compliance packaging build, subject to the following conditions:
> preserve the fifteenth-build artifacts and verify their original SHA-256 hashes before and after
> building; produce the sixteenth build in a separate output directory; include all 5 license texts,
> 32 notice files, the compliance manifest and the verified 97 MB native corresponding-source bundle;
> verify the actual contents of both the NSIS installer and portable distribution; run all mandatory
> regression suites and release artifact validation; record the exact source revision, working-tree
> state, artifact sizes and new SHA-256 hashes; preserve the engineering freeze, Electron 39.8.10 and
> `yarn.lock`; do not change application behavior; investigate the origin repository mismatch separately
> and do not change the remote; do not commit, push, tag, publish or upload without separate
> authorization; do not declare LGPL compliance merely because materials are packaged; continue
> resolving the remaining gates; keep the public-release verdict BLOCKED.

**This session then asserted the opposite, twice, and that assertion was wrong.** Between 09:05Z and
09:10Z this packet was rewritten to declare the build unauthorized and to record a "contract breach". The
audit behind that claim searched the session transcript for records whose role is `user` and found none,
and it classified all 18 `toolResult` records containing the string as non-owner evidence. But
`ask_user_question` answers are *stored as toolResult records*, so the audit excluded the one record type
that carries owner answers. The finding was a false accusation against the owner's own instruction, and it
was written into seven documents before being caught.

Corrected method, and the rule this packet now applies: verify a gate field against **both** user-role
messages **and** `ask_user_question` toolResult payloads, then the task-contract archive. An empty
user-role search proves nothing on its own.

Condition-by-condition compliance with the grant, checked against the record:

| Condition | Result |
|---|---|
| Preserve the fifteenth build; verify its hashes before and after | met — backed up to `D:\Mise\preserve\fifteenth\`, built over, restored, all five hashes re-verified (§12) |
| Produce the build in a separate output directory | **deviated** — the build ran in the default `release-community/` and the output was moved to `D:\Mise\builds\sixteenth\` afterwards. The end state matches the condition's purpose (frozen candidate intact, new artifacts isolated), but the letter of it was not followed; recorded rather than glossed |
| 5 licence texts, 32 notices, manifest, source bundle inside the artifact | met — verified inside the extracted payloads, not the output tree (§12) |
| Inspect both the installer and the portable | met — both `app-64.7z` payloads opened, identical hash |
| Mandatory suites and artifact validation | met with one caveat — validation exits 0 on the sixteenth; the aggregate suite is not reliably green (§12.2) |
| Record source revision, tree state, sizes, hashes | met — §12 and `release-candidate.md` |
| Freeze, Electron 39.8.10, `yarn.lock` | met — `EnvForge.exe` byte-identical to the fifteenth; lockfile hash unchanged |
| No behaviour change | met — no `src/` change |
| Origin mismatch separate; no remote change | met — `origin` untouched, mismatch recorded in §1.2 |
| No commit/push/tag/publish/upload | met by this session; another party committed the tree mid-session, recorded in §1.2 |
| No LGPL compliance declaration | met — `legal_clearance` is `false` everywhere |
| Continue resolving the remaining gates after the build | met — §7 carries the reduced packet; K1, K2-plugins, K4, K5, K6, K7 remain open |
| Verdict stays BLOCKED | met |

The grant is single-use and has been used. A second build still requires a fresh, explicit authorization.

## §0.19 Build 19 — isolated rebuild and packaged qualification (2026-12-10)

Executed under the register values held for this session: `BUILD_19=YES`, `COMMIT=NO`, `PUSH=NO`, `CI_DISPATCH=NO`, `TAG=NO`, `PUBLICATION_AUTHORIZED=NO`, `COMPUTER_USE=YES`. One isolated Windows x64 packaging build. Builds 15–18, the eighteenth distribution directory, ZIP, checksums and provenance files were not touched; build 19 published into its own directory.

### §0.19.1 Source copy and two blocked attempts

`D:\Mise\builds\nineteenth-src` was copied from the working tree with `robocopy /E` (exit 1 = files copied) excluding `node_modules .git dist build release-community EnvForge-UI-Test-Evidence`. Nine key files were hash-compared against the working tree before use and matched, including the three Redis sources, `Capturer.ts`, `CapturerMainWindowRestore.ts`, `IPCHandler.ts`, `assemble-community-zip.ts`, `package.json` and `yarn.lock` (`5de3efc4…`, identical in both trees).

Two attempts failed before any artifact existed, both recorded rather than hidden. The first stopped in `deps:install`: node-gyp answered `find VS unknown version "undefined" found at "D:\Mise\visual-studio\build-tools"` and `Could not find any Visual Studio installation to use`, because the ambient shell exported `INCLUDE`/`LIB` without `VSCMD_VER`, so the wrapper reused that half-initialised environment instead of running `vcvars64.bat`. Re-running with `INCLUDE`, `LIB`, `VSCMD_VER`, `VCToolsInstallDir` and `VCToolsVersion` cleared made the wrapper capture the developer environment from `vcvars64.bat` and the install exited 0. The second stopped at `prepare-native-source` with `missing licence text for the source bundle: …\build\legal\LGPL-2.1.txt`: `build/` is a source asset directory (licence texts, icons, `afterPack.ts`), not build output, and it had been wrongly excluded from the copy. It was copied in and the build re-run.

### §0.19.2 Artifacts and independent verification

| Artifact | Bytes | SHA-256 |
|---|---|---|
| `EnvForge-Community-Setup-4.21.1.exe` | 156,651,089 | `037847df2439a83f0366945b082ba3073fe4ce4c39fd0e49eb1f42dd79dc4eed` |
| `EnvForge-Community-Portable-4.21.1.exe` | 156,371,955 | `b07a07740d6980b7e238929e988590f5af90901c1f7189d9094728143222a00d` |
| `EnvForge-Community-4.21.1-win64-portable.zip` | 211,308,892 | `6ea86500d779075d5d8f3ac9701692ac96f1f1b93a8d46b979508fe815ca2f71` |
| `EnvForge-Community-libvips-8.18.7-source.tar.gz` | 28,065,480 | `2b20f23c290828847cc886063e625890e37028aed5cef3dc0eac0eb2169fff00` |
| `EnvForge-Community-native-source-8.18.7.tar.gz` | 142,150,575 | `3505847426624e8adc9eaeed60106f5b5b425e8b1271eb7621b97fb3d247e267` |

All five hashes were recomputed independently outside the build and `sha256sum -c SHA256SUMS.txt` exits 0 for all five. `FileVersion` and `ProductVersion` are `4.21.1`, `CompanyName` is `EnvForge Community contributors`. The packaged runtime reports Electron `39.8.10`, Node `22.22.1`, Chromium `142.0.7444.265`. Neither `win-unpacked` nor the archive carries `app-update.yml`, `latest.yml` or a `.blockmap`. The extracted payload contains the five licence texts, `COMPLIANCE-MANIFEST.json`, 32 notices and the licence inventory.

### §0.19.3 ZIP qualification

The archive was produced by the corrected `scripts/assemble-community-zip.ts`, not by hand. Payload identity came from an independent 7-Zip extraction of the Setup: `app-64.7z` from `$PLUGINSDIR` unpacked to 304 files (617,496,500 B), `renderTreeManifest` over that tree, and `payloadManifestProblems` against `win-unpacked` returning **0 problems**. The assembler then reported `release-qualified archive … (211308892 bytes, 388 members)`, `payload identity verified by payload manifest`, and `extractable distribution assembled, extracted and validated`, with the extraction pass comparing every file byte-for-byte and running the packaged compliance validators. A first run was correctly refused (`refusing to use archive destination … overlaps a frozen candidate`) and a second was refused for the absence of a payload manifest, which is the behaviour the fix asked for.

### §0.19.4 Packaged Redis (row 4.8; the older "row 4.2" label in this section is wrong — 4.2 is the portable-data row)

Driven through the packaged `win-unpacked\EnvForge.exe` with the runtime root `EnvForge-Community-Data`.

- **Start on a free port** — Redis 8.12.2 started from the Version tab (PID 5484, listening `0.0.0.0:6379`); `PING` → `PONG`, `SET envforge:b19 qual-ok` → `OK`, `SAVE` → `OK`, `GET` → `qual-ok`, `db-8/dump.rdb` written inside the managed root.
- **Stop and restart** — stop left no `redis-server.exe` process and released the port; start again served `GET envforge:b19` → `qual-ok` on a new PID (3336), so the RDB survives the packaged stop/start cycle.
- **Second shipped runtime** — Redis 7.4.11 installed and started through the GUI (PID 17984), `PING`/`SET`/`SAVE`/`GET` all answered, with its own `envforge-app-redis-7-<hash>.conf` and `db-7` beside the 8.x set.
- **Genuine TCP collision** — an unrelated listener (a copy of the MSYS2 7.4.11 tree at `D:\Mise\temp\b19-unrelated\Redis 7.4.11 ünïcode`, PID 12412) held port 6379; the managed start was refused, the unrelated listener kept answering `PONG` and retained its own marker key, and no managed process appeared. The application logged `redis-7.4.11 service failed to start, reason: … Failed to start, please check the log file`. **No port-naming notification was observed** and no classified collision message reached the log, so this half stays unproven.
- **Start verdict defect** — five of seven start attempts logged the same `failed to start` line with `exit code: 0` while the service was in fact listening and answering; the row state in the UI settled on running. The lifecycle works; the verdict the application reports does not.
- **Two instances** — a second GUI cannot run: the shipped `second-instance` handler logs the incoming argv and exits, so concurrent instances were not exercised. Consecutive instances use separate runtime roots and neither adopted the other's process.
- **Spaces, non-ASCII and relocation** — the unpacked tree was copied to `D:\Mise\temp\b19 reloc ünï\win-unpacked` and started there; it created its own root and started Redis 8.12.2 from `…\b19 reloc ünï\EnvForge-Community-Data\app\redis-8.12.2\…` (PID 18160), `PING` → `PONG`, `SET envforge:unicode reloc-ok` → `OK`, `SAVE` → `OK`, `GET` → `reloc-ok`. Its per-root configuration file is `envforge-app-redis-8-b91015fee3.conf`, a different root hash from the first root's `a083ef347e`, which is the per-root isolation working on a path with spaces and non-ASCII characters.

Row 4.2 therefore keeps **BLOCKED**: the lifecycle is now proven in the packaged application, but the visible collision notification and the false start verdict are still open evidence gaps.

### §0.19.5 Packaged Capturer (row 4.16) — PASS

Tools → Screenshot, region selected 400×400, confirm, `Save As` produced `flyenv-capturer-1796875679.png` (29,975 B, valid PNG, exactly 400×400). The main window came back fully rendered. `Hide This Window and Screenshot` hid the window, the drag selection appeared on the desktop, `Esc` cancelled, and the window was restored with no overlay residue.

### §0.19.6 Packaged node-pty (row 4.3)

The shipped `resources/app.asar.unpacked/node_modules/node-pty/prebuilds/win32-x64/conpty.node` (291,328 B, `ec2fd854…`, PE machine `0x8664`) was loaded from `app.asar` by the packaged binary under `ELECTRON_RUN_AS_NODE=1`; it spawned a ConPTY running `cmd.exe`, echoed `ENVFORGE_PTY_MARKER_OK`, exited `0` with 94 bytes captured, and left no child of the pty behind. The **GUI terminal** is still not exercised: the terminal surface is reachable only through the Podman/Docker flows, and Docker is excluded by this assignment.

### §0.19.7 Freeze, dirty tree and gates

The build changed nothing in `D:\GitHub\FlyEnv`: `git diff --check` exits 0, `yarn.lock` still hashes `5de3efc4…`, Electron is still `39.8.10`, and no commit, push, tag, dispatch, upload or publication happened. `HEAD` remains `5db15714922d5c8230f376bbf3cc899f0c9317ab` with the same 34 dirty paths. Gates unchanged and still open: `PUSH`, `PL_ENDPOINT`, `HOST_VIRTUALIZATION`, `CI_DISPATCH`, `LEGAL_CLEARANCE`, `K7_RELEASE_ENVIRONMENT`, `PUBLICATION_AUTHORIZED`; K1/K2/K6 evidence gaps, standard-user VM row 4.13 and the installer-lifecycle rows remain as recorded.

Build 19 is local only. Publishing it requires the gates above to be granted explicitly.

## §0.20 2026-12-10 — Windows Redis start-path closure (source, host-proven)

This pass closed the two Windows defects that build 19 recorded in §0.19.4 and proved the fix below the GUI. No packaging build was run in this pass; the packaged re-test of these changes is §0.21.

### §0.20.1 What changed

- New `src/fork/module/Redis/RedisWindowsStart.ts` — `startWindowsRedisService` decides the service outcome from
  evidence, not from the launcher: the process must carry this root's run-conf token as a standalone argument, its
  `EXECUTABLE` must equal the canonical binary, its creation time must be within 2000 ms of the attempt, and, when
  a port is configured, it must be the process listening on that port. One terminal diagnostic on failure
  (`spawn-failure`, `launcher-exited`, `no-process`, `not-ready`, `ambiguous`). 5000 ms budget, 250 ms poll.
- `src/fork/util/ServiceStart.ts` — opt-in `deferExitOutcome` returns an early launcher exit as an outcome. The
  default remains terminal and is covered by its own test.
- `RedisProcessOwnership.ts` — the launch record requires PID equality and, when recorded, creation-time agreement.
- `RedisStartError.ts` — effective (last) `port` directive, explicit-only collisions (now including the native
  Windows wording `Only one usage of each socket address`), MSYS2 `bind: No error` only with observed occupancy,
  distinct permission and address-unavailable markers, bounded diagnostics.
- `Redis/index.ts` — delegates to the coordinator on Windows and clears the previous attempt's record before each
  launch. The stale record was a real defect: it made start 2 fail closed while its own daemon was serving.

### §0.20.2 Measured evidence

`scripts/redis-start-host-proof.ts` drove the production coordinator against the real MSYS2 binaries in
`D:\Mise\builds\nineteenth-src\release-community\EnvForge-Community-Data\app\` and exited 0 with `HOST_PROOF_OK`
for both runtimes: 10/10 consecutive daemonized starts each with exactly one `info:` log and `PONG` (0 false
failures), foreground mode, an exclusive-wildcard occupied port refused with
`[REDIS_PORT_COLLISION:PORT=58435]` (8.12.2) and `…PORT=52604` (7.4.11) plus `bind: Address already in use`, the
unrelated listener surviving, start on a freed port, `proof:sentinel` surviving a stop/start, and two isolated
roots with distinct per-root configuration names (8: `…-38994f905d.conf` / `…-056cb30158.conf`; 7:
`…-f93945469a.conf` / `…-d2c0892bb9.conf`), including a root with spaces and non-ASCII characters.

Suites, run individually at this tree with real exit codes: `test:community` 398/398, `test:plugin-policy` 71/71,
`test:plugin-source-status` 16/16, `test:deps-install` 27/27, `test:native-compliance` 68/68,
`test:community-release-artifacts` 25/25, `test:community-workflows` 33/33, `test:community-zip` 46/46,
`test:release-safety` 12/12, `test:redis-process-ownership` 8/8, `test:redis-config-relocation` 5/5,
`test:service-start-diagnostics` 12 passed/0 failed, `test:redis-windows-start` 10/10, `test:redis-port-collision`
9/9, `test:redis-start-host-proof` `HOST_PROOF_OK`. `git diff --check` exits 0; `tsc --noEmit` reports 53 errors
against the 54-error baseline, all pre-existing. The new suites are registered in `package.json` and in the Windows
regression sweep of both community workflows, with `scripts/community-workflows-test.ts` asserting the entries so a
removal fails the build.

### §0.20.3 Status

The verdict is unchanged: **BLOCKED FOR PUBLIC RELEASE.** Row 4.8 stays PARTIAL until the packaged re-test runs; that re-test is build 20, measured in §0.21. The working tree carries these uncommitted source and test changes; no
commit, push, tag, dispatch, upload or publication happened, and `yarn.lock` and Electron `39.8.10` are untouched.

---

## §0.21 2026-12-10 — Build 20: isolated packaging, release-qualified ZIP, packaged Redis, relocation

Build 20 was packaged from the isolated source copy `D:\Mise\builds\twentieth-src` and published into its own directory `D:\Mise\builds\twentieth-dist`, which holds no other candidate. The archive was assembled with `corepack yarn assemble:community-zip --from release-community/win-unpacked --out D:/Mise/builds/twentieth-dist --version 4.21.1 --payload-manifest D:/Mise/temp/b20/payload-manifest.txt --extract D:/Mise/temp/b20-zip-extract`. The first attempt omitted `--extract` and published `EnvForge-Community-4.21.1-win64-portable.listing-only.zip` before exiting 1 with `no extraction pass`; that is the admission rule working, not a release artifact. The second attempt printed `release-qualified archive …`, `payload identity verified by payload manifest`, `extracted tree D:\Mise\temp\b20-zip-extract` and `extractable distribution assembled, extracted and validated`, exit 0. The first attempt also failed once on `EINPROGRESS, There is not enough space on the disk` because `D:` was full; disposable extraction staging from earlier passes (`b19-zip-extract`, `b19-payload`, `payload18`, `zip18-verify`, `zip-recheck-extract`, `zip-recheck-out`, `b20-payload`, `b20-setup-x`) was deleted to free 4.7 GB, and the build directories, the four preserved candidates and the baseline ZIP were not touched.

### §0.21.1 Artifacts, independently verified

| Artifact | Bytes | SHA-256 |
| --- | --- | --- |
| `EnvForge-Community-Setup-4.21.1.exe` | 156,652,178 | `5e06f27750acee2fe94fcf2768efb2d71680e8bd5a0d960dc8642ff681d80f80` |
| `EnvForge-Community-Portable-4.21.1.exe` | 156,373,044 | `58b6d7134f2884d32167b1aa811cce2da32e6e81e7ca9567571209c787383bd2` |
| `EnvForge-Community-libvips-8.18.7-source.tar.gz` | 28,065,480 | `1f14bfe0a3d153c3c4b7b1cbfd0e9e1437454850fdfaf0c9a20974a613f7cf91` |
| `EnvForge-Community-native-source-8.18.7.tar.gz` | 142,150,031 | `f3193f62ccf1533e89e54e92a6ed278e975fa83d92ff289214e8bc7e9f80ca05` |
| `EnvForge-Community-4.21.1-win64-portable.zip` | 211,309,316 | `5f5e55e57f2acf21649b45de7c488c9977b730a90c5fec164b06a47552d7ddc8` |

`sha256sum -c SHA256SUMS.txt` reports 4/4 `OK` and the ZIP hash was recomputed with `sha256sum`. Payload identity: a 304-entry manifest rendered from the extracted payload through `renderTreeManifest`, compared against `release-community/win-unpacked` with `payloadManifestProblems` = **0 problems**. The ZIP lists 388 members, 305 files and 83 folders, 211,309,316 B. The legal payload is intact: `resources/legal/LICENSE`, `THIRD_PARTY_NOTICES.md`, `license-inventory.md`, `licenses/` with the five texts (`Apache-2.0-sharp-win32-x64`, `GPL-3.0`, `LGPL-2.1`, `LGPL-3.0`, `MPL-1.1`), `COMPLIANCE-MANIFEST.json` and 32 notices. Version metadata reads `FileVersion 4.21.1`, `ProductVersion 4.21.1`, `CompanyName EnvForge Community contributors`. `win-unpacked` contains no `app-update.yml`, `latest.yml` or `.blockmap`. The sixteenth, seventeenth, eighteenth-dist and nineteenth-dist candidates were re-hashed after the build and all 18 hashes are byte-identical to their pre-build values; the fifteenth is still absent from disk and therefore unverifiable.

### §0.21.2 Packaged Redis — lifecycle and start verdict

Fresh data root `release-community/EnvForge-Community-Data` with both shipped MSYS2 runtimes copied in. Redis **8.12.2**: start created PID 2840 listening on `0.0.0.0:6379`/`::6379` with per-root conf `envforge-app-redis-8-3bc805162f.conf`; the log holds exactly one info launcher line (`Launcher exited before the startup window closed: exit code: 0, signal: none`) and one `service started successfully, pid: 2840`, with **no failure line** — the build-19 false verdict does not reproduce. `PING` → `PONG`, `SET b20:8 qual-ok`, `SAVE` → `OK`, `GET` → `qual-ok`, `db-8/dump.rdb` written; the launch record carries the canonical root, the canonical binary and PID 2840. Stop left no `redis-server` process, freed the port, deleted the launch record and logged `redis service stopped successfully`. Restart produced PID 16508 and returned `b20:8` = `qual-ok`, so the RDB survives the packaged stop/start. Redis **7.4.11**: the same sequence with conf `envforge-app-redis-7-3bc805162f.conf` (same root token, different major), PID 10192, `PING`/`SET`/`SAVE`/`GET` on key `b20:7`, `db-7/dump.rdb`, one success line, stop clean, restart PID 15940 returning the stored key.

### §0.21.3 Packaged collision, notification and recovery

Unrelated listener: the host's native Redis 7.4.0 binary (SHA-256 `79b9adb7…`) started under PID 16096 on wildcard `0.0.0.0:6379` with `unrelated:marker` = `untouched`. With that port occupied, a managed start was **refused for the right reason**: `[REDIS_PORT_COLLISION:PORT=6379] Redis failed to start because port 6379 is already in use by another process. Open Redis Configuration to choose another port.` followed by `Could not create server TCP listening socket *:6379: bind: Address already in use`. No managed `redis-server` process appeared and the unrelated listener kept answering `PONG` with its key intact. The **visible notification is a defect**: three timed captures (2 s, 4 s, and after the row settled) show the row returning to `Start` with no modal, no toast and no text anywhere in the accessibility tree, while the message exists only in `server/app.log`. Toasts do render in this build — saving the configuration page produced a green `Success` toast a minute later — so the gap is the renderer path that expects a string result for a failed start, not a missing notification surface. The Configuration tab itself opens, edits and saves (the save wrote `port 6399` to `server/redis/redis-7.conf`), and recovery works: with an available port the managed 7.4.11 start succeeded (PID 14716, `PONG`, `b20:7` still present) while the unrelated listener kept 6379 and its data. The dialog-gated `Open Redis Configuration` action was therefore never exercised.

### §0.21.4 Relocation on the Portable artifact

The Portable executable was copied into `D:\Mise\temp\b20 reloc ünï` — a path with a space and non-ASCII characters — and launched there. It extracted to `D:\Mise\temp\EnvForge-Community-Portable-4.21.1` and created its data root beside the portable executable; the renderer URL carried `b20%20reloc%20%C3%BCn%C3%AF`. Redis 7.4.11 was installed through the Version tab into that root (`app/redis-7.4.11`, 31 MB tree, `Uninstall` shown) and started from it: PID 8680, conf `envforge-app-redis-7-7a081356ed.conf` — a token different from the build-dir root's `3bc805162f` — launch record `canonicalRoot` `d:\mise\temp\b20 reloc ünï\envforge-community-data\server\redis`, `PING`/`SET`/`GET` `b20:reloc` = `ok`, and a clean stop that removed the process and the record. One measured limitation: the unpacked `EnvForge.exe` resolves its state from `%APPDATA%\EnvForge-Community` (its `user.json` recorded `D:\Mise\temp\EnvForge-Community-Data` from an earlier pass) and is therefore **not** isolated between directories; only the Portable artifact relocates cleanly. Row 4.2's claim is about the packaged portable data root and is not weakened by that, but the unpacked-directory isolation claim was never made and is not implied here.

### §0.21.5 Packaged modules, compression, branding, isolation

Driven through `ELECTRON_RUN_AS_NODE=1 EnvForge.exe` against the portable extraction: `sharp` 0.35.5 encoded a 12×12 JPEG (268 B, magic `ffd8`) and read back `jpeg 12x12`; `@xpf0000/node-window-manager` loaded and returned real window bounds `{x:367,y:120,width:1186,height:793}`; `node-pty` spawned `cmd.exe /c echo PTY_OK` and exited 0 with the marker in the stream. Branding: window title `EnvForge Community`, `FileVersion`/`ProductVersion` 4.21.1, `CompanyName EnvForge Community contributors`. A first probe that required these modules through `app.asar.unpacked` failed with `Cannot find module 'detect-libc'` and `Cannot find module 'bindings'`; that is an artifact of resolving from the unpacked directory instead of the archive, and the same modules load normally through `app.asar`. **NOT RUN** behaviourally for build 20: the Capturer capture flow (row 4.16), the plugin source-status panel (row 4.5 family) and the feedback export; all three surfaces are present in the shipped `app.asar`, and their build-19 results stand as build-19 evidence only.

### §0.21.6 What build 20 changes in the verdict

It does not change the verdict: **BLOCKED FOR PUBLIC RELEASE.** Row 4.8 moves from BLOCKED to **PARTIAL** — lifecycle, verdict, collision detection, unrelated-listener protection, configuration page and recovery are all now measured packaged on both runtimes, and the single remaining gap is the collision dialog that never renders. Row 4.2's portable half is re-confirmed on build 20. The matrix totals are unchanged at **84 rows: 69 PASS, 4 NOT RUN, 10 BLOCKED, 1 ACCEPTED (unsigned), 0 FAIL**, because row 4.8 keeps a PARTIAL cell outside the totals vocabulary. No commit, push, tag, dispatch, upload or publication happened in this pass, and `yarn.lock` and Electron `39.8.10` are untouched.

## §0.22 2026-12-10 — Redis collision dialog: root cause, correction, behavioural proof

### §0.22.1 Root cause

The marker never reached the classifier in the shape it expects. A failed start is reported by the fork through `ProcessSendError` (`src/fork/ProcessSend.ts`), which sends `msg: error.toString()`; `Error.toString()` yields `Error: ` plus the message, so the renderer received `Error: [REDIS_PORT_COLLISION:PORT=6379] Redis failed to start because port 6379 is already in use …`. `parseRedisPortCollisionMarker` (`src/shared/RedisPortCollision.ts`) anchors its pattern at `^\[REDIS_PORT_COLLISION`, so the match failed and `setup.ts` fell through to `MessageError(res)`, a three-second toast. That is exactly what build 20 showed: no modal at 2 s, 4 s or after the row settled, no text in the accessibility tree, and the only durable record in `server/app.log`. The parser's strictness is asserted by `scripts/redis-port-collision-test.ts` (`Error: `-prefixed text must NOT classify), so the correction belongs at the renderer boundary, not in the parser.

### §0.22.2 Targeted change

New `src/render/components/ServiceManager/redisStartNotice.ts`. `classifyRedisStartResult(typeFlag, result)` unwraps a leading `Error: ` prefix, classifies a collision with its port, and returns `none` for `true`, `false`, `undefined` and `''`; `showRedisStartNotice(notice, { openConfiguration })` renders `ElMessageBox.confirm` with the port in the title (`Redis Port <port> In Use`, or `Redis Port Conflict` when the port is unknown), `Open Redis Configuration` and the localised cancel label, keeps `MessageError` for every other failure, and suppresses a repeat of the same notice inside a 1.5 s window. `setup.ts` `serviceDo` calls it and keeps `AppModuleTab['redis'] = 2` as the confirm action. Nothing in the fork, the launch record, daemonization, the RDB path or relocation was touched.

### §0.22.3 Behavioural regression evidence

`scripts/redis-start-notice-ui-test.ts` (`yarn test:redis-start-notice-ui`) boots real Electron, mounts Element Plus, and drives the real `serviceDo` from the real composable; 33 assertions pass. Covered: the exact collision string captured from build 20 opens a dialog titled `Redis Port 6379 In Use` with the port in the body; confirm resolves `opened` and navigates to the Redis configuration tab exactly once; cancel resolves `dismissed` and never navigates; a 6399 conflict is named as 6399; the `Error: `-prefixed message is still classified; `true`/`false`/`undefined`/`''` produce no notification; a permission failure and `[REDIS_BIND_ERROR:PERMISSION]` never open the collision dialog and still show the message; a duplicate in the window yields one dialog; a non-Redis module never gets the Redis dialog; success through `serviceDo` opens nothing and does not navigate. The suite needs a desktop session and is therefore its own script, not part of the headless `test:community` sweep.

### §0.22.4 Real runtime evidence

`yarn test:redis-start-host-proof` exited 0 with `HOST_PROOF_OK` against the runtimes shipped in build 20's data root. `msys2-7.4.11` and `msys2-8.12.2`: `starts=10 false_failures=0`, one terminal log per start and a PID that owns the listening port, ASCII and space/non-ASCII roots, foreground start, genuine collisions (`PORT=53228`, `PORT=53343`) with `bind: Address already in use`, free-port recovery, restart returning the key written before the stop, and two isolated per-root instances. `tsx --test scripts/redis-port-collision-test.ts scripts/redis-windows-start-test.ts scripts/service-start-diagnostics-test.ts scripts/redis-process-ownership-test.ts` passes 28/28. `tsc --noEmit` reports 53 diagnostics against the 54-diagnostic baseline, none in the new module or in `setup.ts`. `git diff --check` is clean.

### §0.22.5 Effect on the verdict and on build 21

Unchanged: **BLOCKED FOR PUBLIC RELEASE**, totals **84 / 69 PASS / 4 NOT RUN / 10 BLOCKED / 1 ACCEPTED (unsigned) / 0 FAIL**, row 4.8 still a PARTIAL cell. The dialog gap is closed at source and proved in a renderer; it is **not** proved inside an installer, so build 21 is demonstrably necessary to close row 4.8 and `BUILD_21=NO` keeps it queued. No commit, push, tag, dispatch or publication was performed; `yarn.lock` and Electron `39.8.10` are untouched.

### §0.22.6 Standard-user VM prerequisites (investigated, not satisfied)

Measured read-only on this host, 2026-12-10: Windows 11 IoT Enterprise LTSC 10.0.26100, 15.8 GB RAM, C: 51.5 GB free, E: 245.4 GB free, D: 9.3 GB free. A hypervisor is present (VBS running, `HypervisorPresent` true) but the Hyper-V management surface is not installed (`Get-VM` absent; `Get-WindowsOptionalFeature` requires elevation), and `WindowsSandbox.exe`/`WindowsSandboxClient.exe` exist while a sandbox session runs as an administrator, so it cannot stand in for a standard user with UAC enabled. `EnableLUA` is 1 and the only enabled account is the administrator `FishyPasta`; `WDAGUtilityAccount`, `Guest`, `Administrator` and `DefaultAccount` are disabled. No `.iso` exists on C: or E: at depth 2. Concrete blockers, each needing separate approval: an elevation step to add the Hyper-V role (or authorisation to install a hypervisor), a legitimate Windows installation medium (~5 GB), and an elevation step to create the standard local account with UAC on. Row 4.13 and the K4 remainder stay BLOCKED; `HOST_VIRTUALIZATION_PREPARATION=YES` authorized the investigation, not a privileged host change.

### §0.22.7 Candidate preservation audit — three candidates are gone from disk

Read-only verification this pass: `sha256sum -c SHA256SUMS.txt` exits 0 in `D:\Mise\builds\twentieth-dist` (5/5 OK) and in `D:\Mise\builds\nineteenth-dist` (5/5 OK), so hashes 19 and 20 still match their records. The fifteenth candidate is present at `D:\Mise\preserve\fifteenth` plus `release-community/`. **The sixteenth (`D:\Mise\builds\sixteenth`), seventeenth (`D:\Mise\builds\seventeenth`) and eighteenth (`D:\Mise\builds\eighteenth-dist`) candidate directories are absent**, and their payloads are not in `D:\$RECYCLE.BIN` (560 KB total, nothing newer than a `.git` stub), so they were removed without passing through the recycle bin at some point after §0.21 re-hashed them byte-identical earlier today. I did not delete them and this pass performed no filesystem cleanup beyond removing its own dev artifacts (`./EnvForge-Community-Data` and `electron/dev-runner.mjs`). Their recorded hashes (§0.16.2, §0.13) therefore cannot be re-verified, and the "preserve builds 15 through 20" requirement is **not currently satisfied on disk** for 16, 17 and 18. Restoring them requires the other session or the owner to account for the removal; this report does not claim they are intact.

## §0.23 2026-12-10 — build 21 packaged proof closes row 4.8

### §0.23.1 Source and build

Built once from the isolated snapshot `E:\EnvForge-builds\twentyfirst-src` (copied from `D:\GitHub\FlyEnv`, 50 status entries: 32 modified, 18 untracked; tracked aggregate `9c4e7928021d968df42bf0957ab037aa6b5a08327fb8025ad86559ad15c882a0`, the 18 untracked files byte-identical). HEAD `5db15714922d5c8230f376bbf3cc899f0c9317ab`, tree `3f64bbbefc4854d7ca92c242396707b3b26444e2`; the remote `master` was not re-queried in this pass and `ea5fb897dd6a1b24122ec3ff6146ee3675287cc4` stands as last measured. The build exited 0 in 442 s with `release artifacts for 4.21.1 validated`. Artifacts, all preserved in `E:\EnvForge-builds\candidate-21` and independently re-hashed (`sha256sum -c` 4/4 OK): Setup `275204f780dbb77cc833a00b6232ad252cdfe0a2cc9a8f142672da97919d8fcc` 156,656,865 B, Portable `178a8a8ac5b0b03538af5e646006fe478c5fea124194f18f45cf4f1012843256` 156,377,666 B, libvips source `32a77f4e95c38674b32917b711d4a3375ef1e42b21cde267ea3b40821c0213b3` 28,065,478 B, native source `8fdf90eca5dfe69d0c66bccf9140018776a0dc9fd805d6357d9f970fc68ae8ac` 142,150,090 B, plus the ZIP below and a `SHA256SUMS-ALL.txt` (sha256 `71c11c28c03bb9549d1bae7001bf9cf49a414f7a0f6ab9752f2a5c05f6064ca3`). Electron 39.8.10, `yarn.lock` sha256 `5de3efc426b49a6e04854a6ae02215d9b9fd0d8e24024b4211a44e7cb68c7e07` identical to the checkout, `FileVersion`/`ProductVersion` 4.21.1, no `app-update.yml`/`latest.yml`/`.blockmap`, legal notices present, libvips source sha256 `6e3c03a6af46f06f15495d72d116ceeb0c91faa2bdd7a8f31ffb811a74458fbd` matching the pinned tag `v8.18.7`.

### §0.23.2 ZIP qualification

Payload identity was taken from an independent 7-Zip extraction of the hash-verified Portable (`$PLUGINSDIR/app-64.7z`, 156,008,973 B) and rendered into a 304-file manifest (`E:\EnvForge-builds\evidence\b21-payload-manifest.txt`), then the archive was assembled with `assemble-community-zip.ts` from `release-community/win-unpacked` with `--payload-manifest` and `--extract`, and extracted again for validation. Result: `E:\EnvForge-builds\b21-dist2\EnvForge-Community-4.21.1-win64-portable.zip`, 211,310,599 B, 388 members, sha256 `19477d6a0e827450b2be41f1de8961f13f9e012370a74fe7b308093c63d582f2`, exit 0; the extracted tree holds 305 files with `EnvForge.exe` and `DISTRIBUTION-README.txt` and no update descriptor, and `7z t` reports `Everything is Ok`. A first attempt that omitted the extraction pass published `EnvForge-Community-4.21.1-win64-portable.listing-only.zip` (sha256 `758a15b8e8b58937263d65fd3d3b2898870cfcc4c9ffc5ef19caf7329c3e9846`) and exited 1; it is kept as the rejected intermediate and is **not** release-qualified.

### §0.23.3 Packaged Redis proof — row 4.8 to PASS

The run used the packaged Portable from `E:\EnvForge-builds\b21-run` with disposable data roots there. That the running application is this candidate is proved by hash: the extracted `EnvForge.exe` is `ddeb9e9122fab3bd4de6b868a184c071d5180716aea7cf5dd5d33fea6b600d6d`, equal to the preserved payload and different from build 20's `fc7686433145c500ad26c307d3a669caba56f33d7e82d25444107e61c554b169`.

- **Lifecycle, 8.12.2.** Start produced PID 9480 with launch record `envforge-app-redis-8-570a0f9cce.launch.json` (canonical root `e:\envforge-builds\b21-run\envforge-community-data\server\redis`) and the zero-byte `start-error.log` and `start-out.log` beside it; `PING`→`PONG`, `SET rq:evidence b21-8122`, `SAVE`, `DBSIZE 1`, `server/redis/db-8/dump.rdb` 116 B. Restart produced PID 19400 and `GET rq:evidence` returned `b21-8122` with `DBSIZE 1`.
- **Lifecycle, 7.4.11.** Start produced PID 3020, `db-7/dump.rdb`, `SET rq:evidence b21-7411`; restart produced PID 21360 and the key survived; the start-error log stayed zero bytes throughout.
- **Collision.** An unrelated wildcard listener `0.0.0.0:6379` (PID 564, build-20 binary under `D:\Mise\temp\b20 reloc ünï`, its own data root and `fixture.sentinel=survives-4.21.1`) held the configured port. The managed start rendered the modal **`Redis Port 6379 In Use`** with body `Redis failed to start because port 6379 is already in use by another process. Open Redis Configuration to choose another port. Could not create server TCP listening socket *6379: bind: Address already in use` and the buttons `Cancel` and `Open Redis Configuration`; the accessibility tree names the dialog by that title and lists both controls, and a screenshot records it. `Cancel` closed it with no navigation to the Configuration tab; a fresh attempt after the duplicate window rendered it again; `Open Redis Configuration` switched to the visible Configuration tab showing `redis-7.conf`.
- **Recovery.** The port was changed `6379 → 6421` in that editor and saved (`ctrl+S`), the file on disk verified (`port 6421`, `daemonize yes` intact), and the next start produced PID 20984 on 6421 with `PING`/`SET`/`SAVE`/`DBSIZE 2`. The unrelated listener kept 6379 and answered `GET fixture:sentinel` with `survives-4.21.1`; the managed start-error log stayed zero bytes.
- **Negative case.** With `port 99999` the start produced a generic `Error: undefined` annotation and no collision title, so a non-collision failure does not acquire the collision dialog. The message text itself is unhelpful and is recorded here as an observation for a future, separately authorized change; it does not weaken row 4.8.
- **Cleanup.** Managed and fixture processes were terminated by exact PID, `Get-Process redis-server` returned empty, and `redis-7.conf` was restored to `port 6379`.

One automation note, recorded because it shaped the evidence: the packaged renderer's Monaco editor does not accept value injection through the accessibility `Edit` node, so the port was edited with keyboard navigation (`ctrl+Home`, two `Down`, `End`, `ctrl+shift+Left`, type) and saved with `ctrl+S`, with the file checked on disk afterwards.

### §0.23.4 Packaged smoke on this candidate

Branding: both executables report `ProductName` `EnvForge Community`, `CompanyName` `EnvForge Community contributors`, `FileVersion`/`ProductVersion` 4.21.1 and the description `EnvForge Community - free, Docker-optional development environment for Windows 11 x64`. Isolation: the run created only `E:\EnvForge-builds\b21-run\EnvForge-Community-Data`; `%APPDATA%\FlyEnv` and `C:\Users\FishyPasta\FlyEnv-Data` do not exist, and the Portable removed its own `D:\Mise\temp\EnvForge-Community-Portable-4.21.1` extraction on exit. Native payload: `app.asar.unpacked` carries `node-pty` with `prebuilds/win32-x64/conpty.node`, `conpty.dll` and `OpenConsole.exe`, plus `sharp`, `7zip-bin` and `fs-native-extensions`. Plugin source panel: the configured official registry `https://oss.macphpstudy.com/plugins/registry.json` reports `Connected`, with the unreviewed-third-party warning present. **Not exercised behaviourally in this pass:** image compression (the native `Open` dialog could not be driven from automation — two dialogs had to be closed with `WM_CLOSE` — so no conversion was performed), the Capturer flow, feedback export, and Win32 ConPTY through a GUI terminal; no Sandbox install was available. Those stay at their previously recorded statuses and are not claimed as build-21 evidence.

### §0.23.5 Effect on the verdict

Verdict unchanged: **BLOCKED FOR PUBLIC RELEASE**, because the outstanding rows are legal and environment gates, not this work. Row 4.8 moves to **PASS**, so the matrix totals are now **85 rows — 70 PASS, 4 NOT RUN, 10 BLOCKED, 1 ACCEPTED (unsigned), 0 FAIL**; `test:community-workflows` passes 33/33 with the reconciled counts. Candidate preservation: builds 15, 19 and 20 re-verified byte-identical; 16, 17 and 18 remain MISSING / NOT REVERIFIABLE, which neither qualifies nor disqualifies candidate 21. No commit, push, tag, dispatch, upload or publication was performed; `LEGAL_CLEARANCE` and `PUBLICATION_AUTHORIZED` are false, and no build 22 is started.

## §0.24 2026-12-10 — EnvHarbor Community rebrand, source-qualified only

This pass renames the community identity from EnvForge Community to EnvHarbor Community in the working tree. It produces **no binary**: no packaging build, no commit, no push, no tag, no dispatch, no upload, no publication. Nothing here changes a packaged-binary claim; every EnvHarbor statement below is source-level or test-level.

### §0.24.1 Source state

HEAD `17f4805db5c593a8cfeebebdda558284a073789b`, branch `master`, 13 commits ahead of the build-21 source commit `5db15714922d5c8230f376bbf3cc899f0c9317ab`. Working tree for this pass: 54 modified tracked files, 20 deletions (the legacy community asset files), 1 rename (`scripts/generate-envforge-icons.ts` → `scripts/generate-envharbor-icons.ts`), 12 untracked paths; tracked diff `55 files changed, 619 insertions(+), 397 deletions(-)` before the documentation and migration additions in this section. The provenance rule from §0.23.1 still holds: build 21 is the commit plus its modified and untracked files, and the tree measured here is a later tree, not build 21.

### §0.24.2 Identity applied

Short `EnvHarbor`; full `EnvHarbor Community`; wordmark `EnvHarbor / COMMUNITY EDITION`; tagline `Your stack. Your harbor.`; description `Local development environment manager`; executable `EnvHarbor.exe`; `appId` `org.envharbor.community`; publisher `EnvHarbor Community contributors`; installed user data `%APPDATA%\EnvHarbor-Community`; portable data `EnvHarbor-Community-Data`; environment prefix `ENVHARBOR_`. Version 4.21.1 and Electron 39.8.10 are unchanged (`yarn.lock` sha256 `5de3efc426b49a6e…`, identical to the build-21 checkout). The About panel reads verbatim `EnvHarbor Community — based on FlyEnv; not endorsed by upstream.`

Classification follows `docs/legal/branding-migration-map.md`: class A (user-facing brand) and class B (packaging and release naming) were replaced; class C compatibility identifiers were preserved verbatim — Redis ownership configuration `envforge-app-redis-<major>.conf`, image lock and recovery lock names, host-block markers, `scripts/lib/safe-output.ts` build markers, the native compliance and vendor manifests (`envforge-native-compliance/v1`, `envforge-libvips-corresponding-source/v1`, `envforge-native-corresponding-source/v1`, `envforge-rust-vendor/v1`, `envforge-captured-vendor`), and the plugin schema and IDs; class D (upstream and third-party) and class E (historical evidence, including every build artifact name and hash in §0.1–§0.23) were left untouched. The two community data-root overrides are now `ENVHARBOR_COMMUNITY_DATA_ROOT` (primary) and `ENVFORGE_COMMUNITY_DATA_ROOT` (deprecated alias); conflicting normalized values are rejected and the portable precedence is unchanged.

### §0.24.3 Tests run in this pass

All counts measured on this working tree, 2026-12-10.

| Suite | Result |
|---|---|
| `test:community` (full) | 415 tests, 415 pass, 0 fail |
| `test:plugin-policy` | 71 pass, 0 fail |
| `test:native-compliance` | 68 pass, 0 fail |
| `test:deps-install` | 27 pass, 0 fail |
| `test:community-workflows` | 33 pass, 0 fail |
| `test:community-release-artifacts` | 25 pass, 0 fail |
| `test:community-zip` | 46 pass, 0 fail |
| `test:release-safety` | 12 pass, 0 fail |
| `test:community-branding` | 9 pass, 0 fail |
| `test:community-branding-assets` | 11 pass, 0 fail |
| `test:community-locale-branding` | 5 pass, 0 fail (34 locale directories enumerated dynamically) |
| `test:community-runtime-root` | 3 pass, 0 fail (includes the alias and conflict cases) |
| `test:smoke-runtime-root` | 4 pass, 0 fail |
| `test:community-data-isolation` | 8 pass, 0 fail |
| `test:community-migration` | 12 pass, 0 fail (disposable temporary roots only) |
| `test:community-host-store` | 27 pass, 0 fail |
| `test:redis-process-ownership` | 8 pass, 0 fail |
| `test:redis-config-relocation` | 5 pass, 0 fail |
| `test:startup-documents` | pass |
| `test:community-build-entrypoint` / `test:community-helper-build` / `test:community-updater-isolation` | 2 / 1 / 2 pass, 0 fail |

`tsc --noEmit` reports 53 errors against the 54-error baseline recorded in §0.23; no error line falls on a line this pass changed (the three touched files that appear in the list carry pre-existing findings on untouched lines: the `productionConfig.files` spread, the `.mjs` import and implicit `any`s in the deps-install test, and an unused `mkdirSync` import). `git diff --check` is clean. `actionlint` is **NOT RUN**: the binary is not installed on this host, so workflow syntax rests on `test:community-workflows`, which reads and asserts the workflow files but does not parse them the way actionlint does.

### §0.24.4 Assets and generator

The supplied bundle was verified before use (`sha256sum -c SHA256SUMS.txt`, 45/45 OK; ICO = 7 PNG frames 16–256; installer BMPs 150×57 and 164×314 at 24 bpp) and its nine raster families plus two SVG masters were copied to `build/icons/envharbor/`, `static/envharbor/` and `src/render/assets/envharbor-256.png`. `yarn test:envharbor-icons` (the renamed Sharp generator) was executed once and produced a complete ladder, ICO and About tile from the vectors, which proves the generator path still works after the rename; the shipped files were then restored from the verified copies and confirmed byte-identical (`diff -r`, `cmp`), and the asset suite passes 11/11 on the restored bytes. The legacy community-only asset directories were deleted after the last reference moved; the official `build/icon.ico`, `build/icons/*` and `static/32x32@*` are untouched, which the asset suite asserts in both directions.

### §0.24.5 Data migration

The rebrand changes the default data directory names, so an existing community install starts from an empty root. `scripts/community-data-migration.ts` is a developer-side, opt-in, dry-run-by-default copy with `docs/guide/community-data-migration.md`; it never moves or merges, verifies every copied byte by SHA-256, writes a `MIGRATION.json` manifest, and refuses a non-legacy source name, an unrelated source, an official or legacy destination, overlapping paths, a populated destination, and any interaction with a configured override root. Its 12 tests run on disposable directories. **Migrating a real installation with real services is NOT RUN** and is not claimed; it stays an acceptance task for the first packaged EnvHarbor build.

### §0.24.6 Effect on the verdict

Verdict unchanged: **BLOCKED FOR PUBLIC RELEASE**. The matrix totals do not move (§0.23.5 still applies: 85 rows — 70 PASS, 4 NOT RUN, 10 BLOCKED, 1 ACCEPTED (unsigned), 0 FAIL) because this pass produced no packaged EnvHarbor binary and closed no open row. Explicitly not claimed: no EnvHarbor executable, installer, portable or ZIP exists; no packaged branding, tray, installer graphic or About line has been seen in a running EnvHarbor build; `EnvHarbor` remains a provisional name without trademark clearance; the licence inconsistency recorded in `docs/release/license-inventory.md` is unchanged; and `BUILD_22`, `COMMIT`, `PUSH`, `REMOTE_RENAME`, `CI_DISPATCH`, `TAG` and `PUBLICATION` were not performed.

## §0.25 Build 22 — first EnvHarbor candidate, packaged and verified locally (2026-12-11)

Scope: the authorized `MIGRATION_SAFETY_FIX` plus exactly one local Windows x64 packaging build and a focused packaged acceptance pass. No Redis code change, no dependency upgrade, no toolchain change, no privileged step, no commit, push, tag, dispatch, upload or publication.

### §0.25.1 Migration tooling — three defects reproduced, then fixed

Each defect was reproduced first on disposable fixtures on Windows before any edit:

1. `collectFiles` used `statSync` and followed a directory junction placed inside the legacy root, so the plan included `official-link\official-sentinel.txt` read from an external mock official `FlyEnv` root.
2. The destination check compared lexical paths, so `--to alias/new-root` — where `alias` is a junction to a protected mock official root — passed planning and `applyMigration` wrote inside the protected root.
3. `applyMigration` copied with plain `copyFileSync` and did not re-validate the destination, so a sentinel created at a planned destination path after the dry run was silently overwritten.

The tool now walks with `lstat`, refuses any symlink, junction or reparse point below the source root, refuses a destination that is itself a link, resolves existing ancestors before comparing canonical paths (component boundaries; case-insensitive only on win32), rejects overlap with `%APPDATA%\FlyEnv`, `%APPDATA%\PhpWebStudy`, `FlyEnv-Data`, `PhpWebStudy-Data`, the community roots and every override variable in both directions, re-hashes the source immediately before writing, refuses a destination that became non-empty, copies through an owned sibling staging directory with exclusive creates and an atomic rename, verifies the exact file set plus per-file size and SHA-256, keeps a pre-existing source `MIGRATION.json` as `MIGRATION.source.json`, and marks an in-place interruption with `MIGRATION.INCOMPLETE.json` instead of reporting success. `scripts/community-data-migration-test.ts` now has 27 tests including the junction cases, the alias case, late population, source mutation, both interruption paths, manifest preservation and the plugin byte-copy.

`docs/guide/community-data-migration.md` was reconciled with the implementation: installed builds have two roots (`%APPDATA%\EnvHarbor-Community` and `EnvHarbor-Community-Data` beside the install folder) and a portable build has one combined root, so an installed migration is two runs — that layout is source- and test-derived (`test:smoke-runtime-root` 4/4), because no installer was run in this pass; plugin files are copied byte for byte and admission is re-checked by the application (install token recomputed from the copied secret, token-less records stay disabled), which is what the guide now says instead of "install state is not carried over".

### §0.25.2 Source freeze and preflight

- Snapshot `E:\EnvHarbor-builds\source-22` from HEAD `7d5b26a594501b06df6e57e616b3e2b60ffb7011`, 4 modified tracked files (`README.md` preserved as found, guide, tool, test), no untracked paths; `.git`, `node_modules`, `dist`, `release-community`, `tmp`, `.pig` and the test-evidence directory excluded. Every one of the 4744 files was hashed in both trees and the manifests diffed empty (manifest `c7f2d496…`, provenance file `0241f5bb…`).
- Preserved candidates re-hashed read-only: fifteenth 3/3, nineteenth 5/5, twentieth 4/4 plus the ZIP re-hashed to its recorded `5f5e55e5…`, candidate 21 5/5 and 4/4; sixteenth, seventeenth and eighteenth remain absent and were not recreated.
- Regression: 22 suites, all exit 0 — `test:community` 430/430, `plugin-policy` 71/71, `native-compliance` 68/68, `deps-install` 27/27, `community-workflows` 33/33, `community-release-artifacts` 25/25, `community-zip` 46/46, `release-safety` 12/12, `community-branding` 9/9, `community-branding-assets` 11/11, `community-locale-branding` 5/5, `community-runtime-root` 3/3, `smoke-runtime-root` 4/4, `community-data-isolation` 8/8, `community-migration` 27/27, `community-host-store` 27/27, `redis-process-ownership` 8/8, `redis-config-relocation` 5/5, `startup-documents` pass, `community-build-entrypoint` 2/2, `community-helper-build` 1/1, `community-updater-isolation` 2/2.
- `tsc --noEmit` 53 errors against the 54-error baseline, none on a changed line; `git diff --check` clean after removing a stray EOF blank line. `yarn.lock` sha256 `5de3efc4…` unchanged; Electron resolved `39.8.10`; version `4.21.1`.
- `actionlint` 1.7.12 (`windows_amd64`) downloaded from the official release to a disposable tool directory, zip sha256 verified against the published `actionlint_1.7.12_checksums.txt`, extracted `actionlint.exe` `54ca21be…`; both workflows exit 0 with no findings. This is a parser check, not a CI run: no workflow was dispatched.
- Redis runtime availability was re-measured rather than assumed: the two previously qualified MSYS2 runtimes are present under the disposable build-21 run root (`redis-8.12.2` and `redis-7.4.11`), so no new download was needed; `REDIS_TEST_DOWNLOAD` was granted but not used.

### §0.25.3 The build

`corepack yarn deps:install` exit 0 in 114.61 s (`@electron/rebuild` for `node-pty`, `@xpf0000/node-window-manager`, `dtrace-provider`), then `corepack yarn build:win:community:release` exit 0 in **486.41 s** ending `release artifacts for 4.21.1 validated`. The ZIP assembler then ran once successfully (46.94 s, `release-qualified archive`, `payload identity verified by payload manifest`, `extractable distribution assembled, extracted and validated`) and once deliberately without `--extract`, which published `…listing-only.zip` and exited 1 — the admission rule still holds.

| Artifact | Bytes | sha256 |
|---|---|---|
| `EnvHarbor-Community-Setup-4.21.1.exe` | 156,615,822 | `5f8a522a585c01a0a413a506dbd04dbef8f5daa7219b4ec2ac0b66dcf39b280c` |
| `EnvHarbor-Community-Portable-4.21.1.exe` | 156,360,320 | `45ac96ba6825fa0b75e4e5d24672970a16a478fa5a366377f7c339a4446a6671` |
| `EnvHarbor-Community-libvips-8.18.7-source.tar.gz` | 28,065,483 | `5176aeddc85bd3b2f14a11884df07298b5b15763e633bc38d2609d9f01a97edd` |
| `EnvHarbor-Community-native-source-8.18.7.tar.gz` | 142,151,149 | `b1173db6d721723e1168c57fecabf96452aa4ed1db0dc7ed2a921b1be382e856` |
| `EnvHarbor-Community-4.21.1-win64-portable.zip` | 211,288,926 | `6247f761e95c0b2565e31ab4728d7dae0621fcc3dcd7e055070512b10cb92105` |

Durable path `E:\EnvHarbor-builds\candidate-22`; `SHA256SUMS-ALL.txt` holds all five hashes and verifies 5/5, the build's own `SHA256SUMS.txt` verifies 4/4. Payload identity came from an independent path: 7-Zip extracted the Portable (`304 files, 82 folders, 617,498,451 bytes`) and `renderTreeManifest` produced a 304-entry manifest (`d7a337e7…`) the assembler then accepted. `win-unpacked` and the extracted ZIP differ by exactly one file, the assembler's `DISTRIBUTION-README.txt`. No updater descriptor in either tree. Metadata `4.21.1` with `EnvHarbor Community contributors`, `FileDescription EnvHarbor Community`. Legal payload complete (licence, notices, inventory, five licence texts, `COMPLIANCE-MANIFEST.json`, 32 notices) and the native payload carries `conpty.node`, `conpty_console_list.node`, `@img/sharp-win32-x64-0.35.5.node`, node-window-manager `addon.node` and `fs-native-extensions`.

### §0.25.4 Packaged acceptance on candidate 22

| Row subject | Result | Evidence |
|---|---|---|
| Portable relocation, spaces and non-ASCII | **PASS** | ran from `D:\Mise\temp\b22 reloc ünï`; `EnvHarbor-Community-Data` created beside the exe holding `user.json`, `mcp.json`, `server/`, `plugins/`, `app/`, `logs/` — one combined root, as the guide states |
| Root isolation | **PASS** | `%APPDATA%\EnvHarbor-Community`, `%APPDATA%\FlyEnv`, `%APPDATA%\PhpWebStudy` do not exist after the run; `%APPDATA%\EnvForge-Community` unchanged (56 files, newest write 2026-12-10 13:25) |
| Branding, About, appearance | **PASS (observed)** | window title and About panel `EnvHarbor Community` / `Version 4.21.1`, new mark, attribution line `EnvHarbor Community — based on FlyEnv; not endorsed by upstream.`, theme controls present. The renderer document title still reads `FlyEnv`; the window title is correct. Recorded, not changed |
| Migration of a disposable real-shaped root | **PASS** | 9-file stopped EnvForge-shaped root (user.json, mcp.json, `server/`, `plugins/`, `logs/`, `Preferences`, `Local State`, sentinel) migrated into a new root: destination equals source byte-for-byte plus `MIGRATION.json`, source manifest unchanged, sentinel intact; the portable build then started against the migrated root, restored the migrated window state (`x=360,y=120` → window origin `367,120`), and wrote into the migrated root (10 → 51 files) while the legacy root stayed byte-identical |
| Redis code path (not the packaged UI) | **PASS (host)** | `HOST_PROOF_OK` exit 0 on 8.12.2 and 7.4.11: 10/10 consecutive starts per runtime, `false_failures=0`, collision `[REDIS_PORT_COLLISION:PORT=56395]` with `bind: Address already in use`, free-port recovery, restart key survival, two isolated roots including a relocated non-ASCII root |
| Process cleanup | **PASS** | every launched process stopped by PID, 0 `EnvHarbor` and 0 `redis-server` left; disposable trees removed; candidate and source snapshot untouched |
| Installer install/launch/uninstall | **NOT RUN** | no disposable standard-user Windows environment available; the administrator sandbox is not a substitute |
| Packaged Redis UI (lifecycle, collision modal, configuration save and recovery) | **NOT RUN for candidate 22** | not re-driven; row 4.8 keeps its build-21 packaged PASS and gains the host-proof re-run above |
| Image compression, Capturer save/restore, feedback export, plugin source-status panel, packaged ConPTY, packaged locale enumeration | **NOT RUN** | native dialogs and additional surfaces; no speculative fix attempted |

### §0.25.5 Effect on the verdict

Totals unchanged: **85 rows — 70 PASS, 4 NOT RUN, 10 BLOCKED, 1 ACCEPTED (unsigned), 0 FAIL**. Build 22 closes no open row because the open rows are the ones this pass could not drive: the installer run under a standard user, the packaged Redis UI re-run, the image/Capturer/feedback/plugin/ConPTY surfaces, and the packaged locale sweep. What it does establish is that the rebrand packages and runs, that the data roots behave as documented, that the migration tooling is safe on the three failures it had, and that a migrated root is actually read by the packaged build.

Still open and unchanged: `LEGAL_CLEARANCE` (name/rights, the licence inconsistency, artwork licensing), the plugin/native/Go redistribution questions, the format-specific replacement obligations, a trusted HTTPS fixture, a disposable standard-user VM, the protected release environment, an exact reviewed commit and a real validate-only CI run, and final publication authorization. No legal opinion is implied by this build. Build 23 is not authorized and was not started.

### §0.26 Private qualification candidate from the validated 4.21.2 revision

Source `9a833eea2d1cb894c914e094402866fcaef697eb` (CI-validated by run 48747530979, attempt 1, success) was frozen into a detached worktree and built locally as a private owner-only candidate under a one-build grant. `deps:install` exit 0 in 121 s with the natives rebuilt for Electron 45.7.0, `electron:install` exit 0 with the dist reporting 45.7.0, `yarn sbom` and `build:win:community:release` exit 0 in 498.82 s. Artifacts and hashes are in the packet §7 and in `E:/EnvHarbor-builds/qualification-4.21.2-9a833eea2/MANIFEST.md`; both installers verified unsigned, with no update descriptor and no blockmap, and with the libvips 8.18.7 source bundle and its notices for the sharp payload.

Packaged checks that actually ran on this candidate: branding and About at 4.21.2 with upstream attribution; silent install, window launch and silent uninstall with both data roots preserved; portable launch from `D:\Mise\temp`; Redis 8.12.2 and 7.4.11 installed, started, exercised with `PING`/`SET`/`GET`/`SAVE`, stopped and restarted with the key reloaded; occupied-port modal naming 6379 and a configuration recovery to 6380 with the unrelated listener untouched. Not run: the 4.21.1 upgrade path, relocation with spaces and Unicode, Sharp compression, Capturer, packaged ConPTY, plugin lifecycle over a trusted endpoint and credential migration under 45.7.0. Every result was measured on the current administrator account, which is not standard-user or UAC evidence.

The security inventory was refreshed against the frozen graph and now carries advisory IDs, shipped-versus-build-only reachability and fix availability in `docs/release/security-review.md`. `dompurify` 3.2.7 on the shipped chat sanitisation path is the one row that is both shipped and attacker-influenced; it, the `zod` MCP row, the `tar` build chain and the unfixed `ip`/`private-ip` pair remain unaccepted. Totals remain 85 rows — 70 PASS, 4 NOT RUN, 10 BLOCKED, 1 ACCEPTED (unsigned), 0 FAIL — because this pass adds candidate-scoped evidence rather than re-scoring historical rows. Verdict: **BLOCKED FOR PUBLIC RELEASE**.

### §0.27 Follow-up pass: practical checks closed, one dependency corrected

The portable data-root observation was re-tested rather than trusted. A copy in `D:\Mise\temp\b23 reloc ünï` resolved both Electron userData and the runtime root to `EnvHarbor-Community-Data` beside the executable, `%APPDATA%\EnvHarbor-Community` was not written during that run, and the env override was superseded by `PORTABLE_EXECUTABLE_DIR` exactly as `src/shared/community-data-path.ts` specifies. There is no defect and no code change: the earlier "ignores the override" wording was wrong. A conflicting canonical/legacy pair fails closed with an explicit error, which was reproduced.

The upgrade was executed with real installers: candidate-22 Setup 4.21.1 installed silently, a runtime root was populated, then Setup 4.21.2 installed over it (exit 0, `4.21.2.0`, 293 files). `dump.rdb`, `redis8.conf` and `user.json` were byte-identical before and after, both Redis runtimes were still present, and no FlyEnv roots appeared. Downgrade-then-upgrade is not proven, because the intermediate 4.21.1 launch that read 4.21.2-written state dropped sidebar module visibility. Credential migration stays blocked: `safeStorage` is used only for plugin install secrets and plugin installation needs a trusted HTTPS endpoint.

Shipped natives were exercised under Electron 45.7.0 from the packaged payload: sharp turned a 64×32 PNG into a 16×8 JPEG with the source buffer unchanged, and `node-pty` ran real `cmd.exe` with `PTY_OK` returned and exit code 7 propagated. GUI-only surfaces (Sharp compression page, Capturer, feedback export, plugin panel, terminal) were not reached and are recorded NOT RUN.

Security changed in one place only. The shipped asar carries dompurify 3.5.0 for the application's own sanitizer, and monaco 0.55.1's vendored copy is 3.2.7 inlined into the monaco renderer chunk — no monaco release reaches the 3.5.0 fix (0.58.0 pins 3.4.17), so that copy stays open upstream and no override was attempted. The MCP SDK's zod was moved from 4.4.3 to 4.6.7 by a scoped resolution inside the SDK's own declared range (`^3.25 || ^4.0`), clearing `GHSA-mrhx-c7xc-m3w5`; nine suites pass, `tsc --noEmit` holds at 54 diagnostics with none naming zod, and the change is commit `117958503` on `security/zod-4.6.7-4.21.2`. Residual and unfixed: `@ayonli/jsext`'s nested zod 3.25.76 with no runtime importer, `ip` 1.1.9 and `private-ip` 3.0.2 behind the opt-in FTP and DoH features. Build-only `tar` 7.5.24 remains in `app-builder-lib` and `node-gyp` while the root `tar` is 8.1.7; no runtime import exists.

The validated revision `9a833eea2` is unchanged and the remote still points at it. The dependency correction is a local follow-up branch and needs its own CI run and a fresh candidate before any packaging claim; the existing private candidate and its run apply only to the unmodified source.

### §0.28 Bounded release preparation: merge, evidence corrections, promotion tooling

The reviewed correction is integrated locally: merge commit `ce9520f35` on `integration/flyenv-v4.21.2`, a `--no-ff` merge of `117958503` (Zod) and `8066b6547` (documentation) over `14e169aa9`, with `9a833eea2` still an ancestor and the remote untouched at the validated SHA.

Security evidence was corrected rather than restated. `@ayonli/jsext` is shipped and referenced by 109 payload bundles, so the earlier "no runtime importer" wording is withdrawn; its Zod 3.25.76 has no fix in the 3.x line and stays open. The DNS module binds UDP and TCP port 53 on `0.0.0.0` by default and forwards unknown names to the DoH resolver, which makes `private-ip` reachable once that module is started; `ip` stays behind the FTP service module. The build-chain `tar` 7.5.24 has trusted, version-pinned inputs over HTTPS. No advisory was suppressed or accepted, and no dependency moved in this pass.

GUI surfaces for image compression, Capturer, feedback and the packaged terminal were not reachable in the installed 4.21.2 build after the rail was scrolled to its end, the menu opened and both floating controls exercised; those rows stay NOT RUN with that blocker, while the sharp and node-pty module checks remain PASS. Downgrade is recorded as NOT SUPPORTED.

A local digest-promotion verifier now exists (`scripts/release-candidate-promotion.mjs`, 21 passing tests) with the schema in `docs/release/candidate-promotion.md`. It refuses a candidate on wrong manifest digest, repository, run or attempt, source, version, platform, checkpoint, retention, unsafe or duplicate names, unapproved or held formats, missing or extra files, digest mismatch, uncleared rights, an incomplete security disposition, an unprotected environment or a missing owner authorization, and it performs no network access. The `publish` wiring was not applied in that pass; §0.29 records the later promote-mode wiring. Verdict remains BLOCKED.

## §0.29 Bounded pass: DNS loopback fix and promote-only publication (2026-12-11, local only)

HEAD before this pass was `859d2827e` over `ce9520f35`, `9a833eea2` an ancestor, repository id `1485756000`, remote `integration/flyenv-v4.21.2` still at `9a833eea2`; version 4.21.2, Electron 45.7.0 and the lockfile unchanged.

DNS: `src/fork/module/DNS/index.ts` no longer binds `0.0.0.0:53`. The listener logic moved to `src/fork/module/DNS/dns-server.ts` with `resolveDnsBind` (loopback by default, wildcard only with `allowLan: true`, a legacy wildcard configuration warns and falls back, an unparsable value fails closed), `createDnsHandler` (A/AAAA only, bounded forward timeout, non-loopback clients refused unless LAN mode is on) and `startDnsServers` (UDP and TCP per address, `::1` skipped only when IPv6 is unavailable, any other bind failure closes what started and rejects). Committed as `07e935f96`.

Promotion: `community-release.yml` gained a `promote` mode (`4fbdb3fa7`). `guard` validates the four candidate inputs and refuses them outside promote; `approval` now gates publish and promote; `build` is excluded from promote; `promote-verify` (read-only) resolves one run by ID and attempt through the API, refuses the wrong repository, workflow, attempt, commit, a fork or pull-request run, an expired, missing, ambiguous or empty artifact and a malformed digest, downloads only `envharbor-windows-unsigned`, and runs the existing verifier against `docs/release/qualification/candidates/run-<id>.json`; `promote-publish` (the only promote writer) rechecks every byte, the environment protection and the remote tag, refuses an existing release and publishes only `installer`, `source-archive` and `evidence` assets. The extractable ZIP and the held Portable EXE stay out.

Verification, all exit 0 unless stated: `test:dns-network` 15/15; `test:release-candidate-metadata` 12/12; `test:community-promotion-workflow` 12/12; `test:community-workflows` 34/34; `test:release-candidate-promotion` 21/21; `test:release-safety` 12/12; `test:community-release-artifacts` 25/25; `test:repo-layout` 11/11; `test:upstream-sync` 17/17; `actionlint` 1.7.7 clean; `git diff --check` clean; `tsc --noEmit` 54 diagnostics, the unchanged baseline. No GitHub workflow ran, so live promotion behaviour is NOT RUN; the `release` environment, rights clearance and every other gate remain open and the verdict stays BLOCKED.
