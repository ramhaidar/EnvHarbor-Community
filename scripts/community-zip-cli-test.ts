/**
 * Tests for the extractable-ZIP operator entry point and its archive checks.
 *
 * The real archive path is exercised only when a local non-GNU tar exists, because a made-up
 * directory tree is enough to prove the guards while the platform tool names are what decide
 * whether `createZipArchive` can run at all.
 */
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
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
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

import {
  HelpRequested,
  admissionProblems,
  assembleExtractableZip,
  parseArgs,
  payloadIdentity,
  provenanceProblems,
  releaseProblems,
  zipOnlyAdditionProblems
} from './assemble-community-zip'
import { OWNERSHIP_MARKER } from './lib/safe-output'
import {
  canonicalZipMemberProblems,
  compareTrees,
  unsafeMemberName,
  zipMemberProblems
} from './lib/zip-safety'
import { renderTreeManifest } from './lib/payload-identity'
import {
  createZipArchive,
  extractZipArchive,
  listZipEntries,
  listZipEntriesVerbose,
  resolveArchiveTool
} from './lib/archive-tool'
import type { ArchiveTool } from './lib/archive-tool'
import { capturePayloadManifest } from './capture-payload-manifest'
import { zipRequirements } from './community-zip-distribution'
import { validateNotices } from './community-release-artifacts'

const sha256 = (file: string): string => createHash('sha256').update(readFileSync(file)).digest('hex')

const write = (file: string, content: string): void => {
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, content, 'utf8')
}

/** A minimal tree that satisfies the archive contract and the compliance validators. */
const makeCandidate = (
  root: string,
  options: { skipNotice?: boolean; updateConfig?: boolean } = {}
): string => {
  const out = join(root, 'release-community')
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, OWNERSHIP_MARKER), '2026-12-09T00:00:00.000Z\n')
  const unpacked = join(out, 'win-unpacked')
  write(join(unpacked, 'EnvHarbor.exe'), 'executable-bytes')
  write(join(unpacked, 'resources/app.asar'), 'asar-bytes')
  const dllDir = join(unpacked, 'resources/app.asar.unpacked/node_modules/@img/sharp-win32-x64/lib')
  write(join(dllDir, 'libvips-42.dll'), 'dll-42')
  write(join(dllDir, 'libvips-cpp-8.18.7.dll'), 'dll-cpp')
  write(join(unpacked, 'resources/legal/LICENSE'), 'BSD 3-Clause')
  if (options.skipNotice !== true) {
    write(join(unpacked, 'resources/legal/THIRD_PARTY_NOTICES.md'), 'notices')
  }
  write(join(unpacked, 'resources/legal/license-inventory.md'), 'inventory')
  write(join(unpacked, 'resources/legal/licenses/LGPL-2.1.txt'), 'lgpl21')
  write(join(unpacked, 'resources/legal/licenses/Apache-2.0-sharp-win32-x64.txt'), 'apache')
  for (const required of [
    'LGPL-3.0.txt',
    'GPL-3.0.txt',
    'MPL-1.1.txt',
    'COMPLIANCE-MANIFEST.json',
    'notices/sharp-libvips-THIRD-PARTY-NOTICES.md',
    'notices/heif.txt',
    'notices/glib.txt'
  ]) {
    write(join(unpacked, 'resources/legal/licenses', required), `${required} fixture`)
  }
  if (options.updateConfig === true) write(join(unpacked, 'resources/app-update.yml'), 'feed')
  const setup = join(out, 'EnvHarbor-Community-Setup-4.21.1.exe')
  writeFileSync(setup, 'setup-bytes')
  const portable = join(out, 'EnvHarbor-Community-Portable-4.21.1.exe')
  writeFileSync(portable, 'portable-bytes')
  writeFileSync(
    join(out, 'SHA256SUMS.txt'),
    [
      `${sha256(setup)}  EnvHarbor-Community-Setup-4.21.1.exe`,
      `${sha256(portable)}  EnvHarbor-Community-Portable-4.21.1.exe`
    ].join('\n') + '\n'
  )
  return unpacked
}

test('the parser accepts separate and inline values', () => {
  const parsed = parseArgs(['--from', 'a', '--out=b', '--version', '4.21.1', '--json'])
  assert.equal(parsed.from, 'a')
  assert.equal(parsed.out, 'b')
  assert.equal(parsed.version, '4.21.1')
  assert.equal(parsed.json, true)
})

test('the parser refuses unknown, duplicated and valueless flags', () => {
  assert.throws(() => parseArgs(['--from', 'a', '--out', 'b', '--version', '1.0.0', '--nope']), /unknown argument/)
  assert.throws(
    () => parseArgs(['--from', 'a', '--from', 'b', '--out', 'c', '--version', '1.0.0']),
    /given twice/
  )
  assert.throws(() => parseArgs(['--from']), /needs a value/)
  assert.throws(() => parseArgs(['--from', 'a', '--out', 'b', '--version', '4.21']), /x\.y\.z/)
})

