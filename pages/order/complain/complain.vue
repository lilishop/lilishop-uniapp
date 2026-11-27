<template>
  <view :style="themeStyle">
    <!-- 商品模块 -->
    <view class="seller-view">
      <view class="seller-info">
        <view class="seller-name">
          <view class="name">{{ order.storeName || "" }}</view>
          <view class="status">{{ order.serviceStatus === 'REFUSE' ? '商家拒绝售后' : order.serviceStatus === 'SELLER_TERMINATION' ? '商家终止售后' : '' }}</view>
        </view>
        <view class="order-sn">售后单号：{{ sn }}</view>
      </view>
      <u-line color="#DCDFE6"></u-line>
      <template v-for="(sku, index) in orderGoodsList" :key="index">
      <view class="goods-item-view" v-if="sku.skuId == skuId">
        <view class="goods-img">
          <u-image border-radius="6" width="131rpx" height="131rpx" :src="sku.goodsImage"></u-image>
        </view>
        <view class="goods-info">
          <view class="goods-title u-line-2">{{ sku.goodsName }}</view>
          <view class="goods-price">
            ￥{{unitPrice(sku.applyRefundPrice) }}
          </view>
        </view>
        <view class="goods-num">
          <view>x{{ sku.num }}</view>
        </view>
      </view>
      </template>
    </view>

    <!-- 投诉主题 -->
    <u-picker v-model:show="complainShow" :columns="[complainList]" keyName="label"
      @confirm="confirmComplain" @cancel="complainShow = false" />
    <!-- 投诉模块 -->
    <view class="cell">
      <view class="cell-item between" @click="complainShow = true">
        <view class="cell-title"> 投诉主题 </view>
        <view class="cell-view"> {{ complainTopic }} </view>
        <u-icon style="margin-left: 20rpx" name="arrow-down"></u-icon>
      </view>

      <view class="cell-item complain-content">
        <view class="cell-title title"> 投诉内容 </view>
        <view class="cell-view content">
          <u-textarea :maxlength="255" autoHeight count v-model="complainValue" placeholder="请说明您对售后处理的异议" />
        </view>
      </view>
      <view class="cell-item">
        <view class="cell-title"> 投诉凭证 </view>
        <view class="cell-view">
          <u-upload :file-list="uploadFileList" :auto-upload="false" width="200" @afterRead="onUploadAfterRead" :max-count="5">
          </u-upload>
        </view>
      </view>
    </view>

    <u-button type="primary" :loading="submitting" :disabled="!ready" @click="handleSubmit">提交投诉</u-button>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { getComplainReason, addComplain, getServiceDetail } from '@/api/after-sale.js'
import { handleUploadAfterRead } from '@/utils/uploadHelper.js'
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

onLoad((option) => {
  uni.setNavigationBarTitle({ title: '售后投诉' })
  sn.value = option?.afterSaleSn || ''
  loadData(sn.value)
  getReasion()
})

function onUploadAfterRead(event: any) {
  handleUploadAfterRead(event, uploadFileList.value, (urls) => {
    images.value = urls
  })
}

/** 售后资格和重复投诉最终由后端核验，提交期间阻止重复点击。 */
async function handleSubmit() {
  if (!ready.value || submitting.value) return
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
      images: images.value.join(','),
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
@import "../goods.scss";
.seller-view .seller-info {
  display: flex;
  height: auto;
  padding: 20rpx;
  flex-direction: column;
  align-items: stretch;

  .seller-name {
    height: auto;
    margin-bottom: 12rpx;
  }

  .order-sn {
    color: #606266;
    font-size: 24rpx;
    overflow-wrap: anywhere;
  }
}
.cell {
  box-sizing: border-box;
  width: 100%;
  background: #fff;
  padding: 26rpx;
}
.cell-item {
  padding: 30rpx 0;
  border-bottom: 2rpx solid #f5f7fa;
  display: flex;
  align-items: center;
}
.complain-content {
  display: flex;
  align-items: center;
  .content {
    flex: 1;
    min-width: 0;
  }
  .title {
    width: 140rpx;
  }
}

::v-deep .u-input__textarea {
  padding: 0;
}
.cell-title {
  flex-shrink: 0;
  font-weight: bold;
  margin-right: 20rpx;
}
.submit-btn {
  width: 70%;
  margin: 0 auto;
  height: 80rpx;
  line-height: 80rpx;
  color: #fff;
  text-align: center;
  background: $light-color;
  margin-top: 20px;
  border-radius: 200px;
}
</style>
