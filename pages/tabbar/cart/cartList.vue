<template>
  <div class="wrapper" :style="themeStyle">
    <u-navbar
      :auto-back="false"
      :fixed="true"
      :placeholder="true"
      :border="hasCartItems"
      left-icon=""
      :title="cartNavTitle"
      bg-color="#ffffff"
      title-color="#1d2129"
      :title-style="{ color: '#1d2129', fontWeight: '600', fontSize: '34rpx' }"
    >
      <!-- #ifdef MP-WEIXIN -->
      <template #left>
        <view
          v-if="hasCartItems"
          class="nav-manage-btn"
          :class="{ 'is-active': isEdit }"
          @click.stop="toggleEdit"
        >
          {{ isEdit ? '完成' : '管理' }}
        </view>
      </template>
      <!-- #endif -->
      <!-- #ifndef MP-WEIXIN -->
      <template #right>
        <view
          v-if="hasCartItems"
          class="nav-manage-btn"
          :class="{ 'is-active': isEdit }"
          @click.stop="toggleEdit"
        >
          {{ isEdit ? '完成' : '管理' }}
        </view>
      </template>
      <!-- #endif -->
    </u-navbar>
    <!-- 空白页与猜你喜欢推荐区 -->
    <view v-if="!loading && !hasCartItems" class="empty-page">
      <view class="empty">
        <image src="/static/emptyCart.png" mode="aspectFit"></image>
        <text class="empty-title">{{ loggedIn ? '购物车还是空的' : '登录后可同步购物车商品' }}</text>
        <view class="empty-actions">
          <view v-if="!loggedIn" class="empty-btn empty-btn--primary" @click="goLogin">去登录</view>
          <view
            class="empty-btn"
            :class="loggedIn ? 'empty-btn--primary' : 'empty-btn--ghost'"
            @click="goHome"
          >
            {{ loggedIn ? '去逛逛' : '随便逛逛' }}
          </view>
        </view>
      </view>
      <!-- 猜你喜欢双列推荐流（复用公共 m-goods-list 组件） -->
      <view v-if="recommendGoods.length" class="cart-recommend">
        <view class="recommend-header">
          <view class="recommend-line"></view>
          <text class="recommend-title">猜你喜欢</text>
          <view class="recommend-line"></view>
        </view>
        <m-goods-list
          :res="recommendGoods"
          :store-name="false"
          :tab-bar-gap="true"
        />
      </view>
    </view>
    <!-- 店铺商品信息 -->
    <div class="content">
      <div class="box box2" :class="{ invalid: isInvalid(item) }" v-for="(item, index) in cartDetail.cartList"
        :key="index">
        <view class="tab">
          <view class="store-line" @click.stop="navigateToStore(item)">
            <view class="store-line-check" @click.stop>
              <u-checkbox usedAlone shape="circle" :active-color="lightColor" v-model:checked="item.checked"
                :label-size="14" @change="(checked) => onStoreCheckChange(item, checked)"></u-checkbox>
            </view>
            <text class="store-name wes">{{ item.storeName }}</text>
            <text class="store-arrow">›</text>
          </view>
          <view class="right-col" v-if="item.canReceiveCoupon" @click="navigateToCoupon(item)">
            <span class="coupon-tag">领券</span>
          </view>
        </view>
        <view class="cart-item" v-for="(skuItem) in item.skuList" :key="skuItem.goodsSku.id"
          @longpress="changeActionTab(skuItem)">
          <!-- 满优惠活动凑单提示（仅在该店铺首个命中满优惠的商品上方展示一次） -->
          <div v-if="shouldShowPromotionNotice(item, skuItem)" class="promotion-box">
            <div class="promotion-notice">
              <span class="tips">{{ getFullDiscountTag(skuItem) }}</span>
              <span class="notice-desc">{{ item.promotionNotice }}</span>
            </div>
          </div>
          <view class="goods-row" :class="{ invalid: isInvalid(skuItem) }">
            <view class="goods-config">
              <view class="check-box-wrap">
                <u-checkbox v-if="skuItem.invalid == 0 && !skuItem.errorMessage" usedAlone shape="circle"
                  :active-color="lightColor" class="c-left" v-model:checked="skuItem.checked"
                  @change="(checked) => onSkuCheckChange(skuItem, checked)"></u-checkbox>
                <span class="invalid-tag" v-else>失效</span>
              </view>
              <view class="sku-img-wrap" @click="navigateToGoods(skuItem)">
                <u-image border-radius="12" :fade="true" width="168rpx" height="168rpx"
                  mode="aspectFill" :src="getSkuThumbnail(skuItem.goodsSku.thumbnail)" />
              </view>
            </view>
            <view class="goods-content">
              <!-- 商品名称 -->
              <p class="sp-name" @click="navigateToGoods(skuItem)">
                {{ skuItem.goodsSku.goodsName }}
              </p>
              <!-- 规格微胶囊 -->
              <view class="sp-type-wrap" v-if="skuItem.goodsSku.simpleSpecs">
                <text class="sp-type">{{ skuItem.goodsSku.simpleSpecs }}</text>
              </view>
              <view class="sp-number">
                <view class="sp-price">
                  <div class="main-color">
                    <span class="price-currency">¥</span>
                    <span class="price-int">{{ goodsFormatPrice(getPromotion(skuItem).includes('SINGLE_REDUCTION') ? skuItem.purchasePrice : skuItem.goodsSku.price)[0] }}</span>
                    <span class="price-dec">.{{ goodsFormatPrice(getPromotion(skuItem).includes('SINGLE_REDUCTION') ? skuItem.purchasePrice : skuItem.goodsSku.price)[1] }}</span>
                  </div>
                </view>
                <view class="sp-numbox">
                  <uni-number-box class="uNumber" :min="1" :max="999" @change="numChange(skuItem)" v-model="skuItem.num"></uni-number-box>
                </view>
              </view>
              <!-- 商品专属促销标签（单品立减、秒杀等） -->
              <div class="promotions-list" v-if="hasSkuPromotion(skuItem)">
                <div class="promotions-item-single" v-if="getPromotion(skuItem).includes('SINGLE_REDUCTION')">
                  <span class="single-tag">单品立减</span>
                  <span class="single-desc" v-if="getSingleReduction(skuItem)">每件立减{{ formatNumber(getSingleReduction(skuItem).fullMinus) }}元</span>
                </div>
                <div class="promotions-item-seckill" v-if="getPromotion(skuItem).includes('SECKILL')">
                  距秒杀结束: <u-count-down show-border :hide-zero-day="true" :color="$mainColor" border-color="#ededed"
                    font-size="24" :timestamp="getCountDownTime(skuItem)">
                  </u-count-down>
                </div>
              </div>
              <div class="sku-error" v-if="!skuItem.checked && skuItem.errorMessage">
                {{ skuItem.errorMessage }}
              </div>
              
            </view>
          </view>
        </view>
      </div>
    </div>
    <u-modal v-if="deleteShow" v-model:show="deleteShow" :confirm-style="modalConfirmStyle" @confirm="deleteConfirm" show-cancel-button
      :content="deleteContent" :async-close="true"></u-modal>
    <!-- 结账（仅购物车非空时展示，避免空态误导点击结算） -->
    <div v-if="hasCartItems" class="box box6">
      <view class="navL">
        <u-checkbox class="checkout-all" usedAlone shape="circle" :active-color="lightColor" v-model:checked="checkout"
          :label-size="12" label="全选" @change="checkOut">
        </u-checkbox>
        <view class="checkout-total">
          <view class="checkout-total-main">
            <text class="checkout-total-label">总计:</text>
            <text class="checkout-total-price" v-if="cartDetail && cartDetail.priceDetailDTO">
              <text class="checkout-total-currency">¥</text>
              <text class="checkout-total-int">{{ goodsFormatPrice(cartDetail.priceDetailDTO.flowPrice)[0] }}</text>
              <text class="checkout-total-dec">.{{ goodsFormatPrice(cartDetail.priceDetailDTO.flowPrice)[1] }}</text>
            </text>
            <text class="checkout-total-price" v-else>¥0.00</text>
          </view>
          <view
            v-if="cartDetail.cartList && cartDetail.cartList.length != 0 && cartDetail.priceDetailDTO && cartDetail.priceDetailDTO.discountPrice != 0"
            class="checkout-total-discount"
          >
            <text>优惠减:￥{{ cartDetail.priceDetailDTO.goodsPrice - unitPrice(cartDetail.priceDetailDTO.flowPrice) }}</text>
            <text class="discount-details" @click="discountDetails">优惠明细</text>
          </view>
        </view>
      </view>
      <!-- 优惠详情 -->
      <u-popup z-index="3" close mode="bottom" height="50%" closeable v-model:show="discountDetailsFlag" border-radius="20">
        <div class="discount-list">
          <view class="discount-title">优惠明细</view>
          <div class="discount-way">
            <div class="discount-item" v-if="cartDetail.priceDetailDTO">
              <span>商品总额</span>
              <span>￥{{unitPrice(cartDetail.priceDetailDTO.goodsPrice)}}</span>

            </div>
            <div class="discount-item" v-if="cartDetail.priceDetailDTO">
              <span>优惠券</span>
              <span>-￥{{unitPrice(cartDetail.priceDetailDTO.couponPrice)}}</span>
            </div>
            <div class="discount-item" v-if="cartDetail.priceDetailDTO">
              <span>其他优惠</span>
              <span>-￥{{unitPrice(cartDetail.priceDetailDTO.discountPrice)}}</span>
            </div>
          </div>
        </div>
      </u-popup>

      <view v-if="isEdit" @click="deleteGoods()">
        <div class="settlement settlement-delete">删除</div>
      </view>

      <view v-else @click="submitOrder()">
        <div class="settlement" :class="{ 'settlement-disabled': selectedCount === 0 }">去结算{{ selectedCount > 0 ? ` (${selectedCount})` : '' }}</div>
      </view>
    </div>
    <u-toast />
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { onShow, onPullDownRefresh } from '@dcloudio/uni-app'
import * as API_Trade from '@/api/trade'
import { getGoodsList } from '@/api/goods.js'
import { debounce } from '@/utils/tools.js'
import uniNumberBox from '@/components/uni-number-box.vue'
import MGoodsList from '@/components/m-goods-list/list.vue'
import config from '@/config/config'
import { useStore } from '@/store'
import { unitPrice, goodsFormatPrice, isLogin, forceLogin, navigateToLogin, parseGoodsImageUrl } from '@/utils/filters.js'
import { getThemeStyle } from '@/utils/theme'

