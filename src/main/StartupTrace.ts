import { appendFileSync } from 'node:fs'

/**
 * Startup phase marks for the measurement scripts. Inactive unless
 * FLYENV_STARTUP_TRACE names a file; never throws into the startup path.
 */
export function startupTrace(mark: string) {
  const file = process.env.FLYENV_STARTUP_TRACE
  if (!file) return
  try {
    appendFileSync(file, `${Date.now()} ${mark}\n`)
  } catch {}
}
