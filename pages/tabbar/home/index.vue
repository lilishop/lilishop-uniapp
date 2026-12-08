<template>
  <view class="home-page" :style="[themeStyle, pageBgStyle]">
    <!-- 首屏骨架屏：在首次楼层数据返回前展示轻量占位，消除白屏感 -->
    <view v-if="showSkeleton" class="home-skeleton" aria-busy="true" aria-label="首页加载中">
      <view v-if="statusBarHeight" :style="{ height: statusBarHeight + 'px' }"></view>
      <!-- 搜索栏占位 -->
      <view class="sk-search-row">
        <view class="sk-box sk-logo"></view>
        <view class="sk-box sk-search-bar"></view>
      </view>
      <!-- 顶部导航条占位 -->
      <view class="sk-tabs-row">
        <view v-for="n in 5" :key="'tab-' + n" class="sk-box sk-tab-pill"></view>
      </view>
      <!-- 轮播主图占位 -->
      <view class="sk-box sk-banner"></view>
      <!-- 5x2 金刚区占位 -->
      <view class="sk-card sk-grid-card">
        <view v-for="n in 10" :key="'menu-' + n" class="sk-grid-item">
          <view class="sk-box sk-grid-dot"></view>
          <view class="sk-box sk-grid-label"></view>
        </view>
      </view>
      <!-- 双列商品卡占位 -->
      <view class="sk-goods-grid">
        <view v-for="n in 4" :key="'goods-' + n" class="sk-card sk-goods-card">
          <view class="sk-box sk-goods-cover"></view>
          <view class="sk-goods-body">
            <view class="sk-box sk-goods-title"></view>
            <view class="sk-box sk-goods-title short"></view>
            <view class="sk-box sk-goods-price"></view>
          </view>
        </view>
      </view>
    </view>

    <!-- 真实楼层内容 -->
    <view v-else-if="pageData.list.length" class="home-content">
      <view
        v-for="(item, index) in pageData.list"
        :key="`${item.type}-${index}`"
        class="floor-block"
      >
        <u-navbar
          class="navbar"
          v-if="item.type == 'search'"
          :auto-back="false"
          :fixed="index === 1 ? false : true"
          :placeholder="index === 1 ? false : true"
          left-icon=""
          title=""
          :bg-color="topColor"
        >
          <template #left>
            <view class="navbar-search-wrap" :style="searchBarStyle" @click.stop>
              <search :res="item.options" />
            </view>
          </template>
        </u-navbar>
        <homeComb v-if="item.type == 'homeComb'" :res="item.options" />
        <carousel v-if="item.type == 'carousel'" :res="item.options" />
        <titleLayout v-if="item.type == 'title'" :res="item.options" />
        <leftOneRightTwo v-if="item.type == 'leftOneRightTwo'" :res="item.options" />
        <leftTwoRightOne v-if="item.type == 'leftTwoRightOne'" :res="item.options" />
        <topOneBottomTwo v-if="item.type == 'topOneBottomTwo'" :res="item.options" />
        <topTwoBottomOne v-if="item.type == 'topTwoBottomOne'" :res="item.options" />
        <flexThree v-if="item.type == 'flexThree'" :res="item.options" />
        <flexFive v-if="item.type == 'flexFive'" :res="item.options" />
        <flexFour v-if="item.type == 'flexFour'" :res="item.options" />
        <flexTwo v-if="item.type == 'flexTwo'" :res="item.options" />
        <textPicture v-if="item.type == 'textPicture'" :res="item.options" />
        <menuLayout v-if="item.type == 'menu'" :res="item.options" />
        <flexOne v-if="item.type == 'flexOne'" :res="item.options" />
        <goods
          v-if="item.type == 'goods'"
          :enableBottomLoad="enableLoad"
          :res="item.options"
        />
        <group v-if="item.type == 'group'" :res="item.options" />
        <notice v-if="item.type == 'notice'" :res="item.options" />
        <promotions v-if="item.type == 'promotionDetail'" :res="item.options" />
        <videoLayout v-if="item.type == 'video'" :res="item.options" />
        <blank v-if="item.type == 'blank'" :res="item.options" />
        <lineLayout v-if="item.type == 'line'" :res="item.options" />
        <richText v-if="item.type == 'richText'" :res="item.options" />
        <integral v-if="item.type == 'integral'" :res="item.options" />
        <coupon v-if="item.type == 'coupon'" :res="item.options" />
        <articleList v-if="item.type == 'article'" :res="item.options" />
        <shopList v-if="item.type == 'shop'" :res="item.options" />
      </view>
    </view>

    <!-- 首次加载失败或无楼层数据时的重试兜底 -->
    <view v-else class="home-empty">
      <text class="home-empty-text">首页内容加载失败，请稍后重试</text>
      <view class="home-empty-btn" @click="init">重新加载</view>
    </view>

    <fetchCoupon ref="couponRef" />
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  onShow,
  onReady,
  onReachBottom,
  onPullDownRefresh,
} from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { getThemeStyle } from '@/utils/theme'
import carousel from '@/pages/tabbar/home/template/tpl_banner.vue'
import titleLayout from '@/pages/tabbar/home/template/tpl_title.vue'
import leftOneRightTwo from '@/pages/tabbar/home/template/tpl_left_one_right_two.vue'
import leftTwoRightOne from '@/pages/tabbar/home/template/tpl_left_two_right_one.vue'
import topOneBottomTwo from '@/pages/tabbar/home/template/tpl_top_one_bottom_two.vue'
import topTwoBottomOne from '@/pages/tabbar/home/template/tpl_top_two_bottom_one.vue'
import flexOne from '@/pages/tabbar/home/template/tpl_flex_one.vue'
import flexTwo from '@/pages/tabbar/home/template/tpl_flex_two.vue'
import flexThree from '@/pages/tabbar/home/template/tpl_flex_three.vue'
import flexFive from '@/pages/tabbar/home/template/tpl_flex_five.vue'
import flexFour from '@/pages/tabbar/home/template/tpl_flex_four.vue'
import textPicture from '@/pages/tabbar/home/template/tpl_text_picture.vue'
import menuLayout from '@/pages/tabbar/home/template/tpl_menu.vue'
import search from '@/pages/tabbar/home/template/tpl_search.vue'
import group from '@/pages/tabbar/home/template/tpl_group.vue'
import videoLayout from '@/pages/tabbar/home/template/tpl_video.vue'
import goods from '@/pages/tabbar/home/template/tpl_goods.vue'
import notice from '@/pages/tabbar/home/template/tpl_notice.vue'
import promotions from '@/pages/tabbar/home/template/tpl_promotions_detail.vue'
import fetchCoupon from '@/pages/tabbar/home/template/fetch_coupon.vue'
import blank from '@/pages/tabbar/home/template/tpl_blank.vue'
import lineLayout from '@/pages/tabbar/home/template/tpl_line.vue'
import richText from '@/pages/tabbar/home/template/tpl_rich_text.vue'
import integral from '@/pages/tabbar/home/template/tpl_integral.vue'
import coupon from '@/pages/tabbar/home/template/tpl_coupon.vue'
import articleList from '@/pages/tabbar/home/template/tpl_article.vue'
import shopList from '@/pages/tabbar/home/template/tpl_shop.vue'
import homeComb from '@/pages/tabbar/home/template/tpl_home_comb.vue'
import { getFloorData } from '@/api/home'

