<template>
  <view class="apply-detail-page" :class="{ 'apply-detail-page--with-footer': hasBottomAction }" :style="themeStyle" v-if="serviceDetail">
    <view class="after-sales-goods-detail-view">
      <view class="header">
        <view>
          本次售后服务将由
          <text class="seller-name">{{ serviceDetail.storeName }}</text>
          为您提供
        </view>
      </view>
      <view class="apply-info-view">
        <view class="status-info">
          <view class="status-info-box">
            <view class="status-val">{{ serviceStatusList(serviceDetail.serviceStatus) }}</view>
            <view class="status-tip">{{ statusFilter(serviceDetail.serviceStatus) }}</view>
          </view>
        </view>
        <view class="log-box-top" @click="onProgress()">
          <view class="top01">
            <view class="log-title">审核日志</view>
            <view class="log-first-show wes" v-if="logs[0]">{{ logs[0].message }}</view>
          </view>
          <u-icon name="arrow-right" size="16" color="#999"></u-icon>
        </view>
      </view>
      <view class="goods-info">
        <view class="info-box">
          <view class="goods-item-view" @click="navigateToGoodsDetail(serviceDetail)">
            <view class="goods-img">
              <u-image
                border-radius="10rpx"
                width="132rpx"
                height="132rpx"
                mode="aspectFill"
                :src="parseGoodsImageUrl(serviceDetail.goodsImage)"
              ></u-image>
            </view>
            <view class="goods-content">
              <view class="goods-title">{{ serviceDetail.goodsName }}</view>
              <view class="goods-price">
                <text class="price">¥{{ unitPrice(displayApplyRefundPrice) }}</text>
                <text class="num">申请数量 {{ serviceDetail.num }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view class="apply-detail-view">
      <view class="detail-item">
        <view class="title">服务单号</view>
        <view class="value value--copy">
          <text class="value-mono">{{ serviceDetail.sn }}</text>
          <text class="copy-pill" @click="copyText(serviceDetail.sn, '服务单号')">复制</text>
        </view>
      </view>
      <view class="detail-item">
        <view class="title">订单编号</view>
        <view class="value value--copy">
          <text class="value-mono">{{ serviceDetail.orderSn }}</text>
          <text class="copy-pill" @click="copyText(serviceDetail.orderSn, '订单编号')">复制</text>
        </view>
      </view>
      <view class="detail-item" v-if="serviceDetail.newOrderSn || serviceDetail.new_order_sn">
        <view class="title">新订单编号</view>
        <view class="value value-mono">{{ serviceDetail.newOrderSn || serviceDetail.new_order_sn }}</view>
      </view>
      <view class="detail-item">
        <view class="title">服务类型</view>
        <view class="value">{{ serviceTypeList[serviceDetail.serviceType] || serviceDetail.serviceType }}</view>
      </view>
      <view class="detail-item">
        <view class="title">申请原因</view>
        <view class="value">{{ reason || serviceDetail.reason }}</view>
      </view>
      <view class="detail-item" v-if="displayProblemDesc">
        <view class="title">问题描述</view>
        <view class="value">{{ displayProblemDesc }}</view>
      </view>
      <view class="detail-item" v-if="displayAuditRemark">
        <view class="title">商家备注</view>
        <view class="value">{{ displayAuditRemark }}</view>
      </view>

      <view class="detail-images-block" v-if="afterSaleImages.length > 0">
        <view class="detail-images-title">售后凭证</view>
        <view class="detail-images-grid">
          <view class="detail-image-item" v-for="(img, index) in afterSaleImages" :key="index">
            <u-image
              width="148rpx"
              height="148rpx"
              border-radius="10rpx"
              mode="aspectFill"
              :src="img"
              @click="preview(afterSaleImages, index)"
            ></u-image>
          </view>
        </view>
      </view>

      <!-- 仅退货退款审核通过后的流转阶段展示商家寄回地址 -->
      <view class="detail-item" v-if="showReturnAddress">
        <view class="title">收货地址</view>
        <view class="value">
          <text v-if="formattedAfterSaleAddress">{{ formattedAfterSaleAddress }}</text>
        </view>
      </view>
      <view class="detail-item" v-if="showReturnAddress">
        <view class="title">联系人</view>
        <view class="value">{{ storeAfterSaleAddress.salesConsigneeName }}</view>
      </view>
      <view class="detail-item" v-if="showReturnAddress">
        <view class="title">联系方式</view>
        <view class="value value-mono">{{
          storeAfterSaleAddress.salesConsigneeMobile
            ? secrecyMobile(storeAfterSaleAddress.salesConsigneeMobile)
            : ''
        }}</view>
      </view>

      <view v-if="refundShow">
        <view class="detail-item">
          <view class="title">申请退款金额</view>
          <view class="value value-amount">¥{{ unitPrice(displayApplyRefundPrice) }}</view>
        </view>
        <view class="detail-item" v-if="hasActualRefundPrice">
          <view class="title">实际退款金额</view>
          <view class="value value-amount">¥{{ unitPrice(displayActualRefundPrice) }}</view>
        </view>
        <view class="detail-item" v-if="displayRefundTime">
          <view class="title">退款时间</view>
          <view class="value value-mono">{{ displayRefundTime }}</view>
        </view>
        <view class="detail-item" v-if="Number(displayApplyRefundPrice) !== 0">
          <view class="title">退款方式</view>
          <view class="value">{{ refundWayFilter(serviceDetail.refundWay) }}</view>
        </view>
        <view class="detail-item" v-if="accountShow && Number(displayApplyRefundPrice) !== 0">
          <view class="title">账户类型</view>
          <view class="value">{{ accountTypeFilter(serviceDetail.accountType) }}</view>
        </view>
        <view
          class="detail-item"
          v-if="accountShow && !bankShow && serviceDetail.bankAccountNumber && Number(displayApplyRefundPrice) !== 0"
        >
          <view class="title">退款账号</view>
          <view class="value value-mono">{{ serviceDetail.bankAccountNumber }}</view>
        </view>
        <view class="detail-item" v-if="bankShow">
          <view class="title">银行开户行</view>
          <view class="value">{{ serviceDetail.bankDepositName }}</view>
        </view>
        <view class="detail-item" v-if="bankShow">
          <view class="title">银行开户名</view>
          <view class="value">{{ serviceDetail.bankAccountName }}</view>
        </view>
        <view class="detail-item" v-if="bankShow">
          <view class="title">银行账号</view>
          <view class="value value-mono">{{ serviceDetail.bankAccountNumber }}</view>
        </view>
        <view class="detail-item" v-if="displayReturnLogisticsName">
          <view class="title">回寄快递</view>
          <view class="value">{{ displayReturnLogisticsName }}</view>
        </view>
        <view class="detail-item" v-if="displayReturnLogisticsNo">
          <view class="title">回寄运单号</view>
          <view class="value value--copy">
            <text class="value-mono">{{ displayReturnLogisticsNo }}</text>
            <text class="copy-pill" @click="copyText(displayReturnLogisticsNo, '回寄运单号')">复制</text>
          </view>
        </view>
        <view class="detail-item" v-if="displayReturnDeliverTime">
          <view class="title">回寄时间</view>
          <view class="value value-mono">{{ displayReturnDeliverTime }}</view>
        </view>
      </view>
    </view>

    <!-- 底部固定操作栏（审核通过待回寄时提供填写物流入口；拒绝或终止售后时提供平台介入入口） -->
    <view class="bottom-action-bar" v-if="hasBottomAction">
      <view
        v-if="canFillExpress"
        class="bottom-action-btn"
        @click="goFillExpress"
      >
        填写退货物流
      </view>
      <view
        v-else-if="canComplain"
        class="bottom-action-btn"
        :class="{ 'bottom-action-btn--disabled': complaintLoading }"
        @click="openComplaint"
      >
        {{ complaintLoading ? '查询中...' : complaintError ? '重试查询投诉' : activeComplaintId ? '查看投诉' : '申请平台介入' }}
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import {
  unitPrice,
  parseGoodsImageUrl,
  serviceStatusList,
  secrecyMobile,
  unixToDate,
} from '@/utils/filters.js'
import {
  getServiceDetail,
  getComplain,
  getStoreAfterSaleAddress,
  getAfterSaleLog,
  getAfterSaleReason,
} from '@/api/after-sale.js'
import { safeHideLoading } from '@/utils/loadingGuard.js'
import { decodeSafePunctuation } from '@/utils/orderEvaluation.js'
import storage from '@/utils/storage.js'
import { getThemeStyle } from '@/utils/theme'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))

