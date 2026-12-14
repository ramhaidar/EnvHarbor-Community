import { isCommunityEdition } from './build-edition'

export const COMMUNITY_BRAND_NAME = 'EnvHarbor Community'
export const COMMUNITY_SHORT_NAME = 'EnvHarbor'
export const COMMUNITY_ISSUES_URL = 'https://github.com/ramhaidar/EnvHarbor-Community/issues'

export function communityMcpServerLabel(community = isCommunityEdition()): string {
  return community ? `${COMMUNITY_SHORT_NAME} MCP Server` : 'FlyEnv MCP Server'
}

export function communityMcpAsidePrefix(community = isCommunityEdition()): string {
  return community ? COMMUNITY_SHORT_NAME : 'FlyEnv'
}

export function defaultTestHostPrefix(community = isCommunityEdition()): string {
  return community ? 'envharbor' : 'flyenv'
}

function replaceBrandWord(
  value: string,
  replacement: string,
  pattern: RegExp = /FlyEnv/g
): string {
  return value.replace(pattern, replacement)
}

function getNestedObject(obj: Record<string, any>, path: string[]): Record<string, any> | null {
  let cursor: any = obj
  for (const key of path) {
    if (!cursor || typeof cursor[key] !== 'object' || cursor[key] === null) {
      return null
    }
    cursor = cursor[key]
  }
  return cursor
}

function replaceNestedString(
  obj: Record<string, any>,
  path: string[],
  transform: (value: string) => string
): void {
  const parent = getNestedObject(obj, path.slice(0, -1))
  const leaf = path[path.length - 1]
  if (parent && typeof parent[leaf] === 'string') {
    parent[leaf] = transform(parent[leaf])
  }
}

function replaceObjectLeafStrings(
  obj: Record<string, any>,
  path: string[],
  transform: (value: string) => string
): void {
  const target = getNestedObject(obj, path)
  if (!target) {
    return
  }
  for (const key of Object.keys(target)) {
    if (typeof target[key] === 'string') {
      target[key] = transform(target[key])
    }
  }
}

interface CommunityBrandedPath {
  path: string[]
  replacement: string
  pattern?: RegExp
  wildcardLeaves?: boolean
}

const COMMUNITY_BRANDED_PATHS: CommunityBrandedPath[] = [
  { path: ['aside', 'appExit'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['base', 'helperBinaryMissing'], replacement: `reinstall ${COMMUNITY_BRAND_NAME}`, pattern: /reinstall FlyEnv\b/g },
  { path: ['base', 'dataDirectoryRecoveryFailed'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['base', 'versionDeleteManual'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['cron', 'flyenvTask'], replacement: COMMUNITY_SHORT_NAME },
  { path: ['menu', 'app'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['menu', 'hide'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['menu', 'quit'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['menu', 'front'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['menu', 'needInstallHelper'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['mysql', 'savePasswordTips'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['podman', 'podmanErrorTips'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['service', 'linuxFtpUnmanagedRoot'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['service', 'setByApp'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['service', 'setByNoApp'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'pluginsUpdateFlyEnv'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'pluginsDescription'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'pluginsThirdPartyWarning'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'pluginsRestartTip'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'pluginsRestartConfirm'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'autoHideTips'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'autoLaunchTips'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'langTips'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'linuxHelperScope'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'windowsElevationMethodTips'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'windowsPrivilege', 'unselected'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'windowsPrivilege', 'elevated'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'windowsPrivilege', 'operations', 'ensureFlyEnvDataDirectory'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'windowsPrivilege', 'operations', 'setAutoStartWin'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['setup', 'moduleOnboarding', 'description'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['mcp', 'description'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['mcp', 'autoStartTip'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['mcp', 'allowRemoteTip'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['mcp', 'allowRemoteWarning'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['mcp', 'addToClientTip'], replacement: COMMUNITY_SHORT_NAME },
  { path: ['mcp', 'stdioConfigTip'], replacement: COMMUNITY_SHORT_NAME },
  { path: ['mcp', 'toolDescriptions'], replacement: COMMUNITY_SHORT_NAME, wildcardLeaves: true },
  { path: ['versionmanager', 'brewErrorTips'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['versionmanager', 'brewUpgradeImpact'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['feedback', 'about', 'thanks'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['feedback', 'about', 'starSponsor'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['flutter', 'androidSdkInstallHint'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['flutter', 'androidSdkAfterInstall'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['flutter', 'sourceFlyenv'], replacement: COMMUNITY_BRAND_NAME },
  {
    path: ['setup', 'windowsPrivilege', 'operations', 'autoStartEnable'],
    replacement: COMMUNITY_BRAND_NAME
  },
  {
    path: ['setup', 'windowsPrivilege', 'operations', 'autoStartDisable'],
    replacement: COMMUNITY_BRAND_NAME
  },
  { path: ['update', 'update-available-message'], replacement: COMMUNITY_BRAND_NAME },
  { path: ['tools', 'systemProxyCheck'], replacement: COMMUNITY_BRAND_NAME }
]

/**
 * Apply community-specific branding overrides to user-visible i18n messages.
 * Official FlyEnv builds (community=false) receive the messages untouched.
 */
export function applyCommunityBrandingToMessages<T extends Record<string, any>>(
  messages: T,
  community = isCommunityEdition()
): T {
  if (!community || !messages || typeof messages !== 'object') {
    return messages
  }
  for (const entry of COMMUNITY_BRANDED_PATHS) {
    const transform = (value: string) =>
      replaceBrandWord(value, entry.replacement, entry.pattern)
    if (entry.wildcardLeaves) {
      replaceObjectLeafStrings(messages, entry.path, transform)
    } else {
      replaceNestedString(messages, entry.path, transform)
    }
  }
  return messages
}
