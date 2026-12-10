<template>
  <div class="wrapper" :style="themeStyle">
    <!-- 顶部收货/自提方式卡片（单店支持自提时展示双 Tab，多店或不支持自提时自动隐藏 Tab） -->
    <view
      class="fulfillment-card"
      :class="{ 'fulfillment-card--with-tabs': supportsSelfPick }"
      v-if="!hidePhysicalCheckout"
    >
      <!-- 双 Tab 切换栏：快递发货 / 到店自提 -->
      <view class="fulfillment-tabs" v-if="supportsSelfPick">
        <view
          class="fulfillment-tab"
          :class="{ 'fulfillment-tab--active': shippingText === 'LOGISTICS' }"
          @click="switchShippingMethod('LOGISTICS')"
        >
          <text class="fulfillment-tab__label">快递发货</text>
          <view class="fulfillment-tab__bar" v-if="shippingText === 'LOGISTICS'"></view>
        </view>
        <view
          class="fulfillment-tab"
          :class="{ 'fulfillment-tab--active': shippingText === 'SELF_PICK_UP' }"
          @click="switchShippingMethod('SELF_PICK_UP')"
        >
          <text class="fulfillment-tab__label">到店自提</text>
          <view class="fulfillment-tab__bar" v-if="shippingText === 'SELF_PICK_UP'"></view>
        </view>
      </view>

      <!-- 快递发货：收货地址面板 -->
      <view
        class="fulfillment-body"
        v-if="shippingText === 'LOGISTICS'"
        @click="clickToAddress()"
      >
        <view class="fulfillment-body__main">
          <view class="fulfillment-empty" v-if="!address || !address.id">
            <text class="fulfillment-empty__title">请选择收货地址</text>
            <text class="fulfillment-empty__desc">添加或选择收货地址后即可下单</text>
          </view>
          <view class="user-address" v-else>
            <!-- 省市区 -->
            <view class="address-meta">
              <text class="default" v-if="address.isDefault">默认</text>
              <view
                class="address-list"
                v-if="address.consigneeAddressPath && address.consigneeAddressPath.length != 0"
              >
                <text
                  class="address-item"
                  v-for="(item, index) in address.consigneeAddressPath"
                  :key="index"
                >
                  {{ item }}
                </text>
              </view>
            </view>
            <!-- 详细地址 -->
            <view class="user-address-detail wes-2">
              {{ address.detail }}
            </view>
            <!-- 姓名 手机号 -->
            <view class="address-contact">
              <text class="address-contact__name">{{ address.name }}</text>
              <text class="mobile">{{ secrecyMobile(address.mobile) }}</text>
            </view>
          </view>
        </view>
        <u-icon name="arrow-right" size="14" color="#bababa"></u-icon>
      </view>

      <!-- 到店自提：自提点信息面板 -->
      <view
        class="fulfillment-body"
        v-else
        @click="clickToStoreAddress()"
      >
        <view class="fulfillment-body__main">
          <view class="fulfillment-empty" v-if="!storeAddress || !storeAddress.id">
            <text class="fulfillment-empty__title">请选择自提点</text>
            <text class="fulfillment-empty__desc">点击选择当前店铺的到店自提门店</text>
          </view>
          <view class="pickup-info" v-else>
            <view class="pickup-header">
              <text class="pickup-tag">自提点</text>
              <text class="pickup-name wes-1">{{ storeAddress.addressName || '门店自提点' }}</text>
            </view>
            <view class="pickup-address wes-2" v-if="storeAddress.address">
              {{ storeAddress.address }}
            </view>
            <view class="pickup-contact" v-if="storeAddress.mobile">
              <text>门店电话：{{ storeAddress.mobile }}</text>
            </view>
          </view>
        </view>
        <u-icon name="arrow-right" size="14" color="#bababa"></u-icon>
      </view>

      <!-- 背景彩条 -->
      <view class="bar"></view>
    </view>

    <!-- 多店合并结算说明（多店合并时不支持跨店混合自提，给予轻提示） -->
    <view
      class="multi-store-shipping-tip"
      v-if="!hidePhysicalCheckout && isMultiStoreCheckout && !supportsSelfPick"
    >
      <u-icon name="info-circle" size="14" color="#909399"></u-icon>
      <text class="multi-store-shipping-tip__text">多店合并结算暂仅支持快递发货，如需自提请单店下单</text>
    </view>

    <view class="appointment-card" v-if="isAppointmentCheckout && appointmentCheckoutView">
      <view class="appointment-card__title">预约信息</view>
      <view class="appointment-hero">
        <view class="appointment-hero__time">{{ appointmentCheckoutView.time }}</view>
        <view class="appointment-hero__meta">
          <text>{{ appointmentCheckoutView.dateText }} {{ appointmentCheckoutView.week }}</text>
          <text v-if="appointmentCheckoutView.mode" class="appointment-tag">{{ appointmentCheckoutView.mode }}</text>
        </view>
      </view>
      <view class="appointment-form" v-if="appointmentCheckoutView.formRows.length">
        <template v-for="(row, index) in appointmentCheckoutView.formRows" :key="index">
          <view v-if="row.type === 'group'" class="appointment-group">{{ row.label }}</view>
          <view v-else class="appointment-row">
            <text class="appointment-row__label">{{ row.label }}</text>
            <text class="appointment-row__value">{{ row.value }}</text>
          </view>
        </template>
      </view>
    </view>

    <!-- 开团信息 -->
    <view class="group-box" v-if="isAssemble">
      <view class="group-title">
        <span v-if="pintuanFlage">你正在开团购买</span>
        <span v-else
          >为你加入仅差<span>{{ routerVal.parentOrder.toBeGroupedNum }}</span
          >人的团购买</span
        >
      </view>
      <view class="group">
        <view>
          <u-image
            borderRadius="50%"
            shape="square"
            class="head-img"
            width="81rpx"
            height="81rpx"
            :src="masterWay.face || userImage"
          ></u-image>
          <view class="btn-one">团长</view>
        </view>
        <view class="line"> </view>
        <view>
          <!-- 如果有最后一名，显示最后一名，没有最后一名，显示等待参团 -->
          <u-image
            class="head-img"
            v-if="endWay.face"
            :src="endWay.face"
            borderRadius="50%"
            shape="square"
            width="81rpx"
            height="81rpx"
          >
            <template #loading><view></view></template>
          </u-image>
          <u-image
            class="head-img"
            borderRadius="50%"
            shape="square"
            v-else
            width="81rpx"
            height="81rpx"
            :src="endWay.face || userImage"
          ></u-image>

          <view class="wait">{{ endWay.nickname || "等待参团" }}</view>
        </view>
      </view>
    </view>

    <!-- 店铺商品信息 -->
    <div
      class="box box2"
      v-for="(item, index) in orderMessage.cartList"
      :key="index"
    >
      <div v-if="item.checked">
        <div @click="navigateToStore(item)">
          <div class="store-name">
            <span>{{ item.storeName }}</span>
          </div>
        </div>
        <div class="promotionNotice">{{ item.promotionNotice || "" }}</div>
        <div
          class="flex goods-item"
          v-for="(val, i) in item.checkedSkuList"
          :key="i"
        >
          <div
            class="goods-image"
            @click="
              navigateTo(
                '/pages/product/goods?id=' +
                  val.goodsSku.id +
                  '&goodsId=' +
                  val.goodsSku.goodsId
              )
            "
            :span="3"
          >
            <u-image
              borderRadius="10rpx"
              width="200rpx"
              height="200rpx"
              :src="val.goodsSku.thumbnail"
              alt
            />
          </div>
          <div
            @click="
              navigateTo(
                '/pages/product/goods?id=' +
                  val.goodsSku.id +
                  '&goodsId=' +
                  val.goodsSku.goodsId
              )
            "
            class="goods-detail"
          >
            <div class="flex">
              <p class="goods-name wes-2">{{ val.goodsSku.goodsName }}</p>
              <span class="nums">x{{ val.num }}</span>
            </div>
            <view
              class="goods-specs-wrap"
              v-if="val.goodsSku && val.goodsSku.simpleSpecs"
            >
              <text class="goods-specs-tag">{{ val.goodsSku.simpleSpecs }}</text>
            </view>
            <p class="goods-prices">
              <span>¥</span>
              <span class="goods-price">{{
                goodsFormatPrice(val.purchasePrice)[0]
              }}</span>
              <span
                >.{{
                  goodsFormatPrice(val.purchasePrice)[1]
                }}</span
              >
            </p>
          </div>
        </div>
        <u-row>
          <u-col :offset="0" :span="4" @click="invoice()">发票信息</u-col>
          <u-col
            :span="8"
            class="tipsColor"
            textAlign="right"
            @click="invoice()"
          >
            <view class="coupon-col__content">
              <text class="invoice-value wes-1" v-if="receiptList"
                >{{ receiptList.receiptTitle }} -
                {{ receiptList.receiptContent }}</text
              >
              <text v-else>不开发票</text>
              <u-icon name="arrow-right" size="14" color="#909399"></u-icon>
            </view>
          </u-col>
        </u-row>
        <u-row>
          <u-col :offset="0" :span="4" class="tl">备注信息</u-col>
          <u-col :span="8" textAlign="right" class="remark-col">
            <u-input
              class="uinput"
              v-model="remarkVal[index].remark"
              border="none"
              input-align="right"
              placeholder="请输入备注信息"
            />
          </u-col>
        </u-row>
      </div>
    </div>

    <!-- 发票信息 -->
    <invoices
      :res="receiptList"
      @callbackInvoice="callbackInvoice"
      v-if="invoiceFlag"
    />

    <div class="box box5" v-if="orderMessage.priceDetailDTO">
      <div>
        <u-row>
          <u-col :span="7">商品合计</u-col>
          <u-col :span="5" class="tr tipsColor" textAlign="right">
            <span>¥{{ unitPrice(orderMessage.priceDetailDTO.goodsPrice) }}</span>
          </u-col>
        </u-row>
      </div>
      <div v-if="shippingText == 'LOGISTICS' && !hidePhysicalCheckout">
        <u-row>
          <u-col :span="7">运费</u-col>
          <u-col :span="5" class="tr tipsColor" textAlign="right">
            <span v-if="orderMessage.priceDetailDTO.freightPrice == 0"
              >包邮</span
            >
            <span v-else
              >¥{{ unitPrice(orderMessage.priceDetailDTO.freightPrice) }}</span
            >
          </u-col>
        </u-row>
      </div>
      <div v-if="promoDiscountAmount > 0">
        <u-row>
          <u-col :span="7">活动优惠（含会员优惠）</u-col>
          <u-col :span="5" class="tr" textAlign="right">
            <span class="main-color"
              >-¥{{ unitPrice(promoDiscountAmount) }}</span
            >
          </u-col>
        </u-row>
      </div>
      <u-row
        v-if="
          orderMessage.priceDetailDTO.goodsPrice != 0 &&
          orderMessage.priceDetailDTO.goodsPrice != null
        "
      >
        <u-col :offset="0" :span="7" @click="GET_Discount()">优惠券</u-col>
        <u-col
          :span="5"
          textAlign="right"
          class="coupon-col"
          @click="GET_Discount()"
        >
          <view class="coupon-col__content" v-if="couponDiscountAmount > 0">
            <text class="main-color">-¥{{ unitPrice(couponDiscountAmount) }}</text>
            <u-icon name="arrow-right" size="14" color="#909399"></u-icon>
          </view>
          <view class="coupon-col__content" v-else-if="canUseCouponCount > 0">
            <text class="main-color">{{ canUseCouponCount }} 张可用</text>
            <u-icon name="arrow-right" size="14" color="#909399"></u-icon>
          </view>
          <view class="coupon-col__content" v-else>
            <text class="muted-text">暂无可用</text>
            <u-icon name="arrow-right" size="14" color="#909399"></u-icon>
          </view>
        </u-col>
      </u-row>
      <u-row>
        <u-col :span="7" @click="openGiftCards()">使用礼品卡</u-col>
        <u-col
          :span="5"
          textAlign="right"
          class="coupon-col"
          @click="openGiftCards()"
        >
          <view class="coupon-col__content" v-if="giftCardDeductAmount > 0">
            <text class="main-color">-¥{{ unitPrice(giftCardDeductAmount) }}</text>
            <u-icon name="arrow-right" size="14" color="#909399"></u-icon>
          </view>
          <view class="coupon-col__content" v-else-if="giftCardList.length > 0">
            <text>{{ giftCardList.length }} 张可用</text>
            <u-icon name="arrow-right" size="14" color="#909399"></u-icon>
          </view>
          <view class="coupon-col__content" v-else>
            <text class="muted-text">暂无可用</text>
            <u-icon name="arrow-right" size="14" color="#909399"></u-icon>
          </view>
        </u-col>
      </u-row>
    </div>

    <!-- 配送地区没有提示 -->
    <div class="notSupportFreight" v-if="notSupportFreight.length != 0">
      <u-notice-bar
        style="width: 100%"
        icon=""
        :text="notSupportFreightNoticeText"
      >
      </u-notice-bar>
    </div>

    <!-- 结账 -->

    <div class="box6 mp-iphonex-bottom" v-if="orderMessage.priceDetailDTO">
      <view class="tabbar-left">
        <view class="summary-main" v-if="!orderMessage.priceDetailDTO.payPoint">
          <text class="summary-label" v-if="totalPromoDiscount > 0">合计:</text>
          <text class="summary-label" v-else>{{ totalGoodsCount > 0 ? `共${totalGoodsCount}件 合计:` : '合计:' }}</text>
          <view class="number">
            <text class="number-currency">¥</text>
            <text class="price">{{
              goodsFormatPrice(
                orderMessage.priceDetailDTO.flowPrice
              )[0]
            }}</text>
            <text class="number-decimal"
              >.{{
                goodsFormatPrice(
                  orderMessage.priceDetailDTO.flowPrice
                )[1]
              }}</text
            >
          </view>
        </view>
        <view class="summary-main" v-else>
          <text class="summary-label">合计:</text>
          <text class="number"
            ><text style="margin-right: 10rpx">{{
              unitPrice(orderMessage.priceDetailDTO.payPoint)
            }}</text
            >积分</text
          >
        </view>
        <view class="summary-saved" v-if="!orderMessage.priceDetailDTO.payPoint && totalPromoDiscount > 0">
          <text>{{ totalGoodsCount > 0 ? `共${totalGoodsCount}件 · ` : '' }}已优惠 ¥{{ unitPrice(totalPromoDiscount) }}</text>
        </view>
      </view>
      <div class="navRiv" @click="createTradeFun()">
        <div
          class="tabbar-right"
          :class="{ 'tabbar-right--disabled': isSubmitting }"
        >
          {{ isSubmitting ? '提交中...' : '提交订单' }}
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, watch, getCurrentInstance } from 'vue'
import { onLoad, onShow, onBackPress } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { getThemeStyle } from '@/utils/theme'
import * as API_Address from '@/api/address'
import * as API_Order from '@/api/order'
import * as API_Store from '@/api/store.js'
import * as API_Trade from '@/api/trade'
import configs from '@/config/config'
import invoices from '@/pages/order/invoice/setInvoice.vue'
import {
  unitPrice,
  goodsFormatPrice,
  secrecyMobile,
  isLogin,
} from '@/utils/filters.js'
import { hasECouponInCheckout, hasAppointmentInCheckout } from '@/utils/goodsType.js'
import { SERVICE_MODE_LABEL, formatDate } from '@/utils/appointmentGoods.js'
import { bindCheckout } from '@/api/appointment.js'
import { safeHideLoading } from '@/utils/loadingGuard.js'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const { proxy } = getCurrentInstance()!
const lightColor = computed(() => store.getters.lightColor)
const mainColor = computed(() => store.getters.mainColor)
const aiderLightColor = computed(() => store.getters.aiderLightColor)
const remark = computed(() => store.state.remark)

