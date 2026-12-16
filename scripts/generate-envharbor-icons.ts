/**
 * Rasterise the EnvHarbor mark into the Windows icon ladder plus a multi-size ICO.
 *
 * Source of truth: build/icons/envharbor/envharbor-mark.svg (supplied editable vector).
 * Outputs (all committed, all derived from the same vector):
 *   build/icons/envharbor/16x16.png … 512x512.png
 *   build/icons/envharbor/envharbor.ico  (16, 24, 32, 48, 64, 128, 256)
 *   static/envharbor/32x32@1x|2x.png and 32x32_active@1x|2x.png
 *   build/icons/envharbor/installerSidebar.bmp and installerHeader.bmp
 *   src/render/assets/envharbor-256.png (About tile, byte-identical to 256x256.png)
 *
 * The ICO uses PNG-compressed frames, which Windows Vista and later accept; every
 * frame is emitted by sharp from the same SVG so the ladder cannot drift. The About
 * tile is written from the same render, so it always equals the 256 px ladder entry.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const SOURCE = resolve('build/icons/envharbor/envharbor-mark.svg')
const SIDEBAR_SOURCE = resolve('build/icons/envharbor/installer-sidebar.svg')
const HEADER_SOURCE = resolve('build/icons/envharbor/installer-header.svg')
const ACTIVE_SOURCE = resolve('build/icons/envharbor/envharbor-mark-active.svg')
const STATIC_OUT = resolve('static/envharbor')
const OUT_DIR = resolve('build/icons/envharbor')
const ABOUT_OUT = resolve('src/render/assets')
const ABOUT_FILE = 'envharbor-256.png'
const PUBLIC_OUT = resolve('public')
const FAVICON_FILE = 'favicon.ico'
const WINRES_OUT = resolve('src/helper-go/winres')
const WINRES_ICON_FILE = 'icon.ico'
const ABOUT_SIZE = 256
const PNG_SIZES = [16, 24, 32, 48, 64, 128, 256, 512]
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256]

type Frame = { size: number; png: Buffer }

let master: Buffer = Buffer.alloc(0)

function buildIco(frames: Frame[]): Buffer {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(frames.length, 4)

  const entries: Buffer[] = []
  let offset = 6 + frames.length * 16
  for (const frame of frames) {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(frame.size >= 256 ? 0 : frame.size, 0) // width, 0 means 256
    entry.writeUInt8(frame.size >= 256 ? 0 : frame.size, 1) // height
    entry.writeUInt8(0, 2) // palette colours
    entry.writeUInt8(0, 3) // reserved
    entry.writeUInt16LE(1, 4) // colour planes
    entry.writeUInt16LE(32, 6) // bits per pixel
    entry.writeUInt32LE(frame.png.byteLength, 8)
    entry.writeUInt32LE(offset, 12)
    entries.push(entry)
    offset += frame.png.byteLength
  }

  return Buffer.concat([header, ...entries, ...frames.map((frame) => frame.png)])
}

async function render(size: number): Promise<Buffer> {
  // Render the vector once at 1024px, then downsample: no per-size density math and
  // no risk of exceeding sharp's input pixel limit.
  return sharp(master, { density: 144 })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9, palette: false })
    .toBuffer()
}

async function main(): Promise<void> {
  mkdirSync(OUT_DIR, { recursive: true })
  master = await sharp(SOURCE, { density: 144 }).resize(1024, 1024).png().toBuffer()

  await renderBmp(SIDEBAR_SOURCE, 164, 314, 'installerSidebar.bmp')
  await renderBmp(HEADER_SOURCE, 150, 57, 'installerHeader.bmp')

  // Tray icons ship with the app resources (static/), in both DPI variants so the
  // Windows notification area stays sharp on scaled displays.
  mkdirSync(STATIC_OUT, { recursive: true })
  for (const scale of [1, 2]) {
    const base = 32 * scale
    const normal = await renderScaled(SOURCE, base)
    writeFileSync(resolve(STATIC_OUT, `32x32@${scale}x.png`), normal)
    const active = await renderScaled(ACTIVE_SOURCE, base)
    writeFileSync(resolve(STATIC_OUT, `32x32_active@${scale}x.png`), active)
    console.log(`tray ${scale}x ${normal.byteLength + active.byteLength} bytes`)
  }

  const ladder = new Map<number, Buffer>()
  for (const size of PNG_SIZES) {
    const png = await render(size)
    ladder.set(size, png)
    writeFileSync(resolve(OUT_DIR, `${size}x${size}.png`), png)
    console.log(`png ${size}x${size} ${png.byteLength} bytes`)
  }

  // The About tile must be byte-identical to the 256 px ladder entry, so it is
  // written from the same buffer instead of a second render.
  mkdirSync(ABOUT_OUT, { recursive: true })
  const about = ladder.get(ABOUT_SIZE)
  if (!about) {
    throw new Error(`missing ${ABOUT_SIZE}px render for ${ABOUT_FILE}`)
  }
  writeFileSync(resolve(ABOUT_OUT, ABOUT_FILE), about)
  console.log(`about ${ABOUT_FILE} ${about.byteLength} bytes`)

  const windowIcon = ladder.get(512)
  if (!windowIcon) {
    throw new Error('missing 512px render for static/envharbor/512x512.png')
  }
  writeFileSync(resolve(STATIC_OUT, '512x512.png'), windowIcon)
  console.log(`window ${windowIcon.byteLength} bytes`)

  const frames: Frame[] = []
  for (const size of ICO_SIZES) {
    frames.push({ size, png: ladder.get(size) ?? (await render(size)) })
  }
  const ico = buildIco(frames)
  writeFileSync(resolve(OUT_DIR, 'envharbor.ico'), ico)
  console.log(`ico ${frames.length} frames ${ico.byteLength} bytes`)

  mkdirSync(PUBLIC_OUT, { recursive: true })
  writeFileSync(resolve(PUBLIC_OUT, FAVICON_FILE), ico)
  console.log(`favicon ${FAVICON_FILE} ${ico.byteLength} bytes`)

  writeFileSync(resolve(WINRES_OUT, WINRES_ICON_FILE), ico)
  console.log(`helper ${WINRES_ICON_FILE} ${ico.byteLength} bytes`)
}

async function renderScaled(source: string, size: number): Promise<Buffer> {
  return sharp(source, { density: 288 })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9, palette: false })
    .toBuffer()
}

/** Write a 24-bit bottom-up BMP, the format NSIS installer graphics require. */
async function renderBmp(
  source: string,
  width: number,
  height: number,
  name: string
): Promise<void> {
  const { data } = await sharp(source, { density: 288 })
    .resize(width, height, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const rowSize = Math.ceil((width * 3) / 4) * 4
  const pixelBytes = rowSize * height
  const fileSize = 54 + pixelBytes
  const bmp = Buffer.alloc(fileSize)

  bmp.write('BM', 0, 'ascii')
  bmp.writeUInt32LE(fileSize, 2)
  bmp.writeUInt32LE(54, 10)
  bmp.writeUInt32LE(40, 14)
  bmp.writeInt32LE(width, 18)
  bmp.writeInt32LE(height, 22)
  bmp.writeUInt16LE(1, 26)
  bmp.writeUInt16LE(24, 28)
  bmp.writeUInt32LE(pixelBytes, 34)
  bmp.writeInt32LE(2835, 38)
  bmp.writeInt32LE(2835, 42)

  for (let y = 0; y < height; y += 1) {
    const targetRow = height - 1 - y
    for (let x = 0; x < width; x += 1) {
      const src = (y * width + x) * 3
      const dst = 54 + targetRow * rowSize + x * 3
      bmp[dst] = data[src + 2]
      bmp[dst + 1] = data[src + 1]
      bmp[dst + 2] = data[src]
    }
  }

  writeFileSync(resolve(OUT_DIR, name), bmp)
  console.log(`bmp ${name} ${bmp.byteLength} bytes`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
