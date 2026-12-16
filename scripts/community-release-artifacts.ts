/**
 * Validates the packaged Windows artifacts before anything is published.
 *
 * Run after `yarn build:win:community`:
 *   yarn validate:release-artifacts
 *
 * It asserts the properties a release depends on and nothing else:
 *  - exactly the expected installer, named from package.json, and no other executable;
 *  - publisher metadata identifies EnvHarbor Community (Windows only);
 *  - the required notice files are inside the packaged application, not only in the repo;
 *  - no upstream/FlyEnv update configuration was carried into the package;
 *  - SHA256SUMS.txt is written over the final artifacts.
 *
 * Exit code 1 means the build must not be released.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { listArchiveEntries } from './lib/archive-tool'
import { NATIVE_COMPONENTS, validateNativeCompliance, type NativeComponent } from './native-compliance'
import { validateNativeSourceBundle } from './assemble-libvips-source'

export const RELEASE_DIR = 'release-community'

/** The LGPL/MPL corresponding-source bundle, once a build produces one. */
export const NATIVE_SOURCE_ARTIFACT = 'EnvHarbor-Community-native-source-8.18.7.tar.gz'

export type ArtifactExpectation = {
  setup: string
  executable: string
  libvipsSource: string
}

export const expectedArtifacts = (version: string): ArtifactExpectation => ({
  setup: `EnvHarbor-Community-Setup-${version}.exe`,
  executable: 'EnvHarbor.exe',
  libvipsSource: 'EnvHarbor-Community-libvips-8.18.7-source.tar.gz'
})

export const readVersion = (): string => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  if (typeof pkg.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(pkg.version)) {
    throw new Error(`package.json version is not a release version: ${String(pkg.version)}`)
  }
  return pkg.version
}

/** Exactly the expected installer, nothing else. The single-file portable is retired. */
export const validateArtifactNames = (files: string[], version: string): string[] => {
  const expected = expectedArtifacts(version)
  const problems: string[] = []
  const executables = files.filter((f) => f.toLowerCase().endsWith('.exe'))
  if (!executables.includes(expected.setup)) {
    problems.push(`missing installer ${expected.setup}`)
  }
  const unexpected = executables.filter((f) => f !== expected.setup)
  if (unexpected.length > 0) {
    problems.push(`unexpected executables: ${unexpected.join(', ')}`)
  }
  return problems
}

const noticeFiles = [
  'LICENSE',
  'THIRD_PARTY_NOTICES.md',
  'license-inventory.md',
  join('licenses', 'LGPL-2.1.txt'),
  join('licenses', 'Apache-2.0-sharp-win32-x64.txt')
]

export const validateNotices = (unpackedResources: string): string[] => {
  const problems: string[] = []
  const legalDir = join(unpackedResources, 'legal')
  if (!existsSync(legalDir)) {
    return [`packaged notices directory is missing: ${legalDir}`]
  }
  for (const name of noticeFiles) {
    const file = join(legalDir, name)
    if (!existsSync(file)) {
      problems.push(`packaged notice file is missing: ${name}`)
      continue
    }
    if (statSync(file).size === 0) {
      problems.push(`packaged notice file is empty: ${name}`)
    }
  }
  return problems
}

/**
 * The native-component notice set (per-component licence texts plus the compliance
 * manifest) must reach `resources/legal/licenses`, which is where the community builder
 * copies `build/legal`. A packaged build without it is not distributable.
 */
export const validatePackagedNativeCompliance = (unpackedResources: string): string[] => {
  const legalDir = join(unpackedResources, 'legal', 'licenses')
  return validateNativeCompliance(legalDir).map((problem) => `native compliance: ${problem}`)
}

/** No update endpoint may exist inside the packaged application. */
export const validateNoUpdaterConfig = (unpackedResources: string): string[] => {
  const problems: string[] = []
  const forbidden = ['app-update.yml', 'app-update.yaml']
  for (const name of forbidden) {
    if (existsSync(join(unpackedResources, name))) {
      problems.push(`update configuration must not ship: resources/${name}`)
    }
  }
  for (const name of readdirSync(unpackedResources)) {
    if (/^latest(-.*)?\.ya?ml$/i.test(name)) {
      problems.push(`upstream update feed must not ship: resources/${name}`)
    }
  }
  return problems
}

