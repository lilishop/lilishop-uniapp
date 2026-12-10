<template>
  <view class="complain-page" :style="themeStyle">
    <!-- 售后商品卡片 -->
    <view class="card seller-card">
      <view class="seller-head">
        <view class="seller-name">{{ order.storeName || '' }}</view>
        <view class="status-tag" v-if="statusText">{{ statusText }}</view>
      </view>
      <view class="order-sn">售后单号 {{ sn }}</view>
      <template v-for="(sku, index) in orderGoodsList" :key="index">
        <view class="goods-row" v-if="sku.skuId == skuId">
          <view class="goods-thumb">
            <u-image border-radius="10rpx" width="132rpx" height="132rpx" mode="aspectFill" :src="sku.goodsImage"></u-image>
          </view>
          <view class="goods-meta">
            <view class="goods-title u-line-2">{{ sku.goodsName }}</view>
            <view class="goods-bottom">
              <text class="goods-price">¥{{ unitPrice(sku.applyRefundPrice) }}</text>
              <text class="goods-qty">x{{ sku.num }}</text>
            </view>
          </view>
        </view>
      </template>
    </view>

    <!-- 投诉主题选择器 -->
    <u-picker
      v-model:show="complainShow"
      :columns="[complainList]"
      keyName="label"
      title="选择投诉主题"
      @confirm="confirmComplain"
      @cancel="complainShow = false"
      @close="complainShow = false"
    />

    <!-- 投诉表单卡片 -->
    <view class="card form-card">
      <view class="topic-row" @click="complainShow = true">
        <text class="field-label">投诉主题</text>
        <view class="topic-value">
          <text :class="complainTopic ? 'topic-text' : 'topic-placeholder'">
            {{ complainTopic || '请选择投诉主题' }}
          </text>
          <u-icon name="arrow-right" size="26rpx" color="#999999"></u-icon>
        </view>
      </view>

      <view class="field-block">
        <view class="field-label field-label--block">投诉内容</view>
        <view class="textarea-wrap">
          <u-textarea
            v-model="complainValue"
            :maxlength="255"
            count
            height="180rpx"
            border="none"
            placeholder="请说明您对售后处理的异议"
          />
        </view>
      </view>

      <view class="field-block field-block--last">
        <view class="upload-head">
          <text class="field-label">投诉凭证</text>
          <text class="upload-tip">选填，最多5张</text>
        </view>
        <view class="upload-wrap">
          <u-upload
            :file-list="uploadFileList"
            :auto-upload="false"
            width="148rpx"
            height="148rpx"
            @afterRead="onUploadAfterRead"
            @delete="onUploadDelete"
            :max-count="5"
          ></u-upload>
        </view>
      </view>
    </view>

    <!-- 底部固定提交栏 -->
    <view class="submit-bar">
      <view
        class="submit-btn"
        :class="{ 'submit-btn--disabled': !ready || submitting }"
        @click="handleSubmit"
      >
        {{ submitting ? '提交中...' : '提交投诉' }}
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { getComplainReason, addComplain, getServiceDetail } from '@/api/after-sale.js'
import { handleUploadAfterRead, getUploadedUrls } from '@/utils/uploadHelper.js'
import { unitPrice } from '@/utils/filters.js'
import { getThemeStyle } from '@/utils/theme'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))

const uploadFileList = ref<any[]>([])
const complainValue = ref('')
const complainShow = ref(false)
const complainTopic = ref('')
const complainList = ref<any[]>([])
const images = ref<string[]>([])
const order = ref<Record<string, any>>({})
const orderGoodsList = ref<any[]>([])
const sn = ref('')
const skuId = ref('')
const ready = ref(false)
const submitting = ref(false)

const statusText = computed(() => {
  if (order.value.serviceStatus === 'REFUSE') return '商家拒绝售后'
  if (order.value.serviceStatus === 'SELLER_TERMINATION') return '商家终止售后'
  return ''
})

onLoad((option) => {
  uni.setNavigationBarTitle({ title: '售后投诉' })
  sn.value = option?.afterSaleSn || ''
  loadData(sn.value)
  getReasion()
})

/** 处理投诉凭证上传并同步图片列表 */
function onUploadAfterRead(event: any) {
  handleUploadAfterRead(event, uploadFileList.value, (urls) => {
    images.value = urls
  })
}

/** 删除已选择的投诉凭证并同步图片列表 */
function onUploadDelete(event: any) {
  if (typeof event?.index === 'number') {
    uploadFileList.value.splice(event.index, 1)
    images.value = getUploadedUrls(uploadFileList.value)
  }
}

