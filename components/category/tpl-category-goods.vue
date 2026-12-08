<template>
  <view class="tpl-goods">
    <!-- 类目树首次加载中：整区展示轻量骨架，避免首帧闪白与误显“暂无相关商品” -->
    <template v-if="isTreeLoading">
      <view v-if="template !== 4" class="sk-top-scroller">
        <view v-for="n in 5" :key="'top-' + n" class="sk-top-item">
          <view class="sk-box sk-top-avatar"></view>
          <view class="sk-box sk-top-label"></view>
        </view>
      </view>
      <view class="tpl-main">
        <view class="sk-side-col">
          <view v-for="n in 8" :key="'side-' + n" class="sk-side-row">
            <view class="sk-box sk-side-pill"></view>
          </view>
        </view>
        <view class="tpl-right sk-goods-col">
          <view class="sk-sort-bar">
            <view v-for="n in 3" :key="'sort-' + n" class="sk-box sk-sort-pill"></view>
          </view>
          <view v-for="n in 5" :key="'row-' + n" class="sk-goods-row">
            <view class="sk-box sk-goods-thumb"></view>
            <view class="sk-goods-info">
              <view class="sk-box sk-goods-line"></view>
              <view class="sk-box sk-goods-line short"></view>
              <view class="sk-box sk-goods-price"></view>
            </view>
          </view>
        </view>
      </view>
    </template>

    <template v-else>
      <!-- 模板2/3:顶部一级分类图标横滑 -->
      <category-scroller
        v-if="template !== 4"
        :list="categoryList"
        :current-id="currentL1 && currentL1.id"
        mode="icon"
        @change="onL1Change"
      />
      <view class="tpl-main">
        <!-- 左侧:模板2/3 为二级分类,模板4 为一级分类 -->
        <category-side-list
          :list="sideList"
          :current-id="sideCurrentId"
          @change="onSideChange"
        />
        <view class="tpl-right">
          <!-- 模板2:三级分类标签横滑 (置于右栏顶部) -->
          <sub-tag-bar
            v-if="template === 2 && l3List.length"
            :list="l3List"
            :current-id="currentL3 && currentL3.id"
            @change="onL3Change"
          />
          <!-- 模板4:右上二级分类文字横滑(起点为当前一级名称,作为"全部"入口) -->
          <category-scroller
            v-if="template === 4"
            :list="l2Items"
            :current-id="topCurrentId"
            mode="text"
            @change="onL2Change"
          />
          <sort-bar :sort="sort" :order="order" @change="onSortChange" />
          <scroll-view scroll-y class="goods-scroll" @scrolltolower="loadMore">
            <m-goods-list
              v-if="goodsList.length"
              :res="goodsList"
              type="oneColumns"
              :show-fields="setting.showFields"
              :tab-bar-gap="false"
              :store-name="false"
              @add-cart="onAddCart"
            />
            <!-- 首屏或切换分类拉取商品中：展示右侧列表骨架，绝不闪现空态 -->
            <view v-else-if="isGoodsLoading" class="sk-goods-list">
              <view v-for="n in 5" :key="'gsk-' + n" class="sk-goods-row">
                <view class="sk-box sk-goods-thumb"></view>
                <view class="sk-goods-info">
                  <view class="sk-box sk-goods-line"></view>
                  <view class="sk-box sk-goods-line short"></view>
                  <view class="sk-box sk-goods-price"></view>
                </view>
              </view>
            </view>
            <view v-else class="empty-state">
              <u-empty
                :text="failed ? '加载失败，请重试' : '暂无相关商品'"
                mode="data"
                icon="/static/nodata.png"
                width="120"
                height="120"
                margin-top="100"
              >
                <view v-if="failed" class="retry" @click="loadGoods(true)">重试</view>
              </u-empty>
            </view>
            <uni-load-more
              v-if="showLoadMore"
              :status="loading ? 'loading' : hasMore ? 'more' : 'noMore'"
              :color="'#bfbfbf'"
              :content-text="loadMoreText"
            ></uni-load-more>
          </scroll-view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { getGoodsList } from '@/api/goods.js'
import CategoryScroller from './category-scroller.vue'
import CategorySideList from './category-side-list.vue'
import SubTagBar from './sub-tag-bar.vue'
import SortBar from './sort-bar.vue'
import MGoodsList from '@/components/m-goods-list/list.vue'

