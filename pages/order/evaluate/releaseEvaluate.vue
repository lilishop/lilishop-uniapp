<template>
  <view class="evaluate-page" :style="themeStyle">
    <!-- 评价商品信息卡片 -->
    <view class="card goods-card">
      <view class="goods-thumb">
        <u-image border-radius="12rpx" width="132rpx" height="132rpx" :src="sku.image" />
      </view>
      <view class="goods-info">
        <view class="goods-title u-line-2">{{ sku.name }}</view>
        <view class="goods-meta">
          <text class="goods-spec-pill" v-if="formatSkuSpecs(sku.specs)">
            {{ formatSkuSpecs(sku.specs) }}
          </text>
          <text class="goods-qty" v-if="sku.num">x{{ sku.num }}</text>
        </view>
      </view>
    </view>

    <!-- 商品评价与晒图卡片 -->
    <view class="card">
      <view class="grade-row">
        <view class="grade-header">
          <view class="section-title">商品评价</view>
          <view class="section-subtitle">满意请打好评哦</view>
        </view>
        <view class="rate-view">
          <view
            class="rate-btn"
            :class="{ 'rate-btn--active': form.grade === item.value }"
            v-for="item in gradeOptions"
            :key="item.value"
            @click="onGrade(item.value)"
          >
            <u-icon
              name="heart-fill"
              size="34rpx"
              :color="form.grade === item.value ? item.activeColor : '#CCCCCC'"
            ></u-icon>
            <text
              class="rate-btn-text"
              :style="{ color: form.grade === item.value ? item.activeColor : '#666666' }"
            >{{ item.label }}</text>
          </view>
        </view>
      </view>

      <view class="textarea-box">
        <textarea
          v-model="form.content"
          class="evaluate-textarea"
          :maxlength="maxlength"
          :placeholder="placeholder"
          placeholder-style="font-size:26rpx;color:#BBBBBB;"
        />
        <view class="input-num">
          <text>{{ form.content.length }}/{{ maxlength }}</text>
        </view>
      </view>

      <view class="upload-section">
        <view class="upload-header">
          <text class="upload-title">晒图评价</text>
          <text class="upload-tip">选填，最多5张</text>
        </view>
        <view class="images-view">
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

    <!-- 店铺评分卡片 -->
    <view class="card store-rate-card">
      <view class="section-title store-rate-header">店铺评分</view>
      <view class="seller-rate-view">
        <view class="rate-title">描述相符</view>
        <view class="rate-stars">
          <u-rate
            :count="5"
            gutter="10rpx"
            active-color="#FFC71C"
            inactive-color="#E5E5E5"
            v-model="form.descriptionScore"
            size="40rpx"
          ></u-rate>
        </view>
        <text class="rate-desc">{{ getScoreLabel(form.descriptionScore) }}</text>
      </view>
      <view class="seller-rate-view">
        <view class="rate-title">服务态度</view>
        <view class="rate-stars">
          <u-rate
            :count="5"
            gutter="10rpx"
            active-color="#FFC71C"
            inactive-color="#E5E5E5"
            v-model="form.serviceScore"
            size="40rpx"
          ></u-rate>
        </view>
        <text class="rate-desc">{{ getScoreLabel(form.serviceScore) }}</text>
      </view>
      <view class="seller-rate-view">
        <view class="rate-title">物流服务</view>
        <view class="rate-stars">
          <u-rate
            :count="5"
            gutter="10rpx"
            active-color="#FFC71C"
            inactive-color="#E5E5E5"
            v-model="form.deliveryScore"
            size="40rpx"
          ></u-rate>
        </view>
        <text class="rate-desc">{{ getScoreLabel(form.deliveryScore) }}</text>
      </view>
    </view>

    <!-- 底部固定提交栏 -->
    <view class="submit-view">
      <view
        class="onSubmit"
        :class="{ 'onSubmit--disabled': isSubmitting }"
        @click="onSubmit"
      >
        {{ isSubmitting ? '提交中...' : '发布评价' }}
      </view>
    </view>

    <u-toast ref="uToast" />
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { commentsMemberOrder } from '@/api/members.js'
import { handleUploadAfterRead, getUploadedUrls } from '@/utils/uploadHelper.js'
import { safeHideLoading } from '@/utils/loadingGuard.js'
import { getThemeStyle } from '@/utils/theme'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const lightColor = computed(() => store.getters.lightColor || '#ff3c2a')