/**
 * Auto-update publishing descriptors must never leave the build. electron-builder writes
 * `latest.yml` and `*.blockmap` beside the artifacts even when the packaged app has no
 * updater, and uploading the release directory would publish an update feed pointing at
 * this build. The community edition ships no update endpoint, so these cannot travel.
 */
export const validateNoUpdateFeedInReleaseDir = (dir: string): string[] => {
  const problems: string[] = []
  if (!existsSync(dir)) {
    return [`release directory is missing: ${dir}`]
  }
  for (const name of readdirSync(dir)) {
    if (/^latest(-.*)?\.ya?ml$/i.test(name)) {
      problems.push(`auto-update feed must not ship beside the artifacts: ${name}`)
    } else if (/\.blockmap$/i.test(name)) {
      problems.push(`auto-update block map must not ship beside the artifacts: ${name}`)
    }
  }
  return problems
}

/**
 * The embedded RSA key and the library that used it must not reach an artifact. The
 * dependency stays declared in package.json (so `yarn.lock` is untouched) but is
 * excluded from the package, and nothing in the shipped bundles imports it any more.
 */
export const validateNoUnusedCrypto = (unpackedResources: string): string[] => {
  const problems: string[] = []
  const asar = join(unpackedResources, 'app.asar')
  if (!existsSync(asar)) {
    return [`app.asar is missing from ${unpackedResources}`]
  }
  const bytes = readFileSync(asar)
  if (bytes.includes(Buffer.from('BEGIN RSA PRIVATE KEY'))) {
    problems.push('app.asar still contains an RSA private key header')
  }
  const modules = join(unpackedResources, 'app.asar.unpacked', 'node_modules', 'node-rsa')
  if (existsSync(modules)) {
    problems.push('node-rsa is still unpacked into the artifact')
  }
  return problems
}

/**
 * Verifies that LGPL-covered libvips shared libraries remain unpacked as standalone
 * files so users can replace them with compatible builds.
 */
export const validateLibvipsSharedLibraries = (unpackedResources: string): string[] => {
  const problems: string[] = []
  const libDir = join(
    unpackedResources,
    'app.asar.unpacked',
    'node_modules',
    '@img',
    'sharp-win32-x64',
    'lib'
  )
  for (const dll of ['libvips-42.dll', 'libvips-cpp-8.18.7.dll']) {
    const dllPath = join(libDir, dll)
    if (!existsSync(dllPath)) {
      problems.push(`replaceable shared library is missing: ${dllPath}`)
    } else if (statSync(dllPath).size === 0) {
      problems.push(`replaceable shared library is empty: ${dllPath}`)
    }
  }
  return problems
}

/**
 * Verifies that the corresponding-source bundle for libvips/sharp-libvips/build-win64-mxe
 * is present and contains its mandatory manifest, licenses, and source archives.
 */
