<template>
  <view :style="themeStyle" class="wrapper">
    <!-- 顶部金额与倒计时头部 -->
    <view class="cashier-header">
      <text class="cashier-label">待支付金额</text>
      <view class="cashier-amount">
        <text class="cashier-amount__symbol">¥</text>
        <text class="cashier-amount__int">{{ formattedPrice[0] }}</text>
        <text class="cashier-amount__dec">.{{ formattedPrice[1] }}</text>
      </view>
      <view class="cashier-countdown">
        <text class="cashier-countdown__label">剩余支付时间</text>
        <u-count-down
          v-if="autoCancelTime > 0"
          :time="autoCancelTime"
          format="HH:mm:ss"
          @finish="onPayTimeout"
        >
          <template #default="{ hours, minutes, seconds }">
            <view class="countdown-box">
              <text class="countdown-num">{{ padTime(hours) }}</text>
              <text class="countdown-colon">:</text>
              <text class="countdown-num">{{ padTime(minutes) }}</text>
              <text class="countdown-colon">:</text>
              <text class="countdown-num">{{ padTime(seconds) }}</text>
            </view>
          </template>
        </u-count-down>
        <view v-else class="countdown-box">
          <text class="countdown-num">00</text>
          <text class="countdown-colon">:</text>
          <text class="countdown-num">00</text>
          <text class="countdown-colon">:</text>
          <text class="countdown-num">00</text>
        </view>
      </view>
    </view>

    <view class="__pay_form__"></view>

    <!-- 支付方式单选卡片 -->
    <view class="method-card" v-if="cashierParams.price > 0">
      <view class="method-card__title">选择支付方式</view>
      <view
        class="payItem payItem-method"
        :class="{ 'payItem-method--disabled': item === 'WALLET' && isWalletInsufficient }"
        v-for="(item, index) in payList"
        :key="index"
        @click="selectPayMethod(item)"
      >
        <view class="method-left">
          <template v-if="item === 'ALIPAY'">
            <u-icon class="method_icon" name="zhifubao-circle-fill" color="#008ffa" size="44"></u-icon>
            <view class="method-info">
              <text class="method_name">支付宝支付</text>
            </view>
          </template>
          <template v-if="item === 'WECHAT'">
            <u-icon class="method_icon" name="weixin-circle-fill" color="#00c98b" size="44"></u-icon>
            <view class="method-info">
              <text class="method_name">微信支付</text>
            </view>
          </template>
          <template v-if="item === 'WALLET'">
            <u-icon class="method_icon" name="red-packet-fill" color="#dd6161" size="44"></u-icon>
            <view class="method-info">
              <text class="method_name">余额支付</text>
              <text class="method-sub" :class="{ 'method-sub--warn': isWalletInsufficient }">
                可用余额 ¥{{ unitPrice(walletValue) }}{{ isWalletInsufficient ? '（余额不足）' : '' }}
              </text>
            </view>
          </template>
        </view>
        <view
          class="method-radio"
          :class="{ 'method-radio--checked': selectedPayMethod === item }"
        >
          <u-icon
            v-if="selectedPayMethod === item"
            name="checkbox-mark"
            color="#ffffff"
            size="14"
          ></u-icon>
        </view>
      </view>
    </view>

    <!-- 底部固定确认支付按钮 -->
    <view class="pay-footer" v-if="cashierParams.price > 0 && payList.length > 0">
      <view
        class="confirm-pay-btn"
        :class="{ 'confirm-pay-btn--disabled': !canConfirmPay }"
        @click="handleConfirmPay"
      >
        {{ confirmPayText }}
      </view>
    </view>
  </view>
</template>
<script setup lang="ts">
import { ref, getCurrentInstance, onMounted, computed } from 'vue'
import { onLoad, onBackPress, onUnload } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import * as API_Trade from '@/api/trade'
import { payCallback } from '@/api/members'
import { paymentSuccessUrl, paymentReturnUrl } from '@/utils/payment-success'
import { unitPrice } from '@/utils/filters.js'
import { getThemeStyle } from '@/utils/theme'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const { proxy } = getCurrentInstance()!

