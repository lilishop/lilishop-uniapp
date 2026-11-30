<!--
  微信订单入口：按支付单号查询本人订单，单笔进入详情，合并支付展示全部关联订单。
  @author Bulbasaur
  @since 2026-11-27
-->
<template>
  <view class="payment-orders" :style="themeStyle">
    <view v-if="loading" class="state">正在查询订单…</view>
    <view v-else-if="!loggedIn" class="state">
      <view class="state-title">登录后查看订单</view>
      <view class="muted">请使用下单时的账号登录</view>
      <button class="primary" @click="login">去登录</button>
    </view>
    <view v-else-if="error" class="state">
      <view class="state-title">{{ error }}</view>
      <button class="primary" @click="load">重新查询</button>
    </view>
    <view v-else-if="!orders.length" class="state">
      <view class="state-title">未找到对应订单</view>
      <view class="muted">请确认登录的是下单账号</view>
      <button class="primary" @click="load">重新查询</button>
    </view>
    <template v-else>
      <view class="hint">本次支付包含 {{ orders.length }} 笔订单，请选择要查看的订单</view>
      <view v-for="order in orders" :key="order.sn" class="order-card">
        <view class="row"><text class="store">{{ order.storeName }}</text><text class="status">{{ statusText(order) }}</text></view>
        <view class="muted order-sn">订单编号：{{ order.sn }}</view>
        <view v-for="(goods, index) in order.orderItems" :key="goods.sn || index" class="goods">
          <image v-if="goods.image" class="goods-image" :src="parseGoodsImageUrl(goods.image)" mode="aspectFill" />
          <view class="goods-name">{{ goods.name }}</view>
          <text class="muted">×{{ goods.num }}</text>
        </view>
        <view class="row footer">
          <text class="amount">{{ order.payStatus === 'PAID' ? '已付金额' : '订单金额' }}：￥{{ unitPrice(order.flowPrice) }}</text>
          <button class="detail-button" @click="openOrder(order)">查看详情</button>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { onLoad, onShow, onHide } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import storage from '@/utils/storage'
import { isLogin, navigateToLogin, unitPrice, orderStatusList, parseGoodsImageUrl } from '@/utils/filters.js'
import { isAppointmentOrder } from '@/utils/goodsType.js'
import { appointmentOrderStatusText } from '@/utils/appointmentGoods.js'
import { getThemeStyle } from '@/utils/theme'
import { getPaymentOrders } from '@/api/order.js'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const payOrderNo = ref(''), orders = ref([]), loading = ref(false), error = ref(''), loggedIn = ref(false)
let version = 0, visible = false, alive = true, owner = ''

/** 会员身份与登录态共同隔离请求；令牌正常续期不改变归属，退出或换号后丢弃旧响应。 */
function accountKey() {
  return `${storage.getUserInfo()?.id || ''}:${!!storage.getAccessToken()}`
}

/** 保留入口与支付单号，复用登录页返回栈，成功后由 onShow 重新查询。 */
function login() {
  navigateToLogin()
}

/** 查询全部关联订单；仅在结果确认为一笔时自动进入详情，不猜测商城订单号。 */
async function load() {
  const current = ++version
  owner = accountKey()
  orders.value = []
  error.value = ''
  loggedIn.value = !!isLogin('auth') && !!storage.getAccessToken()
  loading.value = false
  if (!loggedIn.value) return
  if (!payOrderNo.value.trim() || payOrderNo.value.length > 32) {
    error.value = '订单入口参数无效，请从微信订单重新进入'
    return
  }
  loading.value = true
  const user = owner
  try {
    const res = await getPaymentOrders(payOrderNo.value)
    if (!alive || !visible || current !== version || user !== accountKey()) return
    if (!res.data?.success || !Array.isArray(res.data.result)) throw new Error('query failed')
    orders.value = res.data.result
    if (orders.value.length === 1) {
      uni.redirectTo({
        url: `/pages/order/orderDetail?sn=${encodeURIComponent(orders.value[0].sn)}`,
        fail: () => {
          if (alive && visible && current === version && user === accountKey()) {
            error.value = '订单详情打开失败，请重试'
          }
        },
      })
    }
  } catch {
    if (alive && visible && current === version && user === accountKey()) {
      error.value = '订单查询失败，请重试'
    }
  } finally {
    if (alive && current === version) loading.value = false
  }
}

/** 多笔结果沿用商城详情入口；点击时再次校验当前账号与列表所属账号一致。 */
function openOrder(order) {
  if (owner !== accountKey() || !isLogin('auth') || !storage.getAccessToken()) {
    load()
    return
  }
  uni.navigateTo({
    url: `/pages/order/orderDetail?sn=${encodeURIComponent(order.sn)}`,
    fail: () => { uni.showToast({ title: '订单详情打开失败，请重试', icon: 'none' }) },
  })
}

/** 复用商城状态文案，预约订单按预约业务含义展示。 */
function statusText(order) {
  return isAppointmentOrder(order.orderType)
    ? appointmentOrderStatusText(order.orderStatus)
    : orderStatusList(order.orderStatus)
}

onLoad(options => { payOrderNo.value = String(options?.payOrderNo || '') })
onShow(() => { visible = true; load() })
onHide(() => { visible = false; version++; orders.value = []; loading.value = false })
onBeforeUnmount(() => { alive = false; version++ })
</script>

<style scoped>
.payment-orders { min-height: calc(100vh - var(--window-top, 0px)); padding: 24rpx 24rpx calc(32rpx + env(safe-area-inset-bottom)); box-sizing: border-box; background: #f7f8fa; color: #333; font-size: 28rpx; }
.state { padding: 100rpx 24rpx; text-align: center; line-height: 1.8; }.state-title { font-size: 30rpx; font-weight: 500; }
.muted, .hint { color: #737373; font-size: 24rpx; overflow-wrap: anywhere; }.hint { margin: 0 4rpx 24rpx; line-height: 1.6; }
.order-card { margin-bottom: 24rpx; padding: 28rpx; background: #fff; border-radius: 24rpx; }.row { display: flex; justify-content: space-between; align-items: center; gap: 20rpx; }.store { flex: 1; min-width: 0; font-weight: 600; overflow-wrap: anywhere; }.status { flex-shrink: 0; }.order-sn { margin-top: 12rpx; }
.goods { display: flex; align-items: center; gap: 20rpx; margin-top: 24rpx; }.goods-image { width: 120rpx; height: 120rpx; border-radius: 12rpx; flex-shrink: 0; }.goods-name { flex: 1; min-width: 0; overflow-wrap: anywhere; }.footer { flex-wrap: wrap; margin-top: 28rpx; padding-top: 24rpx; border-top: 1rpx solid #eee; }.amount { font-variant-numeric: tabular-nums; }
.primary { display: block; width: 100%; min-height: 44px; margin-top: 28rpx; padding: 0 28rpx; border: 0; border-radius: 40rpx; background: var(--theme-primary, #ff5626); color: #fff; font-size: 28rpx; line-height: 44px; }.primary::after { border: none; }
.detail-button { margin: 0 0 0 auto; min-height: 44px; padding: 0 28rpx; border: 1rpx solid #767676; border-radius: 40rpx; background: #fff; color: #333; font-size: 26rpx; line-height: 44px; }.detail-button::after { border: none; }.detail-button:active { background: #f5f5f5; }
</style>