export const validateLibvipsSourceBundle = (dir: string, version: string): string[] => {
  const problems: string[] = []
  const expected = expectedArtifacts(version)
  const bundlePath = join(dir, expected.libvipsSource)
  if (!existsSync(bundlePath)) {
    return [`missing libvips source bundle: ${expected.libvipsSource}`]
  }
  if (statSync(bundlePath).size === 0) {
    return [`empty libvips source bundle: ${expected.libvipsSource}`]
  }
  try {
    const listing = listArchiveEntries(bundlePath)
    const members = listing.map((entry) => entry.replace(/[\\/]+/g, '/').replace(/^\.\//, ''))
    for (const requiredEntry of [
      'SOURCE-MANIFEST.json',
      'LGPL-2.1.txt',
      'Apache-2.0-sharp-win32-x64.txt',
      'sharp-win32-x64-versions.json',
      'libvips-8.18.7.tar.gz',
      'sharp-libvips-1.3.4.tar.gz',
      'build-win64-mxe-8.18.7.tar.gz'
    ]) {
      if (!members.includes(requiredEntry)) {
        problems.push(`libvips source bundle is missing ${requiredEntry}`)
      }
    }
  } catch (error) {
    problems.push(`failed to inspect ${expected.libvipsSource}: ${String(error)}`)
  }
  return problems
}

/** Publisher metadata read from the built binaries. Windows only; reports NOT RUN elsewhere. */
export const validateMetadata = (paths: string[]): { problems: string[]; note: string } => {
  if (process.platform !== 'win32') {
    return { problems: [], note: `metadata check NOT RUN on ${process.platform}` }
  }
  const script = [
    "$ErrorActionPreference='Stop'",
    '$paths = $env:ENVFORGE_ARTIFACT_PATHS | ConvertFrom-Json',
    '$out=@()',
    'foreach ($p in $paths) {',
    '  $i = Get-Item -LiteralPath $p',
    '  $out += [pscustomobject]@{',
    '    file = $i.Name',
    '    company = $i.VersionInfo.CompanyName',
    '    product = $i.VersionInfo.ProductName',
    '    description = $i.VersionInfo.FileDescription',
    '    copyright = $i.VersionInfo.LegalCopyright',
    '    version = $i.VersionInfo.FileVersion',
    '  }',
    '}',
    '$out | ConvertTo-Json -Compress'
  ].join('\n')
  const raw = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    encoding: 'utf8',
    env: { ...process.env, ENVFORGE_ARTIFACT_PATHS: JSON.stringify(paths) }
  })
  const parsed = JSON.parse(raw)
  const rows = Array.isArray(parsed) ? parsed : [parsed]
  return {
    problems: metadataProblems(rows, readVersion()),
    note: 'metadata verified for ' + rows.map((r: any) => r.file).join(', ')
  }
}

/**
 * The version resource inside the artifact, its company, its product and its copyright
 * must agree with package.json. A build whose FileVersion differs from the declared
 * version would be published under a name and a title that describe different software.
 */
export const metadataProblems = (rows: Array<Record<string, any>>, version: string): string[] => {
  const problems: string[] = []
  for (const row of rows) {
    if (!row.company || !/EnvHarbor/i.test(row.company)) {
      problems.push(`${row.file}: CompanyName is "${row.company ?? ''}"`)
    }
    if (!row.product || !/EnvHarbor Community/i.test(row.product)) {
      problems.push(`${row.file}: ProductName is "${row.product ?? ''}"`)
    }
    if (!row.copyright || !/EnvHarbor/i.test(row.copyright)) {
      problems.push(`${row.file}: LegalCopyright does not name EnvHarbor Community`)
    }
    if (/Pengfei|FlyEnv/i.test(row.company ?? '')) {
      problems.push(`${row.file}: publisher metadata still names the upstream author`)
    }
    const fileVersion = String(row.version ?? '').trim()
    if (fileVersion !== version) {
      problems.push(`${row.file}: FileVersion is "${fileVersion}", not ${version}`)
    }
  }
  return problems
}

export const sha256File = (path: string): string =>
  createHash('sha256').update(readFileSync(path)).digest('hex')

export const writeChecksums = (dir: string, files: string[]): string => {
  const lines = files
    .slice()
    .sort()
    .map((name) => {
      const digest = sha256File(join(dir, name))
      return `${digest} *${name}`
    })
  const body = `${lines.join('\n')}\n`
  writeFileSync(join(dir, 'SHA256SUMS.txt'), body)
  return body
}

