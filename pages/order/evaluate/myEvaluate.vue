<template>
  <view :style="themeStyle">
    <view class="wrap">
      <view class="u-tabs-box">
        <u-tabs
          :list="list"
          :scrollable="false"
          :inactiveStyle="{ color: '#333' }"
          v-model:current="current"
          class="utabs"
          :lineColor="lightColor"
          :activeStyle="{ color: lightColor, fontWeight: '600' }"
          :bg-color="'#ffffff'"
        ></u-tabs>
      </view>
      <swiper class="swiper-box" :current="current" @change="changeSwiper" duration="500">
        <swiper-item v-for="(item, listIndex) in list" :key="listIndex">
          <scroll-view scroll-y :enable-flex="true" class="evaluate-scroll" @scrolltolower="renderData(listIndex)">
            <view class="evaluate-scroll-inner" v-if="listIndex === current">
              <view class="empty-wrap" v-if="!isLoading && orderList.length === 0">
                <u-empty :text="emptyText" mode="list"></u-empty>
              </view>
              <view class="seller-view" v-for="(order, index) in orderList" :key="order.sn || order.id || index">
                <!-- 店铺名称 -->
                <view class="box-title">
                  <view class="title_seller_name">{{ order.storeName }}</view>
                  <view class="title_meta" v-if="current === 2 && order.createTime">{{ order.createTime }}</view>
                </view>
                <view
                  class="goods-block"
                  :class="{ 'goods-block--bordered': _index > 0 }"
                  v-for="(sku, _index) in order.orderItems"
                  :key="sku.sn || sku.skuId || _index"
                >
                  <view class="goods-item-view">
                    <view class="goods-thumb">
                      <u-image border-radius="12rpx" width="132rpx" height="132rpx" class="goods_img" :src="sku.image" />
                    </view>
                    <view class="goods-info">
                      <view class="goods-title u-line-2">{{ sku.name }}</view>
                      <view class="goods-meta" v-if="current !== 2">
                        <text class="goods-spec-pill" v-if="formatSkuSpecs(sku.specs)">
                          {{ formatSkuSpecs(sku.specs) }}
                        </text>
                        <text class="goods-qty" v-if="sku.num">x{{ sku.num }}</text>
                      </view>
                      <view class="goods-meta" v-else-if="getGradeText(order.grade)">
                        <text class="grade-pill" :class="getGradeClass(order.grade)">
                          {{ getGradeText(order.grade) }}
                        </text>
                      </view>
                    </view>
                  </view>

                  <!-- 已评价内容与晒图 -->
                  <view class="review-box" v-if="current === 2">
                    <view class="review-content">{{ getCommentContent(order) }}</view>
                    <view class="goods-imgs-view" v-if="getCommentImages(order).length > 0">
                      <view
                        class="img-view"
                        v-for="(img, imgIndex) in getCommentImages(order)"
                        :key="imgIndex"
                      >
                        <u-image
                          @click="preview(getCommentImages(order), imgIndex)"
                          border-radius="10rpx"
                          width="148rpx"
                          height="148rpx"
                          :src="img"
                        ></u-image>
                      </view>
                    </view>
                  </view>

                  <!-- 操作栏 -->
                  <view class="item-footer" v-if="current === 2">
                    <view class="action-btn action-btn--outline" @click="onDetail(order)">评价详情</view>
                  </view>
                  <view class="item-footer" v-else-if="canEvaluateOrder(order, [sku])">
                    <view class="action-btn action-btn--primary" @click="talkCommont(sku)">发表评价</view>
                  </view>
                  <view class="item-footer" v-else-if="getStatusLabel(sku.commentStatus)">
                    <text class="status-label">{{ getStatusLabel(sku.commentStatus) }}</text>
                  </view>
                </view>
              </view>
              <uni-load-more v-if="orderList.length > 0" :status="params.loadStatus"></uni-load-more>
            </view>
          </scroll-view>
        </swiper-item>
      </swiper>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { canEvaluateOrder, decodeSafePunctuation } from '@/utils/orderEvaluation.js'
import { safeHideLoading } from '@/utils/loadingGuard.js'
import { useStore } from '@/store'
import { getOrderList } from '@/api/order.js'
import { getComments } from '@/api/members.js'
import { getThemeStyle } from '@/utils/theme'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const lightColor = computed(() => store.getters.lightColor)

