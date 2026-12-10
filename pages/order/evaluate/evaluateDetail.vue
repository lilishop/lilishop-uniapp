<template>
  <view class="detail-page" :style="themeStyle">
    <!-- 评价主体卡片 -->
    <view class="card">
      <view class="member-view">
        <view class="member-img">
          <u-image
            width="80rpx"
            height="80rpx"
            shape="circle"
            :src="comment.memberProfile || userImage"
          ></u-image>
        </view>
        <view class="member-info">
          <view class="memName">{{ comment.memberName || '匿名用户' }}</view>
          <view class="creName" v-if="comment.createTime">{{ comment.createTime }}</view>
        </view>
        <text class="grade-pill" :class="gradeClass" v-if="gradeText">{{ gradeText }}</text>
      </view>

      <view class="comment-content">
        {{ displayContent }}
      </view>

      <!-- 评价晒图 -->
      <view class="goods-imgs-view" v-if="commentImages.length > 0">
        <view class="img-view" v-for="(img, imgIndex) in commentImages" :key="imgIndex">
          <u-image
            @click="preview(commentImages, imgIndex)"
            border-radius="10rpx"
            width="160rpx"
            height="160rpx"
            :src="img"
          ></u-image>
        </view>
      </view>

      <!-- 商家回复 -->
      <view class="reply-box" v-if="displayReply">
        <view class="reply-header">商家回复</view>
        <text class="reply-text">{{ displayReply }}</text>
        <view class="reply-imgs" v-if="replyImages.length > 0">
          <view class="reply-img-item" v-for="(replyImg, replyIndex) in replyImages" :key="replyIndex">
            <u-image
              width="140rpx"
              height="140rpx"
              border-radius="8rpx"
              :src="replyImg"
              @click="preview(replyImages, replyIndex)"
            ></u-image>
          </view>
        </view>
      </view>
    </view>

    <!-- 店铺评分卡片 -->
    <view class="card" v-if="hasStoreScores">
      <view class="card-title">店铺评分</view>
      <view class="score-row" v-if="comment.descriptionScore">
        <text class="score-label">描述相符</text>
        <view class="score-stars">
          <u-rate
            :count="5"
            gutter="8rpx"
            size="36rpx"
            active-color="#FFC71C"
            inactive-color="#E5E5E5"
            :modelValue="Number(comment.descriptionScore)"
            readonly
          ></u-rate>
        </view>
        <text class="score-desc">{{ getScoreLabel(comment.descriptionScore) }}</text>
      </view>
      <view class="score-row" v-if="comment.serviceScore">
        <text class="score-label">服务态度</text>
        <view class="score-stars">
          <u-rate
            :count="5"
            gutter="8rpx"
            size="36rpx"
            active-color="#FFC71C"
            inactive-color="#E5E5E5"
            :modelValue="Number(comment.serviceScore)"
            readonly
          ></u-rate>
        </view>
        <text class="score-desc">{{ getScoreLabel(comment.serviceScore) }}</text>
      </view>
      <view class="score-row" v-if="comment.deliveryScore">
        <text class="score-label">物流服务</text>
        <view class="score-stars">
          <u-rate
            :count="5"
            gutter="8rpx"
            size="36rpx"
            active-color="#FFC71C"
            inactive-color="#E5E5E5"
            :modelValue="Number(comment.deliveryScore)"
            readonly
          ></u-rate>
        </view>
        <text class="score-desc">{{ getScoreLabel(comment.deliveryScore) }}</text>
      </view>
    </view>

    <!-- 评价商品卡片 -->
    <view class="card" v-if="comment.goodsName">
      <view class="store-name" v-if="comment.storeName">{{ comment.storeName }}</view>
      <view class="goods-row" @click="goGoodsDetail">
        <view class="goods-thumb" v-if="comment.goodsImage">
          <u-image width="120rpx" height="120rpx" border-radius="10rpx" :src="comment.goodsImage"></u-image>
        </view>
        <view class="goods-meta">
          <view class="goods-name u-line-2">{{ comment.goodsName }}</view>
          <view class="goods-hint" v-if="comment.goodsId">查看商品详情 ›</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import configs from '@/config/config'
import { useStore } from '@/store'
import { getThemeStyle } from '@/utils/theme'
import { decodeSafePunctuation } from '@/utils/orderEvaluation.js'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const userImage = configs.defaultUserPhoto

const comment = ref<Record<string, any>>({})

const gradeList: Record<string, string> = {
  GOOD: '好评',
  MODERATE: '中评',
  NEUTRAL: '中评',
  WORSE: '差评',
  BAD: '差评',
  haveImage: '有图',
}

const scoreLabels: Record<number, string> = {
  1: '很差',
  2: '较差',
  3: '一般',
  4: '满意',
  5: '非常满意',
}

const gradeText = computed(() => gradeList[comment.value.grade] || '')

const gradeClass = computed(() => {
  const grade = comment.value.grade
  if (grade === 'GOOD') return 'grade-pill--good'
  if (grade === 'WORSE' || grade === 'BAD') return 'grade-pill--bad'
  return 'grade-pill--neutral'
})

