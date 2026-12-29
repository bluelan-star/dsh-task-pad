import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.dirname(fileURLToPath(new URL('../package.json', import.meta.url)))
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-task-pad-test-'))
process.env.DSH_HOME = home

const tools = []
const routes = []
const sessionHeaders = new Map()
let admissionRejection
const ctx = {
  effect(fn) { return fn() },
  tools: { register(tool) { tools.push(tool); return () => {} } },
  webServer: { register(route) { routes.push(route); return () => {} } },
  webRuntime: { trustedHosts: [] },
  sessions: { get(id) { const header = sessionHeaders.get(id); return header ? { header } : undefined } },
  connection: { requestRejection() { return admissionRejection } },
  get() { return undefined },
}

const entry = fileURLToPath(new URL('../index.js', import.meta.url))
const plugin = await import(pathToFileURL(entry).href)
plugin.apply(ctx)

const route = routes.find(r => r.path === '/task-pad/api')
const tool = tools.find(t => t.name === 'task_pad')
const dataFile = path.join(home, 'task-pad', 'tasks.json')

beforeEach(() => {
  fs.rmSync(path.join(home, 'task-pad'), { recursive: true, force: true })
  sessionHeaders.clear()
})

after(() => {
  fs.rmSync(home, { recursive: true, force: true })
})

async function call(method, endpoint, payload, options = {}) {
  const contentType = Object.prototype.hasOwnProperty.call(options, 'contentType')
    ? options.contentType
    : (method === 'POST' ? 'application/json' : undefined)
  let body
  if (options.rawBody !== undefined) body = options.rawBody
  else if (payload !== undefined) body = Buffer.from(JSON.stringify(payload))

  const chunks = body === undefined ? [] : [body]
  let status = 0
  let raw = ''
  const res = {
    writeHead(code) { status = code },
    end(value) { if (value !== undefined) raw += String(value) },
  }
  const headers = { host: '127.0.0.1:43111' }
  if (contentType) headers['content-type'] = contentType
  const req = {
    method,
    url: '/task-pad/api/' + endpoint,
    headers,
    async *[Symbol.asyncIterator]() {
      for (const chunk of chunks) yield chunk
    },
  }
  await route.handler(req, res)
  let json = null
  try { json = JSON.parse(raw) } catch { /* non-JSON error response */ }
  return { status, raw, json }
}

function maxDepth(task) {
  const kids = Array.isArray(task.children) ? task.children : []
  return 1 + (kids.length ? Math.max(...kids.map(maxDepth)) : 0)
}

test('registers the task_pad tool and the /task-pad/api route', () => {
  assert.equal(typeof route.handler, 'function')
  assert.equal(tool.name, 'task_pad')
  assert.equal(typeof tool.execute, 'function')
})

test('refuses HTTP calls the DSH connection service does not admit', async () => {
  admissionRejection = 401
  try {
    const unauthorized = await call('GET', 'list?sessionId=s1&scope=session')
    assert.equal(unauthorized.status, 401)
    assert.equal(unauthorized.json.error.code, 'unauthorized')

    admissionRejection = 403
    const forbidden = await call('POST', 'add', { sessionId: 's1', scope: 'session', title: 'must not be stored' })
    assert.equal(forbidden.status, 403)

    admissionRejection = undefined
    const listed = await call('GET', 'list?sessionId=s1&scope=session')
    assert.equal(listed.status, 200)
    assert.equal(listed.json.data.tasks.length, 0)
  } finally {
    admissionRejection = undefined
  }
})

test('agent tool can add and list a session task', async () => {
  const exec = { agent: { session: { id: 'tool-session' } } }
  const added = await tool.execute({ action: 'add', title: 'agent task' }, exec)
  assert.equal(added.tasks.length, 1)
  assert.equal(added.tasks[0].title, 'agent task')
  assert.equal(added.tasks[0].createdBy, 'agent')

  const listed = await tool.execute({ action: 'list' }, exec)
  assert.equal(listed.tasks.length, 1)
  assert.equal(listed.tasks[0].id, added.tasks[0].id)
})

test('adds and lists session tasks, and persists them to disk', async () => {
  const added = await call('POST', 'add', { sessionId: 's1', scope: 'session', title: 'write README' })
  assert.equal(added.status, 200)
  assert.equal(added.json.ok, true)

  const listed = await call('GET', 'list?sessionId=s1&scope=session')
  assert.equal(listed.status, 200)
  assert.equal(listed.json.data.tasks.length, 1)
  assert.equal(listed.json.data.tasks[0].title, 'write README')

  const stored = JSON.parse(fs.readFileSync(dataFile, 'utf8'))
  assert.equal(stored.sessions.s1.tasks[0].title, 'write README')
})

