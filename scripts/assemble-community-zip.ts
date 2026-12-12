/**
 * Operator entry point for the extractable Windows x64 distribution.
 *
 * `scripts/community-zip-distribution.ts` owns the archive contract (readme text, required
 * members, update-descriptor rules) but has no command line, so the canonical release build
 * never produced a ZIP. This file adds the missing entry point and nothing else: it does not
 * compile, package, publish or touch the workflow.
 *
 * Safety model, in order:
 *   1. The source tree must be a verified build output: its parent carries the
 *      `.envforge-build-output` marker and a strict `SHA256SUMS.txt` whose entries still
 *      match, name only safe relative paths and include the version's executables.
 *   2. The unpacked tree's *payload identity* is a separate question from that manifest.
 *      It is established only by `--payload-manifest`, a per-file manifest captured from a
 *      verified payload extraction; without it the run either stops or, under
 *      `--unverified-payload-identity`, labels the result explicitly unverified.
 *   3. The archive destination, the staging directory and the extraction directory must all
 *      be disjoint from the source tree, its build-output parent and every frozen candidate,
 *      after realpath resolution.
 *   4. The source tree is copied into an exclusive staging directory; only the enumerated
 *      ZIP-only additions (distribution readme and portable marker) are written into the
 *      copy, never into the source, and every other staged byte must match the source.
 *   5. The archive is built at a temporary path and published with no-clobber semantics, so
 *      an existing file is never replaced.
 *   6. The archive is checked as an archive — member safety, required members, update
 *      descriptor — and extraction happens only after those checks pass. Extraction adds a
 *      byte comparison of every file plus the packaged compliance validators.
 *
 * Usage:
 *   tsx scripts/assemble-community-zip.ts --from <unpacked-dir> --out <empty-owned-dir>
 *     --version 4.21.1 [--stage <new-dir>] [--extract <new-dir>]
 *     [--payload-manifest <file>] [--unverified-payload-identity] [--json]
 */
import { createHash } from 'node:crypto'
import {
  constants as fsConstants,
  copyFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import { createZipArchive, extractZipArchive, listZipEntries, listZipEntriesVerbose } from './lib/archive-tool'
import { parseStrictManifest, payloadManifestProblems } from './lib/payload-identity'
import { OWNERSHIP_MARKER, checkSafeOutputDir } from './lib/safe-output'
import { collectTreeHashes, compareTrees, sameFile, zipMemberProblems } from './lib/zip-safety'
import {
  DISTRIBUTION_README,
  ZIP_ONLY_ADDITIONS,
  ZIP_PORTABLE_MARKER_FILE,
  renderZipPortableMarker,
  validateZipDistribution,
  zipArtifactName
} from './community-zip-distribution'
import {
  validateNoUpdaterConfig,
  validateNotices,
  validatePackagedNativeCompliance
} from './community-release-artifacts'

export interface AssembleOptions {
  from: string
  out: string
  version: string
  stage?: string
  extract?: string
  /** Additional paths that must never be written to (preserved candidates, etc.). */
  extraFrozen?: string[]
  /** Per-file manifest captured from a verified payload extraction, proving identity. */
  payloadManifest?: string
  /** Continue without payload identity, labelling the result explicitly unverified. */
  allowUnverifiedPayloadIdentity?: boolean
  json?: boolean
  /** Test seams: substitute the archive primitives so failure paths can be proven. */
  hooks?: {
    createZipArchive?: typeof createZipArchive
    listZipEntries?: typeof listZipEntries
    listZipEntriesVerbose?: typeof listZipEntriesVerbose
    extractZipArchive?: typeof extractZipArchive
  }
}

export interface ProvenanceEvidence {
  verified: boolean
  method: 'payload-manifest' | 'none'
  problems: string[]
}

export interface AssembleResult {
  zipPath: string
  zipBytes: number
  zipSha256: string
  stageDir: string
  extractDir?: string
  memberCount: number
  /** True only when the payload identity is verified, an extraction pass ran, and every check passed. */
  releaseQualified: boolean
  /** The single admission list that decided `releaseQualified`; empty means qualified. */
  admissionProblems: string[]
  problems: string[]
  provenance: ProvenanceEvidence
}

const sha256File = (file: string): string =>
  createHash('sha256').update(readFileSync(file)).digest('hex')

export const usage = (): string =>
  [
    'assemble-community-zip — build the extractable Windows x64 distribution from a verified build',
    '',
    '  --from <dir>       unpacked application tree (must contain EnvHarbor.exe)',
    '  --out <dir>        existing directory for the archive; must not already contain it',
    '  --version <x.y.z>  version used in the archive name',
    '  --stage <dir>      new directory for the exclusive staging copy (default: <out>/.stage)',
    '  --extract <dir>    new directory to extract into and compare against the staging copy;',
    '                     required for a release-qualified result',
    '  --payload-manifest <file>  per-file manifest captured from a verified payload extraction',
    '  --unverified-payload-identity  continue and label the archive unverified',
    '  --json             print the result as JSON',
    '  --help             this text'
  ].join('\n')

/** Parse `--flag value` and `--flag=value`. Unknown, duplicated or valueless flags throw. */
export const parseArgs = (argv: string[]): AssembleOptions => {
  const values = new Map<string, string>()
  const booleanFlags = new Set(['--json', '--help', '--unverified-payload-identity'])
  const known = new Set([
    '--from',
    '--out',
    '--version',
    '--stage',
    '--extract',
    '--payload-manifest'
  ])
  let help = false
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]
    if (booleanFlags.has(token)) {
      if (token === '--help') help = true
      else values.set(token, 'true')
      continue
    }
    const [flag, inline] = token.includes('=') ? token.split(/=(.*)/s).slice(0, 2) : [token, undefined]
    if (!known.has(flag)) {
      throw new Error(`unknown argument: ${token}`)
    }
    if (values.has(flag)) {
      throw new Error(`argument given twice: ${flag}`)
    }
    const value = inline ?? argv[index + 1]
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`argument needs a value: ${flag}`)
    }
    if (inline === undefined) index += 1
    values.set(flag, value)
  }
  if (help) {
    throw new HelpRequested()
  }
  for (const required of ['--from', '--out', '--version']) {
    if (!values.has(required)) throw new Error(`missing required argument: ${required}`)
  }
  const version = values.get('--version') as string
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`version must be x.y.z: ${version}`)
  return {
    from: values.get('--from') as string,
    out: values.get('--out') as string,
    version,
    stage: values.get('--stage'),
    extract: values.get('--extract'),
    payloadManifest: values.get('--payload-manifest'),
    allowUnverifiedPayloadIdentity: values.get('--unverified-payload-identity') === 'true',
    json: values.get('--json') === 'true'
  }
}