test('the parser refuses a run without the required arguments', () => {
  assert.throws(() => parseArgs(['--from', 'a']), /missing required argument: --out/)
})

test('--help raises the help request instead of a generic failure', () => {
  assert.throws(() => parseArgs(['--help']), (error: unknown) => error instanceof HelpRequested)
})

test('provenance is refused when the parent is not a marker-owned build output', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-prov-'))
  const unpacked = join(root, 'win-unpacked')
  mkdirSync(unpacked)
  const problems = provenanceProblems(unpacked)
  assert.ok(problems.some((p) => p.includes(OWNERSHIP_MARKER)))
  assert.ok(problems.some((p) => p.includes('SHA256SUMS.txt')))
})

test('provenance is refused when the manifest no longer matches', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-prov-'))
  writeFileSync(join(root, OWNERSHIP_MARKER), 'x\n')
  const file = join(root, 'a.exe')
  writeFileSync(file, 'one')
  writeFileSync(join(root, 'SHA256SUMS.txt'), `${'0'.repeat(64)}  a.exe\n`)
  const problems = provenanceProblems(join(root, 'win-unpacked'))
  assert.ok(problems.some((p) => p.includes('manifest no longer matches')))
})

test('unsafe member names are refused', () => {
  assert.match(unsafeMemberName('../escape') ?? '', /parent traversal/)
  assert.match(unsafeMemberName('C:/windows/system32/x.dll') ?? '', /absolute drive/)
  assert.match(unsafeMemberName('/etc/passwd') ?? '', /absolute path/)
  assert.equal(unsafeMemberName('resources/app.asar'), null)
})

test('duplicate member names are refused after normalisation', () => {
  const problems = zipMemberProblems(['a/b.txt', 'A\\B.txt'])
  assert.ok(problems.some((p) => p.includes('duplicate member')))
})

test('a link in the verbose listing is refused', () => {
  const problems = zipMemberProblems(['a.txt'], {
    verboseListing: ['lrwxrwxrwx 0 user group 0 Jan 1 00:00 a.txt -> ../../etc/passwd']
  })
  assert.ok(problems.some((p) => p.includes('symbolic link')))
})

test('assembling refuses a source tree without provenance and writes nothing into it', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-noprov-'))
  const unpacked = join(root, 'unpacked')
  write(join(unpacked, 'EnvHarbor.exe'), 'exe')
  const before = readdirSync(unpacked).sort()
  assert.throws(
    () => assembleExtractableZip({ from: unpacked, out: root, version: '4.21.1' }),
    /provenance is not established/
  )
  assert.deepEqual(readdirSync(unpacked).sort(), before)
  assert.equal(existsSync(join(unpacked, 'DISTRIBUTION-README.txt')), false)
})

test('assembling refuses an existing archive and leaves the source untouched', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-existing-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const archive = join(out, 'EnvHarbor-Community-4.21.1-win64-portable.zip')
  writeFileSync(archive, 'previous-archive')
  assert.throws(
    () => assembleExtractableZip({ from: unpacked, out, version: '4.21.1' }),
    /refusing to overwrite an existing archive/
  )
  assert.equal(readFileSync(archive, 'utf8'), 'previous-archive')
  assert.equal(existsSync(join(unpacked, 'DISTRIBUTION-README.txt')), false)
})

test('assembling refuses a staging directory that overlaps the source tree', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-overlap-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  assert.throws(
    () =>
      assembleExtractableZip({
        from: unpacked,
        out,
        version: '4.21.1',
        stage: join(unpacked, 'stage')
      }),
    /overlaps a frozen candidate|allowed roots/
  )
})

test('a missing notice is reported by the notices validator, not assumed present', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-notice-'))
  const unpacked = makeCandidate(root, { skipNotice: true })
  const problems = validateNotices(join(unpacked, 'resources'))
  assert.ok(
    problems.some((p) => p.includes('THIRD_PARTY_NOTICES.md')),
    problems.join(' | ')
  )
})

test('a real archive round-trips when a non-GNU tar is available', (t) => {
  let tool: ArchiveTool
  try {
    tool = resolveArchiveTool()
  } catch {
    t.skip('no usable tar on this host')
    return
  }
  const root = mkdtempSync(join(tmpdir(), 'zip-real-'))
  const staged = join(root, 'staged')
  write(join(staged, 'EnvHarbor.exe'), 'executable-bytes')
  write(join(staged, 'resources/app.asar'), 'asar-bytes')
  const archive = join(root, 'a.zip')
  createZipArchive(archive, staged, tool)
  const members = listZipEntries(archive, tool)
  assert.ok(members.some((m) => m.replace(/\\/g, '/').endsWith('EnvHarbor.exe')), members.join(','))
  assert.deepEqual(
    zipMemberProblems(members, { verboseListing: listZipEntriesVerbose(archive, tool) }),
    []
  )
  const extracted = join(root, 'extracted')
  mkdirSync(extracted)
  extractZipArchive(archive, extracted, tool)
  assert.deepEqual(compareTrees(staged, extracted), [])
  chmodSync(join(extracted, 'EnvHarbor.exe'), 0o644)
})

