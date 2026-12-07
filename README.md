<div align="center">
  <img src="./icon.png" width="80" alt="Lilishop Logo" />
  <h1>Lilishop(PickMall) 开源商城系统 - 移动端 (uni-app)</h1>

  <p>
    <a href="https://github.com/lilishop/lilishop"><img src="https://img.shields.io/github/stars/lilishop/lilishop.svg?style=social&logo=github" alt="GitHub Stars" /></a>
    <a href="https://gitee.com/beijing_hongye_huicheng/lilishop"><img src="https://gitee.com/beijing_hongye_huicheng/lilishop/badge/star.svg?theme=dark" alt="Gitee Stars" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License" /></a>
    <a href="https://vuejs.org/"><img src="https://img.shields.io/badge/Vue-3-brightgreen.svg" alt="Vue 3" /></a>
    <a href="https://uniapp.dcloud.net.cn/"><img src="https://img.shields.io/badge/uni--app-Vue3-blue.svg" alt="uni-app" /></a>
  </p>

  <p>
    <a href="https://pickmall.cn">🏠 官方网站</a> ·
    <a href="https://bdwx2tfwwt.feishu.cn/wiki/space/7675179368632617952?ccm_open_type=lark_wiki_spaceLink&open_tab_from=wiki_home">📖 产品文档</a> ·
    <a href="#2-在线演示">📱 在线演示</a> ·
    <a href="#4-快速开始quick-start">🚀 快速开始</a> ·
    <a href="#8-社区与支持">💬 微信交流群</a>
  </p>

  <p>
    <b>简体中文</b> | <a href="./README.en.md">English</a>
  </p>
</div>

> ⭐ **如果觉得项目不错，请点击右上角 `Star` 收藏支持！您的 Star 是我们持续开源迭代的最大动力！**

**LILISHOP** 是基于 Spring Boot / Vue 3 / uni-app 开发的开源商城系统，支持 B2B2C 多商户商城、微信小程序商城、H5 商城、APP 商城、直播电商、分销返佣、秒杀活动。

### ✨ 为什么选择 Lilishop
- 🟢 **真 Apache-2.0 协议**：支持免费商用与私有化闭源二开，无版权后顾之忧。
- 🚀 **Vue 3 全新栈**：基于 `uni-app + Vue 3 + uview-plus 3.x`，告别老旧 Vue 2 模板。
- 🧩 **生产级完整度**：非静态切图模板，完整覆盖 B2B2C 多商户、可视化装修、IM 客服、秒杀拼团、分销直播全闭环。

---

## 1. 项目简介

**Lilishop** 是一款功能完善的 B2B2C 多商户商城系统，采用前后端分离架构，全端代码开源。  
后端基于 **Spring Boot 4**（Java 21）构建，具备高内聚、低耦合的特性，支持分布式部署；前端覆盖 PC、H5、小程序和 APP，基于 **Vue 3** 和 **uni-app** 开发。

本仓库（`lilishop-uniapp`）为 **买家端移动端源码**，一套代码同时支持 **H5、微信小程序、Android / iOS APP**。

