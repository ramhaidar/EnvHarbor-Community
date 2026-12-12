import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { COMMUNITY_PRODUCT_NAME } from '../src/shared/community-data-path'

const root = join(import.meta.dirname, '..')
const read = (relPath: string) => readFileSync(join(root, relPath), 'utf8')

const WINDOWS_APPDATA = 'C:\\Users\\tester\\AppData\\Roaming'
const RUNTIME_BASE = 'D:\\Program Files\\FlyEnv'

const loadHelper = () => import('../src/shared/community-data-path')

const extractBlock = (source: string, marker: string) => {
  const start = source.indexOf(marker)
  assert.notEqual(start, -1, `expected to find ${marker} in source`)
  const open = source.indexOf('{', start)
  assert.notEqual(open, -1, `expected a block after ${marker}`)
  let depth = 0
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++
    else if (source[i] === '}') {
      depth--
      if (depth === 0) return source.slice(open, i + 1)
    }
  }
  throw new Error(`unbalanced block after ${marker}`)
}

test('community data path differs from official FlyEnv data path', async () => {
  const mod = await loadHelper()

  const community = mod.resolveUserDataPath(WINDOWS_APPDATA, true)
  const official = mod.resolveUserDataPath(WINDOWS_APPDATA, false)

  assert.notEqual(community, official)
  assert.equal(official, join(WINDOWS_APPDATA, mod.OFFICIAL_USER_DATA_DIR))
  assert.equal(community, join(WINDOWS_APPDATA, mod.COMMUNITY_USER_DATA_DIR))
  assert.match(community, /EnvHarbor-Community$/)
  assert.doesNotMatch(community, /FlyEnv/)
  assert.equal(mod.userDataDirectoryName(true), 'EnvHarbor-Community')
})

test('community data path is stable for the same Windows app-data root', async () => {
  const mod = await loadHelper()

  const first = mod.resolveUserDataPath(WINDOWS_APPDATA, true)
  const second = mod.resolveUserDataPath(WINDOWS_APPDATA, true)

  assert.equal(first, second)
  assert.equal(first, mod.resolveUserDataPath(WINDOWS_APPDATA, true))
  // No version or timestamp segment: upgrades must keep the same directory.
  assert.doesNotMatch(first, /\d+\.\d+\.\d+/)
  assert.equal(first.split(/[\\/]/).length, WINDOWS_APPDATA.split('\\').length + 1)
})

test('community runtime data root differs from official FlyEnv-Data root', async () => {
  const mod = await loadHelper()

  const community = mod.resolveRuntimeDataRoot(RUNTIME_BASE, true)
  const official = mod.resolveRuntimeDataRoot(RUNTIME_BASE, false)

  assert.notEqual(community, official)
  assert.equal(official, join(RUNTIME_BASE, 'FlyEnv-Data'))
  assert.equal(community, join(RUNTIME_BASE, 'EnvHarbor-Community-Data'))
  assert.equal(mod.runtimeDataDirectoryName(true), 'EnvHarbor-Community-Data')
  assert.equal(mod.runtimeDataDirectoryName(false), 'FlyEnv-Data')
})

test('community build is detected from the community executable, not the sharing official one', async () => {
  const mod = await loadHelper()

  assert.equal(mod.isCommunityBuild('C:\\Program Files\\EnvHarbor\\EnvHarbor.exe'), true)
  assert.equal(mod.isCommunityBuild('C:\\Program Files\\FlyEnv\\FlyEnv.exe'), false)
  assert.equal(mod.isCommunityBuild('C:\\Program Files\\FlyEnv\\EnvHarbor.exe'), true)
  assert.equal(mod.isCommunityBuild('/opt/envharbor/EnvHarbor'), true)
})

