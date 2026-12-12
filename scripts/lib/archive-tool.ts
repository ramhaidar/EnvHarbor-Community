/**
 * Archive-tool resolution for the release tooling.
 *
 * A bare `tar` command name is not a portable instruction. On Windows, PATH usually
 * resolves it to GNU tar from Git/MSYS, and GNU tar parses a drive-letter path as
 * `host:path`:
 *
 *   $ tar -tzf 'D:\release\bundle.tar.gz'
 *   tar (child): Cannot connect to D: resolve failed
 *
 * The Windows-native `bsdtar` in `%SystemRoot%\System32` reads the same path correctly.
 * Resolution therefore prefers the system bsdtar on Windows and refuses a GNU tar outright,
 * because using one would silently reinterpret a local path as a remote host.
 *
 * No shell is involved anywhere in this module: every invocation is `execFileSync` with an
 * argv array, so spaces, `&` and `;` in paths cannot be reinterpreted.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { win32 } from 'node:path'

export type ArchiveToolName = 'windows-system-tar' | 'path-tar'

export interface ArchiveTool {
  /** Absolute path or PATH-resolved command used for every invocation. */
  command: string
  name: ArchiveToolName
  /** First line of `tar --version`; the evidence for why this tool was chosen. */
  version: string
}

export interface ResolveArchiveToolOptions {
  platform?: NodeJS.Platform
  /** Parent of `System32`; defaults to `%SystemRoot%` or `C:\Windows`. */
  systemRoot?: string
  /** PATH to search; defaults to `process.env.PATH`. */
  pathValue?: string
  exists?: (candidate: string) => boolean
  /** Returns the `--version` output, or null when the candidate is not runnable. */
  probeVersion?: (command: string) => string | null
}

const firstLine = (text: string): string => text.split(/\r?\n/, 1)[0]?.trim() ?? ''

/**
 * Ceiling for a listing captured from stdout. Node's default buffer is 1 MiB, which a full
 * corresponding-source bundle exceeds once the 357 librsvg crates are inside it, and the failure
 * arrives as an opaque `ENOBUFS` from spawnSync rather than as a tar error. 64 MiB is far above
 * any real listing while still bounded.
 */
const LISTING_MAX_BYTES = 64 * 1024 * 1024

export const isGnuTarVersion = (version: string): boolean => /GNU tar/i.test(version)

const defaultProbeVersion = (command: string): string | null => {
  try {
    return execFileSync(command, ['--version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true
    })
  } catch {
    return null
  }
}

/**
 * On Windows, list candidates in preference order: the native system tar first, then every
 * `tar.exe` on PATH. A candidate is usable only if it runs and is not GNU tar.
 */
export const resolveArchiveTool = (options: ResolveArchiveToolOptions = {}): ArchiveTool => {
  const platform = options.platform ?? process.platform
  const exists = options.exists ?? existsSync
  const probeVersion = options.probeVersion ?? defaultProbeVersion
  const pathValue = options.pathValue ?? process.env.PATH ?? ''

  if (platform !== 'win32') {
    const version = probeVersion('tar')
    if (version === null) {
      throw new Error('no usable tar on PATH: `tar --version` did not run')
    }
    return { command: 'tar', name: 'path-tar', version: firstLine(version) }
  }

  const systemRoot = options.systemRoot ?? process.env.SystemRoot ?? 'C:\\Windows'
  const systemTar = win32.join(systemRoot, 'System32', 'tar.exe')

  const candidates: Array<{ command: string; name: ArchiveToolName }> = [
    { command: systemTar, name: 'windows-system-tar' }
  ]
  for (const entry of pathValue.split(win32.delimiter)) {
    const dir = entry.trim().replace(/^"|"$/g, '')
    if (dir === '') continue
    candidates.push({ command: win32.join(dir, 'tar.exe'), name: 'path-tar' })
  }

  const rejectedGnu: string[] = []
  for (const candidate of candidates) {
    if (!exists(candidate.command)) continue
    const version = probeVersion(candidate.command)
    if (version === null) continue
    if (isGnuTarVersion(version)) {
      rejectedGnu.push(`${candidate.command} (${firstLine(version)})`)
      continue
    }
    return { command: candidate.command, name: candidate.name, version: firstLine(version) }
  }

  if (rejectedGnu.length > 0) {
    throw new Error(
      [
        'no usable tar on Windows: every candidate is GNU tar, which reads a drive-letter',
        'path as host:path and fails with `Cannot connect to D: resolve failed`.',
        'Install the Windows bsdtar in %SystemRoot%\\System32 or place a non-GNU tar first on PATH.',
        `Rejected: ${rejectedGnu.join('; ')}`
      ].join(' ')
    )
  }
  throw new Error(
    `no usable tar on Windows: ${systemTar} is absent and no tar.exe is on PATH. ` +
      'Archive validation cannot run without a local tar implementation.'
  )
}

const tarFailure = (action: string, command: string, args: string[], error: unknown): Error => {
  const failure = error as NodeJS.ErrnoException & {
    status?: number
    signal?: string
    stderr?: Buffer | string
  }
  const stderr = failure.stderr ? String(failure.stderr).trim() : ''
  const status = typeof failure.status === 'number' ? String(failure.status) : 'unknown'
  const detail = stderr === '' ? (failure.message ?? String(error)) : stderr
  return new Error(
    `tar ${action} failed (${command} ${args.join(' ')}) status=${status}: ${detail}`
  )
}

