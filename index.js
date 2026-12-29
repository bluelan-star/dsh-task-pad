/**
 * dsh-task-pad — Host half.
 *
 * Per-scope todo lists shared by two callers:
 *   - the agent tool `task_pad` (add / list / toggle / remove / clear_done)
 *   - the right-sidebar panel (HTTP, `/task-pad/api/*`)
 *
 * Three scopes, chosen per call / per panel view:
 *   - session   : the current conversation (default). A subagent call resolves
 *                 up the `parentSession` chain, so it writes to the MAIN
 *                 conversation's list, not to the child's own session.
 *   - workspace : shared by every session of the same working directory
 *                 (keyed by the workspace registry's canonical path).
 *   - global    : one list shared by every conversation.
 *
 * Data lives in `$DSH_HOME/task-pad/tasks.json`:
 *   {
 *     "sessions":   { "<sessionId>": { "tasks": [Task] } },
 *     "workspaces": { "<normalizedCwd>": { "path": "...", "title": "...", "tasks": [Task] } },
 *     "global":     { "tasks": [Task] }
 *   }
 * Task = { id, title, done, createdAt, doneAt?, doneBy?, children? }, where
 * doneBy is 'agent' (ticked through the tool) or 'user' (ticked in the
 * panel). `children` holds subtasks (same Task shape) and may nest up to
 * MAX_DEPTH levels (the top-level task is level 1). A parent with subtasks
 * follows them: all done => auto-ticked, any reopened => unticked, and
 * directly toggling a node cascades to every task below it.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'

export const inject = ['webServer', 'tools', 'webRuntime', 'sessions', 'connection']

const DATA_DIR = join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'task-pad')
const DATA_FILE = join(DATA_DIR, 'tasks.json')
const API_PREFIX = '/task-pad/api'
const SCOPES = ['session', 'workspace', 'global']
const SCOPE_LABEL = { session: '本会话', workspace: '本工作区', global: '全局' }
/** Nesting limit: the top-level task is level 1, its subtasks level 2, and so on. */
const MAX_DEPTH = 4

/** An error caused by the caller's input, reported as HTTP 400 instead of 500. */
class RequestError extends Error {
  constructor(message) {
    super(message)
    this.name = 'RequestError'
  }
}

function trimmedTitle(value) {
  return typeof value === 'string' ? value.trim() : ''
}

/** Every task id in a task tree, in walk order. */
function taskIds(list, out = []) {
  for (const task of list || []) {
    if (task && typeof task.id === 'string') out.push(task.id)
    if (task && Array.isArray(task.children)) taskIds(task.children, out)
  }
  return out
}

/**
 * Minimal stand-in for `@deepseek-ai/dsh-tools`' `defineTool`. A linked
 * workspace bundle cannot resolve profile/dsh peer packages, and `defineTool`
 * only compiles the declarative parameter DSL into a plain `ToolDefinition`.
 * The raw JSON Schema below is the exact shape it would have produced.
 */
function defineTool(options) {
  return {
    name: options.name,
    description: options.description,
    parameters: options.parameters,
    output: {
      schema: options.output.schema,
      render: options.output.render,
    },
    async execute(args, exec) {
      return options.execute(args, exec)
    },
  }
}

/* ── store ─────────────────────────────────────────────────────────────── */

/** Keep a corrupt store recoverable instead of silently overwriting it on the next save. */
function preserveCorruptStore() {
  try {
    renameSync(DATA_FILE, join(DATA_DIR, 'tasks.corrupt-' + Date.now() + '.json'))
  } catch { /* best effort; never block the plugin on a failed backup */ }
}

/** Copy a stored map onto a null-prototype object so keys like "__proto__" cannot reach Object.prototype. */
function ownMap(value) {
  const map = Object.create(null)
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of Object.keys(value)) map[key] = value[key]
  }
  return map
}

function emptyStore() {
  return { sessions: Object.create(null), workspaces: Object.create(null), global: { tasks: [] } }
}

function loadAll() {
  let raw
  try {
    raw = readFileSync(DATA_FILE, 'utf8')
  } catch {
    return emptyStore()
  }
  try {
    const data = JSON.parse(raw)
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return {
        sessions: ownMap(data.sessions),
        workspaces: ownMap(data.workspaces),
        global: data.global && typeof data.global === 'object' ? data.global : { tasks: [] },
      }
    }
  } catch { /* corrupt JSON: fall through to preserve it */ }
  preserveCorruptStore()
  return emptyStore()
}

