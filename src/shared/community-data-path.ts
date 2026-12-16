import { basename, dirname, join, win32, posix } from 'node:path'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { admitsPluginRuntimeSmoke } from '../main/plugins/SmokeAdmissionPolicy'

/**
 * Community distribution data isolation.
 * The community build must never read or write the official FlyEnv data directories.
 */

export const OFFICIAL_PRODUCT_NAME = 'FlyEnv'
export const COMMUNITY_PRODUCT_NAME = 'EnvHarbor Community'
export const COMMUNITY_EXECUTABLE_NAME = 'EnvHarbor'

export const OFFICIAL_USER_DATA_DIR = 'FlyEnv'
export const COMMUNITY_USER_DATA_DIR = 'EnvHarbor-Community'

export const OFFICIAL_RUNTIME_DATA_DIR = 'FlyEnv-Data'
export const COMMUNITY_RUNTIME_DATA_DIR = 'EnvHarbor-Community-Data'

export const COMMUNITY_BUILD_ENV = 'FLYENV_COMMUNITY_BUILD'
export const COMMUNITY_DATA_ROOT_ENV = 'ENVHARBOR_COMMUNITY_DATA_ROOT'
/** Deprecated alias retained for one transition window; see docs/legal/branding-migration-map.md. */
export const LEGACY_COMMUNITY_DATA_ROOT_ENV = 'ENVFORGE_COMMUNITY_DATA_ROOT'
export const SMOKE_MARKER_OWNER = 'plugin-runtime-smoke'

/** ZIP-only portable marker: written beside EnvHarbor.exe in the verified ZIP staging copy only. */
export const ZIP_PORTABLE_MARKER_FILE = 'EnvHarbor-Community-Portable.json'
export const ZIP_PORTABLE_MARKER_FORMAT = 'envharbor-community-portable-zip'
export const ZIP_PORTABLE_MARKER_VERSION = 1
const ZIP_PORTABLE_DATA_DIRECTORY = 'EnvHarbor-Community-Data'
const ZIP_PORTABLE_MARKER_MAX_BYTES = 4096

export const renderZipPortableMarker = (): string =>
  JSON.stringify({
    format: ZIP_PORTABLE_MARKER_FORMAT,
    version: ZIP_PORTABLE_MARKER_VERSION,
    dataDirectory: ZIP_PORTABLE_DATA_DIRECTORY
  }) + '\n'

/** Throws on any deviation; the marker carries no path, so it cannot point data elsewhere. */
export function parseZipPortableMarker(text: string): void {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('ZIP portable marker is not valid JSON.')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('ZIP portable marker must be a JSON object.')
  }
  const keys = Object.keys(parsed).sort()
  if (keys.join(',') !== 'dataDirectory,format,version') {
    throw new Error('ZIP portable marker has missing or unexpected fields.')
  }
  const marker = parsed as Record<string, unknown>
  if (marker.format !== ZIP_PORTABLE_MARKER_FORMAT) {
    throw new Error('ZIP portable marker has an invalid format.')
  }
  if (marker.version !== ZIP_PORTABLE_MARKER_VERSION) {
    throw new Error('ZIP portable marker has an invalid version.')
  }
  if (marker.dataDirectory !== ZIP_PORTABLE_DATA_DIRECTORY) {
    throw new Error('ZIP portable marker has an invalid data directory.')
  }
}

/**
 * Reads the community data-root override. The EnvHarbor name is primary; the EnvForge
 * name remains a deprecated alias. Two different values fail closed instead of one
 * silently winning, so an installed build cannot be pointed at a root the operator
 * did not intend.
 */
export function resolveCommunityDataRootOverride(
  env: NodeJS.ProcessEnv = process.env
): string | undefined {
  const primary = env[COMMUNITY_DATA_ROOT_ENV]?.trim()
  const legacy = env[LEGACY_COMMUNITY_DATA_ROOT_ENV]?.trim()
  if (primary && legacy) {
    const pathApi = primary.includes('\\') || /^[A-Za-z]:/.test(primary) ? win32 : posix
    const normalize = (value: string) =>
      pathApi === win32 ? win32.resolve(value).toLowerCase() : posix.resolve(value)
    if (normalize(primary) !== normalize(legacy)) {
      throw new Error(
        `${COMMUNITY_DATA_ROOT_ENV} and the deprecated ${LEGACY_COMMUNITY_DATA_ROOT_ENV} ` +
          'both set different paths; unset one of them.'
      )
    }
  }
  return primary || legacy || undefined
}

