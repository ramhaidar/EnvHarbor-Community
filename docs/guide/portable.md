# Portable Build

`EnvHarbor-Community-<version>-win64-portable.zip` is the portable distribution: extract it
anywhere and run `EnvHarbor.exe`; the `EnvHarbor-Community-Portable.json` marker beside
the executable selects `EnvHarbor-Community-Data\` beside it as the single data root,
with no environment variable needed. A read-only extraction folder fails startup
clearly instead of falling back to installed data.

The single-file `EnvHarbor-Community-Portable-<version>.exe` launcher is retired. Its NSIS stub
re-extracted the whole application into `%TEMP%` on every launch, which delayed the main
window by about 5.5 s. The community Windows build now produces the installer and this ZIP.

## How it behaves

| Property | Behaviour |
| --- | --- |
| Data root | `EnvHarbor-Community-Data\` beside `EnvHarbor.exe` |
| Writes to `%APPDATA%` | none for application data; the Electron userData directory also moves beside the exe |
| Installation required | none |
| Elevation at startup | none |
| Multiple instances | two portable copies in different folders run side by side, each with its own data root |

Verified in this review: two copies ran concurrently from `D:\tmp\...\A` and
`D:\tmp\...\B dengan spasi\Copy – Uji` (spaces and a non-ASCII dash in the path).
Each created its own `EnvHarbor-Community-Data` and neither read the other's data
(`docs/release/portable-relocation.md`).

## Moving it

Move or rename the folder freely. Nothing stores the old absolute location as a
setting you must fix by hand; service configuration files are regenerated from the
current root the next time each service starts.

Caveats:

- Close running services before moving the folder. A running process holds the old
  path until it is restarted.
- Redis config is reconciled automatically on start
  (`RedisConfigRelocation.ts`). Other services regenerate their config from the new
  root; that behaviour is asserted by design review, not by an executed relocation
  test for every service (`docs/release/portable-relocation.md` records this as
  NOT RUN).
- Site roots and language-project paths you configured are **not** rewritten. If
  those point inside the moved folder, update them in the UI.

## Removing it

Stop the app, delete the folder. There is no uninstaller and no registry entry to
clean up beyond what the helper or startup entries created if you explicitly enabled
those features.

## What a portable copy still shares with the machine

- The Windows hosts file, if you add hosts entries (through the privileged helper).
- Any certificate you chose to install into the Windows trust store.
- Startup entries, if you enabled "launch at boot".

All three are explicit, user-triggered actions; nothing does them silently, and the
hosts entry is written as a separate managed block that leaves other entries alone.

## Verifying a download

```powershell
Get-FileHash .\EnvHarbor-Community-4.21.1-win64-portable.zip -Algorithm SHA256
```

The portable ZIP is unsigned, like the installer. A matching checksum tells you the
file is the build that was published; it is not a publisher signature.