const displayContent = computed(() => {
  const text = decodeSafePunctuation(comment.value.content || '').trim()
  return text || '此用户没有填写评价。'
})

const displayReply = computed(() => decodeSafePunctuation(comment.value.reply || '').trim())

const commentImages = computed(() => parseImages(comment.value.images || comment.value.image))
const replyImages = computed(() => parseImages(comment.value.replyImage))

const hasStoreScores = computed(() =>
  Boolean(comment.value.descriptionScore || comment.value.serviceScore || comment.value.deliveryScore)
)

onLoad((options) => {
  if (options?.comment) {
    try {
      comment.value = JSON.parse(decodeURIComponent(options.comment))
    } catch {
      comment.value = {}
    }
  }
})

/** 解析逗号分隔的图片字符串列表 */
function parseImages(val: any): string[] {
  if (!val) return []
  if (Array.isArray(val)) return val.filter(Boolean)
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

/** 预览评价或回复图片 */
function preview(urls: string[], index: number) {
  if (!urls || urls.length === 0) return
  uni.previewImage({
    current: index,
    urls,
    longPressActions: {
      itemList: ['保存图片'],
      success: () => {},
      fail: () => {},
    },
  })
}

/** 获取星级评分中文说明 */
function getScoreLabel(score: any): string {
  return scoreLabels[Number(score)] || ''
}

/** 跳转商品详情页 */
function goGoodsDetail() {
  if (!comment.value.goodsId) return
  const skuQuery = comment.value.skuId ? `&id=${comment.value.skuId}` : ''
  uni.navigateTo({
    url: `/pages/product/goods?goodsId=${comment.value.goodsId}${skuQuery}`,
  })
}
</script>

<style lang="scss" scoped>
page {
  background: #f6f6f6;
}

.detail-page {
  min-height: 100vh;
  background: #f6f6f6;
  padding: 20rpx 24rpx 40rpx;
  box-sizing: border-box;
}

.card {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.member-view {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding-bottom: 20rpx;
  border-bottom: 1rpx solid #f3f3f3;
}

.member-img {
  width: 80rpx;
  height: 80rpx;
  flex-shrink: 0;
  border-radius: 50%;
  overflow: hidden;
  border: 1rpx solid #ededed;
}

.member-info {
  flex: 1;
  min-width: 0;
  margin-left: 18rpx;
}

.memName {
  font-size: 28rpx;
  font-weight: 600;
  color: #222222;
}

.creName {
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #999999;
  font-variant-numeric: tabular-nums;
}

.grade-pill {
  flex-shrink: 0;
  padding: 6rpx 18rpx;
  border-radius: 999rpx;
  font-size: 22rpx;
  font-weight: 500;
}

.grade-pill--good {
  background-color: #fff1f0;
  color: var(--main-color, #ff3c2a);
}

.grade-pill--neutral {
  background-color: #fff7e6;
  color: #d48806;
}

.grade-pill--bad {
  background-color: #f5f5f5;
  color: #666666;
}

.comment-content {
  margin-top: 20rpx;
  font-size: 28rpx;
  line-height: 44rpx;
  color: #222222;
  word-break: break-word;
}

.goods-imgs-view {
  margin-top: 20rpx;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 14rpx;
}

.img-view {
  border-radius: 10rpx;
  overflow: hidden;
}

.reply-box {
  margin-top: 22rpx;
  padding: 18rpx 20rpx;
  background: #f8f8f8;
  border-radius: 12rpx;
}

.reply-header {
  font-size: 24rpx;
  font-weight: 600;
  color: #333333;
  margin-bottom: 8rpx;
}

.reply-text {
  font-size: 26rpx;
  line-height: 40rpx;
  color: #555555;
  word-break: break-word;
}

.reply-imgs {
  margin-top: 14rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.reply-img-item {
  border-radius: 8rpx;
  overflow: hidden;
}

.card-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #222222;
  margin-bottom: 14rpx;
}

.score-row {
  display: flex;
  align-items: center;
  height: 68rpx;
}

.score-label {
  width: 130rpx;
  font-size: 26rpx;
  color: #333333;
  flex-shrink: 0;
}

.score-stars {
  flex: 1;
  min-width: 0;
}

.score-desc {
  width: 112rpx;
  text-align: right;
  font-size: 24rpx;
  color: #999999;
  white-space: nowrap;
  flex-shrink: 0;
}

.store-name {
  font-size: 26rpx;
  font-weight: 600;
  color: #222222;
  padding-bottom: 16rpx;
  margin-bottom: 16rpx;
  border-bottom: 1rpx solid #f3f3f3;
}

.goods-row {
  display: flex;
  align-items: flex-start;
}

.goods-thumb {
  width: 120rpx;
  height: 120rpx;
  flex-shrink: 0;
  border-radius: 10rpx;
  overflow: hidden;
  background-color: #f7f7f7;
  margin-right: 20rpx;
}

.goods-meta {
  flex: 1;
  min-width: 0;
  min-height: 120rpx;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.goods-name {
  font-size: 26rpx;
  line-height: 38rpx;
  color: #333333;
}

.goods-hint {
  margin-top: 10rpx;
  font-size: 22rpx;
  color: #999999;
}
</style>
