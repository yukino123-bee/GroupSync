const { readFileSync } = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const { test } = require('node:test')
const ts = require('typescript')

function render(versions, role = 'leader') {
  const file = path.resolve(__dirname, '../../frontend/src/pages/ProjectSubmissions.jsx')
  let index = 0
  const exports = {}
  const jsx = (type, props) => ({ type, props })
  vm.runInNewContext(ts.transpileModule(readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, {
    exports,
    require(name) {
      if (name === 'react') return {
        useState: (initial) => [index++ === 0 ? versions : initial, () => {}],
        useEffect() {}, useCallback: (fn) => fn,
      }
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx }
      return { __esModule: true, default: name }
    },
  })
  return exports.default({ group: { id: 1, my_role: role, class_id: 2, project_title: 'Project' } })
}

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes)
  if (!tree || typeof tree !== 'object') return []
  return [tree, ...nodes(tree.props?.children)]
}

const old = { id: 1, version: 1, class_id: 1, status: 'approved', files: [] }
test('transferred group can submit while keeping old class history visible', () => {
  const tree = nodes(render([old]))
  assert.equal(tree.filter((node) => node.type === 'form').length, 1)
  assert.equal(tree.filter((node) => node.type === 'li').length, 1)
})
test('current class pending version blocks another submission', () => {
  const current = { ...old, id: 2, class_id: 2, version: 2, status: 'pending_evaluation' }
  assert.equal(nodes(render([current, old])).filter((node) => node.type === 'form').length, 0)
})
test('current class revision permits another submission', () => {
  const current = { ...old, id: 2, class_id: 2, version: 2, status: 'needs_revision' }
  assert.equal(nodes(render([current, old])).filter((node) => node.type === 'form').length, 1)
})
test('ordinary members cannot submit after a class transfer', () => {
  assert.equal(nodes(render([old], 'member')).filter((node) => node.type === 'form').length, 0)
})
