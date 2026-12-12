/**
 * Archive-member safety and payload comparison for the extractable ZIP.
 *
 * The assembler copies a verified unpacked tree into a staging directory, zips that copy,
 * extracts the archive into a fresh disposable directory and compares the two trees. These
 * functions hold the checks that must pass before the extracted tree is allowed to be
 * treated as the same build: unsafe member names, links, duplicate paths, and a
 * byte-level comparison of every file.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, sep } from 'node:path'

export interface ZipMemberOptions {
  /** `tar -tvf` output, used to reject links. */
  verboseListing?: string[]
}

/** Problems with a single member name; null when the name is safe. */
export const unsafeMemberName = (name: string): string | null => {
  const normalised = name.replace(/\\/g, '/').replace(/^\.\//, '')
  // An empty name after the `./` prefix is the archive's own root entry, not a member path.
  const rootRelative = normalised.replace(/\/+$/, '')
  if (rootRelative === '' || rootRelative === '.') return null
  if (normalised.trim() === '') return 'empty member name'
  if (/^[a-zA-Z]:/.test(normalised)) return 'absolute drive path'
  if (normalised.startsWith('/')) return 'absolute path'
  if (normalised.includes('\0')) return 'control character in member name'
  const segments = rootRelative.split('/')
  if (segments.some((segment) => segment === '..')) return 'parent traversal'
  if (segments.some((segment) => segment === '')) return 'empty path segment'
  for (const segment of segments) {
    if (segment.includes(':')) return 'alternate data stream or drive separator'
    if (/[. ]$/.test(segment)) return 'trailing dot or space alias'
  }
  return null
}

/**
 * Windows-collapse key for a member name: backslashes, a leading `./`, a trailing slash and
 * case are all aliases of the same extracted path. Used for collision detection, never for
 * extraction.
 */
export const memberKey = (name: string): string =>
  name
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/\/+$/, '')
    .toLowerCase()

/** Absolute entries in a verbose archive listing that are not regular files or directories. */
const verboseLinkProblems = (listing: string[]): string[] => {
  const problems: string[] = []
  for (const line of listing) {
    const first = line.trimStart().charAt(0)
    if (first === 'l') problems.push(`archive member is a symbolic link: ${line.trim()}`)
    else if (first === 'h') problems.push(`archive member is a hard link: ${line.trim()}`)
    else if (first === 'b' || first === 'c' || first === 'p') {
      problems.push(`archive member is a device or fifo: ${line.trim()}`)
    }
  }
  return problems
}

/**
 * Reject member names that could escape the extraction directory or collide once extracted.
 * Directories are tolerated; a trailing slash is not part of the identity.
 */
export const zipMemberProblems = (members: string[], options: ZipMemberOptions = {}): string[] => {
  const problems: string[] = verboseLinkProblems(options.verboseListing ?? [])
  if (members.length === 0) {
    problems.push('archive listing is empty: no member could be inspected')
    return problems
  }
  const seen = new Map<string, string>()
  for (const raw of members) {
    const trimmed = raw.trim()
    if (trimmed === '') continue
    const unsafe = unsafeMemberName(trimmed)
    if (unsafe !== null) {
      problems.push(`${unsafe}: ${trimmed}`)
      continue
    }
    const key = memberKey(trimmed)
    if (key === '') continue
    const previous = seen.get(key)
    if (previous !== undefined) {
      problems.push(previous === trimmed ? `duplicate member: ${trimmed}` : `duplicate member after normalisation: ${trimmed} and ${previous}`)
      continue
    }
    seen.set(key, trimmed)
  }
  return problems
}

/**
 * Canonical layout of a newly generated distribution ZIP, checked separately from safety:
 * root files and directories sit at the archive root with `/` separators, with no synthetic
 * `.`/`./` root entry and no leading `./` or `.\` prefix on any member. Historical archives
 * remain acceptable to `zipMemberProblems` above; they are not canonical output.
 */
