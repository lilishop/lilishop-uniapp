<template>
	<div :style="themeStyle" class="wrapper">
		<div v-if="!wechatLogin" class="login-body">
			<u-navbar :auto-back="false" :border="false" :fixed="true" :placeholder="true" @leftClick="back"></u-navbar>
			<div class="login-header">
				<div class="title">
					<text class="title-line">{{ enableUserPwdBox && current === 0 ? '帐号密码登录' : loginTitleWay[current].title }}</text>
				</div>
				<div :class="current == 1 ? 'desc-light' : 'desc'">
					{{ enableUserPwdBox && current === 0 ? '使用帐号密码登录' : loginTitleWay[current].desc
          }}<span v-if="current == 1">{{secrecyMobile(mobile) }}</span>
				</div>
				<view class="header-accent"></view>
			</div>
			<!-- 手机号 -->
			<div v-show="!enableUserPwdBox" class="login-form-block">
				<div v-show="current == 0">
					<view class="field-label">手机号</view>
					<view class="phone-input">
						<text class="phone-prefix">+86</text>
					<u-input
						border="none"
						:custom-style="inputStyle"
						:placeholder-style="placeholderStyle"
						font-size="40rpx"
						color="#333"
						placeholder="请输入手机号"
						class="mobile"
						clearable
						v-model="mobile"
						type="number"
						maxlength="11"
					/>
					</view>
					<button :disabled="!enableFetchCode" @click="fetchCode" class="btn">
						获取验证码
					</button>
				</div>
				<!-- 输入验证码 -->
				<div v-if="current == 1" class="box-code">
					<view class="field-label">短信验证码</view>
					<verifyCode
						type="bottom"
						@confirm="submit"
						:boxActiveColor="lightColor"
						v-model="code"
						:is-focus="true"
						boxNormalColor="#D8D8D8"
						:cursorColor="lightColor"
					/>

					<button class="fetch-btn" :disabled="isCodeCountingDown" @tap="fetchCode">
						<text>
							{{ displayCodeTip }}
						</text>
					</button>
					<button class="change-mobile" @click="back">更换手机号</button>
				</div>
			</div>

			<!-- 帐号密码登录（小程序不展示） -->
			<!-- #ifndef MP-WEIXIN -->
			<div v-show="enableUserPwdBox" class="password-form">
				<u-input
					border="none"
					:custom-style="inputStyle"
					:placeholder-style="placeholderStyle"
					font-size="40rpx"
					color="#333"
					placeholder="请输入用户名"
					class="mobile"
					focus
					v-model="userData.username"
				/>
				<u-input
					border="none"
					:custom-style="inputStyle"
					:placeholder-style="placeholderStyle"
					font-size="40rpx"
					color="#333"
					placeholder="请输入密码"
					class="mobile"
					focus
					v-model="userData.password"
					type="password"
				/>

				<button :disabled="!enableUserBtnColor" @click="passwordLogin" class="btn">
					帐号密码登录
				</button>
			</div>
			<!-- #endif -->

			<view class="privacy-row" v-if="current != 1">
				<u-checkbox
					class="privacy-check"
					usedAlone
					shape="circle"
					v-model:checked="enablePrivacy"
					:active-color="lightColor"
					:size="17"
					:icon-size="12"
				></u-checkbox>
				<view class="tips">
					我已阅读并同意<text class="privacy-link" @click="navigateToPrivacy('USER_AGREEMENT')">《用户协议》</text>和<text class="privacy-link" @click="navigateToPrivacy('PRIVACY_POLICY')">《隐私政策》</text>
				</view>
			</view>
			<view v-if="current === 0 && !enableUserPwdBox" class="register-note">未注册的手机号，验证通过后将自动注册。</view>

			<!-- #ifndef MP-WEIXIN -->
			<div v-if="current != 1" class="user-password-tips" @click="enableUserPwdBox = !enableUserPwdBox">
				{{ !enableUserPwdBox ? "帐号密码" : "手机号" }}登录
			</div>
			<!-- #endif -->

			<!-- 第三方登录（小程序不展示微信登录入口） -->
			<!-- #ifndef MP-WEIXIN -->
			<div class="flex login-list">
				<template v-for="(item, index) in loginList" :key="index">
				<div v-if="item.code" :style="{ background: item.color }" class="login-item">
					<u-icon v-if="item.title != 'APPLE'" color="#fff" size="42" :name="item.icon"
						@click="navigateLogin(item)">
					</u-icon>
					<u-image v-else src="/pages/passport/static/appleidButton@2x.png" :lazy-load="false" @click="navigateLogin(item)"
						width="80" height="80" />
				</div>
				</template>
			</div>
			<!-- #endif -->
			<view class="login-footer">
				<text>仅用于账号验证，请放心登录</text>
			</view>
			<myVerification v-if="codeFlag" @send="handleVerification" class="verification" ref="verification"
				business="LOGIN" />
		</div>
		<view v-else>
			<wechatH5Login />
		</view>
	</div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, getCurrentInstance, onMounted, onBeforeUnmount } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { useStore } from '@/store'
