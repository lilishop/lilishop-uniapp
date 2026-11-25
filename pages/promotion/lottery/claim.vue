<!-- 商品领奖及履约详情，复用现有地址管理与物流配置。作者 Bulbasaur，2026-11-24。 -->
<template>
  <view class="claim-page" :style="themeStyle">
    <view v-if="loading" class="state">加载中…</view>
    <view v-else-if="failed" class="state" @click="load">奖品信息加载失败，点击重试</view>
    <template v-else-if="claim">
      <view class="card prize-card">
        <image v-if="claim.goodsImage" class="goods-image" :src="claim.goodsImage" mode="aspectFit" />
        <view class="prize-content"><view class="prize-name">{{ claim.prizeName }}</view><view>{{ claim.goodsName }}</view><view class="muted">{{ claim.goodsSpecs }}</view></view>
      </view>
      <view class="card">
        <view class="status">{{ statusText }}</view><view class="muted">{{ claim.activityName }}</view>
        <view v-if="claim.status === 'PENDING_ADDRESS'" class="deadline">请于 {{ claim.deadline }} 前填写收货信息</view>
        <view v-if="claim.status === 'EXPIRED'" class="muted">已超过14天领奖期限，无法再填写地址</view>
      </view>
      <view v-if="claim.status === 'PENDING_ADDRESS'" class="card">
        <view class="section-title">收货信息</view>
        <view v-if="selectedAddress" class="address" @click="chooseAddress"><view>{{ selectedAddress.name }}　{{ selectedAddress.mobile }}</view><view class="muted">{{ selectedAddress.consigneeAddressPath }} {{ selectedAddress.detail }}</view><text class="change">更换地址 ›</text></view>
        <view v-else class="address empty-address" @click="chooseAddress">选择收货地址 ›</view>
        <button class="primary" :disabled="busy || !selectedAddress" :loading="busy" @click="submit">提交收货信息</button>
      </view>
      <view v-else-if="claim.receiverName" class="card">
        <view class="section-title">收货信息</view><view>{{ claim.receiverName }}　{{ claim.receiverMobile }}</view><view class="muted">{{ claim.addressPath }} {{ claim.addressDetail }}</view>
      </view>
      <view v-if="claim.orderSn" class="card"><view class="section-title">奖品订单</view><view>{{ claim.orderSn }}</view><button class="primary" @click="openOrder">查看订单</button></view>
      <view v-else-if="claim.status === 'PENDING_SHIPMENT'" class="card"><button class="primary" :loading="busy" :disabled="busy" @click="createOrder">生成奖品订单</button></view>
      <view v-if="claim.logisticsNo" class="card">
        <view class="section-title">物流信息</view><view>{{ claim.logisticsName }}</view><view class="logistics-no" @click="copyLogistics">{{ claim.logisticsNo }}　<text class="change">复制</text></view><view class="muted">发货时间：{{ claim.shippedAt }}</view>
        <button v-if="claim.status === 'SHIPPED'" class="primary" :loading="busy" :disabled="busy" @click="receive">确认收货</button>
      </view>
    </template>
  </view>