const HOME_LAYOUT_PADDING_RPX = 16

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))

const couponRef = ref<InstanceType<typeof fetchCoupon>>()
const pageData = ref<Record<string, any>>({ list: [] })
const enableLoad = ref(false)
const loading = ref(false)
const initialized = ref(false)
const statusBarHeight = ref(0)
const searchBarWidth = ref(0)

// 首次进入或加载中且尚无楼层数据时展示骨架屏，下拉刷新保留原内容不闪烁
const showSkeleton = computed(
  () => !pageData.value.list.length && (loading.value || !initialized.value)
)

const topColor = computed(() => pageData.value?.topColor || '#ffffff')

// 页面设置-样式：画布背景（背景色 / 背景图 + 填充方式）
const pageBgStyle = computed(() => {
  const data: any = pageData.value
  if (data?.bgType === 'image' && data?.bgImage) {
    const size =
      data.bgFill === 'contain'
        ? 'contain'
        : data.bgFill === 'cover'
          ? 'cover'
          : '100% 100%'
    return {
      backgroundImage: `url(${data.bgImage})`,
      backgroundSize: size,
      backgroundRepeat: 'no-repeat',
      backgroundColor: data.bgColor || '#f9f9f9',
    }
  }
  if (data?.bgColor) {
    return { backgroundColor: data.bgColor }
  }
  return {}
})

const searchBarStyle = computed(() => {
  if (searchBarWidth.value) {
    return { width: `${searchBarWidth.value}px` }
  }
  return { width: '100%' }
})

function setCapsuleInset() {
  try {
    const info = uni.getWindowInfo()
    const { windowWidth } = info
    // #ifdef MP-WEIXIN || APP-PLUS
    statusBarHeight.value = info.statusBarHeight || 0
    // #endif
    const leftPadding = uni.upx2px(HOME_LAYOUT_PADDING_RPX)
    const rightPadding = uni.upx2px(HOME_LAYOUT_PADDING_RPX)
    // #ifdef MP-WEIXIN
    const menuButton = uni.getMenuButtonBoundingClientRect()
    searchBarWidth.value = windowWidth - (windowWidth - menuButton.left) - leftPadding
    // #endif
    // #ifndef MP-WEIXIN
    searchBarWidth.value = windowWidth - leftPadding - rightPadding
    // #endif
  } catch (e) {
    searchBarWidth.value = 0
  }
}

function fetchCouponFn() {
  couponRef.value?.firstGetAuto()
}

/**
 * 加载首页楼层装修数据；首次请求期间展示轻量骨架屏，返回后平滑替换为真实楼层。
 *
 * @returns 楼层加载 Promise
 */
