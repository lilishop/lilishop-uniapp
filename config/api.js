/**
 * 移动端后端 API 与 MQTT 基准地址配置
 *
 * 支持通过 .env.local / .env.development.local / .env.production.local 环境变量覆盖：
 * - VITE_BUYER_API_URL（同时兼容 VITE_API_BASE_URL / VUE_APP_API_BASE_URL）：买家端 API 主机地址（不含 /buyer）
 * - VITE_STORE_API_URL：商家端 API 主机地址（不含 /store）
 * - VITE_IM_API_URL：IM 客服 API 主机地址（不含 /im）
 * - VITE_MQTT_URL：直播间 MQTT WebSocket 地址
 * 未配置或为空白字符串时，自动回落到 dev / prod 默认值（微信小程序与 App 打包默认使用 prod）。
 */

/** 开发环境默认地址 */
const DEFAULT_DEV = {
  buyer: "https://buyer-api.pickmall.cn",
  store: "https://admin-api.pickmall.cn",
  im: "https://im-api.pickmall.cn",
  mqtt: "wss://lilishop-mqtt-pull.dllll.xyz/mqtt",
};

/** 生产环境默认地址 */
const DEFAULT_PROD = {
  buyer: "https://buyer-api.pickmall.cn",
  store: "https://admin-api.pickmall.cn",
  im: "https://im-api.pickmall.cn",
  mqtt: "wss://lilishop-mqtt-pull.dllll.xyz/mqtt",
};

/**
 * 规范化主机/基准地址：去除首尾空白及末尾多余斜杠，避免拼接 /buyer、/store、/im 时出现双斜杠。
 *
 * @param {unknown} value 原始环境变量或默认地址
 * @returns {string} 规范化后的地址；为空白或非字符串时返回空串
 */
function normalizeOrigin(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().replace(/\/+$/, "");
}

/**
 * 从候选值列表中选取第一个非空白字符串并规范化。
 *
 * @param {Array<unknown>} candidates 按优先级排列的候选值列表
 * @returns {string} 命中的规范化地址
 */
function pickFirstOrigin(candidates) {
  for (const item of candidates) {
    const normalized = normalizeOrigin(item);
    if (normalized) {
      return normalized;
    }
  }
  return "";
}

/**
 * 安全读取当前运行/构建环境的环境变量（直接访问 import.meta.env 属性以确保 Vite/HBuilderX 静态替换生效，
 * 同时兼容 Node 单元测试环境下的 process.env）。
 *
 * @returns {Record<string, string | undefined>} 环境变量映射
 */
function readRuntimeEnv() {
  const hasImportMetaEnv = typeof import.meta !== "undefined" && Boolean(import.meta.env);
  const procEnv = typeof process !== "undefined" && process.env ? process.env : {};
  return {
    NODE_ENV: (hasImportMetaEnv ? import.meta.env.MODE : undefined) || procEnv.NODE_ENV,
    VITE_BUYER_API_URL:
      (hasImportMetaEnv ? import.meta.env.VITE_BUYER_API_URL : undefined) ||
      procEnv.VITE_BUYER_API_URL,
    VITE_API_BASE_URL:
      (hasImportMetaEnv ? import.meta.env.VITE_API_BASE_URL : undefined) ||
      procEnv.VITE_API_BASE_URL,
    VUE_APP_API_BASE_URL:
      (hasImportMetaEnv ? import.meta.env.VUE_APP_API_BASE_URL : undefined) ||
      procEnv.VUE_APP_API_BASE_URL,
    VITE_STORE_API_URL:
      (hasImportMetaEnv ? import.meta.env.VITE_STORE_API_URL : undefined) ||
      procEnv.VITE_STORE_API_URL,
    VITE_IM_API_URL:
      (hasImportMetaEnv ? import.meta.env.VITE_IM_API_URL : undefined) ||
      procEnv.VITE_IM_API_URL,
    VITE_MQTT_URL:
      (hasImportMetaEnv ? import.meta.env.VITE_MQTT_URL : undefined) ||
      procEnv.VITE_MQTT_URL,
  };
}

/**
 * 解析最终导出给各业务模块的 API 与 MQTT 配置对象。
 *
 * @param {{ env?: Record<string, string | undefined>, isDev?: boolean, forceProd?: boolean }} [options] 解析选项
 * @returns {{ buyer: string, store: string, im: string, mqtt: string, buyerHost: string, storeHost: string }}
 */
export function resolveApiConfig({ env = readRuntimeEnv(), isDev, forceProd = false } = {}) {
  const useDevDefaults =
    !forceProd && (typeof isDev === "boolean" ? isDev : env.NODE_ENV === "development");
  const defaults = useDevDefaults ? DEFAULT_DEV : DEFAULT_PROD;

  const buyerHost = pickFirstOrigin([
    env.VITE_BUYER_API_URL,
    env.VITE_API_BASE_URL,
    env.VUE_APP_API_BASE_URL,
    defaults.buyer,
  ]);
  const storeHost = pickFirstOrigin([env.VITE_STORE_API_URL, defaults.store]);
  const imHost = pickFirstOrigin([env.VITE_IM_API_URL, defaults.im]);
  const mqtt = pickFirstOrigin([env.VITE_MQTT_URL, defaults.mqtt]);

  return {
    buyer: `${buyerHost}/buyer`,
    store: `${storeHost}/store`,
    im: `${imHost}/im`,
    mqtt,
    buyerHost,
    storeHost,
  };
}

let forceProd = false;
// 微信小程序、App 打包默认使用生产环境默认值（仍允许通过 .env*.local 显式覆盖）
// #ifdef MP-WEIXIN || APP-PLUS
forceProd = true;
// #endif

const runtimeEnv = readRuntimeEnv();
const isDevMode =
  (typeof process !== "undefined" && process.env && process.env.NODE_ENV === "development") ||
  runtimeEnv.NODE_ENV === "development";

export default resolveApiConfig({
  env: runtimeEnv,
  isDev: isDevMode,
  forceProd,
});
