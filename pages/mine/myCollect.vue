<template>
	<view class="page" :style="themeStyle">
		<u-navbar
			title="收藏"
			:fixed="true"
			:placeholder="true"
			:border="false"
			:auto-back="true"
		></u-navbar>

		<view class="tabs-wrap">
			<u-tabs
				:list="navList"
				:scrollable="false"
				:lineColor="lightColor"
				:activeStyle="{ color: lightColor, fontWeight: '600' }"
				:inactiveStyle="{ color: '#666' }"
				v-model:current="tabCurrentIndex"
				@change="onTabChange"
			></u-tabs>
		</view>

		<scroll-view
			class="list-scroll"
			scroll-y
			enable-back-to-top
			:refresher-enabled="true"
			:refresher-triggered="refreshing"
			@refresherrefresh="onRefresh"
			@scrolltolower="loadMore"
		>
			<!-- 商品 -->
			<view v-if="tabCurrentIndex === 0" class="tab-content">
				<u-empty
					v-if="!goodsLoading && goodsEmpty"
					class="empty-box"
					text="暂无收藏商品"
					mode="favor"
				></u-empty>
				<template v-else>
					<view v-if="goodsList.length" class="collect-list">
					<u-swipe-action
						v-for="(item, index) in goodsList"
						:key="item.skuId || item.goodsId || index"
						class="collect-swipe"
					>
						<u-swipe-action-item
							@open="openSwipeItem(item, 'goods')"
							:show="item.selected"
							:options="swipeOptions"
							@click="removeGoodsCollection(item)"
							:name="index"
						>
							<view class="goods" :class="{ 'is-last': index === goodsList.length - 1 }" @click="goGoodsDetail(item)">
								<u-image width="152rpx" height="152rpx" radius="16rpx" :src="item.image" mode="aspectFit">
									<template #loading><u-loading-icon></u-loading-icon></template>
								</u-image>
								<view class="goods-intro">
									<view class="goods-name wes-2">{{ item.goodsName }}</view>
									<view class="goods-price-row">
										<view class="goods-price">￥{{ unitPrice(item.price) }}</view>
										<button class="goods-more" aria-label="取消商品收藏" @click.stop="removeGoodsCollection(item)"><u-icon name="more-dot-fill" size="18" color="#8d96a2" /></button>
									</view>
								</view>
							</view>
						</u-swipe-action-item>
					</u-swipe-action>
					</view>
					<view class="load-status" v-if="goodsList.length">
						{{ goodsFinished ? '没有更多了' : goodsLoading ? '加载中...' : '上拉加载更多' }}
					</view>
				</template>
			</view>

			<!-- 店铺 -->
			<view v-else class="tab-content">
				<u-empty
					v-if="!storeLoading && storeEmpty"
					class="empty-box"
					text="暂无收藏店铺"
					mode="favor"
				></u-empty>
				<template v-else>
					<view v-if="storeList.length" class="collect-list">
					<u-swipe-action
						v-for="(item, index) in storeList"
						:key="item.id || index"
						class="collect-swipe"
					>
						<u-swipe-action-item
							@open="openSwipeItem(item, 'store')"
							:show="item.selected"
							:options="swipeOptions"
							@click="removeStoreCollection(item)"
							:name="index"
						>
							<view class="store" :class="{ 'is-last': index === storeList.length - 1 }" @click="goStoreMainPage(item.id)">
								<view class="store-logo">
									<u-image
										width="88rpx"
										height="88rpx"
										shape="circle"
										:src="item.storeLogo"
										mode="aspectFill"
									>
										<template #loading><u-loading-icon></u-loading-icon></template>
									</u-image>
								</view>
								<view class="store-info">
									<view class="store-name-row">
										<text class="store-name wes">{{ item.storeName }}</text>
										<u-tag
											v-if="item.selfOperated"
											size="mini"
											type="error"
											:color="mainColor"
											text="自营"
											plain
											shape="circle"
										/>
									</view>
									<button class="store-tip" @click.stop="removeStoreCollection(item)">取消收藏</button>
								</view>
								<button class="store-enter" @click.stop="goStoreMainPage(item.id)">进店逛逛</button>
							</view>
						</u-swipe-action-item>
					</u-swipe-action>
					</view>
					<view class="load-status" v-if="storeList.length">
						{{ storeFinished ? '没有更多了' : storeLoading ? '加载中...' : '上拉加载更多' }}
					</view>
				</template>
			</view>
		</scroll-view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { unitPrice } from '@/utils/filters.js'
import { getThemeStyle } from '@/utils/theme'
import {
	getGoodsCollection,
	getStoreCollection,
	deleteGoodsCollection,
	deleteStoreCollection,
} from '@/api/members.js'

const store = useStore()

