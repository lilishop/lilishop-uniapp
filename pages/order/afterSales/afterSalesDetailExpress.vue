<template>
  <view class="express-page" :style="themeStyle">
    <!-- 售后商品卡片 -->
    <view class="card">
      <view class="service-provider" v-if="sku.storeName">
        本次售后服务将由
        <text class="seller-name">{{ sku.storeName }}</text>
        为您提供
      </view>
      <view class="goods-row" @click="gotoGoodsDetail(sku)">
        <view class="goods-thumb">
          <u-image
            border-radius="10rpx"
            width="132rpx"
            height="132rpx"
            mode="aspectFill"
            :src="displayImage"
          ></u-image>
        </view>
        <view class="goods-meta">
          <view class="goods-title u-line-2">{{ sku.name || sku.goodsName || '' }}</view>
          <view class="goods-bottom">
            <text class="goods-price">¥{{ unitPrice(displayPrice) }}</text>
            <text class="goods-qty">退货数量 {{ sku.num || 1 }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 物流表单卡片 -->
    <view class="card">
      <view class="section-title">填写物流信息</view>

      <view class="form-row">
        <text class="form-label">返回方式</text>
        <text class="form-value">快递至第三方卖家</text>
      </view>

      <view class="form-row" @click="openCompanyPicker">
        <text class="form-label">快递公司</text>
        <view class="form-select">
          <text :class="form.courierCompany ? 'form-value' : 'form-placeholder'">
            {{ form.courierCompany || '请选择快递公司' }}
          </text>
          <u-icon name="arrow-right" size="26rpx" color="#999999"></u-icon>
        </view>
      </view>

      <view class="form-row">
        <text class="form-label">快递单号</text>
        <view class="form-input-wrap">
          <u-input
            v-model="form.logisticsNo"
            border="none"
            input-align="right"
            placeholder="请输入快递单号"
          />
        </view>
      </view>

      <view class="form-row form-row--last" @click="timeshow = true">
        <text class="form-label">发货时间</text>
        <view class="form-select">
          <text :class="form.mDeliverTime ? 'form-value form-mono' : 'form-placeholder'">
            {{ form.mDeliverTime || '请选择发货时间' }}
          </text>
          <u-icon name="arrow-right" size="26rpx" color="#999999"></u-icon>
        </view>
      </view>
    </view>

    <!-- 底部固定提交栏 -->
    <view class="submit-bar">
      <view
        class="submit-btn"
        :class="{ 'submit-btn--disabled': isSubmitting }"
        @click="onSubmit"
      >
        {{ isSubmitting ? '提交中...' : '提交物流信息' }}
      </view>
    </view>

    <u-picker
      :show="companySelectShow"
      :columns="[companyList]"
      keyName="label"
      title="选择快递公司"
      @confirm="companySelectConfirm"
      @cancel="companySelectShow = false"
      @close="companySelectShow = false"
    />

    <u-calendar
      :show="timeshow"
      title="选择发货时间"
      mode="single"
      :minDate="minDeliverDate"
      :maxDate="maxDeliverDate"
      :defaultDate="form.mDeliverTime"
      :monthNum="4"
      :color="lightColor"
      :closeOnClickOverlay="true"
      @confirm="onTimeConfirm"
      @close="timeshow = false"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { unitPrice, parseGoodsImageUrl } from '@/utils/filters.js'
import { getLogistics } from '@/api/address.js'
import { fillShipInfo } from '@/api/after-sale.js'
import { safeHideLoading } from '@/utils/loadingGuard.js'
import storage from '@/utils/storage'
import { getThemeStyle } from '@/utils/theme'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const lightColor = computed(() => store.getters.lightColor || '#ff3c2a')

const maxDeliverDate = formatDateOffset(0)
const minDeliverDate = formatDateOffset(-90)

const companySelectShow = ref(false)
const companyList = ref<any[]>([])
const timeshow = ref(false)
const isSubmitting = ref(false)
const form = reactive({
  courierCompany: '',
  logisticsId: '',
  logisticsNo: '',
  mDeliverTime: maxDeliverDate,
})
const serviceDetail = reactive<{ sn: string }>({ sn: '' })
const sku = ref<any>({})

const displayImage = computed(() =>
  parseGoodsImageUrl(sku.value?.image || sku.value?.goodsImage || sku.value?.thumbnail || '')
)

const displayPrice = computed(() => {
  const s = sku.value || {}
  const candidates = [s.applyRefundPrice, s.flowPrice, s.goodsPrice, s.price]
  for (const val of candidates) {
    if (val !== null && val !== undefined && val !== '') {
      return val
    }
  }
  return 0
})

onLoad((options) => {
  sku.value = storage.getAfterSaleData() || {}
  uni.setNavigationBarTitle({ title: '填写退货物流' })
  serviceDetail.sn = options?.serviceSn || sku.value?.serviceSn || sku.value?.sn || ''
  fetchLogisticsList()
})

/** 按天数偏移生成 yyyy-MM-dd 日期字符串（用于允许选择今天及过去90天内的发货日期） */
function formatDateOffset(daysOffset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysOffset)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 打开快递公司选择器 */
function openCompanyPicker() {
  if (!companyList.value.length) {
    uni.showToast({ title: '暂无可选快递公司', icon: 'none' })
    return
  }
  companySelectShow.value = true
}

/** 确认选中的快递公司（兼容 u-picker 回调数据结构） */
function companySelectConfirm(e: any) {
  const selected = e?.value?.[0] || e?.[0]
  if (selected) {
    form.logisticsId = selected.value
    form.courierCompany = selected.label
  }
  companySelectShow.value = false
}

/** 拉取可选快递公司列表 */
function fetchLogisticsList() {
  getLogistics().then((res) => {
    if (res?.data?.success && Array.isArray(res.data.result)) {
      companyList.value = res.data.result.map((item: any) => ({
        value: item.id,
        label: item.name,
      }))
    }
  })
}

/** 确认发货日期 */
function onTimeConfirm(e: string[] | { date?: string } | string) {
  const first = Array.isArray(e) ? e[0] : e
  form.mDeliverTime = typeof first === 'string' ? first : (first?.date || '')
  timeshow.value = false
}

/** 校验并提交买家退货物流信息，防止重复提交 */
function onSubmit() {
  if (isSubmitting.value) return
  if (!form.logisticsId) {
    uni.showToast({ title: '请选择快递公司', icon: 'none' })
    return
  }
  const trimmedNo = String(form.logisticsNo || '').trim()
  if (!trimmedNo) {
    uni.showToast({ title: '请输入快递单号', icon: 'none' })
    return
  }
  if (!form.mDeliverTime) {
    uni.showToast({ title: '请选择发货时间', icon: 'none' })
    return
  }

  isSubmitting.value = true
  uni.showLoading({ title: '提交中', mask: true })
  fillShipInfo(serviceDetail.sn, {
    logisticsId: form.logisticsId,
    logisticsNo: trimmedNo,
    mDeliverTime: form.mDeliverTime,
  })
    .then((res) => {
      safeHideLoading()
      if (res?.data?.success) {
        uni.showToast({ title: '物流信息提交成功', icon: 'success', duration: 1500 })
        setTimeout(() => {
          const pages = getCurrentPages()
          if (pages.length > 1) {
            uni.navigateBack()
          } else {
            uni.redirectTo({ url: '/pages/order/myOrder?status=5' })
          }
        }, 800)
      } else {
        isSubmitting.value = false
        uni.showToast({ title: res?.data?.message || '提交失败，请重试', icon: 'none' })
      }
    })
    .catch((err: any) => {
      safeHideLoading()
      isSubmitting.value = false
      uni.showToast({ title: err?.data?.message || err?.message || '提交失败，请稍后重试', icon: 'none' })
    })
}

/** 跳转商品详情页 */
function gotoGoodsDetail(item: any) {
  if (!item?.goodsId) return
  const skuQuery = item.skuId ? `id=${item.skuId}&` : ''
  uni.navigateTo({
    url: `/pages/product/goods?${skuQuery}goodsId=${item.goodsId}`,
  })
}
</script>

<style lang="scss" scoped>
page {
  background: #f6f6f6;
}

.express-page {
  min-height: 100vh;
  background: #f6f6f6;
  padding: 20rpx 24rpx calc(156rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.card {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.service-provider {
  font-size: 22rpx;
  color: #999999;
  padding-bottom: 16rpx;
  margin-bottom: 18rpx;
  border-bottom: 1rpx solid #f3f3f3;
}

.seller-name {
  color: var(--main-color, #ff3c2a);
  margin: 0 6rpx;
}

.goods-row {
  display: flex;
  align-items: flex-start;
}

.goods-thumb {
  width: 132rpx;
  height: 132rpx;
  flex-shrink: 0;
  border-radius: 10rpx;
  overflow: hidden;
  background-color: #f7f7f7;
}

.goods-meta {
  flex: 1;
  min-width: 0;
  padding-left: 22rpx;
  min-height: 132rpx;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.goods-title {
  font-size: 26rpx;
  line-height: 38rpx;
  color: #222222;
}

.goods-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12rpx;
}

.goods-price {
  font-size: 28rpx;
  font-weight: 600;
  color: var(--main-color, #ff3c2a);
  font-variant-numeric: tabular-nums;
}

.goods-qty {
  font-size: 24rpx;
  color: #999999;
}

.section-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #222222;
  padding-bottom: 16rpx;
  border-bottom: 1rpx solid #f3f3f3;
}

.form-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 88rpx;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
  box-sizing: border-box;
}

.form-row--last {
  border-bottom: none;
  padding-bottom: 0;
}

.form-label {
  width: 160rpx;
  flex-shrink: 0;
  font-size: 26rpx;
  color: #333333;
}

.form-value {
  font-size: 26rpx;
  color: #222222;
}

.form-mono {
  font-variant-numeric: tabular-nums;
}

.form-placeholder {
  font-size: 26rpx;
  color: #bbbbbb;
}

.form-select {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8rpx;
}

.form-input-wrap {
  flex: 1;
  min-width: 0;
}

.submit-bar {
  position: fixed;
  z-index: 99;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ffffff;
  border-top: 1rpx solid #f0f0f0;
  padding: 16rpx 32rpx calc(16rpx + constant(safe-area-inset-bottom));
  padding: 16rpx 32rpx calc(16rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.submit-btn {
  width: 100%;
  height: 84rpx;
  line-height: 84rpx;
  text-align: center;
  border-radius: 999rpx;
  background-color: var(--main-color, #ff3c2a);
  color: #ffffff;
  font-size: 30rpx;
  font-weight: 600;
}

.submit-btn--disabled {
  opacity: 0.6;
}
</style>
