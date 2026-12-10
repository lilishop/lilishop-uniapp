<template>
	<view :style="themeStyle" class="deliver-page">
		<!-- 加载中 -->
		<view v-if="loading" class="state-wrap">
			<u-loading-icon mode="circle" size="28" :color="mainColor || '#ff3c2a'" />
			<text class="state-text">正在加载物流信息...</text>
		</view>

		<!-- 加载失败 -->
		<view v-else-if="loadError" class="state-wrap">
			<u-empty text="物流信息加载失败" mode="list" />
			<view class="retry-btn" @click="retryLoad">重新加载</view>
		</view>

		<!-- 正常内容 -->
		<template v-else>
			<!-- 顶部状态横幅 -->
			<view class="deliver-hero">
				<view class="deliver-hero__title">{{ heroTitle }}</view>
				<view class="deliver-hero__desc" v-if="heroDesc">{{ heroDesc }}</view>
				<!-- 多包裹切换胶囊条（置于状态横幅内，白底主题字高亮选中态，对比度更分明） -->
				<scroll-view
					v-if="packageList.length > 1"
					class="package-tabs"
					scroll-x
					:show-scrollbar="false"
				>
					<view class="package-tabs__inner">
						<view
							v-for="(pkg, idx) in packageList"
							:key="pkg.packageNo || idx"
							class="package-tab"
							:class="{ 'package-tab--active': activePackageIndex === idx }"
							@click="activePackageIndex = idx"
						>
							<text>{{ getPackageTitle(pkg, idx) }}</text>
						</view>
					</view>
				</scroll-view>
			</view>

			<view class="deliver-body">

				<!-- 当前包裹详情（新拆包/整单/无需配送模型） -->
				<template v-if="activePackage">
					<!-- 卡片 1：承运信息卡 -->
					<view class="surface-card carrier-card">
						<view class="carrier-head">
							<view class="carrier-icon">
								<u-icon
									:name="isNoDelivery(activePackage) ? 'checkmark-circle-fill' : 'car-fill'"
									size="22"
									:color="mainColor || '#ff3c2a'"
								></u-icon>
							</view>
							<view class="carrier-main">
								<view class="carrier-title-row">
									<text class="carrier-name">
										{{ isNoDelivery(activePackage) ? '无需物流配送' : (activePackage.logisticsName || '快递配送') }}
									</text>
									<text class="carrier-badge">
										{{ getPackageTitle(activePackage, activePackageIndex) }}
									</text>
								</view>
								<template v-if="!isNoDelivery(activePackage)">
									<view class="carrier-no-row">
										<text class="carrier-no-label">运单号</text>
										<text class="carrier-no-val">{{ activePackage.logisticsNo || '待生成' }}</text>
										<text
											v-if="activePackage.logisticsNo"
											class="copy-pill"
											@tap.stop="onCopyLogisticsNo(activePackage.logisticsNo)"
										>复制</text>
									</view>
									<view class="carrier-time" v-if="activePackage.logisticsTime">
										发货时间：{{ activePackage.logisticsTime }}
									</view>
								</template>
								<template v-else>
									<view class="carrier-time" v-if="activePackage.logisticsTime">
										完成时间：{{ activePackage.logisticsTime }}
									</view>
									<view class="carrier-remark" v-if="activePackage.deliveryRemark">
										商家说明：{{ activePackage.deliveryRemark }}
									</view>
								</template>
							</view>
						</view>
					</view>

					<!-- 卡片 2：包裹内商品清单 -->
					<view
						v-if="activePackage.orderPackageItemList && activePackage.orderPackageItemList.length"
						class="surface-card goods-card"
					>
						<view class="card-header">
							<text class="card-header__title">包裹内商品</text>
							<text class="card-header__extra">共 {{ activePackageItemCount }} 件</text>
						</view>
						<view class="goods-list">
							<view
								class="goods-row"
								v-for="(item, gIndex) in activePackage.orderPackageItemList"
								:key="item.orderItemSn || gIndex"
							>
								<view class="goods-thumb">
									<u-image
										width="96rpx"
										height="96rpx"
										border-radius="12rpx"
										mode="aspectFill"
										:src="resolvePackageItemThumb(item)"
									></u-image>
								</view>
								<view class="goods-info">
									<text class="goods-name u-line-2">{{ item.goodsName }}</text>
								</view>
								<text class="goods-qty">x{{ item.deliverNumber }}</text>
							</view>
						</view>
					</view>

					<!-- 卡片 3：物流动态时间轴 -->
					<view v-if="!isNoDelivery(activePackage)" class="surface-card timeline-card">
						<view class="card-header">
							<text class="card-header__title">物流动态</text>
						</view>
						<view class="timeline">
							<!-- 收货地址终点（位于轨迹顶部，与淘宝/京东一致） -->
							<view class="timeline-item timeline-item--dest" v-if="formattedAddress">
								<view class="timeline-axis">
									<view class="timeline-dest-dot">收</view>
									<view class="timeline-line"></view>
								</view>
								<view class="timeline-content">
									<text class="timeline-dest-text">收货地址：{{ formattedAddress }}</text>
								</view>
							</view>

							<!-- 有真实快递轨迹 -->
							<template v-if="activePackageTraces.length">
								<view
									class="timeline-item"
									:class="{ 'timeline-item--latest': tIndex === 0 }"
									v-for="(trace, tIndex) in activePackageTraces"
									:key="tIndex"
								>
									<view class="timeline-axis">
										<view class="timeline-dot" :class="{ 'timeline-dot--active': tIndex === 0 }"></view>
										<view class="timeline-line" v-if="tIndex < activePackageTraces.length - 1"></view>
									</view>
									<view class="timeline-content">
										<text class="timeline-detail">{{ trace.AcceptStation || trace.remark }}</text>
										<text class="timeline-time">{{ trace.AcceptTime || trace.acceptTime }}</text>
									</view>
								</view>
							</template>

							<!-- 暂无第三方轨迹时的标准状态节点 -->
							<view class="timeline-item timeline-item--latest" v-else>
								<view class="timeline-axis">
									<view class="timeline-dot timeline-dot--active"></view>
								</view>
								<view class="timeline-content">
									<text class="timeline-detail">包裹已出库，物流轨迹同步中</text>
									<text class="timeline-sub">快递公司揽件后会在此更新最新配送进度</text>
									<text class="timeline-time" v-if="activePackage.logisticsTime">
										{{ activePackage.logisticsTime }}
									</text>
								</view>
							</view>
						</view>
					</view>
				</template>

				<!-- 历史订单降级：主表物流 -->
				<template v-else-if="legacyTraces">
					<view class="surface-card carrier-card">
						<view class="carrier-head">
							<view class="carrier-icon">
								<u-icon name="car-fill" size="22" :color="mainColor || '#ff3c2a'"></u-icon>
							</view>
							<view class="carrier-main">
								<view class="carrier-title-row">
									<text class="carrier-name">{{ legacyTraces.shipper || '快递配送' }}</text>
									<text class="carrier-badge">整单发货</text>
								</view>
								<view class="carrier-no-row">
									<text class="carrier-no-label">运单号</text>
									<text class="carrier-no-val">{{ legacyTraces.logisticCode || '待生成' }}</text>
									<text
										v-if="legacyTraces.logisticCode"
										class="copy-pill"
										@tap.stop="onCopyLogisticsNo(legacyTraces.logisticCode)"
									>复制</text>
								</view>
							</view>
						</view>
					</view>

					<view class="surface-card timeline-card">
						<view class="card-header">
							<text class="card-header__title">物流动态</text>
						</view>
						<view class="timeline">
							<view class="timeline-item timeline-item--dest" v-if="formattedAddress">
								<view class="timeline-axis">
									<view class="timeline-dest-dot">收</view>
									<view class="timeline-line"></view>
								</view>
								<view class="timeline-content">
									<text class="timeline-dest-text">收货地址：{{ formattedAddress }}</text>
								</view>
							</view>
							<template v-if="legacyTraces.traces && legacyTraces.traces.length">
								<view
									class="timeline-item"
									:class="{ 'timeline-item--latest': index === 0 }"
									v-for="(item, index) in legacyTraces.traces"
									:key="index"
								>
									<view class="timeline-axis">
										<view class="timeline-dot" :class="{ 'timeline-dot--active': index === 0 }"></view>
										<view class="timeline-line" v-if="index < legacyTraces.traces.length - 1"></view>
									</view>
									<view class="timeline-content">
										<text class="timeline-detail">{{ item.AcceptStation || item.remark }}</text>
										<text class="timeline-time">{{ item.AcceptTime || item.acceptTime }}</text>
									</view>
								</view>
							</template>
							<view class="timeline-item timeline-item--latest" v-else>
								<view class="timeline-axis">
									<view class="timeline-dot timeline-dot--active"></view>
								</view>
								<view class="timeline-content">
									<text class="timeline-detail">包裹已出库，物流轨迹同步中</text>
									<text class="timeline-sub">快递公司揽件后会在此更新最新配送进度</text>
								</view>
							</view>
						</view>
					</view>
				</template>

				<!-- 无包裹与轨迹兜底 -->
				<view v-else class="surface-card empty-card">
					<u-empty text="物流信息同步中，请稍后刷新查看" mode="list" />
				</view>
			</view>
		</template>
	</view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { getThemeStyle } from '@/utils/theme'