function saveAll(data) {
  mkdirSync(DATA_DIR, { recursive: true })
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8')
}

function normalizeScope(value) {
  if (value === undefined || value === null || value === '') return 'session'
  if (!SCOPES.includes(value)) throw new RequestError('unknown scope: ' + String(value))
  return value
}

function normalizeKey(path) {
  const abs = resolve(String(path))
  return process.platform === 'win32' ? abs.toLowerCase() : abs
}

/** The mutable `{ tasks }` container for one scope/key, created on demand. */
function containerFor(data, scope, key) {
  if (scope === 'global') {
    if (!data.global || typeof data.global !== 'object') data.global = { tasks: [] }
    if (!Array.isArray(data.global.tasks)) data.global.tasks = []
    return data.global
  }
  const table = scope === 'session' ? data.sessions : data.workspaces
  if (typeof key !== 'string' || key === '') throw new Error('a key is required for scope ' + scope)
  const own = Object.prototype.hasOwnProperty.call(table, key)
  let container = own ? table[key] : undefined
  if (!container || typeof container !== 'object') {
    container = { tasks: [] }
    Object.defineProperty(table, key, { value: container, writable: true, enumerable: true, configurable: true })
  }
  if (!Array.isArray(container.tasks)) container.tasks = []
  return container
}

/* ── session / workspace resolution ────────────────────────────────────── */

function liveHeader(ctx, sessionId) {
  try {
    const session = ctx.sessions && ctx.sessions.get ? ctx.sessions.get(sessionId) : undefined
    return session && session.header ? session.header : undefined
  } catch { return undefined }
}

function isSubagentSession(ctx, sessionId) {
  const header = liveHeader(ctx, sessionId)
  return !!(header && header.origin === 'subagent')
}

/**
 * The conversation a `session`-scope call really belongs to: a delegated
 * subagent walks up its `parentSession` chain to the first non-subagent
 * ancestor, so agent and user see one shared list in the main conversation.
 */
function rootSessionId(ctx, sessionId) {
  let current = sessionId
  for (let depth = 0; depth < 32; depth++) {
    const header = liveHeader(ctx, current)
    if (!header || header.origin !== 'subagent' || typeof header.parentSession !== 'string') break
    current = header.parentSession
  }
  return current
}

/** Resolve the working directory's workspace (registry record, else the path). */
async function resolveWorkspace(ctx, sessionId, cwdHint) {
  const header = liveHeader(ctx, sessionId)
  const cwd = (header && typeof header.cwd === 'string' && header.cwd)
    || (typeof cwdHint === 'string' && cwdHint)
    || ''
  if (!cwd) return null
  let record
  try {
    const registry = typeof ctx.get === 'function' ? ctx.get('workspaceRegistry') : undefined
    if (registry && typeof registry.resolveByPath === 'function') record = await registry.resolveByPath(cwd)
  } catch { /* registry lookup is best-effort */ }
  const path = record && typeof record.path === 'string' && record.path ? record.path : resolve(cwd)
  const title = (record && typeof record.title === 'string' && record.title) || basename(path) || path
  return { key: normalizeKey(path), path, title }
}

/** Resolve the storage target of one request. */
async function resolveTarget(ctx, scope, sessionId, cwdHint) {
  if (scope === 'global') return { key: null, workspace: null, sessionId }
  if (typeof sessionId !== 'string' || sessionId === '') throw new RequestError('sessionId is required')
  if (scope === 'session') {
    const root = rootSessionId(ctx, sessionId)
    return { key: root, workspace: null, sessionId: root }
  }
  const workspace = await resolveWorkspace(ctx, sessionId, cwdHint)
  if (!workspace) throw new RequestError('当前会话没有工作目录，无法使用本工作区范围')
  return { key: workspace.key, workspace, sessionId }
}

function ensureWorkspaceMeta(data, workspace) {
  if (!workspace) return
  const container = containerFor(data, 'workspace', workspace.key)
  if (!container.path) container.path = workspace.path
  if (!container.title) container.title = workspace.title
}

