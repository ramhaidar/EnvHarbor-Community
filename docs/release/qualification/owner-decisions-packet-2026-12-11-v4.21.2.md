# Owner decisions — upstream FlyEnv v4.21.2 integration (2026-12-11)

Local only. Nothing was pushed, tagged, dispatched, built, uploaded or published. The
work is six commits on `integration/flyenv-v4.21.2` in the linked worktree
`D:\GitHub\EnvHarbor-v4.21.2-int`, based on `master` `7836e0bfcbf2f08e2682ce6a626142b801d4edf9`.

## 1. What state the fork is in now

| Fact | Value |
| --- | --- |
| Upstream before | `133368e290f945c35d6464f17880f66890f91920` (fork's last integrated FlyEnv commit, 43 commits past the `v4.21.1` tag) |
| Upstream now | `be374583a64117bd349038aa2613ef19384aa91f` = official tag `v4.21.2`; `git merge-base --is-ancestor` confirms it is an ancestor of `HEAD` |
| How | real merge `c5b78802ad5255b98702606019f28565340a5ae5`, ancestry preserved, not a squash |
| Delta | 22 upstream commits, 121 files; branch total vs `master`: 135 files, +2491/−382 |
| Version | `package.json` and the three builder `buildVersion` entries read `4.21.2` |
| Frozen | `yarn.lock` byte-identical to `master`, Electron `^39.8.10`, dependency ranges and `engines` unchanged, Redis native path untouched, fork identity intact |
| Commits | `c5b78802a` merge · `0e1f10c58` skills → `.codex/skills` · `a43b35ea4` layout checker accepts a linked worktree · `4c967d9b1` Homebrew cleanup + boundary tests · `f68348a2d` provenance record, validator, workflow guards, docs · `b9b76e443` record lists the reviewed commits |

Accepted from upstream: Homebrew keep-or-clean old versions with Cellar-scoped cleanup,
MySQL/MariaDB backup hardening that keeps the password out of argv, PostgreSQL startup
diagnosis from `pg.log`, frpc host-config editor with plugin 0.4.9, locale keys.

Not taken, on purpose: the upstream dependency and `engines` bumps, upstream release
automation (`.github/workflows/release.yml`, `.github/scripts/prepare-release.rb`), the
version-build workflows, and upstream `README.md` / `AGENTS.md` / `RELEASE_NOTES.md`.

## 2. Evidence

All measured on this tree, all exit 0 unless stated.

| Check | Result |
| --- | --- |
| `test:community` | 430/430 |
| `test:plugin-policy` | 71/71 |
| `test:native-compliance` | 68/68 |
| `test:community-zip` | 46/46 |
| `test:community-workflows` | 34/34 (new guard: every workflow `yarn` script exists in `package.json`) |
| `test:community-release-artifacts` | 25/25 |
| `test:repo-layout` | 11/11 |
| `test:upstream-sync` | 15/15 |
| `test:archive-tool` | 9/9 |
| `test:service-start-diagnostics` | 12 passed, 0 failed |
| `test:postgresql-startup-diagnosis` | 12 passed, 0 failed |
| `test:homebrew-keep-old-versions` (new) | pass |
| `test:helper` (contract + Go test + vet) | exit 0 (`helper-go/module` ok, `utils` ok; main package skipped, non-admin run) |
| actionlint 1.7.7 via `go run` | no findings |
| `yarn deps:install` | exit 0 in 75 s, frozen lockfile, `@electron/rebuild` at 39.8.10 |
| `tsc --noEmit` | 53 errors, exactly the same-toolchain `master` baseline of 53 |
| `git diff --check` | clean |
| `check:upstream-sync --verify-git --require-tag v4.21.2` | clean |
| `check:repo-layout` | ok, 1 warning (`node_modules` residue, git-ignored) |
| `test:homebrew-upgrade` | admission script passes; 4 later scripts in the chain fail identically on `master` (transport needs the app process) |
| `corepack yarn audit` | 386 advisories in the dev tree; applicable build-tooling rows are in section 2a |
| `test:redis-port-collision` | 9/9 after the missing alias was added; the step previously failed with `Command not found` |

`test:homebrew-upgrade` is not named by `community-release.yml`, and it is still not fully green:
the admission script now passes after its fixture was made platform-native, but four later
scripts in that chain fail for reasons this integration did not create. `homebrew-package-runner-test.ts`
cannot run under plain `tsx` (`Terminal process is unavailable`: the transport needs the app
process), and `homebrew-upgrade-lifecycle-test.ts`, `homebrew-upgrade-php-stop-test.ts` and
`homebrew-extension-package-test.ts` fail identically on `master` in `D:\GitHub\FlyEnv`. Nothing
in the release gate depends on them; the coordinator behaviour they cover is exercised by
`test:homebrew-keep-old-versions` and the admission script, both passing.

## 2a. Security finding from the deferred dependency work

`corepack yarn audit --json` against this tree reports advisories that affect the versions
actually resolved here, not hypothetical ones:

| Package | Resolved | Advisories | Patched in | Upstream asks for |
| --- | --- | --- | --- | --- |
| `tar` | 7.5.22 | 23 (22 high, 1 moderate) | 8.0.0, two only in 8.0.2 | ^8.0.2 |
| `vite` | 6.4.3 | 5 (1 high, 3 moderate, 1 low) | 6.4.4 | ^6.4.5 |
| `electron` | 39.8.10 | 12 (5 high, 4 moderate, 3 low) | 41.10.4 / 42.11.x, no 39.x fix | none in this release |
| `js-yaml` | 3.15.1, 4.3.1 | 1 high | 3.15.2 | not in this delta |
| `brace-expansion` | 1.1.18, 2.1.4, 5.0.9 | 3 (2 high, 1 moderate) | 2.1.5 / 2.1.6 / 2.1.7 | not in this delta |
| `ip-address` | 10.7.2 | 1 moderate | 10.7.4 | not in this delta |

`tar` and `vite` are build and packaging tooling, so they are not inside the shipped binary;
they are inside the pipeline that produces it. That makes this a **blocker for `mode=publish`**,
not a blocker for integrating the source. Two consequences are recorded rather than assumed:
the `dependency-bumps-deferred` exception in `docs/development/upstream-sync.json` now carries a
per-package inventory (resolved version, requested version, advisories, compatibility, required
future action) so no later sync can read the checkpoint as a clean security state, and the
`electron` row is why `ELECTRON_UPGRADE=NO` must be revisited before a public release rather
than treated as a settled pin.

### 2a.1 Remediated on 2026-12-11 (`security/dependency-remediation-4.21.2`)

The deferral is closed for the range and lockfile part. `tar` ^8.0.2 resolves 8.1.7 (0
advisories), `vite` ^6.4.5 resolves 6.4.6 (0), `js-yaml` 3.15.3/4.3.3 (0) and `ip-address`
10.7.7 (0) were re-resolved from ranges that already allowed the patch, and `engines.node` is
now `^22.17.0 || >=24.2.0`. One deliberate `yarn.lock` regeneration (+28/-23 lines) and a clean
frozen-lockfile `yarn deps:install` back it. The exception is `disposition: "resolved"` with a
`resolution` block; the checkpoint is unchanged.

Still open, and still blocking `mode=publish`:

| Item | Resolved | Advisories | Why it is not closed in this pass |
| --- | --- | --- | --- |
| `tar` build chain | 7.5.24 | 22 | `app-builder-lib` 26.16.1 requires ^7.5.7 and no release in that line takes tar 8; this toolchain's Yarn Classic ignores `resolutions` (probed), and forcing the major would reach the packaging path with no packaging run to verify it |
| `brace-expansion` | 1.1.22, 2.1.8, 5.0.9 | 3 | fixed only from 5.0.10, which needs `minimatch` 11 and `glob` 14 - a major upgrade of runtime consumers |
| `electron` | 39.8.10 | 12 | `ELECTRON_UPGRADE=NO`; no 39.x fix exists, see the recommendation below |
| inherited advisories | see record | 314 records / 17 modules | `shell-quote` 1.9.0 is critical but dev-only via `concurrently` and exact-pinned by it; `@xmldom/xmldom`, `dompurify`, `zod`, `minimatch`, `glob`, `css-what`, `uuid`, `compression`, `@vue/server-renderer`, `extract-zip`, `ip`, `private-ip`, `postcss-selector-parser` each need a consumer upgrade or a decision, and none is in the upstream delta |

## 2b. First clean-runner validation (2026-12-11)

Pushed one ref, `integration/flyenv-v4.21.2` at `ca7544375e4e5f60af0302770e795f1891257529`, with an explicit refspec and no follow-tags; `git ls-remote` confirmed the remote SHA. Dispatched exactly one `workflow_dispatch` run: `community-release.yml`, `version=4.21.2`, `mode=validate`, `legal_clearance=false`, run [48744021487](https://github.com/ramhaidar/EnvHarbor-Community/actions/runs/48744021487), attempt 1. Event, workflow path, head branch and head SHA match the reviewed revision; the publish-only approval and publish jobs were skipped, so nothing was uploaded.

| Runner step | Result |
| --- | --- |
| Input and approval gate | PASS |
| Checkout, source commit and tag resolution | PASS |
| Version matches `package.json` (4.21.2) | PASS |
| Upstream provenance and repository layout | PASS |
| Toolchain (node 24, go 1.27.4, yarn 1.22.22) | PASS |
| Frozen install from the locked tree | PASS |
| `yarn electron:install` on a clean runner | PASS |
| Lockfile and Electron unchanged after install | PASS |
| Required tests: layout/provenance, community, plugin policy, host store, helper contract, branding, release artifact validator | PASS |
| Required test - Windows regressions | **FAIL** |
| Plugin lifecycle harness, SBOM, packaging, evidence, checksums, admission, upload | not run (job stopped) |

First failure, from `scripts/windows-git-bash-test.ts` in `yarn test:windows-git-bash`: `FAIL: reversed PATH priority` (assertion at line 146), exit 1. The failing step's log is retained with the run. The fixture is unchanged in the outbound range (`git log origin/master..HEAD -- scripts/windows-git-bash-test.ts` is empty), so this is not Electron- or dependency-induced; every other Windows regression in the same step ran after it and never started.

The fixture root is the hosted runner temp directory, which here is the 8.3 alias `C:\Users\RUNNER~1\AppData\Local\Temp` with a hostile character set in the fixture name (`[路径] ' $`). Two mechanisms remain candidates and are not separated by the evidence captured: the alias form compared against a canonical path, or the PowerShell-syntax `.flyenv` quoting of `'`/`$` surviving the bash autoload parse. Locally the same fixture passes, so the difference is environmental.

Minimal correction proposal (not applied, requires a new push and a second dispatch): make the fixture deterministic by creating it under `mkdtemp` in a real (non-8.3) temp root, keeping the hostile characters in a subdirectory, and comparing `command -v` output against `realpath` of both sides instead of the literal unix form. That preserves every existing assertion; it must be followed by one local `yarn test:windows-git-bash` run and the workflow tests before any further dispatch.

### 2b.1 Second run — canonical resolution fix (2026-12-11)

The correction was smaller than the proposal above and stayed in the fixture. `static/sh/Windows/fly-env.sh` canonicalises every entry with `cygpath -aml` before `cygpath -u` and compares `cygpath -aml` of `PWD` against the allowlist, so injected entries always carry the long, correctly cased spelling. The fixture compared `command -v` output against the raw spelling of the path it had written. On the runner the temp parent is the 8.3 alias `C:\Users\RUNNER~1\AppData\Local\Temp`, whose long form is different, so the comparison failed although the runtime resolved and executed correctly; the runner log shows no `Skipping unavailable PATH entry` line, which confirms parsing had succeeded.

Evidence that this is a test-expectation defect, not a product defect, measured locally with the same Git Bash and the real `fly-env.sh`: on both a hostile-character root and a plain root, the raw comparison matched for the as-written spelling and failed for a case-variant spelling, while filesystem identity matched in all four cases. 8.3 aliases are disabled on the developer host (`C:\PROGRA~1` does not resolve), so the alias trigger itself cannot be reproduced locally; the case-variant spelling exercises the same canonicalisation difference.

Commit `9a833eea2d1cb894c914e094402866fcaef697eb` (`test(windows): compare Git Bash PATH resolution by canonical identity`): `unixPath` canonicalises, assertions resolve both sides with `pwd -P` and execute the resolved binary, and new cases cover a case-variant `.flyenv` spelling (`ProjectVariant`), a precedence override through a fourth runtime (`RuntimeC`), and an alias root (`ProjectShort`) whenever `cygpath -w -s` exposes one, with an explicit diagnostic line when the host exposes none. Negative controls: making `fly-env.sh` append injected entries instead of prepending fails with `resolved .../RuntimeA/sbin`, and making it inject `entry/bin` fails with `resolved .../RuntimeA/bin`. No assertion was weakened or skipped.

Local verification on the corrected revision, all exit 0: the seven-suite Windows regression group; `test:community` 431/431; `test:community-workflows` 34/34; `check:repo-layout` ok with one warning; `check:upstream-sync --verify-git --require-tag v4.21.2` clean; actionlint 1.7.7 on both workflows; `git diff --check`. Diagnostics are unchanged from the previous revision (tsc 54, vue-tsc 81) with no hit in the changed file.

Run [48747530979](https://github.com/ramhaidar/EnvHarbor-Community/actions/runs/48747530979), attempt 1, head `9a833eea2d1cb894c914e094402866fcaef697eb`, 08:44:17Z to 09:00:26Z: **success**. The build job ran 15m58s and every step passed, including the Windows regressions and the plugin lifecycle harness, the SBOM, the release candidate build, release evidence, release-directory assembly, checksums and the admission decision. Packaging produced `EnvHarbor-Community-Setup-4.21.2.exe` and `EnvHarbor-Community-Portable-4.21.2.exe` with `electron=45.7.0`, unsigned with `signExecutable` skipped, generated update descriptors removed and artifact metadata verified. Admission reported `repository visibility: public` and `allow_binaries=false`, so `actions/upload-artifact` was skipped; the human approval and publish jobs were skipped, and the run left 0 artifacts, 0 releases and no `v4.21.2` tag.

## 3. What is still not proven

- **Runner execution**: `community-release.yml` now runs to success on GitHub Actions for 4.21.2
  in validate mode (run 48747530979), including clean-runner packaging, SBOM, checksums and
  admission. It produced no artifact by design. A passing validation is an engineering
  milestone, not a release candidate: nothing was signed, uploaded, installed or exercised
  on a standard-user machine.
- **No retained 4.21.2 artifact**: `LOCAL_PACKAGING_BUILD=NO` was honoured, so nothing was packaged
  locally, and the runner's unsigned payloads were not uploaded, so no 4.21.2 file exists
  anywhere. The 22nd candidate in `E:\EnvHarbor-builds\candidate-22` is 4.21.1 source and
  remains the newest packaged binary.
- **Rights**: preparing a release is not redistribution rights. `LEGAL_CLEARANCE` and
  `PUBLICATION_AUTHORIZED` remain false, as do `TAG` and `PR_CREATE`; the source-only
  branch push and one validate dispatch were granted by the 2026-12-11 prompt. The verdict
  stays **BLOCKED FOR PUBLIC RELEASE** and the acceptance matrix does not move
  (85 rows — 70 PASS, 4 NOT RUN, 10 BLOCKED, 1 ACCEPTED unsigned, 0 FAIL).

## 4. Decisions needed

1. ~~**Dependency remediation (now a security gate).**~~ Closed on 2026-12-11 for the range and
   lockfile part; see 2a.1 for what landed and what remains. The `tar` 7.x build chain,
   `brace-expansion` and the inherited advisories are still open and still block `mode=publish`.
   The next dependency decision is whether to authorize a consumer-major pass (`electron-builder`
   or `@electron/rebuild` to a tar-8 line, `minimatch` 11, `glob` 14) or to accept them with a
   written rationale for the build pipeline only.
2. **Push the branch.** `integration/flyenv-v4.21.2` exists only in this worktree. A push is
   what makes the work reviewable and lets `community-release.yml` run in `validate` mode on
   the fork. Recommend authorizing a branch push only, with no tag, no dispatch and no
   release.
3. **Runner evidence.** If the branch is pushed, a `mode=validate` run on the fork is the
   cheapest next fact: it exercises the frozen install, the native toolchain, the provenance
   gate and the full release command without uploading or publishing. `mode=dry-run` uploads
   unsigned artifacts to the workflow, which is a distribution act; it needs an explicit
   decision separately.
4. **Dependency debt inventory.** Updated 2026-12-11: the upstream bumps (`tar` ^8.0.2, `vite`
   ^6.4.5, the `engines` policy range) are applied and the resolved versions are in the lockfile;
   the per-package inventory and the remaining exposure live in `dependency-bumps-deferred`
   (`resolution.after`, `resolution.residual`, `observations`). Decision 1 above is the
   actionable half of this item.
5. **Packaging authorization**, if a 4.21.2 binary is wanted before a runner run: that is a
   local build, which the brief withheld. Say so explicitly and it becomes possible.

## 7. Private qualification candidate (2026-12-11)

Built under `PRIVATE_QUALIFICATION_BUILD=YES` from the CI-validated commit, owner-only, not uploaded and not distributed. Full provenance, tool versions, exit codes and hashes: `E:/EnvHarbor-builds/qualification-4.21.2-9a833eea2/MANIFEST.md`; artifacts in the sibling `artifacts/` directory.

- source `9a833eea2d1cb894c914e094402866fcaef697eb` (detached worktree, clean), version 4.21.2, Electron exact 45.7.0, lockfile unchanged, `integratedThrough` unchanged.
- `EnvHarbor-Community-Setup-4.21.2.exe` 175,866,943 B `65113544af7c5769b4513bb500920891ec13b67fa15ffedd08c4175c2436177c`; `EnvHarbor-Community-Portable-4.21.2.exe` 175,611,342 B `63908bd2df45b408b3ff2b14ea28014ce313f71d408db4226ebc20e95f8ee266`; native-source 142,150,376 B `9bc74c118f5ca8c021eb56e53988c8459d7cb24c597c88ba20eee6327e30f388`; libvips-source 28,065,480 B `d90f9aca21930320f0722aa995fcdff012331ccd0ca0c9671e0c0ee3a53c8a41`. All unsigned; no `app-update.yml`, `latest*.yml` or blockmap in the payload.
- this is a separate build of the same revision. The CI run retained no artifact, so byte identity with it is neither claimed nor claimable.

Packaged evidence measured on this candidate, current Windows account, disposable data roots:

| requirement | result | evidence |
| --- | --- | --- |
| Branding and version | PASS | window title `EnvHarbor Community`; About reads `EnvHarbor Community Version 4.21.2` with `based on FlyEnv; not endorsed by upstream`; metadata ProductName/ProductVersion 4.21.2 on both installers |
| Installer install and uninstall | PASS | silent `/S` install exit 0 into `%LOCALAPPDATA%\Programs\EnvHarbor` (293 files, 651 MB), window opened, uninstall `/S` exit 0 removed the directory and left both data roots intact |
| Portable launch, spaces and Unicode | PASS | copied to `D:\Mise\temp\b23 reloc ünï`, launched from there: userData and runtime root both resolved to `EnvHarbor-Community-Data` beside the executable; the env override is superseded by `PORTABLE_EXECUTABLE_DIR` by contract, so the earlier "ignores the override" reading was wrong; `%APPDATA%\EnvHarbor-Community` was not written during that run and no official root appeared |
| Upgrade 4.21.1 → 4.21.2 | PARTIAL | candidate-22 Setup 4.21.1 silent install exit 0 (`4.21.1.0`), runtime root populated; Setup 4.21.2 installed over it exit 0 (`4.21.2.0`, 293 files); `dump.rdb`, `redis8.conf`, `user.json` byte-identical before/after, both Redis runtimes still present, no FlyEnv roots; the intermediate 4.21.1 launch reading 4.21.2-written state dropped sidebar module visibility, so downgrade-then-upgrade compatibility is not proven |
| Redis 8.12.2 and 7.4.11 | PASS | both installed from the Service tab; GUI start, `PING`/`SET`/`GET`/`SAVE`, GUI stop, GUI restart reloaded the stored key; starting the second version replaced the first through the single-instance safeguard |
| Occupied-port modal | PASS | unrelated listener on 6379 produced `Redis Port 6379 In Use`, naming the port and quoting `bind: Address already in use`; `Open Redis Configuration` opened the real `redis-8.conf`, a save to `port 6380` recovered the start on 6380 while the unrelated listener kept 6379 |
| Sharp and packaged ConPTY | PASS (module) | shipped `app.asar.unpacked` sharp under Electron 45.7.0: 64×32 PNG → 16×8 JPEG, metadata decoded, source buffer unchanged; shipped `node-pty` spawned real `cmd.exe`, `PTY_OK` returned with exit code 7 propagated, `ver` returned 10.0.26100.1742 exit 0 |
| Sharp GUI workflow, Capturer, About GitHub Issues link (feedback form removed 2026-12-14), plugin panel, GUI terminal | NOT RUN | no surface reached in bounded navigation; the floating control opens the AI assistant |
| Credential migration under 45.7.0 | BLOCKED | `safeStorage` is used only for plugin install secrets and plugin installation needs a trusted HTTPS endpoint; a direct round trip would not be application-path evidence |
| Standard-user / UAC | NOT RUN | every result above is on the current administrator account; no disposable standard-user VM exists |

## 8. Owner decision table

One row per condition that still blocks publication. No row is satisfied by the owner's in-principle approval alone where a third party's rights or a technical fact are involved.

| unresolved condition | evidence | proposed action | approval needed | affects |
| --- | --- | --- | --- | --- |
| Shipped `dompurify` 3.2.7 sanitises model output (23 advisories) | `docs/release/security-review.md` decision table | bump `monaco-editor` to admit dompurify ≥3.5.0, or vendor a sanitiser; re-run renderer and packaged chat smoke | engineering, then owner acceptance | binary publication |
| `zod` 3.25.76 on the MCP path (GHSA-mrhx-c7xc-m3w5) | same table | measure whether a packaged session starts the MCP server; if reachable, upgrade with consumer support | engineering | binary publication |
| `tar` 7.5.24 build chain (22 IDs), `ip`/`private-ip` (no fix) | same table | narrow written risk acceptance for build-only `tar`; prove the FTP/DoH services are off by default for `ip`/`private-ip` | owner, plus legal for the acceptance wording | binary publication |
| Name and artwork clearance for `EnvHarbor` | `redistribution-report.md`, K1/K2 | obtain clearance or rename before any binary leaves the owner's machines | legal | any distribution |
| LGPL obligations for the bundled libvips payload per format | `libvips-compliance.md`, K5/K6 | demonstrate a real independently built compatible DLL replacement for the chosen format, or keep the gate open; recommend a format whose obligations can be met, not one that merely looks extractable | legal and engineering | distribution format |
| Format choice: NSIS (embedded payload, no user-replaceable DLL), extractable ZIP, self-extracting EXE | `redistribution-report.md` | choose the format after the replacement test; a ZIP is not automatic compliance | owner and legal | release assets |
| Disposable standard-user VM | no VM, no ISO, no Hyper-V (measured in S27/S28) | provision a non-admin Windows VM without changing this host's settings | infrastructure | GUI qualification rows |
| Trusted HTTPS plugin fixture | `plugin-qualification.md` | authorise one trusted endpoint for the benign two-version fixture | owner | plugin lifecycle rows |
| Protected `release` environment and asset inventory | read-only API `GET /environments` returned 404 from here, so existence is unverified; the workflow re-checks protection before publishing | create or verify the environment with required reviewers; confirm the asset list includes every format that will be published | owner settings | publication |
| Exact tested-binary identity at publish time | publish job rebuilds (or re-uses) artifacts after approval | adopt a digest recorded on the candidate and a promotion step that verifies it before attaching | engineering and owner | publication integrity |
| Credential migration qualification under 45.7.0 | this packet §7 | build the synthetic 4.21.1 credential fixture, preserve `Local State`, upgrade, read back | engineering | credential row |

Verdict unchanged: **BLOCKED FOR PUBLIC RELEASE**. The candidate is usable for owner-side testing only. No push, dispatch, tag, upload, release or settings change was made in this pass.

## 9. Format obligations and recommendation

The candidate bundles the libvips payload (`libvips/build-win64-mxe` 8.18.7) as DLLs under the sharp resource directory, so the LGPL replacement mechanism is decided by the format, not by the licence text.

| format | actual mechanism | obligation status |
| --- | --- | --- |
| NSIS Setup `EnvHarbor-Community-Setup-4.21.2.exe` | the `app.asar` and the `app.asar.unpacked` DLL set live inside the installer's compressed payload; a user cannot replace a DLL without rebuilding the archive | replacement is not demonstrable by a user; obligations would have to be met by the accompanying source bundle plus notices and, if the licence requires it, a written offer |
| Extractable ZIP | the same file tree as `win-unpacked`, so a user can overwrite `libvips-*.dll` in place; this is the only format where a replacement test is meaningful | still unresolved: no independently built compatible replacement has been produced or run in this repository, and an identical copy is not proof |
| Self-extracting EXE | identical to the Setup mechanism once extracted, with the same limitation | same as NSIS |

Recommendation: do not choose a format yet. If a binary must be published before a compatible replacement is demonstrated, the ZIP is the only format where the obligation can be discharged at all, and even then only after a real replacement test with an independently built libvips of the same soname. NSIS and the self-extracting EXE cannot satisfy a replacement-based reading and should not be offered as compliance arguments.

## 10. What this pass did not do

No push, dispatch, tag, upload, release, settings change or visibility change. No dependency change, no lockfile change, no Electron change. `integratedThrough` was not advanced. The remote still points at `9a833eea2`, and the local documentation commit stays local.

## 11. Security dispositions after the targeted pass

Four dispositions, each with the evidence behind it. Nothing is accepted on the owner's behalf; a row marked *open* still needs a decision.

| item | state | evidence | what remains |
| --- | --- | --- | --- |
| App-level sanitizer (`src/render/util/NodeFn.ts` → `DOMPurify.sanitize`) | **fixed** | the shipped asar carries `node_modules/dompurify` 3.5.0 and the payload's only `DOMPurify.version` assignments are 3.5.0 | nothing |
| monaco's vendored sanitizer (3.2.7, inlined into the monaco renderer chunk) | **open, blocked upstream** | banner `DOMPurify 3.2.7` in `dist/render/static/js/monaco-editor.*.js`; monaco 0.57.0 pins 3.4.15, 0.58.0 pins 3.4.17, neither reaches the 3.5.0 fix for `GHSA-hrxw-jjj6-2g2j`; a lockfile override cannot reach vendored code | wait for a monaco release whose vendored copy is ≥3.5.0, then re-run the editor checks; otherwise a written acceptance for shipping it |
| MCP SDK zod | **fixed** | `resolutions["@modelcontextprotocol/sdk/zod"] = "^4.6.7"` inside the SDK's own `^3.25 || ^4.0` range; resolved copy 4.6.7; 9 suites and `tsc` unchanged; commit `117958503` | the follow-up revision needs its own CI run and a new candidate before any packaging claim |
| `@ayonli/jsext`'s nested zod 3.25.76, `ip` 1.1.9, `private-ip` 3.0.2 | **open** | zod 3.x has no fix for `GHSA-mrhx-c7xc-m3w5` and nothing imports `@ayonli/jsext`; `ip`/`private-ip` have no fixed release and serve the opt-in FTP and DoH features | remove the unused dependency, or an upstream backport; and either prove both services are disabled by default or accept the residual in writing |

## 12. Artifact promotion path (proposal only)

No pipeline was implemented. The shape a future authorized change would take:

1. take the reviewed revision that clears the gates above, run the community release workflow once with `mode=validate`, and record the run id and the built digests;
2. keep that candidate plus a manifest of full hashes and provenance, exactly as this pass did for `E:/EnvHarbor-builds/qualification-4.21.2-9a833eea2`;
3. qualify those bytes (the packaged rows in this packet), not a rebuild;
4. at approval time, promote the same digests into the release assets and verify them before attaching, instead of rebuilding inside the publish job.

Today the workflow rebuilds in the publish job, so step 4 is the one piece that needs a separately authorized workflow edit. It is described here only. No upload, tag or publication happened, and none is implied.

## 13. Release prerequisite closure (2026-12-11, second pass)

### Third pass (2026-12-11, local only)

- DNS binding is fixed in `07e935f96` and tested by `test:dns-network` (15 cases on disposable nonprivileged listeners). `private-ip` and `ip` remain unpatched advisories with local-only reachability recorded, not a clearance.
- Promotion is wired in `4fbdb3fa7` as a `promote` mode: read-only metadata and manifest verification, then a separate write-scoped job that never builds. Live execution is NOT RUN, so nothing about the environment protection or the cross-run download is proven.
- Still required from the owner, unchanged in nature: protected `release` environment with reviewers, rights clearance and approved distribution formats (the extractable ZIP is proposed, the Portable EXE stays held), an independent libvips DLL replacement test, a standard-user UAC Windows run, a trusted HTTPS fixture for the plugin and credential migration, and one final candidate built from the reviewed source and qualified by exact digest.

### Source of truth

- Repository identity `ramhaidar/EnvHarbor-Community`, GitHub repository id `1485756000`.
- Chain verified before integration: `9a833eea2` (validated, CI run `48747530979`) -> `1e02a885e` -> `14e169aa9` -> `117958503` (zod) -> `8066b6547` (documentation).
- Integrated with a non-destructive `--no-ff` merge into `integration/flyenv-v4.21.2`: merge commit `ce9520f35`, both commits reachable, no rebase, reset, force or untracked addition. The remote branch is still `9a833eea2`; nothing was pushed.
- Version 4.21.2, Electron 45.7.0, upstream checkpoint `be374583a64117bd349038aa2613ef19384aa91f`. Candidate 22 and the private 4.21.2 candidate were re-hashed, not regenerated.

### Practical checks

Shipped native modules under the packaged Electron 45.7.0 runtime: sharp (64x32 PNG to 16x8 JPEG, source unchanged) and node-pty (real `cmd.exe`, `PTY_OK`, exit 7 propagated, `ver` 10.0.26100.1742). Both are module-level PASS and were not repeated.

GUI surfaces could not be reached in the installed 4.21.2 build. The rail lists service modules and AI CLIs only; scrolling it to the end, opening the menu, and clicking both floating controls (one opens the AI assistant) produced no entry for the image-compression page (`src/render/components/Tools/ImageCompress`), the Capturer (a lazily loaded optional runtime in `src/main/core/lazy/OptionalRuntimes.ts`) or the Feedback dialog (`src/render/components/Feedback`). Those three rows stay NOT RUN with that exact blocker, and no feature was added to reach them. The plugin panel stays BLOCKED on the trusted endpoint.

Upgrade evidence stays PARTIAL with the measured byte-identical files; downgrade is recorded as NOT SUPPORTED because 4.21.1 reading 4.21.2-written state dropped module visibility. The portable precedence is settled by the documented contract and was not re-tested. Credential migration stays BLOCKED: an isolated `safeStorage` round trip would not prove the application's install-secret path.

### Security inventory, evidence corrected

- Application sanitizer versus Monaco: the shipped asar carries dompurify 3.5.0 for `src/render/util/NodeFn.ts`; Monaco 0.55.1 vendors 3.2.7 inside its own ESM and that copy is inlined into the Monaco renderer chunk. A lockfile override cannot reach it and none was attempted. No Monaco release reaches 3.5.0 (0.57.0 pins 3.4.15, 0.58.0 pins 3.4.17).
- `@ayonli/jsext` is not dead weight: the payload has 825 jsext entries and 109 bundles reference it, and its Zod resolves to the root 3.25.76 with no fix in the 3.x line. `require('zod')` sites are confined to jsext and the MCP SDK distribution, so no application bundle imports Zod directly.
- `private-ip` is reachable once the DNS module is started: `Manager.start` binds UDP and TCP port 53 on `bind` defaulting to `0.0.0.0` and forwards unknown names to `tangerine`, so the host becomes an open resolver feeding attacker-chosen names to the resolver. `ip` is reached through the FTP service module, which is not started at launch.
- `tar` 7.5.24 remains only in `app-builder-lib` and `node-gyp`; the extracted inputs are the version-pinned Electron distribution and Node headers over HTTPS, so the input is trusted and version-pinned while the residual depends on mirror integrity.

No dependency was upgraded, no lockfile changed in this pass, and no advisory was suppressed or accepted.

### Promotion mechanism

`scripts/release-candidate-promotion.mjs` plus `scripts/release-candidate-promotion-test.ts` (21 passing local tests) verify a candidate manifest bound to repository, run and attempt, source commit, version, platform, upstream checkpoint, per-file size and SHA-256, an explicit distribution-format allowlist, rights, security disposition, protected `release` environment and owner authorization, and refuse on any mismatch, extra or missing file, unsafe name, duplicate, expired candidate or held format. The verifier performs no network access and uploads nothing. `docs/release/candidate-promotion.md` records the schema and the one planned workflow wiring, which was deliberately not applied because it could not be validated without running the workflow.

### The decisions the owner still has to make

| decision | why it blocks publication | exact action or authorization needed | another build required |
| --- | --- | --- | --- |
| Monaco's vendored dompurify 3.2.7 | shipped bytes, reachable through Monaco markdown/hover rendering; no Monaco release reaches the 3.5.0 fix | wait for a Monaco release whose vendored copy is 3.5.0 or later and re-run the editor checks, or record a written acceptance naming the mitigation | yes, once a fixed Monaco exists |
| `@ayonli/jsext` Zod 3.25.76 | shipped and referenced by 109 bundles; no fix in the 3.x line | upstream release on a patched Zod, or a written risk decision after enumerating the reachable decorator call sites | yes, if the dependency moves |
| `ip` and `private-ip` | no fixed release; DNS module binds `0.0.0.0:53` and forwards arbitrary names to the DoH resolver once started | authorize the minimal production change (bind loopback by default and restrict forwarding), or record a written risk decision | yes, if the code changes |
| build-chain `tar` 7.5.24 | build supply chain only, inputs version-pinned over HTTPS | include the consumer-major bump in a future authorized lockfile pass | yes, for that pass |
| licence scope, per-plugin rights, naming clearance | rights are not a technical fact this project can assert | legal review of the fork, the bundled plugin set and the `EnvHarbor` name/artwork; then a written clearance record | no, until formats change |
| distribution formats | the self-extracting portable cannot demonstrate a replacement mechanism | approve installer plus extractable ZIP for evaluation; keep the portable held | no |
| LGPL replacement test | obligations depend on the chosen format, not on the licence text | build an independently compiled compatible libvips DLL and swap it into the ZIP tree, then record the run | no app build; a libvips build is required |
| standard-user qualification | every result here is an administrator account | authorize one disposable standard-user UAC-enabled Windows VM with legitimate media and a separate account; an admin Sandbox does not qualify | no |
| trusted HTTPS plugin fixture | plugin install and credential migration both need it | authorize one hostname, its certificate trust and its scoped credentials | no |
| protected `release` environment | publication gate must be real | create or verify the environment with required reviewers; confirm the asset set | no |
| digest-promotion wiring | publication must attach the qualified bytes | authorize and validate the minimal `publish`-job change described in `candidate-promotion.md` | yes, one CI run to prove it |
| final candidate | none of the above is proven against the changed source | after the blockers and format decision settle, run one `validate`/`dry-run` build on the exact reviewed revision and qualify those bytes | yes, exactly one |
| credential migration | blocked on the trusted endpoint | run plugin install, secret write, restart and read-back in a disposable profile once the fixture exists | no |

Verdict unchanged: **BLOCKED FOR PUBLIC RELEASE**.