const store = useStore()

const themeStyle = computed(() => getThemeStyle(store.state.theme))
const lightColor = computed(() => store.getters.lightColor)
const loading = ref(false)
const loggedIn = ref(Boolean(isLogin('auth')))
const recommendGoods = ref<any[]>([])
const recommendLoaded = ref(false)
const discountDetailsFlag = ref(false)
const isInvalid = (val: any): boolean => {
  if (!val) return false
  if (val.invalid == 1 || (!val.checked && val.errorMessage)) {
    return true
  } else {
    return false
  }
}
const deleteShow = ref(false)
const deleteContent = "删除该商品？"
const cartDetail = ref<any>("")
const goodsVal = ref<any>("")
const isEdit = ref(false)
const checkout = ref(false)
const WEIXIN_num = ref("")
const defaultGoodsImage = config.logo

/**
 * 判断购物车是否存在商品分组
 */
const hasCartItems = computed(() =>
  Boolean(cartDetail.value && Array.isArray(cartDetail.value.cartList) && cartDetail.value.cartList.length)
)

/**
 * 统计购物车内全部商品总件数，用于顶部标题栏展示“购物车(N)”
 */
const totalGoodsCount = computed(() => {
  if (!cartDetail.value || !cartDetail.value.cartList) return 0
  let count = 0
  cartDetail.value.cartList.forEach((store: any) => {
    if (store.skuList) {
      store.skuList.forEach((sku: any) => {
        count += Number(sku.num) || 1
      })
    }
  })
  return count
})

