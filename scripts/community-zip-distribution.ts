/**
 * Extractable ZIP distribution.
 *
 * The portable target is a self-extracting executable: it unpacks to a temporary directory
 * and removes it afterwards. That may leave a user no practical way to replace the
 * LGPL-covered libvips DLLs, so an extractable directory form is prepared as the
 * public-distribution alternative. The standalone portable EXE stays a private candidate.
 *
 * This module only assembles and validates. It does not publish. Portable data-root
 * behaviour comes from the ZIP-only marker written into the verified staging copy: a
 * packaged Windows community build recognizing that marker beside its executable keeps
 * its data under `EnvHarbor-Community-Data` there.
 */
import { existsSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'

import { createZipArchive, listZipEntries } from './lib/archive-tool'
import { canonicalZipMemberProblems } from './lib/zip-safety'
import {
  ZIP_PORTABLE_MARKER_FILE,
  renderZipPortableMarker
} from '../src/shared/community-data-path'

export { ZIP_PORTABLE_MARKER_FILE, renderZipPortableMarker }

export const DEFAULT_UNPACKED_DIR = 'release-community/win-unpacked'

export const zipArtifactName = (version: string): string =>
  `EnvHarbor-Community-${version}-win64-portable.zip`

/** Distributed readme. States what is and is not true of an extracted tree. */
export const DISTRIBUTION_README = `EnvHarbor Community — portable Windows x64 ZIP distribution
================================================================

This archive is the unpacked application in portable ZIP form. Extract it with Windows
Explorer, 7-Zip or WinRAR and run EnvHarbor.exe directly; no environment variable or
launcher script is needed.

Data root
---------
The file EnvHarbor-Community-Portable.json beside EnvHarbor.exe marks this extracted
copy as portable. On this Windows community build, application-managed data is kept
under EnvHarbor-Community-Data beside EnvHarbor.exe: user data, session data, logs, the
runtime root and dependent services all use that directory. Moving the whole extracted
folder moves that data with it, and two extracted copies keep separate data. If the
folder is read-only, startup fails with a clear error instead of falling back to
installed data. To run as an installed build instead, use the Setup installer; do not
copy the marker into an installed copy expecting it to be ignored. Windows itself may
still record operating-system traces such as recent-file entries; only
application-managed data is covered here, and credentials encrypted for one Windows
account or machine may not decrypt under another.

Replacing the image library
---------------------------
This build uses libvips, which is distributed under the GNU Lesser General Public License.
The shared libraries are shipped as standalone files so they can be replaced:

  resources\\app.asar.unpacked\\node_modules\\@img\\sharp-win32-x64\\lib\\libvips-42.dll
  resources\\app.asar.unpacked\\node_modules\\@img\\sharp-win32-x64\\lib\\libvips-cpp-8.18.7.dll

Build a compatible libvips and replace those two files. Nothing else needs to change and no
container has to be rebuilt: they are plain DLLs on disk. The corresponding source for the
shipped libraries is provided alongside this release.

Notices
-------
  resources\\legal\\              project licence, third-party notices, licence inventory
  resources\\legal\\licenses\\     full licence texts, per-component notices, manifest
`

export interface ZipResult {
  zipPath: string
  members: string[]
}

/**
 * Internal fixture helper. Do not call this from a release path.
 *
 * It writes `DISTRIBUTION-README.txt` into its input tree, which is acceptable only for a
 * disposable fixture tree. The production entry point is `scripts/assemble-community-zip.ts`,
 * which stages a copy and never writes into its source. The explicit `internalFixture` flag
 * makes an accidental production call fail instead of mutating a tree.
 */
export const assembleZipDistribution = (options: {
  from?: string
  outDir: string
  version: string
  /** Must be true to write into the preserved candidate directory. */
  allowFrozenMutation?: boolean
  /** Must be true: marks the caller as this helper's own fixture test. */
  internalFixture?: boolean
  /** Overrides the preserved-candidate root; tests point it at their own fixture. */
  preservedRoot?: string
}): ZipResult => {
  if (options.internalFixture !== true) {
    throw new Error(
      'assembleZipDistribution is an internal fixture helper; build a distribution with scripts/assemble-community-zip.ts'
    )
  }
  const from = options.from ?? DEFAULT_UNPACKED_DIR
  if (!existsSync(join(from, 'EnvHarbor.exe'))) {
    throw new Error(`unpacked application is missing EnvHarbor.exe: ${from}`)
  }
  // The distribution readme is written into the tree before zipping, so the tree must be a
  // staging copy. Writing into the preserved candidate would alter a frozen artifact.
  const frozen = resolve(options.preservedRoot ?? 'release-community') + sep
  if (resolve(from).startsWith(frozen) && options.allowFrozenMutation !== true) {
    throw new Error(
      [
        `refusing to write the distribution readme into the preserved candidate: ${from}`,
        'Stage a copy outside release-community/ (for example release-community-next/win-unpacked) and zip that.'
      ].join(' ')
    )
  }
  writeFileSync(join(from, 'DISTRIBUTION-README.txt'), DISTRIBUTION_README, 'utf8')
  writeFileSync(join(from, ZIP_PORTABLE_MARKER_FILE), renderZipPortableMarker(), 'utf8')
  const zipPath = join(options.outDir, zipArtifactName(options.version))
  createZipArchive(zipPath, from)
  return { zipPath, members: listZipEntries(zipPath) }
}

const normalise = (entry: string): string =>
  entry.replace(/[\\/]+/g, '/').replace(/^\.\//, '').replace(/\/$/, '')

/** The only files the ZIP assembly may add to the verified payload, in the staging copy. */
export const ZIP_ONLY_ADDITIONS = ['DISTRIBUTION-README.txt', ZIP_PORTABLE_MARKER_FILE] as const

/** Required members of a distributable ZIP. Paths are relative to the archive root. */
export const zipRequirements = (): string[] => [
  'EnvHarbor.exe',
  'DISTRIBUTION-README.txt',
  ZIP_PORTABLE_MARKER_FILE,
  'resources/app.asar',
  'resources/app.asar.unpacked/node_modules/@img/sharp-win32-x64/lib/libvips-42.dll',
  'resources/app.asar.unpacked/node_modules/@img/sharp-win32-x64/lib/libvips-cpp-8.18.7.dll',
  'resources/legal/LICENSE',
  'resources/legal/THIRD_PARTY_NOTICES.md',
  'resources/legal/licenses/LGPL-2.1.txt',
  'resources/legal/licenses/LGPL-3.0.txt',
  'resources/legal/licenses/GPL-3.0.txt',
  'resources/legal/licenses/MPL-1.1.txt',
  'resources/legal/licenses/COMPLIANCE-MANIFEST.json',
  'resources/legal/licenses/notices/sharp-libvips-THIRD-PARTY-NOTICES.md',
  'resources/legal/licenses/notices/heif.txt',
  'resources/legal/licenses/notices/glib.txt'
]

export const validateZipDistribution = (zipPath: string, members?: string[]): string[] => {
  const problems: string[] = []
  if (!existsSync(zipPath) || statSync(zipPath).size === 0) {
    return [`portable ZIP is missing or empty: ${zipPath}`]
  }
  // One listing per archive: the caller that already read the members hands them in, so the
  // contract check and the member-safety check cannot disagree about the same archive.
  // Canonical-layout problems are reported on the raw names before any normalisation;
  // historical archives stay checkable through zipMemberProblems, not through this validator.
  const rawMembers = members ?? listZipEntries(zipPath)
  problems.push(...canonicalZipMemberProblems(rawMembers))
  const listed = rawMembers.map(normalise)
  const present = new Set(listed)
  for (const required of zipRequirements()) {
    if (!present.has(required)) {
      problems.push(`portable ZIP is missing ${required}`)
    }
  }
  for (const member of listed) {
    if (/(^|\/)app-update\.ya?ml$/i.test(member)) {
      problems.push(`portable ZIP must not carry an update configuration: ${member}`)
    }
    if (member.startsWith('resources/legal/licenses/notices/') && member.endsWith('.txt')) {
      // Present but not checked for content here; the packaged-compliance validator reads
      // the extracted tree and compares hashes.
      continue
    }
  }
  return problems
}

/** Portable semantics come from the marker in a build that recognizes it, never from layout alone. */
export const ZIP_PUBLICATION_LIMITS = [
  'Portable data-root behaviour comes from the ZIP-only marker beside EnvHarbor.exe in a packaged Windows community build that recognizes it; a build without marker support ignores the marker and is not portable.',
  'Replacing the two libvips DLLs is necessary but the notice set and corresponding source must ship alongside the archive.',
  'Publication still requires the owner decisions recorded in the qualification report and a packaged runtime check of the matching build.'
] as const
