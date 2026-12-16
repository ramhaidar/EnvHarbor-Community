/**
 * Startup shaping for renderer fork requests.
 *
 * The mounted shell must paint before module version scans start, and the scans
 * run with bounded concurrency so the main-process fork pool sees a steady
 * arrival rate instead of one burst.
 */
export const STARTUP_FETCH_CONCURRENCY = 2

let startupFetchPhaseActive = true

/** True until App.vue finishes its bounded startup scan. */
export const isStartupFetchPhaseActive = (): boolean => startupFetchPhaseActive

/** Ends startup deferral so later module creation fetches immediately. */
export const endStartupFetchPhase = (): void => {
  startupFetchPhaseActive = false
}

export interface BoundedTaskOptions {
  concurrency?: number
  beforeStart?: () => Promise<void>
}

/** Resolves after two animation frames plus one macrotask: the mounted shell painted. */
export const afterFirstPaint = (): Promise<void> => {
  const nextFrame = (callback: () => void): void => {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(callback)
    else setTimeout(callback, 0)
  }
  return new Promise((resolve) => {
    nextFrame(() => nextFrame(() => setTimeout(resolve, 0)))
  })
}

/**
 * Runs every task, at most `concurrency` at a time, after `beforeStart` resolves.
 * A rejecting task never cancels the others; the first error is thrown once all
 * tasks settled.
 */
export const runBounded = async (
  tasks: Array<() => Promise<unknown>>,
  options: BoundedTaskOptions = {}
): Promise<void> => {
  const concurrency = Math.max(1, Math.floor(options.concurrency ?? STARTUP_FETCH_CONCURRENCY))
  if (options.beforeStart) await options.beforeStart()
  if (tasks.length === 0) return
  let next = 0
  let failed = false
  let firstError: unknown
  const worker = async (): Promise<void> => {
    while (next < tasks.length) {
      const task = tasks[next]
      next += 1
      try {
        await task()
      } catch (error) {
        if (!failed) {
          failed = true
          firstError = error
        }
      }
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker())
  await Promise.all(workers)
  if (failed) throw firstError
}