</template>
<script setup>
import { ref, computed, onBeforeUnmount } from 'vue';
import { onLoad, onShow, onHide } from '@dcloudio/uni-app';
import { useStore } from '@/store';
import { getThemeStyle } from '@/utils/theme';
import { tipsToLogin } from '@/utils/filters.js';
import storage from '@/utils/storage';
import { lotteryClaimDetail, submitLotteryAddress, receiveLotteryPrize } from '@/api/lottery';
const store = useStore(), themeStyle = computed(() => getThemeStyle(store.state.theme));
const claimId = ref(''), claim = ref(null), selectedAddress = ref(null), loading = ref(true), failed = ref(false), busy = ref(false);
let version = 0, alive = true, visible = true, owner = '';
const statusText = computed(() => ({ PENDING_ADDRESS: '待填写收货信息', PENDING_SHIPMENT: '收货信息已提交，等待发货', SHIPPED: '奖品已发货', COMPLETED: '已确认收货', EXPIRED: '领奖已过期' }[claim.value?.status] || ''));
/** 当前会员用于隔离切换账号后的异步结果。 */
function account() { return String(storage.getUserInfo()?.id || ''); }
/** 查询本人履约状态，丢弃旧页面及旧账号响应，不在客户端计算领奖资格。 */
async function load() {
  if (!claimId.value) { loading.value = false; failed.value = true; return; }
  if (!tipsToLogin('normal')) { loading.value = false; claim.value = null; return; }
  const user = account(), current = ++version; owner = user; loading.value = true; failed.value = false;
  try {
    const res = await lotteryClaimDetail(claimId.value);
    if (!alive || !visible || current !== version || user !== account()) return;
    if (!res.data?.success) throw new Error();
    claim.value = res.data.result;
  } catch { if (alive && current === version && user === account()) { claim.value = null; failed.value = true; } }
  finally { if (alive && current === version) loading.value = false; }
}
/** 复用地址管理的选择模式，回传仅供展示，后端提交时重新读取地址。 */
function chooseAddress() {
  if (busy.value) return;
  const user = account();
  uni.navigateTo({ url: '/pages/mine/address/addressManage?select=1', events: { selectAddress(address) { if (alive && user === account() && user === owner) selectedAddress.value = address; } } });
}
/** 确认后冻结地址，成功替换当前页进入奖品订单；失败保留选择供重试，过期及归属由后端校验。 */
async function submit() {
  if (busy.value || !selectedAddress.value) return;
  busy.value = true;
  const user = account(), current = version, addressId = selectedAddress.value.id;
  const confirmed = await confirm('确认收货信息', '提交后收货地址不可修改，是否确认？');
  if (!alive || !visible || current !== version || user !== account()) return;
  if (!confirmed) { busy.value = false; return; }
  try {
    const res = await submitLotteryAddress(claimId.value, addressId);
    if (!alive || !visible || current !== version || user !== account()) return;
    if (res.data?.success) { claim.value = res.data.result; selectedAddress.value = null; uni.showToast({ title: '提交成功', icon: 'success' }); leaveClaim(); }
  } catch { /* 保留已选地址，重复提交由服务端防重。 */ }
  finally { if (alive && current === version && user === account()) busy.value = false; }
}
/** 已提交地址但没有订单的记录可显式重试，后端沿用冻结地址与固定订单主键防重。 */
async function createOrder() {
  if (busy.value || claim.value?.orderSn || claim.value?.status !== 'PENDING_SHIPMENT') return;
  busy.value = true;
  const user = account(), current = version;
  try {
    const res = await submitLotteryAddress(claimId.value, claim.value.addressId);
    if (alive && visible && current === version && user === account() && res.data?.success) { claim.value = res.data.result; leaveClaim(); }
  } catch { /* 保留冻结地址供原请求安全重试。 */ }
  finally { if (alive && current === version && user === account()) busy.value = false; }
}
/** 提交或生成订单成功后关闭领奖页，进入关联订单详情；无订单编号时进入我的订单列表。 */
function leaveClaim() {
  const orderSn = claim.value?.orderSn;
  uni.redirectTo({ url: orderSn ? '/pages/order/orderDetail?sn=' + encodeURIComponent(orderSn) : '/pages/order/myOrder' });
}
/** 进入现有订单详情，商品发货、物流及确认收货均走订单履约。 */
function openOrder() { if (!busy.value && claim.value?.orderSn) uni.navigateTo({ url: '/pages/order/orderDetail?sn=' + encodeURIComponent(claim.value.orderSn) }); }
/** 本人确认已收到奖品，服务端通过关联订单统一完成与结算。 */
async function receive() {
  if (busy.value || claim.value?.status !== 'SHIPPED') return;
  busy.value = true;
  const user = account(), current = version;
  const confirmed = await confirm('确认收货', '确认已经收到奖品？');
  if (!alive || !visible || current !== version || user !== account()) return;
  if (!confirmed) { busy.value = false; return; }
  try { const res = await receiveLotteryPrize(claimId.value); if (alive && visible && current === version && user === account() && res.data?.success) claim.value = res.data.result; }
  catch { /* 保留已发货状态，重新确认由服务端防重。 */ }
  finally { if (alive && current === version && user === account()) busy.value = false; }
}
/** 原生确认框仅收集用户确认，弹窗失败视为取消。 */
function confirm(title, content) { return new Promise(resolve => uni.showModal({ title, content, success: result => resolve(result.confirm), fail: () => resolve(false) })); }
/** 使用现有剪贴板能力复制实际运单号。 */
function copyLogistics() { if (claim.value?.logisticsNo) uni.setClipboardData({ data: claim.value.logisticsNo }); }
onLoad(options => { claimId.value = String(options?.id || ''); });
onShow(() => { visible = true; if (owner !== account()) { claim.value = null; selectedAddress.value = null; busy.value = false; } load(); });
onHide(() => { visible = false; version++; busy.value = false; });
onBeforeUnmount(() => { alive = false; version++; });
</script>
<style scoped>
.claim-page { min-height: calc(100vh - var(--window-top, 0px)); background: #f7f8fa; padding: 24rpx 24rpx calc(32rpx + env(safe-area-inset-bottom)); box-sizing: border-box; font-size: 28rpx; color: #333; }
.card { padding: 32rpx; margin-bottom: 24rpx; border-radius: 20rpx; background: #fff; line-height: 1.8; overflow-wrap: anywhere; }
.state { padding: 80rpx 24rpx; text-align: center; color: #909399; }
.prize-card { display: flex; gap: 24rpx; align-items: center; }.goods-image { width: 130rpx; height: 130rpx; flex-shrink: 0; }.prize-content { flex: 1; min-width: 0; }.prize-name, .section-title { font-weight: 600; font-size: 30rpx; }.section-title { margin-bottom: 20rpx; }
.muted { color: #909399; font-size: 26rpx; margin-top: 10rpx; }.status, .change { color: var(--theme-primary, #ff5626); }.deadline { color: #b94028; margin-top: 12rpx; font-size: 26rpx; }.address { padding: 12rpx 0 20rpx; }.empty-address { color: #909399; }.primary { margin-top: 24rpx; border: 0; border-radius: 40rpx; background: var(--theme-primary, #ff5626); color: #fff; font-size: 28rpx; }.primary::after { border: none; }.primary[disabled] { background: #e3e5e8; color: #999; }.logistics-no { margin-top: 12rpx; }
</style>