export class HelpRequested extends Error {
  constructor() {
    super(usage())
    this.name = 'HelpRequested'
  }
}

/**
 * Structural provenance only: the parent is a marker-owned build output whose strict manifest
 * still matches the files it names and, when a version is given, names that version's two
 * executables. This proves the build output was not altered after it was written. It does not
 * prove the unpacked tree is the payload of those executables — see `payloadIdentity`.
 */
export const provenanceProblems = (from: string, version?: string): string[] => {
  const problems: string[] = []
  const parent = dirname(resolve(from))
  if (!existsSync(join(parent, OWNERSHIP_MARKER))) {
    problems.push(
      `source tree is not a verified build output: ${parent} has no ${OWNERSHIP_MARKER} marker`
    )
  }
  const manifest = join(parent, 'SHA256SUMS.txt')
  if (!existsSync(manifest)) {
    problems.push(`source tree has no manifest beside it: ${manifest} is missing`)
    return problems
  }
  const parsed = parseStrictManifest(readFileSync(manifest, 'utf8'), 'SHA256SUMS.txt')
  problems.push(...parsed.problems)
  for (const entry of parsed.entries) {
    const file = join(parent, entry.name)
    if (!existsSync(file)) {
      problems.push(`manifest names a file that is absent: ${entry.name}`)
      continue
    }
    if (sha256File(file) !== entry.sha256) {
      problems.push(`manifest no longer matches the build output: ${entry.name}`)
    }
  }
  if (version !== undefined) {
    const named = new Set(parsed.entries.map((entry) => entry.name.toLowerCase()))
    for (const required of [
      `EnvHarbor-Community-Setup-${version}.exe`,
      `EnvHarbor-Community-Portable-${version}.exe`
    ]) {
      if (!named.has(required.toLowerCase())) {
        problems.push(`manifest does not name this version's ${required}`)
      }
    }
  }
  return problems
}

/**
 * Payload identity: is this unpacked tree the payload of a verified installer or portable?
 * Only a per-file manifest captured from such an extraction answers that. Comparing the tree
 * with itself, or with a staging copy, proves nothing about the packaged artifact.
 */
