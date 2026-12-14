# Module icons in the Setup show/hide list — design (as implemented)

Status: implemented. Retrospective spec for the single commit below, reverse-written from its diff so the change can be referenced without re-deriving it.

| Commit | Subject | Parent |
| --- | --- | --- |
| `1df4637be65c12add119866051273bf15cd25543` | `feat(setup): render module icons in show/hide list` | `8df4d35a` |

By ram/haidar, 2026-12-14 09:44:21 +0700; 3 files changed, +14/−3. This is the rendering consumer for the declarations added by its parent commit, [SVG icons on module definitions](2026-12-14-module-svg-icon-declarations-design.md) (`8df4d35a`).

## Intent

Setup → Menu Show/Hide lists every module as a labeled switch (`ModuleShowHide`), but the list was text-only, so similar module names were hard to distinguish at a glance. Render each module's existing `icon` beside its label in that list.

## What already existed (not changed by this commit)

`AppModuleItem` in `src/render/core/type.ts` already declared `icon?: any` and `iconPadding?: number`, and after parent commit `8df4d35a` every module definition declares an `icon`. The tray already renders the same pattern in `src/render/tray/CustomerItem.vue` (a `yb-icon` with a dynamic ``p-${iconPadding}`` class); this commit mirrors that pattern in Setup. Visibility behavior in `ModuleShowHide` (`canSetModuleVisibility`, `showItem` config writes, plugin/description tooltips) predates this commit and is not modified by it.

## Change

`src/render/components/Setup/ModuleShowHide/index.vue` gains two optional props, `icon?: any` and `iconPadding?: number`, beside the existing `label`, `typeFlag`, and `plugin` props. When `icon` is set, a `yb-icon` (20×20, `:svg="icon"`) renders before the truncated title inside the label row; when `iconPadding` is set it also carries the class ``p-${iconPadding}``. The label container widens unconditionally from `w-[130px]` to `w-[180px]` (icon-less rows also get the extra space; the title still truncates), and element order is now icon → title → plugin tag tooltip → description tooltip → visibility switch.

The two parents pass the module's fields through with one asymmetry that is part of the landed behavior:

| Call site | Props passed to `ModuleShowHide` |
| --- | --- |
| `Setup/Module/moduleItem.vue`, built-in modules (`item.sub`, `AppModuleItem[]`) | `:label`, `:type-flag`, `:plugin`, `:icon="i.icon"`, `:icon-padding="i.iconPadding"` |
| `Setup/Module/moduleItem.vue`, customer modules (`customerModule`) | `:label`, `:type-flag`, `:icon="i.icon"` only (no `:plugin`, no `:icon-padding`) |
| `Setup/Module/moduleItemCustomer.vue`, customer modules (`item.sub`, `ModuleCustomer[]`) | `:label`, `:type-flag`, `:icon="i.icon"` only (no `:plugin`, no `:icon-padding`) |

Customer-module icons are whatever `i.icon` already holds (the customer-module editor in `Setup/Module/module/moduleAdd.vue` extracts/sets an SVG icon); this commit adds no icon-editing UI and does not change how customer modules store icons.

## Rendering contract (for future changes)

- A module shows its icon in Setup → Menu Show/Hide iff its definition (or customer-module record) provides `icon`; the `v-if="icon"` guard means icon-less modules render exactly as before apart from the wider label container.
- `icon` is passed through unmodified and remains loosely typed (`any` on both `AppModuleItem` and the `ModuleShowHide` prop); do not assume a string — declarations use the `import('@/svg/<name>.svg?raw')` form (see the parent commit's spec).
- `iconPadding` only reaches the icon for built-in modules rendered via `moduleItem.vue`'s `item.sub` loop; customer modules never receive padding in the Setup list.
- Known quirk carried over from the tray pattern: the padding class is built dynamically (``p-${iconPadding}``), so if a padding value is ever used that Tailwind does not otherwise generate, verify it visually in a build before relying on it.
- Showing an icon for a new module needs no Setup change: add the one-line `icon:` declaration to its `Module.ts` and the existing pass-through renders it.

## Non-goals

No module-definition changes (those are the parent commit), no new or edited SVG artwork, no `AppModuleItem` type changes, no tray/Aside changes, no locale or copy changes, no persistence/config changes, and no tests.

## Verification basis

Static review only: full `git show` diff of `1df4637b` and the HEAD versions of `ModuleShowHide/index.vue`, `moduleItem.vue`, and `moduleItemCustomer.vue`. No build or UI run is claimed by this spec.