test('community userData path is set before Launcher and ConfigManager read userData', () => {
  const index = read('src/main/index.ts')

  assert.match(index, /community-data-path/, 'index.ts must use the shared community data path helper')
  assert.match(index, /setPath\('userData'/, 'index.ts must set the community userData path')
  assert.match(index, /setPath\('sessionData'/, 'index.ts must set the community sessionData path')
  assert.match(index, /setName\(COMMUNITY_PRODUCT_NAME\)/, 'community app name must be set before loading Launcher')
  assert.equal(COMMUNITY_PRODUCT_NAME, 'EnvHarbor Community', 'the canonical product name must be EnvHarbor Community')
  assert.match(index, /setPath\('logs',\s*path\.join\(communityUserData, 'logs'\)\)/, 'community logs must use the community userData directory')
  assert.doesNotMatch(index, /import\s+Launcher\s+from\s+['"]\.\/Launcher['"]/, 'Launcher must not be statically imported')
  assert.match(index, /await\s+import\(['"]\.\/Launcher['"]\)/, 'Launcher must be dynamically imported after paths are configured')

  const communitySetPath = index.indexOf("app.setPath('userData', communityUserData)")
  assert.notEqual(communitySetPath, -1, 'index.ts must set community userData before Launcher')

  const communityBlock = extractBlock(index, 'if (community)')
  assert.match(
    communityBlock,
    /resolveEffectiveUserDataPath\(/,
    'community userData must be resolved through resolveEffectiveUserDataPath'
  )
  assert.match(
    communityBlock,
    /resolveZipPortableExecutableDir\(/,
    'ZIP portable mode must be resolved through the shared marker resolver before userData is set'
  )
  assert.ok(
    communityBlock.indexOf('resolveZipPortableExecutableDir(') <
      communityBlock.indexOf("app.setPath('userData', communityUserData)"),
    'the ZIP marker must be resolved inside the community branch before userData is set'
  )

  const launcherImport = index.search(/await\s+import\(['"]\.\/Launcher['"]\)/)
  assert.notEqual(launcherImport, -1, 'index.ts must dynamically load Launcher')
  assert.ok(communitySetPath < launcherImport, 'community paths must be set before Launcher is loaded')

  const launcher = index.search(/new Launcher\(\)/)
  assert.notEqual(launcher, -1, 'index.ts must construct Launcher')
  assert.ok(
    communitySetPath < launcher,
    'community userData must be set before new Launcher() (and therefore before ConfigManager)'
  )

  // ConfigManager reads app.getPath('userData') from Application, which only exists once Launcher is constructed.
  const application = read('src/main/Application.ts')
  assert.match(application, /new ConfigManager\(\)/)
})

test('community startup does not migrate official FlyEnv or PhpWebStudy data', () => {
  const index = read('src/main/index.ts')

  const communitySetPath = index.indexOf("app.setPath('userData', communityUserData)")
  const legacy = index.search(/'PhpWebStudy'/)
  assert.notEqual(legacy, -1, 'official legacy PhpWebStudy handling must remain for official builds')
  assert.ok(
    communitySetPath < legacy,
    'the community branch must run before any official PhpWebStudy migration path'
  )

  assert.doesNotMatch(index, /copyFile|cpSync|copySync|fs\.cp\b/, 'startup must not copy official data')
  assert.doesNotMatch(index, /user\.json|plugins\.json/, 'startup must not copy official config files')

  const communityBlock = extractBlock(index, 'if (community)')
  assert.doesNotMatch(
    communityBlock,
    /FlyEnv-Data|EnvHarbor-Community-Data/,
    'runtime data is resolved in RunPath, not in the userData branch'
  )
  assert.doesNotMatch(communityBlock, /user\.json|plugins\.json/, 'no official config migration')
})

test('RunPath uses the community runtime folder instead of the hardcoded FlyEnv-Data', () => {
  const runPath = read('src/main/utils/RunPath.ts')

  assert.match(runPath, /community-data-path/, 'RunPath must import the community data path helper')
  assert.match(runPath, /resolveRuntimeRoot/)
  assert.doesNotMatch(
    runPath,
    /'FlyEnv-Data'/,
    'RunPath must not hardcode the official FlyEnv-Data folder'
  )
  assert.match(runPath, /FLYENV_DATA_ROOT|resolveRuntimeRoot/, 'runtime root policy must preserve the official override')
  assert.match(runPath, /if\s*\(!community/, 'legacy PhpWebStudy-Data detection must be skipped for community builds')
})

test('portable community edition resolves userData and runtimeRoot beside PORTABLE_EXECUTABLE_DIR', async () => {
  const mod = await loadHelper()
  const portableDir = 'D:\\PortableApps\\EnvHarbor'
  assert.equal(
    mod.resolveEffectiveUserDataPath({
      appDataRoot: WINDOWS_APPDATA,
      community: true,
      portableExecutableDir: portableDir
    }),
    join(portableDir, 'EnvHarbor-Community-Data')
  )
  assert.equal(
    mod.resolveEffectiveUserDataPath({
      appDataRoot: WINDOWS_APPDATA,
      community: true
    }),
    join(WINDOWS_APPDATA, 'EnvHarbor-Community')
  )
  assert.equal(
    mod.resolveRuntimeRoot({
      baseDir: portableDir,
      community: true,
      packaged: true,
      env: { PORTABLE_EXECUTABLE_DIR: portableDir }
    }),
    join(portableDir, 'EnvHarbor-Community-Data')
  )
})