export const payloadIdentity = (from: string, payloadManifest?: string): ProvenanceEvidence => {
  if (payloadManifest === undefined) {
    return {
      verified: false,
      method: 'none',
      problems: [
        'no payload-identity evidence supplied: the unpacked tree cannot be shown to be the payload of a verified installer or portable executable; supply --payload-manifest captured from a verified extraction'
      ]
    }
  }
  const problems = payloadManifestProblems(from, resolve(payloadManifest))
  return problems.length === 0
    ? { verified: true, method: 'payload-manifest', problems: [] }
    : { verified: false, method: 'payload-manifest', problems }
}

/**
 * The staged ZIP tree may differ from the verified source tree only by the enumerated
 * ZIP-only additions. A source tree already carrying one of those files, a changed or
 * missing payload file, or any other addition fails here.
 */
export const zipOnlyAdditionProblems = (sourceRoot: string, stagedRoot: string): string[] => {
  const problems: string[] = []
  const allowed = new Set<string>(ZIP_ONLY_ADDITIONS)
  const source = collectTreeHashes(sourceRoot)
  const staged = collectTreeHashes(stagedRoot)
  if (source.skipped.length > 0) {
    problems.push(`source tree has unhashed files: ${source.skipped.slice(0, 5).join('; ')}`)
  }
  if (staged.skipped.length > 0) {
    problems.push(`staged tree has unhashed files: ${staged.skipped.slice(0, 5).join('; ')}`)
  }
  for (const addition of ZIP_ONLY_ADDITIONS) {
    if (source.files.has(addition)) {
      problems.push(`source tree already contains the ZIP-only file ${addition}`)
    }
    if (!staged.files.has(addition)) {
      problems.push(`staged tree is missing the enumerated ZIP-only addition: ${addition}`)
    }
  }
  for (const [path, entry] of source.files) {
    const got = staged.files.get(path)
    if (got === undefined) {
      problems.push(`staged tree is missing a verified payload file: ${path}`)
    } else if (got.sha256 !== entry.sha256 || got.size !== entry.size) {
      problems.push(`staged tree changed a verified payload file: ${path}`)
    }
  }
  for (const path of staged.files.keys()) {
    if (!source.files.has(path) && !allowed.has(path)) {
      problems.push(`staged tree adds a file outside the enumerated ZIP-only additions: ${path}`)
    }
  }
  return problems
}

/**
 * The single admission decision. An archive is release-qualified only when an extraction pass ran,
 * the payload identity is proven, and no archive or content problem was found. Kept pure and
 * exported so the decision itself can be tested apart from the filesystem and the archive tool.
 */
export const admissionProblems = (input: {
  extracted: boolean
  identityVerified: boolean
  problems: string[]
}): string[] => {
  const blockers: string[] = []
  if (!input.extracted) {
    blockers.push(
      'no extraction pass: the archive was validated as a listing only and is not release-qualified'
    )
  }
  if (!input.identityVerified) {
    blockers.push('payload identity is unverified: this archive is not a proven payload')
  }
  blockers.push(...input.problems)
  return blockers
}

const frozenRoots = (from: string, extraFrozen?: string[]): string[] => {
  const roots = [from, dirname(from), resolve('release-community')]
  for (const extra of extraFrozen ?? []) roots.push(resolve(extra))
  return roots
}

const assertDisjoint = (label: string, target: string, frozen: string[], allowedRoots: string[]): void => {
  const verdict = checkSafeOutputDir(target, { allowedRoots, frozenPaths: frozen })
  if (!verdict.ok) throw new Error(`refusing to use ${label}: ${verdict.reason}`)
}

