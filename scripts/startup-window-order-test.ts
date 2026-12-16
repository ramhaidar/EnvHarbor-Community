import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path: string) => readFileSync(path, 'utf8')

test('main window creation does not wait for the startup plugin scan', () => {
  const source = read('src/main/Application.ts')
  const initStart = source.indexOf('async init()')
  const initEnd = source.indexOf('\n  private async publishLanguage', initStart)
  assert.ok(initStart >= 0 && initEnd > initStart, 'init() body must be locatable')
  const initBody = source.slice(initStart, initEnd)

  assert.doesNotMatch(
    initBody,
    /await this\.pluginManager\.refresh\(/,
    'init() must not await the plugin scan before creating the window'
  )
  assert.match(
    initBody,
    /if \(this\.pluginRuntimeSmokeAdmitted\(\)\) \{\s*await this\.refreshPluginsAtStartup\(\)\s*await this\.preparePluginRuntimeSmoke\(\)\s*\} else \{\s*void this\.refreshPluginsAtStartup\(\)/,
    'non-smoke startup runs the plugin scan without blocking; smoke keeps the awaited order'
  )
  assert.match(
    source,
    /private async refreshPluginsAtStartup\(\)[\s\S]{0,400}await this\.syncPlugins\(\)/,
    'the late plugin scan publishes through syncPlugins so the renderer receives the update'
  )
})

test('the late plugin broadcast reaches mounted renderers through the existing hot sync', () => {
  const globalIpc = read('src/render/util/GlobalIPCOn.ts')
  assert.match(globalIpc, /APP-Update-Global-Server/)
  assert.match(globalIpc, /const pluginsChanged = !isEqual\(server\?\.Plugins, res\?\.Plugins\)/)
  assert.match(globalIpc, /pluginsChanged[\s\S]{0,500}syncRendererPluginModules\(\)/)

  const appModules = read('src/render/core/AppModules.ts')
  assert.match(appModules, /const AppModules: AppModuleItem\[\] = reactive\(\[\]\)/)
  assert.match(appModules, /export function syncRendererPluginModules\(\): Promise<void>/)

  const application = read('src/main/Application.ts')
  assert.match(
    application,
    /private async syncPlugins\(\) \{[\s\S]{0,600}this\.sendGlobalServerUpdate\(\)/
  )
})