/** Member names of a gzip-compressed tar archive, in archive order. */
export const listArchiveEntries = (archivePath: string, tool?: ArchiveTool): string[] => {
  const resolved = tool ?? resolveArchiveTool()
  const args = ['-tzf', archivePath]
  try {
    const listing = execFileSync(resolved.command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      maxBuffer: LISTING_MAX_BYTES
    })
    return listing.split(/\r?\n/).filter((entry) => entry.trim() !== '')
  } catch (error) {
    throw tarFailure('listing', resolved.command, args, error)
  }
}

/** Verbose member listing (`tar -tvzf`) of a gzip-compressed tar archive. */
export const listArchiveEntriesVerbose = (archivePath: string, tool?: ArchiveTool): string[] => {
  const resolved = tool ?? resolveArchiveTool()
  const args = ['-tvzf', archivePath]
  try {
    const listing = execFileSync(resolved.command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      maxBuffer: LISTING_MAX_BYTES
    })
    return listing.split(/\r?\n/).filter((entry) => entry.trim() !== '')
  } catch (error) {
    throw tarFailure('verbose listing', resolved.command, args, error)
  }
}

/** Create a gzip-compressed tar of `sourceDir`'s contents at `archivePath`. */
export const createArchive = (
  archivePath: string,
  sourceDir: string,
  tool?: ArchiveTool
): void => {
  const resolved = tool ?? resolveArchiveTool()
  const args = ['-czf', archivePath, '-C', sourceDir, '.']
  try {
    execFileSync(resolved.command, args, { stdio: 'inherit', windowsHide: true })
  } catch (error) {
    throw tarFailure('creation', resolved.command, args, error)
  }
}

/**
 * Extract a gzip-compressed tar archive into an existing directory. Callers must reject
 * unsafe member names first; this function does no containment checks of its own.
 */
export const extractTarArchive = (
  archivePath: string,
  destination: string,
  tool?: ArchiveTool
): void => {
  const resolved = tool ?? resolveArchiveTool()
  const args = ['-xzf', archivePath, '-C', destination]
  try {
    execFileSync(resolved.command, args, { stdio: 'inherit', windowsHide: true })
  } catch (error) {
    throw tarFailure('extraction', resolved.command, args, error)
  }
}

/** Member names of a ZIP archive, in archive order. */
export const listZipEntries = (archivePath: string, tool?: ArchiveTool): string[] => {
  const resolved = tool ?? resolveArchiveTool()
  const args = ['-tf', archivePath]
  try {
    const listing = execFileSync(resolved.command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      maxBuffer: LISTING_MAX_BYTES
    })
    return listing.split(/\r?\n/).filter((entry) => entry.trim() !== '')
  } catch (error) {
    throw tarFailure('listing', resolved.command, args, error)
  }
}

/** Verbose member listing (`tar -tvf`) of a ZIP archive, for link and mode inspection. */
export const listZipEntriesVerbose = (archivePath: string, tool?: ArchiveTool): string[] => {
  const resolved = tool ?? resolveArchiveTool()
  const args = ['-tvf', archivePath]
  try {
    const listing = execFileSync(resolved.command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      maxBuffer: LISTING_MAX_BYTES
    })
    return listing.split(/\r?\n/).filter((entry) => entry.trim() !== '')
  } catch (error) {
    throw tarFailure('verbose listing', resolved.command, args, error)
  }
}

/**
 * Write a ZIP from a directory. `-a` makes the archive format follow the file extension,
 * so no shell and no separate zip binary is needed; the same resolved tar implementation
 * that lists the source bundles also writes this one.
 *
 * Members are passed explicitly by their root-level names instead of `.`: archiving `.`
 * stores a synthetic `./` root entry and a `./` prefix on every member, which tools such
 * as WinRAR and 7-Zip present as a `.` directory. With `--` before the names, a leading
 * dash cannot be read as an option, and every name reaches the process as one argv element.
 */
export const createZipArchive = (
  zipPath: string,
  sourceDir: string,
  tool?: ArchiveTool
): void => {
  const resolved = tool ?? resolveArchiveTool()
  let members: string[]
  try {
    members = readdirSync(sourceDir).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  } catch (error) {
    throw new Error(`cannot list ZIP source directory ${sourceDir}: ${(error as Error).message}`)
  }
  if (members.length === 0) {
    throw new Error(`cannot create a ZIP from an empty directory: ${sourceDir}`)
  }
  const args = ['-a', '-cf', zipPath, '-C', sourceDir, '--', ...members]
  try {
    execFileSync(resolved.command, args, { stdio: 'inherit', windowsHide: true })
  } catch (error) {
    throw tarFailure('zip creation', resolved.command, args, error)
  }
}

/** Extract a ZIP into a directory. */
export const extractZipArchive = (
  zipPath: string,
  destination: string,
  tool?: ArchiveTool
): void => {
  const resolved = tool ?? resolveArchiveTool()
  const args = ['-xf', zipPath, '-C', destination]
  try {
    execFileSync(resolved.command, args, { stdio: 'inherit', windowsHide: true })
  } catch (error) {
    throw tarFailure('zip extraction', resolved.command, args, error)
  }
}
