# Changelog

本文件记录 `lilishop-uniapp`（uni-app Vue 3 移动端买家工程：H5 / 微信小程序 / Android & iOS App）的重要版本变更，遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 与 [语义化版本 2.0.0](https://semver.org/lang/zh-CN/) 规范。

## 四仓配套版本矩阵

| 发布版本 | `lilishop` | `lilishop-ui` | `lilishop-uniapp` | `docker` |
| :--- | :---: | :---: | :---: | :---: |
| **`v5.1.0`**（2026-12-07） | `5.1.0` | `5.1.0` | `5.1.0`（`versionCode: 510`） | `5.1.0` |

---

## [5.1.0] - 2026-12-07

> 本次版本为四仓对齐里程碑版本（自 `v5.0.6` 以来累计 32+ 项工程化、纯 CLI 构建、安全与移动端体验升级）。

### Added
- **脱离 HBuilderX 的纯 CLI Vite 构建与 CI 双端门禁**：
  - 引入锁定版本的 `@dcloudio/*`（`3.0.0-5030420261029002`）与 `vite@5.2.8`，新增 `dev:h5`、`build:h5`、`dev:mp-weixin`、`build:mp-weixin` 脚本及跨平台入口 `scripts/uni-cli.mjs`；
  - `vite.config.js` 支持 HBuilderX 与纯 CLI 双模构建，并同源对齐 `@vue/*@3.4.21` 避免 `vue-tsc` 提升 `@vue/shared@3.5.x` 触发的运行时只读属性异常；
  - GitHub Actions CI 接入 `vue-tsc` 类型门禁、自动化单测及 H5 / 微信小程序双端构建校验，清理已失效的 `vue.config.js`。
- **业务与配置能力**：
  - `config/api.js` 与 `config/config.js` 全面支持 `VITE_*` / `VUE_APP_*` 环境变量覆盖，新增 `.env.example` 与脱敏模板 `manifest.example.json`；
  - 新增 SKU 到货登记与站内信提醒、微信支付订单入口分流页、基于售后的交易投诉、地址选择模式及完善的支付成功页推广跳转；
  - 补齐中英文 README Quick Start 与标准 Apache-2.0 开源治理套件（`NOTICE`、`CONTRIBUTING.md`、`SECURITY.md`、`CODE_OF_CONDUCT.md`、Issue/PR 模板与 Dependabot）。

### Security
- 清理 `manifest.json` 与 `config/config.js` 中的硬编码微信/QQ/高德敏感密钥与 AppID；
- IM 客服 WebSocket 改为请求头与首帧 `AUTH` 握手鉴权，不再在 URL 中暴露 `accessToken`；
- 对齐请求拦截器：`HTTP 401 / code 20004` 无感续期、`HTTP 403` 仅提示不清除登录态、`HTTP 429` 正常弹出限流提示。

### Changed & Fixed
- 为 198 个 `<script setup lang="ts">` 页面补齐 `tsconfig.json` 与 `vue-tsc` 静态检查并修复多处真实 TS / 运行时隐患；
- 系统性提升登录、订单、售后、评价、优惠券、支付、分销、钱包与设置页的文字对比度、金额 `tabular-nums` 排版、底部安全区与图片裁剪 `mode`，修复未注册死链、跨端浏览器 API 防护与无规格商品默认选中问题。
