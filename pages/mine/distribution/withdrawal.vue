<template>
  <view class="wrapper" :style="themeStyle">
    <view v-if="!pageReady" class="state-wrap">
      <text class="state-text">加载中...</text>
    </view>
    <template v-else>
      <view class="feedBack-box">
        <view class="box-title">提现金额</view>
        <view class="amount-row">
          <text class="currency">¥</text>
          <u-input
            v-model="price"
            type="digit"
            border="none"
            placeholder="请输入提现金额"
            class="amount-input"
          />
        </view>
        <view class="amount-extra">
          <view class="all-btn" @click="fillAllAmount">全部</view>
          <view class="balance-tip">
            可提现金额
            <text class="balance-value">{{ unitPrice(distributionData.canRebate) }}</text>
            元
          </view>
        </view>
        <view class="limit-tip">不设最低提现门槛（0.01 元起可提现），单笔最高 9,999 元</view>
      </view>

      <view class="submit" :class="{ 'is-disabled': submitting }" @click="submitWithdraw">
        {{ submitting ? '提交中...' : '立即提现' }}
      </view>

      <!-- 分销佣金提现规则说明（满足微信小程序审核要求） -->
      <view class="rule-card">
        <view class="rule-title">
          <text class="rule-icon"></text>
          <text>提现规则说明</text>
        </view>
        <view class="rule-content">
          <text class="rule-text">{{ DISTRIBUTION_WITHDRAW_RULE }}</text>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { cash } from '@/api/distribution'
import { assertActiveDistributor } from '@/utils/distributionStatus'
import { unitPrice } from '@/utils/filters.js'
import { getThemeStyle } from '@/utils/theme'

const MAX_SINGLE_WITHDRAW = 9999
const MONEY_REG = /^(0\.(0[1-9]|[1-9]\d?)|[1-9]\d*(\.\d{1,2})?)$/

const DISTRIBUTION_WITHDRAW_RULE = `1. 可提现额度：不设最低提现门槛，0.01 元起即可随时提现，单笔最高提现 ${MAX_SINGLE_WITHDRAW} 元，且不超过当前可提现佣金；
2. 每日提现次数：每个分销员每日最多可申请提现 5 次；
3. 提现时间：支持全天 24 小时随时发起提现申请；
4. 到账时间：提交申请后由平台审核处理，审核通过后预计 1~3 个工作日内发放至您绑定的收款账户；
5. 手续费说明：分销佣金提现免收手续费；
6. 异常处理：如提现未通过审核，冻结佣金将自动退回可提现余额；如有疑问请联系在线客服协助处理。`

const store = useStore()

const themeStyle = computed(() => getThemeStyle(store.state.theme))
const price = ref('')
const pageReady = ref(false)
const submitting = ref(false)
const distributionData = ref<Record<string, any>>({})

onShow(() => {
  fetchDistributionInfo()
})

/** 加载分销员状态与当前可提现佣金余额 */
function fetchDistributionInfo() {
  assertActiveDistributor().then((result) => {
    if (!result) {
      return
    }
    distributionData.value = result
    pageReady.value = true
  })
}

/** 校验提现金额精度与余额边界并提交分销佣金提现申请 */
function submitWithdraw() {
  if (submitting.value) return
  const raw = String(price.value ?? '').trim()
  if (!MONEY_REG.test(raw)) {
    uni.showToast({ title: '请输入正确金额（最多两位小数）', duration: 2000, icon: 'none' })
    return
  }
  const amount = Number(raw)
  if (amount > MAX_SINGLE_WITHDRAW) {
    uni.showToast({ title: `单笔最高提现金额为 ${MAX_SINGLE_WITHDRAW} 元`, duration: 2000, icon: 'none' })
    return
  }
  const available = Number(distributionData.value.canRebate || 0)
  if (amount > available) {
    uni.showToast({ title: '提现金额不能大于可提现金额', duration: 2000, icon: 'none' })
    return
  }

  submitting.value = true
  cash({ price: raw })
    .then((res) => {
      if (res?.data?.success) {
        uni.showToast({ title: '提现申请已提交', duration: 2000, icon: 'none' })
        setTimeout(() => {
          uni.navigateBack({ delta: 1 })
        }, 1000)
      }
    })
    .finally(() => {
      submitting.value = false
    })
}

/** 一键填入当前全部可提现佣金（受单笔上限约束） */
function fillAllAmount() {
  const available = Number(distributionData.value.canRebate || 0)
  if (!(available > 0)) {
    uni.showToast({ title: '当前暂无可提现金额', duration: 2000, icon: 'none' })
    return
  }
  const capped = Math.min(available, MAX_SINGLE_WITHDRAW)
  price.value = capped.toFixed(2).replace(/\.?0+$/, '')
}
</script>

<style lang="scss">
page {
  background: #f8f8f8;
}
</style>

<style lang="scss" scoped>
@import '@/pages/passport/entry/seller/entry-form.scss';

.wrapper {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 20rpx 24rpx calc(48rpx + env(safe-area-inset-bottom));
  background: #f8f8f8;
}

.state-wrap {
  padding: 120rpx 0;
  text-align: center;
}

.state-text {
  color: #999;
  font-size: 26rpx;
}

.feedBack-box {
  background: #fff;
  border-radius: 20rpx;
  padding: 32rpx;
}

.box-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  line-height: 1.4;
}

.amount-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-top: 24rpx;
  padding: 16rpx 24rpx;
  background: #fafafa;
  border-radius: 12rpx;
}

.currency {
  flex-shrink: 0;
  margin-right: 16rpx;
  font-size: 56rpx;
  font-weight: 600;
  line-height: 1;
  color: #333;
}

.amount-input {
  flex: 1;
  min-width: 0;
}

:deep(.amount-input .u-input) {
  padding: 0 !important;
}

:deep(.amount-input .u-input__content) {
  background: transparent !important;
}

:deep(.amount-input .u-input__content__field-wrapper__field) {
  height: 72rpx !important;
  min-height: 72rpx !important;
  font-size: 56rpx !important;
  font-weight: 600 !important;
  color: #333 !important;
}

:deep(.amount-input .u-input__content__field-wrapper__field--placeholder) {
  font-size: 32rpx !important;
  font-weight: 400 !important;
  color: #767676 !important;
}

.amount-extra {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 24rpx;
}

.all-btn {
  font-size: 28rpx;
  color: var(--theme-light, #ff6b35);
}

.balance-tip {
  font-size: 24rpx;
  color: #999;
}

.balance-value {
  margin: 0 4rpx;
  color: #333;
}

.limit-tip {
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1px solid #f0f0f0;
  font-size: 24rpx;
  color: #666;
  line-height: 1.5;
}

.submit {
  @include seller-entry-submit;

  &.is-disabled {
    opacity: 0.65;
  }
}

.rule-card {
  margin-top: 36rpx;
  padding: 28rpx 32rpx;
  background: #fff;
  border-radius: 20rpx;
}

.rule-title {
  display: flex;
  flex-direction: row;
  align-items: center;
  font-size: 28rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 16rpx;

  .rule-icon {
    width: 6rpx;
    height: 26rpx;
    background: var(--theme-light, #ff6b35);
    border-radius: 4rpx;
    margin-right: 12rpx;
  }
}

.rule-content {
  .rule-text {
    font-size: 24rpx;
    color: #666;
    line-height: 1.85;
    white-space: pre-wrap;
    word-break: break-word;
  }
}
</style>