function init() {
  if (loading.value) return Promise.resolve()
  loading.value = true
  return getFloorData()
    .then((res) => {
      const payload = res?.data != null ? res.data : res
      const pageDataStr = payload?.result?.pageData
      const isSuccess = payload?.success === true || payload?.code === 200
      if (!isSuccess || !pageDataStr) return

      try {
        const result = JSON.parse(pageDataStr)
        pageData.value = Array.isArray(result?.list)
          ? { ...result, list: result.list.filter((i: any) => !i?.hidden) }
          : { list: [] }
        // 页面设置-内容：页面标题同步到导航栏
        if (result?.title) {
          uni.setNavigationBarTitle({ title: result.title })
        }
        // 页面设置-样式：顶部颜色与标题颜色同步到导航栏
        if (result?.topColor || result?.titleColor) {
          uni.setNavigationBarColor({
            frontColor: result?.titleColor === 'white' ? '#ffffff' : '#000000',
            backgroundColor: result?.topColor || '#ffffff',
          })
        }
        const lastItem = pageData.value.list[pageData.value.list.length - 1]
        enableLoad.value =
          lastItem?.type === 'goods' || lastItem?.model === 'goods'
      } catch (parseError) {
        console.error('parse pageData failed', parseError)
      }
    })
    .catch((err) => {
      console.error('getFloorData failed', err)
    })
    .finally(() => {
      loading.value = false
      initialized.value = true
    })
}

onReady(() => {
  setCapsuleInset()
  init()
  // #ifdef MP-WEIXIN
  uni.showShareMenu({ withShareTicket: true })
  // #endif
})

onShow(() => {
  setTimeout(() => {
    fetchCouponFn()
  }, 1000)
})

onReachBottom(() => {
  uni.$emit('onReachBottom', true)
})

onPullDownRefresh(() => {
  init().finally(() => {
    uni.stopPullDownRefresh()
  })
})
</script>

<style scoped lang="scss">
@import '@/pages/tabbar/home/template/tpl.scss';

.home-page {
  width: 100%;
  min-height: 100%;
  background: #f9f9f9;
}

.home-content {
  animation: home-content-enter 0.18s ease-out both;
}

.home-skeleton {
  padding: 20rpx 24rpx 40rpx;
  box-sizing: border-box;
}

.sk-box {
  background: linear-gradient(90deg, #eeeeee 25%, #f6f6f6 50%, #eeeeee 75%);
  background-size: 200% 100%;
  animation: home-skeleton-shimmer 1.4s ease-in-out infinite;
}

.sk-card {
  background: #ffffff;
  border-radius: 16rpx;
}

.sk-search-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.sk-logo {
  width: 120rpx;
  height: 56rpx;
  border-radius: 12rpx;
  flex-shrink: 0;
}

.sk-search-bar {
  flex: 1;
  height: 64rpx;
  border-radius: 32rpx;
}

.sk-tabs-row {
  display: flex;
  align-items: center;
  gap: 24rpx;
  margin-bottom: 20rpx;
}

.sk-tab-pill {
  width: 84rpx;
  height: 30rpx;
  border-radius: 15rpx;
}

.sk-banner {
  width: 100%;
  height: 300rpx;
  border-radius: 16rpx;
  margin-bottom: 24rpx;
}

.sk-grid-card {
  display: flex;
  flex-wrap: wrap;
  padding: 28rpx 12rpx 12rpx;
  margin-bottom: 24rpx;
}

.sk-grid-item {
  width: 20%;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 24rpx;
}

.sk-grid-dot {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  margin-bottom: 12rpx;
}

.sk-grid-label {
  width: 72rpx;
  height: 22rpx;
  border-radius: 11rpx;
}

.sk-goods-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 20rpx 0;
}

.sk-goods-card {
  width: 48.5%;
  overflow: hidden;
}

.sk-goods-cover {
  width: 100%;
  height: 320rpx;
}

.sk-goods-body {
  padding: 16rpx;
}

.sk-goods-title {
  width: 100%;
  height: 26rpx;
  border-radius: 8rpx;
  margin-bottom: 12rpx;
  &.short {
    width: 68%;
  }
}

.sk-goods-price {
  width: 42%;
  height: 30rpx;
  border-radius: 8rpx;
  margin-top: 8rpx;
}

.home-empty {
  min-height: 60vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24rpx;
  padding: 40rpx;
}

.home-empty-text {
  font-size: 28rpx;
  color: #909399;
}

.home-empty-btn {
  padding: 14rpx 44rpx;
  border-radius: 36rpx;
  font-size: 26rpx;
  color: #ffffff;
  background: var(--main-color, #e93323);
}

@keyframes home-skeleton-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: -100% 0;
  }
}

@keyframes home-content-enter {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sk-box,
  .home-content {
    animation: none;
  }
}

.floor-block {
  width: 100%;
  display: block;
}

.navbar {
  width: 100%;

  :deep(.u-navbar__content) {
    width: 100%;
  }

  :deep(.u-navbar__content__left) {
    flex: 1;
    width: auto !important;
    max-width: 100%;
    padding: 0 0 0 $home-layout-padding !important;
  }
}

.navbar-search-wrap {
  box-sizing: border-box;
  flex: 1;
  min-width: 0;
}
</style>
