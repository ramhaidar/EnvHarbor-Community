import { createHash, randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'
import { promises as fs, type Dirent } from 'node:fs'
import { tmpdir } from 'node:os'
import { Readable } from 'node:stream'
import type axios from 'axios'
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv-provider.js'
import { getAxiosProxy } from '../../fork/util/Axios'
import {
  FLYENV_PLUGIN_ARCHITECTURES,
  findPluginCatalogConflicts,
  isPluginApiSupported,
  validatePluginCatalog,
  validatePluginManifest,
  type FlyEnvPluginCatalog,
  type FlyEnvPluginCatalogItem,
  type FlyEnvPluginI18nText,
  type FlyEnvPluginManifest
} from '@shared/plugin/PluginManifest'
import {
  classifyPluginSourceError,
  sanitizePluginSourceDetail,
  type PluginSourceStatus
} from '@shared/plugin/PluginSourceStatus'
import { verifyLicenseCode } from '@shared/license'
import { admitsPluginRuntimeSmoke } from './SmokeAdmissionPolicy'
import {
  OFFICIAL_PLUGIN_REGISTRY_URLS,
  assertCommunityCatalogEntryInstallable,
  canInstallFromPluginSource,
  classifyPluginSource,
  normalizePluginSourceUrl,
  type PluginSourceKind
} from './PluginSourcePolicy'

const PLUGIN_STATE_VERSION = 2

const require = createRequire(import.meta.url)
const MAX_PLUGIN_ARCHIVE_BYTES = 250 * 1024 * 1024
const MAX_PLUGIN_UNPACKED_BYTES = 1024 * 1024 * 1024
const MAX_PLUGIN_FILES = 10_000
const sevenZip = require('7zip-min-electron') as {
  list(
    path: string,
    callback: (error: Error | null, result?: Array<{ name?: string; size?: string }>) => void
  ): void
  unpack(path: string, destination: string, callback: (error?: Error | null) => void): void
}

type PluginState = {
  enabled: boolean
  activeVersion?: string
  source?: string
  sourceUrl?: string
  pendingDelete?: string[]
  installToken?: string
}

type PluginStateFile = {
  version: number
  plugins: Record<string, PluginState>
  sources: string[]
}

export type FlyEnvPluginRecord = {
  manifest: FlyEnvPluginManifest
  rootPath: string
  renderEntry?: string
  forkEntry?: string
  development: boolean
  installGeneration?: string
  enabled: boolean
  source?: string
}

export type { ForkPluginSnapshot } from '@shared/plugin/PluginRuntime'
import type { ForkPluginSnapshot } from '@shared/plugin/PluginRuntime'
import type { PluginMCPRegistration } from '@shared/mcpRuntimeCatalog'

/** A catalog entry as delivered to the renderer, tagged with its registry. */
export type PluginCatalogEntry = FlyEnvPluginCatalogItem & {
  source: string
  sourceUrl: string
  official: boolean
  installed: string | null
  enabled: boolean
  compatible: boolean
  conflict: boolean
}

export type InstalledPlugin = {
  id: string
  name: string
  version: string
  description?: FlyEnvPluginI18nText
  author?: string
  module: FlyEnvPluginManifest['module']
  enabled: boolean
  source?: string
  development: boolean
}

type PluginSecretProtection = {
  encrypt(text: string): Promise<string>
  decrypt(data: string): Promise<string>
}

export type PluginManagerOptions = {
  pluginsRoot?: string
  statePath?: string
  fetchImpl?: typeof fetch
  stopPluginServices?: (moduleId: string) => Promise<{ stopped: true }>
  recoverPluginRuntime?: (moduleId: string) => Promise<void>
  licenseCheck?: () => Promise<boolean>
  secretProtect?:
    | PluginSecretProtection
    | (() => PluginSecretProtection | undefined | Promise<PluginSecretProtection | undefined>)
  /** Explicit official registry allowlist for tests. Replaces the fixed default list. */
  officialRegistryUrls?: readonly string[]
  /** Authoritative Electron packaging state; unknown defaults to packaged. */
  isPackaged?: boolean
  /** Permit HTTP only for an explicitly admitted loopback smoke fixture. */
  allowLoopbackSmokeTransport?: boolean
  smokeFixtureRegistryUrl?: string
  disableOfficialCatalogForSmoke?: boolean
}

export type PluginCatalogInstallInput = {
  id?: string
  version?: string
  apiVersion?: number
  url: string
  sha256?: string
  source?: string
}

export type ResolvedPluginCatalogInstall = {
  id: string
  version: string
  apiVersion?: number
  url: string
  sha256: string
  sourceUrl: string
  sourceKind: PluginSourceKind
}

function detectPackagedBuild(): boolean {
  try {
    const electron = require('electron') as { app?: { isPackaged?: boolean } }
    return electron?.app?.isPackaged !== false
  } catch {
    return true
  }
}

function isLoopbackHostname(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === '[::1]'
  )
}

export type PluginDiagnostic = {
  id?: string
  path?: string
  message: string
}

function resolveEntry(rootPath: string, entry?: string) {
  if (!entry) return undefined
  const target = resolve(rootPath, entry)
  const rel = relative(rootPath, target)
  if (rel.startsWith('..') || resolve(rootPath, rel) !== target) {
    throw new Error(`Plugin entry escapes plugin directory: ${entry}`)
  }
  return target
}

async function isDirectory(path: string) {
  try {
    return (await fs.stat(path)).isDirectory()
  } catch {
    return false
  }
}

function callbackPromise<T>(fn: (callback: (error: Error | null, result?: T) => void) => void) {
  return new Promise<T>((resolvePromise, reject) =>
    fn((error, result) => (error ? reject(error) : resolvePromise(result as T)))
  )
}

const MAX_PLUGIN_REDIRECTS = 5

function validateFetchUrl(value: string, allowLoopbackHttp: boolean) {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('Plugin redirect URL is invalid')
  }
  if (url.username || url.password) throw new Error('Plugin redirect URL must not contain credentials')
  if (url.protocol === 'https:') return url
  if (allowLoopbackHttp && url.protocol === 'http:' && isLoopbackHostname(url.hostname)) return url
  throw new Error('Plugin redirect must use HTTPS')
}

export function createProxiedPluginFetch(
  packagedBuild = detectPackagedBuild(),
  request?: typeof axios,
  allowLoopbackHttp = false
): typeof fetch {
  let requestImpl = request
  return async (input, init) => {
    let url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const signal = init?.signal
    const seen = new Set<string>()
    for (let redirects = 0; ; redirects += 1) {
      if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError')
      const parsed = validateFetchUrl(url, !packagedBuild && allowLoopbackHttp)
      if (seen.has(parsed.href)) throw new Error('Plugin redirect loop detected')
      seen.add(parsed.href)
      requestImpl ??= (await import('axios')).default
      const response = await requestImpl({
        method: 'get', url: parsed.href, proxy: getAxiosProxy(), responseType: 'stream',
        validateStatus: () => true, maxRedirects: 0, signal: signal ?? undefined
      })
      const location = response.headers?.location
      if (response.status >= 300 && response.status < 400 && location) {
        const stream = response.data as Readable
        stream.destroy()
        if (redirects >= MAX_PLUGIN_REDIRECTS) throw new Error('Plugin redirect limit exceeded')
        let next: URL
        try {
          next = new URL(String(location), parsed)
        } catch {
          throw new Error('Plugin redirect URL is invalid')
        }
        url = validateFetchUrl(next.href, !packagedBuild && allowLoopbackHttp).href
        continue
      }
      const rawHeaders: Record<string, unknown> =
        typeof response.headers?.toJSON === 'function'
          ? (response.headers.toJSON() as Record<string, unknown>)
          : (response.headers as unknown as Record<string, unknown>)
      const headers = new Headers()
      for (const [key, value] of Object.entries(rawHeaders ?? {})) {
        if (value === undefined || value === null) continue
        headers.set(key, Array.isArray(value) ? value.join(', ') : String(value))
      }
      return new Response(Readable.toWeb(response.data as Readable) as unknown as BodyInit, {
        status: response.status, statusText: response.statusText, headers
      })
    }
  }
}

