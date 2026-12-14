<template>
  <view :style="themeStyle" class="page">
    <view class="form-card">
      <view class="field-label">提现类型</view>
      <view class="readonly-value">{{ typeLabel }}</view>
    </view>

    <view class="form-card">
      <view class="field-label">提现金额</view>
      <view class="amount-main">
        <view class="amount-left">
          <text class="currency">¥</text>
          <u-input
            v-model="price"
            type="digit"
            border="none"
            placeholder="请输入提现金额"
            input-align="left"
            class="amount-input"
          />
        </view>
        <view class="amount-extra">
          <text class="all-btn" @click="handleAll">全部</text>
          <text class="balance-tip">可提现余额 {{ unitPrice(walletNum) }} 元</text>
        </view>
      </view>
      <view class="tips">{{ amountLimitTip }}</view>
    </view>

    <template v-if="type === 'ALI'">
      <view class="form-card">
        <view class="field-row">
          <text class="field-label">真实姓名</text>
          <u-input
            v-model="realName"
            border="none"
            input-align="right"
            placeholder="请输入真实姓名"
            class="field-input"
          />
        </view>
      </view>
      <view class="form-card">
        <view class="field-row">
          <text class="field-label">第三方登录账号</text>
          <u-input
            v-model="connectNumber"
            border="none"
            input-align="right"
            placeholder="请输入支付宝账号"
            class="field-input"
          />
        </view>
      </view>
    </template>

    <view class="submit" :class="{ 'is-disabled': submitting }" @click="cashd">
      {{ submitting ? '提交中...' : '立即提现' }}
    </view>

    <!-- 提现规则说明（完整公示额度、次数、时间、到账与手续费，满足微信小程序审核要求） -->
    <view class="rule-card">
      <view class="rule-title">
        <text class="rule-icon"></text>
        <text>提现规则说明</text>
      </view>
      <view class="rule-content">
        <text class="rule-text">{{ displayRule }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getUserWallet, withdrawalApply, withdrawalSettingVO } from '@/api/members'
import { unitPrice } from '@/utils/filters.js'
import { useStore } from '@/store'
import { getThemeStyle } from '@/utils/theme'

const MAX_SINGLE_WITHDRAW = 9999
const MONEY_REG = /^(0\.(0[1-9]|[1-9]\d?)|[1-9]\d*(\.\d{1,2})?)$/
const PLACEHOLDER_RULES = new Set(['我是提现说明', '提现说明', '暂无', '暂无说明'])

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))

const price = ref('')
const walletNum = ref(0)
const minPrice = ref(0)
const fee = ref(0)
const type = ref('')
const connectNumber = ref('')
const realName = ref('')
const withdrawRule = ref('')
const submitting = ref(false)
let loadSeq = 0

/** 提现渠道展示名称 */
const typeLabel = computed(() => {
  if (type.value === 'ALI') return '支付宝'
  if (type.value) return '微信零钱'
  return '--'
})

/** 金额输入框下方额度提示：后台配置为 0 时明确告知不设提现门槛 */
const amountLimitTip = computed(() => {
  if (minPrice.value > 0) {
    return `单笔最低提现 ${formatMoneyBrief(minPrice.value)} 元，单笔最高 ${MAX_SINGLE_WITHDRAW} 元`
  }
  return `不设最低提现门槛（0.01 元起可提现），单笔最高 ${MAX_SINGLE_WITHDRAW} 元`
})

/** 标准提现规则默认文案（覆盖可提现额度、每日次数、提现时间、到账时间与手续费） */
const defaultRule = computed(() => {
  const minText =
    minPrice.value > 0
      ? `单笔最低提现金额为 ${formatMoneyBrief(minPrice.value)} 元`
      : '不设最低提现门槛，0.01 元起即可随时提现'
  const channelText = type.value === 'ALI' ? '支付宝账户' : '微信零钱账户'
  const feeText =
    fee.value > 0
      ? `每笔提现收取 ${formatMoneyBrief(fee.value)} 元手续费`
      : '平台提现免收手续费'
  return `1. 可提现额度：${minText}，单笔最高提现 ${MAX_SINGLE_WITHDRAW} 元，且不超过当前可用余额；
2. 每日提现次数：每个用户每日最多可申请提现 5 次，单日累计限额以${channelText}官方限额为准；
3. 提现时间：支持全天 24 小时随时发起提现申请；
4. 到账时间：提交申请后由平台审核处理，审核通过后自动转账至您的${channelText}，通常实时到账，最迟 1~3 个工作日内到账；
5. 手续费说明：${feeText}；
6. 异常处理：如提现未通过审核或打款失败，冻结金额将自动原路退回账户余额；如有疑问请联系在线客服协助处理。`
})

/** 过滤后台演示占位文本（如「我是提现说明」），确保页面始终展示完整清晰的提现规则 */
const displayRule = computed(() => {
  const raw = String(withdrawRule.value || '').trim()
  if (!raw || PLACEHOLDER_RULES.has(raw) || raw.length < 20) {
    return defaultRule.value
  }
  return raw
})

