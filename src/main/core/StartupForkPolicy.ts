/**
 * Startup gate for the generic fork worker pool.
 *
 * Opening the main window issues one `allInstalledVersions` request per service
 * module at once. Without a gate, ForkManager spawns a new worker for every busy
 * pool slot up to `cpus().length`; each worker pays the fork runtime and module
 * chunk load cost, so an 8-core machine starts eight heavy workers in one burst.
 * While the gate is active the pool grows to a small limit and extra requests
 * queue on the least busy existing worker.
 */
export const STARTUP_FORK_LIMIT = 2
export const STARTUP_GATE_IDLE_MS = 2_500
export const STARTUP_GATE_MAX_AFTER_READY_MS = 8_000
export const STARTUP_GATE_HARD_LIMIT_MS = 30_000

export interface StartupPoolCandidate {
  isPrimary: boolean
  activeTaskCount: number
}

export type ForkPoolDecision = { action: 'reuse'; index: number } | { action: 'grow' }

/** Idle primary first, then any idle worker; the gate only changes the fallback. */
export function selectForkPoolSlot(
  candidates: StartupPoolCandidate[],
  options: { startupGate: boolean; limit?: number }
): ForkPoolDecision {
  const idlePrimary = candidates.findIndex((item) => item.isPrimary && item.activeTaskCount === 0)
  if (idlePrimary >= 0) return { action: 'reuse', index: idlePrimary }
  const idle = candidates.findIndex((item) => item.activeTaskCount === 0)
  if (idle >= 0) return { action: 'reuse', index: idle }
  const limit = options.limit ?? STARTUP_FORK_LIMIT
  if (options.startupGate && candidates.length >= limit) {
    let best = 0
    for (let index = 1; index < candidates.length; index++) {
      const candidate = candidates[index]
      const current = candidates[best]
      if (
        candidate.activeTaskCount < current.activeTaskCount ||
        (candidate.activeTaskCount === current.activeTaskCount &&
          candidate.isPrimary &&
          !current.isPrimary)
      ) {
        best = index
      }
    }
    return { action: 'reuse', index: best }
  }
  return { action: 'grow' }
}
