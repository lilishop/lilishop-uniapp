/**
 * 到货提醒组件回归，使用真实Vue响应式与组件脚本验证授权、取消、换号和规格竞态。
 * @author Bulbasaur
 * @since 2026-11-22
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { parse, compileScript, compileTemplate } = require('@vue/compiler-sfc')
const { ref, computed, watch, reactive, nextTick, effectScope } = require('vue')
for (const path of ['pages/product/goods.vue', 'components/m-buy/goods.vue', 'pages/tabbar/home/title.vue']) {
  const { descriptor: entry, errors: parseErrors } = parse(await readFile(new URL('../' + path, import.meta.url), 'utf8'))
  assert.deepEqual(parseErrors, [], path)
  const script = compileScript(entry, { id: path })
  assert.deepEqual(compileTemplate({ source: entry.template.content, filename: path, id: path, compilerOptions: { bindingMetadata: script.bindings } }).errors, [], path)
}
const source = await readFile(new URL('../components/arrival-notice/index.vue', import.meta.url), 'utf8')
const { descriptor, errors } = parse(source)
assert.deepEqual(errors, [])
const compiled = compileScript(descriptor, { id: 'arrival-notice' })
const template = compileTemplate({ source: descriptor.template.content, filename: 'arrival-notice.vue', id: 'arrival-notice', compilerOptions: { bindingMetadata: compiled.bindings } })
assert.deepEqual(template.errors, [])
const script = descriptor.scriptSetup.content.replace(/^import\s.*?\sfrom\s+['"][^'"]+['"]\s*$/gm, '')

/** 等待组件查询及响应式监听完成，不使用时间睡眠。 */
async function flush() { await nextTick(); await Promise.resolve(); await nextTick() }
/** 构造可登记的缺货实物SKU。 */
function sku(id = 'sku-1') { return { id, goodsId: 'goods', quantity: 0, goodsType: 'PHYSICAL_GOODS', authFlag: 'PASS', marketEnable: 'UPPER' } }
/** 装配真实组件，只替换平台和网络依赖。 */
async function mount(options = {}) {
  const props = reactive({ sku: sku() }), store = reactive({ state: { userInfo: { id: 'member-1' }, hasLogin: true } })
  const requests = [], authorizations = [], toasts = [], disposed = []
  const scope = effectScope(), mounted = []
  const dependencies = {
    ref, computed, watch, defineProps: () => props,
    onMounted: callback => mounted.push(callback), onBeforeUnmount: callback => disposed.push(callback), onShow: () => {},
    useStore: () => store,
    storage: { getAccessToken: () => store.state.hasLogin ? 'token' : '', getUserInfo: () => store.state.userInfo },
    navigateToLogin: () => requests.push(['login']),
    getArrivalState: options.getState || (async () => ({ data: { success: true, result: { registered: !!options.registered } } })),
    registerArrival: async (...args) => { requests.push(['register', ...args]); if(options.register)return options.register(...args); return { data: { success: true } } },
    cancelArrival: async (...args) => { requests.push(['cancel', ...args]); return { data: { success: true } } },
    prefetchMpMessageTemplates: async () => [{ sceneCode: 'ORDER_DELIVER', enable: true, code: 'template-1' }],
    subscribeMpMessageByScenes: (scenes, callback) => { authorizations.push(scenes); (options.authorize || (cb => cb({ 'template-1': 'accept' })))(callback) },
    uni: { showToast: data => toasts.push(data), $on: () => {}, $off: () => {}, $emit: () => {} },
  }
  const state = scope.run(() => new Function(...Object.keys(dependencies), `${script}\nreturn { toggle, registered, busy, failed, eligible };`)(...Object.values(dependencies)))
  mounted.forEach(callback => callback())
  await flush()
  return { props, store, state, requests, authorizations, toasts, stop: () => { disposed.forEach(callback => callback()); scope.stop() } }
}

test('登记和取消仅使用站内信，不预加载微信模板或请求订阅授权', async () => {
  const view = await mount()
  try {
    await view.state.toggle()
    assert.deepEqual(view.requests, [['register', 'sku-1']])
    assert.equal(view.state.registered.value, true)
    await view.state.toggle()
    assert.deepEqual(view.requests[1], ['cancel', 'sku-1'])
    assert.equal(view.authorizations.length, 0)
  } finally { view.stop() }
})

test('回显已登记后直接取消，不调用微信授权', async () => {
  const view = await mount({ registered: true })
  try {
    await view.state.toggle()
    assert.deepEqual(view.requests, [['cancel', 'sku-1']])
    assert.equal(view.authorizations.length, 0)
  } finally { view.stop() }
})

test('登记请求期间切换账号，旧响应不能写入新账号状态', async () => {
  let complete
  const view = await mount({ register: () => new Promise(resolve => { complete = resolve }) })
  try {
    const action = view.state.toggle()
    view.store.state.userInfo = { id: 'member-2' }
    await flush()
    complete({ data: { success: true } })
    await action
    assert.equal(view.state.registered.value, false)
    assert.deepEqual(view.authorizations, [])
  } finally { view.stop() }
})

test('切换SKU后旧查询迟到，不覆盖新SKU的已登记状态', async () => {
  let firstResponse
  const view = await mount({ getState: id => id === 'sku-1' ? new Promise(resolve => { firstResponse = resolve }) : Promise.resolve({ data: { success: true, result: { registered: true } } }) })
  try {
    view.props.sku = sku('sku-2')
    await flush()
    assert.equal(view.state.registered.value, true)
    firstResponse({ data: { success: true, result: { registered: false } } })
    await flush()
    assert.equal(view.state.registered.value, true)
  } finally { view.stop() }
})

test('状态查询失败时先重试查询，不重复请求订阅授权', async () => {
  let attempts = 0
  const view = await mount({ getState: async () => { if (!attempts++) throw new Error('network'); return { data: { success: true, result: { registered: true } } } } })
  try {
    assert.equal(view.state.failed.value, true)
    await view.state.toggle()
    assert.equal(view.state.registered.value, true)
    assert.deepEqual(view.requests, [])
    assert.deepEqual(view.authorizations, [])
  } finally { view.stop() }
})

test('预约商品及有货商品不显示到货登记按钮', async () => {
  const view = await mount()
  try {
    view.props.sku.goodsType = 'APPOINTMENT_GOODS'
    assert.equal(!!view.state.eligible.value, false)
    view.props.sku = { ...sku(), quantity: 1 }
    assert.equal(!!view.state.eligible.value, false)
    view.props.sku = { ...sku(), goodsType: 'VIRTUAL_GOODS' }
    assert.equal(!!view.state.eligible.value, true)
  } finally { view.stop() }
})
