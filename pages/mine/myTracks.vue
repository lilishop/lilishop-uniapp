<template>
	<view :style="themeStyle" class="myTracks">
		<u-navbar
			title="我的足迹"
			:fixed="true"
			:placeholder="true"
			:auto-back="true"
		></u-navbar>
		<view v-if="trackList.length" class="tracks-toolbar">
			<text class="tracks-summary">{{ isEdit ? `已选 ${selectedCount} 件` : '最近浏览' }}</text>
			<button class="edit" @click="toggleEdit">{{ isEdit ? '完成' : '管理' }}</button>
		</view>
		<u-empty text="暂无历史记录" style="margin-top:200rpx;" mode="history" v-if="isEmpty"></u-empty>
		<view v-else class="tracks-list" :class="{ 'is-editing': isEdit }">
			<view class="tracks-card">
				<u-swipe-action
					v-for="(item, index) in trackList"
					:key="item.id || index"
					class="myTracks-swipe"
				>
					<u-swipe-action-item
						:show="item.show"
						:name="index"
						@click="deleteTracks"
						@open="openSwipe"
						:options="swipeOptions"
					>
						<view class="myTracks-item" :class="{ 'is-last': index === trackList.length - 1 }">
							<u-checkbox-group v-if="isEdit" class="store-line-check">
								<u-checkbox
									usedAlone
									shape="circle"
									:active-color="lightColor"
									v-model:checked="item.checked"
									@change="onTrackCheckChange(item)"
								></u-checkbox>
							</u-checkbox-group>
							<view class="myTracks-item-img" @click.stop="navigateToDetail(item)">
								<image v-if="item.thumbnail" class="track-thumb-img" mode="aspectFit" :src="item.thumbnail"></image>
							</view>
							<view class="myTracks-item-content" @click.stop="navigateToDetail(item)">
								<view class="myTracks-item-title">{{ item.goodsName }}</view>
								<view
									v-if="getStoreName(item)"
									class="myTracks-item-store"
									@click.stop="navigateToStore(item)"
								>{{ getStoreName(item) }}</view>
								<view class="myTracks-item-price">￥{{ unitPrice(item.price) }}</view>
							</view>
						</view>
					</u-swipe-action-item>
				</u-swipe-action>
			</view>
		</view>
		<view v-if="isEdit && trackList.length" class="tracks-actions">
			<u-checkbox usedAlone shape="circle" :active-color="lightColor" v-model:checked="allChecked" label="全选" :label-size="13" />
			<button class="submit" :disabled="!selectedCount" @click="deleteSelectedTracks">删除{{ selectedCount ? `（${selectedCount}）` : '' }}</button>
		</view>

	</view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow, onReachBottom, onPullDownRefresh } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { unitPrice } from '@/utils/filters.js'
import { myTrackList, deleteHistoryListId } from '@/api/members.js'
import { getStoreBaseInfo } from '@/api/store.js'
import { getThemeStyle } from '@/utils/theme'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const lightColor = computed(() => store.getters.lightColor)

const isEdit = ref(false)
const isEmpty = ref(false)
const params = ref({
	pageNumber: 1,
	pageSize: 10,
	order: 'desc',
	sort: 'updateTime',
})
const swipeOptions = [{ text: '删除', style: { backgroundColor: '#dd524d' } }]
const trackList = ref<any[]>([])
const storeNameMap = ref<Record<string, string>>({})
// 全选只针对当前已加载足迹；后续分页新增的记录保持未选，防止误删未查看的商品。
const selectedCount = computed(() => trackList.value.filter(item => item.checked).length)
const allChecked = computed({
	get: () => trackList.value.length > 0 && selectedCount.value === trackList.value.length,
	set: (checked: boolean) => trackList.value.forEach(item => { item.checked = checked }),
})

/** 切换管理模式时清理勾选与侧滑状态，避免返回浏览后遗留删除选择。 */
function toggleEdit() {
	isEdit.value = !isEdit.value
	trackList.value.forEach(item => { item.checked = false; item.show = false })
}

onReachBottom(() => {
	params.value.pageNumber++
	fetchTrackList()
})

onShow(() => {
	params.value.pageNumber = 1
	trackList.value = []
	fetchTrackList()
})

onPullDownRefresh(() => {
	params.value.pageNumber = 1
	trackList.value = []
	fetchTrackList()
})

function getStoreName(item: any) {
	return item.storeName || storeNameMap.value[item.storeId] || ''
}

async function enrichStoreNames(records: any[]) {
	const storeIds = [
		...new Set(
			records
				.filter((item) => !item.storeName && item.storeId)
				.map((item) => item.storeId)
		),
	].filter((storeId) => !storeNameMap.value[storeId])

	await Promise.all(
		storeIds.map(async (storeId) => {
			try {
				const res = await getStoreBaseInfo(storeId)
				const name = res.data?.result?.storeName
				if (name) {
					storeNameMap.value[storeId] = name
				}
			} catch {
				// ignore
			}
		})
	)
}

function onTrackCheckChange(_val: any) {
	// 勾选状态由 v-model:checked 维护
}

