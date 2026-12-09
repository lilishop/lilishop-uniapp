<template>
	<view>
		<!-- 一行两列商品展示（使用原生 navigator 与 image，保证小程序与 H5 整卡可靠跳转） -->
		<view class="goods-list" :class="{ 'goods-list--embedded': !tabBarGap }" v-if="type == 'twoColumns'">
			<view v-for="(item, index) in res" :key="item.id || index" class="goods-item">
				<navigator class="image-wrapper" :url="getDetailUrl(item)" open-type="navigate" hover-class="none">
					<image class="goods-thumb" :src="item.thumbnail" mode="aspectFit" lazy-load />
				</navigator>
				<view class="goods-detail">
					<navigator class="title clamp" :url="getDetailUrl(item)" open-type="navigate" hover-class="none">
						<text class="self-tag" v-if="item.selfOperated">自营</text>
						<span v-if="keyword" v-html="lightSearchStr(keyword, item.goodsName)"></span>
						<text v-else>{{ item.goodsName }}</text>
					</navigator>
					<view class="selling-point" v-if="extra('subTitle') && item.sellingPoint">{{ item.sellingPoint }}</view>
					<navigator class="promotion" v-if="getPromotion(item) && getPromotion(item).length" :url="getDetailUrl(item)" open-type="navigate" hover-class="none">
						<view v-for="(promotionItem, promotionIndex) in getPromotion(item)" :key="promotionIndex">
							<text class="promotion-tag" v-if="promotionItem.indexOf('COUPON') != -1">券</text>
							<text class="promotion-tag" v-if="promotionItem.indexOf('FULL_DISCOUNT') != -1">满优惠</text>
							<text class="promotion-tag" v-if="promotionItem.indexOf('SINGLE_REDUCTION') != -1">单品立减</text>
							<text class="promotion-tag" v-if="promotionItem.indexOf('SECKILL') != -1">秒杀</text>
						</view>
					</navigator>
					<view class="price-box">
						<navigator class="price-left" :url="getDetailUrl(item)" open-type="navigate" hover-class="none">
							<view class="price" v-if="item.price != undefined">
								<text class="price-symbol">¥</text>
								<text class="price-int">{{ goodsFormatPrice(goodsDisplayPrice(item))[0] }}</text>
								<text class="price-dec">.{{ goodsFormatPrice(goodsDisplayPrice(item))[1] }}</text>
							</view>
							<view class="market-price" v-if="hasMarketPrice(item)">¥{{ item.marketPrice }}</view>
						</navigator>
						<view v-if="props.showFields && props.showFields.cart !== undefined" class="cart-btn" @click.stop="handleCartClick(item)">
							<u-icon name="plus" size="13" color="#1a1d20"></u-icon>
						</view>
						<navigator v-else class="cart-btn" :url="getDetailUrl(item)" open-type="navigate" hover-class="none">
							<u-icon name="plus" size="13" color="#1a1d20"></u-icon>
						</navigator>
					</view>
					<PaidMemberPrice :quote="paidQuotes[item.id]" />
					<navigator class="count-config" :url="getDetailUrl(item)" open-type="navigate" hover-class="none">
						<text>已售 {{ item.buyCount || "0" }}</text>
						<text v-if="item.commentNum">{{ item.commentNum }}条评论</text>
					</navigator>
					<navigator class="store-seller-name" v-if="storeName && item.storeName" :url="'/pages/product/shopPage?id=' + item.storeId" open-type="navigate" hover-class="none">
						<view class="store-name-row">
							<text class="store-name-text">{{ item.storeName }}</text>
						</view>
						<u-icon name="arrow-right" size="11" color="#b0b5be"></u-icon>
					</navigator>
				</view>
			</view>
		</view>
		<!-- 一行一列商品展示 -->
		<div v-if="type == 'oneColumns'" class="goods-one-row" :class="{ 'goods-one-row--embedded': !tabBarGap }">
			<div v-for="(item, index) in res" :key="index" class="goods-row">
				<div class="flex goods-col">
					<div class="goods-img" @click="navigateToDetailPage(item)">
						<u-image :width="!tabBarGap ? '170rpx' : '230rpx'" mode="aspectFit" :border-radius="!tabBarGap ? '12' : '16'" :height="!tabBarGap ? '170rpx' : '230rpx'" :src="item.thumbnail">
							<template #loading><u-loading-icon></u-loading-icon></template>
						</u-image>
					</div>
					<div class="goods-detail">
						<div class="title clamp2" @click="navigateToDetailPage(item)">
							<text class="self-tag" v-if="(!storeName || flag('selfTag')) && item.selfOperated">自营</text>
							{{ item.goodsName }}
						</div>
						<div class="selling-point" v-if="extra('subTitle') && item.sellingPoint">{{ item.sellingPoint }}</div>
						<div class="spec-summary" v-if="extra('spec') && specSummary(item)">{{ specSummary(item) }}</div>
						<div class="promotion" v-if="flag('tags')" @click="navigateToDetailPage(item)">
							<div v-for="(promotionItem,promotionIndex) in getPromotion(item)" :key="promotionIndex">
								<span class="promotion-tag" v-if="promotionItem.indexOf('COUPON') != -1">劵</span>
								<span class="promotion-tag" v-if="promotionItem.indexOf('FULL_DISCOUNT') != -1">满优惠</span>
								<span class="promotion-tag" v-if="promotionItem.indexOf('SINGLE_REDUCTION') != -1">单品立减</span>
                            <span class="promotion-tag" v-if="promotionItem.indexOf('SECKILL') != -1">秒杀</span>
							</div>
						</div>
						<div style="overflow: hidden" v-if="flag('sales')" @click="navigateToDetailPage(item)" class="count-config">
							<span style="float: left; font-size: 22rpx">已售 {{ item.buyCount || '0' }}</span>
							<span style="float: right; font-size: 22rpx" v-if="item.commentNum">{{ item.commentNum }}条评论</span>
						</div>
						<view class="price-box" @click="navigateToDetailPage(item)">
							<div class="price" v-if="flag('price') && item.price!=undefined">
								¥<span class="price-int">{{ goodsFormatPrice(goodsDisplayPrice(item))[0] }} </span>.{{
			            goodsFormatPrice(goodsDisplayPrice(item))[1]
			          }}
							</div>
							<div class="market-price" v-if="extra('linePrice') && hasMarketPrice(item)">¥{{ item.marketPrice }}</div>
							<div class="cart-btn" v-if="extra('cart')" @click.stop="emit('addCart', item)">
								<u-icon name="shopping-cart" size="16" :color="mainColor"></u-icon>
							</div>
						</view>
						<PaidMemberPrice v-if="flag('price')" :quote="paidQuotes[item.id]" />
						<div class="store-seller-name" v-if="storeName" @click="navigateToStoreDetailPage(item)">
							<view class="store-name-row">
								<text class="self-tag" v-if="item.selfOperated && flag('selfTag')">自营</text>
								<text class="store-name-text">{{ item.storeName }}</text>
								<text class="to-store">进店</text>
							</view>
							<u-icon name="arrow-right" size="12" color="#c5c5c5"></u-icon>
						</div>
					</div>
				</div>
			</div>
		</div>
	</view>
