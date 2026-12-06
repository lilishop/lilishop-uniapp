# 贡献指南（Contributing to Lilishop uni-app）

感谢你关注并参与 **Lilishop 移动端（`lilishop-uniapp`）** 的共建！本仓库基于 `uni-app + Vue 3 + uview-plus 3.x`，一套代码覆盖 H5、微信小程序及 Android / iOS App。

## 1. 开发环境准备

- **Node.js 18+**（用于依赖安装、自动化测试与 `vue-tsc` 类型检查）
- **HBuilderX**（最新正式版，用于本地运行与编译 H5 / 微信小程序 / App）
- 配套运行中的后端 API（参见 [`docker`](https://gitee.com/beijing_hongye_huicheng/docker) 仓库一键联调）

## 2. 本地配置与验证

```bash
# 1. 安装依赖（会自动执行 postinstall 补丁脚本）
npm install

# 2. 复制环境变量模板为本地配置（.env.local 已被 gitignore，切勿提交）
cp .env.example .env.local

# 3. 运行单元测试与 TypeScript 静态类型检查
npm test
npm run typecheck
```

## 3. 代码与多端适配约定

1. **多端兼容性**：
   - 改动涉及条件编译（`#ifdef H5` / `#ifdef MP-WEIXIN` / `#ifdef APP-PLUS`）时，请明确验证或说明受影响的目标端表现。
   - API 基准地址统一通过 `config/api.js` 与 `VITE_*` / `VUE_APP_*` 环境变量控制，不在业务页面硬编码生产或内网域名。
2. **安全与配置卫生**：
   - 切勿在 `manifest.json`、`.env.*` 或业务代码中提交真实微信小程序 Secret、高德私钥、推送密钥或真实用户 Token。
   - IM 客服 WebSocket 统一连接 `/lili/webSocket` 并通过握手头与首帧 `AUTH` 消息鉴权，禁止将 Token 拼接到 URL 中。
3. **测试补充**：
   - 涉及订单结算、支付确认、促销计算、SKU 规格或接口配置逻辑的改动，请在 `scripts/` 中补充对应的单元测试并纳入 `npm test`。

## 4. 提交规范与 PR 流程

1. Fork 本仓库并基于 `master` 切出独立分支（如 `feat/mp-address-sync`、`fix/sku-price-display`）。
2. Commit 信息遵循 [Conventional Commits](https://www.conventionalcommits.org/)。
3. 提交 PR 前请自查：
   - [ ] `npm test` 与 `npm run typecheck` 全部通过
   - [ ] 未提交 `.env.local`、私有 `manifest.json` 密钥或无关临时文件
   - [ ] 在 PR 描述中写明已验证的终端（H5 / 微信小程序 / App）及对应后端变更链接（如有）

## 5. 许可协议与行为准则

- 向本项目提交的所有贡献均默认遵循 [Apache-2.0](./LICENSE) 开源协议。
- 请遵守 [行为准则](./CODE_OF_CONDUCT.md)。
