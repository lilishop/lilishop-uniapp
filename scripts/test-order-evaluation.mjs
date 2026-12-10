/**
 * 评价入口状态及评价列表刷新、分页回归验证。
 * @author Bulbasaur
 * @since 2026-11-19
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { canEvaluateOrder, decodeSafePunctuation } from '../utils/orderEvaluation.js'

// 覆盖核销券、虚拟商品与实物商品，完成状态和商品评价状态必须同时满足。
for (const orderType of ['E_COUPON', 'VIRTUAL', 'NORMAL']) {
  const order = { orderType, orderStatus: 'COMPLETED', orderItems: [{ commentStatus: 'UNFINISHED' }] }
  assert.equal(canEvaluateOrder(order), true)
  for (const orderStatus of ['UNPAID', 'PAID', 'DELIVERED', 'CANCELLED']) {
    assert.equal(canEvaluateOrder({ ...order, orderStatus }), false)
  }
  for (const commentStatus of ['NEW', 'FINISHED', 'WAIT_CHASE']) {
    assert.equal(canEvaluateOrder({ ...order, orderItems: [{ commentStatus }] }), false)
  }
  assert.equal(canEvaluateOrder({ ...order, orderItems: [
    { commentStatus: 'FINISHED' }, { commentStatus: 'UNFINISHED' },
  ] }), true)
  assert.equal(canEvaluateOrder(order, []), false)
  assert.equal(canEvaluateOrder({ orderStatus: 'COMPLETED' }, order.orderItems), true)
}
assert.equal(canEvaluateOrder(undefined), false)
assert.equal(decodeSafePunctuation('我觉得很不错&#xff0c;真棒&#xff01;'), '我觉得很不错，真棒！')
assert.equal(decodeSafePunctuation('&lt;script&gt;&#xff1c;x&#xff1e;'), '&lt;script&gt;&#xff1c;x&#xff1e;')

const source = readFileSync(new URL('../pages/order/evaluate/myEvaluate.vue', import.meta.url), 'utf8')
const refresh = source.match(/function refreshEvaluations\(\) \{[\s\S]*?\n\}/)[0]
const paginate = source.match(/function renderData\(index: number\) \{[\s\S]*?\n\}/)[0].replace('index: number', 'index')
const calls = []
const context = {
  current: { value: 1 }, params: { orderSn: 'O123', pageNumber: 3, loadStatus: 'noMore' },
  orderList: { value: ['old'] },
  loadData: () => calls.push('orders'), loadComments: () => calls.push('comments'),
}
vm.createContext(context)
vm.runInContext(refresh + '\n' + paginate, context)
vm.runInContext('refreshEvaluations(); renderData(1)', context)
assert.deepEqual(calls, ['orders', 'orders'])
assert.equal(context.current.value, 1)
assert.equal(context.params.commentStatus, 'UNFINISHED')
assert.equal(context.params.orderSn, 'O123')
assert.equal(context.params.pageNumber, 1)
assert.equal(context.orderList.value.length, 0)
context.params.loadStatus = 'noMore'
vm.runInContext('renderData(1)', context)
assert.equal(calls.length, 2)
context.current.value = 2
vm.runInContext('refreshEvaluations(); renderData(2)', context)
assert.deepEqual(calls.slice(2), ['comments', 'comments'])
context.current.value = 0
vm.runInContext('refreshEvaluations(); renderData(0)', context)
assert.equal(context.params.commentStatus, undefined)
assert.deepEqual(calls.slice(4), ['orders', 'orders'])
console.log('PASS 评价资格、返回刷新、订单筛选保留及三个标签分页')