import { getPackage, getExpress } from '@/api/trade.js'
import { getOrderDetail } from '@/api/order.js'
import { isNoDelivery, getPackageTitle } from '@/utils/orderDelivery.js'
import { setClipboard, parseGoodsImageUrl } from '@/utils/filters.js'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const mainColor = computed(() => store.getters.mainColor)

const packageList = ref<any[]>([])
const activePackageIndex = ref(0)
const legacyTraces = ref<any>(null)
const orderSn = ref('')
const orderStatus = ref('')
const orderInfo = ref<Record<string, any>>({})
const orderItems = ref<any[]>([])
const loading = ref(true)
const loadError = ref(false)

// 当前激活展示的包裹对象
const activePackage = computed(() => {
	if (!packageList.value.length) return null
	return packageList.value[activePackageIndex.value] || packageList.value[0]
})

// 当前包裹内的商品总件数
const activePackageItemCount = computed(() => {
	const items = activePackage.value?.orderPackageItemList || []
	return items.reduce((sum: number, item: any) => sum + (Number(item?.deliverNumber) || 0), 0)
})

// 当前包裹的物流轨迹数组
const activePackageTraces = computed(() => {
	const traces = activePackage.value?.traces?.traces
	return Array.isArray(traces) ? traces : []
})

// 顶部状态横幅主标题
const heroTitle = computed(() => {
	if (orderStatus.value === 'PARTS_DELIVERED') return '部分商品已发货'
	if (orderStatus.value === 'COMPLETED') return '包裹已签收'
	if (activePackage.value && isNoDelivery(activePackage.value)) return '商家已完成履约'
	return '包裹运输中'
})

