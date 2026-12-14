<template>
  <view class="wrapper">
    <view v-if="loading" class="state-box">
      <text class="state-text">正在加载协议内容...</text>
    </view>
    <view v-else-if="loadError" class="state-box">
      <text class="state-text">协议内容加载失败，请检查网络后重试</text>
      <view class="retry-btn" @click="retryLoad">重新加载</view>
    </view>
    <view v-else-if="displayContent" class="content-card">
      <u-parse :lazy-load="true" :selectable="true" :content="displayContent"></u-parse>
    </view>
    <view v-else class="state-box">
      <text class="state-text">暂无相关协议内容</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getArticleDetailByType } from '@/api/article'

const ARTICLE_TYPE_MAP: Record<string, { title: string; type: string }> = {
  USER_AGREEMENT: { title: '用户服务协议', type: 'USER_AGREEMENT' },
  PRIVACY_POLICY: { title: '隐私政策', type: 'PRIVACY_POLICY' },
  LICENSE_INFORMATION: { title: '证照信息', type: 'LICENSE_INFORMATION' },
  ABOUT: { title: '关于我们', type: 'ABOUT' },
  STORE_REGISTER: { title: '店铺入驻协议', type: 'STORE_REGISTER' },
}

/** 协议正文兜底：当服务端尚未配置或仍为演示短占位文案（如含「xxx公司」）时展示完整合规协议 */
const FALLBACK_AGREEMENTS: Record<string, string> = {
  USER_AGREEMENT: `<div style="line-height:1.8;color:#333;font-size:14px;">
<h2 style="font-size:18px;font-weight:600;margin:0 0 8px;">用户服务协议</h2>
<p style="color:#666;font-size:12px;margin:0 0 16px;">更新日期：2026年12月12日　生效日期：2026年12月12日</p>
<p>欢迎您使用由北京宏业汇成科技有限公司（以下简称“平台”或“我们”）运营的 Lilishop 商城（含微信小程序、H5、PC 端及相关客户端，以下统称“本平台”）。在您注册、登录或使用本平台服务前，请您务必审慎阅读、充分理解本协议各条款内容，特别是免除或限制责任、资金交易、售后服务及争议解决条款。您勾选同意并完成注册或登录，即视为您已充分理解并同意接受本协议的全部内容。</p>
<h3 style="font-size:15px;font-weight:600;margin:18px 0 8px;">一、协议范围与主体</h3>
<p>1.1 本协议是您与平台之间关于注册、登录、浏览商品、下单交易、余额及提现、售后维权等各项服务所订立的有效契约。</p>
<p>1.2 平台公示的《隐私政策》、商品详情页规则、售后规则、提现规则、积分与优惠券规则均为本协议不可分割的组成部分，与本协议具有同等法律效力。</p>
<h3 style="font-size:15px;font-weight:600;margin:18px 0 8px;">二、账号注册、使用与注销</h3>
<p>2.1 您应具备完全民事行为能力；如您为未成年人，应在监护人指导下阅读本协议并在取得监护人同意后使用本平台。</p>
<p>2.2 您可通过手机号验证码或微信授权方式注册、登录本平台。您应保证提供的资料真实、准确、合法，并妥善保管账号及验证码。</p>
<p>2.3 如您需注销账号，可通过平台设置或联系客服提出申请。核验身份且无未完结订单、未结清款项及纠纷后，我们将依法完成注销并删除或匿名化处理您的个人信息。</p>
<h3 style="font-size:15px;font-weight:600;margin:18px 0 8px;">三、商品交易、支付与配送</h3>
<p>3.1 您在下单前请仔细核对商品名称、规格、价格、数量、收货人姓名、联系电话及收货地址。提交订单并完成支付后，交易合同成立。</p>
<p>3.2 订单价格、促销优惠、优惠券、积分及运费均以提交订单时平台结算页面实际展示并经服务端校验的结果为准。</p>
<p>3.3 实物商品由对应商家或平台仓库通过合作物流配送至您指定的收货地址；电子卡券及虚拟服务按页面约定方式自动发放或核销。</p>
<h3 style="font-size:15px;font-weight:600;margin:18px 0 8px;">四、售后服务与退款</h3>
<p>4.1 您依法享有七天无理由退货（法律法规或商品属性明确不适用七天无理由退货的商品除外）及质量问题退换货权益，可在“我的订单”中发起售后申请。</p>
<p>4.2 售后审核通过后，退款将按原支付路径或约定账户退回，具体到账时间以支付渠道处理时效为准。</p>
<h3 style="font-size:15px;font-weight:600;margin:18px 0 8px;">五、余额、提现及营销权益</h3>
<p>5.1 您账户内的可提现余额可按提现页面公示的规则申请提现：不设最低提现门槛（0.01 元起可提现），单笔最高 9,999 元，每日最多申请 5 次，全天 24 小时可申请，免收手续费，审核通过后通常实时至 1~3 个工作日内到账至您的收款账户。</p>
<p>5.2 积分、优惠券、礼品卡等营销权益仅限在本平台按对应活动规则与有效期内使用，不可非法倒卖、套现或转让。</p>
<h3 style="font-size:15px;font-weight:600;margin:18px 0 8px;">六、用户行为规范与争议解决</h3>
<p>6.1 您须遵守国家法律法规，不得利用本平台从事违法违规、虚假交易、恶意刷单、套取优惠或攻击系统等行为。</p>
<p>6.2 本协议适用中华人民共和国法律。因本协议产生的争议，双方应友好协商解决；协商不成的，任何一方均可向平台运营方所在地有管辖权的人民法院提起诉讼。</p>
<p style="margin-top:16px;color:#666;">运营主体：北京宏业汇成科技有限公司</p>
</div>`,
  PRIVACY_POLICY: `<div style="line-height:1.8;color:#333;font-size:14px;">
<h2 style="font-size:18px;font-weight:600;margin:0 0 8px;">隐私政策</h2>
<p style="color:#666;font-size:12px;margin:0 0 16px;">更新日期：2026年12月12日　生效日期：2026年12月12日</p>
<p>北京宏业汇成科技有限公司（以下简称“我们”）深知个人信息对您的重要性，严格遵守《中华人民共和国个人信息保护法》《中华人民共和国网络安全法》及微信小程序平台相关隐私保护规范。本《隐私政策》旨在清晰向您说明，您在使用 Lilishop 商城（含微信小程序、H5 及 PC 端）服务时，我们收集、使用、存储、共享和保护您个人信息的目的、方式、范围以及您享有的权利。<strong>我们在收集您的任何个人信息前，均会向您明示收集目的并取得您的主动授权同意；您拒绝提供非核心业务所需信息时，不会影响您正常浏览商品及使用其他基础功能。</strong></p>
<h3 style="font-size:15px;font-weight:600;margin:18px 0 8px;">一、我们如何收集和使用您的个人信息</h3>
<p><strong>1. 账号注册、登录与身份管理</strong><br />• 收集信息：手机号码、微信账号标识（OpenID/UnionID）、您主动设置或授权的昵称及头像。<br />• 使用目的与方式：用于为您创建及登录商城账号、核验账号归属、发送登录验证码及保障账号安全。仅在您勾选同意本政策并主动点击“微信快捷授权登录”或“手机号验证码登录”后收集。</p>
<p><strong>2. 商品下单、物流配送与开票服务</strong><br />• 收集信息：收货人姓名、收货人手机号码、省市区及详细收货地址、订单商品及交易记录、发票抬头及税号（仅当您主动申请开具发票时）。<br />• 使用目的与方式：用于生成订单、向商家和物流服务商同步履约信息以完成商品派送、提供物流查询及开具电子/纸质发票。</p>
<p><strong>3. 支付结算与余额提现</strong><br />• 收集信息：订单支付金额、支付渠道流水号、账户余额变动记录；当您申请提现时，根据所选渠道收集微信零钱标识或支付宝实名姓名及收款账号。<br />• 使用目的与方式：用于完成微信支付/支付宝/余额付款核验、退款原路退回以及提现审核与打款。</p>
<p><strong>4. 售后服务、商品评价与在线客服</strong><br />• 收集信息：您主动提交的评价文字、售后问题描述、投诉内容、客服沟通记录以及您主动上传的凭证图片。<br />• 使用目的与方式：用于展示商品评价、处理退货退款与平台仲裁、响应客服咨询。相册或相机权限仅在您点击上传图片时经您授权单次调用。</p>
<p><strong>5. 收货地址选点与自提服务（可选权限）</strong><br />• 收集信息：您的地理位置信息（经纬度与所在地区）。<br />• 使用目的与方式：仅在您编辑收货地址主动选择“地图选点”并明确授权定位权限时使用，拒绝授权后仍可手动选择省市区，不影响正常购物下单。</p>
<p><strong>6. 交易安全保障与基础运维</strong><br />• 收集信息：商品浏览记录、收藏、购物车数据、操作日志、设备型号、操作系统版本及 IP 地址。<br />• 使用目的与方式：用于同步购物车与足迹、排查系统故障、识别异常刷单与保障账户交易安全。</p>
<h3 style="font-size:15px;font-weight:600;margin:18px 0 8px;">二、系统权限调用说明</h3>
<p>• <strong>手机号权限</strong>：仅在您点击绑定/授权手机号登录时弹出微信官方授权窗，由您自主决定是否允许。<br />• <strong>相册与相机权限</strong>：仅在您更换头像、发布评价图、上传售后或投诉凭证时经您授权使用。<br />• <strong>位置信息权限</strong>：仅在您主动使用地图选点填写收货地址时经您授权使用。<br />• <strong>剪贴板权限</strong>：仅在您主动点击“复制订单号”“复制卡密”等按钮时写入指定文本，不主动读取您剪贴板中的无关内容。</p>
<h3 style="font-size:15px;font-weight:600;margin:18px 0 8px;">三、信息共享、存储与安全保护</h3>
<p>3.1 我们不会向任何无关第三方出售、出租或非法共享您的个人信息；仅在履约必需范围内向入驻商家、物流承运商及微信支付/支付宝等持牌支付机构提供必要信息。</p>
<p>3.2 您的个人信息均存储于中华人民共和国境内服务器，仅在实现服务目的及法律法规要求的最短期限内留存，采用 HTTPS 传输加密、密码加盐哈希与最小权限访问控制保障数据安全。</p>
<h3 style="font-size:15px;font-weight:600;margin:18px 0 8px;">四、您的权利与联系我们</h3>
<p>4.1 您可随时在“个人中心”查阅、更正或删除个人资料、收货地址与足迹，亦可在微信小程序右上角“设置”中随时撤回各项系统权限授权，或申请注销账号。</p>
<p>4.2 若您为未成年人，请在监护人陪同与同意下使用本服务。如您对本政策有任何疑问或投诉，请通过商城“在线客服 / 意见反馈”联系我们，我们将在 15 个工作日内完成核查与回复。</p>
<p style="margin-top:16px;color:#666;">个人信息处理者：北京宏业汇成科技有限公司</p>
</div>`,
}