test('member names are refused for every Windows alias form', () => {
  assert.match(unsafeMemberName('..\\escape') ?? '', /parent traversal/)
  assert.match(unsafeMemberName('C:\\windows\\x.dll') ?? '', /absolute drive path/)
  assert.match(unsafeMemberName('/etc/passwd') ?? '', /absolute path/)
  assert.match(unsafeMemberName('resources/app.asar:stream') ?? '', /alternate data stream/)
  assert.match(unsafeMemberName('resources/EnvHarbor.exe.') ?? '', /trailing dot or space/)
  assert.match(unsafeMemberName('resources/EnvHarbor.exe ') ?? '', /trailing dot or space/)
  assert.match(unsafeMemberName('resources//app.asar') ?? '', /empty path segment/)
  assert.equal(unsafeMemberName('./resources/app.asar'), null)
})

test('identical repeated members and case aliases are both refused', () => {
  const identical = zipMemberProblems(['resources/app.asar', 'resources/app.asar'])
  assert.ok(identical.some((p) => p.includes('duplicate member')), identical.join(' | '))
  const caseAlias = zipMemberProblems(['resources/app.asar', 'resources/APP.ASAR'])
  assert.ok(
    caseAlias.some((p) => p.includes('duplicate member after normalisation')),
    caseAlias.join(' | ')
  )
  const emptyListing = zipMemberProblems([])
  assert.ok(emptyListing.some((p) => p.includes('listing is empty')), emptyListing.join(' | '))
})

test('canonical ZIP output rejects synthetic root entries and dot prefixes, separate from safety', () => {
  assert.deepEqual(canonicalZipMemberProblems(['EnvHarbor.exe', 'locales/', 'resources/app.asar']), [])
  for (const bad of ['.', './', '.\\', './EnvHarbor.exe', '.\\EnvHarbor.exe', 'resources\\app.asar', 'resources/./app.asar']) {
    const problems = canonicalZipMemberProblems([bad])
    assert.ok(problems.some((p) => p.includes('non-canonical')), `${bad}: ${problems.join(' | ')}`)
  }
  // The same historical names remain acceptable to the safety check used for old archives.
  assert.deepEqual(zipMemberProblems(['./', './EnvHarbor.exe']), [])
})

test('a real ZIP round-trips through paths with spaces and Unicode, including a leading-dash file', (t) => {
  let tool: ArchiveTool
  try {
    tool = resolveArchiveTool()
  } catch {
    t.skip('no usable tar on this host')
    return
  }
  const root = mkdtempSync(join(tmpdir(), 'zip unicode é '))
  const staged = join(root, 'staged r é space')
  write(join(staged, 'EnvHarbor.exe'), 'executable-bytes')
  write(join(staged, '-dashfile.txt'), 'dash')
  write(join(staged, 'locales/en-US.pak'), 'pak')
  write(join(staged, 'resources/app.asar'), 'asar')
  write(join(staged, 'resources/sub ü/ünïcode file.txt'), 'uni')
  const archive = join(root, 'a ü archive.zip')
  createZipArchive(archive, staged, tool)
  const members = listZipEntries(archive, tool)
  assert.deepEqual(canonicalZipMemberProblems(members), [], members.join(', '))
  assert.ok(members.includes('EnvHarbor.exe'), members.join(', '))
  assert.ok(members.includes('-dashfile.txt'), members.join(', '))
  assert.ok(members.includes('locales/'), members.join(', '))
  assert.ok(members.includes('resources/app.asar'), members.join(', '))
  assert.equal(members.some((m) => m === '.' || m.startsWith('./')), false, members.join(', '))
  const extracted = join(root, 'extracted ü dir')
  mkdirSync(extracted)
  extractZipArchive(archive, extracted, tool)
  assert.deepEqual(compareTrees(staged, extracted), [])
})

test('creating a ZIP from an empty directory fails instead of writing a synthetic root archive', (t) => {
  let tool: ArchiveTool
  try {
    tool = resolveArchiveTool()
  } catch {
    t.skip('no usable tar on this host')
    return
  }
  const root = mkdtempSync(join(tmpdir(), 'zip-empty-'))
  const empty = join(root, 'empty')
  mkdirSync(empty)
  assert.throws(() => createZipArchive(join(root, 'empty.zip'), empty, tool), /empty directory/)
  assert.equal(existsSync(join(root, 'empty.zip')), false)
})

test('assembling refuses a non-canonical archive listing and extracts nothing', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-noncanonical-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const extract = join(root, 'extract')
  let extracted = false
  assert.throws(
    () =>
      assembleExtractableZip({
        from: unpacked,
        out,
        version: '4.21.1',
        extract,
        allowUnverifiedPayloadIdentity: true,
        hooks: {
          createZipArchive: (zipPath: string) => writeFileSync(zipPath, 'not-a-real-archive'),
          listZipEntries: () => ['./', ...zipRequirements().map((r) => `./${r}`)],
          listZipEntriesVerbose: () => [],
          extractZipArchive: () => {
            extracted = true
          }
        }
      }),
    /archive failed validation; nothing was extracted/
  )
  assert.equal(extracted, false)
  assert.equal(existsSync(extract), false)
})