/** 购物车顶部导航栏标题：非空时附带总件数，空态展示简洁标题 */
const cartNavTitle = computed(() =>
  hasCartItems.value && totalGoodsCount.value > 0
    ? `购物车(${totalGoodsCount.value})`
    : '购物车'
)

/**
 * 统计已选中的有效商品总件数
 */
const selectedCount = computed(() => {
  if (!cartDetail.value || !cartDetail.value.cartList) return 0
  let count = 0
  cartDetail.value.cartList.forEach((store: any) => {
    if (store.skuList) {
      store.skuList.forEach((sku: any) => {
        if (sku.checked && !isInvalid(sku)) {
          count += (Number(sku.num) || 1)
        }
      })
    }
  })
  return count
})

const modalConfirmStyle = computed(() => ({
  color: lightColor.value,
}))

onMounted(() => {
  // #ifdef MP-WEIXIN
  uni.showShareMenu({ withShareTicket: true })
  // #endif
})

onPullDownRefresh(() => {
  getCardData()
})

onShow(() => {
  deleteShow.value ? (deleteShow.value = false) : true
  getCardData()
})

/** 切换购物车浏览与删除模式，保留当前商品勾选状态。 */
function toggleEdit() {
  isEdit.value = !isEdit.value
}

function getSkuThumbnail(url: any) {
  if (url && /^(https?:)?\/\//.test(String(url))) {
    return url
  }
  return defaultGoodsImage
}