interface ShippingOption {
  value: string
  label: string
}

const shippingWay: ShippingOption[] = [
  { value: 'LOGISTICS', label: '快递发货' },
  { value: 'SELF_PICK_UP', label: '到店自提' },
]

const userImage = configs.defaultUserPhoto
const invoiceFlag = ref(false)
const shippingText = ref('LOGISTICS')
const shippingSwitching = ref(false)
const isSubmitting = ref(false)
const shippingMethod = ref<ShippingOption[]>([])
const isAssemble = ref(false)
const routerVal = ref<Record<string, any>>({})
const params = ref<Record<string, any>>({})
const couponList = ref('')
const address = ref<any>('')
const shopAddress = ref('')
const receiptList = ref<any>('')
const orderMessage = ref<any>('')
const data = ref('')
const remarkVal = ref<any[]>([])
const remarkVal1 = ref('')
const detail = ref('')
const endWay = ref<any>('')
const masterWay = ref<any>('')
const pintuanFlage = ref(true)
const notSupportFreight = ref<any[]>([])
const notSupportFreightNoticeText = ref('')
const storeAddress = ref<any>('')
const originOrderData = ref<any>('')

// E_COUPON 结算：免地址/免配送（hidePhysicalCheckout）；优惠券/活动/礼品卡可用（M-02）
const isECouponCheckout = computed(() => hasECouponInCheckout(orderMessage.value))
const isAppointmentCheckout = computed(() => hasAppointmentInCheckout(orderMessage.value))
const isVirtualCheckout = computed(() => orderMessage.value?.cartTypeEnum === 'VIRTUAL')
const hidePhysicalCheckout = computed(
  () => isVirtualCheckout.value || isECouponCheckout.value || isAppointmentCheckout.value
)
// 当前已勾选参与结算的店铺列表
const checkedStoreList = computed(() =>
  (orderMessage.value?.cartList || []).filter((item: any) => item && item.checked)
)
// 是否为多店合并结算场景
const isMultiStoreCheckout = computed(() => checkedStoreList.value.length > 1)
// 当前结算单店 ID（用于查询及跳转店铺自提点）
const activeSingleStoreId = computed(
  () => checkedStoreList.value[0]?.storeId || remarkVal.value[0]?.storeId || ''
)
// 当前结算是否同时支持“快递发货”与“到店自提”
const supportsSelfPick = computed(
  () =>
    shippingMethod.value.some((item) => item.value === 'SELF_PICK_UP') &&
    shippingMethod.value.some((item) => item.value === 'LOGISTICS')
)
const appointmentCheckoutContext = ref<any>(null)

