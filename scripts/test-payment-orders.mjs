/**
 * 微信支付订单入口回归：验证分流、登录返回、异常重试及账号和页面生命周期隔离。
 * @author Bulbasaur
 * @since 2026-11-27
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { parse, compileScript, compileTemplate } = require('@vue/compiler-sfc')
const { ref, computed } = require('vue')
const filename = 'pages/order/paymentOrders.vue'
const { descriptor, errors } = parse(await readFile(new URL('../' + filename, import.meta.url), 'utf8'))
assert.deepEqual(errors, [])
const compiled = compileScript(descriptor, { id: 'payment-orders' })
assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename, id: 'payment-orders', compilerOptions: { bindingMetadata: compiled.bindings } }).errors, [])
const script = descriptor.scriptSetup.content.replace(/^import\s.*?\sfrom\s+['"][^'"]+['"]\s*$/gm, '')

/** 装配真实入口脚本，替换网络与平台导航并保存页面生命周期回调。 */
function mount(query, initial = {}) {
  const session = { id: 'member-1', token: 'token-1', ...initial }, hooks = {}, calls = [], redirects = [], navigations = []
  let loginCalls = 0
  const dependencies = {
    ref, computed,
    onLoad: callback => { hooks.load = callback }, onShow: callback => { hooks.show = callback },
    onHide: callback => { hooks.hide = callback }, onBeforeUnmount: callback => { hooks.unmount = callback },
    useStore: () => ({ state: { theme: {} } }), getThemeStyle: () => ({}),
    storage: { getUserInfo: () => ({ id: session.id }), getAccessToken: () => session.token },
    isLogin: () => !!session.id, navigateToLogin: () => { loginCalls++ },
    unitPrice: value => Number(value).toFixed(2), orderStatusList: value => value,
    isAppointmentOrder: () => false, appointmentOrderStatusText: value => value,
    getPaymentOrders: value => { calls.push(value); return query(value) },
    uni: { redirectTo: value => redirects.push(value), navigateTo: value => navigations.push(value), showToast: () => {} },
  }
  const state = new Function(...Object.keys(dependencies), `${script}\nreturn { orders, error, loading, loggedIn, load, login, openOrder };`)(...Object.values(dependencies))
  hooks.load({ payOrderNo: 'P123' })
  return { state, hooks, session, calls, redirects, navigations, loginCalls: () => loginCalls }
}

/** 等待接口响应与跳转微任务，不依赖延时计时器。 */
async function flush() { for (let i = 0; i < 5; i++) await Promise.resolve() }
/** 模拟标准买家接口的成功响应。 */
function success(orders) { return { data: { success: true, result: orders } } }
/** 可控请求用于验证退出页面、换号和请求乱序。 */
function deferred() { let resolve; const promise = new Promise(done => { resolve = done }); return { promise, resolve } }

test('单笔支付使用商城sn替换页面进入详情，不将支付单号当成订单号', async () => {
  const app = mount(async () => success([{ sn: 'O123' }]))
  app.hooks.show(); await flush()
  assert.deepEqual(app.calls, ['P123'])
  assert.equal(app.redirects[0].url, '/pages/order/orderDetail?sn=O123')
})

test('合并支付保留所有订单并允许分别进入详情', async () => {
  const orders = [{ sn: 'O1' }, { sn: 'O2' }], app = mount(async () => success(orders))
  app.hooks.show(); await flush()
  assert.deepEqual(app.state.orders.value, orders)
  assert.equal(app.redirects.length, 0)
  app.state.openOrder(orders[1])
  assert.equal(app.navigations[0].url, '/pages/order/orderDetail?sn=O2')
})

test('未找到订单展示空结果，不跳到其他订单', async () => {
  const app = mount(async () => success([])); app.hooks.show(); await flush()
  assert.deepEqual(app.state.orders.value, [])
  assert.equal(app.state.error.value, '')
  assert.equal(app.redirects.length, 0)
  assert.equal(app.state.loading.value, false)
})

