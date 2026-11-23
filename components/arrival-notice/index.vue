<!-- SKU到货站内信登记与取消，详情和规格弹窗共用；作者 Bulbasaur；创建日期 2026-11-22。 -->
<template>
  <button v-if="eligible" class="arrival-notice" :class="{ 'arrival-notice--block': block }" :loading="busy" :disabled="busy" @click="toggle">
    {{ failed ? '重试查询到货登记' : registered ? '已登记 · 取消提醒' : '到货提醒' }}
  </button>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import storage from '@/utils/storage'
import { navigateToLogin } from '@/utils/filters'
import { getArrivalState, registerArrival, cancelArrival } from '@/api/arrival-notice'

const props = defineProps({ sku: { type: Object, required: true }, block: { type: Boolean, default: false } })
const store = useStore()
const busy = ref(false), registered = ref(false), failed = ref(false)
const eligible = computed(() => props.sku?.id && ['PHYSICAL_GOODS', 'VIRTUAL_GOODS'].includes(props.sku.goodsType)
  && props.sku.authFlag === 'PASS' && props.sku.marketEnable === 'UPPER' && Number(props.sku.quantity) <= 0)
let alive = true, version = 0, loadedOwner = ''
/** 取当前账号而非组件创建时账号，隔离退出和换号。 */
function owner() { return storage.getAccessToken() ? String(storage.getUserInfo()?.id || '') : '' }
/** 回显当前规格登记，失败后必须先重新查询，避免重复登记。 */
async function refresh() {
  const request = ++version, account = owner(), skuId = props.sku.id
  loadedOwner = account
  registered.value = false
  failed.value = false
  busy.value = false
  if (!eligible.value || !account) return
  busy.value = true
  try {
    const res = await getArrivalState(skuId)
    if (!alive || request !== version || account !== owner()) return
    if (!res.data?.success) throw new Error(res.data?.message || '查询失败')
    registered.value = !!res.data.result?.registered
  } catch {
    if (alive && request === version && account === owner()) failed.value = true
  } finally {
    if (alive && request === version) busy.value = false
  }
}
/** 按点击快照执行，响应迟到或请求期间换号时不写入新账号状态。 */
async function toggle() {
  if (busy.value) return
  if (!owner()) { navigateToLogin(); return }
  if (failed.value || loadedOwner !== owner()) { await refresh(); return }
  const account = owner(), skuId = props.sku.id, request = ++version, cancelling = registered.value
  busy.value = true
  try {
    if (!alive || request !== version || account !== owner()) return
    const res = await (cancelling ? cancelArrival(skuId) : registerArrival(skuId))
    if (!alive || request !== version || account !== owner()) return
    if (!res.data?.success) throw new Error(res.data?.message || '操作失败，请重试')
    registered.value = !cancelling
    uni.showToast({ title: cancelling ? '已取消提醒' : '登记成功，到货后站内信提醒', icon: 'none' })
    uni.$emit('goods-arrival-changed', { skuId, memberId: account })
  } catch (error) {
    if (alive && request === version && account === owner()) uni.showToast({ title: error?.message || '操作失败，请重试', icon: 'none' })
  } finally {
    if (alive && request === version) busy.value = false
  }
}
/** 同步详情与规格弹窗的两个展示实例。 */
function changed(event) { if (event?.skuId === props.sku.id && event.memberId === owner()) refresh() }
watch(() => [props.sku.id, eligible.value, store.state.userInfo?.id, store.state.hasLogin], refresh, { immediate: true })
onShow(refresh)
onMounted(() => {
  uni.$on('goods-arrival-changed', changed)
})
onBeforeUnmount(() => { alive = false; version++; uni.$off('goods-arrival-changed', changed) })
</script>

<style scoped>
.arrival-notice { display: inline-flex; align-items: center; justify-content: center; margin: 8rpx; padding: 0 24rpx; min-height: 76rpx; border-radius: 40rpx; color: #fff; background: var(--theme-primary, #ff3c2a); font-size: 26rpx; line-height: 1.5; }
.arrival-notice::after { border: none; }
.arrival-notice--block { display: flex; width: 100%; height: 80rpx; min-height: 80rpx; margin: 0; box-sizing: border-box; }
</style>