/** 将当前勾选的商品交给统一删除入口，提交前仍需用户确认。 */
function deleteSelectedTracks() {
	const ids = trackList.value.filter((item) => item.checked).map((item) => item.goodsId)
	if (!ids.length) {
		uni.showToast({ title: '请选择删除数据', icon: 'none' })
		return
	}
	deleteTracks(0, ids)
}

function navigateToStore(val: any) {
	uni.navigateTo({ url: `/pages/product/shopPage?id=${val.storeId}` })
}

function openSwipe(index: number) {
	trackList.value[index].show = true
	trackList.value.forEach((val, idx) => {
		if (index !== idx) val.show = false
	})
}

function navigateToDetail(item: any) {
	uni.navigateTo({
		url: `/pages/product/goods?id=${item.id}&goodsId=${item.goodsId}`,
	})
}

function fetchTrackList() {
	uni.showLoading({ title: '加载中' })
	myTrackList(params.value).then(async (res) => {
		uni.stopPullDownRefresh()
		uni.hideLoading()
		if (res.statusCode === 200) {
			const records = res.data.result.records || []
			records.forEach((item: any) => {
				item.show = false
				item.checked = false
			})

			if (!records.length) {
				if (trackList.value.length === 0) {
					isEmpty.value = true
				}
			} else {
				isEmpty.value = false
				await enrichStoreNames(records)
				trackList.value.push(...records)
			}
		}
	})
}

/** 侧滑单删和批量删除共用确认步骤；取消时不请求接口，也不丢失勾选记录。 */
function deleteTracks(e: any, ids?: any) {
	const index = typeof e === 'object' ? (e.name != null ? e.name : e.index) : e
	const goodsId = ids || trackList.value[index]?.goodsId
	if (!goodsId) return
	uni.showModal({
		title: '删除足迹',
		content: '确认删除所选浏览记录？',
		success: ({ confirm }) => {
			if (!confirm) return
			deleteHistoryListId(goodsId).then((res) => {
				if (res.data.code === 200) {
					trackList.value = []
					params.value.pageNumber = 1
					fetchTrackList()
				} else {
					uni.showToast({
						title: res.data.message,
						duration: 2000,
						icon: 'none',
					})
				}
			})
		},
	})
}
</script>

<style>
page { background: #f6f7fb; }
</style>
<style lang="scss" scoped>
/* B 紧凑列表：共用白卡容器，管理入口避开微信胶囊。 */
.myTracks { width: 100%; min-height: 100vh; background: #f6f7fb; box-sizing: border-box; }
.tracks-toolbar { display: flex; align-items: center; justify-content: space-between; min-height: 112rpx; padding: 0 28rpx; }
.tracks-summary { font-size: 26rpx; line-height: 40rpx; color: #687484; }
.edit { margin: 0 -12rpx 0 0; padding: 0 16rpx; min-height: 88rpx; line-height: 88rpx; font-size: 28rpx; background: transparent; color: #4e5969; border: 0; }
.edit::after, .submit::after { border: 0; }
.tracks-list { padding: 0 20rpx 48rpx; box-sizing: border-box; }
.tracks-list.is-editing { padding-bottom: calc(160rpx + env(safe-area-inset-bottom)); }
.tracks-card { padding: 0 26rpx; border-radius: 24rpx; overflow: hidden; background: #fff; box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, .02); }
.myTracks-swipe { display: block; background: #fff; }
:deep(.u-swipe-action), :deep(.u-swipe-action-item), :deep(.u-swipe-action-item__content) { width: 100%; }
:deep(.u-swipe-action-item__content) { overflow: hidden; background: #fff; }
.myTracks-item { width: 100%; padding: 28rpx 0; display: flex; align-items: center; box-sizing: border-box; background: #fff; border-bottom: 1rpx solid #eff0f3; }
.myTracks-item.is-last { border-bottom: 0; }
.store-line-check { flex-shrink: 0; margin-right: 16rpx; }
.myTracks-item-img { width: 152rpx; height: 152rpx; margin-right: 24rpx; flex-shrink: 0; border-radius: 16rpx; overflow: hidden; background: #fafafa; }
.track-thumb-img { display: block; width: 100%; height: 100%; }
.myTracks-item-content { flex: 1; min-width: 0; min-height: 152rpx; display: flex; flex-direction: column; }
.myTracks-item-title { font-size: 28rpx; color: #1d2129; font-weight: 500; line-height: 1.45; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.myTracks-item-store { margin-top: 10rpx; font-size: 24rpx; color: #7b8592; line-height: 36rpx; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.myTracks-item-price { margin-top: auto; padding-top: 14rpx; font-size: 36rpx; font-weight: 600; line-height: 44rpx; color: var(--theme-light, #ff6b35); }
.tracks-actions { position: fixed; bottom: 0; left: 0; right: 0; z-index: 99; display: flex; justify-content: space-between; align-items: center; min-height: 120rpx; padding: 16rpx 32rpx calc(16rpx + env(safe-area-inset-bottom)); gap: 20rpx; box-sizing: border-box; background: #fff; border-top: 1rpx solid #eceef1; }
.submit { margin: 0; padding: 0 44rpx; height: 84rpx; border: 0; border-radius: 42rpx; background: var(--theme-light, #ff6b35); color: #fff; font-size: 28rpx; line-height: 84rpx; }
.submit[disabled] { background: #f4e6e0; color: #8c685b; }
</style>