const reason = ref('')
const serviceTypeList: Record<string, string> = {
  CANCEL: '取消订单',
  RETURN_GOODS: '退货退款',
  EXCHANGE_GOODS: '换货',
  RETURN_MONEY: '仅退款',
}
const serviceDetail = ref<any>(null)
const logs = ref<any[]>([])
const storeAfterSaleAddress = ref<any>({})
const refundShow = ref(false)
const accountShow = ref(false)
const bankShow = ref(false)
const sn = ref('')

const displayApplyRefundPrice = computed(() => {
  const detail = serviceDetail.value
  if (!detail) return 0
  if (detail.applyRefundPrice !== null && detail.applyRefundPrice !== undefined && detail.applyRefundPrice !== '') {
    return detail.applyRefundPrice
  }
  return detail.flowPrice ?? 0
})

const displayActualRefundPrice = computed(() => {
  const detail = serviceDetail.value
  if (!detail) return null
  if (detail.actualRefundPrice !== null && detail.actualRefundPrice !== undefined && detail.actualRefundPrice !== '') {
    return detail.actualRefundPrice
  }
  if (detail.actual_price !== null && detail.actual_price !== undefined && detail.actual_price !== '') {
    return detail.actual_price
  }
  return null
})

const hasActualRefundPrice = computed(() => displayActualRefundPrice.value !== null)

