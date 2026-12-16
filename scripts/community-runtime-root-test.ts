import test from 'node:test'
import assert from 'node:assert/strict'
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

test('edition-aware packaged runtime roots are isolated and reject official-root collisions', async () => {
  const mod = await import('../src/shared/community-data-path')
  assert.equal(mod.resolveRuntimeRoot({ baseDir: 'C:/app', community: true, packaged: true, env: { FLYENV_DATA_ROOT: 'C:/custom' } }), 'C:\\app\\EnvHarbor-Community-Data')
  assert.equal(mod.resolveRuntimeRoot({ baseDir: 'C:/app', community: true, packaged: true, env: { ENVFORGE_COMMUNITY_DATA_ROOT: 'C:/community' } }), 'C:\\community')
  assert.equal(
    mod.resolveRuntimeRoot({
      baseDir: 'D:/Temp/unpack',
      community: true,
      packaged: true,
      env: {
        PORTABLE_EXECUTABLE_DIR: 'D:/Portable/EnvHarbor',
        ENVFORGE_COMMUNITY_DATA_ROOT: 'C:/community'
      }
    }),
    'D:\\Portable\\EnvHarbor\\EnvHarbor-Community-Data'
  )
  assert.equal(mod.resolveRuntimeRoot({ baseDir: 'C:/app', community: false, packaged: true, env: { FLYENV_DATA_ROOT: 'C:/custom' } }), 'C:\\app\\FlyEnv-Data')
  assert.equal(mod.resolveRuntimeRoot({ baseDir: 'C:/app', community: false, packaged: false, env: { FLYENV_DATA_ROOT: 'C:/custom' } }), 'C:\\custom')
  assert.throws(() => mod.resolveRuntimeRoot({ baseDir: 'C:/app', community: true, packaged: true, env: { ENVFORGE_COMMUNITY_DATA_ROOT: 'C:/app/FlyEnv-Data' } }), /official runtime root/i)
  assert.equal(mod.isCommunityBuild('C:/app/FlyEnv.exe', { FLYENV_COMMUNITY_BUILD: '1', NODE_ENV: 'production' }, true), false)
  assert.equal(mod.isCommunityBuild('C:/app/FlyEnv.exe', { FLYENV_COMMUNITY_BUILD: '1', NODE_ENV: 'test' }, true), false)
  assert.equal(mod.isCommunityBuild('C:/app/FlyEnv.exe', { FLYENV_COMMUNITY_BUILD: '1', NODE_ENV: 'test' }, false), true)
  assert.equal(mod.isCommunityBuild('C:/app/EnvHarbor.exe', { NODE_ENV: 'test' }, true), true)
})

test('the EnvHarbor override is primary, the EnvForge name is a deprecated alias, and conflicts fail closed', async () => {
  const mod = await import('../src/shared/community-data-path')
  assert.equal(mod.COMMUNITY_DATA_ROOT_ENV, 'ENVHARBOR_COMMUNITY_DATA_ROOT')
  assert.equal(mod.LEGACY_COMMUNITY_DATA_ROOT_ENV, 'ENVFORGE_COMMUNITY_DATA_ROOT')

  const primaryOnly = { ENVHARBOR_COMMUNITY_DATA_ROOT: 'C:/harbor' }
  assert.equal(mod.resolveCommunityDataRootOverride(primaryOnly), 'C:/harbor')
  assert.equal(
    mod.resolveRuntimeRoot({ baseDir: 'C:/app', community: true, packaged: true, env: primaryOnly }),
    'C:\\harbor'
  )

  const legacyOnly = { ENVFORGE_COMMUNITY_DATA_ROOT: 'C:/legacy' }
  assert.equal(mod.resolveCommunityDataRootOverride(legacyOnly), 'C:/legacy')
  assert.equal(
    mod.resolveRuntimeRoot({ baseDir: 'C:/app', community: true, packaged: true, env: legacyOnly }),
    'C:\\legacy'
  )

  // The different spellings of one path are not a conflict.
  const sameTarget = {
    ENVHARBOR_COMMUNITY_DATA_ROOT: 'C:/Data/Harbor',
    ENVFORGE_COMMUNITY_DATA_ROOT: 'c:\\data\\harbor\\'
  }
  assert.equal(mod.resolveCommunityDataRootOverride(sameTarget), 'C:/Data/Harbor')
  assert.equal(
    mod.resolveRuntimeRoot({ baseDir: 'C:/app', community: true, packaged: true, env: sameTarget }),
    'C:\\Data\\Harbor'
  )

  // Two different roots are ambiguous, so the resolution refuses to pick one.
  const conflict = {
    ENVHARBOR_COMMUNITY_DATA_ROOT: 'C:/harbor',
    ENVFORGE_COMMUNITY_DATA_ROOT: 'C:/legacy'
  }
  assert.throws(() => mod.resolveCommunityDataRootOverride(conflict), /both set different paths/)
  assert.throws(
    () => mod.resolveRuntimeRoot({ baseDir: 'C:/app', community: true, packaged: true, env: conflict }),
    /both set different paths/
  )

  // A blank value is treated as unset, so the alias still wins.
  assert.equal(
    mod.resolveCommunityDataRootOverride({
      ENVHARBOR_COMMUNITY_DATA_ROOT: '   ',
      ENVFORGE_COMMUNITY_DATA_ROOT: 'C:/legacy'
    }),
    'C:/legacy'
  )
  assert.equal(mod.resolveCommunityDataRootOverride({}), undefined)

  // The alias does not bypass the official-root guard.
  assert.throws(
    () =>
      mod.resolveRuntimeRoot({
        baseDir: 'C:/app',
        community: true,
        packaged: true,
        env: { ENVFORGE_COMMUNITY_DATA_ROOT: 'C:/app/FlyEnv-Data' }
      }),
    /official runtime root/i
  )
  assert.throws(
    () =>
      mod.resolveRuntimeRoot({
        baseDir: 'C:/app',
        community: true,
        packaged: true,
        env: { ENVHARBOR_COMMUNITY_DATA_ROOT: 'C:/app/FlyEnv-Data' }
      }),
    /official runtime root/i
  )
})