function countOpen(container) {
  const tasks = container && Array.isArray(container.tasks) ? container.tasks : []
  return tasks.filter(t => !t.done).length
}

/** Open-task counts for all three scopes, for the panel's tab badges. */
async function openCounts(ctx, data, sessionId, cwdHint) {
  const counts = { session: 0, workspace: 0, global: countOpen(data.global) }
  try { counts.session = countOpen(data.sessions[rootSessionId(ctx, sessionId)]) } catch { /* ignore */ }
  try {
    const workspace = await resolveWorkspace(ctx, sessionId, cwdHint)
    if (workspace) counts.workspace = countOpen(data.workspaces[workspace.key])
  } catch { /* ignore */ }
  return counts
}

/* ── task helpers ──────────────────────────────────────────────────────── */

function newTask(title, createdBy) {
  return { id: 't' + randomUUID().slice(0, 8), title, done: false, createdAt: Date.now(), createdBy }
}

function setDone(task, done, by) {
  task.done = done
  if (done) { task.doneAt = Date.now(); task.doneBy = by }
  else { delete task.doneAt; delete task.doneBy }
}

/** Direct subtasks of a task (each may itself have `children`). */
function childrenOf(task) {
  return Array.isArray(task.children) ? task.children : []
}

/** Set a task's done state; a task that has subtasks cascades to all of them. */
function setTaskDone(task, done, by) {
  setDone(task, done, by)
  for (const child of childrenOf(task)) setTaskDone(child, done, by)
}

/**
 * Keep a parent in sync with its subtasks: when every subtask is done the
 * parent is auto-ticked (attributed to whoever triggered it); when a subtask
 * is reopened the parent un-ticks. A parent without subtasks is untouched.
 */
function syncParent(parent, actor) {
  const children = childrenOf(parent)
  if (children.length === 0) return
  if (children.every(c => c.done)) {
    if (!parent.done) setDone(parent, true, actor)
  } else if (parent.done) {
    setDone(parent, false, actor)
  }
}

/**
 * Path from a root task down to the task with this id: [root, ..., task]
 * (the task itself is last), or null when no task has that id.
 * Recurses through `children` to any supported nesting depth.
 */
function findPath(tasks, id) {
  for (const task of tasks) {
    if (task.id === id) return [task]
    const found = findPath(childrenOf(task), id)
    if (found) return [task, ...found]
  }
  return null
}

/** True when some task in the tree (any depth) already has this id. */
function hasTaskId(tasks, id) {
  return findPath(tasks, id) !== null
}

/** How many levels the subtree rooted at `task` spans (a leaf is 1). */
function subtreeHeight(task) {
  let height = 1
  for (const child of childrenOf(task)) height = Math.max(height, 1 + subtreeHeight(child))
  return height
}

/**
 * Reparent `id` under `parentId` (appended as its last subtask). `actor` is used
 * for the automatic done/undone attribution when parent chains re-sync.
 * Throws on unknown ids, cycles or exceeding MAX_DEPTH.
 */
function moveTask(tasks, id, parentId, actor) {
  if (typeof id !== 'string' || !id) throw new Error('id is required')
  if (typeof parentId !== 'string' || !parentId) throw new Error('parentId is required')
  if (id === parentId) throw new Error('不能把任务移动到它自己下面')
  const srcPath = findPath(tasks, id)
  if (!srcPath) throw new Error('no task with id ' + id)
  const dstPath = findPath(tasks, parentId)
  if (!dstPath) throw new Error('no task with id ' + parentId)
  if (dstPath.some(t => t.id === id)) throw new Error('不能把任务移动到它的子任务下面')
  const moving = srcPath[srcPath.length - 1]
  if (dstPath.length + subtreeHeight(moving) > MAX_DEPTH) {
    throw new Error('嵌套最多 ' + MAX_DEPTH + ' 层（主任务算第 1 层）')
  }
  const srcAncestors = srcPath.slice(0, -1)
  const srcList = srcAncestors.length ? childrenOf(srcAncestors[srcAncestors.length - 1]) : tasks
  const at = srcList.indexOf(moving)
  if (at >= 0) srcList.splice(at, 1)
  for (let i = srcAncestors.length - 1; i >= 0; i--) syncParent(srcAncestors[i], actor)
  const target = dstPath[dstPath.length - 1]
  if (!Array.isArray(target.children)) target.children = []
  target.children.push(moving)
  for (let i = dstPath.length - 1; i >= 0; i--) syncParent(dstPath[i], actor)
  return moving
}