/** 售后资格和重复投诉最终由后端核验，提交期间阻止重复点击。 */
async function handleSubmit() {
  if (!ready.value || submitting.value) return
  if (uploadFileList.value.some((item) => item.status === 'uploading')) {
    uni.showToast({ title: '凭证图片正在上传中，请稍候', icon: 'none' })
    return
  }
  if (!complainTopic.value || !complainValue.value.trim()) {
    uni.showToast({ title: '请选择投诉主题并填写投诉内容', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    const res = await addComplain({
      afterSaleSn: sn.value,
      complainTopic: complainTopic.value,
      content: complainValue.value.trim(),
      images: getUploadedUrls(uploadFileList.value).join(','),
    })
    if (res.data.success) {
      uni.redirectTo({ url: '/pages/order/complain/complainInfo?id=' + res.data.result.id })
    }
  } finally {
    submitting.value = false
  }
}

function getReasion() {
  getComplainReason().then((res) => {
    if (res.data.result.length >= 1) {
      res.data.result.forEach((item: any) => {
        complainList.value.push({
          value: item.reason,
          label: item.reason,
        })
      })
      complainTopic.value = res.data.result[0].reason
    }
  })
}

/** 加载售后详情快照；旧订单链接及失效售后均不允许提交。 */
async function loadData(afterSaleSn: string) {
  ready.value = false
  if (!afterSaleSn) {
    uni.showToast({ title: '请从售后详情发起投诉', icon: 'none' })
    return
  }
  try {
    const res = await getServiceDetail(afterSaleSn)
    if (!res.data.success || !res.data.result) return
    const result = res.data.result
    order.value = result
    orderGoodsList.value = [result]
    skuId.value = result.skuId
    ready.value = ['REFUSE', 'SELLER_TERMINATION'].includes(result.serviceStatus)
    if (!ready.value) uni.showToast({ title: '仅支持投诉商家拒绝或终止的售后单', icon: 'none' })
  } catch {
    uni.showToast({ title: '售后详情加载失败，请返回重试', icon: 'none' })
  }
}

/** 确认当前主题后关闭选择器，取消不修改已选主题。 */
function confirmComplain(e: { value: Array<{ label: string }> }) {
  if (e.value?.[0]) complainTopic.value = e.value[0].label
  complainShow.value = false
}
</script>

<style lang="scss" scoped>
page {
  background: #f6f6f6;
}

.complain-page {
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

.seller-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.seller-name {
  font-size: 28rpx;
  font-weight: 600;
  color: #222222;
}

.status-tag {
  font-size: 22rpx;
  color: var(--main-color, #ff3c2a);
  background-color: #fff1f0;
  padding: 4rpx 14rpx;
  border-radius: 999rpx;
  flex-shrink: 0;
}

.order-sn {
  margin-top: 10rpx;
  padding-bottom: 18rpx;
  border-bottom: 1rpx solid #f3f3f3;
  font-size: 22rpx;
  color: #999999;
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}

.goods-row {
  margin-top: 20rpx;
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
  font-variant-numeric: tabular-nums;
}

.topic-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 22rpx;
  border-bottom: 1rpx solid #f3f3f3;
}

.field-label {
  font-size: 28rpx;
  font-weight: 600;
  color: #222222;
  flex-shrink: 0;
}

.field-label--block {
  margin-bottom: 16rpx;
}

.topic-value {
  display: flex;
  align-items: center;
  gap: 8rpx;
  min-width: 0;
}

.topic-text {
  font-size: 26rpx;
  color: #333333;
}

.topic-placeholder {
  font-size: 26rpx;
  color: #bbbbbb;
}

.field-block {
  padding: 22rpx 0;
  border-bottom: 1rpx solid #f3f3f3;
}

.field-block--last {
  padding-bottom: 0;
  border-bottom: none;
}

.textarea-wrap {
  padding: 8rpx 12rpx;
  border-radius: 12rpx;
  background-color: #f8f8f8;
}

:deep(.u-textarea) {
  background-color: transparent !important;
  padding: 10rpx 8rpx !important;
}

:deep(.u-textarea__count) {
  background-color: transparent !important;
}

.upload-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.upload-tip {
  font-size: 22rpx;
  color: #999999;
}

.upload-wrap {
  display: flex;
  flex-wrap: wrap;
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
  opacity: 0.55;
}
</style>