/**
 * Detects the community build from the running executable name, or from an explicit flag
 * in unpackaged dev/test sessions only.
 */
export function isCommunityBuild(
  executablePath: string,
  env: NodeJS.ProcessEnv = process.env,
  packaged?: boolean
): boolean {
  if (
    packaged !== true &&
    env[COMMUNITY_BUILD_ENV] === '1' &&
    (env.NODE_ENV === 'development' || env.NODE_ENV === 'test')
  ) {
    return true
  }
  const name = basename(executablePath).replace(/\.(exe|app|bin)$/i, '')
  return name.toLowerCase() === COMMUNITY_EXECUTABLE_NAME.toLowerCase()
}

export function userDataDirectoryName(community: boolean): string {
  return community ? COMMUNITY_USER_DATA_DIR : OFFICIAL_USER_DATA_DIR
}

export function runtimeDataDirectoryName(community: boolean): string {
  return community ? COMMUNITY_RUNTIME_DATA_DIR : OFFICIAL_RUNTIME_DATA_DIR
}

/**
 * Resolves the Electron userData directory. No version segment: the path is stable across upgrades.
 */
export function resolveUserDataPath(appDataRoot: string, community: boolean): string {
  return join(appDataRoot, userDataDirectoryName(community))
}

export interface ZipPortableExecutableDirOptions {
  executablePath: string
  community: boolean
  packaged?: boolean
  platform?: NodeJS.Platform
  env?: NodeJS.ProcessEnv
}

/**
 * Resolves the directory of a markerless unpacked Windows community build tree
 * (no NSIS uninstaller beside EnvHarbor.exe). Such a tree owns its data inside
 * its own folder; installed builds keep the runtime root beside the install
 * directory. Marker-based ZIP builds and non-Windows builds return undefined.
 */
export function resolveUnpackedCommunityExecutableDir(
  options: ZipPortableExecutableDirOptions
): string | undefined {
  if (!options.community || options.packaged !== true) return undefined
  if ((options.platform ?? process.platform) !== 'win32') return undefined
  if (!options.executablePath || basename(options.executablePath).toLowerCase() !== 'envharbor.exe') {
    return undefined
  }
  const exeDir = dirname(options.executablePath)
  if (existsSync(join(exeDir, ZIP_PORTABLE_MARKER_FILE))) return undefined
  if (existsSync(join(exeDir, 'Uninstall EnvHarbor.exe'))) return undefined
  return win32.resolve(exeDir)
}

/**
 * Resolves the directory beside the real executable when the exact ZIP portable marker is
 * present. Returns undefined for installed, unpackaged, non-Windows, official and markerless
 * builds. A present-but-invalid marker, or a conflicting PORTABLE_EXECUTABLE_DIR, throws
 * instead of silently falling back to installed data.
 */
export function resolveZipPortableExecutableDir(
  options: ZipPortableExecutableDirOptions
): string | undefined {
  if (!options.community || options.packaged !== true) return undefined
  if ((options.platform ?? process.platform) !== 'win32') return undefined
  if (!options.executablePath || basename(options.executablePath).toLowerCase() !== 'envharbor.exe') {
    return undefined
  }
  const exeDir = dirname(options.executablePath)
  const markerPath = join(exeDir, ZIP_PORTABLE_MARKER_FILE)
  let markerStat
  try {
    markerStat = lstatSync(markerPath)
  } catch {
    return undefined
  }
  if (markerStat.isSymbolicLink() || !markerStat.isFile()) {
    throw new Error(`ZIP portable marker must be a regular file, not a link: ${markerPath}`)
  }
  if (markerStat.size > ZIP_PORTABLE_MARKER_MAX_BYTES) {
    throw new Error(`ZIP portable marker is too large: ${markerPath}`)
  }
  let realMarker: string
  try {
    realMarker = realpathSync(markerPath)
    if (!isWithin(win32, realMarker, realpathSync(exeDir), true)) {
      throw new Error('ZIP portable marker resolves outside the executable directory.')
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('ZIP portable marker')) throw error
    throw new Error(`ZIP portable marker cannot be resolved safely: ${markerPath}`)
  }
  try {
    parseZipPortableMarker(readFileSync(realMarker, 'utf8'))
  } catch (error) {
    throw new Error(`invalid ZIP portable marker at ${markerPath}: ${(error as Error).message}`)
  }
  const resolvedDir = win32.resolve(exeDir)
  const portableEnvDir = (options.env ?? process.env).PORTABLE_EXECUTABLE_DIR?.trim()
  if (portableEnvDir && win32.resolve(portableEnvDir).toLowerCase() !== resolvedDir.toLowerCase()) {
    throw new Error(
      `Conflicting portable roots: the ZIP portable marker beside ${options.executablePath} selects ${resolvedDir}, ` +
        `but PORTABLE_EXECUTABLE_DIR selects ${win32.resolve(portableEnvDir)}. Unset PORTABLE_EXECUTABLE_DIR or remove the marker beside the executable.`
    )
  }
  return resolvedDir
}

