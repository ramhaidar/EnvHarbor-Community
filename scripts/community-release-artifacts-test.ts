/**
 * Unit tests for the release artifact validator. The real build directory is validated by
 * `yarn validate:release-artifacts`; these tests use throwaway trees so the rules themselves
 * are checked without a 5-minute build.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import {
  expectedArtifacts,
  sha256File,
  validateArtifactNames,
  metadataProblems,
  validateNoUnusedCrypto,
  validateNoUpdaterConfig,
  validateNoUpdateFeedInReleaseDir,
  validateNotices,
  validateReleaseDirectory,
  writeChecksums
} from './community-release-artifacts'
import { createArchive } from './lib/archive-tool'
import {
  NATIVE_SOURCE_BUNDLE_NAME,
  assembleNativeSourceBundle
} from './assemble-libvips-source'
import type { NativeComponent } from './native-compliance'

const workDir = mkdtempSync(join(tmpdir(), 'envforge-release-artifacts-'))
const version = '4.21.1'
const expected = expectedArtifacts(version)

test.after(() => rmSync(workDir, { recursive: true, force: true }))

const makeTree = () => {
  const dir = mkdtempSync(join(workDir, 'tree-'))
  writeFileSync(join(dir, expected.setup), 'setup-body')
  const resources = join(dir, 'win-unpacked', 'resources')
  mkdirSync(join(resources, 'legal'), { recursive: true })
  for (const name of ['LICENSE', 'THIRD_PARTY_NOTICES.md', 'license-inventory.md']) {
    writeFileSync(join(resources, 'legal', name), `notice: ${name}`)
  }
  // The packaged licence directory is exactly what the builder copies from build/legal:
  // the licence texts, the per-component notices and the compliance manifest.
  cpSync('build/legal', join(resources, 'legal', 'licenses'), { recursive: true })
  // A clean packaged archive: the crypto checks must pass on a realistic tree.
  writeFileSync(join(resources, 'app.asar'), 'packaged application bytes')
  const libDir = join(
    resources,
    'app.asar.unpacked',
    'node_modules',
    '@img',
    'sharp-win32-x64',
    'lib'
  )
  mkdirSync(libDir, { recursive: true })
  writeFileSync(join(libDir, 'libvips-42.dll'), 'dll-bytes')
  writeFileSync(join(libDir, 'libvips-cpp-8.18.7.dll'), 'cpp-dll-bytes')

  const srcStage = mkdtempSync(join(workDir, 'src-stage-'))
  for (const entry of [
    'SOURCE-MANIFEST.json',
    'LGPL-2.1.txt',
    'Apache-2.0-sharp-win32-x64.txt',
    'sharp-win32-x64-versions.json',
    'libvips-8.18.7.tar.gz',
    'sharp-libvips-1.3.4.tar.gz',
    'build-win64-mxe-8.18.7.tar.gz'
  ]) {
    writeFileSync(join(srcStage, entry), `stub:${entry}`)
  }
  createArchive(join(dir, expected.libvipsSource), srcStage)
  return { dir, resources }
}

const nativeComponents = (): Array<NativeComponent & { sourceSha256: string }> =>
  ['glib', 'heif'].map((id) => ({
    id,
    name: id,
    version: '1.0.0',
    license: 'LGPL-3.0-or-later',
    sourceUrl: `https://example.invalid/${id}.tar.gz`,
    sourceFile: `${id}-1.0.0.tar.gz`,
    sourceSha256: '',
    licenseMember: `${id}-1.0.0/COPYING`,
    needsCorrespondingSource: true
  }))

/** Assemble a structurally valid native source bundle into a release tree. */
const addNativeSource = async (dir: string): Promise<NativeComponent[]> => {
  const components = nativeComponents()
  const cacheDir = mkdtempSync(join(workDir, 'native-cache-'))
  for (const component of components) {
    const stage = mkdtempSync(join(workDir, 'native-stage-'))
    writeFileSync(join(stage, 'README'), `source for ${component.id}`)
    const archive = join(cacheDir, component.sourceFile)
    createArchive(archive, stage)
    // A blank pin is a hard failure, so the fixture pins the bytes it just wrote.
    component.sourceSha256 = createHash('sha256').update(readFileSync(archive)).digest('hex')
  }
  await assembleNativeSourceBundle({ outDir: dir, cacheDir, components })
  return components
}