export const canonicalZipMemberProblems = (members: string[]): string[] => {
  const problems: string[] = []
  for (const raw of members) {
    if (raw === '.') {
      problems.push('non-canonical ZIP member: synthetic root entry .')
    } else if (raw === './' || raw === '.\\') {
      problems.push(`non-canonical ZIP member: synthetic root entry ${raw}`)
    } else if (raw.startsWith('./') || raw.startsWith('.\\')) {
      problems.push(`non-canonical ZIP member has a leading ./ prefix: ${raw}`)
    } else if (raw.includes('\\')) {
      problems.push(`non-canonical ZIP member uses a backslash separator: ${raw}`)
    } else if (raw.split('/').includes('.')) {
      problems.push(`non-canonical ZIP member has a . segment: ${raw}`)
    }
  }
  return problems
}

export interface TreeHashes {
  files: Map<string, { size: number; sha256: string }>
  totalBytes: number
  skipped: string[]
}

const MAX_FILE_BYTES = 512 * 1024 * 1024
const MAX_TOTAL_BYTES = 6 * 1024 * 1024 * 1024

const sha256File = (file: string): string => {
  const hash = createHash('sha256')
  hash.update(readFileSync(file))
  return hash.digest('hex')
}

/**
 * Hash every file under `root`, keyed by a forward-slash relative path. Files above a size
 * cap, or bytes above a total cap, are recorded as skipped instead of silently ignored.
 */
export const collectTreeHashes = (root: string): TreeHashes => {
  const files = new Map<string, { size: number; sha256: string }>()
  const skipped: string[] = []
  let totalBytes = 0
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
        continue
      }
      if (!entry.isFile()) {
        skipped.push(`${relative(root, full)}: not a regular file`)
        continue
      }
      const size = statSync(full).size
      if (size > MAX_FILE_BYTES || totalBytes + size > MAX_TOTAL_BYTES) {
        skipped.push(`${relative(root, full)}: over the hashing budget`)
        continue
      }
      totalBytes += size
      files.set(relative(root, full).replace(/\\/g, '/'), { size, sha256: sha256File(full) })
    }
  }
  walk(root)
  return { files, totalBytes, skipped }
}

/**
 * Compare an extracted archive against the verified staged input. Every staged file must be
 * present with the same size and hash, and the archive must not contain extra files.
 */
export const compareTrees = (stagedRoot: string, extractedRoot: string): string[] => {
  const problems: string[] = []
  const staged = collectTreeHashes(stagedRoot)
  const extracted = collectTreeHashes(extractedRoot)
  if (staged.skipped.length > 0) {
    problems.push(`staged tree has unhashed files: ${staged.skipped.slice(0, 5).join('; ')}`)
  }
  if (extracted.skipped.length > 0) {
    problems.push(
      `extracted tree has unhashed or non-regular entries: ${extracted.skipped.slice(0, 5).join('; ')}`
    )
  }
  for (const [path, entry] of staged.files) {
    const got = extracted.files.get(path)
    if (got === undefined) {
      problems.push(`archive is missing ${path}`)
      continue
    }
    if (got.size !== entry.size) {
      problems.push(`archive size differs for ${path}: ${got.size} != ${entry.size}`)
      continue
    }
    if (got.sha256 !== entry.sha256) problems.push(`archive content differs for ${path}`)
  }
  for (const path of extracted.files.keys()) {
    if (!staged.files.has(path)) problems.push(`archive contains an unexpected file: ${path}`)
  }
  return problems
}

/** Confirm a single file inside the extracted tree matches the staged copy byte for byte. */
export const sameFile = (left: string, right: string): boolean => {
  if (!existsSync(left) || !existsSync(right)) return false
  if (statSync(left).size !== statSync(right).size) return false
  return sha256File(left) === sha256File(right)
}

/** Resolve `child` and report whether it escapes `parent` (both must exist or be absolute). */
export const escapes = (child: string, parent: string): boolean => {
  const rel = relative(parent, child)
  return rel === '' || rel.startsWith(`..${sep}`) || rel === '..' || isAbsolute(rel)
}