const APPOINTMENT_WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function presentAppointmentFormRows(rows: any[]) {
  const result: any[] = []
  let lastGroup = ''
  rows.forEach((row) => {
    if (row?.type === 'group') {
      result.push(row)
      lastGroup = row.label || ''
      return
    }
    const matched = String(row?.label || '').match(/^(.*?)(?:\s*[（(](\d+)[）)])$/)
    if (!matched) {
      result.push(row)
      return
    }
    const group = `第${matched[2]}位`
    if (group !== lastGroup) {
      result.push({ type: 'group', label: group })
      lastGroup = group
    }
    result.push({ label: matched[1], value: row.value })
  })
  return result
}

const appointmentCheckoutView = computed(() => {
  const ctx =
    appointmentCheckoutContext.value ||
    orderMessage.value?.appointmentCheckout ||
    orderMessage.value?.appointmentContext
  if (!ctx) return null
  const date = formatDate(ctx.slotDate)
  let dateText = ''
  let week = ''
  if (date) {
    const [year, month, day] = date.split('-').map(Number)
    const current = new Date(year, month - 1, day)
    dateText = `${month}月${day}日`
    week = APPOINTMENT_WEEK_LABELS[current.getDay()] || ''
  }
  const time =
    ctx.slotStartTime && ctx.slotEndTime ? `${ctx.slotStartTime} - ${ctx.slotEndTime}` : dateText
  const mode = SERVICE_MODE_LABEL[ctx.serviceMode] || ctx.serviceMode || ''
  const formRows = []
  if (ctx.serviceAddressSnapshot) {
    formRows.push({ label: '服务地址', value: ctx.serviceAddressSnapshot })
  }
  const savedRows = Array.isArray(ctx.formRows) ? ctx.formRows : []
  if (savedRows.length) {
    formRows.push(...presentAppointmentFormRows(savedRows))
  } else {
    if (ctx.contactName) formRows.push({ label: '联系人', value: ctx.contactName })
    if (ctx.contactPhone) formRows.push({ label: '联系方式', value: ctx.contactPhone })
  }
  if (!time && !formRows.length) return null
  return { dateText, week, time, mode, formRows }
})