import { openIdLogin, loginCallback, webConnect } from '@/api/connect.js'
import api from '@/config/api.js'
import { sendMobile, smsLogin, userLogin } from '@/api/login'
import myVerification from '@/components/verification/verification.vue'
import verifyCode from '@/components/verify-code/verify-code.vue'
import { getUserInfo } from '@/api/members'
import { whetherNavigate } from '@/utils/Foundation'
import storage from '@/utils/storage.js'
import wechatH5Login from './wechatH5Login.vue'
import { md5 } from '@/utils/md5.js'
import { secrecyMobile } from '@/utils/filters.js'
import { safeHideLoading } from '@/utils/loadingGuard.js'
import { getThemeStyle } from '@/utils/theme'

interface LoginListItem {
	icon: string
	color: string
	title: string
	code: string
	appcode?: string
}

const store = useStore()
const themeStyle = computed(() => getThemeStyle(store.state.theme))
const lightColor = computed(() => store.getters.lightColor || '#ff3c2a')
const { proxy } = getCurrentInstance()!

const wechatLogin = ref(false)
const flage = ref(false)
const codeFlag = ref(true)
const tips = ref('')
const enableUserPwdBox = ref(false)
const current = ref(0)
const isCodeCountingDown = ref(false)
const seconds = 60
const remainingCodeSeconds = ref(60)
let codeCountdownTimer: ReturnType<typeof setInterval> | null = null
const displayCodeTip = computed(() => {
	if (isCodeCountingDown.value) return `验证码已发送（${remainingCodeSeconds.value}）`
	return tips.value || '获取验证码'
})
const loginTitleWay = [
	{ title: '手机号登录', desc: '验证手机号，轻松开启购物' },
	{ title: '请输入验证码', desc: '已经发送验证码至' },
]
const userData = reactive({ username: '', password: '' })
const mobile = ref('')
// 按当前手机号实时计算按钮状态，删除或清空后立即恢复禁用，避免沿用上一次有效输入的状态。
const enableFetchCode = computed(() => proxy.$u.test.mobile(mobile.value))
const enableUserBtnColor = ref(false)
const enablePrivacy = ref(false)
const code = ref('')
const inputStyle = {
	height: '112rpx',
	'letter-spacing': '1rpx',
	padding: '0',
}
const placeholderStyle = 'font-size: 32rpx;line-height: 40rpx;color: #777A80;'
const loginList = ref<LoginListItem[]>([
	{ icon: 'weixin-fill', color: '#00a327', title: '微信', code: 'WECHAT' },
	{ icon: 'apple-fill', color: '#000000', title: 'Apple', code: 'APPLE' },
])
const clientType = ref('')

const verification = ref<any>(null)

onBeforeUnmount(() => {
	if (codeCountdownTimer) {
		clearInterval(codeCountdownTimer)
		codeCountdownTimer = null
	}
})

onShow(() => {
	// 只要是app登录的全部清除内容
	// #ifdef APP-PLUS
	storage.setAccessToken('')
	storage.setRefreshToken('')
	storage.setUserInfo({})
	// #endif

	//#ifdef H5
	const isWXBrowser = /micromessenger/i.test(navigator.userAgent)
	if (isWXBrowser) {
		webConnect('WECHAT').then((res) => {
			const data = res.data
			if (data.success) {
				window.location = data.result
			}
		})
	}
	//#endif
})

