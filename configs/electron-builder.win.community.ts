import type { Configuration } from 'electron-builder'
import { existsSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import productionConfig from './electron-builder.win'

const artifactName = 'EnvHarbor-Community-Setup-${version}.${ext}'

const config: Configuration = {
  ...productionConfig,
  productName: 'EnvHarbor Community',
  executableName: 'EnvHarbor',
  appId: 'org.envharbor.community',
  // `node-rsa` is no longer imported anywhere in the shipped bundles: it existed only to
  // obfuscate the local site list with an embedded private key, which is gone. Dropping it
  // from the package removes unused RSA code (and its PEM boundary strings) from the
  // artifact. The dependency stays declared so `yarn.lock` does not change.
  files: [...(productionConfig.files ?? []), '!node_modules/node-rsa/**'],
  directories: {
    ...productionConfig.directories,
    output: 'release-community'
  },
  artifactName,
  // Reuse bundled node-pty prebuilds; rebuilding requires unavailable Spectre libraries.
  npmRebuild: false,
  win: {
    ...productionConfig.win,
    artifactName,
    // Community builds ship their own original mark, never the upstream icon.
    icon: 'build/icons/envharbor/envharbor.ico',
    // Community builds are distributed unsigned until a separate signing policy exists.
    signExecutable: false,
    // The single-file portable target is retired: its NSIS stub re-extracts the
    // whole application on every launch (~5.5 s). The extractable ZIP assembled
    // from the installer payload is the portable distribution.
    target: [
      {
        target: 'nsis',
        arch: ['x64']
      }
    ]
  },
  nsis: {
    ...productionConfig.nsis,
    artifactName,
    include: 'build/installer.community.nsh',
    installerIcon: 'build/icons/envharbor/envharbor.ico',
    uninstallerIcon: 'build/icons/envharbor/envharbor.ico',
    installerHeaderIcon: 'build/icons/envharbor/envharbor.ico',
    installerSidebar: 'build/icons/envharbor/installerSidebar.bmp',
    installerHeader: 'build/icons/envharbor/installerHeader.bmp'
  },
  // Notices travel with the application, not only with the release page: the installed
  // build must carry the same material the attachments carry.
  extraResources: [
    { from: 'LICENSE', to: 'legal/LICENSE' },
    { from: 'THIRD_PARTY_NOTICES.md', to: 'legal/THIRD_PARTY_NOTICES.md' },
    { from: 'docs/release/license-inventory.md', to: 'legal/license-inventory.md' },
    { from: 'build/legal', to: 'legal/licenses' }
  ],
  // Community builds never poll the official FlyEnv update feed.
  publish: [],
  // electron-builder still emits resources/app-update.yml for the inherited publish
  // provider. A community build must not carry any update endpoint at all, so the
  // file is removed after the app directory is packed and before the targets are
  // built into the installer.
  afterPack: async (context) => {
    const file = join(context.appOutDir, 'resources', 'app-update.yml')
    if (existsSync(file)) {
      unlinkSync(file)
      console.log('community build: removed foreign resources/app-update.yml')
    }
  }
}

// The inherited production config still declares the upstream FlyEnv portable
// block; community builds never request that target, so drop it entirely.
delete config.portable

export default config
