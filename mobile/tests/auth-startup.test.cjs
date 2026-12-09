// Run with: node --test tests/auth-startup.test.cjs (from mobile).
// Exercise both providers with controlled HTTP/storage boundaries; no native runtime needed.
const { readFileSync } = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const { test } = require('node:test')
const ts = require('typescript')
const { AxiosError } = require('axios')

async function mountProvider(file, result) {
  let token = 'saved-session'
  const states = []
  const effects = []
  const react = {
    createContext: () => ({ Provider: 'Provider' }),
    useContext: () => null,
    useEffect: (effect) => effects.push(effect),
    useState: (initial) => {
      const index = states.push(initial) - 1
      return [initial, (value) => { states[index] = value }]
    },
  }
  const client = {
    __esModule: true,
    default: { get: async (url) => {
      assert.equal(url, '/auth/me')
      if (result instanceof Error) throw result
      return { data: result }
    } },
    getToken: () => token,
    clearToken: async () => { token = null },
    setToken: async (value) => { token = value },
    setOnSessionExpired: () => {},
  }
  const output = ts.transpileModule(readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const exports = {}
  vm.runInNewContext(output, {
    exports,
    require: (name) => {
      if (name === 'react') return react
      if (name === 'axios') return require('axios')
      if (name === 'react/jsx-runtime') return { jsx: (type, props) => ({ type, props }) }
      if (name === '../api/client') return client
      throw new Error(`Unexpected import: ${name}`)
    },
    window: { addEventListener() {}, removeEventListener() {} },
  }, { filename: file })
  exports.AuthProvider({ children: null })
  effects.forEach((effect) => effect())
  await new Promise(setImmediate)
  return { token, user: states[0], loading: states[1] }
}

for (const [platform, file] of [
  ['web', path.resolve(__dirname, '../../frontend/src/auth/AuthContext.jsx')],
  ['mobile', path.resolve(__dirname, '../src/auth/AuthContext.tsx')],
]) {
  for (const status of [undefined, 403, 429, 500, 503]) {
    test(`${platform} retains saved session after startup failure ${status ?? 'network'}`, async () => {
      const error = new AxiosError('Request failed')
      if (status) error.response = { status }
      const state = await mountProvider(file, error)
      assert.equal(state.token, 'saved-session')
      assert.equal(state.user, null)
      assert.equal(state.loading, false)
    })
  }
  test(`${platform} clears rejected credentials`, async () => {
    const error = Object.assign(new AxiosError('Unauthorized'), { response: { status: 401 } })
    assert.equal((await mountProvider(file, error)).token, null)
  })
  test(`${platform} restores a valid session`, async () => {
    const user = { id: 1, full_name: 'Ann Lee', email: 'a@x.com', role: 'student' }
    const state = await mountProvider(file, user)
    assert.equal(state.user, user)
    assert.equal(state.token, 'saved-session')
    assert.equal(state.loading, false)
  })
}