defineOptions({
  options: {
    virtualHost: true,
    addGlobalClass: true,
  },
})

const props = withDefaults(defineProps<{
  categoryList?: any[]
  categoryLoading?: boolean
  setting?: any
  template?: number
}>(), {
  categoryList: () => [],
  categoryLoading: false,
  setting: () => ({ template: 1, showFields: {} }),
  template: 2
})

const currentL1 = ref<any>(null)
const currentL2 = ref<any>(null)
const currentL3 = ref<any>(null)
const sort = ref('releaseTime')
const order = ref('desc')

const goodsList = ref<any[]>([])
const pageNumber = ref(1)
const hasMore = ref(true)
const loading = ref(false)
const goodsInitialized = ref(false)
const failed = ref(false)

// 类目树尚未完成首次加载时展示整区骨架
const isTreeLoading = computed(
  () => props.categoryLoading && !props.categoryList.length
)
// 类目加载中、商品拉取中或首屏类目已就绪但首次商品查询尚未结束时均不展示空态
const isGoodsLoading = computed(
  () =>
    isTreeLoading.value ||
    loading.value ||
    (!goodsInitialized.value && Boolean(queryCategoryId.value))
)

const loadMoreText = {
  contentdown: '上拉加载更多',
  contentrefresh: '正在加载...',
  contentnomore: '—— 到底啦 ——',
}

// 仅在正在加载、或者有下一页、或者商品总数达到 6 件以上触底时才展示底线，避免少量商品（如1~2件）时在空白区域突兀展示
const showLoadMore = computed(() => {
  if (!goodsList.value.length) return false
  if (loading.value) return true
  if (hasMore.value) return true
  return goodsList.value.length >= 6
})

// 模板2/3:左侧为当前一级的二级分类;模板4:左侧为一级分类
const sideList = computed(() =>
  props.template === 4
    ? props.categoryList
    : (currentL1.value && currentL1.value.children) || []
)
const sideCurrentId = computed(() =>
  props.template === 4
    ? currentL1.value && currentL1.value.id
    : currentL2.value && currentL2.value.id
)
// 模板2 的三级标签
const l3List = computed(() =>
  (currentL2.value && currentL2.value.children) || []
)
// 模板4 顶部:当前一级名称(作为"全部") + 其二级分类
const l2Items = computed(() => {
  if (!currentL1.value) return []
  return [currentL1.value, ...((currentL1.value.children) || [])]
})
const topCurrentId = computed(() =>
  (currentL2.value && currentL2.value.id) || (currentL1.value && currentL1.value.id)
)

const queryCategoryId = computed(() =>
  (currentL3.value && currentL3.value.id) ||
  (currentL2.value && currentL2.value.id) ||
  (currentL1.value && currentL1.value.id)
)

watch(
  () => props.categoryList,
  (list) => {
    if (list && list.length && !currentL1.value) {
      currentL1.value = list[0]
      currentL2.value = props.template === 4 ? null : (list[0].children && list[0].children[0]) || null
      currentL3.value = (currentL2.value && currentL2.value.children && currentL2.value.children[0]) || null
      loadGoods(true)
    }
  },
  { immediate: true }
)

function onL1Change(item: any) {
  if (currentL1.value && item.id === currentL1.value.id) return
  currentL1.value = item
  currentL2.value = props.template === 4 ? null : (item.children && item.children[0]) || null
  currentL3.value = (currentL2.value && currentL2.value.children && currentL2.value.children[0]) || null
  resetSort()
  loadGoods(true)
}

function onSideChange(item: any) {
  if (props.template === 4) {
    onL1Change(item)
    return
  }
  if (currentL2.value && item.id === currentL2.value.id) return
  currentL2.value = item
  currentL3.value = (item.children && item.children[0]) || null
  loadGoods(true)
}

function onL3Change(item: any) {
  if (currentL3.value && item.id === currentL3.value.id) return
  currentL3.value = item
  loadGoods(true)
}

function onL2Change(item: any) {
  // 选中一级名称项 = 全部(L2 置空)
  if (currentL1.value && item.id === currentL1.value.id) {
    currentL2.value = null
  } else {
    currentL2.value = item
  }
  loadGoods(true)
}

