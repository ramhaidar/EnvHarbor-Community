# Installation — Windows 11 x64

## Artifacts

| File | What it is |
| --- | --- |
| `EnvHarbor-Community-Setup-<version>.exe` | NSIS installer (choose the install directory) |
| `EnvHarbor-Community-<version>-win64-portable.zip` | extractable portable distribution; run `EnvHarbor.exe` inside |
| `SHA256SUMS.txt` | checksums published with each release |

Verify a download before running it:

```powershell
Get-FileHash .\EnvHarbor-Community-Setup-4.21.1.exe -Algorithm SHA256
```

Compare against the published value. A checksum proves the file is the one that was
built; it does not prove who built it. These artifacts are **unsigned**, so Windows
SmartScreen may show an "Unknown publisher" warning the first time. It does not appear
for every unsigned file; it depends on reputation and SmartScreen settings on your
machine. If it does appear, choose "More info" → "Run anyway" only when the checksum
matches. Do not disable Defender, SmartScreen,
or UAC.

## Installing

1. Run the installer.
2. Pick the install directory. A per-user location under `%LOCALAPPDATA%` needs no
   elevation; a shared location prompts for it.
3. Launch EnvHarbor Community from the Start menu.
4. The first window asks which technology stacks you want. This only decides which
   modules are shown; it installs nothing and can be changed later in
   Settings → Modules.

No activation code, licence key, or account is required. If any screen asks for one,
that is a defect — report it.

## Where data lives

| Installation type | Data root |
| --- | --- |
| Installed | `%APPDATA%\EnvHarbor-Community` |
| Portable | `EnvHarbor-Community-Data\` beside the executable |

The data root holds settings, logs, downloaded runtimes, site definitions, and
service data. Back it up by copying it while the app is closed.

An install that previously used the EnvForge Community build starts from an empty
root. Moving the old data across is an explicit offline copy: see
[community-data-migration.md](community-data-migration.md).

## Installing a runtime or service

Open a module (for example PHP or Nginx), pick a version, and install it. The app
downloads from the vendor's own source and unpacks it under the data root. Docker is
not used and is not needed.

Some operations need administrator rights: writing the hosts file, installing the
privileged helper, and registering startup entries. Those actions prompt for
elevation when you trigger them; nothing elevates in the background.

## Uninstalling

Use Windows Settings → Apps → EnvHarbor Community. The uninstaller removes the
program files. Your data root is left in place; delete it yourself if you want a
clean slate. Running services are stopped first.

## Troubleshooting a failed install

See [troubleshooting.md](troubleshooting.md). The installer log is written to
`%TEMP%` by NSIS; app logs are in `<data root>\logs`.