const routerVal = ref<Record<string, string>>({})
const cashierParams = ref<Record<string, any>>({ price: 0 })
const payList = ref<string[]>([])
const selectedPayMethod = ref('')
const sn = ref('')
const orderType = ref('')
const paymentType = ref('')
const paymentClient = ref('')
const walletValue = ref(0)
const autoCancelTime = ref(0)
let h5PollTimer: ReturnType<typeof setInterval> | undefined

// 拆分待支付金额的整数与小数部分，用于收银台头部主金额排版
const formattedPrice = computed(() => {
  const num = Number(cashierParams.value?.price) || 0
  return unitPrice(num).split('.')
})

// 余额是否不足以支付当前订单金额
const isWalletInsufficient = computed(() => {
  const price = Number(cashierParams.value?.price) || 0
  const wallet = Number(walletValue.value) || 0
  return price > 0 && wallet < price
})

// 当前是否可点击底部确认支付按钮
const canConfirmPay = computed(() => {
  if (!selectedPayMethod.value) return false
  if (selectedPayMethod.value === 'WALLET' && isWalletInsufficient.value) {
    return false
  }
  return true
})

// 底部确认支付按钮文案
const confirmPayText = computed(() => {
  if (selectedPayMethod.value === 'WALLET' && isWalletInsufficient.value) {
    return '余额不足，请选择其他支付方式'
  }
  return `确认支付 ¥${unitPrice(cashierParams.value?.price || 0)}`
})
onUnload(() => { if (h5PollTimer) clearInterval(h5PollTimer) })

onLoad((val) => {
  routerVal.value = val || {}
  // #ifdef APP-PLUS
  paymentType.value = 'APP'
  paymentClient.value = 'APP'
  // #endif
  // #ifdef MP-WEIXIN
  paymentType.value = 'WECHAT_MP'
  paymentClient.value = 'MP'
  // #endif
  // #ifdef H5
  paymentType.value = 'H5'
  paymentClient.value = isWeiXin() ? 'JSAPI' : 'H5'
  // #endif
})

onBackPress((e) => {
  if (e.from == 'backbutton') {
    if (routerVal.value.paid_member_sn) {
      uni.redirectTo({ url: '/pages/mine/paidMemberRecords' })
    } else if (routerVal.value.recharge_sn) {
      uni.switchTab({ url: '/pages/tabbar/user/my' })
    } else {
      uni.navigateTo({ url: '/pages/order/myOrder?status=0' })
    }
    return true
  }
  return false
})

onMounted(() => {
  cashierData()
})

function hideLoadingIfNeeded() {
  if (store.state.isShowToast) uni.hideLoading()
}

/** 支付客户端返回只传递上下文，成功页查询服务端确认结果和金额。 */
function callback(paymentMethod: string) {
  if (orderType.value === 'PAID_MEMBER') {
    uni.redirectTo({ url: '/pages/mine/paidMember?payment_sn=' + encodeURIComponent(sn.value) })
    return
  }
  const goSuccess = () => {
    uni.redirectTo({
      url: paymentSuccessUrl({sn:sn.value,orderType:orderType.value,paymentMethod,orderPromotionType:cashierParams.value.orderPromotionType || ''}),
    })
  }
  goSuccess()
}

