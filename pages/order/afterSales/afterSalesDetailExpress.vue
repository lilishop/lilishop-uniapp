<template>
  <view :style="themeStyle" class="mp-iphonex-bottom content">
    <up-form
      :model="form"
      ref="uForm"
      label-position="left"
      label-width="180rpx"
    >
      <view class="after-sales-goods-detail-view">
        <view class="header">
          <view>
            本次售后服务将由
            <text class="seller-name">{{ sku.storeName }}</text>
            为您提供
          </view>
        </view>
        <view>
          <view class="goods-item-view" @click="gotoGoodsDetail(sku)">
            <view class="goods-img">
              <u-image border-radius="6" width="131rpx" height="131rpx" :src="sku.image"></u-image>
            </view>
            <view class="goods-info">
              <view class="goods-title u-line-2">{{ sku.name }}</view>
              <view class="goods-price">
                <span>￥{{unitPrice(sku.price) }}</span>
                <span class="num">购买数量: {{ sku.num }} </span>
              </view>
            </view>
          </view>
        </view>
      </view>

      <scroll-view scroll-y>
        <!-- 上传凭证 -->
        <view class="opt-view">
          <view class="img-title" style="font-size: 30rpx">填写物流信息</view>
          <up-form-item label="返回方式" label-width="180rpx">
            <div style="width: 100%; text-align: right;">快递至第三方卖家</div>
          </up-form-item>
          <up-form-item label="快递公司" label-width="180rpx">
            <div style="width: 100%; text-align: right;" @click="companySelectShow = true">
              {{ form.courierCompany || '请选择快递公司' }}
            </div>
          </up-form-item>
          <up-form-item label="快递单号" label-width="180rpx">
            <u-input input-align="right" v-model="form.logisticsNo" placeholder="请输入快递单号"/>
          </up-form-item>
          <up-form-item label="发货时间" label-width="180rpx">
            <div style="width: 100%; text-align: right;" @click="timeshow = true">{{
                form.mDeliverTime || '请选择发货时间'
              }}
            </div>
          </up-form-item>
        </view>
      </scroll-view>

      <view class="submit-view">
        <u-button ripple :customStyle="{ background: lightColor, color: '#fff' }" shape="circle" @click="onSubmit">
          提交申请
        </u-button>
      </view>
    </up-form>
    <u-select mode="single-column" :list="companyList" v-model:show="companySelectShow"
              @confirm="companySelectConfirm"></u-select>
    <u-calendar
      :show="timeshow"
      mode="single"
      :closeOnClickOverlay="true"
      @confirm="onTimeConfirm"
      @close="timeshow = false"
    />
    <u-toast ref="toastRef"/>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { unitPrice } from '@/utils/filters.js'
import { getLogistics } from '@/api/address.js'
import { fillShipInfo } from '@/api/after-sale.js'
import storage from '@/utils/storage'
import { getThemeStyle } from '@/utils/theme'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const lightColor = computed(() => store.getters.lightColor)

const companySelectShow = ref(false)
const companyList = ref<any[]>([])
const timeshow = ref(false)
const form = reactive({
  courierCompany: '',
  logisticsId: '',
  logisticsNo: '',
  mDeliverTime: '',
})
const serviceDetail = reactive<{ sn: string }>({ sn: '' })
const sku = ref<any>({})
const toastRef = ref<any>(null)

onLoad((options) => {
  sku.value = storage.getAfterSaleData()
  uni.setNavigationBarTitle({ title: '服务单详情' })
  serviceDetail.sn = options?.serviceSn || ''
  fetchLogisticsList()
})

function hideLoadingIfNeeded() {
  if (store.state.isShowToast) uni.hideLoading()
}

function companySelectConfirm(e: any[]) {
  form.logisticsId = e[0].value
  form.courierCompany = e[0].label
}

function fetchLogisticsList() {
  getLogistics().then((res) => {
    if (res.data.success) {
      companyList.value = res.data.result.map((item: any) => ({
        value: item.id,
        label: item.name,
      }))
    }
  })
}

function onTimeConfirm(e: string[] | { date?: string } | string) {
  const first = Array.isArray(e) ? e[0] : e
  form.mDeliverTime = typeof first === 'string' ? first : (first?.date || '')
  timeshow.value = false
}

function onSubmit() {
  const submitForm = { ...form }
  delete submitForm.courierCompany

  if (form.logisticsId == '') {
    toastRef.value?.show({ title: '请选择快递公司', type: 'error' })
    return
  }
  if (form.logisticsNo == '') {
    toastRef.value?.show({ title: '请填写快递单号', type: 'error' })
    return
  }
  if (form.mDeliverTime == '') {
    toastRef.value?.show({ title: '请选择发货时间', type: 'error' })
    return
  }

  uni.showLoading({ title: '加载中', mask: true })
  fillShipInfo(serviceDetail.sn, submitForm).then((res) => {
    hideLoadingIfNeeded()
    if (res.statusCode === 200) {
      toastRef.value?.show({
        title: '提交成功',
        type: 'success',
        back: true,
        url: '/pages/order/myOrder?status=5',
      })
    }
  })
}

function gotoGoodsDetail(item: any) {
  uni.navigateTo({
    url: `/pages/product/goods?id=${item.skuId}&goodsId=${item.goodsId}`,
  })
}
</script>

<style lang="scss" scoped>
page,
.content {
  background: $page-color-base;
  height: 100%;
}

.mp-iphonex-bottom {
  overflow: hidden;
}

.after-sales-goods-detail-view {
  background-color: #fff;
  padding: 10rpx 0rpx;

  .header {
    background-color: #f7f7f7;
    color: #999999;
    font-size: 22rpx;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    line-height: 70rpx;

    .header-text {
      background-color: #999999;
      padding: 10rpx 30rpx;
      border-radius: 50rpx;
    }

    .seller-name {
      color: $main-color;
    }
  }

  .goods-item-view {
    display: flex;
    flex-direction: row;
    padding: 20rpx 30rpx;
    background-color: #eef1f2;

    .goods-info {
      padding-left: 30rpx;
      flex: 1;

      .goods-title {
        margin-bottom: 10rpx;
        color: $font-color-dark;
      }

      .goods-specs {
        font-size: 24rpx;
        margin-bottom: 10rpx;
        color: #666666;
      }

      .goods-price {
        display: flex;
        font-variant-numeric: tabular-nums;
        flex-direction: row;
        justify-content: space-between;
        font-size: 28rpx;
        margin-bottom: 10rpx;
        color: $light-color;

        .num {
          font-size: 24rpx;
          color: #999999;
        }
      }
    }

    .goods-num {
      width: 60rpx;
      color: $main-color;
    }
  }
}

.opt-view {
  background-color: #fff;
  padding: 40rpx 30rpx 0rpx 30rpx;

  font-size: 26rpx;

  .how-view {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    height: 80rpx;
    border-bottom: 1px solid $page-color-base;
  }

  .explain-view {
    display: flex;
    flex-direction: row;
    align-items: center;
    height: 150rpx;
  }

  .img-title {
    height: 80rpx;
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  .images-view {
    padding: 20rpx;
    display: flex;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
  }
}

.submit-view {
  position: fixed;
  z-index: 999;
  bottom: 10px;
  left: 0px;
  margin-top: 100rpx;
  height: 100rpx;
  width: 750rpx;
  align-items: center;
  padding: 0rpx 20rpx;
  color: #fff;
}
</style>
