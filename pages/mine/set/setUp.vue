<template>
  <view :style="themeStyle" class="set-up">
    <!-- 设置页只承载设置项；身份和个人资料入口统一保留在会员中心。 -->
    <view class="settings-card">
      <u-cell-group class="cell-group" :border="false">
        <!-- #ifdef APP-PLUS -->
        <u-cell is-link title="清除缓存" :value="fileSizeString" @click="clearCache"></u-cell>
        <!-- #endif -->
        <!-- #ifndef MP-WEIXIN -->
        <u-cell
          is-link
          title="安全中心"
          @click="navigateTo('/pages/mine/set/securityCenter/securityCenter')"
        ></u-cell>
        <!-- #endif -->
        <u-cell is-link title="用户注销" v-if="userInfo.id" @click="logoff"></u-cell>
        <u-cell
          is-link
          title="消息通知"
          @click="navigateTo('/pages/mine/set/messageNotice')"
        ></u-cell>
        <u-cell is-link title="意见反馈" @click="navigateTo('/pages/mine/set/feedBack')"></u-cell>
        <u-cell
          is-link
          :border="false"
          :title="`关于${config.name}`"
          @click="navigateTo('/pages/mine/set/editionIntro')"
        ></u-cell>
      </u-cell-group>
    </view>

    <button class="submit" v-if="userInfo.id" @click="quiteLoginOut">退出登录</button>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import config from '@/config/config'
import { isLogin, quiteLoginOut, logoff } from '@/utils/filters.js'
import { useStore } from '@/store'
import { getThemeStyle } from '@/utils/theme'
const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))

const userInfo = ref<Record<string, any>>({})
const fileSizeString = ref('0B')

onShow(() => {
	userInfo.value = isLogin() || {}
	// #ifdef APP-PLUS
	getCacheSize()
	// #endif
})

function navigateTo(url: string) {
	if (url === '/pages/mine/set/securityCenter/securityCenter') {
		url += `?mobile=${userInfo.value.mobile || ''}`
	}
	uni.navigateTo({ url })
}

function getCacheSize() {
	// #ifdef APP-PLUS
	plus.cache.calculate((size) => {
		const sizeCache = parseInt(String(size))
		if (sizeCache === 0) {
			fileSizeString.value = '0B'
		} else if (sizeCache < 1024) {
			fileSizeString.value = `${sizeCache}B`
		} else if (sizeCache < 1048576) {
			fileSizeString.value = `${(sizeCache / 1024).toFixed(2)}KB`
		} else if (sizeCache < 1073741824) {
			fileSizeString.value = `${(sizeCache / 1048576).toFixed(2)}MB`
		} else {
			fileSizeString.value = `${(sizeCache / 1073741824).toFixed(2)}GB`
		}
	})
	// #endif
}

function clearCache() {
	// #ifdef APP-PLUS
	const os = plus.os.name
	if (os === 'Android') {
		const main = plus.android.runtimeMainActivity()
		const sdRoot = main.getCacheDir()
		const files = plus.android.invoke(sdRoot, 'listFiles')
		const len = files.length
		for (let i = 0; i < len; i++) {
			const filePath = `${files[i]}`
			plus.io.resolveLocalFileSystemURL(
				filePath,
				(entry) => {
					if (entry.isDirectory) {
						entry.removeRecursively(
							() => {
								uni.showToast({ title: '缓存清理完成', duration: 2000, icon: 'none' })
								getCacheSize()
							},
							() => {}
						)
					} else {
						entry.remove()
					}
				},
				() => {
					uni.showToast({ title: '文件路径读取失败', duration: 2000, icon: 'none' })
				}
			)
		}
	} else {
		plus.cache.clear(() => {
			uni.showToast({ title: '缓存清理完成', duration: 2000, icon: 'none' })
			getCacheSize()
		})
	}
	// #endif
}
</script>

<style>
page {
  background: #f6f7fb;
}
</style>

<style lang="scss" scoped>
/* A 简洁列表：沿用商城浅灰底与 24rpx 白卡，不重复展示登录身份。 */
.set-up {
  width: 100%;
  min-height: calc(100vh - var(--window-top, 0px));
  padding: 44rpx 20rpx;
  box-sizing: border-box;
  background: #f6f7fb;
}

.settings-card {
  padding: 0 32rpx;
  overflow: hidden;
  border-radius: 24rpx;
  background: #fff;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, .02);
}

.cell-group,
:deep(.u-cell-group),
:deep(.u-cell) {
  width: 100%;
}

:deep(.u-cell__body) {
  min-height: 120rpx;
  box-sizing: border-box;
  padding: 24rpx 0;
}

:deep(.u-cell__title-text) {
  font-size: 30rpx;
  line-height: 44rpx;
  color: #1d2129 !important;
}

:deep(.u-cell__value) {
  font-size: 24rpx;
  color: #7b8593 !important;
}

:deep(.u-cell__right-icon-wrap .u-icon__icon) {
  font-size: 28rpx !important;
  color: #9098a5 !important;
}

:deep(.u-line) {
  width: 100% !important;
  margin: 0 !important;
  border-color: #eff0f3 !important;
}

.submit {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  margin: 40rpx 0 0;
  padding: 0 24rpx;
  border: 0;
  border-radius: 24rpx;
  text-align: center;
  background: #fff;
  color: var(--theme-primary, #ff3c2a);
  font-size: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, .02);

  &::after {
    border: 0;
  }
}
</style>