</template>

<script setup lang="ts">
import { computed, watch, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import PaidMemberPrice from '@/components/paid-member-price/index.vue'
import { getPaidMemberQuotes } from '@/api/paid-member'
import { isLogin } from '@/utils/filters'
import { useStore } from '@/store'
import { useGoodsListCommon } from './common'
import { goodsFormatPrice, goodsDisplayPrice } from '@/utils/filters.js'

const store = useStore()
const mainColor = computed(() => (store && store.getters && store.getters.mainColor) || '#ff3c2a')

const { lightSearchStr, getPromotion, getDetailUrl, navigateToDetailPage, navigateToStoreDetailPage } = useGoodsListCommon()

const props = withDefaults(defineProps<{
	res?: any[]
	type?: string
	storeName?: boolean
	tabBarGap?: boolean
	keyword?: string | null
	showFields?: Record<string, boolean> | null
}>(), {
	res: () => [],
	type: 'twoColumns',
	storeName: true,
	tabBarGap: true,
	keyword: '',
	showFields: null
})

const emit = defineEmits(['addCart'])
const paidQuotes = ref<Record<string, any>>({})
let paidRequest = 0
async function loadPaidQuotes() {
  const request = ++paidRequest, memberId = String(isLogin()?.id || '')
  paidQuotes.value = {}
  if (!memberId) return
  const ids = [...new Set((props.res || []).map(item => String(item.id || '')).filter(Boolean))]
  try {
    const results = await Promise.all(Array.from({length:Math.ceil(ids.length/100)},(_,i)=>getPaidMemberQuotes(ids.slice(i*100,i*100+100))))
    if (request !== paidRequest || String(isLogin()?.id || '') !== memberId) return
    paidQuotes.value = Object.assign({}, ...results.filter(res=>res.data?.success).map(res=>res.data.result || {}))
  } catch {}
}
watch(() => [(props.res || []).map(item=>item.id).join(','), store.state.userInfo?.id, store.state.hasLogin], loadPaidQuotes, {immediate:true})
onShow(loadPaidQuotes)

// 存量字段(促销/销量/自营/价格):showFields 为 null 时维持现状渲染
const flag = (key: string) => props.showFields == null || props.showFields[key] !== false
// 新增字段(副标题/规格/划线价/购物车按钮):仅 showFields 提供时可渲染
const extra = (key: string) => props.showFields != null && props.showFields[key] !== false
const hasMarketPrice = (item: any) =>
	item.marketPrice != null && item.price != null && item.marketPrice > item.price
const specSummary = (item: any) =>
	Array.isArray(item.attrList)
		? item.attrList.slice(0, 2).map((a: any) => `${a.name}: ${a.value}`).join(' · ')
		: ''

function handleCartClick(item: any) {
	emit('addCart', item)
	if (!props.showFields || props.showFields.cart === undefined) {
		navigateToDetailPage(item)
	}
}

watch(() => props.keyword, (val) => {
	if (val) {
		lightSearchStr(val as string, '')
	}
})
</script>

<style lang='scss' scoped>
		.goods-one-row{
			padding-bottom: 250rpx;
		}
		/* 商品列表 */
		.goods-list {
			display: flex;
			flex-wrap: wrap;
			justify-content: space-between;
			margin: 12rpx 20rpx 284rpx;
			width: calc(100% - 40rpx);
			box-sizing: border-box;

			&.goods-list--embedded {
				margin-bottom: 20rpx;
			}

			>.goods-item {
				background-color: #ffffff;
				display: flex;
				border-radius: 20rpx;
				flex-direction: column;
				width: calc(50% - 10rpx);
				margin-bottom: 20rpx;
				padding-bottom: 16rpx;
				box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
				overflow: hidden;
				box-sizing: border-box;
				transition: transform 0.15s ease;

				.image-wrapper {
					display: block;
					width: 100%;
					height: 330rpx;
					border-radius: 20rpx 20rpx 0 0;
					overflow: hidden;
					padding: 0;
					background-color: #fafafc;

					.goods-thumb {
						width: 100%;
						height: 330rpx;
						display: block;
					}
				}
			}

			.goods-detail {
				margin: 12rpx 16rpx 0;
				display: flex;
				flex-direction: column;
				flex: 1;

				>.title {
					font-size: 27rpx;
					color: #1a1d20;
					line-height: 1.4;
					min-height: 76rpx;
					max-height: 76rpx;
					padding: 0;
					display: -webkit-box;
					-webkit-box-orient: vertical;
					-webkit-line-clamp: 2;
					overflow: hidden;
					text-overflow: ellipsis;
					font-weight: 500;
				}

				.self-tag {
					display: inline-block;
					margin-right: 8rpx;
					padding: 1rpx 10rpx;
					border-radius: 6rpx;
					background: #1a1d20;
					color: #ffffff;
					font-size: 20rpx;
					font-weight: 600;
					line-height: 1.4;
					vertical-align: middle;
				}

				.promotion {
					margin-top: 6rpx;
					display: flex;
					flex-wrap: wrap;
					gap: 6rpx;

					.promotion-tag {
						font-size: 20rpx;
						color: $main-color;
						background: rgba(255, 60, 42, 0.08);
						padding: 2rpx 10rpx;
						border-radius: 6rpx;
						font-weight: 500;
						line-height: 1.3;
					}
				}

				.price-box {
					margin-top: 12rpx;
					display: flex;
					align-items: flex-end;
					justify-content: space-between;

					.price-left {
						display: flex;
						align-items: baseline;
						flex-wrap: wrap;
						gap: 6rpx;
					}

					.price {
						font-size: 22rpx;
						line-height: 1;
						color: $main-color;
						font-weight: 700;
						display: flex;
						align-items: baseline;

						.price-symbol {
							font-size: 22rpx;
							font-weight: 700;
						}

						.price-int {
							font-size: 36rpx;
							font-weight: 800;
							letter-spacing: -0.5rpx;
							margin: 0 1rpx;
						}

						.price-dec {
							font-size: 22rpx;
							font-weight: 700;
						}
					}

					.market-price {
						font-size: 20rpx;
						color: #a0a6b1;
						text-decoration: line-through;
					}

					.cart-btn {
						width: 48rpx;
						height: 48rpx;
						border-radius: 50%;
						background: #f4f5f7;
						display: flex;
						align-items: center;
						justify-content: center;
						flex-shrink: 0;
						box-shadow: none;
						border: none;
						transition: background 0.15s;

						&:active {
							background: #e5e8ec;
						}
					}
				}

				.count-config {
					margin-top: 8rpx;
					color: #8c939d;
					display: flex;
					font-size: 22rpx;
					justify-content: space-between;
					align-items: center;
				}

				.store-seller-name {
					color: #8c939d;
					display: flex;
					align-items: center;
					justify-content: space-between;
					margin-top: 6rpx;
					font-size: 22rpx;

					.store-name-row {
						flex: 1;
						min-width: 0;
						display: flex;
						align-items: center;
						overflow: hidden;
					}

					.store-name-text {
						flex: 1;
						min-width: 0;
						overflow: hidden;
						text-overflow: ellipsis;
						white-space: nowrap;
						font-size: 22rpx;
						color: #999;
					}
				}
			}
		}

		.goods-one-row--embedded {
			.goods-row {
				padding: 20rpx 16rpx;
				border-bottom: 1rpx solid #f6f6f6;
				background: #ffffff;

				>.goods-col {
					display: flex;
					align-items: stretch;

					>.goods-img {
						flex: 0 0 170rpx;
						width: 170rpx;
						height: 170rpx;
						border-radius: 12rpx;
						overflow: hidden;
						background: #f8f8f8;
					}

					>.goods-detail {
						flex: 1;
						min-width: 0;
						margin: 0 0 0 16rpx;
						display: flex;
						flex-direction: column;
						justify-content: space-between;

						>.title {
							font-size: 26rpx;
							color: #222;
							line-height: 1.4;
							max-height: 74rpx;
							padding: 0;
							display: -webkit-box;
							-webkit-box-orient: vertical;
							-webkit-line-clamp: 2;
							overflow: hidden;
							text-overflow: ellipsis;

							.self-tag {
								display: inline-block;
								margin-right: 8rpx;
								padding: 1rpx 8rpx;
								border-radius: 6rpx;
								background: $main-color;
								color: #fff;
								font-size: 20rpx;
								line-height: 1.4;
								vertical-align: middle;
							}
						}

						.selling-point {
							font-size: 22rpx;
							color: #999;
							line-height: 1.3;
							margin-top: 4rpx;
							overflow: hidden;
							text-overflow: ellipsis;
							white-space: nowrap;
						}

						.spec-summary {
							font-size: 22rpx;
							color: #999;
							line-height: 1.3;
							margin-top: 2rpx;
							overflow: hidden;
							text-overflow: ellipsis;
							white-space: nowrap;
						}

						.count-config {
							font-size: 22rpx;
							color: #999;
							margin-top: 4rpx;
						}

						.price-box {
							display: flex;
							align-items: flex-end;
							justify-content: space-between;
							margin-top: auto;
							padding-top: 8rpx;

							.price {
								font-size: 22rpx;
								color: $main-color;
								font-weight: 500;
								line-height: 1;
								font-variant-numeric: tabular-nums;

								.price-int {
									font-size: 34rpx;
									font-weight: bold;
								}
							}

							.market-price {
								font-size: 22rpx;
								color: #767676;
								text-decoration: line-through;
								margin-left: 8rpx;
								font-variant-numeric: tabular-nums;
							}

							.cart-btn {
								width: 48rpx;
								height: 48rpx;
								border-radius: 50%;
								background: #ffffff;
								border: 2rpx solid $main-color;
								display: flex;
								align-items: center;
								justify-content: center;
								box-sizing: border-box;
								box-shadow: 0 2rpx 8rpx rgba(255, 60, 42, 0.12);
							}
						}
					}
				}
			}
		}

		.goods-row {
			background: #fff;
			padding: 16rpx;

			>.goods-col {
				display: flex;

				>.goods-img {
					overflow: hidden;
					flex: 4;
				}

				>.goods-detail {
					flex: 7;
				}
			}
		}

		.goods-detail {
			margin: 0 20rpx;

			>.title {
				font-size: $font-base;
				color: $font-color-dark;
				line-height: 1.5;
				height: 86rpx;
				padding: 10rpx 0 0;
				display: -webkit-box;
				-webkit-box-orient: vertical;
				-webkit-line-clamp: 2;
				overflow: hidden;
			}

			.selling-point {
			font-size: 22rpx;
			color: #999;
			line-height: 1.4;
			margin-top: 4rpx;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.spec-summary {
			font-size: 22rpx;
			color: #999;
			line-height: 1.4;
			margin-top: 4rpx;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.market-price {
			font-size: 22rpx;
			color: #999;
			text-decoration: line-through;
			margin-left: 8rpx;
		}

		.cart-btn {
			width: 48rpx;
			height: 48rpx;
			border-radius: 50%;
			background: #ffffff;
			border: 2rpx solid $main-color;
			display: flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
			box-sizing: border-box;
			box-shadow: 0 2rpx 8rpx rgba(255, 60, 42, 0.12);
		}

		.promotion {
				margin-top: 4rpx;
				display: flex;

				.promotion-tag {
					font-size: 24rpx;
					color: $light-color;
					margin-right: 10rpx;
					padding: 0 4rpx;
					border-radius: 2px;
				}
			}

			.store-seller-name {
				color: #666;
				display: flex;
				align-items: center;
				justify-content: space-between;
				margin-top: 4rpx;
				font-size: 24rpx;
			}

			.store-name-row {
				flex: 1;
				min-width: 0;
				display: flex;
				align-items: center;
				overflow: hidden;
			}

			.store-name-text {
				flex: 1;
				min-width: 0;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
				font-size: 24rpx;
				color: #999;
			}

			.to-store {
				flex-shrink: 0;
				font-size: 24rpx;
				color: #333;
				margin-left: 8rpx;
			}

			.self-tag {
				flex-shrink: 0;
				margin-right: 8rpx;
				padding: 2rpx 10rpx;
				border-radius: 8rpx;
				background: $main-color;
				color: #fff;
				font-size: 20rpx;
				line-height: 1.4;
			}

			.count-config {
				padding: 5rpx 0;
				color: #666;
				display: flex;
				font-size: 24rpx;
				justify-content: space-between;
			}

			>.price-box {
				margin-top: 10rpx;
				display: flex;
				align-items: center;
				justify-content: space-between;
				padding-right: 10rpx;
				font-size: 24rpx;
				color: $font-color-light;

				>.price {
					font-size: 26rpx;
					line-height: 1;
					color: $main-color;
					font-weight: bold;

					.price-int {
						font-size: 38rpx;
					}
				}
			}
		}
</style>
