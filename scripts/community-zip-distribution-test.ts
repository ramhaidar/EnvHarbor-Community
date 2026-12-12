/**
 * Tests for the extractable ZIP distribution.
 *
 * The ZIP exists for one reason: the self-extracting portable executable may give a user no
 * practical way to replace the LGPL-covered libvips DLLs. These tests pin the two things
 * that make the ZIP worth shipping — the notices and the standalone DLLs are really inside
 * it — and the one thing that must never sneak in, an update configuration.
 */
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import {
  DISTRIBUTION_README,
  ZIP_PORTABLE_MARKER_FILE,
  ZIP_PUBLICATION_LIMITS,
  assembleZipDistribution,
  validateZipDistribution,
  zipArtifactName,
  zipRequirements
} from './community-zip-distribution'
import { canonicalZipMemberProblems, zipMemberProblems } from './lib/zip-safety'

const workDir = mkdtempSync(join(tmpdir(), 'envforge-zip-'))
test.after(() => rmSync(workDir, { recursive: true, force: true }))

/** A packaged tree shaped like `release-community/win-unpacked`, without the real binaries. */
const makeUnpacked = (): { from: string; outDir: string } => {
  const root = mkdtempSync(join(workDir, 'unpacked-'))
  const from = join(root, 'win-unpacked')
  const outDir = mkdtempSync(join(workDir, 'out-'))
  mkdirSync(from, { recursive: true })
  writeFileSync(join(from, 'EnvHarbor.exe'), 'stub executable')
  const libDir = join(
    from,
    'resources',
    'app.asar.unpacked',
    'node_modules',
    '@img',
    'sharp-win32-x64',
    'lib'
  )
  mkdirSync(libDir, { recursive: true })
  writeFileSync(join(libDir, 'libvips-42.dll'), 'stub libvips')
  writeFileSync(join(libDir, 'libvips-cpp-8.18.7.dll'), 'stub libvips cpp')

  const resources = join(from, 'resources')
  mkdirSync(resources, { recursive: true })
  writeFileSync(join(resources, 'app.asar'), 'stub asar')
  mkdirSync(join(resources, 'legal'), { recursive: true })
  writeFileSync(join(resources, 'legal', 'LICENSE'), 'project licence')
  writeFileSync(join(resources, 'legal', 'THIRD_PARTY_NOTICES.md'), 'third party notices')
  // The licence directory is what the builder copies from build/legal.
  cpSync('build/legal', join(resources, 'legal', 'licenses'), { recursive: true })
  return { from, outDir }
}

test('the archive name is derived from the version', () => {
  assert.equal(zipArtifactName('4.21.1'), 'EnvHarbor-Community-4.21.1-win64-portable.zip')
})

test('a complete unpacked tree assembles into a valid ZIP', () => {
  const { from, outDir } = makeUnpacked()
  const { zipPath } = assembleZipDistribution({ from, outDir, version: '4.21.1', internalFixture: true })
  assert.deepEqual(validateZipDistribution(zipPath), [])
})