/** Fails clearly when the portable data directory cannot be written; never falls back to installed data. */
export function assertPortableDataDirectoryWritable(dataRoot: string): void {
  const probe = join(dataRoot, `.envharbor-write-probe-${process.pid}-${Date.now()}`)
  try {
    mkdirSync(dataRoot, { recursive: true })
    writeFileSync(probe, '', { flag: 'wx' })
    rmSync(probe, { force: true })
  } catch {
    try {
      rmSync(probe, { force: true })
    } catch {
      // The probe path is reported below; a cleanup failure must not mask it.
    }
    throw new Error(
      `ZIP portable data directory is not writable: ${dataRoot}. ` +
        'Refusing to fall back to installed data. Move the extracted folder to a writable location, or remove the portable marker beside EnvHarbor.exe to run as an installed build.'
    )
  }
}

/**
 * Resolves the effective Electron userData directory, keeping portable data beside PORTABLE_EXECUTABLE_DIR.
 */
export function resolveEffectiveUserDataPath(options: {
  appDataRoot: string
  community: boolean
  portableExecutableDir?: string
  executablePath?: string
  packaged?: boolean
  platform?: NodeJS.Platform
  env?: NodeJS.ProcessEnv
}): string {
  if (options.community) {
    const zipDir = resolveZipPortableExecutableDir({
      executablePath: options.executablePath ?? '',
      community: true,
      packaged: options.packaged,
      platform: options.platform,
      env: options.env
    })
    if (zipDir) return resolveRuntimeDataRoot(zipDir, true)
  }
  const portableDir = options.portableExecutableDir?.trim()
  if (portableDir) {
    return resolveRuntimeDataRoot(portableDir, options.community)
  }
  return resolveUserDataPath(options.appDataRoot, options.community)
}

/**
 * Resolves the runtime data root (runtime binaries, services, plugin data).
 */
export function resolveRuntimeDataRoot(baseDir: string, community: boolean): string {
  return join(baseDir, runtimeDataDirectoryName(community))
}

export interface RuntimeRootOptions {
  baseDir: string
  community: boolean
  packaged: boolean
  env?: NodeJS.ProcessEnv
  executablePath?: string
  platform?: NodeJS.Platform
}

export interface SmokeFixtureLayout {
  fixtureRoot: string
  dataRoot: string
  userData: string
  sessionData: string
  logs: string
  resultPath?: string
}

function isWithin(
  pathApi: typeof win32 | typeof posix,
  candidate: string,
  parent: string,
  strict = false
): boolean {
  const rel = pathApi.relative(parent, candidate)
  if (rel === '') return !strict
  return rel !== '..' && !rel.startsWith(`..${pathApi.sep}`) && !pathApi.isAbsolute(rel)
}

function resolveCanonicalWithAncestor(
  pathApi: typeof win32 | typeof posix,
  target: string
): string {
  const resolved = pathApi.resolve(target)
  const trailing: string[] = []
  let current = resolved
  while (!existsSync(current)) {
    const parent = pathApi.dirname(current)
    if (parent === current) {
      throw new Error(`No existing ancestor found for path: ${target}`)
    }
    trailing.unshift(pathApi.basename(current))
    current = parent
  }
  const realAncestor = pathApi.resolve(realpathSync(current))
  return trailing.length ? pathApi.join(realAncestor, ...trailing) : realAncestor
}

function isFilesystemRoot(pathApi: typeof win32 | typeof posix, target: string): boolean {
  const resolved = pathApi.resolve(target)
  return pathApi.parse(resolved).root === resolved
}