test('the expected names are derived from the version, not hard-coded', () => {
  assert.equal(expected.setup, 'EnvHarbor-Community-Setup-4.21.1.exe')
  assert.equal(expectedArtifacts('5.0.0').setup, 'EnvHarbor-Community-Setup-5.0.0.exe')
})

test('the expected installer passes', () => {
  assert.deepEqual(validateArtifactNames([expected.setup, 'SHA256SUMS.txt'], version), [])
})

test('a missing installer, a retired portable executable or a stray executable fails', () => {
  assert.match(validateArtifactNames(['SHA256SUMS.txt'], version).join(' '), /missing installer/)
  assert.match(
    validateArtifactNames([expected.setup, 'EnvHarbor-Community-Portable-4.21.1.exe'], version).join(
      ' '
    ),
    /unexpected executables.*EnvHarbor-Community-Portable-4\.21\.1\.exe/
  )
  const stray = validateArtifactNames(
    [expected.setup, 'FlyEnv-Setup-4.21.1.exe'],
    version
  )
  assert.match(stray.join(' '), /unexpected executables.*FlyEnv-Setup/)
})

test('a differently named version fails', () => {
  const problems = validateArtifactNames(
    ['EnvHarbor-Community-Setup-4.20.0.exe', 'EnvHarbor-Community-Portable-4.21.1.exe'],
    version
  )
  assert.match(problems.join(' '), /missing installer/)
  assert.match(problems.join(' '), /unexpected executables/)
})

test('notices must be inside the package', () => {
  const { resources } = makeTree()
  assert.deepEqual(validateNotices(resources), [])

  rmSync(join(resources, 'legal', 'THIRD_PARTY_NOTICES.md'))
  assert.match(validateNotices(resources).join(' '), /THIRD_PARTY_NOTICES/)

  writeFileSync(join(resources, 'legal', 'LICENSE'), '')
  assert.match(validateNotices(resources).join(' '), /empty: LICENSE/)
})

test('missing legal directory is reported once, clearly', () => {
  const { resources } = makeTree()
  rmSync(join(resources, 'legal'), { recursive: true, force: true })
  const problems = validateNotices(resources)
  assert.equal(problems.length, 1)
  assert.match(problems[0], /notices directory is missing/)
})

test('an updater configuration or upstream feed fails validation', () => {
  const { resources } = makeTree()
  assert.deepEqual(validateNoUpdaterConfig(resources), [])

  writeFileSync(join(resources, 'app-update.yml'), 'provider: github')
  assert.match(validateNoUpdaterConfig(resources).join(' '), /app-update\.yml/)

  rmSync(join(resources, 'app-update.yml'))
  writeFileSync(join(resources, 'latest.yml'), 'version: 9.9.9')
  assert.match(validateNoUpdaterConfig(resources).join(' '), /upstream update feed/)
})

test('an auto-update descriptor beside the artifacts fails validation', () => {
  const { dir } = makeTree()
  assert.deepEqual(validateNoUpdateFeedInReleaseDir(dir), [])

  writeFileSync(join(dir, 'latest.yml'), 'version: 9.9.9')
  assert.match(validateNoUpdateFeedInReleaseDir(dir).join(' '), /auto-update feed must not ship/)

  rmSync(join(dir, 'latest.yml'))
  writeFileSync(join(dir, 'latest-x.yml'), 'version: 9.9.9')
  assert.match(validateNoUpdateFeedInReleaseDir(dir).join(' '), /auto-update feed must not ship/)

  rmSync(join(dir, 'latest-x.yml'))
  writeFileSync(join(dir, expected.setup + '.blockmap'), 'blockmap')
  assert.match(validateNoUpdateFeedInReleaseDir(dir).join(' '), /block map must not ship/)

  rmSync(join(dir, expected.setup + '.blockmap'))
  writeFileSync(join(dir, 'builder-debug.yml'), 'debug')
  assert.deepEqual(validateNoUpdateFeedInReleaseDir(dir), [])
})

