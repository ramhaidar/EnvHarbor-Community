import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  relocateCommunityRuntimePaths,
  relocatePathText
} from '../src/main/utils/CommunityPathRelocation'

test('relocatePathText rewrites stale runtime roots and keeps separator style', () => {
  const current = 'E:\\USB\\EnvHarbor\\EnvHarbor-Community-Data'
  const forward = 'include "C:/OldDrive/EnvHarbor-Community-Data/server/vhost/nginx/*.conf";'
  assert.equal(
    relocatePathText(forward, current).content,
    'include "E:/USB/EnvHarbor/EnvHarbor-Community-Data/server/vhost/nginx/*.conf";'
  )
  const single = 'datadir=C:/OldDrive/EnvHarbor-Community-Data/server/mariadb/data-13.2'
  assert.equal(
    relocatePathText(single, current).content,
    'datadir=E:/USB/EnvHarbor/EnvHarbor-Community-Data/server/mariadb/data-13.2'
  )
  const escaped = '{"cert":"C:\\\\OldDrive\\\\EnvHarbor-Community-Data\\\\server\\\\CA\\\\1\\\\CA-1.crt"}'
  assert.equal(
    relocatePathText(escaped, current).content,
    '{"cert":"E:\\\\USB\\\\EnvHarbor\\\\EnvHarbor-Community-Data\\\\server\\\\CA\\\\1\\\\CA-1.crt"}'
  )
  const mixed = 'plugin-dir=C:\\OldDrive\\EnvHarbor-Community-Data\\app\\mariadb/lib/plugin'
  assert.equal(
    relocatePathText(mixed, current).content,
    'plugin-dir=E:\\USB\\EnvHarbor\\EnvHarbor-Community-Data\\app\\mariadb/lib/plugin'
  )
})

test('relocatePathText is a no-op for the active root and for unrelated paths', () => {
  const current = 'E:\\USB\\EnvHarbor\\EnvHarbor-Community-Data'
  const active = 'include "E:/USB/EnvHarbor/EnvHarbor-Community-Data/server/vhost/nginx/*.conf";'
  assert.equal(relocatePathText(active, current).changed, false)
  const project = 'root "D:/GitHub/SomeProject/public";'
  assert.equal(relocatePathText(project, current).changed, false)
  const otherName = 'include "D:/Other/FlyEnv-Data/server/vhost/nginx/*.conf";'
  assert.equal(relocatePathText(otherName, current).changed, false)
})

test('relocateCommunityRuntimePaths repairs a relocated data root and rewrites host.json checksum', async (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'envharbor-relocate-'))
  t.after(() => rmSync(tmp, { recursive: true, force: true }))
  const runPath = join(tmp, 'EnvHarbor-Community-Data')
  const oldUnix = 'C:/OldDrive/EnvHarbor-Community-Data'
  const oldWin = 'C:\\OldDrive\\EnvHarbor-Community-Data'
  const write = (rel: string, content: string) => {
    const file = join(runPath, rel)
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(file, content, 'utf8')
    return file
  }

  const hosts = [
    {
      id: 1,
      name: 'demo.test',
      type: 'php',
      root: 'D:/GitHub/SomeProject/public',
      useSSL: true,
      ssl: {
        cert: `${oldWin}\\server\\CA\\1\\CA-1.crt`,
        key: `${oldWin}\\server\\CA\\1\\CA-1.key`
      }
    }
  ]
  const oldHostFile = JSON.stringify({
    version: 2,
    hosts,
    sha256: createHash('sha256').update(JSON.stringify(hosts)).digest('hex')
  })
  const hostFile = write('server/host.json', oldHostFile)
  const nginxConf = write(
    'server/nginx/conf/nginx.conf',
    `include "${oldUnix}/server/vhost/nginx/*.conf";\n`
  )
  const vhost = write(
    'server/vhost/nginx/1.conf',
    `ssl_certificate    "${oldUnix}/server/CA/1/CA-1.crt";\nroot "D:/GitHub/SomeProject/public";\n`
  )
  const mariaCnf = write('server/mariadb/my-13.2.cnf', `datadir=${oldUnix}/server/mariadb/data-13.2\n`)
  const mariaIni = write(
    'server/mariadb/data-13.2/my.ini',
    `datadir=${oldUnix}/server/mariadb/data-13.2\nplugin-dir=${oldWin}\\app\\mariadb-13.2.1/lib/plugin\n`
  )
  const redisConf = write('server/redis/redis-8.conf', `pidfile "${oldUnix}/server/redis/redis.pid"\n`)
  const phpIni = write(
    'app/php-8.5.13/php.ini',
    `curl.cainfo = "${oldUnix}/server/CA/cacert.pem"\n`
  )

  const result = await relocateCommunityRuntimePaths(runPath)
  assert.equal(result.rewritten.length, 7)

  const expectedUnix = runPath.replace(/\\/g, '/')
  assert.ok(readFileSync(nginxConf, 'utf8').includes(`${expectedUnix}/server/vhost/nginx/*.conf`))
  const vhostText = readFileSync(vhost, 'utf8')
  assert.ok(vhostText.includes(`${expectedUnix}/server/CA/1/CA-1.crt`))
  assert.ok(vhostText.includes('root "D:/GitHub/SomeProject/public"'))
  assert.ok(readFileSync(mariaCnf, 'utf8').includes(`datadir=${expectedUnix}/server/mariadb/data-13.2`))
  const iniText = readFileSync(mariaIni, 'utf8')
  assert.ok(iniText.includes(`datadir=${expectedUnix}/server/mariadb/data-13.2`))
  assert.ok(
    iniText.includes(
      `plugin-dir=${runPath}\\app\\mariadb-13.2.1/lib/plugin`
    )
  )
  assert.ok(readFileSync(redisConf, 'utf8').includes(`${expectedUnix}/server/redis/redis.pid`))
  assert.ok(readFileSync(phpIni, 'utf8').includes(`${expectedUnix}/server/CA/cacert.pem`))

  const hostEnvelope = JSON.parse(readFileSync(hostFile, 'utf8'))
  assert.equal(hostEnvelope.hosts[0].ssl.cert, `${runPath}\\server\\CA\\1\\CA-1.crt`)
  assert.equal(hostEnvelope.hosts[0].root, 'D:/GitHub/SomeProject/public')
  assert.equal(
    hostEnvelope.sha256,
    createHash('sha256').update(JSON.stringify(hostEnvelope.hosts)).digest('hex')
  )
  assert.equal(hostEnvelope.hosts[0].ssl.cert.includes(oldWin), false)

  const second = await relocateCommunityRuntimePaths(runPath)
  assert.equal(second.rewritten.length, 0)
})