const giftCardList = computed(() => orderMessage.value?.canUseGiftCards || [])
const giftCardDeductAmount = computed(() => {
  const dto = orderMessage.value?.priceDetailDTO
  if (!dto) return 0
  if (orderMessage.value?.giftCardDeductTotal != null) {
    return Number(orderMessage.value.giftCardDeductTotal) || 0
  }
  return Number(dto.giftCardPrice) || 0
})
// 当前可用优惠券数量
const canUseCouponCount = computed(() =>
  Array.isArray(orderMessage.value?.canUseCoupons)
    ? orderMessage.value.canUseCoupons.length
    : 0
)
// 活动优惠金额（含付费会员商品优惠，单位：元）
const promoDiscountAmount = computed(
  () => Number(orderMessage.value?.priceDetailDTO?.discountPrice) || 0
)
// 优惠券实际抵扣金额（单位：元）
const couponDiscountAmount = computed(
  () => Number(orderMessage.value?.priceDetailDTO?.couponPrice) || 0
)
// 底部展示的促销已优惠合计（活动优惠 + 优惠券，不含储值类礼品卡抵扣，单位：元）
const totalPromoDiscount = computed(() =>
  Number((promoDiscountAmount.value + couponDiscountAmount.value).toFixed(2))
)
// 当前结算商品总件数
const totalGoodsCount = computed(() => {
  const checkedSkus = orderMessage.value?.checkedSkuList
  if (Array.isArray(checkedSkus) && checkedSkus.length > 0) {
    return checkedSkus.reduce((sum: number, item: any) => sum + (Number(item?.num) || 0), 0)
  }
  return checkedStoreList.value.reduce((storeSum: number, cart: any) => {
    const skus = Array.isArray(cart?.checkedSkuList) ? cart.checkedSkuList : []
    return (
      storeSum +
      skus.reduce((skuSum: number, item: any) => skuSum + (Number(item?.num) || 0), 0)
    )
  }, 0)
})

watch(
  remarkVal,
  (val) => {
    store.commit('setRemark', val)
  },
  { immediate: true, deep: true }
)

onLoad((val) => {
  routerVal.value = val || {}
})

onBackPress((e) => {
  if (e.from == 'backbutton') {
    const curRoute = getCurrentPages().slice(-1)[0]?.options || {}
    if (curRoute.addId) {
      uni.reLaunch({
        url: '/pages/tabbar/cart/cartList',
      })
    } else if (routerVal.value?.way === 'CART') {
      uni.switchTab({
        url: '/pages/tabbar/cart/cartList',
      })
    } else {
      uni.navigateBack()
    }
    return true
  }
  return false
})

onShow(async () => {
  isSubmitting.value = false
  uni.showLoading({
    mask: true,
  })
  try {
    appointmentCheckoutContext.value = uni.getStorageSync('appointment_checkout_context') || null
    await getOrderList()
    // E_COUPON / 预约商品不需要配送方式
    if (!isECouponCheckout.value && !isAppointmentCheckout.value) {
      await getDistribution()
      if (shippingText.value === 'SELF_PICK_UP' && !storeAddress.value?.id) {
        await ensureDefaultStoreAddress()
      }
    }
    if (routerVal.value.way == 'PINTUAN') {
      isAssemble.value = true
      routerVal.value.parentOrder = JSON.parse(
        decodeURIComponent(routerVal.value.parentOrder)
      )
      pintuanWay()
    }
  } finally {
    safeHideLoading()
  }
})

async function callbackInvoice(val: any) {
  invoiceFlag.value = false
  if (!val) return
  receiptList.value = val
  const submit = {
    way: routerVal.value.way,
    ...receiptList.value,
  }
  const receipt = await API_Order.getReceipt(submit)
  if (receipt.data.success) {
    getOrderList()
  }
}

function navigateToStore(val: any) {
  uni.navigateTo({
    url: '/pages/product/shopPage?id=' + val.storeId,
  })
}

