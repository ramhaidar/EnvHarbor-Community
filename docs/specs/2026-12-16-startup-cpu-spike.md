# Startup CPU Spike Optimization — Specification

**Status:** Drafted 2026-12-16 from measured evidence on the community build `4.21.2` (Electron 45.7.0), Windows 11 x64, 8 logical cores. Plan: `docs/plans/2026-12-16-startup-cpu-spike.md`.

## 1. Problem

Within the first seconds of opening EnvHarbor the CPU is saturated and other applications stutter.

## 2. Measured baseline (2026-12-16)

Measured on the extracted app with the ZIP portable marker (no extraction noise), sampling every second from `Get-Process.TotalProcessorTime`:

- t≈3.0 s to 6.2 s after launch: total EnvHarbor CPU 72–82 % of all 8 logical cores.
- Exactly 8 `--type=utility --utility-sub-type=node.mojom.NodeService` workers exist by then, each 2.4–3.3 CPU-seconds and 261–269 MB working set at t=8 s.
- Main process 2.4 CPU-s / 266 MB; two renderers 1.7 and 0.8 CPU-s; GPU 0.3 CPU-s; network service 0.03 CPU-s.
- Sum over the eight workers alone ≈ 22 CPU-seconds in ~4 s wall; CPU drops to under 5 % by t≈7 s.

Cause:

1. `src/render/App.vue` `init()` maps every service module in `platformModule` to `fetchInstalled()` at once. `src/render/core/Module/Module.ts` sends `app-fork:version allInstalledVersions` per module (one request per module flag).
2. `src/main/core/ForkManager.ts` `send()` selects an idle worker, and when every worker is busy it spawns a new `ForkItem` up to `cpus().length`. On an 8-core machine the startup burst therefore creates 8 workers in the first moments.
3. Each new worker loads the fork runtime and the module chunks its requests need (`packages: 'external'`, `src/fork/runtime.ts` + `BaseManager` dynamic module import). That load cost is paid once per worker, and eight workers pay it eight times in parallel, plus the actual installed-version scans.

## 3. Goals

- G1 During the first 10 s after launch, total EnvHarbor CPU stays at or below ~25–35 % of the machine on the 8-core reference machine, instead of 72–82 %.
- G2 No burst that keeps every core busy for seconds; other applications stay responsive.
- G3 The UI still becomes usable immediately and module version lists still fill in completely; late data reaching the UI is not dropped.

## 4. Non-goals

- Changing service start/stop or long-running operations.
- Changing the fork worker idle lifecycle (`PRIMARY_FORK_IDLE_TIMEOUT_MS` 180 s, `TRANSIENT_FORK_IDLE_TIMEOUT_MS` 10 s).
- Making a web page load faster (see the launch-time specification).
- Public release or packaging actions.

## 5. Requirements

- R1 (bounded worker growth during startup): While the startup gate is active, the generic fork pool does not grow beyond a small fixed limit (2 workers). Requests that arrive while both are busy are queued onto the least busy existing worker instead of spawning another worker.
- R2 (gate lifecycle): The gate opens (normal pool behaviour resumes) when the main window has been shown and the queued startup work has drained, with a safety timeout so the gate can never stay closed. The gate does not affect dedicated workers (`ftp-srv`, `dns`, ollama chat, llama-cpp model) or plugin workers.
- R3 (renderer request shaping): The renderer starts installed-version fetches only after the first paint of the mounted shell, and runs them with bounded concurrency (2) instead of one unscheduled burst. Per-module results keep updating the store identically; `versionInitiated` is still set when every module settled.
- R4 (no behaviour change to services): Service start/stop admission, lifecycle drain, stop-process-list caching, and worker idle pinning are untouched.
- R5 (tests): The pool-selection rule and the bounded fetch scheduler are pure functions with unit tests; source-assertion tests fail if `ForkManager` stops consulting the policy or `App.vue` stops scheduling through the helper.

## 6. Success criteria

- Unit tests for the policy and scheduler pass, and the registered community suite passes.
- On a packaged run, peak total EnvHarbor CPU in the first 10 s is clearly below the baseline 72–82 % (target ≤ ~35 %), with ≤ 2 node workers alive during the startup burst.
- All module version lists populate after launch with no missing module and no stuck loading indicator.

## 7. Open constraints

- Measuring the packaged result needs a build, which needs explicit owner authorization; until then only unit-level and source-level verification exists.
- If 2 workers make the progressive fill-in visibly slower than acceptable, the limit is a single named constant that can be raised without changing the policy.
