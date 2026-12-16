import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import {
  selectForkPoolSlot,
  STARTUP_FORK_LIMIT
} from '../src/main/core/StartupForkPolicy'
import {
  afterFirstPaint,
  runBounded,
  STARTUP_FETCH_CONCURRENCY
} from '../src/render/util/StartupFetchSchedule'

test('selectForkPoolSlot prefers an idle primary while the gate is closed', () => {
  const decision = selectForkPoolSlot(
    [
      { isPrimary: false, activeTaskCount: 0 },
      { isPrimary: true, activeTaskCount: 0 }
    ],
    { startupGate: true }
  )
  assert.deepEqual(decision, { action: 'reuse', index: 1 })
})

test('selectForkPoolSlot reuses an idle non-primary before growing', () => {
  const decision = selectForkPoolSlot(
    [
      { isPrimary: true, activeTaskCount: 2 },
      { isPrimary: false, activeTaskCount: 0 }
    ],
    { startupGate: true }
  )
  assert.deepEqual(decision, { action: 'reuse', index: 1 })
})

test('selectForkPoolSlot queues on the least busy worker once the startup limit is reached', () => {
  const decision = selectForkPoolSlot(
    [
      { isPrimary: true, activeTaskCount: 3 },
      { isPrimary: false, activeTaskCount: 1 }
    ],
    { startupGate: true }
  )
  assert.deepEqual(decision, { action: 'reuse', index: 1 })
  assert.equal(STARTUP_FORK_LIMIT, 2)
})

test('selectForkPoolSlot breaks busy ties in favour of the primary', () => {
  const decision = selectForkPoolSlot(
    [
      { isPrimary: false, activeTaskCount: 2 },
      { isPrimary: true, activeTaskCount: 2 }
    ],
    { startupGate: true }
  )
  assert.deepEqual(decision, { action: 'reuse', index: 1 })
})

test('selectForkPoolSlot grows while the pool is below the startup limit', () => {
  const decision = selectForkPoolSlot(
    [{ isPrimary: true, activeTaskCount: 4 }],
    { startupGate: true }
  )
  assert.deepEqual(decision, { action: 'grow' })
})

test('selectForkPoolSlot grows when the gate is open even at the limit', () => {
  const decision = selectForkPoolSlot(
    [
      { isPrimary: true, activeTaskCount: 1 },
      { isPrimary: false, activeTaskCount: 1 }
    ],
    { startupGate: false }
  )
  assert.deepEqual(decision, { action: 'grow' })
})

test('ForkManager consults the startup policy and exposes the gate release', () => {
  const source = readFileSync(resolve('src/main/core/ForkManager.ts'), 'utf8')
  assert.match(source, /selectForkPoolSlot/)
  assert.match(source, /startupGate: this\.startupGate/)
  assert.match(source, /openStartupGate\(\)/)
  assert.match(source, /releaseStartupGateIfDrained/)
  assert.match(source, /clearStartupGateIdleTimer\(\)/)
  assert.match(source, /STARTUP_GATE_IDLE_MS/)
})

test('Application opens the startup gate once the window is ready to show', () => {
  const source = readFileSync(resolve('src/main/Application.ts'), 'utf8')
  const ready = source.slice(source.indexOf("win.once('ready-to-show'"))
  assert.match(ready.slice(0, 400), /this\.forkManager\?\.openStartupGate\(\)/)
})

test('runBounded never exceeds the configured concurrency', async () => {
  let active = 0
  let peak = 0
  const order: number[] = []
  const tasks = Array.from({ length: 7 }, (_, index) => async () => {
    active += 1
    peak = Math.max(peak, active)
    await new Promise((resolveTimer) => setTimeout(resolveTimer, 5))
    order.push(index)
    active -= 1
  })
  await runBounded(tasks, { concurrency: 2 })
  assert.equal(order.length, 7)
  assert.ok(peak <= 2, `peak concurrency was ${peak}`)
})

test('runBounded waits for beforeStart before running any task', async () => {
  const events: string[] = []
  await runBounded(
    [
      async () => {
        events.push('task-1')
      },
      async () => {
        events.push('task-2')
      }
    ],
    {
      concurrency: 1,
      beforeStart: async () => {
        events.push('before')
      }
    }
  )
  assert.deepEqual(events, ['before', 'task-1', 'task-2'])
})

test('runBounded still runs every task after a rejection and throws the first error', async () => {
  const ran: string[] = []
  const failure = new Error('first failure')
  await assert.rejects(
    runBounded(
      [
        async () => {
          ran.push('a')
          throw failure
        },
        async () => {
          ran.push('b')
          return true
        },
        async () => {
          ran.push('c')
          return true
        }
      ],
      { concurrency: 2 }
    ),
    (error: unknown) => error === failure
  )
  assert.deepEqual(ran.sort(), ['a', 'b', 'c'])
})

test('runBounded resolves immediately for an empty task list', async () => {
  let beforeRan = false
  await runBounded([], {
    beforeStart: async () => {
      beforeRan = true
    }
  })
  assert.equal(beforeRan, true)
})

test('afterFirstPaint resolves without animation frames in a plain node runtime', async () => {
  await afterFirstPaint()
  assert.equal(STARTUP_FETCH_CONCURRENCY, 2)
})

test('App.vue schedules installed-version fetches through the bounded helper', () => {
  const source = readFileSync(resolve('src/render/App.vue'), 'utf8')
  assert.match(source, /runBounded\(tasks, \{/)
  assert.match(source, /beforeStart: afterFirstPaint/)
  assert.doesNotMatch(source, /Promise\.all\(all\)/)
})