export const validateReleaseDirectory = (
  dir = RELEASE_DIR,
  version = readVersion(),
  options: {
    checkMetadata?: boolean
    requireNativeCompliance?: boolean
    requireNativeSource?: boolean
    nativeComponents?: NativeComponent[]
  } = {}
): { problems: string[]; notes: string[] } => {
  const problems: string[] = []
  const notes: string[] = []
  const absolute = resolve(dir)
  if (!existsSync(absolute)) {
    return { problems: [`release directory does not exist: ${dir}`], notes }
  }
  const files = readdirSync(absolute).filter((f) => statSync(join(absolute, f)).isFile())
  problems.push(...validateArtifactNames(files, version))
  problems.push(...validateNoUpdateFeedInReleaseDir(absolute))

  const resources = join(absolute, 'win-unpacked', 'resources')
  if (!existsSync(resources)) {
    problems.push('win-unpacked/resources is missing; the package layout changed')
  } else {
    problems.push(...validateNotices(resources))
    if (options.requireNativeCompliance === false) {
      notes.push(
        'native compliance notices NOT required for this artifact: it predates the packaged notice delta'
      )
    } else {
      problems.push(...validatePackagedNativeCompliance(resources))
    }
    problems.push(...validateNoUpdaterConfig(resources))
    problems.push(...validateNoUnusedCrypto(resources))
    problems.push(...validateLibvipsSharedLibraries(resources))
  }

  problems.push(...validateLibvipsSourceBundle(absolute, version))
  // The native corresponding-source bundle is mandatory for a current candidate and
  // optional only for a clearly labelled historical artifact. When one is present it is
  // always validated, including in historical mode.
  const requireNativeSource = options.requireNativeSource ?? options.requireNativeCompliance !== false
  const nativeComponents =
    options.nativeComponents ??
    NATIVE_COMPONENTS.filter((component) => component.needsCorrespondingSource)
  const nativeBundle = join(absolute, NATIVE_SOURCE_ARTIFACT)
  if (existsSync(nativeBundle)) {
    problems.push(...validateNativeSourceBundle(nativeBundle, nativeComponents))
  } else if (requireNativeSource) {
    problems.push(
      `required native corresponding-source bundle is missing: ${NATIVE_SOURCE_ARTIFACT}`
    )
  } else {
    notes.push(
      'native corresponding-source bundle NOT required for this historical artifact: it predates the corresponding-source delta'
    )
  }

  const expected = expectedArtifacts(version)
  const exePaths = [join(absolute, expected.setup)].filter((p) => existsSync(p))
  if (options.checkMetadata === false) {
    notes.push('metadata check skipped by the caller')
  } else {
    const metadata = validateMetadata(exePaths)
    problems.push(...metadata.problems)
    notes.push(metadata.note)
  }

  if (problems.length === 0) {
    // Every artifact that leaves the release directory is checksummed. The native
    // corresponding-source bundle is a release asset whenever the build produced one.
    const checksummed = [expected.setup, expected.libvipsSource]
    if (existsSync(join(absolute, NATIVE_SOURCE_ARTIFACT))) {
      checksummed.push(NATIVE_SOURCE_ARTIFACT)
    }
    const body = writeChecksums(absolute, checksummed)
    notes.push(`SHA256SUMS.txt written:\n${body.trimEnd()}`)
  }
  return { problems, notes }
}

const isMain = () => {
  const entry = process.argv[1] ?? ''
  return /community-release-artifacts\.(ts|js|mjs)$/.test(entry.replace(/\\/g, '/'))
}

if (isMain()) {
  const version = readVersion()
  // Strict current-candidate mode requires the packaged notice set AND the native
  // corresponding-source bundle. `--historical` (alias `--without-native-compliance`)
  // is the only way to validate an older artifact that predates that delta, and it is
  // never a publication option.
  const legacyWaiver = process.argv.includes('--without-native-compliance')
  const historical = process.argv.includes('--historical') || legacyWaiver
  if (legacyWaiver && !process.argv.includes('--historical')) {
    console.warn('note: --without-native-compliance is the historical mode; prefer --historical')
  }
  const dirArg = process.argv.find((arg) => arg.startsWith('--dir='))
  const releaseDir = dirArg ? dirArg.slice('--dir='.length) : RELEASE_DIR
  const { problems, notes } = validateReleaseDirectory(releaseDir, version, {
    requireNativeCompliance: !historical,
    requireNativeSource: !historical
  })
  for (const note of notes) {
    console.log(note)
  }
  if (problems.length > 0) {
    for (const problem of problems) {
      console.error(`FAIL ${problem}`)
    }
    process.exit(1)
  }
  console.log(`release artifacts for ${version} validated`)
}