export class PluginManager {
  private plugins = new Map<string, FlyEnvPluginRecord>()
  private moduleToPlugin = new Map<string, FlyEnvPluginRecord>()
  private state: PluginStateFile = { version: PLUGIN_STATE_VERSION, plugins: {}, sources: [] }
  private readonly rootOverride?: string
  private readonly stateOverride?: string
  private readonly fetchImpl: typeof fetch
  private readonly stopPluginServices?: (moduleId: string) => Promise<{ stopped: true }>
  private readonly recoverPluginRuntime?: PluginManagerOptions['recoverPluginRuntime']
  private readonly licenseCheck: () => Promise<boolean>
  private readonly secretProtect?: PluginManagerOptions['secretProtect']
  private readonly officialRegistryUrlsOverride?: readonly string[]
  private readonly packagedBuild: boolean
  private readonly allowLoopbackSmokeTransport: boolean
  private readonly smokeFixtureRegistryUrl?: string
  private readonly disableOfficialCatalogForSmoke: boolean
  private readonly operations = new Map<string, Promise<unknown>>()
  private operationTail: Promise<void> = Promise.resolve()
  private stateLoaded = false
  private stateRead?: Promise<void>
  private stateError?: Error
  private savedState?: PluginStateFile
  private diagnostics: PluginDiagnostic[] = []
  private hasRefreshed = false
  private legacyState = false
  private stateDirty = false
  private readonly runtimeGenerations = new Map<
    string,
    { fingerprint: string; generation: string }
  >()

  constructor(options: PluginManagerOptions = {}) {
    this.rootOverride = options.pluginsRoot
    this.stateOverride = options.statePath
    this.packagedBuild = options.isPackaged ?? detectPackagedBuild()
    const smokeAdmitted = admitsPluginRuntimeSmoke({ isPackaged: this.packagedBuild, smoke: process.env.FLYENV_PLUGIN_SMOKE })
    this.allowLoopbackSmokeTransport = !this.packagedBuild && options.allowLoopbackSmokeTransport === true
    this.smokeFixtureRegistryUrl = smokeAdmitted && this.allowLoopbackSmokeTransport ? options.smokeFixtureRegistryUrl : undefined
    this.disableOfficialCatalogForSmoke = smokeAdmitted && this.allowLoopbackSmokeTransport && options.disableOfficialCatalogForSmoke === true
    this.fetchImpl = options.fetchImpl ?? createProxiedPluginFetch(this.packagedBuild, undefined, this.allowLoopbackSmokeTransport)
    this.stopPluginServices = options.stopPluginServices
    this.recoverPluginRuntime = options.recoverPluginRuntime
    this.licenseCheck = options.licenseCheck ?? (() => verifyLicenseCode(global.Server.Licenses))
    this.secretProtect = options.secretProtect
    this.officialRegistryUrlsOverride = options.officialRegistryUrls
  }

  private officialRegistryUrls(): readonly string[] {
    if (this.officialRegistryUrlsOverride) return this.officialRegistryUrlsOverride
    const urls = [...OFFICIAL_PLUGIN_REGISTRY_URLS]
    const override = process.env.FLYENV_PLUGIN_REGISTRY_URL?.trim()
    if (this.smokeAdmitted() && override && !urls.includes(override) && !this.allowLoopbackSmokeTransport) urls.unshift(override)
    return urls
  }

  private primaryOfficialRegistryUrl(): string {
    if (this.officialRegistryUrlsOverride?.length) return this.officialRegistryUrlsOverride[0]
    const override = process.env.FLYENV_PLUGIN_REGISTRY_URL?.trim()
    if (this.smokeAdmitted() && override && !this.allowLoopbackSmokeTransport) return override
    return OFFICIAL_PLUGIN_REGISTRY_URLS[0]
  }

  private smokeAdmitted(): boolean {
    return admitsPluginRuntimeSmoke({ isPackaged: this.packagedBuild, smoke: process.env.FLYENV_PLUGIN_SMOKE })
  }

  private isOfficialRegistry(url: string): boolean {
    if (this.smokeAdmitted() && this.smokeFixtureRegistryUrl === url) return false
    if (!this.packagedBuild && this.officialRegistryUrlsOverride?.includes(url)) return true
    return classifyPluginSource(url, this.officialRegistryUrls()) === 'official'
  }

  /**
   * Registry and artifact transport policy: HTTPS everywhere, except loopback
   * HTTP fixtures while running from an unpackaged development/test build.
   */
  private assertSourceTransport(url: string, kind: 'registry' | 'artifact') {
    const parsed = validateFetchUrl(url, this.allowLoopbackSmokeTransport)
    if (parsed.protocol === 'https:') return
    if (parsed.protocol === 'http:' && this.allowLoopbackSmokeTransport && isLoopbackHostname(parsed.hostname)) return
    throw new Error(kind === 'registry' ? 'Plugin sources must use HTTPS' : 'Plugin artifact URLs must use HTTPS')
  }

  get pluginsRoot() {
    return this.rootOverride ?? join(dirname(global.Server.BaseDir!), 'plugins')
  }

  get statePath() {
    return this.stateOverride ?? join(dirname(this.pluginsRoot), 'plugins.json')
  }