export const assembleExtractableZip = (options: AssembleOptions): AssembleResult => {
  const from = resolve(options.from)
  const outDir = resolve(options.out)
  const problems: string[] = []
  const hooks = options.hooks ?? {}
  const makeZip = hooks.createZipArchive ?? createZipArchive
  const listMembers = hooks.listZipEntries ?? listZipEntries
  const listVerbose = hooks.listZipEntriesVerbose ?? listZipEntriesVerbose
  const unpack = hooks.extractZipArchive ?? extractZipArchive

  if (!existsSync(join(from, 'EnvHarbor.exe'))) {
    throw new Error(`unpacked application is missing EnvHarbor.exe: ${from}`)
  }
  const provenance = provenanceProblems(from, options.version)
  if (provenance.length > 0) {
    throw new Error(
      [
        `refusing to assemble from a tree whose provenance is not established: ${from}`,
        ...provenance
      ].join('\n  ')
    )
  }
  if (!existsSync(outDir) || !statSync(outDir).isDirectory()) {
    throw new Error(`output directory must already exist and be a directory: ${outDir}`)
  }
  if (lstatSync(outDir).isSymbolicLink()) {
    throw new Error(`output directory is a symlink or junction: ${outDir}`)
  }

  const frozen = frozenRoots(from, options.extraFrozen)
  const zipPath = join(outDir, zipArtifactName(options.version))
  if (existsSync(zipPath)) {
    throw new Error(`refusing to overwrite an existing archive: ${zipPath}`)
  }
  // The archive destination must not sit in the source tree, its build-output parent, or any
  // preserved candidate — including when staging is redirected elsewhere.
  assertDisjoint('archive destination', outDir, frozen, [])

  const stageDir = resolve(options.stage ?? join(outDir, '.stage'))
  const allowedRoots = [outDir, dirname(stageDir)]
  if (options.extract !== undefined) allowedRoots.push(dirname(resolve(options.extract)))
  assertDisjoint('staging directory', stageDir, frozen, allowedRoots)
  if (options.extract !== undefined) {
    assertDisjoint('extraction directory', resolve(options.extract), frozen, allowedRoots)
  }
  if (existsSync(stageDir)) {
    throw new Error(`staging directory already exists; refusing to reuse it: ${stageDir}`)
  }

  const identity = payloadIdentity(from, options.payloadManifest)
  if (identity.problems.length > 0 && options.allowUnverifiedPayloadIdentity !== true) {
    throw new Error(
      [
        `refusing to assemble without payload identity for: ${from}`,
        ...identity.problems,
        'pass --unverified-payload-identity to assemble anyway and label the result unverified'
      ].join('\n  ')
    )
  }
  // An unverified payload identity is a provenance label, not an archive-safety failure: it
  // stops a *claim*, not the extraction. The CLI reports it and exits non-zero on its own.

  mkdirSync(stageDir)
  writeFileSync(join(stageDir, OWNERSHIP_MARKER), `${new Date().toISOString()}\n`)
  const stagedTree = join(stageDir, 'win-unpacked')
  cpSync(from, stagedTree, { recursive: true })

  const copyProblems = compareTrees(from, stagedTree)
  if (copyProblems.length > 0) {
    throw new Error(
      [`staging copy does not match the source tree: ${from}`, ...copyProblems.slice(0, 10)].join(
        '\n  '
      )
    )
  }

  // The readme and portable marker belong to the distribution, not to the preserved candidate.
  writeFileSync(join(stagedTree, 'DISTRIBUTION-README.txt'), DISTRIBUTION_README, 'utf8')
  writeFileSync(join(stagedTree, ZIP_PORTABLE_MARKER_FILE), renderZipPortableMarker(), 'utf8')
  const additionProblems = zipOnlyAdditionProblems(from, stagedTree)
  if (additionProblems.length > 0) {
    throw new Error(
      [`staging copy differs from the source tree beyond the enumerated ZIP-only additions: ${from}`, ...additionProblems.slice(0, 10)].join(
        '\n  '
      )
    )
  }

  // Build at a temporary path. The archive earns its release name only after every check passes:
  // before that, nothing exists under that name, so a rejected archive can never be mistaken for a
  // distribution.
  const tempZip = join(outDir, `.envforge-${process.pid}-${Date.now()}.tmp.zip`)
  if (existsSync(tempZip)) throw new Error(`temporary archive path already exists: ${tempZip}`)
  try {
    makeZip(tempZip, stagedTree)
  } catch (error) {
    rmSync(tempZip, { force: true })
    throw new Error(`archive creation failed; nothing was published: ${(error as Error).message}`)
  }

  // Only the temporary archive belongs to this invocation, so it is the only thing cleaned up.
  const abort = (message: string): never => {
    rmSync(tempZip, { force: true })
    throw new Error(message)
  }

  const members = listMembers(tempZip)
  const verbose = listVerbose(tempZip)
  problems.push(...zipMemberProblems(members, { verboseListing: verbose }))
  problems.push(...validateZipDistribution(tempZip, members))

  // An archive that already failed its own checks is never extracted: a hostile or malformed
  // member must not reach the filesystem at all.
  if (problems.length > 0) {
    abort(
      [`archive failed validation; nothing was extracted: ${zipPath}`, ...problems.slice(0, 20)].join(
        '\n  '
      )
    )
  }

  let extractDir: string | undefined
  if (options.extract !== undefined) {
    extractDir = resolve(options.extract)
    if (existsSync(extractDir)) {
      abort(`extraction directory already exists; refusing to reuse it: ${extractDir}`)
    }
    mkdirSync(extractDir, { recursive: true })
    unpack(tempZip, extractDir)
    problems.push(...compareTrees(stagedTree, extractDir).map((p) => `extracted tree: ${p}`))
    const resources = join(extractDir, 'resources')
    // A failed extraction leaves no resources directory; that is a reported problem, not a crash.
    if (!existsSync(resources)) {
      problems.push('extracted tree has no resources directory')
    } else {
      problems.push(...validateNotices(resources).map((p) => `notices: ${p}`))
      problems.push(...validatePackagedNativeCompliance(resources).map((p) => p))
      problems.push(...validateNoUpdaterConfig(resources).map((p) => `updater: ${p}`))
    }
    for (const critical of [
      'EnvHarbor.exe',
      'resources/app.asar',
      'resources/app.asar.unpacked/node_modules/@img/sharp-win32-x64/lib/libvips-42.dll'
    ]) {
      if (!sameFile(join(stagedTree, critical), join(extractDir, critical))) {
        problems.push(`extracted ${critical} differs from the staged file`)
      }
    }
    // A failed content check never leaves the archive under the release name. The temporary
    // archive is published under a clearly non-release name so the failure stays diagnosable.
  }

  // One admission decision, taken before the publish name is chosen. Provenance is part of the
  // predicate: an archive whose payload identity is missing or invalid never earns the release
  // name, however well its extraction and content checks went. The same list is what the CLI
  // reports, so the filename, the success message and the exit code cannot disagree.
  const admission = admissionProblems({
    extracted: options.extract !== undefined,
    identityVerified: identity.verified,
    problems
  })
  const releaseQualified = admission.length === 0

  const publishPath = releaseQualified
    ? zipPath
    : join(
        outDir,
        `${zipArtifactName(options.version).replace(/\.zip$/, '')}${
          options.extract === undefined ? '.listing-only' : '.NOT-RELEASE'
        }.zip`
      )

  try {
    copyFileSync(tempZip, publishPath, fsConstants.COPYFILE_EXCL)
  } catch (error) {
    abort(`refusing to publish the archive (no-clobber): ${(error as Error).message}`)
  }
  rmSync(tempZip, { force: true })

  return {
    zipPath: publishPath,
    zipBytes: statSync(publishPath).size,
    zipSha256: sha256File(publishPath),
    stageDir,
    extractDir,
    memberCount: members.length,
    releaseQualified,
    admissionProblems: admission,
    problems,
    provenance: identity
  }
}