test('only the enumerated ZIP-only additions may differ between source and staged trees', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-additions-'))
  const source = join(root, 'source')
  const staged = join(root, 'staged')
  write(join(source, 'EnvHarbor.exe'), 'exe')
  write(join(source, 'resources/app.asar'), 'asar')
  write(join(staged, 'EnvHarbor.exe'), 'exe')
  write(join(staged, 'resources/app.asar'), 'asar')
  write(join(staged, 'DISTRIBUTION-README.txt'), 'readme')
  write(join(staged, 'EnvHarbor-Community-Portable.json'), '{}')
  assert.deepEqual(zipOnlyAdditionProblems(source, staged), [])
  write(join(staged, 'resources/extra.dll'), 'extra')
  assert.ok(zipOnlyAdditionProblems(source, staged).some((p) => p.includes('outside the enumerated ZIP-only additions')))
  rmSync(join(staged, 'resources/extra.dll'))
  writeFileSync(join(staged, 'resources/app.asar'), 'tampered')
  assert.ok(zipOnlyAdditionProblems(source, staged).some((p) => p.includes('changed a verified payload file')))
  writeFileSync(join(source, 'EnvHarbor-Community-Portable.json'), '{}')
  assert.ok(
    zipOnlyAdditionProblems(source, staged).some((p) => p.includes('already contains the ZIP-only file')),
    zipOnlyAdditionProblems(source, staged).join(' | ')
  )
})

test('a non-regular entry in the extracted tree fails the comparison', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'zip-skip-'))
  const staged = join(root, 'staged')
  const extracted = join(root, 'extracted')
  write(join(staged, 'EnvHarbor.exe'), 'exe')
  write(join(extracted, 'EnvHarbor.exe'), 'exe')
  try {
    symlinkSync(join(staged, 'EnvHarbor.exe'), join(extracted, 'link.exe'), 'file')
  } catch {
    t.skip('symlink creation is not permitted on this host')
    return
  }
  const problems = compareTrees(staged, extracted)
  assert.ok(
    problems.some((p) => p.includes('unhashed or non-regular entries')),
    problems.join(' | ')
  )
})

test('strict provenance refuses an empty, malformed, unsafe or repeated manifest', () => {
  const empty = mkdtempSync(join(tmpdir(), 'zip-manifest-empty-'))
  writeFileSync(join(empty, OWNERSHIP_MARKER), 'x\n')
  writeFileSync(join(empty, 'SHA256SUMS.txt'), '\n\n')
  mkdirSync(join(empty, 'win-unpacked'))
  assert.ok(
    provenanceProblems(join(empty, 'win-unpacked')).some((p) => p.includes('lists no files')),
    provenanceProblems(join(empty, 'win-unpacked')).join(' | ')
  )

  const malformed = mkdtempSync(join(tmpdir(), 'zip-manifest-bad-'))
  writeFileSync(join(malformed, OWNERSHIP_MARKER), 'x\n')
  writeFileSync(join(malformed, 'SHA256SUMS.txt'), 'not-a-hash  a.exe\n')
  mkdirSync(join(malformed, 'win-unpacked'))
  assert.ok(
    provenanceProblems(join(malformed, 'win-unpacked')).some((p) => p.includes('sha256sum format')),
    provenanceProblems(join(malformed, 'win-unpacked')).join(' | ')
  )

  const unsafe = mkdtempSync(join(tmpdir(), 'zip-manifest-unsafe-'))
  writeFileSync(join(unsafe, OWNERSHIP_MARKER), 'x\n')
  writeFileSync(join(unsafe, 'SHA256SUMS.txt'), `${'a'.repeat(64)}  ../escape.exe\n`)
  mkdirSync(join(unsafe, 'win-unpacked'))
  assert.ok(
    provenanceProblems(join(unsafe, 'win-unpacked')).some((p) => p.includes('unsafe name')),
    provenanceProblems(join(unsafe, 'win-unpacked')).join(' | ')
  )

  const repeated = mkdtempSync(join(tmpdir(), 'zip-manifest-dup-'))
  writeFileSync(join(repeated, OWNERSHIP_MARKER), 'x\n')
  const exe = join(repeated, 'a.exe')
  writeFileSync(exe, 'one')
  writeFileSync(
    join(repeated, 'SHA256SUMS.txt'),
    `${sha256(exe)}  a.exe\n${sha256(exe)}  A.EXE\n`
  )
  mkdirSync(join(repeated, 'win-unpacked'))
  assert.ok(
    provenanceProblems(join(repeated, 'win-unpacked')).some((p) => p.includes('more than once')),
    provenanceProblems(join(repeated, 'win-unpacked')).join(' | ')
  )
})

