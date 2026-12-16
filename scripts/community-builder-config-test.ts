import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('community Windows build config uses a distinct app identity', async () => {
  const { default: communityConfig } = await import('../configs/electron-builder.win.community')

  assert.equal(communityConfig.productName, 'EnvHarbor Community')
  assert.equal(communityConfig.executableName, 'EnvHarbor')
  assert.equal(communityConfig.appId, 'org.envharbor.community')
  assert.equal(communityConfig.directories?.output, 'release-community')
  assert.equal(communityConfig.nsis?.artifactName, 'EnvHarbor-Community-Setup-${version}.${ext}')
  assert.equal(communityConfig.nsis?.include, 'build/installer.community.nsh')
  assert.equal(communityConfig.portable, undefined, 'the single-file portable target is retired')
  assert.deepEqual(communityConfig.win?.target, [{ target: 'nsis', arch: ['x64'] }])
  assert.deepEqual(communityConfig.publish, [])
})

test('Windows community build entrypoint never selects official product identity', async () => {
  const { default: communityConfig } = await import('../configs/electron-builder.win.community')

  assert.equal(communityConfig.productName, 'EnvHarbor Community')
  assert.equal(communityConfig.executableName, 'EnvHarbor')
  assert.equal(communityConfig.appId, 'org.envharbor.community')
  assert.equal(communityConfig.directories?.output, 'release-community')
  assert.notEqual(communityConfig.productName, 'FlyEnv')
  assert.notEqual(communityConfig.appId, 'phpstudy.xpfme.com')
})

test('Windows community build target selector builds only the installer target', async () => {
  const { resolveCommunityWinTargets } = await import('./app-builder-win-community')
  assert.deepEqual(resolveCommunityWinTargets([], {}), ['nsis'])
  assert.deepEqual(resolveCommunityWinTargets(['--target=nsis'], {}), ['nsis'])
  assert.deepEqual(resolveCommunityWinTargets(['--target=all'], {}), ['nsis'])
  assert.deepEqual(resolveCommunityWinTargets([], { ENVFORGE_WIN_TARGET: 'nsis' }), ['nsis'])
  assert.throws(
    () => resolveCommunityWinTargets(['--target=portable'], {}),
    /single-file Windows portable target is retired/
  )
  assert.throws(() => resolveCommunityWinTargets(['--target=dmg'], {}), /Unsupported Windows community target/)
})

test('community macOS build config uses an EnvHarbor identity and states the built architecture', async () => {
  const { default: communityConfig } = await import('../configs/electron-builder.mac.community')

  assert.equal(communityConfig.productName, 'EnvHarbor Community')
  assert.equal(communityConfig.executableName, 'EnvHarbor')
  assert.equal(communityConfig.appId, 'org.envharbor.community')
  assert.equal(communityConfig.directories?.output, 'release-community')
  assert.deepEqual(communityConfig.publish, [])
  assert.equal(communityConfig.mac?.identity, null, 'community builds are not Developer ID signed')
  assert.equal(communityConfig.mac?.notarize, false)
  assert.equal(communityConfig.afterSign, undefined, 'no notarization hook may run')

  const configuredArch = process.env.ENVFORGE_MAC_ARCH ?? process.env.FLYENV_MAC_BUILD_ARCH
  const expectedArch = configuredArch === 'arm64' || (configuredArch !== 'x64' && process.arch === 'arm64') ? 'arm64' : 'x64'
  assert.equal(communityConfig.artifactName, `EnvHarbor-Community-\${version}-mac-${expectedArch}.\${ext}`)
  assert.deepEqual(communityConfig.mac?.target, [
    { target: 'dmg', arch: [expectedArch] },
    { target: 'zip', arch: [expectedArch] }
  ])
  assert.ok(
    (communityConfig.extraResources as any[]).some((entry) => entry.to === 'legal/LICENSE'),
    'notices travel with the application'
  )
})