test('a release directory carrying an update descriptor fails end to end', () => {
  const { dir } = makeTree()
  writeFileSync(join(dir, 'latest.yml'), 'version: 9.9.9')
  const { problems } = validateReleaseDirectory(dir, '4.21.1', { checkMetadata: false })
  assert.match(problems.join(' '), /auto-update feed must not ship/)
})

test('checksums cover exactly the listed artifacts and verify', () => {
  const { dir } = makeTree()
  const body = writeChecksums(dir, [expected.setup, expected.libvipsSource])
  assert.match(body, /EnvHarbor-Community-libvips-8\.18\.7-source\.tar\.gz/)
  assert.match(body, /EnvHarbor-Community-Setup-4\.21\.1\.exe/)

  const written = readFileSync(join(dir, 'SHA256SUMS.txt'), 'utf8')
  assert.equal(written, body)
  for (const line of body.trimEnd().split('\n')) {
    const [digest, name] = line.split(' *')
    assert.equal(sha256File(join(dir, name)), digest)
  }
})

test('a complete tree passes the whole validator and gets checksums', async () => {
  const { dir } = makeTree()
  const components = await addNativeSource(dir)
  const { problems } = validateReleaseDirectory(dir, version, {
    checkMetadata: false,
    nativeComponents: components
  })
  assert.deepEqual(problems, [])
  const sums = readFileSync(join(dir, 'SHA256SUMS.txt'), 'utf8')
  assert.ok(sums.includes(expected.setup))
  assert.ok(sums.includes(NATIVE_SOURCE_BUNDLE_NAME))
})

test('an incomplete tree fails the whole validator and writes no checksums', () => {
  const { dir } = makeTree()
  rmSync(join(dir, expected.setup))
  const { problems } = validateReleaseDirectory(dir, version, { checkMetadata: false })
  assert.match(problems.join(' '), /missing installer/)
  assert.throws(() => readFileSync(join(dir, 'SHA256SUMS.txt'), 'utf8'))
})

test('a missing release directory is a failure, not a crash', () => {
  const { problems } = validateReleaseDirectory(join(workDir, 'does-not-exist'), version)
  assert.match(problems[0], /release directory does not exist/)
})

test('a packaged asar with the retired key header is rejected', () => {
  const dir = join(workDir, 'crypto-bad')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'app.asar'), Buffer.from('prefix -----BEGIN RSA PRIVATE KEY----- suffix'))
  const problems = validateNoUnusedCrypto(dir)
  assert.equal(problems.length, 1)
  assert.match(problems[0], /RSA private key header/)
})

test('an unpacked node-rsa module is rejected', () => {
  const dir = join(workDir, 'crypto-unpacked')
  mkdirSync(join(dir, 'app.asar.unpacked', 'node_modules', 'node-rsa'), { recursive: true })
  writeFileSync(join(dir, 'app.asar'), Buffer.from('clean archive'))
  const problems = validateNoUnusedCrypto(dir)
  assert.equal(problems.length, 1)
  assert.match(problems[0], /node-rsa is still unpacked/)
})

test('a clean packaged tree passes and a missing asar is reported', () => {
  const clean = join(workDir, 'crypto-clean')
  mkdirSync(clean, { recursive: true })
  writeFileSync(join(clean, 'app.asar'), Buffer.from('nothing secret here'))
  assert.deepEqual(validateNoUnusedCrypto(clean), [])
  const empty = join(workDir, 'crypto-empty')
  mkdirSync(empty, { recursive: true })
  assert.match(validateNoUnusedCrypto(empty)[0], /app.asar is missing/)
})

