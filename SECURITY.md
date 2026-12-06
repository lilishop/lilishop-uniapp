# 安全策略（Security Policy）

## 支持的版本

当前安全修复持续合入以下主干分支：

| 分支 / 版本 | 是否提供安全修复 |
| :--- | :---: |
| `master`（uni-app / Vue 3 / uview-plus 3.x） | ✅ 支持 |
| 历史旧分支（Vue 2） | ❌ 不再维护 |

## 报告安全漏洞

**请勿通过公开的 GitHub / Gitee Issue、Pull Request 或公开交流群披露未修复的安全漏洞。**

如发现移动端鉴权缺陷、敏感配置泄露、WebView / 跳转安全问题或依赖高危 CVE，请通过以下私密渠道反馈：

1. **GitHub 私有漏洞报告（推荐）**：在对应仓库页面进入 `Security -> Advisories -> Report a vulnerability` 提交私密报告。
2. **官方支持渠道**：通过 [官方网站](https://pickmall.cn) 或 [官方在线客服](https://work.weixin.qq.com/kfid/kfc4d8dc24a73c15f44) 注明「安全漏洞私密上报」联系维护团队。

请尽量提供受影响平台（H5 / 微信小程序 / Android / iOS）、提交哈希、最小复现步骤及影响说明。

## 移动端发布安全基线

1. **不向仓库提交私有配置**：本地调试使用的 `.env.local` 与自有 `manifest.json` 私有 AppID / 证书密钥不得提交到公共仓库。
2. **HTTPS / WSS 与安全鉴权**：生产构建的 `VITE_BUYER_API_URL`、`VITE_STORE_API_URL`、`VITE_IM_API_URL`、`VITE_MQTT_URL` 必须使用加密协议；IM WebSocket 通过握手头与首帧 `AUTH` 消息完成鉴权，不将 Token 暴露在 URL 中。
3. **服务端为准原则**：价格、优惠、库存与支付结果均以服务端校验为准，不在客户端信任本地缓存或 URL 参数决定交易结果。
