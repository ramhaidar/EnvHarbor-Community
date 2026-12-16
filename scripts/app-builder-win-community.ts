import { build as viteBuild } from 'vite'
import { build as esbuild } from 'esbuild'
import { Arch, build as electronBuild, Platform } from 'electron-builder'
import path from 'node:path'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import viteConfig from '../configs/vite.config'
import esbuildConfig from '../configs/esbuild.config.win'
import electronBuilderConfig from '../configs/electron-builder.win.community'
import { DoFix } from './fix'
import { buildLanguageAssets } from './build-language-assets'
import { isWindows } from '../src/shared/utils'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

async function packMain() {
  await DoFix()
  await buildLanguageAssets({
    sourceRoot: path.resolve(__dirname, '../src/lang'),
    outputRoot: path.resolve(__dirname, '../dist/electron/static/lang')
  })
  await esbuild(esbuildConfig.dist)
  await esbuild(esbuildConfig.distFork)
}

export function resolveCommunityWinTargets(argv: string[] = process.argv.slice(2), env: NodeJS.ProcessEnv = process.env): Array<'nsis'> {
  const arg = argv.find((item) => item.startsWith('--target='))?.slice('--target='.length)
  const raw = (arg ?? env.ENVFORGE_WIN_TARGET ?? 'nsis').trim().toLowerCase()
  if (raw === 'nsis' || raw === 'all') return ['nsis']
  if (raw === 'portable' || raw.includes('portable')) {
    throw new Error(
      'The single-file Windows portable target is retired; the extractable ZIP assembled from the installer payload is the portable distribution.'
    )
  }
  throw new Error(`Unsupported Windows community target "${raw}". Expected nsis.`)
}

async function main() {
  if (!isWindows()) {
    throw new Error('build:win:community can only be used on Windows')
  }

  const helperPath = path.resolve(__dirname, '../src/helper-go/dist/flyenv-helper-windows-amd64-v1.exe')
  if (process.arch === 'x64' && !existsSync(helperPath)) {
    throw new Error(`Windows x64 Go helper is missing: ${helperPath}. Run yarn build:win:community from the repository root to generate it.`)
  }

  const selectedTargets = resolveCommunityWinTargets()
  const buildStart = Date.now()
  await Promise.all([packMain(), viteBuild(viteConfig.buildConfig)])
  await electronBuild({
    targets: Platform.WINDOWS.createTarget(selectedTargets, Arch.x64),
    publish: 'never',
    config: electronBuilderConfig
  })
  console.log(
    '\nUnsigned Windows community build completed in',
    Math.floor((Date.now() - buildStart) / 1000),
    's.'
  )
}

const isMainModule =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMainModule) {
  main().catch((error) => {
    console.error('\nUnsigned Windows community build failed')
    console.error(error)
    process.exitCode = 1
  })
}