function onSortChange(payload: { sort: string; order: string }) {
  sort.value = payload.sort
  order.value = payload.order
  loadGoods(true)
}

function resetSort() {
  sort.value = 'releaseTime'
  order.value = 'desc'
}

async function loadGoods(reset = false) {
  if (loading.value || !queryCategoryId.value) return
  if (reset) {
    pageNumber.value = 1
    goodsList.value = []
    hasMore.value = true
  }
  loading.value = true
  failed.value = false
  try {
    const res = await getGoodsList({
      categoryId: queryCategoryId.value,
      sort: sort.value,
      order: order.value,
      pageNumber: pageNumber.value,
      pageSize: 10,
    })
    const records = (res.data && res.data.result && res.data.result.records) || []
    goodsList.value.push(...records)
    hasMore.value = records.length >= 10
  } catch (e) {
    failed.value = true
    uni.showToast({ title: '加载失败,请重试', icon: 'none' })
  } finally {
    loading.value = false
    goodsInitialized.value = true
  }
}

function loadMore() {
  if (!hasMore.value || loading.value) return
  pageNumber.value += 1
  loadGoods(false)
}

function onAddCart(item: any) {
  uni.navigateTo({
    url: '/pages/product/goods?id=' + item.id + '&goodsId=' + item.goodsId,
  })
}
</script>

<style lang="scss" scoped>
.tpl-goods {
  flex: 1;
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  overflow: hidden;
}
.tpl-main {
  flex: 1;
  min-height: 0;
  height: 0;
  display: flex;
  overflow: hidden;
}
.tpl-right {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #ffffff;
}
.goods-scroll {
  flex: 1;
  min-height: 0;
  height: 0;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60rpx 0 100rpx;
}
.sk-box {
  background: linear-gradient(90deg, #eeeeee 25%, #f6f6f6 50%, #eeeeee 75%);
  background-size: 200% 100%;
  animation: tpl-cat-shimmer 1.4s ease-in-out infinite;
}
.sk-top-scroller {
  display: flex;
  align-items: center;
  gap: 28rpx;
  padding: 18rpx 24rpx;
  border-bottom: 1rpx solid #f2f3f5;
  overflow: hidden;
}
.sk-top-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
}
.sk-top-avatar {
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  margin-bottom: 10rpx;
}
.sk-top-label {
  width: 76rpx;
  height: 22rpx;
  border-radius: 11rpx;
}
.sk-side-col {
  width: 176rpx;
  flex-shrink: 0;
  background: #f7f8fa;
  padding: 16rpx 20rpx;
  box-sizing: border-box;
}
.sk-side-row {
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.sk-side-pill {
  width: 108rpx;
  height: 26rpx;
  border-radius: 13rpx;
}
.sk-goods-col {
  padding: 0 20rpx;
  box-sizing: border-box;
}
.sk-sort-bar {
  height: 76rpx;
  display: flex;
  align-items: center;
  gap: 36rpx;
  border-bottom: 1rpx solid #f5f5f5;
  margin-bottom: 16rpx;
}
.sk-sort-pill {
  width: 84rpx;
  height: 24rpx;
  border-radius: 12rpx;
}
.sk-goods-list {
  padding: 16rpx 20rpx;
  box-sizing: border-box;
}
.sk-goods-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-bottom: 24rpx;
}
.sk-goods-thumb {
  width: 176rpx;
  height: 176rpx;
  border-radius: 12rpx;
  flex-shrink: 0;
}
.sk-goods-info {
  flex: 1;
  min-width: 0;
}
.sk-goods-line {
  width: 100%;
  height: 26rpx;
  border-radius: 8rpx;
  margin-bottom: 14rpx;
  &.short {
    width: 66%;
  }
}
.sk-goods-price {
  width: 38%;
  height: 30rpx;
  border-radius: 8rpx;
  margin-top: 20rpx;
}
@keyframes tpl-cat-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: -100% 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .sk-box {
    animation: none;
  }
}
.retry {
  margin-top: 24rpx;
  padding: 12rpx 50rpx;
  border: 1rpx solid $light-color;
  color: $light-color;
  border-radius: 36rpx;
  font-size: 24rpx;
  font-weight: 500;
}
</style>
