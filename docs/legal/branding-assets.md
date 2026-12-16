# EnvHarbor Branding Assets — Origin and Licensing

Date: 2026-12-10 (EnvHarbor identity). Earlier identity: 2026-12-07 (EnvForge, see History).

## What the identity is

A navy rounded-square tile (`#0B192C`) carrying a harbor-shaped H: a dock silhouette whose vertical strokes double as the H stems, with two stacked water chevrons passing between them. The upper glyph is mist white (`#F1F5F9`), the main mark is signal teal (`#55D6CF`), and the lower chevron is water blue (`#3784EA`). The running variant keeps the same silhouette on a dark teal tile, with a green dot (`#22C55E`) and a dark border, so the tray state stays distinguishable at 32 px.

Deliberate properties:

- **Silhouette-first.** At 16×16 the mark reduces to two stems and two horizontal water lines; there are no thin strokes, and no text is rendered inside the tile.
- **Light and dark compatible.** The tile is dark and self-contained, so it does not depend on the surrounding theme. Separate light-surface variants exist for documentation use only.
- **No confusing similarity.** It is not derived from, traced from, or inspired by the upstream FlyEnv logo, the previous EnvForge mark, or any third-party icon set. The geometry was drawn for this project.

Full palette and usage rules: `docs/branding/design-system.md`. Palette tokens: navy `#0B192C`, teal `#55D6CF`, blue `#3784EA`, mist `#F1F5F9`, light-surface text `#0F766E`.

## Files (all committed, all derived from the vectors)

| File | Purpose | Format |
| --- | --- | --- |
| `build/icons/envharbor/envharbor-mark.svg` | canonical mark | SVG, viewBox 512 |
| `build/icons/envharbor/envharbor-mark-active.svg` | running-state tray variant | SVG |
| `build/icons/envharbor/installer-sidebar.svg` | NSIS welcome panel | SVG, 164×314 |
| `build/icons/envharbor/installer-header.svg` | NSIS header strip | SVG, 150×57 |
| `build/icons/envharbor/16x16.png` … `512x512.png` | raster ladder (8 sizes) | PNG, RGBA |
| `build/icons/envharbor/envharbor.ico` | Windows icon | ICO, 7 PNG frames (16–256) |
| `build/icons/envharbor/installerSidebar.bmp` | NSIS sidebar graphic | BMP, 24-bit, 164×314 |
| `build/icons/envharbor/installerHeader.bmp` | NSIS header graphic | BMP, 24-bit, 150×57 |
| `static/envharbor/32x32@1x.png`, `32x32_active@1x.png`, `…@2x.png` | tray icons | PNG, 32 and 64 px |
| `static/envharbor/512x512.png` | main window icon and Linux desktop launcher icon | PNG, 512 px, byte-identical to the ladder entry |
| `public/favicon.ico` | renderer, tray, capturer and generated host-task page favicon | ICO, byte-identical to `envharbor.ico` |
| `src/helper-go/winres/icon.ico` | Windows Go helper executable resource icon | ICO, byte-identical to `envharbor.ico` |
| `src/render/assets/envharbor-256.png` | About page tile | PNG, 256 px |

The supplied raster exports were rendered from the vectors with CairoSVG and Pillow. The repository generator `scripts/generate-envharbor-icons.ts` (sharp plus a hand-written ICO/BMP writer) regenerates the whole set from the same vectors with `yarn test:envharbor-icons`; `yarn test:envforge-icons` is kept as a compatibility alias. A regenerated ladder can differ from the supplied bytes because the rasteriser differs, which is why `scripts/community-branding-assets-test.ts` pins the invariants that must hold either way: every ICO frame is byte-identical to its PNG, the About tile is byte-identical to the 256 px ladder entry, the BMP geometry and bit depth are fixed, and the active tray raster differs from the idle one.

## Where the assets are used

| Surface | Selection |
| --- | --- |
| Windows executable and installer icon | `configs/electron-builder.win.community.ts` → `build/icons/envharbor/envharbor.ico` |
| NSIS installer/uninstaller icon, header and welcome panel | same config, `nsis.*` |
| Tray | `src/main/ui/TrayManager.ts` picks `static/envharbor/…` when `isCommunityBuild()` or `isCommunityEdition()` is true |
| Main window and taskbar icon | `src/main/ui/WindowManager.ts` uses `static/envharbor/512x512.png` for the community edition |
| Browser-window and host-task favicon | `public/favicon.ico` (links in `src/render/index.html`, `tray.html`, `capturer/capturer.html`, `src/fork/module/Host/Task.ts`) |
| Linux auto-launch `.desktop` icon | `src/main/core/AppNodeFn.ts` selects `envharbor/512x512.png` (dev) or `helper/envharbor-512x512.png` (packaged, copied by `build/afterPack.ts`) |
| macOS sudo prompt in development | `src/main/core/AppHelper.ts` falls back to `build/icons/envharbor/icon.icns`; packaged builds use the bundle's `Resources/icon.icns` generated from the same source |
| Windows Go helper executable | `src/helper-go/winres/icon.ico`, embedded via `winres.json` |
| About page | `src/render/components/About/index.vue` binds `app-icon--envharbor` when `isCommunityEdition()`; the class resolves to `src/render/assets/envharbor-256.png` |

The official build keeps `build/icon.ico`, `build/icons/*` and `static/32x32@1x.png`. The community config imports the upstream production config and overrides only these keys, so an upstream build is unaffected (`scripts/community-branding-assets-test.ts` asserts both directions).

The application has no splash window, so no splash asset is produced. The main window, tray, favicons, Linux launcher, helper binary, installer graphics and About panel are the branded surfaces the app shows. Wordmarks, the repository banner and the CSS tokens under `docs/branding/assets/` are documentation and site material only; they are not shipped inside the executable.

## Authorship, licensing and trademark

- The mark, the installer graphics and the derived rasters were produced for this project. They carry the same licence as the repository's source (`LICENSE`); no third-party font or icon set was used, and no font file is bundled. The installer SVGs reference the generic `Segoe UI, Arial, sans-serif` stack instead of embedding a font.
- No upstream FlyEnv asset, logo, icon, or installer graphic was copied, traced, or recolored. `scripts/community-branding-assets-test.ts` asserts that the community ICO and the community rasters are not byte-identical to the upstream ones.
- **No trademark clearance is claimed.** A name search or visual search does not establish freedom to use a mark; that requires a legal opinion. Until the owner obtains one, treat "EnvHarbor" as a provisional chosen project name used in good faith, not as a cleared or registered trademark.
- The About page states the relationship explicitly: "EnvHarbor Community — based on FlyEnv; not endorsed by upstream." The upstream copyright notice in `LICENSE` and the attribution in `THIRD_PARTY_NOTICES.md` are preserved unchanged.

## History

The first community identity (2026-12-07, "EnvForge") used a rounded-square slate tile (`#111c2e` → `#0b1420`) with three horizontal bars reading as an abstract "E", the middle bar in a teal-to-sky gradient (`#2dd4bf` → `#38bdf8`), and a green running dot. Its files lived under `build/icons/envforge/`, `static/envforge/` and `src/render/assets/envforge-256.png`, and its generator was `scripts/generate-envforge-icons.ts`.

That identity was retired on 2026-12-10 when the owner moved the community distribution to EnvHarbor, because EnvForge was already in use elsewhere. The legacy community-only asset directories were deleted after the last reference moved; this paragraph and the qualification evidence in `docs/release/` are the record of them. Builds 15–21 keep their recorded EnvForge names and hashes and are not relabelled.