- **官方网站**: <https://pickmall.cn>
- **官方文档**: [产品文档](https://bdwx2tfwwt.feishu.cn/wiki/space/7675179368632617952?ccm_open_type=lark_wiki_spaceLink&open_tab_from=wiki_home)
- **Gitee 仓库**: <https://gitee.com/beijing_hongye_huicheng>
- **GitHub 主仓库**: <https://github.com/lilishop/lilishop>

---

## 2. 在线演示

> **注意**: 演示站手机验证码统一为 `111111`。演示环境部署于 `master` 分支。

| 微信小程序 | 移动端 H5（[点击直接访问](https://m-b2b2c.pickmall.cn)） |
| :---: | :---: |
| <img src="https://static.pickmall.cn/images/h5-qrcode.png" width="180" alt="微信小程序体验码" /> | <img src="https://lilishop-wechat.oss-cn-beijing.aliyuncs.com/h5-qrcode.png" width="180" alt="移动端 H5 体验二维码" /> |
| 微信扫码体验小程序 | 手机扫码或访问 <https://m-b2b2c.pickmall.cn> |

- **商城 PC 端**: <https://pc-b2b2c.pickmall.cn>
- **平台管理端**: <https://admin-b2b2c.pickmall.cn>
  - 账号: `admin` / 密码: `123456`
- **店铺管理端**: <https://store-b2b2c.pickmall.cn>
  - 账号: `13011111111` / 密码: `111111`

### 移动端界面预览

| 商城首页 | 商品列表 | 商品详情 | 填写订单 | 个人中心 |
| :---: | :---: | :---: | :---: | :---: |
| <img src="https://lilishop-wechat.oss-cn-beijing.aliyuncs.com/image.png" width="160" alt="商城首页" /> | <img src="https://lilishop-wechat.oss-cn-beijing.aliyuncs.com/image3.png" width="160" alt="商品列表" /> | <img src="https://lilishop-wechat.oss-cn-beijing.aliyuncs.com/image4.png" width="160" alt="商品详情" /> | <img src="https://lilishop-wechat.oss-cn-beijing.aliyuncs.com/image5.png" width="160" alt="填写订单" /> | <img src="https://lilishop-wechat.oss-cn-beijing.aliyuncs.com/image2.png" width="160" alt="个人中心" /> |

---

## 3. 核心特性与技术栈

### 核心特性
- **全端覆盖**: 一套 `uni-app` 代码库支持 H5、微信小程序、Android / iOS APP，大幅降低多端开发与维护成本。
- **商家入驻**: 支持多商家入驻，构建平台化 B2B2C 电商生态。
- **可视化装修**: 支持首页及专题楼层（`pages/floor`）动态可视化配置与主题色切换。
- **即时通讯与直播**: 集成腾讯云 IM / MQTT 消息推送及 HLS 视频流，支持在线客服与直播带货。
- **完整电商闭环**: 涵盖商品浏览、购物车、多种促销（秒杀/拼团/优惠券/积分/砍价/分销）、订单履约、售后维权、会员中心等全流程。

### 移动端技术栈
| 类别 | 技术选型 | 说明 |
| :--- | :--- | :--- |
| 核心框架 | `uni-app` + `Vue 3` | 跨端开发框架（支持 Vue 3 语法与渲染） |
| 状态管理 | `Vuex 4` | 全局登录态、购物车与用户状态管理 |
| UI 组件库 | `uview-plus 3.x` | 适配 Vue 3 的 uni-app 多端 UI 组件库 |
| 即时通讯 | 原生 `WebSocket`（首帧 `AUTH` 握手）/ `mqtt 5.x` / `@tencentcloud/chat` | 在线客服消息收发、直播弹幕与实时通知推送 |
| 音视频流 | `hls.js` | 直播流播放支持 |
| 样式与质量 | `Sass (SCSS)` + `TypeScript (vue-tsc)` + Node 自动化测试 | 全局主题变量（`uni.scss`）、静态类型检查与核心工具单测 |

---

## 4. 快速开始（Quick Start）

### 环境要求

- **Node.js 22+**（推荐 22 LTS，用于安装依赖、运行 `postinstall` 补丁、纯 CLI 构建 H5/微信小程序、单测与 `vue-tsc` 类型检查）
- **HBuilderX**（可选：H5 与微信小程序现已支持脱离 HBuilderX 纯 CLI 构建；Android / iOS App 云打包及真机基座调试仍可使用 HBuilderX）
- 配套运行中的后端 API（`buyer-api :8888`、`manager-api :8887`、`im-api :8885`，参见 [`docker` 仓库一键联调](https://gitee.com/beijing_hongye_huicheng/docker)）

### 本地配置与运行

```bash
# 1. 安装依赖（自动触发 postinstall 应用 patches/ 与 scripts/patch-mqtt-abort.js）
npm install

# 2. 复制环境变量模板并填写本地/自有配置（.env.local 已被 gitignore，切勿提交真实密钥）
cp .env.example .env.local
# 常用项：VITE_BUYER_API_URL / VITE_STORE_API_URL / VITE_IM_API_URL / VITE_MQTT_URL / VITE_MP_WEIXIN_APPID

# 3. 可选：按 manifest.example.json 调整自有小程序 AppID 与三方 SDK 权限
```

- **方式一：纯 CLI 运行与构建（推荐，无需安装 HBuilderX，支持 CI 与 Docker 自动化）**：

```bash
# H5 本地热更新开发 / 生产构建（产物输出至 dist/build/h5）
npm run dev:h5
npm run build:h5

# 微信小程序本地编译 / 生产构建（产物输出至 dist/build/mp-weixin，直接导入微信开发者工具）
npm run dev:mp-weixin
npm run build:mp-weixin
```

- **方式二：HBuilderX 双模兼容**：直接将本仓库导入 **HBuilderX**，选择 `运行 -> 运行到浏览器 / 微信开发者工具 / 手机或模拟器`，或执行 Android / iOS App 云打包（使用 `docker/start-dev` 联调时会自动探测 `dev:h5` 并生成 `.env.local`）。
- 执行单元测试与静态类型检查：

```bash
npm test
npm run typecheck
```

---

## 5. 目录结构

```text
lilishop-uniapp
├── api/                  # 各业务模块接口定义（会员、商品、订单、促销、IM 等）
├── components/           # 公共业务与基础组件
├── config/               # 全局配置目录
│   ├── api.js            # 接口域名配置（支持 VITE_* / VUE_APP_* 环境变量覆盖）
│   └── config.js         # 商城名称、小程序 AppID、高德 Key、主题色等全局参数
├── hybrid/               # App 端本地 HTML 资源（如异常页、WebView 辅助页）
├── js_sdk/               # 第三方及 uni-app 插件 SDK
├── lib/                  # 基础工具库封装
├── pages/                # 页面与分包目录
│   ├── tabbar/           # 底部导航主包页面（首页、分类、购物车、我的等）
│   ├── passport/         # 登录、注册、找回密码分包
│   ├── product/          # 商品详情、列表、评价、店铺主页分包
│   ├── cart/             # 购物车与结算页分包
│   ├── order/            # 订单列表、详情、售后、物流、发票分包
│   ├── promotion/        # 秒杀、拼团、砍价、积分商城、分销、直播等营销分包
│   ├── mine/             # 个人中心、钱包、积分、收藏、地址管理、IM 客服分包
│   ├── floor/            # 可视化装修楼层组件与专题页
│   └── navigation/       # 导航与搜索相关页面
├── patches/              # patch-package 第三方依赖补丁
├── scripts/              # 纯 CLI 构建入口 (uni-cli.mjs)、依赖修补与自动化测试 (run-tests.mjs)
├── static/               # 静态图片与字体资源
├── store/                # Vuex 状态管理
├── styles/               # 公共样式文件
├── uni_modules/          # uni_modules 模块（含 uview-plus 等）
├── utils/                # 请求拦截器、加密、校验、存储等工具函数
├── .env.example          # 本地与三方配置环境变量示例模板
├── manifest.example.json # 多端应用配置参考模板（脱敏示例）
├── manifest.json         # uni-app 多端应用配置（AppID、权限、SDK 配置等）
├── pages.json            # 页面路由、分包加载与导航栏配置
├── tsconfig.json         # TypeScript / vue-tsc 类型检查配置
├── vite.config.js        # Vite 构建与 envPrefix（VITE_ / VUE_APP_）配置
├── App.vue               # 应用入口组件
├── main.js               # 应用初始化入口
└── uni.scss              # 全局 SCSS 变量与主题色定义
```

---

## 6. 配套源码仓库

本仓库专注于买家端 **H5 / 小程序 / APP**（`lilishop-uniapp`）。完整系统由以下四个核心仓库组成：

| 仓库名称 | 职责说明 | 仓库地址 |
| :--- | :--- | :--- |
| **`lilishop`** | 后端服务源码（Spring Boot 4 / Java 21） | [Gitee](https://gitee.com/beijing_hongye_huicheng/lilishop) · [GitHub](https://github.com/lilishop/lilishop) |
| **`lilishop-ui`** | PC 商城 / 商家端 / 运营管理端 / IM Web 前端 | [Gitee](https://gitee.com/beijing_hongye_huicheng/lilishop-ui) · [GitHub](https://github.com/lilishop/lilishop-ui) |
| **`lilishop-uniapp`** | 买家端 H5 / 微信小程序 / Android & iOS APP | [Gitee](https://gitee.com/beijing_hongye_huicheng/lilishop-uniapp) |
| **`docker`** | 容器化部署编排、镜像与数据库脚本 | [Gitee](https://gitee.com/beijing_hongye_huicheng/docker) · [MySQL 脚本](https://gitee.com/beijing_hongye_huicheng/docker/tree/master/init/mysql) |

---

## 7. 开源与授权

本项目遵循 [Apache-2.0](./LICENSE) 开源协议（版权声明见 [NOTICE](./NOTICE)），版权归 **北京宏业汇成科技有限公司** 所有。允许个人及企业免费用于学习、研究、修改和商业用途（需保留原始版权和许可声明）。参与贡献与安全漏洞上报请参见 [CONTRIBUTING.md](./CONTRIBUTING.md) 与 [SECURITY.md](./SECURITY.md)。

---

## 8. 社区与支持

我们欢迎任何形式的交流与贡献。在提问前，请先查阅 [产品文档](https://bdwx2tfwwt.feishu.cn/wiki/space/7675179368632617952?ccm_open_type=lark_wiki_spaceLink&open_tab_from=wiki_home)，并参考 [《提问的智慧》](https://github.com/ryanhanwu/How-To-Ask-Questions-The-Smart-Way/blob/master/README-zh_CN.md) 以便高效沟通。

- **[在线客服](https://work.weixin.qq.com/kfid/kfc4d8dc24a73c15f44)**
- **微信交流群**:  
  <img src="https://lilishop-wechat.oss-cn-beijing.aliyuncs.com/wechat.jpg" width="200" alt="微信群" />

---

## 9. 升级计划

> 更新日期：2026-11-27，依据各端提交记录及当前代码实现同步。

### ✅ 已完成功能

按可核实的实现或完善时间倒序记录；日期表示代码完成或功能更新时间，不代表生产上线时间。

| 时间 | 功能模块 | 完成内容 |
| :--- | :--- | :--- |
| 2026-11-27 | 售后投诉 | 售后被商家拒绝或终止后，买家可在售后详情申请平台介入。 |
| 2026-11-24 | 抽奖活动扩展 | 支持免费或积分抽奖，可抽取积分、优惠券和商品。 |
| 2026-11-20 | 支付成功页设置 | 支付后查询服务端确认结果，展示后台配置的推荐商品和推广图片，点击图片按楼层装修规则跳转目标页面。 |
| 2026-11-14 | 单品立减 | 支持设置商品每件立减，买家购买时直接享受优惠。 |
| 2026-11-14 | 多件优惠 | 支持满件减钱，买家可混选活动商品凑件享优惠。 |
| 2026-11-14 | 每日免费抽奖 | 在“我的”中独立进入按奖项概率占比展示的大转盘，支持免费抽奖及查看剩余次数和中奖记录。 |
| 2026-11-14 | 积分兑换优惠券 | 支持用积分兑换优惠券，查看兑换规则、可兑数量和兑换记录。 |
| 2026-11-12 | 优惠券礼包 | 支持查看礼包可省金额和券明细，一键领取全部优惠券。 |
| 2026-11-12 | 出库单 / 库存流水 | 支持商家管理出库单、查询商品库存变动。 |
| 2026-11-06 | 提货卡 | 支持设置可提货商品、制卡发卡、兑换核销和使用记录查询。 |
| 2026-11-05 | 付费会员 | 支持付费开通和续费会员，享受指定商家及商品折扣。 |
| 2026-11-04 | 客户等级体系 / 客户权益 | 客户可通过任务积累经验值，升级并享受对应权益。 |
| 2026-11-04 | 小程序订单管理 | 支持查询小程序订单、设置微信订单自动上报。 |
| 2026-11-04 | 立减优惠券 | 支持发放和领取立减券，下单时抵扣商品金额。 |
| 2026-11-04 | 商品定时上下架 | 支持设置商品自动上架、下架时间并管理执行计划。 |
| 2026-11-04 | 微信小程序原生能力 | 接入微信地址导入、头像选择和昵称填写。 |
| 2026-11-02 | 消息模板 | 支持按业务场景配置站内信、短信及微信消息通知。 |
| 2026-10-30 | PC 页面装修 | 支持可视化装修 PC 页面，设置楼层高度和图片热区。 |
| 2026-10-29 | 定时任务管理 | 支持在运营后台配置和维护定时任务。 |
| 2026-10-29 | 敏感词管理 | 支持管理敏感词，并按业务场景开启或关闭过滤。 |
| 2026-10-29 | PC 店铺搜索 | 支持按商品或店铺搜索，查看店铺列表。 |
| 2026-10-22 | 分类设置 | 支持选择分类页模板，自定义商品展示字段并预览效果。 |
| 2026-10-20 | 移动端页面装修 | 支持可视化装修移动端页面，配置商品、优惠券、店铺等楼层。 |
| 2026-10-09 | 主题色管理 | 支持自定义商城主题色。 |
| 2026-10-02 | 预约服务商品 | 支持管理预约服务商品、预约下单和查看订单详情。 |
| 2026-08-05 | 二级分销 | 支持二级分销关系管理、节点配置及分销员中心。 |
| 2026-08-03 | 卡密商品 | 支持卡密商品销售、订单发货和卡池管理。 |
| 2026-07-23 | 素材库管理 | 支持按分类和目录管理素材。 |
| 2026-07-20 | 经营统计报表 | 支持查看店铺业绩、商品销售趋势及订单明细报表。 |
| 2026-07-13 | 腾讯云直播 | 支持直播、直播间聊天和直播商品管理。 |
| 2026-06-30 | 移动端技术升级 | 升级 Vue 3 与 uView Plus，适配组件和页面。 |
| 2026-06-29 | 电子面单发货 | 支持快递鸟电子面单发货，自动关联运单号。 |
| 2026-06-05 | 后端与管理端框架升级 | 5 月 25 日至 6 月 5 日完成 Spring Boot 4、管理端 Vue 3 与 Element Plus 升级。 |
| 2026-05-22 | 购物卡 | 支持购物卡选择、绑定、激活和列表管理。 |
| 2026-05-20 | 微信提现 | 支持微信提现、转账状态查询和重试，规则说明配置待补充。 |
| 2026-04-16 | 置顶评论 | 支持管理商品评价、置顶指定评论。 |
| 2026-04-13 | 专用发票（发票上传） | 支持上传专用发票、填写发票信息和查看发票详情。 |
| 2026-04-01 | 商品虚拟销量 | 支持按商品规格单独或批量设置虚拟销量。 |
| 2026-03-30 | 商品分组 | 支持创建商品分组并关联商品。 |
| 2026-03-24 | 会员分组 | 支持创建和管理会员分组。 |

### 🔜 近期规划中
- 🔜 微信小店对接
- 🔜 抖店对接
- 🔜 微信小程序原生重构与体验对齐（持续完善；已接入预约交易、分类多模板与首页楼层装修）
- 🔜 OpenAPI 开放平台与开发者中心