function cashierData() {
  const parms: Record<string, string> = {}

  if (routerVal.value.paid_member_sn) {
    sn.value = routerVal.value.paid_member_sn
    orderType.value = 'PAID_MEMBER'
  } else if (routerVal.value.recharge_sn) {
    sn.value = routerVal.value.recharge_sn
    orderType.value = 'RECHARGE'
  } else if (routerVal.value.trade_sn) {
    sn.value = routerVal.value.trade_sn
    orderType.value = 'TRADE'
  } else {
    sn.value = routerVal.value.order_sn
    orderType.value = 'ORDER'
  }
  parms.sn = sn.value
  parms.orderType = orderType.value
  parms.clientType = paymentType.value

  API_Trade.getCashierData(parms).then((res) => {
    if (res.data.success) {
      cashierParams.value = res.data.result

      let supportedMethods: string[] = Array.isArray(res.data.result.support)
        ? [...res.data.result.support]
        : []

      // 充值订单禁止使用余额支付，避免资金自循环
      if (routerVal.value.recharge_sn) {
        supportedMethods = supportedMethods.filter((item) => item !== 'WALLET')
      }

      // #ifdef MP-WEIXIN
      // 微信小程序不支持支付宝支付，需在通用过滤之后叠加过滤避免被覆盖
      supportedMethods = supportedMethods.filter((item) => item !== 'ALIPAY')
      // #endif

      // #ifdef H5
      const ua = window.navigator.userAgent.toLowerCase()
      if (/micromessenger/i.test(ua)) {
        supportedMethods = supportedMethods.filter((item) => item !== 'ALIPAY')
        if (orderType.value == 'RECHARGE') {
          supportedMethods = supportedMethods.filter((item) => item === 'WECHAT')
        }
      }
      // #endif

      payList.value = supportedMethods
      walletValue.value = res.data.result.walletValue
      // 默认选中首个可用支付方式；若余额不足则优先跳过余额支付
      const price = Number(res.data.result.price) || 0
      const wallet = Number(res.data.result.walletValue) || 0
      const defaultMethod =
        supportedMethods.find(
          (item) => !(item === 'WALLET' && price > 0 && wallet < price)
        ) ||
        supportedMethods[0] ||
        ''
      selectedPayMethod.value = defaultMethod
      const cancelAt = Number(res.data.result.autoCancel)
      autoCancelTime.value = cancelAt > 0 ? Math.max(cancelAt - Date.now(), 0) : 0
    } else if (res.data.code == 32000) {
      setTimeout(() => {
        uni.redirectTo({ url: '/pages/order/myOrder?status=0' })
      }, 500)
    }
  })
}

/**
 * 切换选中的支付方式，仅变更单选态不直接扣款
 * @param payment 支付方式编码（WECHAT / ALIPAY / WALLET）
 */
function selectPayMethod(payment: string) {
  selectedPayMethod.value = payment
}

/**
 * 点击底部确认支付按钮时校验选中项及余额并触发支付
 */
function handleConfirmPay() {
  if (!selectedPayMethod.value) {
    uni.showToast({ title: '请选择支付方式', icon: 'none' })
    return
  }
  if (selectedPayMethod.value === 'WALLET' && isWalletInsufficient.value) {
    uni.showToast({ title: '账户余额不足，请选择其他支付方式', icon: 'none' })
    return
  }
  awaitPay(selectedPayMethod.value)
}

function awaitPay(payment: string) {
  proxy.$u.throttle(() => {
    pay(payment)
  }, 2000)
}

function padTime(val: number) {
  return String(val != null ? val : 0).padStart(2, '0')
}

function onPayTimeout() {
  uni.showToast({ title: '支付超时，请重新下单', icon: 'none' })
  setTimeout(() => {
    uni.redirectTo({ url: '/pages/order/myOrder?status=0' })
  }, 1500)
}

function goPayError(message = '支付失败，如果您已支付，请勿反复支付') {
  if (orderType.value === 'PAID_MEMBER') {
    uni.showToast({ title: '支付未完成，请在购买记录中查看结果', icon: 'none' })
    uni.redirectTo({ url: '/pages/mine/paidMemberRecords' })
    return
  }
  const query = [`orderSn=${encodeURIComponent(sn.value)}`, `message=${encodeURIComponent(message)}`]
  uni.navigateTo({ url: `/pages/cart/payment/error?${query.join('&')}` })
}