const displayRefundTime = computed(() => {
  const raw = serviceDetail.value?.refundTime ?? serviceDetail.value?.refund_time
  if (!raw) return ''
  if (typeof raw === 'number' || /^\d{10,13}$/.test(String(raw))) {
    return unixToDate(raw)
  }
  return String(raw)
})

const displayProblemDesc = computed(() =>
  decodeSafePunctuation(serviceDetail.value?.problemDesc || '').trim()
)

const displayAuditRemark = computed(() =>
  decodeSafePunctuation(serviceDetail.value?.auditRemark || '').trim()
)

const displayReturnLogisticsName = computed(
  () => serviceDetail.value?.mLogisticsName || serviceDetail.value?.mlogisticsName || ''
)

const displayReturnLogisticsNo = computed(
  () => serviceDetail.value?.mLogisticsNo || serviceDetail.value?.mlogisticsNo || ''
)

const displayReturnDeliverTime = computed(
  () => serviceDetail.value?.mDeliverTime || serviceDetail.value?.mdeliverTime || ''
)

const RETURN_ADDRESS_VISIBLE_STATUSES = [
  'PASS',
  'BUYER_RETURN',
  'FULL_COURIER',
  'STOCK_IN',
  'SELLER_CONFIRM',
  'WAIT_REFUND',
  'WAIT_FOR_MANUAL',
  'REFUNDING',
  'COMPLETE',
  'COMPLETED',
]

const showReturnAddress = computed(
  () =>
    serviceDetail.value?.serviceType !== 'RETURN_MONEY' &&
    RETURN_ADDRESS_VISIBLE_STATUSES.includes(serviceDetail.value?.serviceStatus)
)

const afterSaleImages = computed(() => {
  const raw = serviceDetail.value?.afterSaleImage
  if (!raw || typeof raw !== 'string') return []
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
})

const formattedAfterSaleAddress = computed(() => {
  const path = storeAfterSaleAddress.value?.salesConsigneeAddressPath || ''
  const detail = storeAfterSaleAddress.value?.salesConsigneeDetail || ''
  return `${String(path).replace(/,/g, ' ')} ${detail}`.trim()
})

onLoad((options) => {
  uni.setNavigationBarTitle({ title: '服务单详情' })
  sn.value = options?.sn || ''
})

onShow(() => {
  if (!sn.value) return
  loadDetail()
  fetchAddress()
  fetchLog(sn.value)
  loadComplaint()
})

const activeComplaintId = ref('')
const complaintLoading = ref(false)
const complaintError = ref(false)
const canComplain = computed(() => ['REFUSE', 'SELLER_TERMINATION'].includes(serviceDetail.value?.serviceStatus))
const canFillExpress = computed(
  () =>
    serviceDetail.value?.serviceStatus === 'PASS' &&
    serviceDetail.value?.serviceType !== 'RETURN_MONEY'
)
const hasBottomAction = computed(() => canFillExpress.value || canComplain.value)

/** 返回售后详情时刷新未结束投诉，撤销或完成后可重新发起。 */
async function loadComplaint() {
  complaintLoading.value = true
  complaintError.value = false
  try {
    const res = await getComplain({ afterSaleSn: sn.value, activeOnly: true, pageNumber: 1, pageSize: 1 })
    if (!res.data.success) throw new Error('投诉查询失败')
    activeComplaintId.value = res.data.result.records?.[0]?.id || ''
  } catch {
    complaintError.value = true
  } finally {
    complaintLoading.value = false
  }
}

/** 优先查看处理中的投诉，查询失败时允许重试。 */
function openComplaint() {
  if (complaintLoading.value) return
  if (complaintError.value) return loadComplaint()
  uni.navigateTo({ url: activeComplaintId.value
    ? '/pages/order/complain/complainInfo?id=' + activeComplaintId.value
    : '/pages/order/complain/complain?afterSaleSn=' + encodeURIComponent(sn.value) })
}