test("provenance requires this version's own executables", () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-version-'))
  const unpacked = makeCandidate(root)
  assert.deepEqual(provenanceProblems(unpacked, '4.21.1'), [])
  const missing = provenanceProblems(unpacked, '4.22.0')
  assert.ok(
    missing.some((p) => p.includes('EnvHarbor-Community-Setup-4.22.0.exe')),
    missing.join(' | ')
  )
  assert.ok(!missing.some((p) => p.includes('EnvHarbor-Community-Portable-4.22.0.exe')))
})

test('payload identity is unverified without evidence and verified with a matching manifest', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-identity-'))
  const unpacked = makeCandidate(root)
  const without = payloadIdentity(unpacked)
  assert.equal(without.verified, false)
  assert.equal(without.method, 'none')
  assert.ok(without.problems.some((p) => p.includes('no payload-identity evidence')))

  const manifest = join(root, 'payload.manifest.txt')
  writeFileSync(manifest, renderTreeManifest(unpacked))
  const verified = payloadIdentity(unpacked, manifest)
  assert.equal(verified.verified, true, verified.problems.join(' | '))
  assert.equal(verified.method, 'payload-manifest')
})

test('payload identity refuses a changed file, an extra file and a bad manifest', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-identity-bad-'))
  const unpacked = makeCandidate(root)
  const manifest = join(root, 'payload.manifest.txt')
  writeFileSync(manifest, renderTreeManifest(unpacked))

  writeFileSync(join(unpacked, 'resources/app.asar'), 'tampered')
  const changed = payloadIdentity(unpacked, manifest)
  assert.equal(changed.verified, false)
  assert.ok(changed.problems.some((p) => p.includes('differs from the verified payload')))

  write(join(unpacked, 'resources/extra.dll'), 'extra')
  writeFileSync(join(unpacked, 'resources/app.asar'), 'asar-bytes')
  const extra = payloadIdentity(unpacked, manifest)
  assert.equal(extra.verified, false)
  assert.ok(extra.problems.some((p) => p.includes('does not list')), extra.problems.join(' | '))

  const bad = join(root, 'bad.manifest.txt')
  writeFileSync(bad, `${'b'.repeat(64)}  ../escape\n`)
  const broken = payloadIdentity(unpacked, bad)
  assert.equal(broken.verified, false)
  assert.ok(broken.problems.some((p) => p.includes('unsafe name')))
})

test('workflow layout: sibling output assembles from an independently captured manifest', (t) => {
  try {
    resolveArchiveTool()
  } catch {
    t.skip('no usable tar on this host')
    return
  }
  const programFiles = process.env.ProgramFiles
  const sevenZipCandidates = ['7z', ...(programFiles ? [join(programFiles, '7-Zip', '7z.exe')] : [])]
  const sevenZip = sevenZipCandidates.find(
    (candidate) => spawnSync(candidate, ['i'], { encoding: 'utf8' }).status === 0
  )
  if (!sevenZip) {
    t.skip('7-Zip unavailable on this host')
    return
  }
  const root = mkdtempSync(join(tmpdir(), 'zip-layout-'))
  const unpacked = makeCandidate(root)
  const buildOut = join(root, 'release-community')
  const portable = join(buildOut, 'EnvHarbor-Community-Portable-4.21.1.exe')
  const setup = join(buildOut, 'EnvHarbor-Community-Setup-4.21.1.exe')
  rmSync(portable)
  execFileSync(sevenZip, ['a', '-tzip', portable, '.'], { cwd: unpacked, stdio: 'pipe' })
  const buildManifestText = `${sha256(setup)}  EnvHarbor-Community-Setup-4.21.1.exe\n${sha256(portable)}  EnvHarbor-Community-Portable-4.21.1.exe\n`
  writeFileSync(join(buildOut, 'SHA256SUMS.txt'), buildManifestText)
  const before = renderTreeManifest(unpacked)

  const manifestPath = join(root, 'zip-assemble', 'payload-manifest.txt')
  capturePayloadManifest({
    installer: portable,
    outDir: join(root, 'zip-assemble', 'installer-payload'),
    manifestPath,
    sevenZip,
    buildManifest: join(buildOut, 'SHA256SUMS.txt')
  })

  const zipOut = join(root, 'zip-out')
  mkdirSync(zipOut, { recursive: true })
  const result = assembleExtractableZip({
    from: unpacked,
    out: zipOut,
    version: '4.21.1',
    stage: join(root, 'zip-assemble', 'stage'),
    extract: join(root, 'zip-assemble', 'extract'),
    payloadManifest: manifestPath
  })
  assert.equal(result.provenance.verified, true, result.provenance.problems.join(' | '))
  assert.equal(existsSync(result.zipPath), true)
  assert.ok(result.zipPath.startsWith(zipOut), result.zipPath)
  // The fixture notices are not a real licence inventory, so compliance gaps are expected;
  // what must not appear is an archive-level problem from the layout itself.
  const archiveProblems = result.problems.filter(
    (problem) =>
      !problem.startsWith('notices:') &&
      !problem.startsWith('native compliance:') &&
      !problem.startsWith('updater:')
  )
  assert.deepEqual(archiveProblems, [])
  assert.equal(renderTreeManifest(unpacked), before, 'the frozen source tree is untouched')
  assert.equal(readFileSync(join(buildOut, 'SHA256SUMS.txt'), 'utf8'), buildManifestText)

  // A payload that differs from the captured installer must be refused.
  writeFileSync(join(unpacked, 'resources/app.asar'), 'tampered-after-capture')
  assert.throws(
    () =>
      assembleExtractableZip({
        from: unpacked,
        out: zipOut,
        version: '4.21.1',
        stage: join(root, 'zip-assemble', 'stage-2'),
        payloadManifest: manifestPath
      }),
    /payload identity/
  )
})