/**
 * 倒数计时
 */
function getCountDownTime(val: any) {
  if (val.promotionMap) {
    let key = Object.keys(val.promotionMap).find((child: string) => {
      return child.split("-")[0] == 'SECKILL'
    })
    return val.promotionMap[key].endTime / 1000 - (new Date().getTime() / 1000)
  }
}

/**
 * 优惠明细开关
 */
function discountDetails() {
  discountDetailsFlag.value = true
}

/**
 * 长按或点击删除
 */
function changeActionTab(val: any) {
  deleteShow.value = true
  goodsVal.value = val
}

/**
 * 点击删除
 */
function deleteConfirm() {
  API_Trade.deleteSkuItem(goodsVal.value.goodsSku.id).then((res: any) => {
    if (res.statusCode == 200) {
      uni.showToast({
        title: "此商品删除成功",
        duration: 2000,
      })
      deleteShow.value = false
      getCardData()
    }
  })
}

/**
 * 删除商品
 */
function deleteGoods() {
  if (whetherChecked()) {
    var delGoodsData: any[] = []
    cartDetail.value.cartList.forEach((item: any) => {
      item.skuList.forEach((goodsItem: any) => {
        if (goodsItem.checked) {
          delGoodsData.push(goodsItem.goodsSku.id)
        }
      })
    })
    if (delGoodsData && delGoodsData.length > 0) {
      API_Trade.deleteSkuItem(delGoodsData).then((res: any) => {
        if (res.data.success) {
          uni.showToast({
            title: "删除成功!",
            icon: "none",
          })
          getCardData()
        }
      })
    } else {
      uni.showToast({
        title: "请选择删除商品，如果商品失效，请左滑无效商品删除",
        icon: "none",
      })
    }
  }
}

/**
 * 跳转到店铺
 */
function navigateToStore(val: any) {
  uni.navigateTo({
    url: "/pages/product/shopPage?id=" + val.storeId,
  })
}

/**
 * 跳转到优惠券
 */
function navigateToCoupon(val: any) {
  uni.navigateTo({
    url: "/pages/cart/coupon/couponCenter?storeId=" + val.storeId,
  })
}

/**
 * 跳转到商品
 */
function navigateToGoods(val: any) {
  uni.navigateTo({
    url:
      "/pages/product/goods?id=" +
      val.goodsSku.id +
      "&goodsId=" +
      val.goodsSku.goodsId,
  })
}

/**
 * 点击步进器回调
 */
const numChange = debounce(function (val: any) {
  updateSkuNumFun(val.goodsSku.id, val.num)
}, 1000)
/**
 * 去结算
 */
function submitOrder() {
  if (whetherChecked()) {
    navigateTo("/pages/order/fillorder?way=CART")
  }
}

/**
 * 验证是否选中商品
 */
function whetherChecked(): boolean {
  forceLogin()

  let canBuy = false
  cartDetail.value.cartList.forEach((item: any) => {
    if (item.checked) {
      canBuy = true
    } else {
      item.skuList.forEach((skuItem: any) => {
        if (skuItem.checked) {
          canBuy = true
        }
      })
    }
  })
  if (!canBuy) {
    uni.showToast({
      title: "您还没有选择商品",
      duration: 2000,
      icon: "none",
    })
    return false
  } else {
    return true
  }
}

/**
 * 跳转
 */
function navigateTo(url: string) {
  uni.navigateTo({
    url,
  })
}

/**
 * 全选
 */
function checkOut(checked?: boolean) {
  const selected = typeof checked === "boolean" ? checked : checkout.value
  API_Trade.checkAll(selected).then((result: any) => {
    if (result.data.success) {
      getCardData()
    }
  })
}

/**
 * 获取店铺选中信息
 */
function checkStoreFun(skuId: any, num: any) {
  API_Trade.checkStore(skuId, num).then((result: any) => {
    if (result.data.success) {
      getCardData()
    }
  })
}

function onStoreCheckChange(storeItem: any, checked: any) {
  checkStoreFun(storeItem.storeId, checked)
}

function onSkuCheckChange(skuItem: any, checked: any) {
  updateSkuCheckedFun(skuItem.goodsSku.id, checked)
}

