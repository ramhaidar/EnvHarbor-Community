import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readdir, readFile, rename, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { COMMUNITY_RUNTIME_DATA_DIR } from '../../shared/community-data-path'

/**
 * Portable relocation repair.
 *
 * Some generated config files store absolute paths into the runtime data root
 * (host.json TLS paths, nginx/apache/caddy/frankenphp vhosts, nginx.conf include,
 * MariaDB datadir/plugin-dir, Redis paths, PHP CA bundle paths). When the data
 * directory is moved (USB drive letter change, another machine), those paths must
 * point at the active data root again before any service starts.
 */

export type CommunityPathRelocationResult = {
  scanned: number
  rewritten: string[]
}

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const normalizeToUnix = (value: string): string =>
  value.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/\/+$/, '')

const applySeparatorStyle = (unixTarget: string, original: string): string => {
  if (original.includes('\\\\')) {
    return unixTarget.split('/').join('\\\\')
  }
  if (original.includes('\\')) {
    return unixTarget.split('/').join('\\')
  }
  return unixTarget
}

export const relocatePathText = (
  content: string,
  currentRunPath: string
): { content: string; changed: boolean } => {
  const trimmed = currentRunPath.replace(/[\\/]+$/, '')
  const rootName = basename(trimmed)
  if (!rootName) {
    return { content, changed: false }
  }
  const currentUnix = normalizeToUnix(trimmed)
  const caseInsensitive = process.platform === 'win32' || process.platform === 'darwin'
  const samePath = (left: string, right: string): boolean =>
    caseInsensitive ? left.toLowerCase() === right.toLowerCase() : left === right
  const pattern = new RegExp(
    `[A-Za-z]:[^"'\\r\\n;]*?${escapeRegExp(rootName)}(?![A-Za-z0-9_.-])`,
    'g'
  )
  let changed = false
  const next = content.replace(pattern, (matched) => {
    const normalized = normalizeToUnix(matched)
    if (samePath(normalized, currentUnix)) {
      return matched
    }
    changed = true
    return applySeparatorStyle(currentUnix, matched)
  })
  return { content: next, changed }
}

const writeAtomically = async (target: string, data: string): Promise<void> => {
  const temp = `${target}.${process.pid}.relocate.tmp`
  await writeFile(temp, data, 'utf8')
  await rename(temp, target)
}

const relocateHostFile = async (hostFile: string, currentRunPath: string): Promise<boolean> => {
  if (!existsSync(hostFile)) return false
  const original = await readFile(hostFile, 'utf8')
  const relocated = relocatePathText(original, currentRunPath)
  if (!relocated.changed) return false
  let parsed: any
  try {
    parsed = JSON.parse(relocated.content)
  } catch {
    return false
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.hosts)) {
    return false
  }
  // HostFile.ts verifies sha256 over JSON.stringify(hosts); recompute after the rewrite.
  const sha256 = createHash('sha256').update(JSON.stringify(parsed.hosts)).digest('hex')
  const envelope = JSON.stringify({ version: parsed.version, hosts: parsed.hosts, sha256 })
  await writeAtomically(hostFile, envelope)
  return true
}

const walkDirectory = async (
  dir: string,
  accept: (name: string) => boolean,
  depth: number,
  out: Set<string>
): Promise<void> => {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    const target = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (depth > 0) {
        await walkDirectory(target, accept, depth - 1, out)
      }
    } else if (entry.isFile() && accept(entry.name)) {
      out.add(target)
    }
  }
}

export const collectRelocatableFiles = async (runPath: string): Promise<string[]> => {
  const server = join(runPath, 'server')
  const files = new Set<string>()
  const acceptConf = (name: string) => name.endsWith('.conf') || name.endsWith('.conf.default')
  const hostFile = join(server, 'host.json')
  if (existsSync(hostFile)) {
    files.add(hostFile)
  }
  await walkDirectory(join(server, 'vhost'), (name) => name.endsWith('.conf'), 3, files)
  await walkDirectory(join(server, 'nginx', 'conf'), acceptConf, 0, files)
  await walkDirectory(join(server, 'apache', 'conf'), (name) => name.endsWith('.conf'), 0, files)
  await walkDirectory(
    join(server, 'redis'),
    (name) => name.endsWith('.conf') || name.endsWith('.managed.json'),
    0,
    files
  )
  await walkDirectory(join(server, 'cache'), (name) => name.endsWith('.json'), 0, files)

  const mariaDir = join(server, 'mariadb')
  try {
    const entries = await readdir(mariaDir, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.isFile() && entry.name.startsWith('my-') && entry.name.endsWith('.cnf')) {
        files.add(join(mariaDir, entry.name))
      } else if (entry.isDirectory() && entry.name.startsWith('data-')) {
        const ini = join(mariaDir, entry.name, 'my.ini')
        if (existsSync(ini)) files.add(ini)
      }
    }
  } catch {
    // MariaDB directory not created yet
  }

  const appDir = join(runPath, 'app')
  try {
    const entries = await readdir(appDir, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.isDirectory()) {
        await walkDirectory(
          join(appDir, entry.name),
          (name) => name.endsWith('.ini') || name.endsWith('.ini.default'),
          0,
          files
        )
      }
    }
  } catch {
    // app directory not created yet
  }

  return [...files]
}

export const relocateCommunityRuntimePaths = async (
  runPath: string
): Promise<CommunityPathRelocationResult> => {
  const result: CommunityPathRelocationResult = { scanned: 0, rewritten: [] }
  const trimmed = runPath.replace(/[\\/]+$/, '')
  if (basename(trimmed) !== COMMUNITY_RUNTIME_DATA_DIR) {
    return result
  }
  const hostFile = join(trimmed, 'server', 'host.json')
  const files = await collectRelocatableFiles(trimmed)
  for (const file of files) {
    if (file === hostFile) {
      result.scanned++
      if (await relocateHostFile(hostFile, trimmed)) {
        result.rewritten.push(file)
      }
      continue
    }
    let original: string
    try {
      original = await readFile(file, 'utf8')
    } catch {
      continue
    }
    result.scanned++
    const relocated = relocatePathText(original, trimmed)
    if (!relocated.changed) continue
    await writeAtomically(file, relocated.content)
    result.rewritten.push(file)
  }
  return result
}
