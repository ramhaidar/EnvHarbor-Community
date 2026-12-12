# Community data migration (EnvForge → EnvHarbor)

The community edition stores its data in directories named after the product, so the EnvHarbor build starts from empty roots and does not read an EnvForge-era root automatically.

An installed Windows build has **two** roots, and a portable build has **one**:

| Build | Electron userData (settings, session, logs) | Runtime data root (`server/`, runtimes, plugin state) | Portable |
| --- | --- | --- | --- |
| EnvForge Community (builds 15–21) | `%APPDATA%\EnvForge-Community` | `EnvForge-Community-Data\` beside the install folder | both collapse into `EnvForge-Community-Data\` beside the exe |
| EnvHarbor Community (build 22+) | `%APPDATA%\EnvHarbor-Community` | `EnvHarbor-Community-Data\` beside the install folder | both collapse into `EnvHarbor-Community-Data\` beside the exe |

The installed runtime root is resolved from the executable path (`resolve(exe, '../..')`), so for a default per-user install of `…\AppData\Local\Programs\EnvHarbor\EnvHarbor.exe` it is `…\AppData\Local\Programs\EnvHarbor-Community-Data`. The portable root is `PORTABLE_EXECUTABLE_DIR\EnvHarbor-Community-Data` for the self-extracting portable executable, or the corresponding directory beside `EnvHarbor.exe` when the portable ZIP marker (`EnvHarbor-Community-Portable.json`) sits beside it, and in those modes Electron's userData and the runtime root are the same folder.

The tool copies **one directory per invocation**. A portable install is migrated by one run. An installed build normally needs two runs, one for the settings root and one for the runtime root, and each run is verified separately. Copying only one of them is a partial migration: the app starts, but either its settings or its services are missing.

Nothing migrates on its own. This page is the supported offline procedure: an opt-in copy, a verification checklist, and a one-step rollback. The copy is deliberately conservative — it never moves, never merges, and refuses anything that is not the exact documented case.

## Before you start

1. Close the EnvForge build **and** the EnvHarbor build, including the tray icon and any running services they started. A running process keeps writing to the old root. The tool does not lock files; it re-checks the source immediately before and during the copy, but it cannot stop a process that is still running.
2. Back up the old root by copying it somewhere else (`EnvForge-Community` → `EnvForge-Community.backup`). The migration tool never modifies the source, but a backup is still the first step.
3. Decide the destination. It must be a **new or empty** directory whose parent already exists, and it must be neither the source nor inside it. The tool refuses to merge into an existing populated root, because merging two settings trees silently produces a broken configuration.
4. If you set `ENVFORGE_COMMUNITY_DATA_ROOT` or `ENVHARBOR_COMMUNITY_DATA_ROOT`, remove the override or make sure it does not point at either directory involved in the copy: the tool refuses to read from or write into a configured root.
5. The source must contain no links. A symlink, a Windows junction, or any other reparse point inside the old root makes the tool refuse the whole migration instead of following it, because following it can read or copy data that is not part of this installation.

## Procedure

The tool is `scripts/community-data-migration.ts`. It is developer/repository tooling, not part of the application: the packaged app never calls it, and nothing runs it automatically.

Dry run first. It validates the case and prints what would be copied, writing nothing:

```bash
corepack yarn migrate:community-data --from "%APPDATA%\EnvForge-Community" --to "%APPDATA%\EnvHarbor-Community"
```

Then the runtime root of an installed build, with the real path of the install (the dry run prints the resolved destination so it can be checked before applying):

```bash
corepack yarn migrate:community-data --from "C:\Users\me\AppData\Local\Programs\EnvForge-Community-Data" --to "C:\Users\me\AppData\Local\Programs\EnvHarbor-Community-Data"
```

Portable install: one run, because both roots are the same folder.

```bash
corepack yarn migrate:community-data --from "D:\Portable\EnvForge\EnvForge-Community-Data" --to "D:\Portable\EnvHarbor\EnvHarbor-Community-Data"
```

If the dry run is accepted, run it again with `--apply` for each directory you need:

```bash
corepack yarn migrate:community-data --from "%APPDATA%\EnvForge-Community" --to "%APPDATA%\EnvHarbor-Community" --apply
```

What `--apply` does:

1. Re-validates everything the dry run validated, re-hashes the source, and refuses if any file was added, removed, or changed since the dry run.
2. Refuses a destination that is no longer empty, that became a link, or whose parent is not a real directory.
3. Copies every file into a staging directory beside the destination, created by this invocation, using exclusive creates so no existing file is ever overwritten. Only when the destination already existed and was empty is the copy made in place, still with exclusive creates.
4. Re-reads every copied file and compares its SHA-256 and size with the planned set, and refuses if the copied set contains anything that was not planned.
5. Writes `MIGRATION.json` into the copy: schema `envharbor-data-migration/v1`, source and target paths, timestamp, file count, total bytes, and a per-file hash list. Keep it; it is the record of what was copied.
6. Publishes the staging directory under the destination name with a single rename. If anything fails before that point, the staging copy is deleted and the destination stays absent.
7. Leaves the source exactly as it was.

If a source root already contains a `MIGRATION.json` from an earlier migration, it is copied as `MIGRATION.source.json` and recorded in the new manifest, so neither record is overwritten. A source that contains both names is refused.

A copy made in place into a pre-existing empty directory has no atomic publish step. If it fails part-way, the tool writes `MIGRATION.INCOMPLETE.json` into that directory, says so in the error, and never reports a migration; delete the directory and retry. Nothing outside the copy is deleted or rolled back, and a directory the tool did not create is never removed.

It does **not** rewrite absolute paths stored inside the copied settings. If your site roots, language-project paths, or downloaded runtimes pointed inside the old root, update them in the UI after the first start (see the caveat in [portable.md](portable.md)).

## Plugin state in the copy

Plugins are copied byte for byte, together with `plugins.json` and the `.plugin-install-secret` file at the root of the data root. The guide does not remove them, because the application re-checks them itself on every scan rather than trusting the copy:

- `assertScannedPluginAllowed` requires a local install record for the plugin and recomputes the install token from the secret, the plugin id, the version and the manifest bytes. A copied plugin whose manifest no longer matches is rejected with an install-record mismatch and does not load.
- Install records without a token are not invented: in community mode (no licence) they stay disabled with their files untouched, exactly as before the copy.
- When Electron's `safeStorage` is available, the secret is stored as DPAPI ciphertext bound to the Windows user account. The same user on the same machine can still decrypt it, so a migration copy keeps working; another Windows account or another machine cannot, and there the copied plugins stay disabled with their files intact rather than being admitted.

So a copy does not transplant approval; it reuses a record that this same user and machine already earned, and the admission checks run again against the new root. Plugin provenance and source classification are still decided at install time by the plugin policy.

## Verification checklist

Run the EnvHarbor build, then confirm:

- [ ] The window opens and the module list matches the old install; no first-run module picker appears.
- [ ] Settings you had changed are present (theme, ports, module visibility).
- [ ] Sites, hosts entries and language projects are listed and start; the diagnostics pane shows the config path under the **new** root.
- [ ] Services start on their configured ports. Redis regenerates its config for the new root on start.
- [ ] `MIGRATION.json` exists in each migrated root and its `files` count matches the destination file count.
- [ ] Logs from the old install are readable in the new `logs` directory.
- [ ] Installed plugins you relied on are still listed and enabled; any that are not are reported in the plugin diagnostics, not silently dropped.

Not carried over, by design:

- Windows trust-store certificates and hosts entries. Those are per-machine actions, not data-root files; re-add them explicitly if you need them.
- Anything that was outside the migrated root: external site directories, downloaded archives you moved elsewhere, the other installed root if you migrated only one of the two.
- Elevation or machine-wide state of any kind. Nothing here requires or performs an elevated step.

## Rollback

The destination is a copy, so rollback is deletion:

1. Close the EnvHarbor build.
2. Delete the destination directory created by the migration.
3. Start the EnvForge build again. Its root was never touched and still works.

If you already started EnvHarbor and it created files in the destination, deleting the destination discards only those new files; the old root remains the authoritative copy until you delete it yourself.

## Refused cases (fail closed)

The tool stops with a message instead of guessing when:

- `--from` is not named `EnvForge-Community` or `EnvForge-Community-Data`, so a `Documents` folder is never copied.
- `--from` does not contain at least one of `config`, `logs`, `server`, `plugins`, `env`, so an unrelated folder is never copied.
- `--from` is empty, is not a directory, is a link, or is a relative path.
- `--from` contains a symlink, junction or other reparse point anywhere below its root, or a directory that resolves to a different path.
- `--to` is an official or legacy root: `FlyEnv`, `FlyEnv-Data`, `PhpWebStudy`, `PhpWebStudy-Data`, `EnvForge-Community`, `EnvForge-Community-Data`.
- `--to` is itself a link (symlink or junction), or its parent is not a real directory or does not exist.
- `--from` and `--to` are the same path, or one is inside the other, including when the overlap is only visible after resolving a link or a differently-cased path.
- `--to` already contains files. There is no merge mode. A destination filled after the dry run is refused too.
- Either path coincides with, contains, or sits inside `%APPDATA%\FlyEnv`, `%APPDATA%\PhpWebStudy`, `FLYENV_OFFICIAL_DATA_ROOT`, `PHPWEBSTUDY_DATA_ROOT`, `FLYENV_DATA_ROOT`, or a configured `ENVHARBOR_COMMUNITY_DATA_ROOT` / `ENVFORGE_COMMUNITY_DATA_ROOT` — including through a link or a junction.
- The source changed between the dry run and `--apply`, or the source or destination changed identity in a way the tool cannot prove equivalent.

## Limitations

- Offline procedure for stopped applications. There is no service stop, no scheduler, and no lock file.
- Path comparison is case-insensitive on Windows and case-sensitive elsewhere; the checks assume a local, non-network destination.
- The tool does not protect against arbitrary hostile concurrent mutation of the filesystem. It re-validates immediately before and during the copy and verifies the written set, which is what the tests cover; it is not a transactional filesystem.
- The manifest records hashes of the copy. It is evidence, not a signature, and it does not prove the source was unmodified by anything else.
- Same-user DPAPI behaviour means the plugin secret keeps working for the migrating Windows account only.

## Evidence status

The procedure and its refusals are covered by `scripts/community-data-migration-test.ts` (`corepack yarn test:community-migration`), which runs entirely on disposable temporary directories: a dry run writes nothing, an apply reproduces every source byte, the source is unchanged afterwards, rollback by deletion is safe, a junction inside the source is refused without reading its target, a destination under an alias of a protected root is refused, a destination populated after planning keeps its files, an interrupted copy leaves nothing at the final path, an in-place interruption is marked incomplete, a source manifest is preserved rather than overwritten, and each refusal above is asserted. The link cases run on Windows with real junctions; they are skipped only where the host cannot create directory links.

That is a test of the tool, not an acceptance run of a packaged EnvHarbor build. Migrating a real installation with real services is still part of the build-22 acceptance matrix and is recorded there.