/**
 * 获取购物车选中信息
 */
function updateSkuCheckedFun(skuId: any, num: any) {
  API_Trade.updateSkuChecked(skuId, num).then((result: any) => {
    if (result.data.success) {
      getCardData()
    }
  })
}

/**
 * 更新商品购物车数量
 */
function updateSkuNumFun(skuId: any, num: any) {
  API_Trade.updateSkuNum(skuId, num).then((result: any) => {
    if (result.statusCode == 200) {
      getCardData()
    } else {
      setTimeout(() => {
        getCardData()
      }, 1000)
    }
  })
}

// 数据去重一下
function getPromotion(item: any) {
  return Object.keys(item.promotionMap).map((child: string) => {
    return child.split("-")[0]
  })
}

/**
 * 获取购物车商品绑定的满额活动类型标签（满减/满折/满赠/多件优惠）
 */
function getFullDiscountTag(item: any) {
  if (!item || !item.promotionMap) return "满优惠"
  const fdKey = Object.keys(item.promotionMap).find((child: string) => child.split("-")[0] === "FULL_DISCOUNT")
  if (!fdKey) return "满优惠"
  const fdObj = item.promotionMap[fdKey]
  if (fdObj && fdObj.activityType === "FULL_COUNT_MINUS") return "多件优惠"
  if (fdObj && fdObj.activityType === "FULL_RATE") return "满折"
  if (fdObj && fdObj.activityType === "FULL_GIFT") return "满赠"
  if (fdObj && fdObj.activityType === "FULL_MINUS") return "满减"
  if (fdObj && fdObj.fullRateFlag) return "满折"
  if (fdObj && fdObj.giftFlag) return "满赠"
  return "满减"
}

/**
 * 是否展示满优惠凑单提示栏（仅在店铺内首个命中满优惠的商品上方展示，避免同一个活动的凑单条重复显示）
 */
function shouldShowPromotionNotice(shop: any, skuItem: any): boolean {
  if (!shop || !shop.promotionNotice || !skuItem || !skuItem.promotionMap) return false
  if (!getPromotion(skuItem).includes("FULL_DISCOUNT")) return false
  const firstMatch = (shop.skuList || []).find((s: any) => getPromotion(s).includes("FULL_DISCOUNT"))
  return firstMatch && firstMatch.goodsSku && skuItem.goodsSku && firstMatch.goodsSku.id === skuItem.goodsSku.id
}

/**
 * 判断 SKU 是否有专属促销标签
 */
function hasSkuPromotion(skuItem: any): boolean {
  if (!skuItem || !skuItem.promotionMap) return false
  const types = getPromotion(skuItem)
  return types.includes("SINGLE_REDUCTION") || types.includes("SECKILL")
}

/**
 * 获取商品绑定的单品立减活动
 */
function getSingleReduction(skuItem: any): any {
  if (!skuItem || !skuItem.promotionMap) return null
  const key = Object.keys(skuItem.promotionMap).find((k: string) => k.startsWith("SINGLE_REDUCTION-"))
  return key ? skuItem.promotionMap[key] : null
}

/**
 * 格式化数值文本，去除末尾无意义的零
 */
function formatNumber(val: any): string {
  if (val == null || val === "") return ""
  const num = Number(val)
  if (isNaN(num)) return String(val)
  return String(parseFloat(num.toFixed(2)))
}

/** 跳转登录页（兼容 H5 与微信小程序登录入口）。 */
function goLogin() {
  navigateToLogin()
}

/** 切回首页浏览商品。 */
function goHome() {
  uni.switchTab({
    url: '/pages/tabbar/home/index',
  })
}

/** 加载空态下方“猜你喜欢”推荐商品（仅首次空态加载一次，避免重复请求）。 */
function loadRecommendGoods() {
  if (recommendLoaded.value) return
  recommendLoaded.value = true
  getGoodsList({
    pageNumber: 1,
    pageSize: 10,
    sort: 'buyCount',
    order: 'desc',
  })
    .then((res: any) => {
      const records = res?.data?.result?.records || []
      recommendGoods.value = Array.isArray(records)
        ? records.map((item: any) => ({
            ...item,
            thumbnail: parseGoodsImageUrl(item.thumbnail),
          }))
        : []
    })
    .catch(() => {
      recommendLoaded.value = false
    })
}

/**
 * 获取购物车数据
 */
