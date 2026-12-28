import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const clientPath = fileURLToPath(new URL('../client.js', import.meta.url))
const code = fs.readFileSync(clientPath, 'utf8')

const TITLES = {
  'zh-CN': '待办',
  'zh-TW': '待辦',
  en: 'To-dos',
  ja: 'ToDo',
  ko: '할 일',
  es: 'Tareas',
  fr: 'À faire',
  de: 'Aufgaben',
  ru: 'Задачи',
}

function loadClient(savedLanguage, systemLanguage) {
  const storage = new Map()
  if (savedLanguage !== undefined) {
    storage.set('dsh-task-pad.settings.v1', JSON.stringify({ language: savedLanguage }))
  }
  let captured = null
  const React = {
    createElement() { return {} },
    useState() {},
    useEffect() {},
    useRef() {},
    useCallback() {},
    useMemo() {},
  }
  const window = {
    localStorage: {
      getItem(key) { return storage.has(key) ? storage.get(key) : null },
      setItem(key, value) { storage.set(key, String(value)) },
      removeItem(key) { storage.delete(key) },
    },
    __ModuleLoader__: { load(spec) { captured = spec } },
  }
  const context = {
    window,
    navigator: { language: systemLanguage, languages: [systemLanguage] },
    document: {},
    console,
    setTimeout,
    clearTimeout,
  }
  vm.runInNewContext(code, context, { filename: 'client.js' })
  assert.ok(captured, 'client module must register through __ModuleLoader__')
  const plugin = captured.factory(() => React)
  let tab = null
  plugin.apply({
    effect(fn) { return fn() },
    betterSidebar: {
      registerTab(spec) { tab = spec; return () => {} },
      updateTab() {},
    },
  })
  assert.ok(tab, 'sidebar tab must be registered')
  return { title: tab.title(), description: tab.description() }
}

test('all nine interface languages resolve their tab title', () => {
  for (const [language, expected] of Object.entries(TITLES)) {
    const result = loadClient(language, 'en-US')
    assert.equal(result.title, expected, language)
    assert.equal(typeof result.description, 'string')
    assert.ok(result.description.length > 0, language)
  }
})

test('prototype-chain values are not accepted as language settings', () => {
  const cases = [
    ['__proto__', 'de-DE', TITLES.de],
    ['constructor', 'fr-FR', TITLES.fr],
    ['toString', 'ru-RU', TITLES.ru],
    ['hasOwnProperty', 'ko-KR', TITLES.ko],
    ['valueOf', 'ja-JP', TITLES.ja],
  ]
  for (const [saved, system, expected] of cases) {
    assert.equal(loadClient(saved, system).title, expected, `${saved} -> ${system}`)
  }
})

test('a prototype-chain system language falls back to Simplified Chinese', () => {
  for (const system of ['constructor', 'toString', '__proto__']) {
    assert.equal(loadClient('auto', system).title, TITLES['zh-CN'], system)
  }
})

test('auto and explicit regional language choices both work', () => {
  assert.equal(loadClient(undefined, 'fr-FR').title, TITLES.fr)
  assert.equal(loadClient('auto', 'fr-FR').title, TITLES.fr)
  assert.equal(loadClient('ru', 'zh-CN').title, TITLES.ru)
  assert.equal(loadClient('zh-TW', 'en-US').title, TITLES['zh-TW'])
})