// 顶部状态横幅辅助说明
const heroDesc = computed(() => {
	if (orderStatus.value === 'PARTS_DELIVERED') {
		const count = packageList.value.length || 1
		return `已发出 ${count} 个包裹`
	}
	if (packageList.value.length > 1) {
		return `订单共拆分为 ${packageList.value.length} 个包裹，可点击下方切换查看`
	}
	return ''
})

// 规整后的订单收货地址，用于物流时间轴终点展示
const formattedAddress = computed(() => {
	const region = String(orderInfo.value?.consigneeAddressPath || '')
		.split(',')
		.map((s) => s.trim())
		.filter(Boolean)
		.join(' ')
	const detail = String(orderInfo.value?.consigneeDetail || '').trim()
	return [region, detail].filter(Boolean).join(' ')
})

onLoad((option) => {
	orderSn.value = option?.order_sn || ''
	if (orderSn.value) {
		loadData(orderSn.value)
	} else {
		loading.value = false
		loadError.value = true
	}
})

/**
 * 重新加载物流详情
 */
function retryLoad() {
	if (orderSn.value) loadData(orderSn.value)
}

/**
 * 复制运单号到剪贴板
 * @param logisticsNo 快递运单号
 */
function onCopyLogisticsNo(logisticsNo: string) {
	if (!logisticsNo) return
	setClipboard(String(logisticsNo))
}