function getCardData() {
  loggedIn.value = Boolean(isLogin("auth"))
  if (loggedIn.value) {
    uni.showLoading({
      title: "加载中",
    })
    API_Trade.getCarts()
      .then((result: any) => {
        loading.value = false
        uni.stopPullDownRefresh()
        if (result.data.success) {
          cartDetail.value = result.data.result
          if (!cartDetail.value?.cartList?.length) {
            loadRecommendGoods()
          }
          let checkOuted = true
          for (let i = 0; i < cartDetail.value.cartList.length; i++) {
            let item = cartDetail.value.cartList[i]
            item.checked = item.checked == 1
            if (!item.checked) {
              checkOuted = false
            }
            item.skuList &&
              item.skuList.forEach((sku: any) => {
                sku.checked = sku.checked == 1
                if (!sku.checked) {
                  checkOuted = false
                }
                if(Object.keys(sku.promotionMap).length != 0)
                {
                  Object.keys(sku.promotionMap).forEach((pro: string, proIndex: number) => {
                    pro = pro.split('-')[0]
                    if (pro == "PINTUAN" ) {
                       Object.keys(sku.promotionMap).splice(proIndex, 1);
                    }
                  })
                }
              })
          }
          checkout.value = checkOuted
          uni.stopPullDownRefresh()
        }
      })
      .catch(() => {
        loading.value = false
        loadRecommendGoods()
      })
      .finally(() => {
        try {
          uni.hideLoading()
        } catch (e) {
          // 忽略重复关闭加载框告警
        }
      })
  } else {
     cartDetail.value = ""
     loading.value = false
     uni.stopPullDownRefresh()
     loadRecommendGoods()
  }
}
</script>

<style lang="scss">
page {
  background: #f6f7fb;
}
</style>
<style scoped lang="scss">
// #ifdef MP-WEIXIN
@import "./mp-carui.scss";
// #endif

.nav-manage-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 64rpx;
  height: 56rpx;
  padding: 0 8rpx;
  font-size: 28rpx;
  font-weight: 500;
  color: #4e5969;

  &.is-active {
    color: var(--theme-primary, #ff3c2a);
  }
}

.promotion-box {
  background: #fff;
  padding: 16rpx 0 8rpx;
}

.promotion-notice {
  margin: 0 0 0 68rpx;
  padding-right: 20rpx;
  font-size: 24rpx;
  color: #333;
  font-weight: 500;
  display: flex;
  align-items: flex-start;
  background: #fff;

  .tips {
    margin: 0 12rpx 0 0;
    background: $main-color;
    border-radius: 6rpx;
    display: inline-block;
    flex-shrink: 0;
    padding: 2rpx 12rpx;
    color: #fff;
    font-size: 20rpx;
    line-height: 32rpx;
    font-weight: 600;
  }

  .notice-desc {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    text-overflow: ellipsis;
    word-break: break-all;
    line-height: 34rpx;
  }
}

.default-color {
  color: #333;
}

.box2 {
  border-radius: 24rpx;
  padding: 24rpx 20rpx 16rpx;
  margin: 0 20rpx 20rpx;
  background: #ffffff;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.02);

  .u-checkbox {
    display: flex;
    align-items: center;
    text-align: center;
  }
}

.invalid {
  filter: grayscale(1);
  opacity: 0.8;
}

.tab {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 20rpx;
  border-bottom: 1rpx solid #f6f7f9;
}

.store-line {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  cursor: pointer;
}

.store-line-check {
  flex-shrink: 0;

  ::v-deep .u-checkbox {
    margin: 0;
  }
}

.store-name {
  font-weight: 700;
  font-size: 30rpx;
  color: #1d2129;
  margin-left: 12rpx;
}

.store-arrow {
  flex-shrink: 0;
  margin-left: 8rpx;
  font-size: 28rpx;
  color: #c9cdd4;
  line-height: 1;
}

.right-col {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  margin-left: 16rpx;

  .coupon-tag {
    font-size: 22rpx;
    font-weight: 500;
    color: $main-color;
    background: rgba(255, 60, 42, 0.08);
    border-radius: 20rpx;
    padding: 4rpx 16rpx;
    line-height: 1.3;
    display: inline-flex;
    align-items: center;
  }
}

.cart-item {
  width: 100%;
  background: #fff;

  &:not(:first-child) {
    border-top: 1rpx solid #f6f7f9;
  }
}

.goods-row {
  padding: 24rpx 0;
  display: flex;
  align-items: center;
}

