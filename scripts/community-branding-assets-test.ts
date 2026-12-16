/**
 * Guards the EnvHarbor identity assets: the editable vectors, the raster ladder, the
 * ICO container, the NSIS installer graphics, the About tile, and the runtime wiring
 * that selects them. Every frame in the ICO must be byte-identical to the matching
 * PNG, and the About tile must be byte-identical to the 256 px ladder entry, so
 * neither can drift from its vector source.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'

const ICON_DIR = resolve('build/icons/envharbor')
const PNG_SIZES = [16, 24, 32, 48, 64, 128, 256, 512]
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256]
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

type IcoFrame = { size: number; offset: number; length: number }

function readIcoFrames(file: string): IcoFrame[] {
  const ico = readFileSync(file)
  assert.equal(ico.readUInt16LE(0), 0, 'reserved field must be zero')
  assert.equal(ico.readUInt16LE(2), 1, 'type must be ICO (1)')
  const count = ico.readUInt16LE(4)
  const frames: IcoFrame[] = []
  for (let index = 0; index < count; index += 1) {
    const entry = 6 + index * 16
    const rawSize = ico.readUInt8(entry)
    frames.push({
      size: rawSize === 0 ? 256 : rawSize,
      length: ico.readUInt32LE(entry + 8),
      offset: ico.readUInt32LE(entry + 12)
    })
  }
  return frames
}

test('vector sources exist and stay editable', () => {
  for (const name of [
    'envharbor-mark.svg',
    'envharbor-mark-active.svg',
    'installer-sidebar.svg',
    'installer-header.svg'
  ]) {
    const file = resolve(ICON_DIR, name)
    assert.ok(existsSync(file), `${name} must exist`)
    const svg = readFileSync(file, 'utf8')
    assert.match(svg, /<svg[^>]+viewBox="[^"]+"/, `${name} must be a viewBox-scaled vector`)
  }
})

test('raster ladder covers every required size', () => {
  for (const size of PNG_SIZES) {
    const file = resolve(ICON_DIR, `${size}x${size}.png`)
    assert.ok(existsSync(file), `${size}x${size}.png must exist`)
    const png = readFileSync(file)
    assert.deepEqual([...png.subarray(0, 8)], PNG_MAGIC, `${size}x${size}.png must be a PNG`)
    assert.equal(png.readUInt32BE(16), size, `${size}x${size}.png width`)
    assert.equal(png.readUInt32BE(20), size, `${size}x${size}.png height`)
  }
})

test('ICO holds every size and each frame matches its PNG byte for byte', () => {
  const icoPath = resolve(ICON_DIR, 'envharbor.ico')
  const ico = readFileSync(icoPath)
  const frames = readIcoFrames(icoPath)
  assert.deepEqual(
    frames.map((frame) => frame.size).sort((a, b) => a - b),
    [...ICO_SIZES].sort((a, b) => a - b)
  )
  for (const frame of frames) {
    const png = readFileSync(resolve(ICON_DIR, `${frame.size}x${frame.size}.png`))
    assert.equal(frame.length, png.byteLength, `${frame.size} frame length`)
    assert.deepEqual(
      ico.subarray(frame.offset, frame.offset + frame.length),
      png,
      `${frame.size} frame bytes must equal the PNG`
    )
  }
})

test('NSIS installer graphics are 24-bit bitmaps of the required geometry', () => {
  const expected: Array<[string, number, number]> = [
    ['installerSidebar.bmp', 164, 314],
    ['installerHeader.bmp', 150, 57]
  ]
  for (const [name, width, height] of expected) {
    const bmp = readFileSync(resolve(ICON_DIR, name))
    assert.equal(bmp.subarray(0, 2).toString('ascii'), 'BM', `${name} signature`)
    assert.equal(bmp.readInt32LE(18), width, `${name} width`)
    assert.equal(bmp.readInt32LE(22), height, `${name} height`)
    assert.equal(bmp.readUInt16LE(28), 24, `${name} must be 24-bit`)
    assert.equal(bmp.readUInt32LE(2), bmp.byteLength, `${name} file size header`)
  }
})

test('community builder config uses the EnvHarbor identity and the official build does not', () => {
  const community = readFileSync(resolve('configs/electron-builder.win.community.ts'), 'utf8')
  for (const value of [
    "productName: 'EnvHarbor Community'",
    "executableName: 'EnvHarbor'",
    "appId: 'org.envharbor.community'",
    'build/icons/envharbor/envharbor.ico',
    'build/icons/envharbor/installerSidebar.bmp',
    'build/icons/envharbor/installerHeader.bmp',
    'EnvHarbor-Community-Setup-${version}.${ext}',
    'EnvHarbor-Community-Portable-${version}.${ext}'
  ]) {
    assert.ok(community.includes(value), `community builder config must contain ${value}`)
  }
  assert.doesNotMatch(community, /envforge/i, 'no EnvForge asset path may survive in the community config')
  const official = readFileSync(resolve('configs/electron-builder.win.ts'), 'utf8')
  assert.match(official, /icon: 'build\/icon\.ico'/)
  assert.doesNotMatch(official, /envharbor/i)
  assert.doesNotMatch(official, /envforge/i)
})

test('runtime surfaces reference assets that exist', () => {
  const tray = readFileSync(resolve('src/main/ui/TrayManager.ts'), 'utf8')
  assert.match(tray, /join\(global\.__static, 'envharbor'\)/)
  assert.match(tray, /32x32@1x\.png/)
  assert.match(tray, /32x32_active@1x\.png/)
  assert.doesNotMatch(tray, /'envforge'/, 'the tray must not read the legacy community directory')
  for (const name of ['32x32@1x.png', '32x32@2x.png', '32x32_active@1x.png', '32x32_active@2x.png']) {
    const file = resolve('static/envharbor', name)
    assert.ok(existsSync(file), `static/envharbor/${name} must exist`)
    const png = readFileSync(file)
    assert.deepEqual([...png.subarray(0, 8)], PNG_MAGIC, `${name} must be a PNG`)
    const expected = name.includes('@2x') ? 64 : 32
    assert.equal(png.readUInt32BE(16), expected, `${name} width`)
    assert.equal(png.readUInt32BE(20), expected, `${name} height`)
  }

  const about = readFileSync(resolve('src/render/components/About/index.vue'), 'utf8')
  assert.match(about, /app-icon--envharbor/)
  assert.match(about, /EnvHarbor Community — based on FlyEnv; not endorsed by upstream\./)
  assert.ok(existsSync(resolve('src/render/assets/envharbor-256.png')))

  const style = readFileSync(resolve('src/render/style/index.scss'), 'utf8')
  assert.match(style, /&--envharbor \{/)
  assert.match(style, /assets\/envharbor-256\.png/)
  assert.doesNotMatch(style, /envforge/i)
})

test('all app icon surfaces resolve EnvHarbor assets', () => {
  assert.ok(
    readFileSync(resolve('static/envharbor/512x512.png')).equals(
      readFileSync(resolve(ICON_DIR, '512x512.png'))
    ),
    'the window icon must equal the 512 px EnvHarbor ladder entry'
  )
  assert.ok(
    readFileSync(resolve('public/favicon.ico')).equals(
      readFileSync(resolve(ICON_DIR, 'envharbor.ico'))
    ),
    'the renderer favicon must equal the EnvHarbor ICO'
  )
  assert.ok(
    readFileSync(resolve('src/helper-go/winres/icon.ico')).equals(
      readFileSync(resolve(ICON_DIR, 'envharbor.ico'))
    ),
    'the Windows helper icon must equal the EnvHarbor ICO'
  )

  const windowManager = readFileSync(resolve('src/main/ui/WindowManager.ts'), 'utf8')
  assert.match(windowManager, /community \? 'envharbor\/512x512\.png' : '512x512\.png'/)
  assert.match(windowManager, /isCommunityEdition\(\)/)

  const nodeFn = readFileSync(resolve('src/main/core/AppNodeFn.ts'), 'utf8')
  assert.match(nodeFn, /community \? 'helper\/envharbor-512x512\.png' : 'helper\/512x512\.png'/)
  assert.match(nodeFn, /community \? 'envharbor\/512x512\.png' : '512x512\.png'/)

  const afterPack = readFileSync(resolve('build/afterPack.ts'), 'utf8')
  assert.match(afterPack, /resources\/helper\/envharbor-512x512\.png/)
  assert.match(afterPack, /static\/envharbor\/512x512\.png/)

  const appHelper = readFileSync(resolve('src/main/core/AppHelper.ts'), 'utf8')
  assert.match(appHelper, /build\/icons\/envharbor\/icon\.icns/)

  const viteConfig = readFileSync(resolve('configs/vite.config.ts'), 'utf8')
  assert.match(viteConfig, /publicDir: path\.resolve\(__dirname, '\.\.\/public'\)/)

  const generator = readFileSync(resolve('scripts/generate-envharbor-icons.ts'), 'utf8')
  assert.match(generator, /resolve\('public'\)/)
  assert.match(generator, /'favicon\.ico'/)
  assert.match(generator, /resolve\('src\/helper-go\/winres'\)/)
  assert.match(generator, /static\/envharbor\/512x512\.png/)
})

test('the About tile is byte-identical to the 256 px ladder entry', () => {
  const ladder = readFileSync(resolve(ICON_DIR, '256x256.png'))
  const about = readFileSync(resolve('src/render/assets/envharbor-256.png'))
  assert.ok(ladder.equals(about), 'envharbor-256.png must equal build/icons/envharbor/256x256.png')
})

test('the active tray mark is a distinct raster from the idle mark', () => {
  const idle = readFileSync(resolve('static/envharbor/32x32@1x.png'))
  const active = readFileSync(resolve('static/envharbor/32x32_active@1x.png'))
  assert.ok(!idle.equals(active), 'running state must not reuse the idle tray image')
})

test('the icon generator is wired to the EnvHarbor paths and keeps a compatibility alias', () => {
  const generator = readFileSync(resolve('scripts/generate-envharbor-icons.ts'), 'utf8')
  for (const value of [
    "resolve('build/icons/envharbor/envharbor-mark.svg')",
    "resolve('build/icons/envharbor/envharbor-mark-active.svg')",
    "resolve('static/envharbor')",
    "resolve('build/icons/envharbor')",
    "resolve('src/render/assets')",
    "'envharbor-256.png'",
    "'envharbor.ico'"
  ]) {
    assert.ok(generator.includes(value), `generator must target ${value}`)
  }
  assert.doesNotMatch(generator, /envforge/i)
  const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'))
  assert.equal(pkg.scripts['test:envharbor-icons'], 'tsx scripts/generate-envharbor-icons.ts')
  assert.equal(pkg.scripts['test:envforge-icons'], 'tsx scripts/generate-envharbor-icons.ts')
  assert.equal(existsSync(resolve('scripts/generate-envforge-icons.ts')), false)
})

test('no EnvHarbor asset reuses an upstream file', () => {
  const upstream = readFileSync(resolve('build/icon.ico'))
  const community = readFileSync(resolve(ICON_DIR, 'envharbor.ico'))
  assert.ok(!community.equals(upstream), 'the EnvHarbor icon must not be a copy of the upstream icon')
  for (const name of ['16x16.png', '32x32.png', '256x256.png']) {
    assert.ok(
      !readFileSync(resolve(ICON_DIR, name)).equals(
        readFileSync(resolve('build/icons', name))
      ),
      `${name} must not be an upstream raster`
    )
  }
})

test('the legacy community-only asset directories no longer ship', () => {
  assert.equal(existsSync(resolve('build/icons/envforge')), false, 'legacy icon directory must be gone')
  assert.equal(existsSync(resolve('static/envforge')), false, 'legacy tray directory must be gone')
  assert.equal(existsSync(resolve('src/render/assets/envforge-256.png')), false, 'legacy About tile must be gone')
  // Official assets stay untouched.
  assert.ok(existsSync(resolve('build/icon.ico')))
  assert.ok(existsSync(resolve('static/32x32@1x.png')))
})