test('an archive that fails member checks is never extracted', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-noextract-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const extract = join(root, 'extract')
  let extracted = false
  assert.throws(
    () =>
      assembleExtractableZip({
        from: unpacked,
        out,
        version: '4.21.1',
        extract,
        allowUnverifiedPayloadIdentity: true,
        hooks: {
          createZipArchive: (zipPath: string) => writeFileSync(zipPath, 'not-a-real-archive'),
          listZipEntries: () => ['../escape.txt', 'resources/app.asar'],
          listZipEntriesVerbose: () => [],
          extractZipArchive: () => {
            extracted = true
          }
        }
      }),
    /archive failed validation; nothing was extracted/
  )
  assert.equal(extracted, false)
  assert.equal(existsSync(extract), false)
})

test('publishing never replaces an archive that appeared mid-run', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-clobber-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  // A listing-only run publishes under a non-release name, which is where this guard is exercised
  // without needing a real archive: the injected creator writes the winner at that path mid-run.
  const winner = join(out, 'EnvHarbor-Community-4.21.1-win64-portable.listing-only.zip')
  assert.throws(
    () =>
      assembleExtractableZip({
        from: unpacked,
        out,
        version: '4.21.1',
        allowUnverifiedPayloadIdentity: true,
        hooks: {
          createZipArchive: (zipPath: string) => {
            writeFileSync(zipPath, 'staged-archive')
            writeFileSync(winner, 'winner-archive')
          },
          listZipEntries: () => [...zipRequirements()],
          listZipEntriesVerbose: () => []
        }
      }),
    /no-clobber/
  )
  assert.equal(readFileSync(winner, 'utf8'), 'winner-archive')
  assert.equal(readdirSync(out).some((name) => name.endsWith('.tmp.zip')), false)
})

test('a rejected archive never appears under the release name', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-rejected-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const release = join(out, 'EnvHarbor-Community-4.21.1-win64-portable.zip')
  assert.throws(
    () =>
      assembleExtractableZip({
        from: unpacked,
        out,
        version: '4.21.1',
        extract: join(root, 'extract'),
        allowUnverifiedPayloadIdentity: true,
        hooks: {
          createZipArchive: (zipPath: string) => writeFileSync(zipPath, 'not-a-real-archive'),
          listZipEntries: () => ['../escape.txt', 'resources/app.asar'],
          listZipEntriesVerbose: () => []
        }
      }),
    /archive failed validation/
  )
  assert.equal(existsSync(release), false)
  assert.equal(
    readdirSync(out).some((name) => name.endsWith('.tmp.zip')),
    false
  )
})

test('an extraction or content failure never appears under the release name', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-publish-fail-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const release = join(out, 'EnvHarbor-Community-4.21.1-win64-portable.zip')
  const extract = join(root, 'extract')
  const result = assembleExtractableZip({
    from: unpacked,
    out,
    version: '4.21.1',
    extract,
    allowUnverifiedPayloadIdentity: true,
    hooks: {
      createZipArchive: (zipPath: string) => writeFileSync(zipPath, 'staged-archive'),
      listZipEntries: () => [...zipRequirements()],
      listZipEntriesVerbose: () => [],
      // Extracts nothing, so the byte comparison against the staged tree must fail.
      extractZipArchive: () => {}
    }
  })
  assert.equal(existsSync(release), false)
  assert.equal(result.releaseQualified, false)
  assert.match(result.zipPath, /\.NOT-RELEASE\.zip$/)
  assert.ok(
    result.problems.some((p) => p.includes('no resources directory')),
    result.problems.join(' | ')
  )
  assert.equal(readdirSync(out).some((name) => name.endsWith('.tmp.zip')), false)
})

test('a listing-only run is never release-qualified and never takes the release name', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-listing-only-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const result = assembleExtractableZip({
    from: unpacked,
    out,
    version: '4.21.1',
    allowUnverifiedPayloadIdentity: true,
    hooks: {
      createZipArchive: (zipPath: string) => writeFileSync(zipPath, 'staged-archive'),
      listZipEntries: () => [...zipRequirements()],
      listZipEntriesVerbose: () => []
    }
  })
  assert.equal(result.releaseQualified, false)
  assert.match(result.zipPath, /\.listing-only\.zip$/)
  assert.equal(existsSync(join(out, 'EnvHarbor-Community-4.21.1-win64-portable.zip')), false)
  assert.ok(
    releaseProblems(result).some((p) => p.includes('no extraction pass')),
    releaseProblems(result).join(' | ')
  )
})