/** 安全隐藏全局加载弹窗 */
function hideLoadingIfNeeded() {
  safeHideLoading()
}

/** 复制单号到剪贴板 */
function copyText(val: string, label: string) {
  if (!val) return
  uni.setClipboardData({
    data: String(val),
    success: () => {
      uni.showToast({ title: `${label}已复制`, icon: 'none' })
    },
  })
}

function statusFilter(val: string) {
  switch (val) {
    case 'APPLY':
      return '售后服务申请成功，等待商家审核'
    case 'PASS':
      return '售后服务申请审核通过'
    case 'REFUSE':
      return '售后服务申请已被商家拒绝，如有异议可申请平台介入'
    case 'SELLER_TERMINATION':
      return '商家已终止售后，如有异议可申请平台介入'
    case 'FULL_COURIER':
      return '申请售后的商品已经寄出，等待商家收货'
    case 'STOCK_IN':
      return '商家已将售后商品入库'
    case 'WAIT_FOR_MANUAL':
      return '等待平台进行人工退款'
    case 'REFUNDING':
      return '商家退款中，请您耐心等待'
    case 'COMPLETE':
    case 'COMPLETED':
      return '售后服务已完成，感谢您的支持'
    case 'ERROR_EXCEPTION':
      return '系统生成新订单异常，等待商家手动创建新订单'
    case 'CLOSED':
      return '售后服务已关闭'
    case 'WAIT_REFUND':
      return '等待平台进行退款'
    default:
      return ''
  }
}

function refundWayFilter(val: string) {
  switch (val) {
    case 'OFFLINE':
      return '账户退款'
    case 'ORIGINAL':
      return '原路退回'
    default:
      return ''
  }
}

function accountTypeFilter(val: string) {
  switch (val) {
    case 'WEIXINPAY':
      return '微信'
    case 'ALIPAY':
      return '支付宝'
    case 'BANK_TRANSFER':
      return '银行卡'
    default:
      return ''
  }
}

