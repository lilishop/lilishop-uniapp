// 仅直接访问 import.meta.env，禁止使用 `typeof import.meta`，避免微信小程序 CJS 构建注入 require("url") 导致启动白屏
const env = import.meta.env || {};
const name = "lilishop"; //全局商城name
const schemeName = "lilishop"; //唤醒app需要的schemeName
export default {
  name: name,
  schemeLink: `${schemeName}://`, //唤起app地址
  downloadLink: env.VITE_DOWNLOAD_LINK || "", //下载地址，下载app的地址
  shareLink: env.VITE_SHARE_LINK || "", //分享地址，也就是在h5中默认的复制地址
  appid: env.VITE_MP_WEIXIN_APPID || "", //小程序唯一凭证，即 AppID，通过 .env.local 注入（切勿在仓库提交生产凭证）
  aMapKey: env.VITE_AMAP_WEB_KEY || "", //高德 Web 服务 Key，通过 .env.local 注入
  scanAuthNavigation: env.VITE_SCAN_AUTH_ORIGINS
    ? env.VITE_SCAN_AUTH_ORIGINS.split(",").map((item) => item.trim()).filter(Boolean)
    : [], //扫码认证跳转域名配置 会根据此处配置的路由进行跳转
  iosAppId: env.VITE_IOS_APP_ID || "", //AppStore的应用地址id 具体在分享->拷贝链接中查看
  logo: env.VITE_APP_LOGO || "/static/logo.png", //logo地址
  customerServiceMobile: env.VITE_CUSTOMER_SERVICE_MOBILE || "", //客服电话
  customerServiceEmail: env.VITE_CUSTOMER_SERVICE_EMAIL || "", //客服邮箱
  imWebSrc: env.VITE_IM_WEB_SRC || "", //IM地址
  baseWsUrl: env.VITE_IM_WS_URL || "", // IM WS 地址
  enableGetClipboard: false, //是否启用粘贴板获取 scanAuthNavigation 中的链接，如果匹配则会跳转到对应页面
  enableMiniBarStartUpApp: false, //是否在h5中右侧浮空按钮点击启动app
  /**
   * 如需更换主题请修改此处以及uni.scss中的全局颜色
   */
  mainColor: "#ff3c2a", // 主题色
  lightColor: "#ff6b35", // 高亮主题色
  aiderLightColor: "#ff9f28", // 辅助高亮颜色
  defaultUserPhoto: "/static/missing-face.png", // 默认用户头像
  enableFetchMobileLogin: false // 是否启用获取手机号登录 如果微信小程序提示封禁手机号获取权限 可将此选项设置成false作为备用登录方案
};