test('the ZIP carries the standalone libvips DLLs, so they can be replaced', () => {
  const { from, outDir } = makeUnpacked()
  const { zipPath, members } = assembleZipDistribution({ from, outDir, version: '4.21.1', internalFixture: true })
  const flat = members.map((entry) => entry.replace(/\\/g, '/').replace(/^\.\//, ''))
  assert.ok(flat.includes('resources/app.asar.unpacked/node_modules/@img/sharp-win32-x64/lib/libvips-42.dll'))
  assert.ok(flat.includes('resources/app.asar.unpacked/node_modules/@img/sharp-win32-x64/lib/libvips-cpp-8.18.7.dll'))
  // They must not be hidden inside app.asar.
  assert.ok(flat.includes('resources/app.asar'))
  assert.ok(validateZipDistribution(zipPath).length === 0)
})

test('the ZIP carries LGPL-3.0 and the per-component notices', () => {
  const { from, outDir } = makeUnpacked()
  const { members } = assembleZipDistribution({ from, outDir, version: '4.21.1', internalFixture: true })
  const flat = members.map((entry) => entry.replace(/\\/g, '/').replace(/^\.\//, ''))
  assert.ok(flat.includes('resources/legal/licenses/LGPL-3.0.txt'))
  assert.ok(flat.includes('resources/legal/licenses/GPL-3.0.txt'))
  assert.ok(flat.includes('resources/legal/licenses/COMPLIANCE-MANIFEST.json'))
  assert.equal(
    flat.filter((entry) => entry.startsWith('resources/legal/licenses/notices/')).length >= 30,
    true,
    'every component and helper notice must travel with the archive'
  )
})

test('a ZIP missing a required notice fails validation', () => {
  const { from, outDir } = makeUnpacked()
  rmSync(join(from, 'resources', 'legal', 'licenses', 'notices', 'glib.txt'))
  const { zipPath } = assembleZipDistribution({ from, outDir, version: '4.21.1', internalFixture: true })
  assert.match(
    validateZipDistribution(zipPath).join('\n'),
    /missing resources\/legal\/licenses\/notices\/glib\.txt/
  )
})

test('a ZIP that smuggles an update configuration fails validation', () => {
  const { from, outDir } = makeUnpacked()
  writeFileSync(join(from, 'resources', 'app-update.yml'), 'provider: github')
  const { zipPath } = assembleZipDistribution({ from, outDir, version: '4.21.1', internalFixture: true })
  assert.match(validateZipDistribution(zipPath).join('\n'), /must not carry an update configuration/)
})

test('an unpacked tree without the application executable is refused', () => {
  const { from, outDir } = makeUnpacked()
  rmSync(join(from, 'EnvHarbor.exe'))
  assert.throws(
    () => assembleZipDistribution({ from, outDir, version: '4.21.1', internalFixture: true }),
    /missing EnvHarbor\.exe/
  )
})

test('the readme describes the marker-based portable data root and its limits', () => {
  assert.match(DISTRIBUTION_README, /EnvHarbor-Community-Portable\.json beside EnvHarbor\.exe marks this extracted/)
  assert.match(DISTRIBUTION_README, /EnvHarbor-Community-Data beside EnvHarbor\.exe/)
  assert.match(DISTRIBUTION_README, /no environment variable or/)
  assert.match(DISTRIBUTION_README, /read-only, startup fails with a clear error instead of falling back to/)
  assert.match(DISTRIBUTION_README, /credentials encrypted for one Windows/)
  assert.match(DISTRIBUTION_README, /libvips-42\.dll/)
  assert.match(ZIP_PUBLICATION_LIMITS.join(' '), /a build without marker support ignores the marker and is not portable/)
})

test('writing the readme into the preserved candidate directory is refused', () => {
  // The readme is written into the tree before zipping. A frozen candidate must not
  // be modified, so the guard refuses any path inside the preserved root.
  const preservedRoot = mkdtempSync(join(workDir, 'preserved-'))
  const from = join(preservedRoot, 'win-unpacked')
  mkdirSync(from, { recursive: true })
  writeFileSync(join(from, 'EnvHarbor.exe'), 'stub executable')
  assert.throws(
    () =>
      assembleZipDistribution({
        from,
        outDir: workDir,
        version: '4.21.1',
        internalFixture: true,
        preservedRoot
      }),
    /refusing to write the distribution readme into the preserved candidate/
  )
  assert.equal(existsSync(join(from, 'DISTRIBUTION-README.txt')), false)
})

test('a newly assembled ZIP is canonical and carries the portable marker at its root', () => {
  const { from, outDir } = makeUnpacked()
  const { zipPath, members } = assembleZipDistribution({ from, outDir, version: '4.21.1', internalFixture: true })
  assert.deepEqual(canonicalZipMemberProblems(members), [], members.slice(0, 5).join(', '))
  assert.ok(members.includes('EnvHarbor.exe'))
  assert.ok(members.includes(ZIP_PORTABLE_MARKER_FILE))
  assert.ok(members.includes('DISTRIBUTION-README.txt'))
  assert.equal(members.some((m) => m.startsWith('./') || m.startsWith('.\\') || m === '.'), false)
  assert.equal(existsSync(join(from, ZIP_PORTABLE_MARKER_FILE)), true)
  assert.deepEqual(validateZipDistribution(zipPath), [])
})

test('a synthetic root entry or leading dot prefix fails canonical validation of a distribution ZIP', () => {
  const { outDir } = makeUnpacked()
  const { zipPath } = assembleZipDistribution({ from: makeUnpacked().from, outDir, version: '4.21.1', internalFixture: true })
  for (const bad of ['./', '.\\', './EnvHarbor.exe', '.\\EnvHarbor.exe']) {
    const problems = validateZipDistribution(zipPath, [bad, ...zipRequirements()])
    assert.ok(problems.some((p) => p.includes('non-canonical')), `${bad}: ${problems.join(' | ')}`)
  }
})

test('historical dot-prefixed archives still pass member safety, separate from canonical output', () => {
  assert.deepEqual(zipMemberProblems(['./', './EnvHarbor.exe', './resources/app.asar']), [])
  assert.ok(canonicalZipMemberProblems(['./', './EnvHarbor.exe']).length === 2)
})

test('the fixture helper refuses a call that did not opt in as internal', () => {
  const { from, outDir } = makeUnpacked()
  assert.throws(
    () => assembleZipDistribution({ from, outDir, version: '4.21.1' }),
    /internal fixture helper/
  )
  // Nothing may have been written into the input tree by the refused call.
  assert.equal(existsSync(join(from, 'DISTRIBUTION-README.txt')), false)
})