async function pay(payment: string) {
  const params = {
    sn: sn.value,
    orderType: orderType.value,
    clientType: paymentType.value,
  }
  const paymentMethod = payment
  const client = paymentClient.value

  uni.showLoading({ title: '正在唤起支付...', mask: true })

  // #ifdef APP-PLUS
  await API_Trade.initiatePay(paymentMethod, client, params).then((signXml) => {
    hideLoadingIfNeeded()
    if (!signXml.data.success) {
      uni.showToast({ title: signXml.data.message, duration: 2000 })
      return
    }
    const payForm = signXml.data.result
    const provider = paymentMethod === 'WECHAT' ? 'wxpay' : 'alipay'
    if (paymentMethod === 'WALLET') {
      uni.showToast({ icon: 'none', title: '支付成功!' })
      callback(paymentMethod)
    } else {
      uni.requestPayment({
        provider,
        orderInfo: payForm || '',
        success: () => {
          uni.showToast({ icon: 'none', title: '支付成功!' })
          callback(paymentMethod)
        },
        fail: () => {
          goPayError()
        },
      })
    }
  })
  // #endif

  // #ifdef H5
  await API_Trade.initiatePay(paymentMethod, client, params).then((res) => {
    const response = res.data
    if (paymentMethod !== 'ALIPAY' && !response.success) {
      uni.showToast({ title: response.message, duration: 2000, icon: 'none' })
      return
    }
    if (paymentMethod === 'ALIPAY') {
      document.write(response)
    } else if (paymentMethod === 'WECHAT') {
      if (isWeiXin()) {
        WeixinJSBridge.invoke('getBrandWCPayRequest', response.result, (payRes: any) => {
          if (payRes.err_msg == 'get_brand_wcpay_request:ok') {
            uni.showToast({ icon: 'none', title: '支付成功!' })
            callback(paymentMethod)
          } else {
            goPayError()
          }
        })
        hideLoadingIfNeeded()
      } else {
        const paymentUrl = typeof response.result === 'string' && response.result.startsWith('http')
          ? response.result : JSON.parse(response.result).h5_url
        const returnPath = orderType.value === 'PAID_MEMBER'
          ? '/pages/mine/paidMember?payment_sn=' + encodeURIComponent(sn.value)
          : paymentSuccessUrl({sn:sn.value,orderType:orderType.value,paymentMethod,orderPromotionType:cashierParams.value.orderPromotionType || ''})
        const returnUrl = paymentReturnUrl(window.location.href, window.location.origin, returnPath)
        window.location.href = paymentUrl + (paymentUrl.includes('?') ? '&' : '?') + 'redirect_url=' + encodeURIComponent(returnUrl)
        const searchParams = { ...params, price: cashierParams.value }
        let attempts = 0
        if (h5PollTimer) clearInterval(h5PollTimer)
        h5PollTimer = setInterval(() => {
          if (++attempts > 100) { clearInterval(h5PollTimer); return }
          payCallback(searchParams).then((cbRes) => {
            if (cbRes.data.result) {
              clearInterval(h5PollTimer)
              callback(paymentMethod)
            }
          }).catch(() => {})
        }, 3000)
        hideLoadingIfNeeded()
      }
    } else if (paymentMethod === 'WALLET') {
      uni.showToast({ title: response.message, icon: 'none' })
      if (response.success) callback(paymentMethod)
    }
  })
  // #endif

  // #ifdef MP-WEIXIN
  await API_Trade.initiatePay(paymentMethod, client, params).then((res) => {
    const response = res.data.result
    if (!res.data.success) {
      uni.showModal({ content: res.data.message, showCancel: false })
      return
    }
    if (paymentMethod === 'WECHAT') {
      uni.requestPayment({
        provider: 'wxpay',
        appid: response.appid,
        timeStamp: response.timeStamp,
        nonceStr: response.nonceStr,
        package: response.package,
        signType: response.signType,
        paySign: response.paySign,
        success: () => {
          uni.showToast({ icon: 'none', title: '支付成功!' })
          callback(paymentMethod)
        },
        fail: () => {
          goPayError()
        },
      })
    } else {
      uni.showToast({ icon: 'none', title: '支付成功!' })
      callback(paymentMethod)
    }
  })
  // #endif
}

