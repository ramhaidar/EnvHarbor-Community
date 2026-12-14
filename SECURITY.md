# Security Policy

## Reporting a vulnerability

Report security issues privately to the maintainer of this repository. Do not open a
public issue for a vulnerability, and do not include working exploit code in a public
issue.

Include: the version and artifact name, the exact steps, the observed effect, and the
configuration you used (installer or portable, and whether any plugin or service was
installed).

This repository has no published security contact address yet. Until one exists, use
the contact method the owner publishes with the first release; do not send reports to
upstream FlyEnv channels, which are not responsible for this fork.

## Supported versions

Only the latest published build is supported. There are no long-term support branches.

## Security properties this project intends to keep

These are enforced by tests in `scripts/` and `plugins/tests/`; a pull request that
weakens one of them will not be merged.

| Property | Where it is enforced |
| --- | --- |
| Plugin registry and artifact transport is HTTPS only | `PluginManager.assertSourceTransport`, `plugins/tests/plugin-redirect-policy.test.ts` |
| Loopback HTTP fixtures are impossible in packaged builds | `SmokeAdmissionPolicy`, `plugins/tests/smoke-admission-policy.test.ts` |
| Plugin installs require a valid SHA-256 and a matching install token | `PluginSourcePolicy.communityEntryIssues`, plugin install tests |
| Only the fixed registry allowlist can be treated as official | `PluginSourcePolicy.classifyPluginSource` |
| Community builds never poll an update feed | `shouldCheckForUpdates`, `src/fork/module/App/index.ts` |
| Secrets are encrypted with the OS keystore (DPAPI on Windows) | `src/main/Application.ts` (`safeStorage`) |
| MCP binds loopback unless remote access is explicitly enabled | `MCPConfigManager`, `MCPServer` |
| Managed hosts-file edits preserve unmanaged entries | `community-hosts-isolation-test.ts` |
| Local features need no activation code and no network | `community-edition-policy.ts`, entitlement tests |

## Remediated findings

### Embedded RSA private key in the site-list store (removed)

An RSA **private** key was embedded in `src/fork/module/Host/HostFile.ts` and used with
`node-rsa` to "encrypt" `host.json`; the matching public key sat beside it and decrypted
the file on read. Both halves shipped in the client, so the scheme gave no confidentiality
and no authenticity: anyone with the source could produce a file the app accepted.

Treatment: the key pair is treated as **compromised**. Both key literals and the
`node-rsa` dependency were removed from this file. `host.json` is now plain JSON in a
versioned envelope with a SHA-256 checksum of the site list. The checksum detects
corruption and casual edits; it is **not** a signature and must not be described as one.

What is unaffected: local sites, virtual-host generation, hosts-file management and SSL
all read the same exported functions as before.

Legacy files stay readable: reading an upstream-encrypted `host.json` only needs the
*public* exponent, so the public half is retained and used to decode such a file once,
validate every record as untrusted input, and rewrite it in the current format. It is
not an authentication mechanism and grants nothing. The private half is not in the
source, the build or the artifacts. Details and downgrade rules:
`docs/release/host-store-migration.md`.

A file that cannot be read is copied to a unique `host.recovery-*.json`, a
`host.json.recovery-required` marker blocks further saves, and the UI reports the
problem instead of showing an empty site list.

### Upstream feedback submission (removed)

The in-app feedback form was removed 2026-12-14. The About tab links to
`https://github.com/ramhaidar/EnvHarbor-Community/issues`; no feedback is posted to the
upstream service and no local report file is written.

## Out of scope

- Vulnerabilities in upstream FlyEnv: report them to the upstream project.
- Third-party plugins and the runtimes they download.
- The unsigned-artifact SmartScreen warning: that is a signing decision, not a bug.
