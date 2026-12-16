# EnvHarbor Community

A free, independent, Docker-optional local development environment manager for Windows 11 x64. EnvHarbor Community is a fork of FlyEnv built for people who want the same local-stack tooling without an activation code. It is not affiliated with, endorsed by, or sponsored by the FlyEnv project.

> This repository has not been published. No project URL, support channel, or release feed is advertised here because none exists.
>
> **Public release is blocked.** `docs/release/final-verdict.md` and `docs/release/release-acceptance-matrix.md` are the authoritative status records: the code is buildable and largely qualified, but licence, redistribution, trademark, and owner gates are open. Nothing in this README authorizes publication.

The working name "EnvHarbor" is provisional and no trademark clearance is claimed. The repository directory, `package.json` name (`FlyEnv`, version `4.21.1`), helper binaries, and certificate names deliberately keep upstream identifiers; many files and older documents still use the previous community name "EnvForge".

## Overview

EnvHarbor Community installs and runs local development services and language runtimes side by side, with a desktop UI, without Docker and without an activation key. It is an Electron application: a Vue 3 renderer, a main process that relays commands, and a forked background process that performs installs, service lifecycle work, and file operations off the main thread.

The fork targets Windows 11 x64 only. Upstream FlyEnv still supports macOS and Linux; distribution of those platforms under the EnvHarbor identity is out of scope.

## Features

- Web servers: Nginx, Apache, Caddy, FrankenPHP
- Languages and runtimes: PHP, Node.js, Python, Go, Java, Ruby, Rust, .NET, Bun, Deno, Zig, Erlang, Flutter
- Databases and caches: MySQL, MariaDB, PostgreSQL, MongoDB, Redis, Memcached, ClickHouse, MinIO
- AI coding CLIs and services (Claude Code, Codex, Kimi, Copilot CLI, Hermes, Ollama chat), code library, cron jobs, Cloudflare tunnels, startup groups
- Local sites with hosts-file entries and locally trusted certificates
- Native Redis lifecycle including port-collision diagnostics
- Image compression, screenshots, FTP servers, DNS, MeiliSearch/Elasticsearch, and a plugin market
- Data isolation from official FlyEnv installs: `%APPDATA%\EnvHarbor-Community` and `EnvHarbor-Community-Data` instead of the upstream roots

Local community features are always enabled: `src/shared/community-edition-policy.ts` returns `true` for every community feature and ignores licence state by design.

## What is different from upstream

| Area | EnvHarbor Community | Official FlyEnv |
| --- | --- | --- |
| Activation | No activation code, no trial, no count limits for local features | Licence required for parts of the paid surface |
| Plugin sources | Community registries install without a FlyEnv licence | Official catalogue authorisation |
| Update feed | None. Community builds never check for updates | Upstream release feed |
| Branding | Original EnvHarbor identity | FlyEnv identity |
| Platforms | Windows 11 x64 | macOS, Windows, Linux |

Branding is applied through `src/shared/community-branding.ts` and the classification map in `scripts/fixtures/branding-classification.ts`. A global `FlyEnv` → `EnvHarbor` replacement is forbidden; upstream attribution, official licensing text, helper names, and certificate names stay unchanged.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Desktop shell | Electron 45.7.0 |
| UI | Vue 3.5 (Composition API), Element Plus 2.11, Pinia 3, Vue Router 4, Vue I18n 11 |
| Styling | Tailwind CSS 3.4 + SCSS |
| Build | Vite 6, esbuild 0.28, electron-builder 26 |
| Language | TypeScript 5.8, strict with `noEmit` |
| Native/runtime | Go 1.24.5 helper (`src/helper-go`), node-pty + xterm.js, sharp/libvips, 7-Zip |
| Editors/tools | Monaco Editor, Shiki, markdown-it |
| Tests | Node's `node:test` driven by `tsx`; no Jest/Vitest |

## Repository Structure

