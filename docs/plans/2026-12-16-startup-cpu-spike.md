# Startup CPU Spike Optimization — Plan

**Goal:** stop the launch burst that spawns one fork worker per CPU and pins all cores for ~4 s.

**Spec:** `docs/specs/2026-12-16-startup-cpu-spike.md`

**Architecture:** two cooperating changes. Main process: a startup gate in `ForkManager` that caps generic worker growth to 2 and queues excess requests on the least busy worker, released once the window is shown and startup work drained (with safety timeouts). Renderer: installed-version fetches wait for the first paint and then run with concurrency 2 instead of one burst. Both decisions live in small pure helpers with unit tests.

**Tech Stack:** Electron 45.7.0 utilityProcess pool, Vue 3 renderer, `node:test` suites under `scripts/`.

## Global Constraints

- Do not change dependency versions or `yarn.lock`.
- Do not change service start/stop guarantees, worker idle timeouts, or stop-process-list semantics.
- Do not spawn dedicated or plugin workers through the startup gate.
- No build, publish, tag or commit without explicit owner authorization.

## Review Focus

- A request arriving while the gate is closed (after timeouts) must behave exactly like today, including the `CupCount` rotation.
- Releasing the gate must not strand a request, and releasing twice must be harmless.
- A slow module scan must not block the renderer's first paint.
- A module whose fetch rejects must not stop the remaining modules from being fetched.

---

### Task 1: Pure fallback policy for the startup gate

**Files:**
- Create: `src/main/core/StartupForkPolicy.ts`
- Create: `scripts/startup-cpu-policy-test.ts`

**Interfaces:**
- `STARTUP_FORK_LIMIT = 2`, `STARTUP_GATE_MAX_AFTER_READY_MS = 8_000`, `STARTUP_GATE_HARD_LIMIT_MS = 30_000`
- `selectForkPoolSlot(candidates: Array<{ isPrimary: boolean; activeTaskCount: number }>, options: { startupGate: boolean; limit?: number }): { action: 'reuse'; index: number } | { action: 'grow' }`

Rules: idle primary first, then any idle worker; when the gate is closed and the pool already reached the limit, reuse the least busy worker (ties go to the primary); otherwise `grow`.

- [x] Tests cover: idle primary chosen; idle non-primary chosen when primary busy and gate closed; least busy reused at the limit; `grow` when below the limit; `grow` when the gate is open even at the limit.

### Task 2: Wire the gate into ForkManager

**Files:**
- Modify: `src/main/core/ForkManager.ts` (`send()`, `track()`, `destroy()`, fields + gate methods)
- Modify: `src/main/Application.ts` (`showPage()` `ready-to-show` handler calls `forkManager.openStartupGate()`)

**Interfaces:**
- `ForkManager.openStartupGate()` — called once the main window emitted `ready-to-show`; arms the post-ready timeout and releases immediately when every fork is idle.
- `ForkManager.releaseStartupGate()` — idempotent; hard-limit timer from the constructor guarantees release even if the window never reports.
- `track()` settlement re-checks drain while the gate is active.

- [x] Generic pool selection uses `selectForkPoolSlot`; the `CupCount` rotation fallback is preserved after `grow`.
- [x] Dedicated forks (`ftp-srv`, `dns`, ollama chat, llama-cpp) and plugin workers are untouched.
- [x] `destroy()` clears gate timers.
- [x] Add a source-assertion case to the test file: `ForkManager.ts` imports and calls `selectForkPoolSlot`, `Application.ts` calls `openStartupGate` in the ready-to-show path.

### Task 3: Renderer bounded, post-paint module fetch

**Files:**
- Create: `src/render/util/StartupFetchSchedule.ts`
- Modify: `src/render/App.vue` (`init()`)
- Extend: `scripts/startup-cpu-policy-test.ts`

**Interfaces:**
- `afterFirstPaint(): Promise<void>` — resolves after two animation frames (or two macrotasks without rAF) plus a macrotask.
- `runBounded(tasks: Array<() => Promise<unknown>>, options: { concurrency?: number; beforeStart?: () => Promise<void> }): Promise<void>` — runs at most `concurrency` tasks at a time, waits for `beforeStart` first, runs every task even when one rejects, and rejects with the first error after all tasks settled.

- [x] `App.vue` `init()` awaits `runBounded(moduleFetches, { concurrency: 2, beforeStart: afterFirstPaint })`; `versionInitiated` and `watchShowHide()` loops keep their current timing. Module initial fetches are deferred for the startup phase (`Module.watchShowHide({ deferInitialFetch })` / `isStartupFetchPhaseActive()`), so the immediate watcher call from `initializeModules()`/`getModule()` no longer sends the unscheduled burst; `endStartupFetchPhase()` plus `flushDeferredInitialFetch()` releases any remaining visible module after the bounded scan.
- [x] Tests cover: concurrency never exceeds the limit; all tasks run after a rejection; `beforeStart` runs before the first task; empty list resolves immediately.
- [x] Source-assertion: `App.vue` references `runBounded`/`afterFirstPaint` and no longer uses `Promise.all(all)` for installed-version fetches.

### Task 4: Verify

- [x] `corepack yarn test:startup-cpu-policy` passes (`tsx --test scripts/startup-cpu-policy-test.ts`, 14/14).
- [ ] `corepack yarn test:community` passes — the run was started on 2026-12-16 and had to be killed after 5 minutes without completing; not verified. Individual affected suites (150 tests across builder-config, branding-assets, zip-distribution, zip-cli, build-entrypoint, release-safety, workflows, publish-workflow) pass.
- [x] `corepack yarn check:repo-layout` passes (ok with 3 pre-existing root-residue warnings).
- [x] With owner authorization: rebuilt the community app and remeasured (2026-12-16, extracted ZIP layout at `D:\tmp\eh-run`).
  - Before: window 1967 ms, total CPU 72–82 % for ~3 s, 8 `NodeService` workers.
  - After (run 1): window 1693 ms, total CPU 31.2 % at t=2 s, 4.3 % at t=3 s, 2.7 % at t=4 s, 2 `NodeService` workers.
  - After (run 2, warm data dir): window 1590 ms, total CPU 35.9 % at t=2 s, 3.1 % at t=3 s, 2.1 % at t=4 s, 2 `NodeService` workers.
  - First gate attempt released at `ready-to-show` while the pool was idle, before the renderer's burst arrived, and reproduced 85–90 % CPU with 8 workers; the gate now waits for a 2.5 s quiet period after the last startup request.