onMounted(() => {
	// #ifdef H5
	// 判断是否微信浏览器（仅 H5 有 window.navigator）
	const ua = window.navigator.userAgent.toLowerCase()
	if (/micromessenger/i.test(ua)) {
		wechatLogin.value = true
		return
	}
	clientType.value = 'H5'
	// #endif
	/**
	 * 条件编译判断当前客户端类型
	 */

	//#ifdef APP-PLUS
	clientType.value = 'APP'
	/**如果是app 加载支持的登录方式*/
	uni.getProvider({
		service: 'oauth',
		success: (result) => {
			loginList.value = result.provider
				.filter((value) => value === 'weixin' || value === 'apple')
				.map((value) => {
					let title = ''
					let codeVal = ''
					let color = '#8b8b8b'
					let icon = ''
					switch (value) {
						case 'weixin':
							icon = 'weixin-circle-fill'
							color = '#00a327'
							title = '微信'
							codeVal = 'WECHAT'
							break
						case 'apple':
							icon = 'apple-fill'
							color = '#000000'
							title = 'Apple'
							codeVal = 'APPLE'
							break
					}
					return {
						title,
						code: codeVal,
						color,
						icon,
						appcode: value,
					}
				})
		},
		fail: (error) => {
			uni.showToast({
				title: '获取登录通道失败' + error,
				duration: 2000,
				icon: 'none',
			})
		},
	})
	//#endif

	//微信小程序：仅手机号登录，不展示账号密码/微信第三方入口
	// #ifdef MP-WEIXIN
	clientType.value = 'WECHAT_MP'
	enableUserPwdBox.value = false
	loginList.value = []
	// #endif
})

watch(
	userData,
	() => {
		enableUserBtnColor.value = !!(userData.username && userData.password)
	},
	{ deep: true }
)

watch(flage, async (val) => {
	if (val) {
		if (enableUserPwdBox.value) {
			submitUserLogin()
			return
		}

		const canSendCode = current.value === 0 || !isCodeCountingDown.value
		if (!canSendCode) {
			proxy.$u.toast('请倒计时结束后再发送')
			return
		}

		uni.showLoading({})
		try {
			const res = await sendMobile(mobile.value)
			if (res.data.success) {
				code.value = ''
				current.value = 1
				startCodeCountdown()
			} else {
				uni.showToast({
					title: res.data.message,
					duration: 2000,
					icon: 'none',
				})
				flage.value = false
				verification.value?.getCode()
			}
		} finally {
			safeHideLoading()
		}
	} else {
		verification.value?.hide()
	}
})

onLoad((options) => {
	if (options && options.state) {
		stateLogin(options.state as string)
	}
})

function stateLogin(state: string) {
	loginCallback(state).then((res) => {
		const data = res.data
		if (data.success) {
			storage.setAccessToken(data.result.accessToken)
			storage.setRefreshToken(data.result.refreshToken)
			uni.showToast({
				title: '登录成功!',
				icon: 'none',
			})
			getUserInfo().then((user) => {
				if (user.data.success) {
					storage.setUserInfo(user.data.result)
					storage.setHasLogin(true)
				} else {
					setTimeout(() => {
						uni.showToast({
							title: user.data.message,
							icon: 'none',
						})
						storage.setAccessToken('')
						storage.setRefreshToken('')
						uni.switchTab({
							url: '/pages/tabbar/user/my',
						})
					}, 500)
				}
			})
			getCurrentPages().length > 1
				? uni.navigateBack({
						delta: getCurrentPages().length - 2,
					})
				: uni.switchTab({
						url: '/pages/tabbar/home/index',
					})
		}
	})
}

function methodFilter(codes: string[]) {
	const way: LoginListItem[] = []
	loginList.value.forEach((item) => {
		if (codes.length != 0) {
			codes.forEach((val) => {
				if (item.code == val) {
					way.push(item)
				}
			})
		} else {
			uni.showToast({
				title: '配置有误请联系管理员',
				duration: 2000,
				icon: 'none',
			})
		}
	})
	loginList.value = way
}