/**
 * Everything that stops a result being called a release-qualified distribution. This is the exact
 * list that decided the publish name and `releaseQualified`, so the CLI and its tests cannot
 * disagree about what "qualified" means.
 */
export const releaseProblems = (result: AssembleResult): string[] => [...result.admissionProblems]

const isEntrypoint = (): boolean => {
  const entry = (process.argv[1] ?? '').replace(/\\/g, '/')
  return /assemble-community-zip\.(ts|js|mjs)$/.test(entry)
}

if (isEntrypoint()) {
  let options: AssembleOptions
  try {
    options = parseArgs(process.argv.slice(2))
  } catch (error) {
    if (error instanceof HelpRequested) {
      console.log(usage())
      process.exit(0)
    }
    console.error(`FAIL ${(error as Error).message}`)
    console.error(usage())
    process.exit(2)
  }
  try {
    const result = assembleExtractableZip(options)
    if (options.json) {
      console.log(JSON.stringify(result, null, 2))
    } else {
      console.log(
        `${result.releaseQualified ? 'release-qualified archive' : 'non-release archive'} ${result.zipPath} (${result.zipBytes} bytes, ${result.memberCount} members)`
      )
      console.log(`sha256 ${result.zipSha256}`)
      console.log(`staged tree ${result.stageDir}`)
      console.log(
        `payload identity ${result.provenance.verified ? 'verified by payload manifest' : 'UNVERIFIED'}`
      )
      if (result.extractDir !== undefined) console.log(`extracted tree ${result.extractDir}`)
    }
    if (result.problems.length > 0) {
      for (const problem of result.problems) console.error(`WARN ${problem}`)
    }
    const blocking = releaseProblems(result)
    if (blocking.length > 0) {
      for (const problem of blocking) console.error(`FAIL ${problem}`)
      process.exit(1)
    }
    console.log('extractable distribution assembled, extracted and validated')
  } catch (error) {
    console.error(`FAIL ${(error as Error).message}`)
    process.exit(1)
  }
}