export function validateSmokeFixtureLayout(input: {
  fixtureRoot: string
  dataRoot: string
  resultPath?: string
  env?: NodeJS.ProcessEnv
  platform?: NodeJS.Platform
  skipFilesystemChecks?: boolean
}): SmokeFixtureLayout {
  const env = input.env ?? process.env
  const isWin =
    input.platform !== undefined
      ? input.platform === 'win32'
      : input.fixtureRoot.includes('\\') || /^[A-Za-z]:/.test(input.fixtureRoot)
  const pathApi = isWin ? win32 : posix

  if (!input.fixtureRoot || !input.dataRoot) {
    throw new Error('Smoke fixture root and data root must be configured.')
  }
  if (!pathApi.isAbsolute(input.fixtureRoot) || !pathApi.isAbsolute(input.dataRoot)) {
    throw new Error('Smoke data root must be an absolute path inside an owned fixture.')
  }
  const fixtureRoot = pathApi.resolve(input.fixtureRoot)
  const dataRoot = pathApi.resolve(input.dataRoot)
  if (isFilesystemRoot(pathApi, fixtureRoot)) {
    throw new Error('Smoke fixture root must not be a filesystem root.')
  }
  if (!isWithin(pathApi, dataRoot, fixtureRoot, true)) {
    throw new Error('Smoke data root must be a strict child of its fixture root.')
  }

  const userData = pathApi.join(fixtureRoot, 'electron-user-data')
  const sessionData = pathApi.join(fixtureRoot, 'electron-session-data')
  const logs = pathApi.join(fixtureRoot, 'logs')
  const resultPath = input.resultPath ? pathApi.resolve(input.resultPath) : undefined

  if (resultPath && (!pathApi.isAbsolute(resultPath) || !isWithin(pathApi, resultPath, fixtureRoot, true))) {
    throw new Error('Smoke result path must be a strict child of its fixture root.')
  }

  const officialNames = new Set([
    'flyenv-data',
    'phpwebstudy-data',
    'flyenv',
    'phpwebstudy',
    'envharbor-community',
    'envharbor-community-data',
    'envharbor',
    'envforge-community',
    'envforge-community-data',
    'envforge'
  ])
  if (officialNames.has(pathApi.basename(dataRoot).toLowerCase())) {
    throw new Error('Smoke data root collides with a protected official, legacy, or community normal root.')
  }
  const protectedRoots = [
    ...(env.FLYENV_OFFICIAL_DATA_ROOT ? [env.FLYENV_OFFICIAL_DATA_ROOT] : []),
    ...(env.PHPWEBSTUDY_DATA_ROOT ? [env.PHPWEBSTUDY_DATA_ROOT] : []),
    ...(env[COMMUNITY_DATA_ROOT_ENV] ? [env[COMMUNITY_DATA_ROOT_ENV] as string] : []),
    ...(env[LEGACY_COMMUNITY_DATA_ROOT_ENV]
      ? [env[LEGACY_COMMUNITY_DATA_ROOT_ENV] as string]
      : [])
  ].map((p) => pathApi.resolve(p))
  for (const protectedRoot of protectedRoots) {
    if (isWithin(pathApi, dataRoot, protectedRoot) || isWithin(pathApi, protectedRoot, dataRoot)) {
      throw new Error('Smoke data root overlaps a protected official, legacy, or community root.')
    }
    if (isWithin(pathApi, fixtureRoot, protectedRoot) || isWithin(pathApi, protectedRoot, fixtureRoot)) {
      throw new Error('Smoke fixture root overlaps a protected official, legacy, or community root.')
    }
  }

  if (!input.skipFilesystemChecks) {
    if (!existsSync(fixtureRoot) || !statSync(fixtureRoot).isDirectory()) {
      throw new Error('Smoke fixture root does not exist or is not a directory.')
    }
    const realFixtureRoot = pathApi.resolve(realpathSync(fixtureRoot))
    if (isFilesystemRoot(pathApi, realFixtureRoot)) {
      throw new Error('Smoke fixture root resolves to a filesystem root.')
    }
    const marker = pathApi.join(fixtureRoot, '.flyenv-smoke-root')
    if (!existsSync(marker)) {
      throw new Error('Smoke fixture ownership marker is missing.')
    }
    const markerLstat = lstatSync(marker)
    if (markerLstat.isSymbolicLink() || !markerLstat.isFile()) {
      throw new Error('Smoke fixture ownership marker must be a regular file, not a symlink.')
    }
    const realMarker = pathApi.resolve(realpathSync(marker))
    if (!isWithin(pathApi, realMarker, realFixtureRoot, true)) {
      throw new Error('Smoke fixture ownership marker resolves outside the fixture root.')
    }
    let parsedMarker: { owner?: unknown; nonce?: unknown }
    try {
      parsedMarker = JSON.parse(readFileSync(realMarker, 'utf8'))
    } catch {
      throw new Error('Smoke fixture ownership marker is malformed JSON.')
    }
    if (parsedMarker?.owner !== SMOKE_MARKER_OWNER) {
      throw new Error('Smoke fixture ownership marker has invalid owner.')
    }
    if (typeof parsedMarker?.nonce !== 'string' || parsedMarker.nonce.length === 0) {
      throw new Error('Smoke fixture ownership marker is missing nonce.')
    }
    if (env.FLYENV_SMOKE_NONCE && parsedMarker.nonce !== env.FLYENV_SMOKE_NONCE) {
      throw new Error('Smoke fixture ownership marker nonce mismatch.')
    }

    const targets: Array<[string, string]> = [
      ['dataRoot', dataRoot],
      ['userData', userData],
      ['sessionData', sessionData],
      ['logs', logs],
      ...(resultPath ? [['resultPath', resultPath] as [string, string]] : [])
    ]
    for (const [label, target] of targets) {
      const canonical = resolveCanonicalWithAncestor(pathApi, target)
      if (!isWithin(pathApi, canonical, realFixtureRoot, true)) {
        throw new Error(`Smoke ${label} resolves outside the owned fixture: ${canonical}`)
      }
    }
  }

  return { fixtureRoot, dataRoot, userData, sessionData, logs, resultPath }
}