const list = [
  { name: '全部' },
  { name: '待评价' },
  { name: '已评价' },
]

const emptyTextMap: Record<number, string> = {
  0: '暂无评价记录',
  1: '暂无待评价商品',
  2: '暂无已评价商品',
}

const gradeList: Record<string, string> = {
  GOOD: '好评',
  MODERATE: '中评',
  NEUTRAL: '中评',
  WORSE: '差评',
  BAD: '差评',
  haveImage: '有图',
}

const groupCommentStatusWay: Record<string, string> = {
  NEW: '暂不可评',
  UNFINISHED: '待评价',
  WAIT_CHASE: '待追评',
  FINISHED: '已评价',
}

const current = ref(1)
const orderList = ref<any[]>([])
const isLoading = ref(false)
let requestSeq = 0
const params = reactive<Record<string, any>>({
  pageNumber: 1,
  pageSize: 10,
  loadStatus: 'more',
})

const emptyText = computed(() => emptyTextMap[current.value] || '暂无评价记录')

onLoad((options) => {
  if (options?.orderSn) params.orderSn = options.orderSn
})

onShow(refreshEvaluations)
watch(current, refreshEvaluations)

/** 保留当前标签，发表评价返回后刷新；订单入口传入的编号仅用于订单查询。 */
function refreshEvaluations() {
  params.pageNumber = 1
  params.loadStatus = 'more'
  orderList.value = []

  if (current.value == 0) {
    delete params.commentStatus
    loadData()
  } else if (current.value == 1) {
    params.commentStatus = 'UNFINISHED'
    orderList.value = []
    loadData()
  } else {
    params.commentStatus = 'FINISHED'
    orderList.value = []
    loadComments()
  }
}