test('an unverified payload never reports release-qualified success', (t) => {
  let tool: ArchiveTool
  try {
    tool = resolveArchiveTool()
  } catch {
    t.skip('no usable tar on this host')
    return
  }
  const root = mkdtempSync(join(tmpdir(), 'zip-unverified-qual-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const result = assembleExtractableZip({
    from: unpacked,
    out,
    version: '4.21.1',
    extract: join(root, 'extract'),
    allowUnverifiedPayloadIdentity: true
  })
  // The archive was extracted, but the fixture is not a real licence inventory and the identity is
  // unverified: neither may produce a release-named file or a qualified result.
  assert.equal(existsSync(join(out, 'EnvHarbor-Community-4.21.1-win64-portable.zip')), false)
  const blocking = releaseProblems(result)
  assert.ok(
    blocking.some((p) => p.includes('payload identity is unverified')),
    blocking.join(' | ')
  )
  assert.equal(result.releaseQualified, false)
  assert.ok(tool.version.length > 0)
})

test('an existing destination archive is never replaced and never deleted', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-sentinel-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const sentinel = join(out, 'EnvHarbor-Community-4.21.1-win64-portable.zip')
  writeFileSync(sentinel, 'sentinel-bytes')
  assert.throws(
    () => assembleExtractableZip({ from: unpacked, out, version: '4.21.1' }),
    /refusing to overwrite an existing archive/
  )
  assert.equal(readFileSync(sentinel, 'utf8'), 'sentinel-bytes')
})

test('the archive destination may not be the source tree or its build-output parent', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-dest-'))
  const unpacked = makeCandidate(root)
  assert.throws(
    () => assembleExtractableZip({ from: unpacked, out: unpacked, version: '4.21.1' }),
    /refusing to use archive destination/
  )
  assert.throws(
    () =>
      assembleExtractableZip({
        from: unpacked,
        out: join(root, 'release-community'),
        version: '4.21.1'
      }),
    /refusing to use archive destination/
  )
})

test('a frozen candidate is protected even when staging is elsewhere', () => {
  const root = mkdtempSync(join(tmpdir(), 'zip-frozen-'))
  const unpacked = makeCandidate(root)
  const preserved = join(root, 'preserved-dist')
  mkdirSync(join(preserved, 'out'), { recursive: true })
  const elsewhere = mkdtempSync(join(tmpdir(), 'zip-frozen-stage-'))
  assert.throws(
    () =>
      assembleExtractableZip({
        from: unpacked,
        out: join(preserved, 'out'),
        version: '4.21.1',
        stage: join(elsewhere, 'stage'),
        extraFrozen: [preserved]
      }),
    /refusing to use archive destination/
  )
})

test('a junction alias of the build-output root is refused as a destination', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'zip-alias-'))
  const unpacked = makeCandidate(root)
  const alias = join(root, 'alias')
  try {
    symlinkSync(join(root, 'release-community'), alias, 'junction')
  } catch {
    t.skip('junction creation is not permitted on this host')
    return
  }
  mkdirSync(join(alias, 'out'))
  assert.throws(
    () =>
      assembleExtractableZip({
        from: unpacked,
        out: join(alias, 'out'),
        version: '4.21.1'
      }),
    /refusing to use archive destination/
  )
})