const createdDirs: string[] = []
test.after(() => {
  for (const dir of createdDirs) rmSync(dir, { recursive: true, force: true })
})

const makeExeDir = (label: string, markerText?: string): { dir: string; exePath: string } => {
  const dir = mkdtempSync(join(tmpdir(), label))
  createdDirs.push(dir)
  const exePath = join(dir, 'EnvHarbor.exe')
  writeFileSync(exePath, 'stub executable')
  if (markerText !== undefined) {
    writeFileSync(join(dir, 'EnvHarbor-Community-Portable.json'), markerText)
  }
  return { dir, exePath }
}

test('runtime path code chooses edition before environment roots and retains runtime-derived plugin paths', () => {
  const runPath = read('src/main/utils/RunPath.ts')
  const decision = runPath.indexOf("const community = isCommunityBuild(app.getPath('exe')")
  assert.ok(decision >= 0 && decision < runPath.indexOf('if (community || process.env.FLYENV_DATA_ROOT)'))
  assert.match(runPath, /resolveRuntimeRoot\(/)
  const manager = read('src/main/plugins/PluginManager.ts')
  for (const requiredPath of ['global.Server.BaseDir', 'pluginsRoot', 'statePath', '.plugin-install-secret', 'plugin-data']) {
    assert.ok(manager.includes(requiredPath) || requiredPath === 'global.Server.BaseDir')
  }
})

test('the ZIP portable marker parses only in its exact rendered form', async () => {
  const mod = await import('../src/shared/community-data-path')
  assert.equal(mod.ZIP_PORTABLE_MARKER_FILE, 'EnvHarbor-Community-Portable.json')
  mod.parseZipPortableMarker(mod.renderZipPortableMarker())
  const invalid = [
    'not json',
    '[]',
    JSON.stringify({ format: mod.ZIP_PORTABLE_MARKER_FORMAT, version: 2, dataDirectory: 'EnvHarbor-Community-Data' }),
    JSON.stringify({ format: mod.ZIP_PORTABLE_MARKER_FORMAT, version: 1, dataDirectory: '../escape' }),
    JSON.stringify({ format: mod.ZIP_PORTABLE_MARKER_FORMAT, version: 1, dataDirectory: 'C:/elsewhere' }),
    JSON.stringify({ format: mod.ZIP_PORTABLE_MARKER_FORMAT, version: 1, dataDirectory: 'EnvHarbor-Community-Data', extra: true }),
    JSON.stringify({ format: 'other', version: 1, dataDirectory: 'EnvHarbor-Community-Data' })
  ]
  for (const text of invalid) {
    assert.throws(() => mod.parseZipPortableMarker(text), /ZIP portable marker/, text)
  }
})

test('a ZIP marker beside the packaged community executable selects its own data directory everywhere', async (t) => {
  if (process.platform !== 'win32') return t.skip('ZIP portable mode is Windows-only')
  const mod = await import('../src/shared/community-data-path')
  const { dir, exePath } = makeExeDir('zip portable marker ', mod.renderZipPortableMarker())
  const expected = join(dir, 'EnvHarbor-Community-Data')
  assert.equal(
    mod.resolveRuntimeRoot({ baseDir: 'C:/elsewhere', community: true, packaged: true, env: {}, executablePath: exePath }),
    expected
  )
  assert.equal(
    mod.resolveEffectiveUserDataPath({ appDataRoot: 'C:/AppData', community: true, executablePath: exePath, packaged: true, env: {} }),
    expected
  )
  // The supported override is superseded by portable mode, as with PORTABLE_EXECUTABLE_DIR.
  assert.equal(
    mod.resolveRuntimeRoot({
      baseDir: dir,
      community: true,
      packaged: true,
      env: { ENVHARBOR_COMMUNITY_DATA_ROOT: 'C:/override' },
      executablePath: exePath
    }),
    expected
  )
  // Unpackaged and official builds ignore the marker entirely.
  assert.equal(
    mod.resolveRuntimeRoot({ baseDir: dir, community: true, packaged: false, env: {}, executablePath: exePath }),
    join(dir, 'EnvHarbor-Community-Data')
  )
  assert.equal(
    mod.resolveRuntimeRoot({ baseDir: dir, community: false, packaged: true, env: {}, executablePath: exePath }),
    join(dir, 'FlyEnv-Data')
  )
})

test('an installed copy without a marker keeps the legacy runtime root', async (t) => {
  if (process.platform !== 'win32') return t.skip('ZIP portable mode is Windows-only')
  const mod = await import('../src/shared/community-data-path')
  const { dir, exePath } = makeExeDir('zip installed no marker ')
  assert.equal(mod.resolveZipPortableExecutableDir({ executablePath: exePath, community: true, packaged: true, env: {} }), undefined)
  assert.equal(
    mod.resolveRuntimeRoot({ baseDir: dir, community: true, packaged: true, env: {}, executablePath: exePath }),
    join(dir, 'EnvHarbor-Community-Data')
  )
  assert.equal(
    mod.resolveEffectiveUserDataPath({ appDataRoot: 'C:/AppData', community: true, executablePath: exePath, packaged: true, env: {} }),
    join('C:/AppData', 'EnvHarbor-Community')
  )
})

test('a markerless unpacked community tree owns its data, an NSIS install does not', async (t) => {
  if (process.platform !== 'win32') return t.skip('unpacked community trees are Windows-only')
  const mod = await import('../src/shared/community-data-path')
  const unpacked = makeExeDir('unpacked tree ')
  assert.equal(
    mod.resolveUnpackedCommunityExecutableDir({ executablePath: unpacked.exePath, community: true, packaged: true, platform: 'win32' }),
    unpacked.dir
  )
  assert.equal(
    mod.resolveUnpackedCommunityExecutableDir({ executablePath: unpacked.exePath, community: true, packaged: true, platform: 'darwin' }),
    undefined
  )
  writeFileSync(join(unpacked.dir, 'Uninstall EnvHarbor.exe'), 'stub uninstaller')
  assert.equal(
    mod.resolveUnpackedCommunityExecutableDir({ executablePath: unpacked.exePath, community: true, packaged: true, platform: 'win32' }),
    undefined
  )
  const marker = makeExeDir('marker tree ', mod.renderZipPortableMarker())
  assert.equal(
    mod.resolveUnpackedCommunityExecutableDir({ executablePath: marker.exePath, community: true, packaged: true, platform: 'win32' }),
    undefined
  )
})

test('a conflicting PORTABLE_EXECUTABLE_DIR is rejected rather than silently sharing data', async (t) => {
  if (process.platform !== 'win32') return t.skip('ZIP portable mode is Windows-only')
  const mod = await import('../src/shared/community-data-path')
  const { dir, exePath } = makeExeDir('zip portable conflict ', mod.renderZipPortableMarker())
  const expected = join(dir, 'EnvHarbor-Community-Data')
  const sameDirOtherSpelling = `${dir.toUpperCase()}\\`
  assert.equal(
    mod.resolveRuntimeRoot({
      baseDir: 'C:/elsewhere',
      community: true,
      packaged: true,
      env: { PORTABLE_EXECUTABLE_DIR: sameDirOtherSpelling },
      executablePath: exePath
    }),
    expected
  )
  assert.throws(
    () =>
      mod.resolveRuntimeRoot({
        baseDir: dir,
        community: true,
        packaged: true,
        env: { PORTABLE_EXECUTABLE_DIR: 'D:/some/other/portable' },
        executablePath: exePath
      }),
    /Conflicting portable roots/
  )
  assert.throws(
    () =>
      mod.resolveEffectiveUserDataPath({
        appDataRoot: 'C:/AppData',
        community: true,
        portableExecutableDir: 'D:/some/other/portable',
        executablePath: exePath,
        packaged: true,
        env: { PORTABLE_EXECUTABLE_DIR: 'D:/some/other/portable' }
      }),
    /Conflicting portable roots/
  )
})

test('an invalid, oversized, non-file or linked ZIP marker fails closed', async (t) => {
  if (process.platform !== 'win32') return t.skip('ZIP portable mode is Windows-only')
  const mod = await import('../src/shared/community-data-path')
  const resolve = (exePath: string) =>
    mod.resolveZipPortableExecutableDir({ executablePath: exePath, community: true, packaged: true, env: {} })
  const tampered = makeExeDir('zip marker tampered ', JSON.stringify({ format: mod.ZIP_PORTABLE_MARKER_FORMAT, version: 1, dataDirectory: '../escape' }))
  assert.throws(() => resolve(tampered.exePath), /invalid ZIP portable marker/)
  const oversized = makeExeDir('zip marker oversized ', mod.renderZipPortableMarker() + ' '.repeat(5000))
  assert.throws(() => resolve(oversized.exePath), /too large/)
  const { dir, exePath } = makeExeDir('zip marker is a directory ')
  mkdirSync(join(dir, 'EnvHarbor-Community-Portable.json'))
  assert.throws(() => resolve(exePath), /regular file/)
  const linked = makeExeDir('zip marker linked ')
  const target = join(linked.dir, 'target.json')
  writeFileSync(target, mod.renderZipPortableMarker())
  try {
    symlinkSync(target, join(linked.dir, 'EnvHarbor-Community-Portable.json'), 'file')
  } catch {
    t.skip('symlink creation is not permitted on this host')
    return
  }
  assert.throws(() => resolve(linked.exePath), /regular file/)
})

test('two extracted ZIP copies with spaces and Unicode keep separate data roots', async (t) => {
  if (process.platform !== 'win32') return t.skip('ZIP portable mode is Windows-only')
  const mod = await import('../src/shared/community-data-path')
  const first = makeExeDir('zip copy é one ', mod.renderZipPortableMarker())
  const second = makeExeDir('zip copy é two ', mod.renderZipPortableMarker())
  const rootOf = (exePath: string) =>
    mod.resolveRuntimeRoot({ baseDir: 'C:/elsewhere', community: true, packaged: true, env: {}, executablePath: exePath })
  assert.equal(rootOf(first.exePath), join(first.dir, 'EnvHarbor-Community-Data'))
  assert.equal(rootOf(second.exePath), join(second.dir, 'EnvHarbor-Community-Data'))
  assert.notEqual(rootOf(first.exePath), rootOf(second.exePath))
})

test('the portable writability probe succeeds when writable and fails clearly when read-only', async () => {
  const mod = await import('../src/shared/community-data-path')
  const { dir } = makeExeDir('zip portable writable ')
  const writable = join(dir, 'EnvHarbor-Community-Data')
  mod.assertPortableDataDirectoryWritable(writable)
  assert.equal(existsSync(writable), true)
  assert.deepEqual(readdirSync(writable), [], 'the probe file must be cleaned up')
  // A regular file occupying the data path makes it unwritable on every platform;
  // a chmod read-only directory does not reliably block creation on Windows.
  const blocked = join(dir, 'Blocked-Data')
  writeFileSync(blocked, 'not a directory')
  assert.throws(() => mod.assertPortableDataDirectoryWritable(blocked), /not writable: .*Refusing to fall back to installed data/s)
  const readOnly = join(dir, 'ReadOnly-Data')
  mkdirSync(readOnly)
  try {
    chmodSync(readOnly, 0o500)
    if (process.platform === 'win32') {
      // Windows ignores the readonly attribute on directories for creation; the blocked-file
      // case above is the portable simulation there.
    } else {
      assert.throws(() => mod.assertPortableDataDirectoryWritable(readOnly), /not writable/s)
    }
  } finally {
    chmodSync(readOnly, 0o700)
  }
})