function preview(urls: string[], index: number | string) {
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

function fetchAddress() {
  getStoreAfterSaleAddress(sn.value).then((res) => {
    if (res.data.success) {
      storeAfterSaleAddress.value = res.data.result || {}
    }
  })
}

function fetchLog(serviceSn: string) {
  getAfterSaleLog(serviceSn).then((res) => {
    logs.value = res.data.result || []
  })
}

function fetchReasonList(serviceType: string) {
  getAfterSaleReason(serviceType).then((res) => {
    if (res.data.success) {
      reason.value = serviceDetail.value?.reason || ''
    }
  })
}

function loadDetail() {
  uni.showLoading({ title: '加载中' })
  getServiceDetail(sn.value)
    .then((res) => {
      if (!res?.data?.result) return
      serviceDetail.value = res.data.result
      if (
        serviceDetail.value.serviceType == 'RETURN_GOODS' ||
        serviceDetail.value.serviceType === 'RETURN_MONEY'
      ) {
        refundShow.value = true
      }

      accountShow.value =
        (serviceDetail.value.serviceType === 'RETURN_GOODS' ||
          serviceDetail.value.serviceType === 'ORDER_CANCEL') &&
        serviceDetail.value.refundWay === 'OFFLINE'

      bankShow.value =
        serviceDetail.value.accountType === 'BANK_TRANSFER' &&
        serviceDetail.value.refundWay === 'OFFLINE' &&
        (serviceDetail.value.serviceType === 'RETURN_GOODS' ||
          serviceDetail.value.serviceType === 'ORDER_CANCEL' ||
          serviceDetail.value.serviceType === 'RETURN_MONEY')

      fetchReasonList(serviceDetail.value.serviceType)
    })
    .finally(() => {
      hideLoadingIfNeeded()
    })
}

/** 跳转填写退货物流页，同时写入售后快照供目标页回显商品信息 */
function goFillExpress() {
  if (!serviceDetail.value?.sn) return
  storage.setAfterSaleData({
    ...serviceDetail.value,
    serviceSn: serviceDetail.value.sn,
    image: serviceDetail.value.goodsImage,
    name: serviceDetail.value.goodsName,
  })
  uni.navigateTo({
    url: `./afterSalesDetailExpress?serviceSn=${serviceDetail.value.sn}`,
  })
}

/** 跳转售后商品详情页（传递 skuId 与 goodsId） */
function navigateToGoodsDetail(item: any) {
  if (!item?.goodsId) return
  const skuQuery = item.skuId ? `id=${item.skuId}&` : ''
  uni.navigateTo({
    url: `/pages/product/goods?${skuQuery}goodsId=${item.goodsId}`,
  })
}

function onProgress() {
  uni.navigateTo({
    url: `./applyProgress?sn=${
      serviceDetail.value.sn
    }&createTime=${encodeURIComponent(serviceDetail.value.createTime)}
         &logs=${encodeURIComponent(JSON.stringify(logs.value))}&serviceStatus=${
      serviceDetail.value.serviceStatus
    }`,
  })
}
</script>

<style lang="scss" scoped>
page {
  background: $page-color-base;
}

.apply-detail-page {
  padding-bottom: 40rpx;
}

.apply-detail-page--with-footer {
  padding-bottom: calc(156rpx + env(safe-area-inset-bottom));
}

.after-sales-goods-detail-view {
  background-color: #fff;

  .header {
    background-color: #f7f7f7;
    color: #999999;
    font-size: 22rpx;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    line-height: 70rpx;

    .seller-name {
      color: $main-color;
    }
  }

  .apply-info-view {
    background: $page-color-base;
    padding-bottom: 16rpx;
  }

  .complain-action-wrap {
    margin: 16rpx 24rpx 0;
  }

  .goods-info {
    background: #fff;
  }

  .goods-item-view {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    padding: 24rpx 30rpx;
    background-color: #ffffff;

    .goods-img {
      flex-shrink: 0;
      width: 132rpx;
      height: 132rpx;
      border-radius: 10rpx;
      overflow: hidden;
      background-color: #f7f7f7;
    }

    .goods-content {
      flex: 1;
      min-width: 0;
      padding-left: 24rpx;

      .goods-title {
        margin-bottom: 12rpx;
        font-size: 26rpx;
        line-height: 1.45;
        color: $font-color-dark;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        word-break: break-all;
      }

      .goods-price {
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        font-size: 24rpx;
        color: #999999;

        .price {
          color: $light-color;
          font-size: 28rpx;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }

        .num {
          flex-shrink: 0;
          margin-left: 16rpx;
        }
      }
    }
  }
}

.status-info {
  display: flex;
  background-color: $light-color;
  padding: 32rpx 54rpx 56rpx;

  .status-info-box {
    display: flex;
    flex-direction: column;
    color: #fff;
    line-height: 1.5;

    .status-val {
      font-size: 32rpx;
      font-weight: 600;
    }

    .status-tip {
      margin-top: 12rpx;
      font-size: 24rpx;
      opacity: 0.95;
    }
  }
}

.log-box-top {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin: -36rpx 22rpx 0;
  padding: 28rpx 32rpx;
  background-color: #fff;
  border-radius: 22rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.06);

  .top01 {
    flex: 1;
    min-width: 0;
    padding-right: 16rpx;

    .log-title {
      font-size: 28rpx;
      font-weight: 600;
      color: #333;
      line-height: 1.4;
    }

    .log-first-show {
      margin-top: 12rpx;
      font-size: 22rpx;
      color: #8c8c8c;
      line-height: 1.4;
    }
  }
}

.info-box {
  background-color: #ffffff;
}

.apply-detail-view {
  background-color: #fff;
  margin: 20rpx 24rpx 0;
  padding: 8rpx 28rpx 24rpx;
  border-radius: 16rpx;
  color: #666666;

  .detail-item {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
    padding: 22rpx 0;
    font-size: 26rpx;
    border-bottom: 1rpx solid #f5f5f5;

    &:last-child {
      border-bottom: none;
    }

    .title {
      flex-shrink: 0;
      width: 180rpx;
      color: #666666;
    }

    .value {
      flex: 1;
      min-width: 0;
      text-align: right;
      color: #222222;
      word-break: break-all;
    }

    .value--copy {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 12rpx;
    }

    .value-mono {
      font-variant-numeric: tabular-nums;
    }

    .value-amount {
      color: $light-color;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    .copy-pill {
      flex-shrink: 0;
      padding: 4rpx 14rpx;
      border-radius: 999rpx;
      font-size: 20rpx;
      color: #666666;
      background-color: #f5f5f5;
      border: 1rpx solid #e6e6e6;
    }
  }

  .detail-images-block {
    padding: 22rpx 0;
    border-bottom: 1rpx solid #f5f5f5;
  }

  .detail-images-title {
    font-size: 26rpx;
    color: #666666;
    margin-bottom: 16rpx;
  }

  .detail-images-grid {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 14rpx;
  }

  .detail-image-item {
    border-radius: 10rpx;
    overflow: hidden;
  }
}

.bottom-action-bar {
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

.bottom-action-btn {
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

.bottom-action-btn--disabled {
  opacity: 0.6;
}
</style>