test('an unverified payload identity labels the result without blocking extraction', (t) => {
  let tool: ArchiveTool
  try {
    tool = resolveArchiveTool()
  } catch {
    t.skip('no usable tar on this host')
    return
  }
  const root = mkdtempSync(join(tmpdir(), 'zip-unverified-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const extract = join(root, 'extract')
  const result = assembleExtractableZip({
    from: unpacked,
    out,
    version: '4.21.1',
    extract,
    allowUnverifiedPayloadIdentity: true
  })
  assert.equal(result.provenance.verified, false)
  assert.equal(result.provenance.method, 'none')
  assert.ok(result.provenance.problems.some((p) => p.includes('no payload-identity evidence')))
  // Identity is reported through `provenance`, not conflated with archive safety.
  assert.equal(
    result.problems.filter((p) => p.includes('payload identity')).length,
    0,
    result.problems.join(' | ')
  )
  assert.equal(existsSync(extract), true)
  assert.ok(tool.version.length > 0)
})

test('a verified payload assembles into a disposable output and round-trips', (t) => {
  let tool: ArchiveTool
  try {
    tool = resolveArchiveTool()
  } catch {
    t.skip('no usable tar on this host')
    return
  }
  const root = mkdtempSync(join(tmpdir(), 'zip-ok-'))
  const unpacked = makeCandidate(root)
  const manifest = join(root, 'payload.manifest.txt')
  writeFileSync(manifest, renderTreeManifest(unpacked))
  const out = join(root, 'out')
  mkdirSync(out)
  const extract = join(root, 'extract')
  const result = assembleExtractableZip({
    from: unpacked,
    out,
    version: '4.21.1',
    extract,
    payloadManifest: manifest,
    extraFrozen: [join(root, 'release-community')]
  })
  assert.equal(result.provenance.verified, true)
  assert.equal(existsSync(result.zipPath), true)
  assert.equal(existsSync(extract), true)
  assert.deepEqual(compareTrees(join(result.stageDir, 'win-unpacked'), extract), [])
  assert.ok(result.memberCount > 0)
  assert.ok(tool.version.length > 0)
  // The fixture is not a real licence inventory, so the compliance validators report the
  // fixture's own gaps. What must not appear is an archive-level problem.
  const archiveProblems = result.problems.filter(
    (problem) =>
      !problem.startsWith('notices:') &&
      !problem.startsWith('native compliance:') &&
      !problem.startsWith('updater:')
  )
  assert.deepEqual(archiveProblems, [])
})

test('admission requires an extraction pass and a verified payload, not just clean content', () => {
  // Positive control: everything holds, so nothing blocks the release name.
  assert.deepEqual(admissionProblems({ extracted: true, identityVerified: true, problems: [] }), [])

  // All non-provenance checks pass, identity is unverified: exactly one blocker, the identity.
  const unverified = admissionProblems({ extracted: true, identityVerified: false, problems: [] })
  assert.equal(unverified.length, 1)
  assert.match(unverified[0], /payload identity is unverified/)

  const listingOnly = admissionProblems({ extracted: false, identityVerified: true, problems: [] })
  assert.equal(listingOnly.length, 1)
  assert.match(listingOnly[0], /no extraction pass/)

  const both = admissionProblems({
    extracted: false,
    identityVerified: false,
    problems: ['content: something else broke']
  })
  assert.equal(both.length, 3)
  assert.match(both.join(' | '), /content: something else broke/)
})

test('an extracted archive with no content problem but no payload identity never takes the release name', (t) => {
  let tool: ArchiveTool
  try {
    tool = resolveArchiveTool()
  } catch {
    t.skip('no usable tar on this host')
    return
  }
  const root = mkdtempSync(join(tmpdir(), 'zip-admission-discriminating-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const extract = join(root, 'extract')
  const result = assembleExtractableZip({
    from: unpacked,
    out,
    version: '4.21.1',
    extract,
    allowUnverifiedPayloadIdentity: true
  })

  // The only fixture gaps are notice/compliance content, never archive-level problems.
  const archiveProblems = result.problems.filter(
    (problem) =>
      !problem.startsWith('notices:') &&
      !problem.startsWith('native compliance:') &&
      !problem.startsWith('updater:')
  )
  assert.deepEqual(archiveProblems, [])

  // Old behaviour: extraction succeeded, so the archive took the release name. The admission
  // predicate must now refuse it, and the reason must be provenance, not content.
  assert.equal(existsSync(join(out, 'EnvHarbor-Community-4.21.1-win64-portable.zip')), false)
  assert.match(result.zipPath, /\.NOT-RELEASE\.zip$/)
  assert.equal(result.releaseQualified, false)
  assert.ok(
    result.admissionProblems.some((problem) => problem.includes('payload identity is unverified')),
    result.admissionProblems.join(' | ')
  )
  assert.deepEqual(releaseProblems(result), result.admissionProblems)
  assert.ok(tool.version.length > 0)
})

test('the CLI exits 1 and prints no release-qualified success for an unverified payload', (t) => {
  try {
    resolveArchiveTool()
  } catch {
    t.skip('no usable tar on this host')
    return
  }
  const root = mkdtempSync(join(tmpdir(), 'zip-admission-cli-'))
  const unpacked = makeCandidate(root)
  const out = join(root, 'out')
  mkdirSync(out)
  const script = fileURLToPath(new URL('./assemble-community-zip.ts', import.meta.url))
  const run = spawnSync(
    process.execPath,
    [
      '--import',
      'tsx',
      script,
      '--from',
      unpacked,
      '--out',
      out,
      '--version',
      '4.21.1',
      '--extract',
      join(root, 'extract'),
      '--unverified-payload-identity'
    ],
    { cwd: process.cwd(), encoding: 'utf8', timeout: 180_000 }
  )
  const stdout = `${run.stdout ?? ''}`
  const stderr = `${run.stderr ?? ''}`
  assert.equal(run.status, 1, `expected exit 1\nstdout:${stdout}\nstderr:${stderr}`)
  assert.equal(/release-qualified archive/.test(stdout), false, stdout)
  assert.match(stdout, /non-release archive/)
  assert.match(stderr, /FAIL payload identity is unverified/)
  assert.equal(existsSync(join(out, 'EnvHarbor-Community-4.21.1-win64-portable.zip')), false)
  assert.equal(existsSync(join(out, 'EnvHarbor-Community-4.21.1-win64-portable.NOT-RELEASE.zip')), true)
})