/**
 * Clean one imported task (and its subtasks) down to the known shape:
 * unknown fields are dropped, depth is capped at MAX_DEPTH, actor fields are
 * kept only when they hold 'agent' or 'user'. Returns null for unusable input.
 */
function sanitizeImportedTask(raw, depth) {
  if (!raw || typeof raw !== 'object' || typeof raw.title !== 'string') return null
  const title = raw.title.trim()
  if (!title) return null
  const task = {
    id: typeof raw.id === 'string' && raw.id ? raw.id : 't' + randomUUID().slice(0, 8),
    title,
    done: raw.done === true,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  }
  if (raw.createdBy === 'agent' || raw.createdBy === 'user') task.createdBy = raw.createdBy
  if (task.done) {
    task.doneAt = Number.isFinite(raw.doneAt) ? raw.doneAt : Date.now()
    if (raw.doneBy === 'agent' || raw.doneBy === 'user') task.doneBy = raw.doneBy
  }
  if (depth < MAX_DEPTH && Array.isArray(raw.children)) {
    const kids = []
    for (const child of raw.children) {
      const cleaned = sanitizeImportedTask(child, depth + 1)
      if (cleaned) kids.push(cleaned)
    }
    if (kids.length) task.children = kids
  }
  return task
}

/* ── trust fence (mirrors dsh-better-sidebar's browser fence) ─────────── */

function hostAllowed(hostUrl, trustedHosts) {
  const host = hostUrl.hostname
  if (host === 'localhost' || host === '[::1]' || /^127(\.\d{1,3}){3}$/.test(host)) return true
  const trusted = Array.isArray(trustedHosts) ? trustedHosts : []
  for (const entry of trusted) {
    try {
      const u = new URL('http://' + entry)
      if (u.hostname === host && (u.port === '' || u.port === hostUrl.port)) return true
    } catch { /* ignore malformed entry */ }
  }
  return false
}

function isTrustedRequest(req, ctx) {
  const headers = req.headers || {}
  const host = typeof headers.host === 'string' ? headers.host : ''
  if (!host) return false
  let hostUrl
  try { hostUrl = new URL('http://' + host) } catch { return false }
  const trustedHosts = (ctx.webRuntime && ctx.webRuntime.trustedHosts) || []
  if (!hostAllowed(hostUrl, trustedHosts)) return false
  if (headers['sec-fetch-site'] === 'cross-site') return false
  const origin = headers.origin
  if (origin !== undefined) {
    try { if (new URL(origin).hostname !== hostUrl.hostname) return false } catch { return false }
  }
  return true
}

/* ── http helpers ──────────────────────────────────────────────────────── */

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(body)
}

async function readJsonBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  const text = Buffer.concat(chunks).toString('utf8')
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new RequestError('invalid JSON body')
  }
}

function ok(res, data) { sendJson(res, 200, { ok: true, data }) }
function fail(res, status, code, message) { sendJson(res, status, { ok: false, error: { code, message } }) }

/* ── text rendering for the tool output ────────────────────────────────── */

function doneByLabel(doneBy) {
  if (doneBy === 'agent') return ' · agent 标记'
  if (doneBy === 'user') return ' · 用户标记'
  return ''
}

function createdByLabel(createdBy) {
  if (createdBy === 'agent') return ' · agent 创建'
  if (createdBy === 'user') return ' · 用户创建'
  return ''
}

function renderTasks(value) {
  const tasks = (value && value.tasks) || []
  const scope = (value && value.scope) || 'session'
  let head = '范围：' + (SCOPE_LABEL[scope] || scope)
  if (value && value.workspace && scope === 'workspace') head += '（' + (value.workspace.title || value.workspace.path) + '）'
  if (value && value.viaSubagent && scope === 'session') head += '（子 agent 调用，已写回主会话）'
  if (!tasks.length) return head + '\n待办清单是空的。'
  const lines = []
  const walk = (list, indent) => {
    for (const t of list) {
      lines.push(`${indent}- [${t.done ? 'x' : ' '}] ${t.title}  (id: ${t.id})${createdByLabel(t.createdBy)}${t.done ? doneByLabel(t.doneBy) : ''}`)
      walk(childrenOf(t), indent + '  ')
    }
  }
  walk(tasks, '')
  return head + '\n' + lines.join('\n') + `\n（共 ${tasks.length} 条主任务，未完成 ${tasks.filter(t => !t.done).length} 条）`
}

