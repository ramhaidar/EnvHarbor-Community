// Builds the GitHub release body from the version, source identity and format policy.
// Plain Node, no dependencies: it runs in the publishing job after the stage is verified.
// The body is the release notes. Licence texts, notices, the licence inventory, the SBOM and
// known-issues records are not attachments: the same material ships inside every package under
// resources/legal/, and this body links the repository copies at the exact tag.
//
// Usage: node scripts/render-release-notes.mjs
//   RELEASE_VERSION (fallback: package.json)   SOURCE_COMMIT   TAG (fallback: v<version>)
//   RELEASE_BODY_OUT (fallback: release-body.md)
//   RUN_URL, or GITHUB_SERVER_URL + GITHUB_REPOSITORY + GITHUB_RUN_ID
//   REPLACEMENT_FROM_COMMIT  (replace mode only: the replaced publication's commit)
import { writeFileSync } from 'node:fs'
import { readFileSync } from 'node:fs'

import { FORMATS, FORMAT_IDS } from './release-format-policy.mjs'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const version = process.env.RELEASE_VERSION || pkg.version
const commit = process.env.SOURCE_COMMIT || 'unknown'
const tag = process.env.TAG || `v${version}`
const repo = process.env.GITHUB_REPOSITORY || 'ramhaidar/EnvHarbor-Community'
const runUrl =
  process.env.RUN_URL ||
  (process.env.GITHUB_SERVER_URL && process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : '')
const out = process.env.RELEASE_BODY_OUT || 'release-body.md'
const replacementFrom = process.env.REPLACEMENT_FROM_COMMIT || ''
const blob = (path) => `https://github.com/${repo}/blob/${tag}/${path}`

const downloads = []
for (const id of FORMAT_IDS) {
  const format = FORMATS[id]
  if (!format.publishable) continue
  for (const name of format.assets(version)) downloads.push(`- \`${name}\` — ${format.label}`)
}
downloads.push('- `SHA256SUMS.txt` — SHA-256 checksums of every downloadable build asset above')

const lines = [
  `EnvHarbor Community ${version}`,
  '',
  'A free, independent, Docker-optional development environment with native Redis, PHP, Nginx,',
  'Apache, Caddy, FrankenPHP, MySQL, PostgreSQL, MongoDB and Node tooling. Community edition:',
  'no account, no update service, no remote feedback submission.',
  '',
  '## Download',
  '',
  ...downloads,
  '',
  'Installers are the `.exe` setup, the `.dmg` images and the `.deb`/`.rpm` packages. The ZIP',
  'archives are standalone directory forms: the macOS ZIPs contain the `.app`, the Windows ZIP is',
  'the unpacked application. Standalone does not mean portable data: passwords and service data',
  'stay in the per-user data directory below, they do not travel with the executable.',
  '',
  'GitHub also attaches the automatic Source code (zip) and Source code (tar.gz) for this tag.',
  'Those do not replace the two corresponding-source archives listed above, which carry the',
  'native-source and vendored-crate material needed to rebuild the shipped libraries.',
  '',
  '## Verify before running',
  '',
  'Compare your download against `SHA256SUMS.txt`:',
  '',
  '```text',
  'sha256sum -c SHA256SUMS.txt        # macOS/Linux',
  'Get-FileHash -Algorithm SHA256 <file>   # Windows PowerShell',
  '```',
  '',
  'A matching checksum confirms the file arrived intact. It does not prove who built it:',
  'checksums are not publisher authentication.',
  '',
  '## Signing status',
  '',
  '- Windows: unsigned. Expect SmartScreen to warn about an unsigned executable. That warning',
  '  is expected for an unsigned build; do not disable Windows security to get past it.',
  '- macOS: not Developer ID signed and not notarized (at most an ad-hoc signature from the',
  '  build runner). Gatekeeper may warn or quarantine the app; right-click Open is the macOS',
  '  mechanism. Do not disable Gatekeeper.',
  '- Linux: packages are not repository-signed. Install only after the checksum matches.',
  '',
  '## Data locations',
  '',
  'Community data never uses the official FlyEnv directories. The Electron user-data directory',
  'is named `EnvHarbor-Community` under:',
  '',
  '- Windows: `%APPDATA%\\EnvHarbor-Community`',
  '- macOS: `~/Library/Application Support/EnvHarbor-Community`',
  '- Linux: `$XDG_CONFIG_HOME/EnvHarbor-Community` (usually `~/.config/EnvHarbor-Community`)',
  '',
  'The licence texts and third-party notices also ship inside every package under',
  '`resources/legal/`.',
  '',
  '## Records for this release',
  '',
  `- [LICENSE (BSD-3-Clause)](${blob('LICENSE')})`,
  `- [THIRD_PARTY_NOTICES.md](${blob('THIRD_PARTY_NOTICES.md')})`,
  `- [License inventory](${blob('docs/release/license-inventory.md')})`,
  `- [SBOM (SPDX JSON)](${blob('docs/release/sbom.spdx.json')})`,
  `- [Known issues](${blob('docs/release/known-issues.md')})`,
  '',
  ...(replacementFrom && replacementFrom !== commit
    ? [
        '## Replacement notice',
        '',
        `This release replaces an earlier publication of v${version} built from [${replacementFrom}](https://github.com/${repo}/commit/${replacementFrom}).`,
        'Downloads obtained before the replacement have different hashes. Verify every file',
        'against the attached `SHA256SUMS.txt`. The tag now resolves to the Source commit',
        'listed under Notes; it does not claim byte identity with the replaced downloads.',
        ''
      ]
    : []),
  '## Notes',
  '',
  `- Source commit: ${commit === 'unknown' ? commit : `[${commit}](https://github.com/${repo}/commit/${commit})`}`,
  `- Tag: ${tag}`,
  ...(runUrl ? [`- Build run: ${runUrl}`] : []),
  '- Signing: none of the downloads carries a publisher identity (see Signing status).',
  '- Updates: this build has no update service and never polls an upstream feed.',
  '- Feedback: report issues at https://github.com/ramhaidar/EnvHarbor-Community/issues.',
  '- Attribution: EnvHarbor Community is an independent fork of FlyEnv by Pengfei Xu',
  '  (https://github.com/xpf0000/FlyEnv). It is not endorsed by upstream.',
  ''
]

writeFileSync(out, lines.join('\n'))
console.log(`wrote ${out}`)