test('subagent session calls write to the root session list', async () => {
  sessionHeaders.set('child-1', { origin: 'subagent', parentSession: 'root-1' })
  const added = await call('POST', 'add', { sessionId: 'child-1', scope: 'session', title: 'delegated task' })
  assert.equal(added.status, 200)

  const root = await call('GET', 'list?sessionId=root-1&scope=session')
  assert.equal(root.status, 200)
  assert.equal(root.json.data.tasks.length, 1)
  assert.equal(root.json.data.tasks[0].title, 'delegated task')

  const child = await call('GET', 'list?sessionId=child-1&scope=session')
  assert.equal(child.json.data.sessionId, 'root-1')
  assert.equal(child.json.data.tasks.length, 1)
})

test('rejects POSTs without application/json and writes nothing', async () => {
  const none = await call('POST', 'add', { sessionId: 's1', scope: 'session', title: 'no header' }, { contentType: null })
  assert.equal(none.status, 415)
  assert.equal(none.json.error.code, 'unsupported-media-type')

  const plain = await call('POST', 'add', { sessionId: 's1', scope: 'session', title: 'plain text' }, { contentType: 'text/plain' })
  assert.equal(plain.status, 415)

  const empty = await call('GET', 'list?sessionId=s1&scope=session')
  assert.equal(empty.json.data.tasks.length, 0)

  const good = await call('POST', 'add', { sessionId: 's1', scope: 'session', title: 'json body' }, { contentType: 'application/json; charset=utf-8' })
  assert.equal(good.status, 200)
})

test('returns 400/404/405 for invalid requests', async () => {
  const badJson = await call('POST', 'add', undefined, { rawBody: Buffer.from('{bad') })
  assert.equal(badJson.status, 400)

  const notObject = await call('POST', 'add', [])
  assert.equal(notObject.status, 400)

  const noTitle = await call('POST', 'add', { sessionId: 's1', scope: 'session' })
  assert.equal(noTitle.status, 400)

  const unknown = await call('POST', 'not-an-endpoint', {})
  assert.equal(unknown.status, 404)

  const wrongMethod = await call('GET', 'add')
  assert.equal(wrongMethod.status, 405)
})

test('__proto__ and constructor session ids cannot pollute Object.prototype', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Object.prototype, 'tasks')
  try {
    const got = await call('GET', 'list?sessionId=__proto__&scope=session')
    assert.equal(got.status, 200)
    assert.equal(Object.prototype.tasks, undefined)

    const added = await call('POST', 'add', { sessionId: '__proto__', scope: 'session', title: 'proto key' })
    assert.equal(added.status, 200)
    assert.equal(Object.prototype.tasks, undefined)

    const listed = await call('GET', 'list?sessionId=__proto__&scope=session')
    assert.equal(listed.json.data.tasks.length, 1)
    assert.equal(listed.json.data.tasks[0].title, 'proto key')
    assert.equal(Object.prototype.tasks, undefined)

    const stored = JSON.parse(fs.readFileSync(dataFile, 'utf8'))
    assert.equal(Object.prototype.hasOwnProperty.call(stored.sessions, '__proto__'), true)
    assert.equal(stored.sessions['__proto__'].tasks.length, 1)

    const ctor = await call('GET', 'list?sessionId=constructor&scope=session')
    assert.equal(ctor.status, 200)
    assert.equal(ctor.json.data.tasks.length, 0)
    assert.equal(Object.prototype.tasks, undefined)
  } finally {
    if (descriptor === undefined) delete Object.prototype.tasks
  }
})

test('import rejects non-arrays, skips duplicate ids and caps subtask depth', async () => {
  const nonArray = await call('POST', 'import', { sessionId: 's1', scope: 'session', tasks: 'nope' })
  assert.equal(nonArray.status, 400)

  const duplicateWithinTree = await call('POST', 'import', {
    sessionId: 's1',
    scope: 'session',
    tasks: [{ id: 'dup', title: 'parent', children: [{ id: 'dup', title: 'child' }] }],
  })
  assert.equal(duplicateWithinTree.status, 200)
  assert.equal(duplicateWithinTree.json.data.imported, 0)
  assert.equal(duplicateWithinTree.json.data.skipped, 1)

  const duplicateAcrossItems = await call('POST', 'import', {
    sessionId: 's1',
    scope: 'session',
    tasks: [{ id: 'dup2', title: 'first' }, { id: 'dup2', title: 'second' }],
  })
  assert.equal(duplicateAcrossItems.json.data.imported, 1)
  assert.equal(duplicateAcrossItems.json.data.skipped, 1)

  let deep = { id: 'deep-5', title: 'level 5' }
  for (let i = 4; i >= 1; i--) {
    deep = { id: 'deep-' + i, title: 'level ' + i, children: [deep] }
  }
  const deepImport = await call('POST', 'import', { sessionId: 's1', scope: 'session', tasks: [deep] })
  assert.equal(deepImport.status, 200)
  assert.equal(deepImport.json.data.imported, 1)

  const listed = await call('GET', 'list?sessionId=s1&scope=session')
  const deepTask = listed.json.data.tasks.find(t => t.id === 'deep-1')
  assert.ok(deepTask)
  assert.equal(maxDepth(deepTask), 4)
})