/**
 * 判断当前是否处于 H5 微信内置浏览器；非 H5 端直接返回 false，避免访问浏览器全局对象报错
 * @returns {boolean} 是否为微信内置浏览器
 */
function isWeiXin() {
  // #ifdef H5
  if (typeof window === 'undefined' || !window.navigator?.userAgent) return false
  const ua = window.navigator.userAgent.toLowerCase()
  return /micromessenger/i.test(ua)
  // #endif
  // #ifndef H5
  return false
  // #endif
}
</script>
<style scoped lang="scss">
.wrapper {
  min-height: 100vh;
  background: #f5f6f8;
  padding: 24rpx 24rpx calc(160rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.cashier-header {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 52rpx 32rpx 44rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.03);
}

.cashier-label {
  font-size: 26rpx;
  color: #86909c;
}

.cashier-amount {
  margin-top: 16rpx;
  display: inline-flex;
  align-items: baseline;
  color: var(--theme-primary, $main-color);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.cashier-amount__symbol {
  font-size: 36rpx;
  margin-right: 4rpx;
}

.cashier-amount__int {
  font-size: 68rpx;
  line-height: 1.1;
}

.cashier-amount__dec {
  font-size: 36rpx;
}

.cashier-countdown {
  margin-top: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
}

.cashier-countdown__label {
  font-size: 24rpx;
  color: #666666;
}

.countdown-box {
  display: inline-flex;
  align-items: center;
}

.countdown-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44rpx;
  height: 44rpx;
  padding: 0 8rpx;
  font-size: 26rpx;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--theme-primary, $main-color);
  background: var(--theme-primary-10, rgba(255, 60, 42, 0.1));
  border-radius: 8rpx;
  box-sizing: border-box;
}

.countdown-colon {
  margin: 0 6rpx;
  font-size: 26rpx;
  color: var(--theme-primary, $main-color);
  font-weight: 600;
}

.method-card {
  margin-top: 24rpx;
  background: #ffffff;
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.03);
}

.method-card__title {
  font-size: 26rpx;
  color: #86909c;
  padding: 28rpx 32rpx 16rpx;
}

.method_icon {
  flex-shrink: 0;
}

.method-left {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
}

.method-info {
  display: flex;
  flex-direction: column;
  padding-left: 22rpx;
  min-width: 0;
  flex: 1;
}

.method_name {
  font-size: 30rpx;
  font-weight: 500;
  color: #1f2329;
  line-height: 1.3;
}

.method-sub {
  margin-top: 6rpx;
  font-size: 24rpx;
  color: #86909c;
  line-height: 1.3;
}

.method-sub--warn {
  color: var(--theme-primary, $main-color);
}

.payItem {
  padding: 0 32rpx;
  border-top: 1rpx solid #f2f3f5;
  color: #333333;
}

.payItem-method {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 112rpx;
  padding-top: 24rpx;
  padding-bottom: 24rpx;
}

.payItem-method--disabled {
  opacity: 0.72;
}

.method-radio {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  border: 2rpx solid #c9cdd4;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-left: 20rpx;
  box-sizing: border-box;
}

.method-radio--checked {
  border-color: var(--theme-primary, $main-color);
  background: var(--theme-primary, $main-color);
}

.pay-footer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20rpx 32rpx calc(20rpx + constant(safe-area-inset-bottom));
  padding: 20rpx 32rpx calc(20rpx + env(safe-area-inset-bottom));
  background: #ffffff;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.05);
  z-index: 20;
}

.confirm-pay-btn {
  height: 88rpx;
  line-height: 88rpx;
  border-radius: 44rpx;
  text-align: center;
  font-size: 30rpx;
  font-weight: 600;
  color: #ffffff;
  background: linear-gradient(91deg, $light-color 1%, $aider-light-color 99%);
}

.confirm-pay-btn--disabled {
  background: #d0d4dc;
  color: #ffffff;
}
</style>
