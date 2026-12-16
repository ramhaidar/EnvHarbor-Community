# Tooling index

`scripts/` is flat because package scripts, subprocesses and source-assertion tests name the files
directly. This page groups the entrypoints by subject so you can find the right command without
reading 150 filenames. Every command below is a `package.json` script; run it with
`corepack yarn <name>`.

## Build and dependencies

| Command | What it does |
| --- | --- |
| `deps:install` | Stages the community dependency set (`scripts/install-community-deps.mjs`) |
| `electron:install` | Downloads the Electron runtime binary into `node_modules/electron/dist`; Electron 42 removed the postinstall download, so run it after `deps:install` |
| `build:win:community` | Packaging build entrypoint (`scripts/run-community-build.mjs`) |
| `build:win:community:release` | Full release build with artifact validation (`scripts/run-community-release.mjs`) |
| `build:win:community:nsis` | Single-target build (installer); the extractable ZIP is assembled from it |
| `assemble:community-zip` | Assembles the Windows ZIP distribution |
| `validate:release-artifacts` | Validates a produced artifact set |

Packaging runs are authorized release actions, not routine steps. See `COMMUNITY-BUILD.md`.

## Release, compliance and records

| Command | What it does |
| --- | --- |
| `sbom` | Regenerates `docs/release/sbom.spdx.json` and `docs/release/license-inventory.md` |
| `validate:native-compliance`, `assemble:native-compliance` | Native-source compliance payload |
| `test:native-compliance` | Compliance and native-source suites |
| `test:community-release-artifacts` | Release artifact contract tests |
| `test:community-workflows` | Workflow admission rules |
| `test:release-safety` | Release safety invariants |
| `test:community-zip` | ZIP distribution and CLI tests |
| `check:repo-layout` | Read-only repository layout check |

## Runtime smoke

Walkthroughs: `community-build-smoke.md`, `community-packaged-native-smoke.md`,
`community-redis-smoke.md` in this folder.

| Command | What it does |
| --- | --- |
| `test:redis-start-host-proof` | Redis host proof against disposable runtimes |
| `test:redis-config-relocation` | Redis config path handling |
| `test:redis-process-ownership` | Process ownership rules for Redis |
| `test:redis-windows-start` | Windows Redis start path |
| `plugin:runtime-smoke` | Plugin runtime checkpoint harness |

## Community regressions

| Command | What it does |
| --- | --- |
| `test:community` | The main local regression set (branding, policy, isolation, records, artifact contracts) |
| `test:community-branding`, `test:community-branding-assets`, `test:community-locale-branding` | Branding metadata, shipped-asset invariants and locale strings |
| `test:community-data-isolation`, `test:community-runtime-root`, `test:community-host-store` | Data-root, runtime-root and host-store isolation |
| `test:community-edition-policy`, `test:community-license-lifecycle`, `test:community-fork-entitlements` | Edition and entitlement policy |
| `test:repo-layout` | Fixture tests for the layout checker |

## Plugins

| Command | What it does |
| --- | --- |
| `plugin:build`, `plugin:build:all` | Build plugin sources |
| `plugin:test` | Plugin test harness |
| `test:plugin-source-policy`, `test:plugin-source-provenance`, `test:plugin-source-status` | Admission, provenance and status panel |
| `test:community-plugin-install`, `test:community-plugin-migration`, `test:community-plugin-ui-policy` | Install, migration and UI policy |
| `test:plugin-mcp-audit`, `test:plugin-mcp-registry`, `test:plugin-worker-lifecycle` | MCP audit, registry and worker lifecycle |

Plugin tests live with the plugins they cover, under `plugins/tests/` and `test/`.

## Service and platform component suites

| Subject | Commands |
| --- | --- |
| Helper contract and Go helper | `test:helper:contract`, `test:helper:go`, `test:helper:go:vet`, `test:helper` |
| Homebrew | `test:homebrew-upgrade`, `test:homebrew-upgrade:app-smoke` |
| Windows shell and PATH | `test:windows-git-bash`, `test:windows-helper-path-args`, `test:shell-init` |
| Startup groups and windows | `test:startup-group-runner`, `test:startup-documents`, `test:window-presentation` |
| Service diagnostics | `test:service-start-diagnostics` |
| Language projects | `test:language-project-ports`, `test:language-projects-table-layout`, `test:lang-placeholders` |
| Media tools | `test:image-compress-dialog`, `test:capturer-main-window-restore` |

## Helpers and generators

| Command | What it does |
| --- | --- |
| `test:archive-tool` | Archive extraction helper |
| `test:envharbor-icons` (alias `test:envforge-icons`) | Regenerates the icon ladder; **writes files**, so do not run it during documentation work |
| `build:language-assets` | Regenerates language assets |

## Adding tooling

Register the entrypoint in `package.json`, add the suite next to its subject, and add a row to the
matching table above. Convention details are in `repository-structure.md`.