const maxlength = 500
const placeholder =
  '宝贝满足您的期待吗？说说它的优点和美中不足的地方吧，您的评价会帮助更多的人'

const scoreLabels: Record<number, string> = {
  1: '很差',
  2: '较差',
  3: '一般',
  4: '满意',
  5: '非常满意',
}

const gradeOptions = computed(() => [
  { value: 'GOOD', label: '好评', activeColor: lightColor.value },
  { value: 'MODERATE', label: '中评', activeColor: '#fa8c16' },
  { value: 'WORSE', label: '差评', activeColor: '#666666' },
])

const sku = ref<Record<string, any>>({})
const isSubmitting = ref(false)
const form = reactive<Record<string, any>>({
  content: '',
  goodsId: '',
  grade: 'GOOD',
  orderItemSn: '',
  skuId: '',
  images: '',
  descriptionScore: 5,
  serviceScore: 5,
  deliveryScore: 5,
})
const uploadFileList = ref<any[]>([])

onLoad((options) => {
  form.orderItemSn = options?.sn || ''
  if (options?.sku) {
    try {
      sku.value = JSON.parse(decodeURIComponent(options.sku))
      form.goodsId = sku.value.goodsId || ''
      form.skuId = sku.value.skuId || ''
    } catch {
      sku.value = {}
    }
  }
})

/** 切换商品评价等级 */
function onGrade(grade: string) {
  form.grade = grade
}

/** 校验并提交商品评价，防止重复提交 */
function onSubmit() {
  if (isSubmitting.value) return

  const hasUploading = uploadFileList.value.some((item) => item.status === 'uploading')
  if (hasUploading) {
    uni.showToast({ title: '图片正在上传中，请稍候', icon: 'none' })
    return
  }

  const trimmedContent = String(form.content || '').trim()
  if (!trimmedContent) {
    uni.showToast({ title: '请填写商品评价内容', icon: 'none' })
    return
  }

  const payload: Record<string, any> = {
    orderItemSn: form.orderItemSn,
    goodsId: form.goodsId,
    skuId: form.skuId,
    grade: form.grade,
    content: trimmedContent,
    images: getUploadedUrls(uploadFileList.value).join(','),
    descriptionScore: form.descriptionScore || 5,
    serviceScore: form.serviceScore || 5,
    deliveryScore: form.deliveryScore || 5,
  }

  isSubmitting.value = true
  uni.showLoading({ title: '提交中' })
  commentsMemberOrder(payload)
    .then((res) => {
      safeHideLoading()
      if (res?.data?.success) {
        uni.showToast({
          title: '发布评价成功',
          duration: 1500,
          icon: 'success',
        })
        setTimeout(() => {
          uni.navigateBack()
        }, 800)
      } else {
        isSubmitting.value = false
      }
    })
    .catch(() => {
      safeHideLoading()
      isSubmitting.value = false
    })
}

/** 处理晒图选择并同步已上传图片地址 */
function onUploadAfterRead(event: any) {
  handleUploadAfterRead(event, uploadFileList.value, (urls) => {
    form.images = urls.join(',')
  })
}

/** 删除已选择的晒图并同步表单字段 */
function onUploadDelete(event: any) {
  if (typeof event?.index === 'number') {
    uploadFileList.value.splice(event.index, 1)
    form.images = getUploadedUrls(uploadFileList.value).join(',')
  }
}

/** 提取商品规格简化展示文案 */
function formatSkuSpecs(specs: any): string {
  if (!specs) return ''
  try {
    const parsed = typeof specs === 'string' ? JSON.parse(specs) : specs
    if (parsed && typeof parsed === 'object') {
      return Object.entries(parsed)
        .filter(([key, val]) => key !== 'images' && val !== null && val !== undefined && String(val).trim() !== '')
        .map(([, val]) => String(val).trim())
        .join(' / ')
    }
  } catch {
    return typeof specs === 'string' ? specs.trim() : ''
  }
  return ''
}