test('packaged metadata must agree with the declared version', () => {
  const good = {
    file: 'EnvHarbor-Community-Setup-4.21.1.exe',
    company: 'EnvHarbor Community contributors',
    product: 'EnvHarbor Community',
    copyright: 'Copyright 2026 EnvHarbor Community contributors',
    version: '4.21.1'
  }
  assert.deepEqual(metadataProblems([good], '4.21.1'), [])
  const stale = { ...good, version: '4.21.0' }
  assert.match(metadataProblems([stale], '4.21.1').join(' '), /FileVersion/)
  const upstream = { ...good, company: 'Pengfei Xu' }
  assert.match(metadataProblems([upstream], '4.21.1').join(' '), /upstream author/)
})

test('missing replaceable libvips shared library fails validation', () => {
  const { dir, resources } = makeTree()
  rmSync(
    join(resources, 'app.asar.unpacked', 'node_modules', '@img', 'sharp-win32-x64', 'lib', 'libvips-42.dll')
  )
  const { problems } = validateReleaseDirectory(dir, version, { checkMetadata: false })
  assert.match(problems.join(' '), /replaceable shared library is missing.*libvips-42\.dll/)
})

test('missing or incomplete libvips source bundle fails validation', () => {
  const { dir } = makeTree()
  rmSync(join(dir, expected.libvipsSource))
  const { problems } = validateReleaseDirectory(dir, version, { checkMetadata: false })
  assert.match(problems.join(' '), /missing libvips source bundle/)
})

test('a packaged build without one component notice fails validation', () => {
  const { dir, resources } = makeTree()
  rmSync(join(resources, 'legal', 'licenses', 'notices', 'glib.txt'))
  const { problems } = validateReleaseDirectory(dir, version, { checkMetadata: false })
  assert.match(
    problems.join('\n'),
    /native compliance: component notice is missing: notices.glib\.txt/,
    'the missing per-component notice must be reported by the packaged-compliance gate'
  )
})

test('a packaged build without LGPL-3.0 fails, because libvips is used under LGPLv3', () => {
  const { dir, resources } = makeTree()
  rmSync(join(resources, 'legal', 'licenses', 'LGPL-3.0.txt'))
  const { problems } = validateReleaseDirectory(dir, version, { checkMetadata: false })
  assert.match(
    problems.join('\n'),
    /native compliance: required licence text is missing: LGPL-3\.0\.txt/
  )
})

test('the preserved build can be validated with the native gate explicitly waived', () => {
  const { dir, resources } = makeTree()
  rmSync(join(resources, 'legal', 'licenses', 'notices'), { recursive: true, force: true })
  rmSync(join(resources, 'legal', 'licenses', 'COMPLIANCE-MANIFEST.json'))
  const { problems, notes } = validateReleaseDirectory(dir, version, {
    checkMetadata: false,
    requireNativeCompliance: false
  })
  assert.deepEqual(problems, [])
  assert.match(notes.join('\n'), /native compliance notices NOT required/)
})

test('strict mode fails when the native corresponding-source bundle is absent', () => {
  const { dir } = makeTree()
  const { problems } = validateReleaseDirectory(dir, version, {
    checkMetadata: false,
    requireNativeSource: true
  })
  assert.match(
    problems.join(' '),
    /required native corresponding-source bundle is missing: EnvHarbor-Community-native-source-8\.18\.7\.tar\.gz/
  )
})

test('historical mode waives the native source requirement with a note', () => {
  const { dir } = makeTree()
  const { problems, notes } = validateReleaseDirectory(dir, version, {
    checkMetadata: false,
    requireNativeCompliance: false
  })
  assert.deepEqual(problems, [])
  assert.match(notes.join('\n'), /native corresponding-source bundle NOT required/)
})

test('strict mode reports a present but structurally invalid native source bundle', () => {
  const { dir } = makeTree()
  rmSync(join(dir, NATIVE_SOURCE_BUNDLE_NAME), { force: true })
  const stage = mkdtempSync(join(workDir, 'bad-native-'))
  writeFileSync(join(stage, 'README'), 'not a corresponding-source bundle')
  createArchive(join(dir, NATIVE_SOURCE_BUNDLE_NAME), stage)
  const { problems } = validateReleaseDirectory(dir, version, { checkMetadata: false })
  assert.match(problems.join('\n'), /native source bundle is missing SOURCE-MANIFEST\.json/)
})