.goods-config {
  display: flex;
  align-items: center;
  flex-shrink: 0;

  .check-box-wrap {
    margin-right: 12rpx;
  }

  .invalid-tag {
    display: inline-block;
    width: 60rpx;
    height: 36rpx;
    line-height: 36rpx;
    text-align: center;
    font-size: 20rpx;
    color: #86909c;
    background: #f2f3f5;
    border-radius: 6rpx;
  }

  .sku-img-wrap {
    width: 168rpx;
    height: 168rpx;
    border-radius: 12rpx;
    overflow: hidden;
    background: #f7f8fa;
    border: 1rpx solid rgba(0, 0, 0, 0.04);
  }
}

.goods-content {
  flex: 1;
  min-width: 0;
  margin-left: 20rpx;
  overflow: hidden;

  > p,
  .sp-name,
  .sp-number {
    padding-left: 0;
  }

  .sp-name {
    font-size: 28rpx;
    font-weight: 500;
    color: #1d2129;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    word-break: break-all;
  }

  .sp-type-wrap {
    margin: 8rpx 0 12rpx;
  }

  .sp-type {
    display: inline-flex;
    align-items: center;
    background: #f4f5f7;
    color: #86909c;
    font-size: 22rpx;
    padding: 4rpx 14rpx;
    border-radius: 8rpx;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    line-height: 1.3;
  }
}

.sp-number {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-sizing: border-box;

  .sp-price {
    flex-shrink: 0;

    .main-color {
      display: flex;
      align-items: baseline;
      color: $main-color;
      line-height: 1;

      .price-currency {
        font-size: 22rpx;
        font-weight: 600;
      }
      .price-int {
        font-size: 34rpx;
        font-weight: 700;
        margin-left: 2rpx;
      }
      .price-dec {
        font-size: 22rpx;
        font-weight: 600;
      }
    }
  }

  .sp-numbox {
    flex-shrink: 0;
    margin-left: auto;
  }
}

/* 步进器精致极简定制 */
::v-deep .uni-numbox {
  background: #f7f8fa;
  border-radius: 8rpx;
  border: 1rpx solid #e5e6eb;
  overflow: hidden;
  height: 48rpx;
  align-items: center;

  .uni-numbox-btns {
    width: 44rpx !important;
    height: 48rpx !important;
    background: #f7f8fa !important;
    padding: 0 !important;
    display: flex;
    align-items: center;
    justify-content: center;

    .uni-numbox--text {
      font-size: 28rpx !important;
      font-weight: 600;
      color: #4e5969 !important;
    }

    .uni-numbox--disabled {
      color: #c9cdd4 !important;
    }
  }

  .uni-numbox__value {
    width: 60rpx !important;
    height: 48rpx !important;
    font-size: 24rpx !important;
    font-weight: 600;
    color: #1d2129 !important;
    background: #ffffff !important;
    text-align: center;
  }
}

.sku-error {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #f53f3f;
}