/**
 * 解析包裹明细的商品缩略图，优先取包裹明细自带 thumbnail，缺失时按子订单号回退订单明细图
 * @param item 包裹商品明细
 * @returns 可直接渲染的商品图片地址
 */
function resolvePackageItemThumb(item: any): string {
	if (item?.thumbnail) {
		return parseGoodsImageUrl(item.thumbnail)
	}
	const matched = orderItems.value.find(
		(oi) => (item?.orderItemSn && oi?.sn === item.orderItemSn) || oi?.goodsName === item?.goodsName
	)
	return parseGoodsImageUrl(matched?.image || '')
}

/**
 * 加载订单基础信息、包裹明细及物流轨迹
 * @param sn 订单编号
 */
async function loadData(sn: string) {
	loading.value = true
	loadError.value = false
	packageList.value = []
	activePackageIndex.value = 0
	legacyTraces.value = null

	try {
		const orderRes = await getOrderDetail(sn)
		if (orderRes.data?.success && orderRes.data.result) {
			orderInfo.value = orderRes.data.result.order || {}
			orderItems.value = orderRes.data.result.orderItems || []
			orderStatus.value = orderInfo.value.orderStatus || ''
		}

		const packageRes = await getPackage(sn)
		if (!packageRes.data?.success) {
			loadError.value = true
			return
		}

		const packages = packageRes.data.result || []
		if (packages.length) {
			packageList.value = packages
			return
		}

		const traceRes = await getExpress(sn)
		if (traceRes.data?.success && traceRes.data.result) {
			legacyTraces.value = traceRes.data.result
		}
	} catch {
		loadError.value = true
	} finally {
		loading.value = false
	}
}
</script>

<style>
page {
	background: #f5f6f8;
}
</style>

<style lang="scss" scoped>
.deliver-page {
	min-height: 100vh;
	background: #f5f6f8;
	padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
	box-sizing: border-box;
}

.state-wrap {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 160rpx 32rpx;
	gap: 24rpx;
}

.state-text {
	font-size: 26rpx;
	color: #86909c;
}

.retry-btn {
	padding: 14rpx 48rpx;
	border-radius: 40rpx;
	font-size: 26rpx;
	color: #ffffff;
	background: var(--theme-primary, $main-color);
}

.deliver-hero {
	padding: 36rpx 32rpx 64rpx;
	background: linear-gradient(135deg, $light-color 0%, $aider-light-color 100%);
	color: #ffffff;
}

.deliver-hero__title {
	font-size: 38rpx;
	font-weight: 600;
	line-height: 1.3;
}

.deliver-hero__desc {
	margin-top: 10rpx;
	font-size: 24rpx;
	opacity: 0.92;
	line-height: 1.4;
}

.deliver-body {
	margin-top: -36rpx;
	padding: 0 24rpx;
	display: flex;
	flex-direction: column;
	gap: 20rpx;
}

.package-tabs {
	margin-top: 24rpx;
	white-space: nowrap;
}

.package-tabs__inner {
	display: inline-flex;
	align-items: center;
	gap: 16rpx;
}

.package-tab {
	padding: 10rpx 28rpx;
	border-radius: 32rpx;
	font-size: 24rpx;
	font-weight: 500;
	color: #ffffff;
	background: rgba(255, 255, 255, 0.22);
}

.package-tab--active {
	color: var(--theme-primary, $main-color);
	font-weight: 600;
	background: #ffffff;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.08);
}

.surface-card {
	background: #ffffff;
	border-radius: 24rpx;
	padding: 28rpx;
	box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.03);
}

.carrier-head {
	display: flex;
	align-items: flex-start;
	gap: 22rpx;
}

.carrier-icon {
	width: 76rpx;
	height: 76rpx;
	border-radius: 50%;
	background: var(--theme-primary-10, rgba(255, 60, 42, 0.1));
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
}

.carrier-main {
	flex: 1;
	min-width: 0;
}

.carrier-title-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16rpx;
}

.carrier-name {
	font-size: 32rpx;
	font-weight: 600;
	color: #1f2329;
}