test('community Linux build config uses an EnvHarbor identity and names packages for the community', async () => {
  const { default: communityConfig } = await import('../configs/electron-builder.linux.community')

  assert.equal(communityConfig.productName, 'EnvHarbor Community')
  assert.equal(communityConfig.executableName, 'EnvHarbor')
  assert.equal(communityConfig.appId, 'org.envharbor.community')
  assert.equal(communityConfig.directories?.output, 'release-community')
  // In the installed builder, absent publish and [] both fall through to GitHub
  // inference and write app-update.yml into the packages; only explicit null
  // opts out (PublishManager.getPublishConfigs). The linux-level key must also
  // stay unset so resolution reaches the top-level null.
  assert.equal(communityConfig.publish, null)
  assert.equal(communityConfig.linux?.publish ?? null, null)
  const { excludePublish } = await import('../configs/electron-builder.linux.community')
  assert.deepEqual(
    excludePublish({ publish: { provider: 'github' }, name: 'fixture' }),
    { name: 'fixture' },
    'an inherited publish setting is excluded, never carried into the community config'
  )
  const expectedArch = process.arch === 'arm64' ? 'arm64' : 'x64'
  assert.equal(communityConfig.artifactName, `EnvHarbor-Community-\${version}-linux-${expectedArch}.\${ext}`)
  assert.equal(communityConfig.deb?.packageName, 'envharbor-community')
  assert.equal(communityConfig.rpm?.packageName, 'envharbor-community')
  // AppImage is built but held at the stage: its squashed payload cannot be re-packed for
  // corresponding-source inclusion yet, so the stage refuses it (see the format policy).
  assert.deepEqual(
    (communityConfig.linux?.target as any[]).map((entry) => entry.target),
    ['deb', 'rpm', 'AppImage']
  )
  assert.equal(communityConfig.linux?.desktop?.entry?.Name, 'EnvHarbor Community')
  assert.equal(
    communityConfig.linux?.maintainer,
    'EnvHarbor Community contributors <49301219+ramhaidar@users.noreply.github.com>',
    'FPM deb/rpm targets require a maintainer; the installed builder prefers linux.maintainer over an author email'
  )
  assert.match(
    communityConfig.linux?.maintainer ?? '',
    /^[^<>\s][^<>]* <[^@<>\s]+@[^@<>\s]+>$/,
    'maintainer must be a nonempty Name <email> value'
  )
  assert.equal(
    'Exec' in (communityConfig.linux?.desktop?.entry ?? {}),
    false,
    'electron-builder 26 rejects desktop.entry.Exec; the launcher command is derived from executableName'
  )
  assert.equal(
    communityConfig.linux?.executableName,
    'EnvHarbor',
    'the AppImage target requires linux.executableName; without it the build aborts before deb/rpm'
  )
  assert.equal(communityConfig.linux?.desktop?.entry?.Icon, 'org.envharbor.community')
  assert.ok(
    (communityConfig.extraResources as any[]).some((entry) => entry.to === 'legal/LICENSE'),
    'notices travel with the application'
  )
})

test('community NSIS include script places /S before mode flag and supports silent uninstall', () => {
  const nsh = readFileSync('build/installer.community.nsh', 'utf8')
  assert.doesNotMatch(nsh, /^\s*RequestExecutionLevel\s+admin/im)
  assert.match(nsh, /QuietUninstallString\s+'"\$INSTDIR\\\$\{UNINSTALL_FILENAME\}"\s+\/S\s+\$0'/)
  assert.match(nsh, /!macro\s+customUnInit[\s\S]*SetSilent\s+silent/)
})

test('the macOS community build sizes the child heap from host RAM and sequences its phases', () => {
  const wrapper = readFileSync('scripts/run-community-build-mac.mjs', 'utf8')
  assert.match(wrapper, /hw\.memsize/, 'host RAM is measured, not guessed')
  assert.match(wrapper, /--max-old-space-size=/, 'the build child gets a bounded heap')
  assert.match(wrapper, /--max-old-space-size=/)
  assert.match(wrapper, /existingNodeOptions/, 'caller NODE_OPTIONS are preserved')
  assert.match(
    wrapper,
    /electron\/app-builder-mac-community\.mjs[\s\S]{0,120}childEnv/,
    'the sized environment reaches the build child'
  )
  assert.match(wrapper, /getHeapStatistics\(\)\.heap_size_limit/, 'the effective limit is logged')

  const builder = readFileSync('scripts/app-builder-mac-community.ts', 'utf8')
  assert.doesNotMatch(builder, /Promise\.all\(\[packMain\(\), viteBuild/, 'phases are sequenced, not concurrent')
  assert.match(builder, /await packMain\(\)[\s\S]*await viteBuild\(viteConfig\.buildConfig\)/)
})