function clickToAddress() {
  navigateTo(
    `/pages/mine/address/address?from=cart&way=${
      routerVal.value.way
    }&parentOrder=${encodeURIComponent(
      JSON.stringify(routerVal.value.parentOrder)
    )}`
  )
}

/**
 * 跳转当前结算店铺的自提点选择页
 */
function clickToStoreAddress() {
  const storeId = activeSingleStoreId.value
  if (!storeId) {
    uni.showToast({
      title: '未获取到店铺信息',
      icon: 'none',
    })
    return
  }
  navigateTo(
    `/pages/mine/address/storeAddress?from=cart&way=${routerVal.value.way}&storeId=${storeId}`
  )
}

function pintuanWay() {
  const { memberId } = routerVal.value.parentOrder
  const userInfo = isLogin()
  if (memberId) {
    endWay.value = userInfo
    masterWay.value = routerVal.value.parentOrder
    pintuanFlage.value = false
  } else {
    pintuanFlage.value = true
    masterWay.value = userInfo
  }
}

function invoice() {
  invoiceFlag.value = true
}

function openGiftCards() {
  ;(store.state as any).canUseGiftCards = giftCardList.value
  ;(store.state as any).selectedGiftCardIds = orderMessage.value?.selectedGiftCardIds || []
  navigateTo(`/pages/cart/gift-card/index?way=${routerVal.value.way}`)
}

/**
 * 跳转优惠券选择页，汇总平台券及多店合并结算下全部店铺的已选券回显状态
 */
function GET_Discount() {
  let storeIds: any[] = []
  let skus: any[] = []
  const selectedCoupon: any[] = []
  if (orderMessage.value?.platformCoupon?.memberCoupon?.id) {
    selectedCoupon.push(orderMessage.value.platformCoupon.memberCoupon.id)
  }
  if (orderMessage.value?.storeCoupons) {
    Object.values(orderMessage.value.storeCoupons).forEach((storeCoupon: any) => {
      const couponId = storeCoupon?.memberCoupon?.id
      if (couponId && !selectedCoupon.includes(couponId)) {
        selectedCoupon.push(couponId)
      }
    })
  }
  ;(orderMessage.value?.cartList || []).forEach((item: any) => {
    const skuList = item?.checkedSkuList || item?.skuList || []
    skuList.forEach((sku: any) => {
      if (sku?.storeId) {
        storeIds.push(sku.storeId)
      }
      if (sku?.goodsSku?.id) {
        skus.push(sku.goodsSku.id)
      }
    })
  })
  storeIds = Array.from(new Set(storeIds))
  skus = Array.from(new Set(skus))
  uni.setStorage({
    key: 'totalPrice',
    data: orderMessage.value.priceDetailDTO.goodsPrice,
  })
  navigateTo(
    `/pages/cart/coupon/index?way=${routerVal.value.way}&storeId=${storeIds}&skuId=${skus}&selectedCoupon=${selectedCoupon}`
  )
}

function navigateTo(url: string) {
  uni.navigateTo({
    url,
  })
}

/**
 * 提交订单：先执行收货/自提与预约前置校验，再加异步提交锁防重提交
 */
async function createTradeFun() {
  if (isSubmitting.value) {
    return
  }
  if (shippingText.value === 'SELF_PICK_UP') {
    if (!storeAddress.value || !storeAddress.value.id) {
      uni.showToast({
        title: '请选择自提点',
        duration: 2000,
        icon: 'none',
      })
      return
    }
  } else if (
    shippingText.value === 'LOGISTICS' &&
    !hidePhysicalCheckout.value
  ) {
    if (!address.value || !address.value.id) {
      uni.showToast({
        title: '请选择收货地址',
        duration: 2000,
        icon: 'none',
      })
      return
    }
  }

  let appointmentCtx: any = null
  if (isAppointmentCheckout.value) {
    appointmentCtx =
      appointmentCheckoutContext.value ||
      uni.getStorageSync('appointment_checkout_context')
    if (!appointmentCtx) {
      uni.showToast({
        title: '预约信息不完整，请返回重选时段',
        icon: 'none',
      })
      return
    }
  }

  let client
  // #ifdef H5
  client = 'H5'
  // #endif
  // #ifdef MP-WEIXIN
  client = 'WECHAT_MP'
  // #endif
  // #ifdef APP-PLUS
  client = 'APP'
  // #endif

  const submit: Record<string, any> = {
    client,
    way: routerVal.value.way,
    remark: remarkVal.value,
    parentOrderSn: '',
  }
  if (routerVal.value.parentOrder && routerVal.value.parentOrder.orderSn) {
    submit.parentOrderSn = routerVal.value.parentOrder.orderSn
  } else {
    delete submit.parentOrderSn
  }

  isSubmitting.value = true
  let redirected = false
  try {
    if (isAppointmentCheckout.value) {
      await bindCheckout(appointmentCtx)
    }
    const res = await API_Trade.createTrade(submit)
    if (res?.data?.success) {
      uni.removeStorageSync('appointment_checkout_context')
      // 以服务端返回的买家实付流水金额 flowPrice 判断是否为 0 元单，避免礼品卡等全额抵扣时误用商家结算额 billPrice
      // 使用 redirectTo 替换当前填写订单页，避免用户在收银台或订单页返回时再次回到已清空的结算页
      const actualFlowPrice =
        res.data.result?.flowPrice ??
        orderMessage.value?.priceDetailDTO?.flowPrice
      const targetUrl =
        Number(actualFlowPrice) === 0
          ? '/pages/order/myOrder?status=0'
          : `/pages/cart/payment/payOrder?trade_sn=${res.data.result.sn}`
      redirected = true
      uni.redirectTo({
        url: targetUrl,
        fail: () => {
          isSubmitting.value = false
        },
      })
    } else {
      uni.showToast({
        title: res?.data?.message || '提交订单失败',
        duration: 2000,
        icon: 'none',
      })
    }
  } catch (e: any) {
    uni.showToast({
      title:
        e?.data?.message ||
        e?.message ||
        (isAppointmentCheckout.value ? '预约信息提交失败' : '提交订单失败'),
      duration: 2000,
      icon: 'none',
    })
  } finally {
    if (!redirected) {
      isSubmitting.value = false
    }
  }
}