async function nonH5OpenId(item: LoginListItem) {
	let loginRes: UniApp.LoginRes | null = null
	await uni.login({
		provider: item.appcode as any,
		// #ifdef MP-ALIPAY
		scopes: 'auth_user',
		// #endif
		success(res) {
			loginRes = res
			uni.setStorageSync('type', item.code)
			// #ifndef MP-WEIXIN
			uni.setStorageSync('openid', (res.authResult as any)?.openid)
			;(res.authResult as any)?.unionId && uni.setStorageSync('unionId', (res.authResult as any).unionId)
			// #endif
		},
		fail() {
			uni.showToast({
				title: '第三方登录暂不可用！',
				icon: 'none',
				duration: 3000,
			})
		},
		complete() {
			uni.getUserInfo({
				provider: item.appcode as any,
				success(infoRes) {
					uni.setStorageSync('nickname', infoRes.userInfo.nickName)
					uni.setStorageSync('avatar', infoRes.userInfo.avatarUrl)
					uni.setStorageSync('unionId', infoRes.userInfo.unionId || infoRes.userInfo.unionid)

					// #ifdef MP-WEIXIN
					if (loginRes) {
						weixinMPOpenID(loginRes).then(() => {
							goOpenidLogin('WECHAT_MP')
						})
					}
					// #endif

					// #ifndef MP-WEIXIN
					goOpenidLogin('APP')
					// #endif
				},
			})
		},
	})
}

function goOpenidLogin(loginClientType: string) {
	const params: Record<string, any> = {
		uuid: uni.getStorageSync('openid'),
		source: uni.getStorageSync('type'),
		nickname: uni.getStorageSync('nickname'),
		username: uni.getStorageSync('openid'),
		avatar: uni.getStorageSync('avatar'),
		uniAccessToken: uni.getStorageSync('uni_access_token'),
		type: clientType.value,
		token: { unionId: '', openId: uni.getStorageSync('openid') },
	}
	uni.getStorageSync('unionId')
		? (params.token.unionId = uni.getStorageSync('unionId'))
		: delete params.token

	openIdLogin(params, loginClientType).then((res) => {
		if (!res.data.success) {
			uni.showToast({
				title: '第三方登录暂不可用',
				icon: 'none',
				duration: 3000,
			})
			return
		}
		storage.setAccessToken(res.data.result.accessToken)
		storage.setRefreshToken(res.data.result.refreshToken)
		uni.showToast({
			title: '第三方登录成功!',
			icon: 'none',
		})
		getUserInfo().then((user) => {
			if (user.data.success) {
				storage.setUserInfo(user.data.result)
				storage.setHasLogin(true)
				uni.switchTab({
					url: '/pages/tabbar/home/index',
				})
				if (user.data.result.mobile) {
					whetherNavigate()
				} else {
					uni.navigateTo({
						url: '/pages/mine/set/securityCenter/bindMobile',
					})
				}
			} else {
				setTimeout(() => {
					uni.showToast({
						title: user.data.message,
						icon: 'none',
					})
					storage.setAccessToken('')
					storage.setRefreshToken('')
					uni.switchTab({
						url: '/pages/tabbar/user/my',
					})
				}, 500)
			}
		})
	})
}

async function weixinMPOpenID(res: UniApp.LoginRes) {
	await miniProgramLogin(res.code).then((loginRes) => {
		uni.setStorageSync('openid', loginRes.data)
	})
}

function navigateLogin(connectLogin: LoginListItem) {
	// #ifdef H5
	const codeVal = connectLogin.code
	const buyer = api.buyer
	window.open(buyer + `/passport/connect/connect/login/web/` + codeVal, '_self')
	// #endif
	// #ifdef APP-PLUS
	nonH5OpenId(connectLogin)
	// #endif
}