/** 预览评价晒图 */
function preview(urls: string[], index: number | string) {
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

/** 处理轮播滑动切换标签（兼容小程序与 H5 事件结构） */
function changeSwiper(e: any) {
  const next = Number(e?.detail?.current ?? e?.target?.current)
  if (!Number.isInteger(next) || next < 0 || next >= list.length) return
  current.value = next
}

/** 加载全部/待评价订单列表 */
function loadData() {
  const seq = ++requestSeq
  isLoading.value = true
  uni.showLoading({ title: '加载中' })
  getOrderList(params)
    .then((res) => {
      if (seq !== requestSeq) return
      const records = res?.data?.result?.records || []
      if (records.length < params.pageSize) {
        params.loadStatus = 'noMore'
      }
      if (records.length > 0) {
        orderList.value = orderList.value.concat(records)
        params.pageNumber += 1
      }
    })
    .catch(() => {
      if (seq !== requestSeq) return
      params.loadStatus = 'noMore'
    })
    .finally(() => {
      if (seq === requestSeq) {
        isLoading.value = false
      }
      safeHideLoading()
    })
}

/** 跳转发表评价页 */
function talkCommont(sku: any) {
  uni.navigateTo({
    url: `./releaseEvaluate?sn=${sku.sn}&sku=${encodeURIComponent(JSON.stringify(sku))}`,
  })
}

/** 加载已评价记录列表 */
function loadComments() {
  const seq = ++requestSeq
  isLoading.value = true
  uni.showLoading({ title: '加载中' })
  getComments(params)
    .then((res) => {
      if (seq !== requestSeq) return
      const records = res?.data?.result?.records || []
      if (records.length < params.pageSize) {
        params.loadStatus = 'noMore'
      }
      records.forEach((item: any) => {
        item.orderItems = [
          {
            image: item.goodsImage,
            name: item.goodsName,
            goodsId: item.goodsId,
            skuId: item.skuId,
          },
        ]
      })
      if (records.length > 0) {
        orderList.value = orderList.value.concat(records)
        params.pageNumber += 1
      }
    })
    .catch(() => {
      if (seq !== requestSeq) return
      params.loadStatus = 'noMore'
    })
    .finally(() => {
      if (seq === requestSeq) {
        isLoading.value = false
      }
      safeHideLoading()
    })
}

/** 滚动触底分页加载 */
function renderData(index: number) {
  if (params.loadStatus == 'noMore') return
  if (index != 2) {
    loadData()
  } else {
    loadComments()
  }
}

/** 跳转评价详情页 */
function onDetail(comment: any) {
  uni.navigateTo({
    url: './evaluateDetail?comment=' + encodeURIComponent(JSON.stringify(comment)),
  })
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

/** 获取评价等级中文文案 */
function getGradeText(grade?: string): string {
  if (!grade) return ''
  return gradeList[grade] || ''
}

/** 获取评价等级样式类名 */
function getGradeClass(grade?: string): string {
  if (grade === 'GOOD') return 'grade-pill--good'
  if (grade === 'WORSE' || grade === 'BAD') return 'grade-pill--bad'
  return 'grade-pill--neutral'
}

/** 获取评价正文文案，避免空内容出现 undefined，并兼容历史中文标点实体 */
function getCommentContent(order: any): string {
  const text = typeof order?.content === 'string' ? decodeSafePunctuation(order.content).trim() : ''
  return text || '此用户没有填写评价。'
}

/** 解析评价晒图列表（兼容 images 与历史 image 字段） */
function getCommentImages(order: any): string[] {
  const raw = order?.images || order?.image || ''
  if (!raw || typeof raw !== 'string') return []
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

/** 获取非待评价状态展示文案 */
function getStatusLabel(commentStatus?: string): string {
  if (!commentStatus) return ''
  return groupCommentStatusWay[commentStatus] || ''
}
</script>
<style lang="scss" scoped>
page {
  height: 100%;
}

.wrap {
  background: #f6f6f6;
  height: calc(100vh - var(--window-top));
  width: 100%;
}

.u-tabs-box {
  position: relative;
  z-index: 10;
  background: #ffffff;
  height: 88rpx;
  box-shadow: 0 1rpx 8rpx rgba(0, 0, 0, 0.04);
}

:deep(.u-tabs),
:deep(.u-tabs__wrapper),
:deep(.u-tabs__wrapper__scroll-view-wrapper),
:deep(.u-tabs__wrapper__scroll-view),
:deep(.u-tabs__wrapper__nav) {
  background: #fff;
  height: 88rpx;
}

:deep(.u-tabs__wrapper__nav__item) {
  min-height: 88rpx;
}

:deep(.u-tabs__wrapper__nav__item__text) {
  color: #333;
  font-size: 28rpx;
}

.swiper-box {
  height: calc(100% - 88rpx);
}

.evaluate-scroll {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.evaluate-scroll-inner {
  width: 100%;
  padding-bottom: 32rpx;
  box-sizing: border-box;
}

.empty-wrap {
  padding-top: 160rpx;
}

.seller-view {
  background-color: #ffffff;
  margin: 20rpx 24rpx 0;
  padding: 24rpx;
  border-radius: 16rpx;
}

.box-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 18rpx;
  border-bottom: 1rpx solid #f3f3f3;
}

.title_seller_name {
  font-weight: 600;
  font-size: 28rpx;
  color: #222222;
}

.title_meta {
  font-size: 22rpx;
  color: #999999;
  font-variant-numeric: tabular-nums;
}

.goods-block {
  padding-top: 22rpx;
}

.goods-block--bordered {
  margin-top: 22rpx;
  border-top: 1rpx solid #f3f3f3;
}

.goods-item-view {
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
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 132rpx;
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

.grade-pill {
  display: inline-block;
  padding: 4rpx 16rpx;
  border-radius: 999rpx;
  font-size: 22rpx;
  line-height: 30rpx;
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

.review-box {
  margin-top: 18rpx;
  padding: 18rpx 20rpx;
  border-radius: 12rpx;
  background-color: #f8f8f8;
}

.review-content {
  font-size: 26rpx;
  line-height: 40rpx;
  color: #333333;
  word-break: break-word;
}

.goods-imgs-view {
  margin-top: 16rpx;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 12rpx;
}

.img-view {
  border-radius: 10rpx;
  overflow: hidden;
}

.item-footer {
  margin-top: 18rpx;
  display: flex;
  justify-content: flex-end;
  align-items: center;
}

.action-btn {
  padding: 10rpx 28rpx;
  border-radius: 999rpx;
  font-size: 26rpx;
  line-height: 34rpx;
  font-weight: 500;
}

.action-btn--primary {
  color: var(--main-color, #ff3c2a);
  background-color: #ffffff;
  border: 2rpx solid var(--main-color, #ff3c2a);
}

.action-btn--outline {
  color: #555555;
  background-color: #ffffff;
  border: 2rpx solid #dddddd;
}

.status-label {
  font-size: 24rpx;
  color: #999999;
}
</style>