function validateSmokeRoot(root: string, env: NodeJS.ProcessEnv, windows: boolean): string {
  const layout = validateSmokeFixtureLayout({
    fixtureRoot: env.FLYENV_SMOKE_ROOT ?? '',
    dataRoot: root,
    resultPath: env.FLYENV_PLUGIN_SMOKE_RESULT,
    env,
    platform: windows ? 'win32' : 'linux'
  })
  return layout.dataRoot
}

export function resolveRuntimeRoot({
  baseDir,
  community,
  packaged,
  env = process.env,
  executablePath,
  platform
}: RuntimeRootOptions): string {
  const pathApi = baseDir.includes('\\') || /^[A-Za-z]:/.test(baseDir) ? win32 : undefined
  const normalize = (value: string) => (pathApi ? pathApi.resolve(value) : posix.resolve(value))
  const officialRoot = normalize(join(baseDir, OFFICIAL_RUNTIME_DATA_DIR))
  const communityOverride = community ? resolveCommunityDataRootOverride(env) : undefined
  const smokeAdmitted = admitsPluginRuntimeSmoke({ isPackaged: packaged, smoke: env.FLYENV_PLUGIN_SMOKE })
  if (smokeAdmitted) {
    if (!env.FLYENV_DATA_ROOT) throw new Error('Smoke data root is empty.')
    return validateSmokeRoot(env.FLYENV_DATA_ROOT, env, Boolean(pathApi))
  }

  if (community) {
    const zipDir = resolveZipPortableExecutableDir({
      executablePath: executablePath ?? '',
      community: true,
      packaged,
      platform,
      env
    })
    if (zipDir) return normalize(resolveRuntimeDataRoot(zipDir, true))
    const portableDir = packaged ? env.PORTABLE_EXECUTABLE_DIR?.trim() : undefined
    if (portableDir) {
      return normalize(resolveRuntimeDataRoot(portableDir, true))
    }
    const selected = packaged && communityOverride
      ? normalize(communityOverride)
      : normalize(resolveRuntimeDataRoot(baseDir, true))
    if (packaged && communityOverride && selected.toLowerCase() === officialRoot.toLowerCase()) {
      throw new Error('Community runtime data root must not resolve to the official runtime root.')
    }
    return selected
  }

  if (!packaged && env.FLYENV_DATA_ROOT) return normalize(env.FLYENV_DATA_ROOT)
  return normalize(resolveRuntimeDataRoot(baseDir, false))
}