.promotions-list {
  margin-top: 8rpx;

  > .promotions-item-seckill {
    background: var(--theme-primary-10, rgba(255, 60, 42, 0.1));
    font-size: 22rpx;
    color: $main-color;
    display: inline-flex;
    align-items: center;
    padding: 2rpx 12rpx;
    border-radius: 6rpx;
  }

  > .promotions-item-single {
    display: flex;
    align-items: center;
    margin-top: 6rpx;

    .single-tag {
      flex-shrink: 0;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: $main-color;
      border: 1rpx solid $main-color;
      border-radius: 6rpx;
      font-size: 20rpx;
      line-height: 28rpx;
      padding: 0 10rpx;
      margin-right: 10rpx;
    }

    .single-desc {
      font-size: 22rpx;
      color: #666;
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

.wrapper {
  height: 100%;
}

.content {
  padding: 20rpx 0 130rpx 0;
}

.box6 {
  justify-content: space-between;
  position: fixed;
  // #ifdef APP-PLUS || MP-WEIXIN
  bottom: 0;
  // #endif
  // #ifdef H5
  bottom: var(--window-bottom);
  // #endif
  left: 0;
  border-top: 1rpx solid rgba(0, 0, 0, 0.05);
  display: flex;
  height: 110rpx;
  align-items: center;
  width: 100%;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.03);
  backdrop-filter: blur(10px);
  color: #333;
  z-index: 99;
  padding: 0 20rpx;
  box-sizing: border-box;

  > .navL {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
    gap: 20rpx;

    .checkout-all {
      flex-shrink: 0;
    }

    ::v-deep .u-checkbox {
      margin: 0;
    }
  }

  .checkout-total {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .checkout-total-main {
    display: flex;
    align-items: baseline;
    line-height: 1.2;
  }

  .checkout-total-label {
    font-size: 26rpx;
    font-weight: 500;
    color: #4e5969;
    flex-shrink: 0;
  }

  .checkout-total-price {
    margin-left: 6rpx;
    font-weight: 700;
    color: $main-color;
    line-height: 1;
    display: flex;
    align-items: baseline;
  }

  .checkout-total-currency {
    font-size: 24rpx;
    font-weight: 600;
  }

  .checkout-total-int {
    font-size: 38rpx;
    font-weight: 700;
    letter-spacing: -0.5rpx;
  }

  .checkout-total-dec {
    font-size: 24rpx;
    font-weight: 600;
  }

  .checkout-total-discount {
    display: flex;
    align-items: center;
    margin-top: 4rpx;
    font-size: 22rpx;
    color: #86909c;
    line-height: 1.2;
  }

  .discount-details {
    margin-left: 8rpx;
    color: #ff3c2a;
    padding: 2rpx 8rpx;
    border-radius: 6rpx;
    background: rgba(255, 60, 42, 0.08);
    font-size: 20rpx;
  }
}

.settlement {
  min-width: 190rpx;
  height: 76rpx;
  line-height: 76rpx;
  padding: 0 32rpx;
  background: linear-gradient(135deg, $light-color 0%, $aider-light-color 100%);
  border-radius: 38rpx;
  text-align: center;
  font-size: 28rpx;
  font-weight: 600;
  color: #fff;
  box-shadow: 0 6rpx 16rpx rgba(255, 60, 42, 0.25);
  box-sizing: border-box;

  &.settlement-delete {
    background: #f2f3f5;
    color: #f53f3f;
    box-shadow: none;
    border: 1rpx solid rgba(245, 63, 63, 0.2);
  }

  &.settlement-disabled {
    background: #d9dbe0;
    color: #ffffff;
    box-shadow: none;
  }
}

/* 空白页与猜你喜欢推荐区（位于导航栏占位下方流式排布，避免大面积留白） */
.empty-page {
  width: 100%;
  min-height: calc(100vh - 200rpx);
  background: #f5f6f7;
  padding-bottom: calc(32rpx + var(--window-bottom));
  box-sizing: border-box;
}

.empty {
  width: 100%;
  padding: 64rpx 32rpx 52rpx;
  box-sizing: border-box;
  display: flex;
  justify-content: center;
  flex-direction: column;
  align-items: center;
  background: #fff;

  image {
    width: 220rpx;
    height: 150rpx;
    margin-bottom: 24rpx;
  }

  .empty-title {
    font-size: 28rpx;
    color: #606266;
    margin-bottom: 28rpx;
  }

  .empty-actions {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24rpx;
  }

  .empty-btn {
    min-width: 196rpx;
    height: 68rpx;
    line-height: 68rpx;
    padding: 0 36rpx;
    border-radius: 34rpx;
    font-size: 26rpx;
    font-weight: 500;
    text-align: center;
    box-sizing: border-box;

    &--primary {
      background: linear-gradient(135deg, $light-color 0%, $aider-light-color 100%);
      color: #ffffff;
      box-shadow: 0 6rpx 16rpx rgba(255, 60, 42, 0.22);
    }

    &--ghost {
      background: #ffffff;
      color: #4e5969;
      border: 1rpx solid #d9dce0;
    }
  }
}

.cart-recommend {
  padding: 28rpx 0 0;

  .recommend-header {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 20rpx;
    margin-bottom: 20rpx;
  }

  .recommend-line {
    width: 48rpx;
    height: 2rpx;
    background: #d9dce0;
  }

  .recommend-title {
    font-size: 28rpx;
    font-weight: 600;
    color: #1d2129;
  }
}

.discount-item {
  display: flex;
  margin: 40rpx 0;
  justify-content: space-between;
  > span:nth-of-type(1) {
    color: #666;
  }
  > span:nth-of-type(2) {
    color: #333;
    font-weight: bold;
  }
}
.discount-title {
  font-size: 36rpx;
  margin-top: 20rpx;
  text-align: center;
}
.discount-way {
  width: 94%;
  margin: 0 3%;
}
.discount-list {
  width: 100%;
}
</style>
