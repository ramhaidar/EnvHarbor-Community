import { app } from 'electron'
import { resolve, join } from 'node:path'
import { existsSync } from 'node:fs'
import { isMacOS, isWindows } from '@shared/utils'
import { isCommunityBuild, resolveRuntimeRoot, resolveUnpackedCommunityExecutableDir } from '@shared/community-data-path'
import { admitsPluginRuntimeSmoke } from '../plugins/SmokeAdmissionPolicy'
import is from 'electron-is'

/**
 * 获取 macOS 运行路径
 */
const getMacOSRunPath = (): string => {
  const userData = app.getPath('userData')
  const oldPath = resolve(userData, '../../PhpWebStudy')
  const newPath = resolve(userData, '../../FlyEnv')

  if (existsSync(oldPath) && oldPath.includes('PhpWebStudy')) {
    return oldPath
  }
  return newPath
}

/**
 * 获取 Windows 便携版路径
 */
const getWindowsPortablePath = (community: boolean): string => {
  const baseDir = process.env.PORTABLE_EXECUTABLE_DIR!
  const legacyPath = join(baseDir, 'PhpWebStudy-Data')

  // Community builds must never reuse the official legacy data folder.
  if (!community && existsSync(legacyPath)) {
    return legacyPath
  }
  return resolveRuntimeRoot({ baseDir, community, packaged: app.isPackaged, executablePath: app.getPath('exe') })
}

/**
 * 获取 Windows 安装版路径
 */
const getWindowsInstalledPath = (community: boolean): string => {
  const exePath = app.getPath('exe')
  const legacyPath = resolve(exePath, '../../PhpWebStudy-Data').split('\\').join('/')
  const legacyPath1 = resolve(legacyPath, '../../PhpWebStudy-Data').split('\\').join('/')

  // Community builds must never reuse the official legacy data folder.
  if (!community && existsSync(legacyPath) && legacyPath.includes('PhpWebStudy-Data')) {
    return legacyPath
  }
  if (!community && existsSync(legacyPath1) && legacyPath1.includes('PhpWebStudy-Data')) {
    return legacyPath1
  }
  return resolveRuntimeRoot({ baseDir: resolve(exePath, '../..'), community, packaged: app.isPackaged, executablePath: exePath }).split('\\').join('/')
}

/**
 * 获取 Windows 运行路径
 */
const getWindowsRunPath = (community: boolean): string => {
  if (is.dev()) {
    return resolve(__static, '../../../data')
  }

  if (process.env?.PORTABLE_EXECUTABLE_DIR) {
    return getWindowsPortablePath(community)
  }

  return getWindowsInstalledPath(community)
}

/**
 * 确定运行路径
 */
export const DetermineRunPath = (): string => {
  const community = isCommunityBuild(app.getPath('exe'), process.env, app.isPackaged)
  if (!isMacOS() && !isWindows()) {
    const baseDir = resolve(app.getPath('userData'), '../FlyEnv')
    return resolveRuntimeRoot({ baseDir, community, packaged: app.isPackaged })
  }
  if (admitsPluginRuntimeSmoke({ isPackaged: app.isPackaged, smoke: process.env.FLYENV_PLUGIN_SMOKE })) {
    const baseDir = process.env.PORTABLE_EXECUTABLE_DIR ?? resolve(app.getPath('exe'), '../..')
    return resolveRuntimeRoot({ baseDir, community, packaged: app.isPackaged })
  }
  if (is.dev()) return getWindowsRunPath(community)
  const exePath = app.getPath('exe')
  // An unpacked build tree (no NSIS uninstaller) owns its data inside its own folder.
  // Installed builds and non-Windows platforms keep the previous layout.
  const unpackedDir = resolveUnpackedCommunityExecutableDir({
    executablePath: exePath,
    community,
    packaged: app.isPackaged,
    platform: process.platform
  })
  const baseDir = process.env.PORTABLE_EXECUTABLE_DIR ?? unpackedDir ?? resolve(exePath, '../..')
  if (community || process.env.FLYENV_DATA_ROOT) {
    return resolveRuntimeRoot({ baseDir, community, packaged: app.isPackaged, executablePath: exePath })
  }
  let runpath = ''

  if (isMacOS()) {
    runpath = getMacOSRunPath()
  } else if (isWindows()) {
    runpath = getWindowsRunPath(community)
  } else {
    runpath = resolve(app.getPath('userData'), '../FlyEnv')
  }

  return runpath
}