const article = ref<any>(null)
const loading = ref(false)
const loadError = ref(false)
const currentType = ref('')

/** 过滤空内容、过短演示占位协议或含「xxx公司」的测试文案 */
const displayContent = computed(() => {
  const raw = String(article.value?.content || '').trim()
  const fallback = FALLBACK_AGREEMENTS[currentType.value] || ''
  if (fallback && (!raw || raw.length < 300 || raw.includes('xxx公司'))) {
    return fallback
  }
  return raw
})

onLoad((option) => {
  const typeKey = option?.type || ''
  const meta = ARTICLE_TYPE_MAP[typeKey]
  if (!meta) return
  currentType.value = meta.type
  uni.setNavigationBarTitle({ title: meta.title })
  fetchArticle(meta.type)
})

/** 拉取指定类型协议/文章正文；若协议存在本地合规兜底则在网络异常时仍可展示完整条款 */
function fetchArticle(type: string) {
  loading.value = true
  loadError.value = false
  getArticleDetailByType(type)
    .then((res) => {
      if (res?.data?.success && res.data.result) {
        article.value = res.data.result
      } else if (!FALLBACK_AGREEMENTS[type]) {
        loadError.value = true
      }
    })
    .catch(() => {
      if (!FALLBACK_AGREEMENTS[type]) {
        loadError.value = true
      }
    })
    .finally(() => {
      loading.value = false
    })
}

/** 重新加载当前协议 */
function retryLoad() {
  if (currentType.value) {
    fetchArticle(currentType.value)
  }
}
</script>

<style lang="scss" scoped>
.wrapper {
  min-height: 100vh;
  background: #ffffff;
  padding: 24rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.content-card {
  font-size: 28rpx;
  color: #333333;
  line-height: 1.8;
}

.state-box {
  padding: 160rpx 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
}

.state-text {
  font-size: 28rpx;
  color: #888888;
  text-align: center;
}

.retry-btn {
  padding: 14rpx 40rpx;
  border-radius: 36rpx;
  border: 1px solid #dddddd;
  font-size: 26rpx;
  color: #333333;
}
</style>
