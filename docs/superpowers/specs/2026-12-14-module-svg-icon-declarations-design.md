# SVG icons on module definitions — design (as implemented)

Status: implemented. Retrospective spec for the single commit below, reverse-written from its diff so the change can be referenced without re-deriving it.

| Commit | Subject | Parent |
| --- | --- | --- |
| `8df4d35af0142782a706d1da2eec92824a9e667b` | `feat(modules): add svg icons to module definitions` | `14da2904c` |

By ram/haidar, 2026-12-14 09:44:21 +0700; 6 files changed, +6/−0. The rendering consumer for these declarations in the Setup list is the next commit, [Setup module icon rendering](2026-12-14-setup-module-icon-rendering-design.md) (`1df4637b`).

## Intent

Every module definition should carry the `icon` its shared type already allows, so any UI that renders module icons can do so uniformly. Six definitions were missing the field; this commit fills exactly those six and nothing else.

## What already existed (not changed by this commit)

`AppModuleItem` in `src/render/core/type.ts` already declared `icon?: any` (documented as "Module icon. display in Tray Window") and `iconPadding?: number` before this commit; verified unchanged at parent `14da2904c`. The other module definitions already set `icon` following the convention `icon: import('@/svg/<name>.svg?raw')` in `src/render/components/<Module>/Module.ts`, and existing consumers already read it (`src/render/tray/CustomerItem.vue`, `src/render/components/Aside/Index.vue`). The `@` alias resolves to `src/render/` (`configs/vite.config.ts`, `tsconfig.json`), so `@/svg/<name>.svg` means `src/render/svg/<name>.svg`; all six assets below already existed there and this commit adds no asset file.

## Change

Adds one `icon` line after `label` to each of these six module definitions; no rendering consumer is touched, so on its own this commit changes no Setup UI (existing `icon` consumers such as the tray/Aside items above pick the new values up as-is).

| Module file | `typeFlag` | `label` | Icon asset |
| --- | --- | --- | --- |
| `src/render/components/Cloudflared/Module.ts` | `cloudflared` | `Cloudflared` | `@/svg/cloudflare.svg?raw` (same asset `CloudflareTunnel` already uses; no Cloudflared-specific artwork) |
| `src/render/components/Gradle/Module.ts` | `gradle` | `Gradle` | `@/svg/gradle.svg?raw` |
| `src/render/components/Host/Module.ts` | `hosts` | `() => I18nT('common.label.site')` | `@/svg/host.svg?raw` |
| `src/render/components/HttpServe/Module.ts` | `httpserver` | `Http Serve` | `@/svg/http.svg?raw` |
| `src/render/components/Podman/Module.ts` | `podman` | `Podman` | `@/svg/podman.svg?raw` |
| `src/render/components/Tools/Module.ts` | `tools` | `() => I18nT('base.leftTools')` | `@/svg/tool.svg?raw` (singular `tool`, not `tools`) |

## Contract for future modules

After this commit every `Module.ts` under `src/render/components/` declares an `icon` (109 files; `rg --files-without-match "icon:" -g "Module.ts" src/render/components` returns nothing). A new module follows the same one-line form, `icon: import('@/svg/<name>.svg?raw')` after `label`, with the asset placed under `src/render/svg/`; no other registration is needed for `icon` consumers to pick it up. This commit sets no `iconPadding` on any module.

## Non-goals

No new or edited SVG artwork, no `AppModuleItem` type changes, no consumer/rendering changes, no locale, persistence, or config changes, and no tests.

## Verification basis

Static review only: full `git show` diff of `8df4d35a`, `AppModuleItem` at parent `14da2904c` versus HEAD (`1df4637b`), existence of the six assets under `src/render/svg/`, and the 109-file `Module.ts` icon check above. No build or UI run is claimed by this spec.
