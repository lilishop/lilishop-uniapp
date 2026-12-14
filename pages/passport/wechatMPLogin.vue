<template>
	<view :style="themeStyle" class="container">
		<u-navbar :auto-back="false" :fixed="true" :placeholder="true" @leftClick="back" title="快捷登录"></u-navbar>
		<u-modal v-model:show="phoneAuthPopup" :mask-close-able="true" :title="projectName+'商城'"
			:show-confirm-button="false">
			<div class="tips">
				为了完成账号登录及订单配送联系，需要您授权绑定手机号
			</div>
			<button class="register" :type="('primary' as any)" open-type="getPhoneNumber" @getphonenumber="getPhoneNumber">
				去授权
			</button>
		</u-modal>
		<view class="wx-auth-container">
			<view class="aura-bg"></view>
			<view class="box">
				<!-- 品牌形象展示区 -->
				<view class="brand-section">
					<view class="brand-logo-wrap">
						<image v-if="projectLogo" class="logo-img" :src="projectLogo" mode="aspectFit"></image>
						<u-icon v-else name="shopping-cart-fill" size="36" color="#ff3c2a"></u-icon>
					</view>
					<text class="brand-name">{{ projectName }} 商城</text>
					<!-- 保留原宣传语的行高，维持登录按钮位置。 -->
					<text class="brand-slogan-spacer" aria-hidden="true">&#160;</text>
				</view>

				<!-- 操作按钮区 -->
				<view class="btns">
					<button :disabled="logingFlag" @click="getUserProfile()"
						class="btn-auth btn-wx-auth">
						<u-icon name="weixin-fill" size="20" color="#ffffff"></u-icon>
						<text class="btn-text">微信快捷授权登录</text>
					</button>
					<view @click="goMobileLogin" class="btn-callback">
						<text>手机号验证码登录</text>
					</view>
				</view>

				<!-- 保留原服务承诺行及其上方留白，维持协议区域位置。 -->
				<view class="trust-spacer" aria-hidden="true"><text>&#160;</text></view>

				<!-- 底部协议授权 -->
				<view class="privacy">
					<view class="privacy-row">
						<u-checkbox
							class="privacy-check"
							usedAlone
							shape="circle"
							v-model:checked="checked"
							:active-color="lightColor"
							:icon-size="14"
						></u-checkbox>
						<view class="privacy-text">
							我已阅读并同意
							<navigator class="privacy-link" url="/pages/mine/help/tips?type=USER_AGREEMENT">《用户协议》</navigator>
							和
							<navigator class="privacy-link" url="/pages/mine/help/tips?type=PRIVACY_POLICY">《隐私政策》</navigator>
						</view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useStore } from '@/store'
import { mpAutoLogin } from '@/api/connect.js'
import { whetherNavigate } from '@/utils/Foundation'
import { getUserInfo } from '@/api/members'
import storage from '@/utils/storage.js'
import config from '@/config/config'
import { getThemeStyle } from '@/utils/theme'

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const lightColor = computed(() => store.getters.lightColor)

const checked = ref(false)
const configs = config
const phoneAuthPopup = ref(false)
const projectName = ref(config.name)
const projectLogo = ref(config.logo)
const code = ref('')
const nickName = ref('')
const logingFlag = ref(false)
const image = ref('')

onMounted(() => {
  uni.showShareMenu({ withShareTicket: true })
  fetchWxLoginCode()
})

/** 获取微信小程序登录凭证 code；在游客模式或无 AppID 环境下优雅降级提示 */
function fetchWxLoginCode(): Promise<string> {
  return new Promise((resolve) => {
    uni.login({
      success: (res) => {
        if (res.errMsg === 'login:ok' && res.code) {
          code.value = res.code
          resolve(res.code)
        } else {
          resolve('')
        }
      },
      fail: (err) => {
        console.warn('[wechatMPLogin] uni.login 失败:', err)
        resolve('')
      },
    })
  })
}

function back() {
  whetherNavigate('wx')
}

function goMobileLogin() {
  uni.navigateTo({
    url: '/pages/passport/login',
  })
}

function completeLogin(accessToken: string, refreshToken: string) {
  storage.setAccessToken(accessToken)
  storage.setRefreshToken(refreshToken)
  uni.showToast({
    title: '登录成功!',
    icon: 'none',
  })
  getUserInfo().then((user) => {
    storage.setUserInfo(user.data.result)
    storage.setHasLogin(true)
    uni.navigateBack({ delta: 1 })
  })
}