const lightColor = computed(() => store.getters.lightColor)
const mainColor = computed(() => store.getters.mainColor)
const themeStyle = computed(() => getThemeStyle(store.state.theme))

const swipeOptions = computed(() => [
	{
		text: '取消',
		style: { backgroundColor: lightColor.value },
	},
])

const tabCurrentIndex = ref(0)
const navList = ref([
	{ name: '商品(0)' },
	{ name: '店铺(0)' },
])

const goodsParams = ref({ pageNumber: 1, pageSize: 10 })
const storeParams = ref({ pageNumber: 1, pageSize: 10 })

const goodsEmpty = ref(false)
const storeEmpty = ref(false)
const goodsList = ref<any[]>([])
const storeList = ref<any[]>([])
const goodsLoading = ref(false)
const storeLoading = ref(false)
const goodsFinished = ref(false)
const storeFinished = ref(false)
const refreshing = ref(false)
const inited = ref(false)

onShow(() => {
	if (!inited.value) {
		inited.value = true
		reloadAll()
		return
	}
	reloadCurrent()
})

function hideLoadingIfNeeded() {
	if (store.state.isShowToast) uni.hideLoading()
}

function onTabChange(e: any) {
	const index = typeof e === 'number' ? e : e?.index
	if (typeof index === 'number') {
		tabCurrentIndex.value = index
	}
	if (tabCurrentIndex.value === 0 && !goodsList.value.length && !goodsEmpty.value) {
		reloadGoods()
	}
	if (tabCurrentIndex.value === 1 && !storeList.value.length && !storeEmpty.value) {
		reloadStore()
	}
}

function onRefresh() {
	refreshing.value = true
	reloadCurrent()
}

function loadMore() {
	if (tabCurrentIndex.value === 0) {
		if (goodsLoading.value || goodsFinished.value || goodsEmpty.value) return
		goodsParams.value.pageNumber++
		fetchGoodsList()
	} else {
		if (storeLoading.value || storeFinished.value || storeEmpty.value) return
		storeParams.value.pageNumber++
		fetchStoreList()
	}
}

function reloadAll() {
	reloadGoods()
	reloadStore()
}

function reloadCurrent() {
	if (tabCurrentIndex.value === 0) {
		reloadGoods()
	} else {
		reloadStore()
	}
}

function reloadGoods() {
	goodsParams.value.pageNumber = 1
	goodsFinished.value = false
	goodsEmpty.value = false
	goodsList.value = []
	fetchGoodsList()
}

function reloadStore() {
	storeParams.value.pageNumber = 1
	storeFinished.value = false
	storeEmpty.value = false
	storeList.value = []
	fetchStoreList()
}

function openSwipeItem(val: any, type: 'goods' | 'store') {
	const targetList = type === 'goods' ? goodsList.value : storeList.value
	targetList.forEach((item) => {
		item.selected = false
	})
	val.selected = true
}

/** 商品的侧滑和更多入口共用确认与取消接口，取消弹窗不改变收藏记录。 */
function removeGoodsCollection(val: any) {
	confirmCollectionRemoval(() => {
		deleteGoodsCollection(val.skuId).then((res) => {
			if (res.statusCode === 200) {
				reloadGoods()
			}
		})
	})
}

/** 店铺的侧滑和文本入口共用确认与取消接口，不触发进店跳转。 */
function removeStoreCollection(val: any) {
	confirmCollectionRemoval(() => {
		deleteStoreCollection(val.id).then((res) => {
			if (res.statusCode === 200) {
				reloadStore()
			}
		})
	})
}

/**
 * 收藏取消前统一确认，确认后才请求接口并沿用当前分类的刷新规则。
 * @param onConfirm 实际执行商品或店铺取消收藏的操作
 */
function confirmCollectionRemoval(onConfirm: () => void) {
	uni.showModal({
		title: '取消收藏',
		content: '确认取消这条收藏记录？',
		success: ({ confirm }) => { if (confirm) onConfirm() },
	})
}

function goGoodsDetail(val: any) {
	uni.navigateTo({
		url: `/pages/product/goods?id=${val.skuId}&goodsId=${val.goodsId}`,
	})
}

function goStoreMainPage(id: string) {
	uni.navigateTo({
		url: `/pages/product/shopPage?id=${id}`,
	})
}

function fetchGoodsList() {
	if (goodsLoading.value) return
	goodsLoading.value = true
	uni.showLoading({ title: '加载中' })
	getGoodsCollection(goodsParams.value, 'GOODS')
		.then((res) => {
			goodsLoading.value = false
			refreshing.value = false
			hideLoadingIfNeeded()
			if (res.data.success) {
				const data = res.data.result
				navList.value[0].name = `商品(${data.total || 0})`
				goodsEmpty.value = !data.total
				const records = (data.records || []).map((item: any) => ({
					...item,
					selected: false,
				}))
				if (goodsParams.value.pageNumber === 1) {
					goodsList.value = records
				} else {
					goodsList.value.push(...records)
				}
				goodsFinished.value =
					!records.length || goodsList.value.length >= (data.total || 0)
			}
		})
		.catch(() => {
			goodsLoading.value = false
			refreshing.value = false
			hideLoadingIfNeeded()
		})
}