/**
 * 格式化金额展示（整数省略 .00，小数保留两位以内）
 * @param val 金额数值
 * @returns 格式化字符串
 */
function formatMoneyBrief(val: number): string {
  const num = Number(val)
  if (!Number.isFinite(num) || num <= 0) return '0'
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '')
}

/**
 * 刷新账户可用余额与平台提现规则配置（带请求序号防串数据）
 */
async function loadWithdrawData() {
  const seq = ++loadSeq
  try {
    const [walletRes, settingRes] = await Promise.all([
      getUserWallet(),
      withdrawalSettingVO(),
    ])
    if (seq !== loadSeq) return
    if (walletRes?.data?.success && walletRes.data.result) {
      walletNum.value = Number(walletRes.data.result.memberWallet) || 0
    }
    if (settingRes?.data?.success && settingRes.data.result) {
      const cfg = settingRes.data.result
      minPrice.value = Number(cfg.minPrice) > 0 ? Number(cfg.minPrice) : 0
      fee.value = Number(cfg.fee) > 0 ? Number(cfg.fee) : 0
      type.value = cfg.type || ''
      withdrawRule.value = cfg.withdrawRule || ''
    }
  } catch {
    // 网络或登录异常由请求层统一提示
  }
}

onShow(() => {
  loadWithdrawData()
})

/**
 * 校验金额精度、额度范围及渠道必填项并提交提现申请
 * 支持 0.01 元起的小数金额提现；微信渠道同时传空串 realName/connectNumber 以满足后端参数签名
 */
function cashd() {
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
  if (minPrice.value > 0 && amount < minPrice.value) {
    uni.showToast({
      title: `最低提现金额为 ${formatMoneyBrief(minPrice.value)} 元`,
      duration: 2000,
      icon: 'none',
    })
    return
  }
  if (amount > Number(walletNum.value || 0)) {
    uni.showToast({ title: '提现金额不能大于可提现余额', duration: 2000, icon: 'none' })
    return
  }

  const trimmedRealName = String(realName.value || '').trim()
  const trimmedAccount = String(connectNumber.value || '').trim()
  if (type.value === 'ALI' && (!trimmedAccount || !trimmedRealName)) {
    uni.showToast({
      title: '请输入真实姓名和支付宝账号',
      duration: 2000,
      icon: 'none',
    })
    return
  }

  const params: Record<string, any> = {
    price: raw,
    realName: type.value === 'ALI' ? trimmedRealName : '',
    connectNumber: type.value === 'ALI' ? trimmedAccount : '',
  }

  submitting.value = true
  withdrawalApply(params)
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

/**
 * 一键填入当前全部可提现余额（受单笔上限约束）
 */
function handleAll() {
  const available = Number(walletNum.value || 0)
  if (!(available > 0)) {
    uni.showToast({ title: '当前暂无可提现余额', duration: 2000, icon: 'none' })
    return
  }
  const capped = Math.min(available, MAX_SINGLE_WITHDRAW)
  price.value = capped.toFixed(2).replace(/\.?0+$/, '')
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 24rpx 24rpx calc(48rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.form-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
}

.field-label {
  font-size: 30rpx;
  color: #333;
  font-weight: 500;
}

.readonly-value {
  margin-top: 20rpx;
  font-size: 32rpx;
  color: #666;
}

.amount-main {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  justify-content: space-between;
  margin-top: 20rpx;
  padding-bottom: 16rpx;
  border-bottom: 1px solid #f0f0f0;
}

.amount-left {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: row;
  align-items: center;
}

.currency {
  flex-shrink: 0;
  margin-right: 12rpx;
  font-size: 56rpx;
  font-weight: 600;
  line-height: 1;
  color: #333;
}

.amount-input {
  flex: 1;
  min-width: 0;
}

.amount-extra {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-left: 24rpx;
  padding-top: 8rpx;
}

.all-btn {
  font-size: 28rpx;
  color: $main-color;
  line-height: 1.4;
}

.balance-tip {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #999;
  line-height: 1.4;
  white-space: nowrap;
}

.tips {
  margin-top: 20rpx;
  font-size: 24rpx;
  color: #666;
  line-height: 1.5;
}

.field-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.field-input {
  flex: 1;
  min-width: 0;
  margin-left: 24rpx;
}

:deep(.amount-input .u-input),
:deep(.field-input .u-input) {
  padding: 0 !important;
}

:deep(.amount-input .u-input__content),
:deep(.field-input .u-input__content) {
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

:deep(.field-input .u-input__content__field-wrapper__field) {
  font-size: 28rpx !important;
  color: #666 !important;
}

.submit {
  margin-top: 48rpx;
  height: 88rpx;
  line-height: 88rpx;
  background: $light-color;
  color: #fff;
  border-radius: 44rpx;
  text-align: center;
  font-size: 32rpx;
  font-weight: 500;

  &.is-disabled {
    opacity: 0.65;
  }
}

.rule-card {
  margin-top: 36rpx;
  padding: 28rpx 32rpx;
  background: #fff;
  border-radius: 16rpx;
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
    background: $main-color;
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