async function getUserProfile() {
  if (!checked.value) {
    uni.showToast({
      title: '请先阅读并勾选同意《用户协议》和《隐私政策》',
      icon: 'none',
    })
    return
  }
  logingFlag.value = true

  if (!code.value) {
    await fetchWxLoginCode()
  }
  if (!code.value) {
    logingFlag.value = false
    uni.showToast({
      title: '当前环境不支持微信授权，请使用手机号登录',
      icon: 'none',
    })
    return
  }

  uni.getUserProfile({
    desc: '用于完善会员资料',
    success: (res) => {
      nickName.value = res.userInfo.nickName
      image.value = res.userInfo.avatarUrl

      if (configs.enableFetchMobileLogin) {
        phoneAuthPopup.value = true
        logingFlag.value = false
        return
      }

      mpAutoLogin({
        encryptedData: res.encryptedData,
        iv: res.iv,
        code: code.value,
        image: image.value,
        nickName: nickName.value,
      }).then((apiRes) => {
        completeLogin(apiRes.data.result.accessToken, apiRes.data.result.refreshToken)
      }).finally(() => {
        logingFlag.value = false
      })
    },
    fail: (res) => {
      console.log('fail', res)
      logingFlag.value = false
    },
  })
}

function getPhoneNumber(e: any) {
  const { iv, encryptedData } = e.detail
  if (!encryptedData) {
    uni.showToast({
      title: '请授予手机号码权限，手机号码会和会员系统用户绑定！',
      icon: 'none',
    })
    return
  }

  mpAutoLogin({
    encryptedData,
    iv,
    code: code.value,
    image: image.value,
    nickName: nickName.value,
  }).then((res) => {
    completeLogin(res.data.result.accessToken, res.data.result.refreshToken)
  })
}
</script>
<style lang="scss" scoped>
page {
	background-color: #ffffff;
}

.container {
	min-height: 100vh;
	background-color: #ffffff;
	position: relative;
	overflow: hidden;
}

.wx-auth-container {
	width: 100%;
	position: relative;
}

.aura-bg {
	position: absolute;
	top: -40rpx;
	left: 50%;
	transform: translateX(-50%);
	width: 600rpx;
	height: 600rpx;
	background: radial-gradient(circle, rgba(255, 60, 42, 0.08) 0%, rgba(255, 120, 117, 0.02) 60%, transparent 80%);
	pointer-events: none;
	z-index: 1;
}

.box {
	margin: 0 40rpx;
	position: relative;
	z-index: 2;
}

/* 品牌形象展示区 */
.brand-section {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding-top: 80rpx;
	margin-bottom: 70rpx;

	.brand-logo-wrap {
		width: 152rpx;
		height: 152rpx;
		border-radius: 36rpx;
		background: #ffffff;
		box-shadow: 0 16rpx 36rpx rgba(255, 60, 42, 0.12), 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
		border: 1rpx solid rgba(255, 60, 42, 0.08);
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 28rpx;

		.logo-img {
			width: 96rpx;
			height: 96rpx;
		}
	}

	.brand-name {
		font-size: 40rpx;
		font-weight: 800;
		color: #1d2129;
		letter-spacing: -0.5rpx;
		margin-bottom: 12rpx;
	}

	.brand-slogan-spacer {
		font-size: 24rpx;
	}
}

/* 操作按钮区 */
.btns {
	display: flex;
	flex-direction: column;
	width: 100%;
	gap: 24rpx;
}

.btn-wx-auth {
	width: 100%;
	height: 96rpx;
	line-height: 96rpx;
	border-radius: 48rpx;
	background: #07c160;
	color: #ffffff;
	font-size: 30rpx;
	font-weight: 600;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 12rpx;
	box-shadow: 0 10rpx 28rpx rgba(7, 193, 96, 0.28);
	border: none;
	margin: 0;

	&::after {
		border: none;
	}

	.btn-text {
		margin-left: 8rpx;
	}
}

.btn-callback {
	width: 100%;
	height: 96rpx;
	line-height: 96rpx;
	border-radius: 48rpx;
	background: #f7f8fa;
	color: #1d2129;
	font-size: 28rpx;
	font-weight: 600;
	display: flex;
	align-items: center;
	justify-content: center;
	border: 1rpx solid #e5e6eb;
	margin: 0;
	text-align: center;
	box-sizing: border-box;
}

/* 用空白行保留原服务承诺图标的字号和上间距，不再展示文案。 */
.trust-spacer {
	margin-top: 80rpx;
	display: flex;
	justify-content: center;
	font-size: 24rpx;
}

/* 底部协议 */
.privacy {
	margin-top: 60rpx;
	width: 100%;
	display: flex;
	justify-content: center;

	.privacy-row {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
	}

	.privacy-check {
		flex-shrink: 0;

		::v-deep .u-checkbox {
			margin: 0;
		}
	}

	.privacy-text {
		font-size: 22rpx;
		color: #86909c;
		line-height: 1.4;
	}

	.privacy-link {
		display: inline;
		color: $light-color;
	}
}

.tips {
	width: 80%;
	text-align: left;
	margin: 6% 10%;
	margin-top: 48rpx;
	line-height: 1.75;
}

.register {
	color: $weChat-color !important;
	border: none !important;
	background: #fff !important;
}
</style>