function submit() {
	storage.setHasLogin(false)
	storage.setAccessToken('')
	storage.setRefreshToken('')
	storage.setUserInfo({})
	smsLogin({ mobile: mobile.value, code: code.value }, clientType.value).then((res) => {
		getUserInfoMethods(res)
	})
}

function getUserInfoMethods(res: any) {
	if (res.data.success) {
		storage.setAccessToken(res.data.result.accessToken)
		storage.setRefreshToken(res.data.result.refreshToken)
		getUserInfo().then((user) => {
			if (user.data.success) {
				storage.setUserInfo(user.data.result)
				storage.setHasLogin(true)
				storage.setAutoCp(0)
				uni.showToast({
					title: '登录成功',
					icon: 'success',
				})
				whetherNavigate()
			} else {
				setTimeout(() => {
					uni.showToast({
						title: user.data.message,
						icon: 'none',
					})
					storage.setAccessToken('')
					storage.setRefreshToken('')
					uni.switchTab({
						url: '/pages/tabbar/user/my',
					})
				}, 500)
			}
		})
	}
}

function handleVerification(val: string) {
	flage.value = val == store.state.verificationKey ? true : false
}

function back() {
	if (current.value === 1) {
		current.value = 0
		code.value = ''
		return
	}
	const pages = getCurrentPages()
	if (pages.length > 1) {
		uni.navigateBack({ delta: 1 })
		return
	}
	uni.switchTab({
		url: '/pages/tabbar/home/index',
	})
}

function navigateToPrivacy(val: string) {
	uni.navigateTo({
		url: '/pages/mine/help/tips?type=' + val,
	})
}

function startCodeCountdown() {
	if (codeCountdownTimer) clearInterval(codeCountdownTimer)
	isCodeCountingDown.value = true
	remainingCodeSeconds.value = seconds
	tips.value = `验证码已发送（${seconds}）`
	codeCountdownTimer = setInterval(() => {
		if (remainingCodeSeconds.value > 1) {
			remainingCodeSeconds.value -= 1
			return
		}
		clearInterval(codeCountdownTimer!)
		codeCountdownTimer = null
		isCodeCountingDown.value = false
		remainingCodeSeconds.value = 0
		tips.value = '重新获取验证码'
		codeFlag.value = true
	}, 1000)
	proxy.$u.toast('验证码已发送')
	flage.value = false
	codeFlag.value = false
	verification.value?.hide()
}

function passwordLogin() {
	if (!enablePrivacy.value) {
		uni.showToast({
			title: '请先阅读并同意用户协议和隐私政策',
			duration: 2000,
			icon: 'none',
		})
		return false
	}
	if (!userData.username) {
		uni.showToast({
			title: '请填写用户名',
			duration: 2000,
			icon: 'none',
		})
		return false
	}
	if (!userData.password) {
		uni.showToast({
			title: '请填写密码',
			duration: 2000,
			icon: 'none',
		})
		return false
	}
	if (!flage.value) {
		verification.value?.error()
		return false
	}
}

async function submitUserLogin() {
	const params = JSON.parse(JSON.stringify(userData))
	params.password = md5(params.password)
	try {
		const res = await userLogin(params, clientType.value)
		if (res.data.success) {
			getUserInfoMethods(res)
		} else {
			verification.value?.getCode()
			flage.value = false
		}
	} catch {
		verification.value?.getCode()
	}
}

function fetchCode() {
	if (!enablePrivacy.value) {
		uni.showToast({
			title: '请先阅读并同意用户协议和隐私政策',
			duration: 2000,
			icon: 'none',
		})
		return false
	}
	if (!proxy.$u.test.mobile(mobile.value)) {
		uni.showToast({
			title: '请填写正确手机号',
			duration: 2000,
			icon: 'none',
		})
		return false
	}
	if (!flage.value) {
		verification.value?.error()
		return false
	}
}

declare function miniProgramLogin(code: string | undefined): Promise<{ data: any }>
</script>
<style>
	page {
		background: #fff;
	}