function textBlock(text) { return [{ type: 'text', text }] }

/* ── plugin ────────────────────────────────────────────────────────────── */

export function apply(ctx) {
  /* agent tool */
  ctx.effect(() => ctx.tools.register(defineTool({
    name: 'task_pad',
    description:
      '维护待办清单（右侧栏的「待办」面板，分三个范围）：'
      + ' session = 本会话（默认）；workspace = 本工作区（同一个工作目录下的会话共用）；global = 全局（所有会话共用）。'
      + ' action：add 添加（必填 title，可选 parentId 挂到这条任务下成为子任务；可多层嵌套，最多 4 层，主任务算第 1 层）；list 查看；'
      + 'toggle 打勾/取消（必填 id，可选 done）；remove 删除（必填 id）；clear_done 清掉已完成的主任务；'
      + 'rename 改标题（必填 id 和 title）；move 把任务移动到另一个任务下面成为其子任务（必填 id 和 parentId）。'
      + ' 有子任务的任务：全部子任务完成时它会自动打勾；对它 toggle 会连带把它下面所有层级的子任务一起勾上/取消。'
      + ' scope 决定在哪一份清单里操作（默认 session）。'
      + ' 子 agent 调用时，session 范围会自动沿 parentSession 落到主会话的清单——主 agent 委派子 agent 时，'
      + '只需在 prompt 里交代一句「需要记待办时调用 task_pad，默认写回本会话」，子 agent 就能往同一份清单里加任务或打勾。'
      + ' agent 自己也可以用 toggle 打勾；每条任务会记录是谁打的勾（工具=agent，面板=用户），并在结果里标出。'
      + ' 每次改动后都会返回当前范围的完整清单，id 可在结果里取。',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['add', 'list', 'toggle', 'remove', 'clear_done', 'rename', 'move'],
          description: 'add | list | toggle | remove | clear_done | rename | move',
        },
        scope: {
          type: 'string',
          enum: ['session', 'workspace', 'global'],
          description: 'session=本会话（默认，子 agent 也落到主会话）；workspace=本工作区；global=全局。',
        },
        title: {
          type: 'string',
          description: 'action=add 时的新任务文字；action=rename 时是改后的标题。都用简短的一句写清楚要做什么。',
        },
        parentId: {
          type: 'string',
          description: 'action=add 时可选：挂到这条任务下面成为子任务；action=move 时必填：移动到哪个任务下面（可多层嵌套，最多 4 层，主任务算第 1 层）。',
        },
        id: {
          type: 'string',
          description: 'action=toggle / remove / rename / move 时的任务 id。',
        },
        done: {
          type: 'boolean',
          description: 'action=toggle 时，true=标记完成，false=取消完成；省略则取反。',
        },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: {
      schema: {},
      render: (_args, value) => textBlock(renderTasks(value)),
    },
    async execute(args, exec) {
      const sessionId = exec.agent && exec.agent.session && exec.agent.session.id
      if (!sessionId) throw new Error('no session id on this tool call')
      const scope = normalizeScope(args.scope)
      const target = await resolveTarget(ctx, scope, sessionId, undefined)
      const data = loadAll()
      ensureWorkspaceMeta(data, target.workspace)
      const tasks = containerFor(data, scope, target.key).tasks
      const base = {
        scope,
        workspace: target.workspace ? { path: target.workspace.path, title: target.workspace.title } : null,
        viaSubagent: isSubagentSession(ctx, sessionId) && scope === 'session',
      }

      if (args.action === 'add') {
        const title = trimmedTitle(args.title)
        if (!title) throw new Error('title is required for action=add')
        const parentId = typeof args.parentId === 'string' && args.parentId ? args.parentId : undefined
        let added
        if (parentId !== undefined) {
          const path = findPath(tasks, parentId)
          if (!path) throw new Error('no task with id ' + parentId)
          if (path.length >= MAX_DEPTH) throw new Error('嵌套最多 ' + MAX_DEPTH + ' 层（主任务算第 1 层）')
          const parentTask = path[path.length - 1]
          if (!Array.isArray(parentTask.children)) parentTask.children = []
          added = newTask(title, 'agent')
          parentTask.children.push(added)
          for (let i = path.length - 1; i >= 0; i--) syncParent(path[i], 'agent')
        } else {
          added = newTask(title, 'agent')
          tasks.push(added)
        }
        saveAll(data)
        return { ...base, action: 'add', added, tasks }
      }

      if (args.action === 'list') {
        return { ...base, action: 'list', tasks }
      }

      if (args.action === 'toggle') {
        const path = findPath(tasks, args.id)
        if (!path) throw new Error('no task with id ' + args.id)
        const task = path[path.length - 1]
        const next = typeof args.done === 'boolean' ? args.done : !task.done
        setTaskDone(task, next, 'agent')
        for (let i = path.length - 2; i >= 0; i--) syncParent(path[i], 'agent')
        saveAll(data)
        return { ...base, action: 'toggle', toggled: task, tasks }
      }

      if (args.action === 'remove') {
        const path = findPath(tasks, args.id)
        if (!path) throw new Error('no task with id ' + args.id)
        const task = path[path.length - 1]
        if (path.length > 1) {
          const parentTask = path[path.length - 2]
          parentTask.children.splice(parentTask.children.indexOf(task), 1)
          for (let i = path.length - 2; i >= 0; i--) syncParent(path[i], 'agent')
        } else {
          tasks.splice(tasks.indexOf(task), 1)
        }
        saveAll(data)
        return { ...base, action: 'remove', removed: task, tasks }
      }

      if (args.action === 'rename') {
        const title = trimmedTitle(args.title)
        if (!title) throw new Error('title is required for action=rename')
        const path = findPath(tasks, args.id)
        if (!path) throw new Error('no task with id ' + args.id)
        const task = path[path.length - 1]
        task.title = title
        saveAll(data)
        return { ...base, action: 'rename', renamed: task, tasks }
      }

      if (args.action === 'move') {
        const moved = moveTask(tasks, args.id, args.parentId, 'agent')
        saveAll(data)
        return { ...base, action: 'move', moved, tasks }
      }

      if (args.action === 'clear_done') {
        const kept = tasks.filter(t => !t.done)
        containerFor(data, scope, target.key).tasks = kept
        saveAll(data)
        return { ...base, action: 'clear_done', tasks: kept }
      }

      throw new Error('unknown action: ' + args.action)
    },
  })), 'dsh-task-pad: task_pad tool')

  /* browser API */
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    handler: async (req, res) => {
      // DSH route admission: Host/Origin fence plus browser login authentication.
      const rejection = ctx.connection.requestRejection(req)
      if (rejection !== undefined) {
        fail(res, rejection, rejection === 401 ? 'unauthorized' : 'forbidden', 'request not admitted')
        return
      }
      if (!isTrustedRequest(req, ctx)) { fail(res, 403, 'forbidden', 'forbidden'); return }
      const pathname = new URL(req.url || '/', 'http://dsh.internal').pathname
      const method = pathname.startsWith(API_PREFIX + '/') ? pathname.slice(API_PREFIX.length + 1) : ''
      if (method === '' || method.includes('/')) { fail(res, 404, 'not-found', 'unknown endpoint'); return }

      try {
        if (method === 'list') {
          if (req.method !== 'GET') { fail(res, 405, 'method', 'use GET'); return }
          const url = new URL(req.url || '/', 'http://dsh.internal')
          const sid = url.searchParams.get('sessionId') || ''
          const scope = normalizeScope(url.searchParams.get('scope'))
          const cwdHint = url.searchParams.get('cwd') || undefined
          const target = await resolveTarget(ctx, scope, sid, cwdHint)
          const data = loadAll()
          ensureWorkspaceMeta(data, target.workspace)
          const tasks = containerFor(data, scope, target.key).tasks
          ok(res, {
            scope,
            tasks,
            sessionId: target.sessionId,
            workspace: target.workspace ? { path: target.workspace.path, title: target.workspace.title } : null,
            open: await openCounts(ctx, data, sid, cwdHint),
          })
          return
        }
        const postMethods = ['toggle', 'remove', 'clear-done', 'clear_done', 'restore', 'rename', 'reorder', 'move', 'import', 'add']
        if (!postMethods.includes(method)) { fail(res, 404, 'not-found', 'unknown endpoint: ' + method); return }
        if (req.method !== 'POST') { fail(res, 405, 'method', 'use POST'); return }
        const contentType = String((req.headers && req.headers['content-type']) || '')
          .split(';')[0].trim().toLowerCase()
        if (contentType !== 'application/json') {
          fail(res, 415, 'unsupported-media-type', 'content-type must be application/json')
          return
        }
        const body = await readJsonBody(req)
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          fail(res, 400, 'bad-request', 'JSON body must be an object')
          return
        }
        const sid = body.sessionId || ''
        const scope = normalizeScope(body.scope)
        const cwdHint = typeof body.cwd === 'string' ? body.cwd : undefined
        const target = await resolveTarget(ctx, scope, sid, cwdHint)
        const data = loadAll()
        ensureWorkspaceMeta(data, target.workspace)
        const tasks = containerFor(data, scope, target.key).tasks

        let reply
        if (method === 'toggle') {
          const path = findPath(tasks, body.id)
          if (!path) { fail(res, 404, 'not-found', 'no task with id ' + body.id); return }
          const task = path[path.length - 1]
          const next = typeof body.done === 'boolean' ? body.done : !task.done
          setTaskDone(task, next, 'user')
          for (let i = path.length - 2; i >= 0; i--) syncParent(path[i], 'user')
          saveAll(data)
          reply = { toggled: task }
        } else if (method === 'remove') {
          const path = findPath(tasks, body.id)
          if (!path) { fail(res, 404, 'not-found', 'no task with id ' + body.id); return }
          const task = path[path.length - 1]
          let index
          if (path.length > 1) {
            const parentTask = path[path.length - 2]
            index = parentTask.children.indexOf(task)
            parentTask.children.splice(index, 1)
            for (let i = path.length - 2; i >= 0; i--) syncParent(path[i], 'user')
          } else {
            index = tasks.indexOf(task)
            tasks.splice(index, 1)
          }
          saveAll(data)
          reply = { removed: task, index, parentId: path.length > 1 ? path[path.length - 2].id : null }
        } else if (method === 'clear-done' || method === 'clear_done') {
          const removed = []
          tasks.forEach((task, index) => { if (task.done) removed.push({ task, index }) })
          containerFor(data, scope, target.key).tasks = tasks.filter(t => !t.done)
          saveAll(data)
          reply = { removed }
        } else if (method === 'restore') {
          const items = Array.isArray(body.items) ? body.items : []
          const work = items
            .filter(it => it && it.task && typeof it.task === 'object'
              && typeof it.task.id === 'string' && typeof it.task.title === 'string')
            .map(it => ({
              task: it.task,
              index: Number.isFinite(it.index) ? Math.trunc(it.index) : Number.MAX_SAFE_INTEGER,
              parentId: typeof it.parentId === 'string' && it.parentId ? it.parentId : null,
            }))
            .sort((a, b) => a.index - b.index)
          const existingIds = new Set(taskIds(tasks))
          const restored = []
          for (const item of work) {
            const task = sanitizeImportedTask(item.task, 1)
            if (!task) continue
            const ids = taskIds([task])
            if (ids.length !== new Set(ids).size || ids.some(id => existingIds.has(id))) continue
            if (item.parentId) {
              const path = findPath(tasks, item.parentId)
              if (!path) continue
              if (path.length + subtreeHeight(task) > MAX_DEPTH) continue
              const parentTask = path[path.length - 1]
              if (!Array.isArray(parentTask.children)) parentTask.children = []
              const kids = parentTask.children
              kids.splice(Math.min(Math.max(0, item.index), kids.length), 0, task)
              for (let i = path.length - 1; i >= 0; i--) syncParent(path[i], 'user')
            } else {
              tasks.splice(Math.min(Math.max(0, item.index), tasks.length), 0, task)
            }
            ids.forEach(id => existingIds.add(id))
            restored.push(task)
          }
          saveAll(data)
          reply = { restored }
        } else if (method === 'rename') {
          const title = trimmedTitle(body.title)
          if (!title) { fail(res, 400, 'bad-request', 'title is required'); return }
          const path = findPath(tasks, body.id)
          if (!path) { fail(res, 404, 'not-found', 'no task with id ' + body.id); return }
          const task = path[path.length - 1]
          task.title = title
          saveAll(data)
          reply = { renamed: task }
        } else if (method === 'reorder') {
          if (body.position !== 'before' && body.position !== 'after') {
            fail(res, 400, 'bad-request', 'position must be before or after')
            return
          }
          const srcPath = findPath(tasks, body.id)
          const dstPath = findPath(tasks, body.targetId)
          if (!srcPath) { fail(res, 404, 'not-found', 'no task with id ' + body.id); return }
          if (!dstPath) { fail(res, 404, 'not-found', 'no task with id ' + body.targetId); return }
          const srcParent = srcPath.length > 1 ? srcPath[srcPath.length - 2] : null
          const dstParent = dstPath.length > 1 ? dstPath[dstPath.length - 2] : null
          if ((srcParent && srcParent.id) !== (dstParent && dstParent.id)) {
            fail(res, 400, 'bad-request', '只能在同一个主任务下的同级任务之间拖动排序')
            return
          }
          const list = srcParent ? srcParent.children : tasks
          const src = srcPath[srcPath.length - 1]
          const dst = dstPath[dstPath.length - 1]
          if (src !== dst) {
            list.splice(list.indexOf(src), 1)
            const at = list.indexOf(dst)
            list.splice(body.position === 'before' ? at : at + 1, 0, src)
          }
          saveAll(data)
          reply = { reordered: body.id }
        } else if (method === 'move') {
          let moved
          try {
            moved = moveTask(tasks, body.id, body.parentId, 'user')
          } catch (error) {
            fail(res, 400, 'bad-request', String((error && error.message) || error))
            return
          }
          saveAll(data)
          reply = { moved }
        } else if (method === 'import') {
          if (!Array.isArray(body.tasks)) {
            fail(res, 400, 'bad-request', 'tasks must be an array')
            return
          }
          const incoming = body.tasks
          const seen = new Set(taskIds(tasks))
          let imported = 0
          let skipped = 0
          for (const raw of incoming) {
            const task = sanitizeImportedTask(raw, 1)
            if (!task) { skipped++; continue }
            const ids = taskIds([task])
            if (ids.length !== new Set(ids).size || ids.some(id => seen.has(id))) {
              skipped++
              continue
            }
            ids.forEach(id => seen.add(id))
            tasks.push(task)
            imported++
          }
          saveAll(data)
          reply = { imported, skipped }
        } else if (method === 'add') {
          const title = trimmedTitle(body.title)
          if (!title) { fail(res, 400, 'bad-request', 'title is required'); return }
          const parentId = typeof body.parentId === 'string' && body.parentId ? body.parentId : undefined
          let added
          if (parentId) {
            const path = findPath(tasks, parentId)
            if (!path) { fail(res, 404, 'not-found', 'no task with id ' + parentId); return }
            if (path.length >= MAX_DEPTH) { fail(res, 400, 'bad-request', '嵌套最多 ' + MAX_DEPTH + ' 层（主任务算第 1 层）'); return }
            const parentTask = path[path.length - 1]
            if (!Array.isArray(parentTask.children)) parentTask.children = []
            added = newTask(title, 'user')
            parentTask.children.push(added)
            for (let i = path.length - 1; i >= 0; i--) syncParent(path[i], 'user')
          } else {
            added = newTask(title, 'user')
            tasks.push(added)
          }
          saveAll(data)
          reply = { added }
        } else {
          fail(res, 404, 'not-found', 'unknown endpoint: ' + method)
          return
        }
        ok(res, {
          ...reply,
          scope,
          tasks: containerFor(data, scope, target.key).tasks,
          sessionId: target.sessionId,
          workspace: target.workspace ? { path: target.workspace.path, title: target.workspace.title } : null,
          open: await openCounts(ctx, data, sid, cwdHint),
        })
      } catch (error) {
        if (error instanceof RequestError) {
          fail(res, 400, 'bad-request', String(error.message || error))
          return
        }
        fail(res, 500, 'internal', String((error && error.message) || error))
      }
    },
  }), 'dsh-task-pad: browser API')
}