  private readState(): Promise<void> {
    if (this.stateRead) return this.stateRead
    const reading = this.readStateFile()
      .then(() => {
        this.stateError = undefined
      })
      .catch((error) => {
        this.stateError = new Error(
          `Cannot read plugin installation records (${this.statePath}): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error }
        )
        throw this.stateError
      })
      .finally(() => {
        if (this.stateRead === reading) this.stateRead = undefined
      })
    this.stateRead = reading
    return reading
  }

  private async readStateFile() {
    let raw: string | undefined
    try {
      raw = await fs.readFile(this.statePath, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      const entries: Dirent[] = await fs
        .readdir(this.pluginsRoot, { withFileTypes: true })
        .catch((error) => {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
          throw error
        })
      if (entries.some((entry) => entry.isDirectory() && !entry.name.startsWith('.'))) {
        throw new Error('Plugin installation records are missing while plugin files still exist')
      }
    }
    const value =
      raw === undefined
        ? { version: PLUGIN_STATE_VERSION, plugins: {}, sources: [] }
        : JSON.parse(raw)
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      ![1, PLUGIN_STATE_VERSION].includes(value.version) ||
      !value.plugins ||
      typeof value.plugins !== 'object' ||
      Array.isArray(value.plugins) ||
      (value.sources !== undefined &&
        (!Array.isArray(value.sources) ||
          value.sources.some((item: unknown) => typeof item !== 'string')))
    ) {
      throw new Error('Invalid plugin installation records')
    }
    // Commit only a successful read; an unreadable registry is never an empty installation.
    const state: PluginStateFile = {
      version: value.version,
      plugins: value.plugins,
      sources: value.sources ?? []
    }
    this.legacyState = state.version === 1
    this.state = state
    this.savedState = structuredClone(state)
    this.installSecret = undefined
    this.stateLoaded = true
  }

  private assertStateReadable() {
    if (this.stateError) throw this.stateError
  }

  private async ensureStateLoaded() {
    this.assertStateReadable()
    if (!this.stateLoaded) await this.readState()
  }

  private async writeState() {
    this.assertStateReadable()
    if (!this.stateLoaded) throw new Error('Plugin installation records have not been loaded')
    const temporary = `${this.statePath}.${randomUUID()}.tmp`
    try {
      await fs.mkdir(dirname(this.statePath), { recursive: true })
      const file = await fs.open(temporary, 'wx')
      try {
        await file.writeFile(JSON.stringify(this.state, null, 2))
        await file.sync()
      } finally {
        await file.close()
      }
      await fs.rename(temporary, this.statePath)
      this.savedState = structuredClone(this.state)
    } catch (error) {
      // A rejected write must not leak an uncommitted edit into the next operation.
      this.state = structuredClone(this.savedState!)
      this.legacyState = this.state.version === 1
      throw error
    } finally {
      await fs.rm(temporary, { force: true }).catch(() => {})
    }
  }

  private async cleanupPendingDeletes() {
    let changed = false
    for (const [id, state] of Object.entries(this.state.plugins)) {
      if (!state.pendingDelete?.length) continue
      const remaining: string[] = []
      for (const path of state.pendingDelete) {
        try {
          await fs.rm(path, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 })
        } catch {
          remaining.push(path)
        }
      }
      if (remaining.length) state.pendingDelete = remaining
      else {
        delete state.pendingDelete
        if (!state.activeVersion && !state.source) delete this.state.plugins[id]
      }
      changed = true
    }
    if (changed) await this.writeState()
  }

  getDiagnostics() {
    return [...this.diagnostics]
  }

  getSafeDiagnostics(): Array<{ pluginId: string; reason: string }> {
    return this.diagnostics.map(({ id, message }) => ({
      pluginId: id ?? 'unknown-plugin',
      reason: /reinstall/i.test(message)
        ? 'This legacy plugin needs to be reinstalled from the Plugin Market.'
        : 'This plugin could not be loaded safely.'
    }))
  }

  get hasLoadError() {
    return !!this.stateError
  }

  private runSerialized<T>(id: string, operation: () => Promise<T>) {
    const existing = this.operations.get(id)
    if (existing) return existing as Promise<T>
    const task = this.operationTail.then(operation).finally(() => {
      if (this.operations.get(id) === task) this.operations.delete(id)
    })
    this.operations.set(id, task)
    this.operationTail = task.then(
      () => undefined,
      () => undefined
    )
    return task
  }

  async refresh() {
    return this.runSerialized('__refresh__', async () => {
      await this.readState()
      try {
        return await this.refreshLoaded()
      } catch (error) {
        this.stateError = error instanceof Error ? error : new Error(String(error))
        throw this.stateError
      }
    })
  }

  private async refreshLoaded() {
    this.diagnostics = []
    if ((globalThis as any).Server?.DataDirectoryReady === false) {
      throw new Error(
        'FlyEnv data directory is unavailable; plugin installation records were preserved'
      )
    }
    // Token verification must never replace a missing/decryption-failed authority.
    // This is a shared prerequisite, rather than an independently invalid plugin.
    // Development mode (FLYENV_PLUGIN_PATH) loads only the development plugin and
    // bypasses install-token verification entirely, so the shared data
    // directory's install secret — possibly encrypted by a differently-signed
    // build — must not brick the dev instance.
    const developmentMode = !!process.env.FLYENV_PLUGIN_PATH
    if (
      !developmentMode &&
      Object.values(this.state.plugins).some((plugin) => plugin.installToken)
    ) {
      await this.getInstallSecret()
    }
    if (!this.hasRefreshed) {
      await this.cleanupPendingDeletes().catch((error) =>
        this.recordDiagnostic(this.statePath, error)
      )
    }
    const records: FlyEnvPluginRecord[] = []
    const developmentPath = process.env.FLYENV_PLUGIN_PATH
    if (developmentPath) {
      records.push(await this.loadPlugin(resolve(developmentPath), true, 'development'))
    } else {
      await fs.mkdir(this.pluginsRoot, { recursive: true })
      const entries = await fs.readdir(this.pluginsRoot, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue
        const rootPath = join(this.pluginsRoot, entry.name)
        try {
          const directManifest = join(rootPath, 'plugin.json')
          if (
            await fs
              .stat(directManifest)
              .then(() => true)
              .catch(() => false)
          ) {
            try {
              records.push(await this.loadPlugin(rootPath, false))
            } catch (error) {
              this.recordDiagnostic(rootPath, error)
            }
            continue
          }
          const versions = await fs.readdir(rootPath, { withFileTypes: true })
          for (const version of versions) {
            if (
              !version.isDirectory() ||
              version.name.startsWith('.') ||
              version.name.includes('.backup-') ||
              version.name.includes('.pending-delete-')
            )
              continue
            try {
              records.push(await this.loadPlugin(join(rootPath, version.name), false))
            } catch (error) {
              this.recordDiagnostic(join(rootPath, version.name), error)
            }
          }
        } catch (error) {
          this.recordDiagnostic(rootPath, error)
        }
      }
    }

    const selected = new Map<string, FlyEnvPluginRecord>()
    for (const record of records) {
      const state = this.state.plugins[record.manifest.id]
      const current = selected.get(record.manifest.id)
      if (state?.activeVersion && state.activeVersion !== record.manifest.version) {
        const hasActive = records.some(
          (candidate) =>
            candidate.manifest.id === record.manifest.id &&
            candidate.manifest.version === state.activeVersion
        )
        if (hasActive) continue
        if (!current) {
          this.recordDiagnostic(
            record.rootPath,
            new Error(`Active plugin version is unavailable: ${state.activeVersion}`),
            record.manifest.id
          )
        }
      }
      if (
        !current ||
        state?.activeVersion === record.manifest.version ||
        (!state?.activeVersion &&
          record.manifest.version.localeCompare(current.manifest.version, undefined, {
            numeric: true
          }) > 0)
      ) {
        selected.set(record.manifest.id, {
          ...record,
          enabled: record.development ? true : state?.enabled !== false,
          source: record.development ? 'development' : state?.source
        })
      }
    }

    this.plugins.clear()
    this.moduleToPlugin.clear()
    for (const record of selected.values()) {
      if (!record.development) {
        try {
          await this.assertScannedPluginAllowed(record)
        } catch (error) {
          this.recordDiagnostic(record.rootPath, error, record.manifest.id)
          continue
        }
      }
      const moduleId = record.manifest.module.typeFlag
      if (this.plugins.has(record.manifest.id)) {
        this.recordDiagnostic(
          record.rootPath,
          new Error(`Duplicate plugin id: ${record.manifest.id}`),
          record.manifest.id
        )
        continue
      }
      if (this.moduleToPlugin.has(moduleId)) {
        this.recordDiagnostic(
          record.rootPath,
          new Error(`Duplicate plugin module: ${moduleId}`),
          record.manifest.id
        )
        continue
      }
      try {
        this.assertToolNamesAvailable(record.manifest)
        if (record.manifest.runtime && record.forkEntry) {
          const stat = await fs.stat(record.forkEntry)
          const fingerprint = JSON.stringify([
            record.rootPath,
            record.manifest,
            record.enabled,
            stat.dev,
            stat.ino,
            stat.mtimeMs,
            stat.size
          ])
          let identity = this.runtimeGenerations.get(record.manifest.id)
          if (identity?.fingerprint !== fingerprint) {
            identity = { fingerprint, generation: randomUUID() }
            this.runtimeGenerations.set(record.manifest.id, identity)
          }
          record.installGeneration = identity.generation
        }
      } catch (error) {
        this.recordDiagnostic(record.rootPath, error, record.manifest.id)
        continue
      }
      this.plugins.set(record.manifest.id, record)
      this.moduleToPlugin.set(moduleId, record)
    }
    if (this.stateDirty) {
      if (
        Object.values(this.state.plugins).every((plugin) =>
          plugin.activeVersion ? !!plugin.installToken : true
        )
      ) {
        this.state.version = PLUGIN_STATE_VERSION
        this.legacyState = false
      }
      await this.writeState()
      this.stateDirty = false
    }
    this.hasRefreshed = true
    return this.listInstalled()
  }

  /**
   * Scan-time guard: require a matching local install record, or migrate a
   * version 1 record with an active license. This prevents an ordinary copy
   * of plugin files from activating without a corresponding local record.
   *
   * A record without an install token is only ever migrated through the
   * official legacy path, and only while an active license is available.
   * Everywhere else it stays disabled with its files and registry record
   * untouched; no secret is generated and no token is invented, so a
   * community-mode scan cannot silently trust pre-token state.
   */
  private async assertScannedPluginAllowed(record: FlyEnvPluginRecord) {
    const id = record.manifest.id
    const state = this.state.plugins[id]
    if (!state?.activeVersion) {
      throw new Error(`Plugin was not installed through the plugin manager: ${id}`)
    }
    if (state.installToken) {
      const manifestRaw = await fs.readFile(join(record.rootPath, 'plugin.json'), 'utf8')
      const token = await this.computeInstallToken(id, record.manifest.version, manifestRaw)
      if (state.installToken !== token) {
        throw new Error(`Plugin install record mismatch: ${id}`)
      }
      return
    }
    const licensed = this.legacyState && (await this.licenseCheck().catch(() => false))
    if (licensed) {
      const manifestRaw = await fs.readFile(join(record.rootPath, 'plugin.json'), 'utf8')
      state.installToken = await this.computeInstallToken(id, record.manifest.version, manifestRaw)
      this.stateDirty = true
      return
    }
    throw new Error(
      `Plugin \"${id}\" has a legacy install record without an install token. ` +
        'Reinstall it from a trusted community source, or migrate it with a valid FlyEnv license.'
    )
  }

  /**
   * Per-installation random secret used to bind install tokens to this FlyEnv
   * installation. Deliberately not derived from the machine id, which can
   * change. Stored outside both the plugins directory and plugins.json, so
   * copying those to another installation is not enough to forge tokens.
   *
   * When a `secretProtect` implementation is available (Electron safeStorage
   * in the app), the secret is stored encrypted with the OS account keychain:
   * copying even this file to another machine yields ciphertext that cannot
   * be decrypted there, and the scan guard rejects the copied plugins. A
   * missing or unreadable secret never skips token verification.
   */
  private installSecret?: string
  private async resolveSecretProtect(): Promise<PluginSecretProtection | undefined> {
    return typeof this.secretProtect === 'function' ? await this.secretProtect() : this.secretProtect
  }

  private async getInstallSecret() {
    if (this.installSecret) return this.installSecret
    const secretPath = join(dirname(this.statePath), '.plugin-install-secret')
    let existing = ''
    try {
      existing = (await fs.readFile(secretPath, 'utf8')).trim()
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    if (existing.startsWith('enc:')) {
      const protector = await this.resolveSecretProtect()
      if (!protector) {
        throw new Error('Plugin install secret cannot be decrypted on this installation')
      }
      try {
        const decrypted = await protector.decrypt(existing.slice(4))
        if (!decrypted.trim()) throw new Error('Decrypted plugin install secret is empty')
        this.installSecret = decrypted
        return decrypted
      } catch (error) {
        throw new Error(
          `Plugin install secret cannot be decrypted on this installation: ${(error as Error)?.message ?? error}`
        )
      }
    }
    if (existing) {
      this.installSecret = existing
      return existing
    }
    if (Object.values(this.state.plugins).some((plugin) => plugin.installToken)) {
      throw new Error(
        'Plugin install secret is missing; existing installation records were preserved'
      )
    }
    const created = randomUUID()
    await fs.mkdir(dirname(secretPath), { recursive: true })
    const protector = await this.resolveSecretProtect()
    const stored = protector ? `enc:${await protector.encrypt(created)}` : created
    await fs.writeFile(secretPath, stored, { mode: 0o600, flag: 'wx' })
    this.installSecret = created
    return created
  }

  private async computeInstallToken(id: string, version: string, manifestRaw: string) {
    const secret = await this.getInstallSecret()
    return createHash('sha256').update(`${secret}:${id}:${version}:${manifestRaw}`).digest('hex')
  }

  private recordDiagnostic(pluginPath: string, error: unknown, id?: string) {
    const message = error instanceof Error ? error.message : String(error)
    const stateId = Object.keys(this.state.plugins).find((pluginId) => {
      const pluginRoot = join(this.pluginsRoot, pluginId)
      return pluginPath === pluginRoot || pluginPath.startsWith(`${pluginRoot}/`) || pluginPath.startsWith(`${pluginRoot}\\`)
    })
    this.diagnostics.push({ id: id ?? stateId, path: pluginPath, message })
    console.warn('[PluginManager] ignore invalid plugin', pluginPath, message)
  }

  listInstalled(): InstalledPlugin[] {
    this.assertStateReadable()
    return [...this.plugins.values()].map((item) => ({
      id: item.manifest.id,
      name: item.manifest.name,
      version: item.manifest.version,
      description: item.manifest.description,
      author: item.manifest.author,
      module: item.manifest.module,
      enabled: item.enabled,
      source: item.source,
      development: item.development
    }))
  }

  list() {
    return this.listInstalled()
  }

  getForkSnapshot(): ForkPluginSnapshot {
    const result: ForkPluginSnapshot = {}
    for (const record of this.plugins.values()) {
      if (!record.enabled || !record.forkEntry) continue
      result[record.manifest.module.typeFlag] = {
        id: record.manifest.id,
        version: record.manifest.version,
        module: record.manifest.module.typeFlag,
        entry: record.forkEntry,
        ...(record.manifest.runtime
          ? {
              runtime: record.manifest.runtime,
              dataRoot: join(dirname(this.pluginsRoot), 'plugin-data', record.manifest.id),
              installGeneration: record.installGeneration,
              audit: record.manifest.mcp?.audit
            }
          : {})
      }
    }
    return result
  }

  getMCPRegistrations(): PluginMCPRegistration[] {
    return [...this.plugins.values()].flatMap((record) =>
      record.enabled && record.manifest.mcp && record.installGeneration
        ? [
            {
              pluginId: record.manifest.id,
              pluginName: record.manifest.name,
              moduleId: record.manifest.module.typeFlag,
              installGeneration: record.installGeneration,
              declaration: structuredClone(record.manifest.mcp)
            }
          ]
        : []
    )
  }

  async getRendererPlugins() {
    const result: Array<{
      id: string
      version: string
      module: FlyEnvPluginManifest['module']
      code: string
      css?: string
    }> = []
    for (const record of this.plugins.values()) {
      if (!record.enabled || !record.renderEntry) continue
      const code = await fs.readFile(record.renderEntry, 'utf8')
      const cssPath = join(dirname(record.renderEntry), 'style.css')
      let css: string | undefined
      try {
        css = await fs.readFile(cssPath, 'utf8')
      } catch {}
      result.push({
        id: record.manifest.id,
        version: record.manifest.version,
        module: record.manifest.module,
        code,
        css
      })
    }
    return result
  }

  setEnabled(id: string, enabled: boolean) {
    return this.runSerialized(id, async () => {
      await this.ensureStateLoaded()
      if (!this.plugins.has(id)) throw new Error(`Plugin not installed: ${id}`)
      const installed = this.plugins.get(id)!
      if (!enabled) {
        await this.stopPluginServices?.(this.plugins.get(id)!.manifest.module.typeFlag)
      }
      const state = this.state.plugins[id] ?? { enabled: true }
      state.enabled = enabled
      this.state.plugins[id] = state
      try {
        await this.writeState()
      } catch (error) {
        if (!enabled) return await this.failAfterRuntimeRecovery(installed, error)
        throw error
      }
      await this.refreshLoaded()
      return this.plugins.get(id)
    })
  }

  private async failAfterRuntimeRecovery(
    installed: FlyEnvPluginRecord,
    error: unknown
  ): Promise<never> {
    // The caller has confirmed exit and restored the previous durable state/files.
    // Reopening is lazy and never changes the failed operation into a success.
    try {
      if (installed.enabled) await this.recoverPluginRuntime?.(installed.manifest.module.typeFlag)
    } catch (recoveryError) {
      throw new AggregateError(
        [error, recoveryError],
        'Plugin change failed; runtime recovery also failed'
      )
    }
    throw error
  }

  async listSources() {
    await this.ensureStateLoaded()
    return this.state.sources.map((url) => ({ url, official: this.isOfficialRegistry(url) }))
  }

  async addSource(url: string) {
    this.assertSourceTransport(url, 'registry')
    return this.runSerialized(`source:add:${url}`, async () => {
      await this.ensureStateLoaded()
      if (!this.state.sources.includes(url)) this.state.sources.push(url)
      await this.writeState()
      return this.listSources()
    })
  }

  async removeSource(url: string) {
    return this.runSerialized(`source:remove:${url}`, async () => {
      await this.ensureStateLoaded()
      this.state.sources = this.state.sources.filter((item) => item !== url)
      await this.writeState()
      return this.listSources()
    })
  }

  private async loadCatalog(sourceUrl: string): Promise<FlyEnvPluginCatalog> {
    const response = await this.fetchImpl(sourceUrl, { signal: AbortSignal.timeout(60_000) })
    if (!response.ok) throw new Error(`Registry request failed: ${response.status}`)
    try {
      return validatePluginCatalog(await response.json())
    } catch (error) {
      // A parse or schema rejection is not a transport failure; label it so the
      // per-source status can say why the registry was refused.
      throw new Error(
        `Invalid plugin catalog: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error }
      )
    }
  }

  /** Monotonic id of the latest catalog attempt, used to keep status consistent. */
  private catalogGeneration = 0

  /**
   * One registry round for both the catalog and the per-source status.
   *
   * The status of a source is derived from the same request that produced its
   * entries: 'connected' only after a schema-validated response, 'failed' with a
   * classified, sanitized diagnostic otherwise. Nothing is persisted, and a
   * source removed while its request was in flight is dropped from both the
   * catalog and the status list so it cannot reappear.
   */
  async listCatalogReport(): Promise<{
    generation: number
    catalog: PluginCatalogEntry[]
    sources: PluginSourceStatus[]
  }> {
    const generation = ++this.catalogGeneration
    const configured: Array<{ url: string; official: boolean }> = []
    if (!this.disableOfficialCatalogForSmoke) {
      configured.push({ url: this.primaryOfficialRegistryUrl(), official: true })
    }
    if (this.smokeFixtureRegistryUrl) {
      configured.push({ url: this.smokeFixtureRegistryUrl, official: this.isOfficialRegistry(this.smokeFixtureRegistryUrl) })
    }
    for (const item of await this.listSources()) {
      if (!configured.some((entry) => entry.url === item.url)) {
        configured.push({ url: item.url, official: item.official })
      }
    }

    const catalogs: Array<{ catalog: FlyEnvPluginCatalog; source: string; official: boolean }> = []
    const statuses: PluginSourceStatus[] = []
    for (const entry of configured) {
      const checkedAt = Date.now()
      try {
        this.assertSourceTransport(entry.url, 'registry')
        const catalog = await this.loadCatalog(entry.url)
        catalogs.push({ catalog, source: entry.url, official: entry.official })
        statuses.push({
          url: entry.url,
          official: entry.official,
          state: 'connected',
          itemCount: 0,
          empty: catalog.plugins.length === 0,
          checkedAt
        })
      } catch (error) {
        statuses.push({
          url: entry.url,
          official: entry.official,
          state: 'failed',
          code: classifyPluginSourceError(error),
          detail: sanitizePluginSourceDetail(
            error instanceof Error ? error.message : String(error)
          ),
          checkedAt
        })
        console.warn(
          '[PluginManager] registry unavailable',
          entry.url,
          classifyPluginSourceError(error),
          sanitizePluginSourceDetail(error instanceof Error ? error.message : String(error))
        )
      }
    }

    // Sources removed while the round was running must not reappear, and the
    // catalog must not carry entries from a source that is no longer configured.
    const stillConfigured = new Set(
      configured
        .filter((entry) => entry.official || entry.url === this.smokeFixtureRegistryUrl)
        .map((entry) => entry.url)
    )
    for (const item of await this.listSources()) stillConfigured.add(item.url)
    const liveCatalogs = catalogs.filter((item) => stillConfigured.has(item.source))
    const liveStatuses = statuses.filter((item) => stillConfigured.has(item.url))

    const installed = new Map(this.listInstalled().map((item) => [item.id, item]))
    const platform = this.currentPlatform()
    const entries = liveCatalogs
      .flatMap(({ catalog, source, official }) =>
        catalog.plugins.flatMap((item) => {
          if (item.platforms?.length && !item.platforms.includes(platform)) return []
          const current = installed.get(item.id)
          return [
            {
              ...item,
              compatible: isPluginApiSupported(item.apiVersion),
              source,
              sourceUrl: source,
              official,
              installed: current?.version ?? null,
              enabled: current?.enabled ?? false
            }
          ]
        })
      )
      .sort(
        (left, right) => left.id.localeCompare(right.id) || left.source.localeCompare(right.source)
      )
    const conflicting = new Set(findPluginCatalogConflicts(entries).map((item) => item.id))
    const catalog = entries.map((entry) => ({ ...entry, conflict: conflicting.has(entry.id) }))

    const counts = new Map<string, number>()
    for (const entry of catalog) counts.set(entry.source, (counts.get(entry.source) ?? 0) + 1)
    for (const status of liveStatuses) {
      if (status.state === 'connected') {
        status.itemCount = counts.get(status.url) ?? 0
        status.empty = status.itemCount === 0
      }
    }

    return { generation, catalog, sources: liveStatuses }
  }

  async listCatalog(): Promise<PluginCatalogEntry[]> {
    const report = await this.listCatalogReport()
    return report.catalog
  }

  install(input: PluginCatalogInstallInput) {
    return this.runSerialized(input.id ?? input.url, () => this.installInternal(input))
  }

  /**
   * Resolve a renderer install request against its one selected registry.
   * Provenance is derived from the main-process official allowlist.
   */
  async resolveCatalogInstall(
    input: PluginCatalogInstallInput
  ): Promise<ResolvedPluginCatalogInstall> {
    await this.ensureStateLoaded()
    const id = input.id?.trim()
    if (!id) throw new Error('Plugin catalog installs require a plugin id')
    const sha256 = input.sha256?.trim()
    if (!sha256 || !/^[a-f0-9]{64}$/i.test(sha256))
      throw new Error('Plugin catalog installs require a SHA-256 checksum')

    if (!input.source || input.source.trim().toLowerCase() === 'official')
      throw new Error('Plugin install requires a valid selected source URL')
    this.assertSourceTransport(input.source, 'registry')
    const selectedIdentity = normalizePluginSourceUrl(input.source)
    if (!selectedIdentity) throw new Error('Plugin source URL is invalid')
    const officialUrls = this.officialRegistryUrls()
    const officialUrl = officialUrls.find((candidate) => {
      const identity = normalizePluginSourceUrl(candidate)
      if (!identity) return false
      const selected = new URL(selectedIdentity)
      const official = new URL(identity)
      return (
        official.protocol === selected.protocol &&
        official.origin === selected.origin &&
        official.pathname === selected.pathname
      )
    })
    const sourceUrl = (this.smokeAdmitted() && this.smokeFixtureRegistryUrl === input.source ? this.smokeFixtureRegistryUrl : undefined) ?? officialUrl ?? this.state.sources.find((candidate) => {
      const identity = normalizePluginSourceUrl(candidate)
      return identity === selectedIdentity
    })
    if (!sourceUrl) throw new Error('Plugin source is not registered or allowlisted')
    const sourceKind: PluginSourceKind = officialUrl ? 'official' : 'community'
    if (this.smokeAdmitted() && this.smokeFixtureRegistryUrl === sourceUrl) {
      if (!this.allowLoopbackSmokeTransport) throw new Error('Smoke fixture transport is not admitted')
      const catalog = await this.loadCatalog(sourceUrl)
      const fixture = catalog.plugins.find((candidate) => candidate.id === id)
      const fixtureArtifact = fixture?.artifact ?? fixture?.package
      if (!fixture || fixture.version !== input.version || fixtureArtifact?.url !== input.url || fixtureArtifact.sha256?.toLowerCase() !== sha256.toLowerCase()) throw new Error('Smoke fixture install details do not match the registered catalog')
      if (!fixture.license || !fixture.licenseUrl) throw new Error('Smoke fixture catalog entry requires valid license metadata')
      if (!fixtureArtifact.sha256) throw new Error('Plugin catalog installs require a SHA-256 checksum')
      return {
        id: fixture.id,
        version: fixture.version,
        apiVersion: fixture.apiVersion,
        url: fixtureArtifact.url,
        sha256: fixtureArtifact.sha256,
        sourceUrl,
        sourceKind: 'community'
      }
    }
    this.assertSourceTransport(sourceUrl, 'registry')
    const catalog = await this.loadCatalog(sourceUrl)
    const item = catalog.plugins.find((candidate) => candidate.id === id)
    if (!item) throw new Error(`Plugin catalog entry not found: ${id}`)
    const artifactOf = (candidate: FlyEnvPluginCatalogItem) => candidate.artifact ?? candidate.package
    const artifact = artifactOf(item)
    if (
      item.version !== input.version ||
      artifact?.url !== input.url ||
      artifact?.sha256?.toLowerCase() !== sha256.toLowerCase() ||
      (input.apiVersion !== undefined && item.apiVersion !== input.apiVersion)
    ) throw new Error('Plugin install details do not match the catalog entry')
    if (sourceKind === 'community') assertCommunityCatalogEntryInstallable(item)
    if (!artifact?.sha256) throw new Error('Plugin catalog installs require a SHA-256 checksum')
    this.assertSourceTransport(artifact.url, 'artifact')
    return {
      id: item.id,
      version: item.version,
      apiVersion: item.apiVersion,
      url: artifact.url,
      sha256: artifact.sha256,
      sourceUrl,
      sourceKind
    }
  }

  private async installInternal(input: PluginCatalogInstallInput) {
    let install: {
      id?: string
      version?: string
      apiVersion?: number
      url: string
      sha256?: string
      source?: string
      sourceUrl?: string
      catalogSourceKind?: PluginSourceKind
    }
    if (input.source) {
      const resolved = await this.resolveCatalogInstall(input)
      const hasValidOfficialLicense =
        resolved.sourceKind === 'official' ? await this.licenseCheck() : false
      if (!canInstallFromPluginSource(resolved.sourceKind, hasValidOfficialLicense)) {
        throw new Error('An active license is required to install or update plugins')
      }
      install = {
        id: resolved.id,
        version: resolved.version,
        apiVersion: resolved.apiVersion,
        url: resolved.url,
        sha256: resolved.sha256,
        source: resolved.sourceKind === 'official' ? 'official' : resolved.sourceUrl,
        sourceUrl: resolved.sourceUrl,
        catalogSourceKind: resolved.sourceKind
      }
    } else {
      if (this.packagedBuild)
        throw new Error('Direct plugin URL installs are not allowed in packaged builds')
      this.assertSourceUrl(input.url)
      if (!(await this.licenseCheck())) {
        throw new Error('An active license is required to install or update plugins')
      }
      install = { ...input }
    }
    if (!isPluginApiSupported(install.apiVersion))
      throw new Error('Update FlyEnv to install this plugin')
    if (install.catalogSourceKind && !install.sha256)
      throw new Error('Plugin catalog installs require a SHA-256 checksum')
    await this.ensureStateLoaded()
    await fs.mkdir(this.pluginsRoot, { recursive: true })
    const temporary = join(tmpdir(), `flyenv-plugin-${randomUUID()}.flyenv-plugin`)
    const extraction = join(this.pluginsRoot, `.staging-${randomUUID()}`)
    try {
      const response = await this.fetchImpl(install.url, { signal: AbortSignal.timeout(120_000) })
      if (!response.ok) {
        await response.body?.cancel().catch(() => {})
        throw new Error(`Plugin download failed: ${response.status}`)
      }
      const contentLength = Number(response.headers.get('content-length') ?? 0)
      if (contentLength > MAX_PLUGIN_ARCHIVE_BYTES) {
        await response.body?.cancel().catch(() => {})
        throw new Error('Plugin archive is too large')
      }
      if (!response.body) throw new Error('Plugin download has no response body')
      let archive: Awaited<ReturnType<typeof fs.open>>
      try {
        archive = await fs.open(temporary, 'wx')
      } catch (error) {
        await response.body.cancel().catch(() => {})
        throw error
      }
      const reader = response.body.getReader()
      const digest = createHash('sha256')
      let downloadedBytes = 0
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          downloadedBytes += value.byteLength
          if (downloadedBytes > MAX_PLUGIN_ARCHIVE_BYTES) {
            throw new Error('Plugin archive is too large')
          }
          digest.update(value)
          let offset = 0
          while (offset < value.byteLength) {
            const { bytesWritten } = await archive.write(value, offset, value.byteLength - offset)
            if (bytesWritten === 0) throw new Error('Plugin download could not be written')
            offset += bytesWritten
          }
        }
      } finally {
        await reader.cancel().catch(() => {})
        await archive.close()
      }
      if (install.sha256 && digest.digest('hex').toLowerCase() !== install.sha256.toLowerCase()) {
        throw new Error('Plugin checksum verification failed')
      }
      const files = await callbackPromise<Array<{ name?: string; size?: string }>>((callback) =>
        sevenZip.list(temporary, callback)
      )
      if (!files?.length || files.length > MAX_PLUGIN_FILES) {
        throw new Error('Plugin archive contains too many files')
      }
      let unpackedBytes = 0
      for (const item of files ?? []) {
        const name = (item.name ?? '').replaceAll('\\', '/').replace(/\/+/g, '/')
        if (name.startsWith('/') || /^[A-Za-z]:\//.test(name) || name.split('/').includes('..'))
          throw new Error('Plugin archive contains an unsafe path')
        const size = Number(item.size ?? 0)
        if (!Number.isSafeInteger(size) || size < 0) {
          throw new Error('Plugin archive contains an invalid file size')
        }
        unpackedBytes += size
        if (unpackedBytes > MAX_PLUGIN_UNPACKED_BYTES) {
          throw new Error('Plugin archive expands beyond the allowed size')
        }
      }
      await fs.mkdir(extraction, { recursive: true })
      await callbackPromise<void>((callback) => sevenZip.unpack(temporary, extraction, callback))
      await this.validateExtractedTree(extraction)
      let packageRoot = extraction
      for (
        let depth = 0;
        depth < 2 &&
        !(await fs
          .stat(join(packageRoot, 'plugin.json'))
          .then(() => true)
          .catch(() => false));
        depth += 1
      ) {
        const children = (await fs.readdir(packageRoot, { withFileTypes: true })).filter((item) =>
          item.isDirectory()
        )
        if (children.length !== 1)
          throw new Error('Plugin archive must contain plugin.json at its root')
        packageRoot = join(packageRoot, children[0].name)
      }
      const manifestRaw = await fs.readFile(join(packageRoot, 'plugin.json'), 'utf8')
      const manifest = validatePluginManifest(JSON.parse(manifestRaw))
      this.assertManifestCompatibility(manifest)
      if (install.id && install.id !== manifest.id)
        throw new Error('Plugin id does not match the registry entry')
      if (install.version && install.version !== manifest.version)
        throw new Error('Plugin version does not match the registry entry')
      await this.validatePackageRoot(packageRoot, manifest)
      this.assertToolNamesAvailable(manifest)
      const installed = this.plugins.get(manifest.id)
      const targetRoot = join(this.pluginsRoot, manifest.id, manifest.version)
      await fs.mkdir(dirname(targetRoot), { recursive: true })
      const previousState = this.state.plugins[manifest.id]
        ? structuredClone(this.state.plugins[manifest.id])
        : undefined
      const backupRoot = `${targetRoot}.backup-${randomUUID()}`
      const targetExists = await fs
        .stat(targetRoot)
        .then(() => true)
        .catch(() => false)
      let backedUp = false
      let packageMoved = false
      if (installed) await this.stopPluginServices?.(manifest.module.typeFlag)
      try {
        if (targetExists) {
          await fs.rename(targetRoot, backupRoot)
          backedUp = true
        }
        await fs.rename(packageRoot, targetRoot)
        packageMoved = true
        this.state.plugins[manifest.id] = {
          enabled: previousState?.enabled !== false,
          activeVersion: manifest.version,
          source: install.source ?? previousState?.source,
          sourceUrl: install.sourceUrl ?? previousState?.sourceUrl,
          pendingDelete: previousState?.pendingDelete,
          installToken: await this.computeInstallToken(manifest.id, manifest.version, manifestRaw)
        }
        await this.writeState()
      } catch (error) {
        // Before commit, restore files only if this operation moved them. Never
        // delete a backup that could not be restored, or rewrite the registry
        // after its required write already failed.
        if (previousState) this.state.plugins[manifest.id] = previousState
        else delete this.state.plugins[manifest.id]
        try {
          if (packageMoved) await fs.rm(targetRoot, { recursive: true, force: true })
          if (backedUp) await fs.rename(backupRoot, targetRoot)
        } catch (rollbackError) {
          throw new AggregateError(
            [error, rollbackError],
            `Plugin installation failed; original files were preserved at ${backupRoot}`
          )
        }
        if (installed) return await this.failAfterRuntimeRecovery(installed, error)
        throw error
      }

      // Files and registry are committed. Activation and housekeeping must not
      // roll them back: a cleanup failure must not invalidate install tokens.
      await this.refreshLoaded().catch((error) => {
        this.stateError = new Error(
          `Plugin was installed but could not be activated: ${manifest.id}: ${error instanceof Error ? error.message : String(error)}`,
          { cause: error }
        )
        throw this.stateError
      })
      await this.scheduleVersionCleanup(
        manifest.id,
        manifest.version,
        previousState?.activeVersion
      ).catch((error) => this.recordDiagnostic(targetRoot, error, manifest.id))
      if (backedUp) {
        await fs
          .rm(backupRoot, { recursive: true, force: true })
          .catch((error) => this.recordDiagnostic(backupRoot, error, manifest.id))
      }
      const result = this.listInstalled().find((item) => item.id === manifest.id)
      if (!result)
        throw new Error(`Plugin was installed but could not be activated: ${manifest.id}`)
      return result
    } finally {
      await fs.rm(temporary, { force: true }).catch(() => {})
      await fs.rm(extraction, { recursive: true, force: true }).catch(() => {})
    }
  }

  update(id: string) {
    return this.runSerialized(id, async () => {
      await this.ensureStateLoaded()
      const record = this.state.plugins[id]
      // Never silently switch provenance: when an installed plugin records its
      // source, the update must come from that same registry (or fail closed).
      if (record?.sourceUrl) {
        this.assertSourceTransport(record.sourceUrl, 'registry')
        const catalog = await this.loadCatalog(record.sourceUrl).catch((error) => {
          throw new Error(
            `No update information found for plugin: ${id} from ${record.sourceUrl} (${error instanceof Error ? error.message : String(error)})`
          )
        })
        const item = catalog.plugins.find((candidate) => candidate.id === id)
        if (!item) throw new Error(`No update information found for plugin: ${id}`)
        const artifact = item.artifact ?? item.package
        if (!artifact?.sha256) throw new Error('Plugin catalog installs require a SHA-256 checksum')
        return this.installInternal({
          id: item.id,
          version: item.version,
          apiVersion: item.apiVersion,
          url: artifact.url,
          sha256: artifact.sha256,
          source: record.sourceUrl
        })
      }
      const matches = (await this.listCatalog()).filter((candidate) => candidate.id === id)
      if (matches.length > 1) {
        throw new Error(`Multiple plugin sources publish ${id}; choose a source explicitly before updating`)
      }
      const item = matches[0]
      if (!item) throw new Error(`No update information found for plugin: ${id}`)
      return this.installInternal({
        id: item.id,
        version: item.version,
        apiVersion: item.apiVersion,
        url: item.artifact.url,
        sha256: item.artifact.sha256,
        source: item.sourceUrl
      })
    })
  }

  uninstall(id: string) {
    return this.runSerialized(id, async () => {
      await this.ensureStateLoaded()
      if (!this.plugins.has(id)) throw new Error(`Plugin not installed: ${id}`)
      await this.stopPluginServices?.(this.plugins.get(id)!.manifest.module.typeFlag)
      const pluginRoot = join(this.pluginsRoot, id)
      let pendingDelete: string | undefined
      try {
        await fs.rm(pluginRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
      } catch (error) {
        const pending = `${pluginRoot}.pending-delete-${Date.now()}`
        try {
          await fs.rename(pluginRoot, pending)
          pendingDelete = pending
        } catch {
          throw new Error(`Plugin files are in use and could not be removed: ${error}`)
        }
      }
      if (pendingDelete) this.state.plugins[id] = { enabled: false, pendingDelete: [pendingDelete] }
      else delete this.state.plugins[id]
      await this.writeState()
      await this.refreshLoaded()
      return true
    })
  }

  private async validateExtractedTree(rootPath: string) {
    const pending = [rootPath]
    let files = 0
    let bytes = 0
    while (pending.length) {
      const directory = pending.pop()!
      for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
        const entryPath = join(directory, entry.name)
        const stat = await fs.lstat(entryPath)
        if (stat.isSymbolicLink()) {
          throw new Error('Plugin archive contains a symbolic link')
        }
        if (stat.isDirectory()) {
          pending.push(entryPath)
          continue
        }
        if (!stat.isFile()) throw new Error('Plugin archive contains an unsupported file')
        files += 1
        bytes += stat.size
        if (files > MAX_PLUGIN_FILES || bytes > MAX_PLUGIN_UNPACKED_BYTES) {
          throw new Error('Plugin archive expands beyond the allowed size')
        }
      }
    }
  }

  private async loadPlugin(
    rootPath: string,
    development: boolean,
    source?: string
  ): Promise<FlyEnvPluginRecord> {
    if (!(await isDirectory(rootPath))) throw new Error(`Plugin directory not found: ${rootPath}`)
    const manifest = validatePluginManifest(
      JSON.parse(await fs.readFile(join(rootPath, 'plugin.json'), 'utf8'))
    )
    this.assertManifestCompatibility(manifest)
    await this.validatePackageRoot(rootPath, manifest)
    return {
      manifest,
      rootPath,
      renderEntry: resolveEntry(rootPath, manifest.entry.render),
      forkEntry: resolveEntry(rootPath, manifest.entry.fork),
      development,
      enabled: development,
      source
    }
  }

  private async validatePackageRoot(rootPath: string, manifest: FlyEnvPluginManifest) {
    for (const entry of [manifest.entry.render, manifest.entry.fork]) {
      if (!entry) continue
      const entryPath = resolveEntry(rootPath, entry)
      if (!entryPath) continue
      const stat = await fs.lstat(entryPath).catch(() => undefined)
      if (!stat?.isFile()) throw new Error(`Plugin entry file is missing: ${entry}`)
      const realRoot = await fs.realpath(rootPath)
      const realEntry = await fs.realpath(entryPath)
      const rel = relative(realRoot, realEntry)
      if (rel.startsWith('..') || resolve(realRoot, rel) !== realEntry) {
        throw new Error(`Plugin entry escapes plugin directory: ${entry}`)
      }
    }
  }

  private async scheduleVersionCleanup(
    id: string,
    activeVersion: string,
    previousVersion?: string
  ) {
    const versionsRoot = join(this.pluginsRoot, id)
    const versions = await fs.readdir(versionsRoot, { withFileTypes: true }).catch(() => [])
    const pending = this.state.plugins[id]?.pendingDelete ?? []
    for (const version of versions) {
      if (!version.isDirectory() || version.name.startsWith('.')) continue
      if (version.name === activeVersion || version.name === previousVersion) continue
      const versionPath = join(versionsRoot, version.name)
      if (!pending.includes(versionPath)) pending.push(versionPath)
    }
    if (pending.length) {
      this.state.plugins[id] = { ...this.state.plugins[id], pendingDelete: pending }
      await this.writeState()
    }
  }

  private assertSourceUrl(url: string) {
    if (!/^https?:\/\//i.test(url)) throw new Error('Plugin sources must use http or https')
  }

  private currentPlatform(): 'macOS' | 'Windows' | 'Linux' {
    if (process.platform === 'win32') return 'Windows'
    if (process.platform === 'darwin') return 'macOS'
    return 'Linux'
  }

  private currentArchitecture(): (typeof FLYENV_PLUGIN_ARCHITECTURES)[number] {
    if (FLYENV_PLUGIN_ARCHITECTURES.includes(process.arch as never)) {
      return process.arch as (typeof FLYENV_PLUGIN_ARCHITECTURES)[number]
    }
    return 'x64'
  }

  private assertToolNamesAvailable(manifest: FlyEnvPluginManifest) {
    const names = new Set((manifest.mcp?.tools ?? []).map((tool) => tool.name))
    for (const record of this.plugins.values()) {
      if (record.manifest.id === manifest.id) continue
      if (record.manifest.mcp?.tools.some((tool) => names.has(tool.name)))
        throw new Error('Duplicate plugin MCP tool name')
    }
  }

  private assertManifestCompatibility(manifest: FlyEnvPluginManifest) {
    // Resolve schema references before installation/activation, not at application startup.
    for (const tool of manifest.mcp?.tools ?? [])
      new AjvJsonSchemaValidator().getValidator(tool.inputSchema)
    const platform = this.currentPlatform()
    if (manifest.module.platform?.length && !manifest.module.platform.includes(platform)) {
      throw new Error(`Plugin ${manifest.id} is not compatible with ${platform}`)
    }
    const architecture = this.currentArchitecture()
    if (manifest.architecture?.length && !manifest.architecture.includes(architecture)) {
      throw new Error(`Plugin ${manifest.id} is not compatible with ${architecture}`)
    }
  }
}

export default PluginManager