.carrier-badge {
	flex-shrink: 0;
	padding: 4rpx 16rpx;
	border-radius: 20rpx;
	font-size: 22rpx;
	color: var(--theme-primary, $main-color);
	background: var(--theme-primary-10, rgba(255, 60, 42, 0.1));
}

.carrier-no-row {
	margin-top: 12rpx;
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 12rpx;
}

.carrier-no-label {
	font-size: 24rpx;
	color: #86909c;
}

.carrier-no-val {
	font-size: 26rpx;
	color: #1f2329;
	font-weight: 500;
	font-variant-numeric: tabular-nums;
	word-break: break-all;
}

.copy-pill {
	padding: 2rpx 16rpx;
	font-size: 22rpx;
	line-height: 36rpx;
	color: #4e5969;
	border: 1rpx solid #dcdfe6;
	border-radius: 20rpx;
	background: #ffffff;
}

.carrier-time,
.carrier-remark {
	margin-top: 10rpx;
	font-size: 24rpx;
	color: #86909c;
	line-height: 1.45;
}

.card-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 20rpx;
}

.card-header__title {
	font-size: 28rpx;
	font-weight: 600;
	color: #1f2329;
}

.card-header__extra {
	font-size: 24rpx;
	color: #86909c;
}

.goods-list {
	display: flex;
	flex-direction: column;
	gap: 20rpx;
}

.goods-row {
	display: flex;
	align-items: center;
	gap: 20rpx;
}

.goods-thumb {
	width: 96rpx;
	height: 96rpx;
	border-radius: 12rpx;
	overflow: hidden;
	background: #f5f6f8;
	flex-shrink: 0;
}

.goods-info {
	flex: 1;
	min-width: 0;
}

.goods-name {
	font-size: 26rpx;
	color: #1f2329;
	line-height: 1.45;
}

.goods-qty {
	flex-shrink: 0;
	font-size: 24rpx;
	color: #86909c;
	font-variant-numeric: tabular-nums;
}

.timeline {
	display: flex;
	flex-direction: column;
}

.timeline-item {
	display: flex;
	align-items: stretch;
	min-height: 84rpx;
}

.timeline-axis {
	width: 44rpx;
	flex-shrink: 0;
	display: flex;
	flex-direction: column;
	align-items: center;
	margin-right: 16rpx;
}

.timeline-dest-dot {
	width: 36rpx;
	height: 36rpx;
	border-radius: 50%;
	background: #e5e6eb;
	color: #4e5969;
	font-size: 20rpx;
	font-weight: 600;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
}

.timeline-dot {
	width: 16rpx;
	height: 16rpx;
	margin-top: 10rpx;
	border-radius: 50%;
	background: #c9cdd4;
	flex-shrink: 0;
}

.timeline-dot--active {
	width: 20rpx;
	height: 20rpx;
	margin-top: 8rpx;
	background: var(--theme-primary, $main-color);
	box-shadow: 0 0 0 8rpx var(--theme-primary-10, rgba(255, 60, 42, 0.14));
}

.timeline-line {
	flex: 1;
	width: 2rpx;
	margin: 8rpx 0;
	background: #e5e6eb;
}

.timeline-content {
	flex: 1;
	min-width: 0;
	padding-bottom: 28rpx;
	display: flex;
	flex-direction: column;
	gap: 8rpx;
}

.timeline-item:last-child .timeline-content {
	padding-bottom: 4rpx;
}

.timeline-dest-text {
	font-size: 24rpx;
	color: #86909c;
	line-height: 1.5;
	padding-top: 4rpx;
}

.timeline-detail {
	font-size: 26rpx;
	color: #4e5969;
	line-height: 1.5;
}

.timeline-item--latest .timeline-detail {
	font-size: 28rpx;
	font-weight: 600;
	color: #1f2329;
}

.timeline-sub {
	font-size: 24rpx;
	color: #86909c;
	line-height: 1.45;
}

.timeline-time {
	font-size: 22rpx;
	color: #a8abb2;
	font-variant-numeric: tabular-nums;
}

.empty-card {
	padding: 64rpx 28rpx;
}
</style>