| Path | Contents |
| --- | --- |
| `src/main` | Electron main process: `Launcher`, `Application`, window/tray/menu managers, IPC relays |
| `src/fork` | Forked async process; one module per service (`Nginx`, `Php`, `Mysql`, `Redis`, ...) extending `module/Base` |
| `src/render` | Vue 3 renderer: router, Pinia store, components, tray UI, locales |
| `src/shared` | Code shared across processes: paths, community policy, process/service helpers |
| `src/helper-go` | Go privileged helper (hosts file, certificates, elevation) and its contract tests |
| `src/lang` | Translation sources; assets are generated into `dist/electron/static/lang` |
| `configs` | `electron-builder` targets (community, win, mac, linux), Vite and esbuild configs |
| `scripts` | Build, release, provisioning, SBOM, migration, and test entry points (144 files) |
| `plugins` | In-tree plugins (`plugins/<name>/plugin.json` plus renderer/fork entries) and plugin policy tests |
| `test` | Cross-cutting `node:test` suites: data-root leases, MCP, plugin worker lifecycle |
| `build` | Icons, NSIS scripts, installer graphics, signing and notarization hooks |
| `docs/guide` | User-facing installation, portable, migration, troubleshooting, UI guides |
| `docs/release` | Baseline, acceptance matrix, final verdict, known issues, licence inventory, SBOM, qualification evidence |
| `docs/legal` | Branding assets, migration map, redistribution review |
| `docs/branding` | Design sources: wordmarks, symbol, banner, installer previews, design system |
| `build`, `static` | Shipped icons and installer artwork, runtime static assets and preload bundles |

Architecture detail lives in [AGENTS.md](AGENTS.md); upstream architecture orientation is archived at [docs/development/upstream-dev-guide.md](docs/development/upstream-dev-guide.md). The release evidence lives in `docs/release/`. The full documentation index is [docs/README.md](docs/README.md).

## Prerequisites

Building on Windows 11 x64 requires:

- Node.js 24 (CI and the release workflow pin 24; `package.json` still declares `>=18.0.0`)
- Yarn Classic 1.22.22 through Corepack, with `yarn.lock` respected
- Go 1.24.5 or newer on `PATH` before any older Go (`src/helper-go/go.mod` requires 1.24.5; CI pins 1.27.4)
- Visual Studio Build Tools with the C++ workload and a Windows 10/11 SDK
- The Spectre-mitigated MSVC libraries that `node-pty` requires (`Microsoft.VisualStudio.Component.VC.Runtimes.x86.x64.Spectre`, or the toolset-specific component named by the dependency wrapper)
- PowerShell, plus `curl`, `tar`, and `rustup` for the full release path

Running the app as a user needs no Go toolchain, no Docker, and no licence key.

## Setup

```bash
corepack enable
yarn deps:install
```

`yarn deps:install` is the supported install. It runs a Yarn Classic `--frozen-lockfile` install with dependency lifecycle scripts enabled and adds `WindowsApp.lib` to the linker input for the install child process, which `@xpf0000/node-window-manager` needs. It refuses early, naming the component ID, when the Spectre libraries are missing. Do not use a bare `yarn install`: `node-window-manager` fails with LNK2001 and `node-pty` fails with MSB8040 on a clean machine.

Detection can be overridden with `ENVHARBOR_VS_INSTALL_DIR` and `ENVHARBOR_WINDOWS_APP_LIB`; the older `ENVFORGE_*` names remain deprecated aliases. The wrapper never edits `yarn.lock`, `node_modules`, the package cache, or the user environment.

## Configuration

There is no `.env` file and no runtime configuration file to create. Configuration is stored in the application data root.