</style>
<style lang="scss" scoped>
	/* B 清爽聚焦：单行标题与描边输入框集中操作区，橙色沿用商城操作主色。 */
	.wrapper {
		padding: 0 56rpx;
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		background: #fff;
		color: #25272a;
	}

	.login-body {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}

	.login-header {
		padding-top: 134rpx;
	}

	.title {
		font-size: 58rpx;
		font-weight: 600;
		line-height: 1.4;
		color: #25272a;
	}

	.title-line {
		display: block;
	}

	.desc,
	.desc-light {
		margin-top: 20rpx;
		font-size: 28rpx;
		line-height: 44rpx;
		color: #62666c;
	}

	.desc-light > span {
		margin-left: 8rpx;
		color: #25272a;
	}

	.header-accent {
		width: 60rpx;
		height: 8rpx;
		margin-top: 46rpx;
		border-radius: 4rpx;
		background: var(--main-color, #ff3c2a);
	}

	.login-form-block,
	.password-form {
		margin-top: 80rpx;
	}

	.field-label {
		margin-bottom: 24rpx;
		font-size: 28rpx;
		line-height: 40rpx;
		font-weight: 500;
	}

	.phone-input {
		display: flex;
		align-items: center;
		min-height: 116rpx;
		padding: 0 32rpx;
		border: 1rpx solid #e2e5e9;
		border-radius: 20rpx;
		background: #fff;
	}

	.phone-prefix {
		flex-shrink: 0;
		margin-right: 26rpx;
		padding-right: 26rpx;
		border-right: 1rpx solid #d8dbe0;
		font-size: 32rpx;
		line-height: 44rpx;
	}

	.mobile {
		flex: 1;
		min-width: 0;
	}

	.password-form .mobile {
		padding: 0 32rpx;
		margin-bottom: 24rpx;
		border: 1rpx solid #e2e5e9;
		border-radius: 20rpx;
	}

	.btn,
	.fetch-btn {
		width: 100%;
		box-sizing: border-box;
		margin: 48rpx 0 0;
		padding: 0 16rpx;
		border: 0;
		height: 104rpx;
		border-radius: 20rpx;
		background: var(--main-color, #ff3c2a);
		color: #fff;
		font-size: 32rpx;
		font-weight: 500;
		line-height: 104rpx;
		text-align: center;

		&::after {
			border: 0;
		}

		&[disabled] {
			background: var(--main-color, #ff3c2a);
			color: #fff;
			opacity: 0.45;
		}
	}

	.privacy-row {
		display: flex;
		align-items: flex-start;
		margin-top: 38rpx;
	}

	.privacy-check {
		flex-shrink: 0;
		margin-right: 8rpx;

		/* 扩大协议勾选热区，保持图标与首行文字对齐。 */
		:deep(.u-checkbox) {
			margin: 0;
			min-height: 88rpx;
			min-width: 34rpx;
			align-items: flex-start;
			padding-top: 6rpx;
		}
	}

	.tips {
		flex: 1;
		font-size: 24rpx;
		line-height: 44rpx;
		color: #64676d;
	}

	.privacy-link {
		color: var(--main-color, #ff3c2a);
	}

	.register-note {
		margin-top: 0;
		font-size: 24rpx;
		line-height: 40rpx;
		color: #757980;
	}

	.box-code {
		margin-top: 0;
	}

	.change-mobile {
		margin: 24rpx auto 0;
		padding: 0 24rpx;
		border: 0;
		min-height: 88rpx;
		background: transparent;
		font-size: 28rpx;
		line-height: 88rpx;
		color: #62666c;

		&::after {
			border: 0;
		}
	}

	.user-password-tips {
		margin: 32rpx 0;
		font-size: 28rpx;
		line-height: 44rpx;
		text-align: center;
		color: #62666c;
	}

	.login-list {
		display: flex;
		margin-top: 24rpx;
		margin-bottom: 40rpx;
		align-items: center;
		justify-content: center;
	}

	.login-item {
		width: 80rpx;
		height: 80rpx;
		margin: 0 20rpx;
		border-radius: 10rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.login-footer {
		margin-top: auto;
		padding-top: 80rpx;
		padding-bottom: calc(80rpx + env(safe-area-inset-bottom));
		font-size: 24rpx;
		line-height: 40rpx;
		color: #777b82;
		text-align: center;
	}
</style>