function fetchStoreList() {
	if (storeLoading.value) return
	storeLoading.value = true
	uni.showLoading({ title: '加载中' })
	getStoreCollection(storeParams.value, 'STORE')
		.then((res) => {
			storeLoading.value = false
			refreshing.value = false
			hideLoadingIfNeeded()
			if (res.data.success) {
				const data = res.data.result
				navList.value[1].name = `店铺(${data.total || 0})`
				storeEmpty.value = !data.total
				const records = (data.records || []).map((item: any) => ({
					...item,
					selected: false,
				}))
				if (storeParams.value.pageNumber === 1) {
					storeList.value = records
				} else {
					storeList.value.push(...records)
				}
				storeFinished.value =
					!records.length || storeList.value.length >= (data.total || 0)
			}
		})
		.catch(() => {
			storeLoading.value = false
			refreshing.value = false
			hideLoadingIfNeeded()
		})
}
</script>

<style lang="scss">
page { background: #f6f7fb; height: 100%; }
</style>
<style lang="scss" scoped>
/* A 紧凑列表：商品与店铺共用白卡和内缩分隔线，与足迹 B 保持一致。 */
.page { height: 100vh; display: flex; flex-direction: column; background: #f6f7fb; box-sizing: border-box; }
.tabs-wrap { flex-shrink: 0; background: #fff; }
.list-scroll { flex: 1; height: 0; min-height: 0; }
.tab-content { padding: 30rpx 20rpx calc(48rpx + env(safe-area-inset-bottom)); box-sizing: border-box; }
.collect-list { padding: 0 26rpx; border-radius: 24rpx; background: #fff; overflow: hidden; box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, .02); }
.empty-box { margin-top: 120rpx; }
.collect-swipe { display: block; background: #fff; }
.collect-swipe, :deep(.u-swipe-action), :deep(.u-swipe-action-item), :deep(.u-swipe-action-item__content) { width: 100%; }
:deep(.u-swipe-action-item__content) { overflow: hidden; background: #fff; }
.goods { display: flex; align-items: center; width: 100%; padding: 28rpx 0; box-sizing: border-box; background: #fff; border-bottom: 1rpx solid #eff0f3; }
.goods.is-last, .store.is-last { border-bottom: 0; }
.goods-intro { flex: 1; min-width: 0; min-height: 152rpx; margin-left: 26rpx; display: flex; flex-direction: column; }
.goods-name { font-size: 28rpx; font-weight: 500; color: #1d2129; line-height: 1.45; }
.goods-price-row { display: flex; align-items: center; justify-content: space-between; gap: 10rpx; margin-top: auto; padding-top: 16rpx; }
.goods-price { font-size: 36rpx; font-weight: 600; color: var(--theme-light, #ff6b35); line-height: 50rpx; }
.goods-more { flex-shrink: 0; min-width: 64rpx; min-height: 64rpx; margin: 0; padding: 0; display: flex; align-items: center; justify-content: center; background: transparent; border: 0; }
.goods-more::after, .store-tip::after, .store-enter::after { border: 0; }
.store { display: flex; align-items: center; width: 100%; padding: 36rpx 0; box-sizing: border-box; background: #fff; border-bottom: 1rpx solid #eff0f3; }
.store-logo { flex-shrink: 0; width: 88rpx; height: 88rpx; border-radius: 50%; overflow: hidden; background: #f5f5f5; }
.store-info { flex: 1; min-width: 0; margin: 0 20rpx; }
.store-name-row { display: flex; align-items: center; gap: 12rpx; min-width: 0; }
.store-name { min-width: 0; font-size: 28rpx; font-weight: 600; color: #1d2129; line-height: 44rpx; }
.store-tip { min-height: 60rpx; line-height: 44rpx; margin: 4rpx 0 0; padding: 0; background: transparent; border: 0; text-align: left; font-size: 24rpx; color: #7a8594; }
.store-enter { flex-shrink: 0; min-height: 80rpx; margin: 0; padding: 0 20rpx; border-radius: 40rpx; border: 1rpx solid var(--theme-light, #ff6b35); background: transparent; color: var(--theme-light, #ff6b35); font-size: 24rpx; line-height: 78rpx; }
.load-status { padding: 48rpx 0 0; text-align: center; font-size: 24rpx; line-height: 44rpx; color: #8a929d; }
</style>