/**
 * 将省市区地址路径统一规整为字符串数组，兼容后端返回逗号分隔字符串或数组
 * @param path 省市区地址路径
 * @returns 规整后的地区分段数组
 */
function normalizeAddressPath(path: any): string[] {
  if (Array.isArray(path)) {
    return path.filter(Boolean)
  }
  if (typeof path === 'string' && path.trim()) {
    return path.split(',').filter(Boolean)
  }
  return []
}

/**
 * 后端结算上下文尚未绑定收货地址时，查询默认收货地址并同步绑定到交易上下文以触发运费重算
 * @returns 是否成功绑定默认收货地址
 */
async function syncDefaultShippingAddress(): Promise<boolean> {
  try {
    const res = await API_Address.getAddressDefault()
    const defaultAddr = res?.data?.result
    if (!defaultAddr?.id) {
      address.value = ''
      return false
    }
    const bindRes = await API_Trade.setAddressId(
      defaultAddr.id,
      routerVal.value.way
    )
    if (!bindRes?.data?.success) {
      address.value = ''
      return false
    }
    defaultAddr.consigneeAddressPath = normalizeAddressPath(
      defaultAddr.consigneeAddressPath
    )
    address.value = defaultAddr
    return true
  } catch (err) {
    // 默认地址查询或绑定异常时不阻断页面，允许用户手动进入地址列表选择
    address.value = ''
    return false
  }
}

async function getDistribution() {
  const shopRes = await API_Trade.shippingMethodList({
    way: routerVal.value.way,
  })
  if (shopRes.data.success) {
    const shopList = shopRes.data.result
    const way: ShippingOption[] = []
    shippingWay.forEach((item) => {
      shopList.forEach((child: string) => {
        if (item.value == child) {
          way.push(item)
        }
      })
    })
    shippingMethod.value = way
    if (way.length && !way.some((item) => item.value === shippingText.value)) {
      shippingText.value = way[0].value
    }
  }
}

/**
 * 切换到店自提且尚未选中自提点时，自动拉取当前店铺首个自提点并绑定到交易上下文
 */
async function ensureDefaultStoreAddress() {
  if (storeAddress.value?.id) {
    return
  }
  const storeId = activeSingleStoreId.value
  if (!storeId) {
    return
  }
  try {
    const addrRes = await API_Store.getStoreAddress(storeId, {
      pageNumber: 1,
      pageSize: 20,
    })
    const records = addrRes?.data?.result?.records || []
    if (records.length > 0 && records[0]?.id) {
      const firstPoint = records[0]
      await API_Trade.setStoreAddressId(firstPoint.id, routerVal.value.way)
      storeAddress.value = firstPoint
    }
  } catch (err) {
    // 拉取默认自提点失败时不阻断页面，允许用户手动点击“请选择自提点”
  }
}

/**
 * 切换配送方式（快递发货 / 到店自提），并在切到自提时自动匹配默认自提点
 * @param targetValue 目标配送方式编码（LOGISTICS / SELF_PICK_UP）
 */
async function switchShippingMethod(targetValue: string) {
  if (shippingSwitching.value || shippingText.value === targetValue) {
    return
  }
  if (!shippingMethod.value.some((item) => item.value === targetValue)) {
    return
  }
  shippingSwitching.value = true
  uni.showLoading({
    title: '切换中',
    mask: true,
  })
  try {
    const res = await API_Trade.setShipMethod({
      shippingMethod: targetValue,
      way: routerVal.value.way,
    })
    if (!res?.data?.success) {
      uni.showToast({
        title: res?.data?.message || '切换配送方式失败',
        icon: 'none',
      })
      return
    }
    shippingText.value = targetValue
    if (targetValue === 'SELF_PICK_UP') {
      await ensureDefaultStoreAddress()
    }
    await getOrderList()
  } finally {
    shippingSwitching.value = false
    safeHideLoading()
  }
}

function getSavedRemark(storeId: string, index: number, fallback = '') {
  const localAtIndex = remarkVal.value[index]
  if (localAtIndex?.storeId === storeId) {
    return localAtIndex.remark ?? ''
  }
  const localByStore = remarkVal.value.find((r) => r?.storeId === storeId)
  if (localByStore) {
    return localByStore.remark ?? ''
  }
  const fromStore = (remark.value || []).find((r: any) => r.storeId === storeId)
  if (fromStore) {
    return fromStore.remark ?? ''
  }
  return fallback ?? ''
}