| Installation type | Data root |
| --- | --- |
| Installed | `%APPDATA%\EnvHarbor-Community` |
| Portable | `EnvHarbor-Community-Data\` beside the executable |
| Managed runtimes and service data | `EnvHarbor-Community-Data` under the same root |

Environment variables:

| Variable | Purpose |
| --- | --- |
| `ENVHARBOR_COMMUNITY_DATA_ROOT` | Overrides the managed runtime data root. Intended for isolated test runs |
| `ENVFORGE_COMMUNITY_DATA_ROOT` | Deprecated alias for the above. Setting both to different paths fails closed |
| `ENVHARBOR_VS_INSTALL_DIR` | Visual Studio Build Tools location for `deps:install` |
| `ENVHARBOR_WINDOWS_APP_LIB` | `WindowsApp.lib` path for `deps:install` |
| `FLYENV_COMMUNITY_BUILD` | Marks an unpackaged dev/test session as a community build |

No secrets are required to build or run the app. Do not copy data from an official FlyEnv installation into these roots; the migration path is an explicit offline copy described in [docs/guide/community-data-migration.md](docs/guide/community-data-migration.md).

## Usage

Run the application in development mode (Vite dev servers, esbuild main-process bundle, Electron with hot restart):

```bash
yarn dev
```

Build the Windows community binaries:

```bash
yarn build:win:community            # NSIS installer (portable distribution is the ZIP assembled from win-unpacked)
yarn build:win:community:nsis       # installer only
```

Artifacts land in `release-community/`, which is gitignored. The build regenerates the Go helper (`go-winres`, `build-win.ps1`), checks helper version sync, then packs with `configs/electron-builder.win.community.ts`. The Go build cache is `node_modules/.cache/flyenv-go-build`.

Portable and installed builds differ only in where data lives. Both are unsigned, so SmartScreen may warn about an unknown publisher; verify a downloaded file against its published SHA-256 instead of disabling Windows security features. See [docs/guide/installation.md](docs/guide/installation.md) and [docs/guide/portable.md](docs/guide/portable.md).

## Common Commands

| Task | Command |
| --- | --- |
| Install dependencies | `yarn deps:install` |
| Development app | `yarn dev` |
| Community build | `yarn build:win:community` |
| Full release pipeline | `yarn build:win:community:release` |
| Prepare release sources only | `yarn build:win:community:release --prepare-only` |
| Aggregate community tests | `yarn test:community` |
| Plugin policy tests | `yarn test:plugin-policy` |
| Go helper contract + unit + vet | `yarn test:helper` |
| Go helper admin paths | `yarn test:helper:admin` |
| Branding assets and icons | `yarn test:community-branding-assets`, `yarn test:envharbor-icons` |
| SBOM | `yarn sbom` |
| Validate built artifacts | `yarn validate:release-artifacts` |
| Plugin dev/build/test | `yarn plugin:dev`, `yarn plugin:build`, `yarn plugin:test` |
| Lint | No script is declared. ESLint config exists (`eslint.config.mjs`); `yarn eslint .` runs the local binary |
| Format | No script is declared. Prettier config exists (`prettier.config.mjs`); `yarn prettier --check .` |
| Typecheck | No script is declared. `yarn tsc --noEmit` uses `tsconfig.json`, but the tree is not type-clean; the last release pass recorded 53 errors against a 54-error baseline |

The full release pipeline runs `test:community`, `test:plugin-policy`, `test:community-release-artifacts`, and `sbom` first, refuses a non-empty `release-community/`, provisions the nine pinned native archives in a fresh cache, captures the locked Rust crate graph, assembles the native and libvips source bundles, builds both executables, and validates them. It never publishes. CI (`Community Release`) is manual and gated.

## Testing

Tests are TypeScript files run by `tsx` on top of `node:test`; there is no Jest or Vitest. They live in `scripts/*-test.ts`, `plugins/tests/*.test.ts`, and `test/*.test.ts`, with fixtures in `scripts/fixtures/` and `test/fixtures/`.

```bash
yarn test:community                    # edition policy, branding, isolation, data paths, archive, native compliance, release safety
yarn test:plugin-policy                # plugin provenance, redirects, archive admission
npx tsx --test scripts/redis-windows-start-test.ts   # one suite directly
yarn test:redis-windows-start          # same thing through the package script
```

Focused runs should target the suite covering the change. `yarn test:helper` requires Go and covers the privileged helper separately from the Node suites. Native and packaging suites expect Windows and a working toolchain.

`test:community` aggregates more than forty files and is the closest thing to a repository-wide gate; it is not a substitute for the packaged qualification recorded in `docs/release/release-acceptance-matrix.md`. Test results in release documents use PASS / FAIL / BLOCKED / NOT RUN; a run that was not executed is never reported as PASS.

## Development Notes

- Branch `master` carries Windows, macOS, and Linux source. The community distribution build is Windows-only.
- Main process, fork process, and renderer are separate bundles; `src/shared` is the only place for code used by more than one.
- Adding a service means a new `src/fork/module/<Name>` module extending `Base` with `_startServer`, `_stopService`, version discovery, and install; renderer panels reuse host components where possible.
- Adding UI text means adding keys to `src/lang/**` and regenerating language assets; English-only strings in components are rejected by review.
- Plugin work: `plugins/<name>/plugin.json`, then `yarn plugin:build`; manifests accept locale maps for `description`.
- Migrations and data stores: `host.json` has a versioned store with recovery copies (`docs/release/host-store-migration.md`); Redis configuration is reconciled on start (`RedisConfigRelocation.ts`).
- Keep the licence declaration uniform: `LICENSE`, the `package.json` licence field and the `AGENTS.md` licence line are all BSD 3-Clause; changing that is an owner decision recorded in [docs/release/license-inventory.md](docs/release/license-inventory.md).
- Do not weaken a security test to make a build green, and do not commit anything from `release-community/`, logs, or machine-specific paths.

## Deployment

There is no server deployment. Distribution means the Windows artifacts:

- `EnvHarbor-Community-Setup-<version>.exe` — NSIS installer
- `EnvHarbor-Community-<version>-win64-portable.zip` — extractable portable distribution
- `SHA256SUMS.txt` — checksums written by `validate:release-artifacts`

Artifacts are unsigned. Publication is gated by the manual `Community Release` workflow (`validate`, `dry-run`, `publish` modes) and by owner gates that are currently false; see `docs/release/release-gates.md` and `docs/release/final-verdict.md`. No release has been published from this repository.

## Troubleshooting

Logs first: `<data root>\logs`.

| Symptom | Check |
| --- | --- |
| `deps:install` stops naming a Spectre component | Install the named MSVC Spectre library; the wrapper checks `VC\Tools\MSVC\<version>\lib\spectre\x64` before installing |
| LNK2001 on `node-window-manager` | Use `yarn deps:install`, not a bare `yarn install`, so `WindowsApp.lib` is added |
| MSB8040 on `conpty.vcxproj` | Missing Spectre libs for the active MSVC toolset; do not disable `SpectreMitigation` |
| Build refuses to start | `run-community-build.mjs` requires Go 1.24.5+ first on `PATH`, plus `src/helper-go/go.mod` and `build-win.ps1` |
| `release-community/` is not empty | Build in an isolated checkout or remove a tooling-owned output; the script refuses to delete a preserved candidate |
| Portable app loses site or runtime paths after a move | Service configs regenerate from the new root; site roots and language-project paths do not and must be updated in the UI |
| Port already in use | The diagnostics line names the port; `netstat -ano \| findstr :<port>` or change the port in the service settings |

More: [docs/guide/troubleshooting.md](docs/guide/troubleshooting.md) and [docs/release/known-issues.md](docs/release/known-issues.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. It defines the fork's scope, the security and branding rules, the required test commands, and the reporting format. [AGENTS.md](AGENTS.md) covers the internal architecture in more depth and is written for automated agents as well as humans. Note that `CONTRIBUTING.md` still says `yarn lint`; no lint script is declared, so use `yarn eslint .` or add the script deliberately.

## Licence

Source: [LICENSE](LICENSE), BSD 3-Clause, upstream copyright retained.

The project licence is BSD 3-Clause everywhere: `LICENSE`, `package.json` (`"license": "BSD-3-Clause"`) and the licence line in `AGENTS.md` agree. The owner decided this on 2026-12-11; the previous `MIT` field dated from the upstream initial commit of 2020-04-19 and predated `LICENSE`, which was created on 2023-02-22. The decision is recorded in [docs/release/license-inventory.md](docs/release/license-inventory.md) and `docs/release/qualification/k1-license-evidence.md`. This is metadata alignment, not legal clearance: name and artwork rights, plus third-party redistribution, are still open. Third-party components and their notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), with the SPDX SBOM in `docs/release/sbom.spdx.json`.

"EnvHarbor" is a provisional project name. No trademark clearance is claimed.