/** 获取星级评分中文说明 */
function getScoreLabel(score: number): string {
  return scoreLabels[Number(score)] || ''
}
</script>

<style lang="scss" scoped>
page {
  background: #f6f6f6;
}

.evaluate-page {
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

.goods-card {
  display: flex;
  align-items: flex-start;
}

.goods-thumb {
  width: 132rpx;
  height: 132rpx;
  flex-shrink: 0;
  border-radius: 12rpx;
  overflow: hidden;
  background-color: #f7f7f7;
}

.goods-info {
  flex: 1;
  min-width: 0;
  padding-left: 22rpx;
  min-height: 132rpx;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.goods-title {
  font-size: 28rpx;
  line-height: 40rpx;
  color: #222222;
}

.goods-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  margin-top: 12rpx;
}

.goods-spec-pill {
  max-width: 78%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 4rpx 14rpx;
  border-radius: 8rpx;
  background-color: #f5f5f5;
  color: #666666;
  font-size: 22rpx;
  line-height: 32rpx;
}

.goods-qty {
  font-size: 24rpx;
  color: #999999;
  font-variant-numeric: tabular-nums;
  margin-left: auto;
}

.grade-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 22rpx;
  border-bottom: 1rpx solid #f3f3f3;
}

.grade-header {
  flex-shrink: 0;
}

.section-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #222222;
}

.section-subtitle {
  margin-top: 4rpx;
  font-size: 22rpx;
  color: #999999;
}

.rate-view {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.rate-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  background-color: #f7f7f7;
  border: 2rpx solid transparent;
}

.rate-btn--active {
  background-color: #fff6f5;
  border-color: rgba(255, 60, 42, 0.22);
}

.rate-btn-text {
  margin-left: 8rpx;
  font-size: 26rpx;
  font-weight: 500;
}

.textarea-box {
  margin-top: 22rpx;
  padding: 20rpx;
  border-radius: 12rpx;
  background-color: #f8f8f8;
}

.evaluate-textarea {
  width: 100%;
  height: 210rpx;
  font-size: 28rpx;
  line-height: 42rpx;
  color: #222222;
}

.input-num {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #999999;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.upload-section {
  margin-top: 24rpx;
}

.upload-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.upload-title {
  font-size: 26rpx;
  font-weight: 500;
  color: #333333;
}

.upload-tip {
  font-size: 22rpx;
  color: #999999;
}

.images-view {
  display: flex;
  flex-direction: row;
  align-items: center;
  flex-wrap: wrap;
}

.store-rate-card {
  margin-bottom: 0;
}

.store-rate-header {
  margin-bottom: 16rpx;
}

.seller-rate-view {
  display: flex;
  flex-direction: row;
  align-items: center;
  height: 76rpx;
}

.rate-title {
  width: 130rpx;
  font-size: 26rpx;
  color: #333333;
  flex-shrink: 0;
}

.rate-stars {
  flex: 1;
  min-width: 0;
}

.rate-desc {
  font-size: 24rpx;
  color: #999999;
  width: 112rpx;
  text-align: right;
  white-space: nowrap;
  flex-shrink: 0;
}

.submit-view {
  position: fixed;
  z-index: 99;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #ffffff;
  border-top: 1rpx solid #f0f0f0;
  padding: 16rpx 32rpx calc(16rpx + constant(safe-area-inset-bottom));
  padding: 16rpx 32rpx calc(16rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.onSubmit {
  width: 100%;
  text-align: center;
  color: #ffffff;
  background: var(--main-color, #ff3c2a);
  height: 84rpx;
  line-height: 84rpx;
  border-radius: 999rpx;
  font-size: 30rpx;
  font-weight: 600;
}

.onSubmit--disabled {
  opacity: 0.6;
}
</style>