async function getOrderList(skipDefaultAddressSync = false) {
  notSupportFreight.value = []
  notSupportFreightNoticeText.value = ''
  const res = await API_Trade.getCheckoutParams(routerVal.value.way)
    originOrderData.value = orderMessage.value
      ? JSON.parse(JSON.stringify(orderMessage.value))
      : null

    if (
      !res.data.result.checkedSkuList ||
      res.data.result.checkedSkuList.length === 0
    ) {
      if (!originOrderData.value?.checkedSkuList?.length) {
        uni.switchTab({
          url: '/pages/tabbar/cart/cartList',
        })
      }
    }
    if (res.data.result.skuList.length <= 0) {
      if (!originOrderData.value?.skuList?.length) {
        uni.navigateTo({
          url: '/pages/order/myOrder?status=0',
        })
      }
    }

    let repeatData
    res.data.result.cartList.forEach((item: any, index: number) => {
      repeatData = {
        remark: getSavedRemark(item.storeId, index, item.remark),
        storeId: item.storeId,
      }

      remarkVal.value[index] = repeatData
    })

    orderMessage.value = res.data.result
    ;(store.state as any).canUseCoupons = res.data.result.canUseCoupons
    ;(store.state as any).cantUseCoupons = res.data.result.cantUseCoupons
    ;(store.state as any).canUseGiftCards = res.data.result.canUseGiftCards || []
    ;(store.state as any).selectedGiftCardIds = res.data.result.selectedGiftCardIds || []

    // E_COUPON / 预约商品免地址，不自动回填 memberAddress
    if (!hasECouponInCheckout(res.data.result) && !hasAppointmentInCheckout(res.data.result)) {
      if (!res.data.result.memberAddress) {
        if (!skipDefaultAddressSync) {
          const bound = await syncDefaultShippingAddress()
          if (bound) {
            await getOrderList(true)
            return
          }
        } else {
          address.value = ''
        }
      } else {
        res.data.result.memberAddress.consigneeAddressPath = normalizeAddressPath(
          res.data.result.memberAddress.consigneeAddressPath
        )
        address.value = res.data.result.memberAddress
      }
    }
    if (res.data.result.storeAddress) {
      storeAddress.value = res.data.result.storeAddress
    } else {
      storeAddress.value = ''
    }
    const checkedCart = (res.data.result.cartList || []).find(
      (item: any) => item && item.checked
    )
    if (
      checkedCart?.deliveryMethod &&
      shippingWay.some((opt) => opt.value === checkedCart.deliveryMethod)
    ) {
      shippingText.value = checkedCart.deliveryMethod
    }
    if (
      res.data.result.notSupportFreight &&
      res.data.result.notSupportFreight.length != 0
    ) {
      notSupportFreight.value = res.data.result.notSupportFreight
      notSupportFreightNoticeText.value = '以下商品超出配送范围：'
      res.data.result.notSupportFreight.forEach((item: any) => {
        notSupportFreightNoticeText.value += item.goodsSku.goodsName
      })
    }
}
</script>
<style scoped>
page {
  background: #f7f7f7;
}
</style>
<style scoped lang="scss">
.appointment-card {
  margin-bottom: 20rpx;
  padding: 28rpx 32rpx 12rpx;
  background: #fff;
  border-radius: 40rpx;
}
.appointment-card__title {
  font-size: 26rpx;
  color: #999;
  line-height: 1.4;
}
.appointment-hero {
  margin-top: 12rpx;
}
.appointment-hero__time {
  font-size: 44rpx;
  font-weight: 600;
  color: #222;
  line-height: 1.2;
  letter-spacing: 1rpx;
}
.appointment-hero__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 14rpx;
  font-size: 26rpx;
  color: #666;
  line-height: 1.4;
}
.appointment-tag {
  padding: 2rpx 14rpx;
  border-radius: 8rpx;
  background: var(--theme-primary-10, rgba(255, 60, 42, 0.1));
  color: var(--theme-primary, #ff3c2a);
  font-size: 22rpx;
  line-height: 1.6;
}
.appointment-form {
  margin-top: 20rpx;
  border-top: 1rpx solid #f2f2f2;
}
.appointment-group {
  padding-top: 20rpx;
  font-size: 24rpx;
  color: var(--theme-primary, #ff3c2a);
  line-height: 1.4;
}
.appointment-row + .appointment-group {
  margin-top: 8rpx;
  border-top: 1rpx solid #f5f5f5;
}
.appointment-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24rpx;
  padding: 22rpx 0;
}
.appointment-row + .appointment-row {
  border-top: 1rpx solid #f5f5f5;
}
.appointment-group + .appointment-row {
  padding-top: 12rpx;
}
.appointment-row__label {
  flex: none;
  font-size: 26rpx;
  color: #999;
  line-height: 1.5;
  white-space: nowrap;
}
.appointment-row__value {
  flex: 1;
  min-width: 0;
  text-align: right;
  font-size: 28rpx;
  color: #333;
  line-height: 1.5;
  word-break: break-all;
}

.flex-8 {
  flex: 8;
}

.main-color {
  color: $main-color;
  font-weight: bold;
}

.uinput {
  width: 100%;

  ::v-deep .u-input {
    width: 100%;
  }

  ::v-deep .u-input__content__field-wrapper__field {
    text-align: right;
    font-size: 28rpx;
  }
}

.remark-col {
  display: flex;
  justify-content: flex-end;
}

.promotionNotice {
  font-size: 24rpx;
  margin: 20rpx 0;
  color: $aider-light-color;
}

.nums {
  flex: 2;
  color: $light-color;

  text-align: center;
}

.wait {
  font-size: 22rpx;
  font-family: PingFang SC, PingFang SC-Regular;
  font-weight: 400;
  color: #666666;
  text-align: center;
}

.line {
  margin-left: 14rpx;
  margin-right: 14rpx;
  margin-bottom: 50rpx;
  width: 143rpx;
  border-bottom: 2px dotted #999;
}

.tabbar-left {
  margin-left: 32rpx;
}

.btn-one,
.wait {
  margin-top: 14rpx;
}

.btn-one {
  width: 100rpx;
  height: 40rpx;
  background: $light-color;
  border-radius: 20rpx;
  font-size: 22rpx;
  font-family: PingFang SC, PingFang SC-Regular;
  font-weight: 400;
  text-align: left;
  color: #ffffff;
  text-align: center;
  line-height: 40rpx;
}

.head-img {
  width: 81rpx;
  height: 81rpx;
  margin: 0 auto;
}

.group-title {
  text-align: center;
  font-size: 28rpx;
  font-weight: 400;
  color: $light-color;
}

.group-box {
  height: 242rpx;
  align-items: center;
  display: flex;
  justify-content: center;
  flex-direction: column;
  align-items: center;
  background: #fff;
}

.group {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tr {
  text-align: right;
}

.tl {
  text-align: left;
}

::v-deep .u-col-3 {
  text-align: right;
}

.coupon-col__content {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: nowrap;
  gap: 4rpx;
  white-space: nowrap;
}

.invoice-value {
  max-width: 360rpx;
}

.muted-text {
  color: #909399;
}

.bar {
  height: 4rpx;
  overflow: hidden;
  width: 100%;
  background: url("@/pages/order/imgs/line.png") no-repeat;
}

.box2 {
  margin-top: 20rpx;
}

.notSupportFreight {
  position: fixed;

  bottom: calc(100rpx + env(safe-area-inset-bottom));
  // #ifdef H5
  bottom: 100rpx;
  // #endif
  display: flex;
  align-items: center;
  left: 0;
  background: #fdf6ec;
  height: 100rpx;
  width: 100%;
  transition: 0.35s;

  > .tips {
    margin: 0 32rpx;
  }
}

::v-deep .u-notice-bar-wrap {
  width: 100% !important;
}

.box6 {
  position: fixed;
  z-index: 20;
  bottom: 0;
  left: 0;
  width: 100%;
  min-height: 108rpx;
  padding-top: 12rpx;
  padding-bottom: calc(12rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(12rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
  margin-bottom: 0px !important;
  background: #fff;
  color: #333;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.tabbar-left {
  margin-left: 32rpx;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.summary-main {
  display: flex;
  align-items: baseline;
  gap: 8rpx;
  line-height: 1.2;
}

.summary-label {
  font-size: 24rpx;
  color: #666666;
}

.summary-saved {
  margin-top: 4rpx;
  font-size: 22rpx;
  line-height: 1.2;
  color: $main-color;
}

.tabbar-right {
  height: 80rpx;
  color: #fff;
  line-height: 80rpx;
  background: linear-gradient(91deg, $light-color 1%, $aider-light-color 99%);
  padding: 0 44rpx;
  text-align: center;
  border-radius: 400px;
  margin-right: 32rpx;
}

.tabbar-right--disabled {
  opacity: 0.65;
}

.goods-specs-wrap {
  margin-top: 10rpx;
}

.goods-specs-tag {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding: 4rpx 14rpx;
  border-radius: 8rpx;
  background: #f4f5f7;
  color: #86909c;
  font-size: 22rpx;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sp_tag {
  display: inline;
  background: #f2f2f2;
  padding: 0 20rpx 0 10rpx;
  height: 20rpx;
  line-height: 20rpx;
  font-size: 24rpx;
  color: #262626;
  border-radius: 0.4em;
}

.goods-promotion {
  float: left;
  width: 75%;
  margin: 4rpx 0;
}

.sp_tag_plain {
  margin-left: 8rpx;
  padding: 0 6rpx 0 6rpx;
  background: #fff;
  border: 1px solid $main-color;
  font-size: 24rpx;
  color: $main-color;
  border-radius: 50px;
}

.sp_tag_plain:nth-of-type(1) {
  margin-left: 0;
}

.goods-name {
  flex: 8;
  font-size: 28rpx;
}

.sp_type {
  color: $u-tips-color;
  padding: 8rpx 0;
  font-size: 24rpx;
}

.number {
  color: $main-color;
  font-size: 26rpx;
  font-weight: bold;
  display: inline-flex;
  align-items: baseline;
}

.number-currency,
.number-decimal {
  font-size: 26rpx;
}

.goods-prices {
  margin: 10rpx 0;
  color: $main-color;
  font-size: 28rpx;
  font-weight: bold;

  > .goods-price {
    font-size: 38rpx;
    padding: 0 2rpx;
  }
}

.box {
  border-radius: 40rpx;
  overflow: hidden;
  background: #fff;
  margin-bottom: 20rpx;
  color: #666;
  padding: 0 32rpx;
}

.wrapper {
  height: auto;
  background: #f7f7f7;
  padding-bottom: calc(240rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(240rpx + env(safe-area-inset-bottom));
  overflow: auto !important;
}

.store-name {
  margin-top: 32rpx;
  font-weight: 400;
  color: #333333;
}

::v-deep .u-col {
  padding: 36rpx 0 !important;
}

::v-deep .u-col-3,
.tipsColor {
  color: #333;
}

.goods-image {
  text-align: left;
  overflow: hidden;
}

.default {
  background: $main-color;
  font-size: 24rpx;
  border-radius: 8rpx;
  padding: 0rpx 12rpx;
  color: #fff;
  margin-right: 20rpx;
}

.fulfillment-card {
  background: #ffffff;
  border-radius: 0 0 36rpx 36rpx;
  overflow: hidden;
  margin-bottom: 20rpx;
  color: #666666;
}

.fulfillment-tabs {
  display: flex;
  align-items: stretch;
  background: #f0f2f5;
  padding: 12rpx 20rpx 0;
}

.fulfillment-tab {
  position: relative;
  flex: 1;
  height: 82rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666666;
  font-size: 28rpx;
  font-weight: 500;
  border-radius: 20rpx 20rpx 0 0;
}

.fulfillment-tab--active {
  background: #ffffff;
  color: #1f2329;
  font-size: 30rpx;
  font-weight: 600;
}

.fulfillment-tab__label {
  line-height: 1;
}

.fulfillment-tab__bar {
  position: absolute;
  bottom: 10rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 44rpx;
  height: 6rpx;
  border-radius: 6rpx;
  background: var(--theme-primary, $main-color);
}

.fulfillment-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 32rpx;
  background: #ffffff;
}

.fulfillment-body__main {
  flex: 1;
  min-width: 0;
  padding-right: 16rpx;
}

.fulfillment-empty {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.fulfillment-empty__title {
  font-size: 32rpx;
  font-weight: 600;
  color: #1f2329;
}

.fulfillment-empty__desc {
  font-size: 24rpx;
  color: #909399;
}

.address-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.address-contact {
  font-size: 26rpx;
  color: #606266;
}

.address-contact__name {
  color: #303133;
  font-weight: 500;
}

.pickup-info {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.pickup-header {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.pickup-tag {
  flex-shrink: 0;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  font-size: 22rpx;
  font-weight: 500;
  color: var(--theme-primary, $main-color);
  background: var(--theme-primary-10, rgba(255, 60, 42, 0.1));
}

.pickup-name {
  flex: 1;
  min-width: 0;
  font-size: 34rpx;
  font-weight: 600;
  color: #1f2329;
}

.pickup-address {
  font-size: 26rpx;
  line-height: 1.5;
  color: #606266;
}

.pickup-contact {
  font-size: 24rpx;
  color: #909399;
}

.multi-store-shipping-tip {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin: -6rpx 24rpx 18rpx;
  padding: 12rpx 20rpx;
  border-radius: 12rpx;
  background: #f2f3f5;
}

.multi-store-shipping-tip__text {
  font-size: 24rpx;
  color: #666666;
  line-height: 1.4;
}

.address-item {
  font-weight: normal;
  letter-spacing: 1rpx;
}

.user-address-detail {
  color: #333;
  font-size: 36rpx;
  font-weight: bold;
  margin: 16rpx 0;
  letter-spacing: 1rpx;
}

.mobile {
  margin-left: 20rpx;
}

.price {
  font-size: 44rpx !important;
  margin: 0 2rpx;
}

.goods-detail {
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 8;
  min-width: 0;
  margin-left: 20rpx !important;

  > p {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.goods-item {
  margin: 20rpx 0;
}

</style>
