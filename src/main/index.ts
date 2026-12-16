import { app } from 'electron'
import path from 'path'
import { existsSync } from 'node:fs'
import is from 'electron-is'
import { isLinux } from '@shared/utils'
import {
  COMMUNITY_PRODUCT_NAME,
  assertPortableDataDirectoryWritable,
  isCommunityBuild,
  resolveEffectiveUserDataPath,
  resolveRuntimeDataRoot,
  resolveUnpackedCommunityExecutableDir,
  resolveZipPortableExecutableDir,
  validateSmokeFixtureLayout
} from '@shared/community-data-path'
import { admitsPluginRuntimeSmoke } from './plugins/SmokeAdmissionPolicy'
import { getElectronResourcePath } from './utils/AppRuntimePath'
import { enableCompileCache } from 'node:module'
import { startupTrace } from './StartupTrace'

startupTrace('index:module-start')

const executablePath = app.getPath('exe')
const community = isCommunityBuild(executablePath, process.env, app.isPackaged)
const smokeAdmitted = admitsPluginRuntimeSmoke({ isPackaged: app.isPackaged, smoke: process.env.FLYENV_PLUGIN_SMOKE })

if (smokeAdmitted) {
  const layout = validateSmokeFixtureLayout({
    fixtureRoot: process.env.FLYENV_SMOKE_ROOT ?? '',
    dataRoot: process.env.FLYENV_DATA_ROOT ?? '',
    resultPath: process.env.FLYENV_PLUGIN_SMOKE_RESULT,
    env: process.env,
    platform: process.platform
  })
  app.setPath('userData', layout.userData)
  app.setPath('sessionData', layout.sessionData)
  app.setPath('logs', layout.logs)
} else if (is.production() && !isLinux()) {
  const portableDir = process.env?.PORTABLE_EXECUTABLE_DIR?.trim()
  if (community) {
    // Community builds never read, copy, or migrate official FlyEnv/PhpWebStudy data.
    const zipPortableDir = resolveZipPortableExecutableDir({
      executablePath,
      community: true,
      packaged: app.isPackaged,
      platform: process.platform
    })
    if (zipPortableDir) {
      assertPortableDataDirectoryWritable(resolveRuntimeDataRoot(zipPortableDir, true))
    }
    const unpackedDir = resolveUnpackedCommunityExecutableDir({
      executablePath,
      community: true,
      packaged: app.isPackaged,
      platform: process.platform
    })
    if (unpackedDir) {
      assertPortableDataDirectoryWritable(resolveRuntimeDataRoot(unpackedDir, true))
    }
    const communityUserData = resolveEffectiveUserDataPath({
      appDataRoot: app.getPath('appData'),
      community: true,
      portableExecutableDir: zipPortableDir ?? portableDir ?? unpackedDir,
      executablePath,
      packaged: app.isPackaged,
      platform: process.platform
    })
    app.setName(COMMUNITY_PRODUCT_NAME)
    app.setPath('userData', communityUserData)
    app.setPath('sessionData', communityUserData)
    app.setPath('logs', path.join(communityUserData, 'logs'))
  } else if (portableDir) {
    const portableDataPath = resolveEffectiveUserDataPath({
      appDataRoot: app.getPath('appData'),
      community: false,
      portableExecutableDir: portableDir
    })
    app.setPath('userData', portableDataPath)
    app.setPath('sessionData', portableDataPath)
  } else {
    const appData = app.getPath('appData')
    const oldPath = path.join(appData, 'PhpWebStudy')
    if (existsSync(oldPath)) {
      app.setPath('userData', oldPath)
      app.setPath('sessionData', oldPath)
    }
  }
}

global.__static = getElectronResourcePath('static').replace(/\\/g, '\\\\')
// Node compile cache keeps the main-process chunks' bytecode warm across launches.
// It lives under the resolved userData root (the portable data folder for ZIP builds)
// so no state is written outside the portable folder.
try {
  enableCompileCache(path.join(app.getPath('userData'), 'compile-cache'))
} catch {
  // Cache setup is best-effort; startup must work without it.
}
const { default: Launcher } = await import('./Launcher')
startupTrace('index:launcher-imported')
global.launcher = new Launcher()
startupTrace('index:launcher-constructed')

export default () => {}