test('未登录不发查询，登录返回保留支付单号重新查询', async () => {
  const app = mount(async () => success([{ sn: 'O1' }]), { id: '', token: '' })
  app.hooks.show(); await flush()
  assert.equal(app.calls.length, 0)
  assert.equal(app.state.loggedIn.value, false)
  app.state.login(); assert.equal(app.loginCalls(), 1)
  app.hooks.hide(); app.session.id = 'member-1'; app.session.token = 'new-token'
  app.hooks.show(); await flush()
  assert.deepEqual(app.calls, ['P123'])
  assert.equal(app.redirects.length, 1)
})

test('空白及超长参数不向后端发起查询', async () => {
  for (const number of ['', '   ', '1'.repeat(33)]) {
    const app = mount(async () => success([])); app.hooks.load({ payOrderNo: number }); app.hooks.show(); await flush()
    assert.equal(app.calls.length, 0)
    assert.match(app.state.error.value, /参数无效/)
  }
})

test('网络异常可以重试，服务端业务失败也不能误判为空订单', async () => {
  let attempt = 0
  const app = mount(async () => { if (++attempt === 1) throw new Error('offline'); return attempt === 2 ? { data: { success: false } } : success([{ sn: 'O1' }]) })
  app.hooks.show(); await flush(); assert.match(app.state.error.value, /查询失败/)
  await app.state.load(); assert.match(app.state.error.value, /查询失败/)
  await app.state.load(); assert.equal(app.redirects.length, 1)
})

test('详情跳转失败可以回到入口重试', async () => {
  const app = mount(async () => success([{ sn: 'O1' }]))
  app.hooks.show(); await flush(); app.redirects[0].fail()
  assert.match(app.state.error.value, /打开失败/)
  await app.state.load(); assert.equal(app.redirects.length, 2)
})

test('页面隐藏或卸载后到达的单笔响应不得触发跳转', async () => {
  for (const event of ['hide', 'unmount']) {
    const pending = deferred(), app = mount(() => pending.promise)
    app.hooks.show(); app.hooks[event](); pending.resolve(success([{ sn: 'O1' }])); await flush()
    assert.equal(app.redirects.length, 0)
    assert.deepEqual(app.state.orders.value, [])
  }
})

test('切换账号或退出登录后旧响应不能显示或跳转', async () => {
  for (const change of [session => { session.id = 'member-2' }, session => { session.token = '' }]) {
    const pending = deferred(), app = mount(() => pending.promise)
    app.hooks.show(); change(app.session); pending.resolve(success([{ sn: 'old-order' }])); await flush()
    assert.equal(app.redirects.length, 0)
    assert.deepEqual(app.state.orders.value, [])
  }
})

test('同一账号令牌正常续期不丢弃有效订单响应', async () => {
  const pending = deferred(), app = mount(() => pending.promise)
  app.hooks.show(); app.session.token = 'refreshed-token'
  pending.resolve(success([{ sn: 'O1' }])); await flush()
  assert.equal(app.redirects.length, 1)
})

test('重复查询乱序到达时保留最新结果', async () => {
  const first = deferred(); let attempt = 0
  const app = mount(() => ++attempt === 1 ? first.promise : Promise.resolve(success([{ sn: 'O2' }, { sn: 'O3' }])))
  app.hooks.show(); await app.state.load()
  first.resolve(success([{ sn: 'old-order' }])); await flush()
  assert.equal(app.redirects.length, 0)
  assert.deepEqual(app.state.orders.value.map(order => order.sn), ['O2', 'O3'])
})

test('切换账号后点击旧列表先清空并重新查询，不进入旧订单', async () => {
  const app = mount(async () => success([{ sn: 'O1' }, { sn: 'O2' }]))
  app.hooks.show(); await flush(); app.session.id = 'member-2'
  app.state.openOrder({ sn: 'O1' })
  assert.equal(app.navigations.length, 0)
  assert.deepEqual(app.state.orders.value, [])
  await flush()
})

test('微信入口完整路径已在订单分包中注册', async () => {
  // pages.json 包含条件编译注释，使用JavaScript对象语法解析项目内受信配置。
  const pages = new Function('return (' + await readFile(new URL('../pages.json', import.meta.url), 'utf8') + ')')()
  const group = pages.subPackages.find(item => item.root === 'pages/order')
  assert.equal(group.pages.filter(item => item.path === 'paymentOrders').length, 1)
})
