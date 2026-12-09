/**
 * 移动端 API 环境变量覆盖回归测试：校验默认值回落、优先级、末尾斜杠规范化及小程序/App 模式覆盖。
 *
 * @author Bulbasaur
 * @since 2026-12-06
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import defaultApi, { resolveApiConfig } from '../config/api.js';

// 1. 未设置环境变量时保持原有默认值与导出字段结构
const fallback = resolveApiConfig({ env: {}, isDev: true, forceProd: false });
assert.equal(fallback.buyerHost, 'https://buyer-api.pickmall.cn');
assert.equal(fallback.storeHost, 'https://admin-api.pickmall.cn');
assert.equal(fallback.buyer, 'https://buyer-api.pickmall.cn/buyer');
assert.equal(fallback.store, 'https://admin-api.pickmall.cn/store');
assert.equal(fallback.im, 'https://im-api.pickmall.cn/im');
assert.equal(fallback.mqtt, 'wss://lilishop-mqtt-pull.dllll.xyz/mqtt');

// 默认导出结构完整
assert.equal(defaultApi.buyer, `${defaultApi.buyerHost}/buyer`);
assert.equal(defaultApi.store, `${defaultApi.storeHost}/store`);

// 2. 买家端环境变量优先级：VITE_BUYER_API_URL > VITE_API_BASE_URL > VUE_APP_API_BASE_URL，且自动去末尾斜杠
const fromVueApp = resolveApiConfig({
  env: { VUE_APP_API_BASE_URL: ' http://127.0.0.1:8888/// ' },
  isDev: true,
});
assert.equal(fromVueApp.buyerHost, 'http://127.0.0.1:8888');
assert.equal(fromVueApp.buyer, 'http://127.0.0.1:8888/buyer');

const fromViteBase = resolveApiConfig({
  env: {
    VUE_APP_API_BASE_URL: 'http://127.0.0.1:8888',
    VITE_API_BASE_URL: 'http://192.168.1.20:8888/',
  },
  isDev: true,
});
assert.equal(fromViteBase.buyerHost, 'http://192.168.1.20:8888');

const fromViteBuyer = resolveApiConfig({
  env: {
    VUE_APP_API_BASE_URL: 'http://127.0.0.1:8888',
    VITE_API_BASE_URL: 'http://192.168.1.20:8888',
    VITE_BUYER_API_URL: 'https://buyer.custom.test///',
    VITE_STORE_API_URL: 'https://store.custom.test/',
    VITE_IM_API_URL: 'https://im.custom.test/',
    VITE_MQTT_URL: 'wss://mqtt.custom.test/mqtt/',
  },
  isDev: false,
  forceProd: true,
});
assert.equal(fromViteBuyer.buyerHost, 'https://buyer.custom.test');
assert.equal(fromViteBuyer.buyer, 'https://buyer.custom.test/buyer');
assert.equal(fromViteBuyer.storeHost, 'https://store.custom.test');
assert.equal(fromViteBuyer.store, 'https://store.custom.test/store');
assert.equal(fromViteBuyer.im, 'https://im.custom.test/im');
assert.equal(fromViteBuyer.mqtt, 'wss://mqtt.custom.test/mqtt');

// 3. 空白字符串不覆盖默认值
const blankOverrides = resolveApiConfig({
  env: {
    VITE_BUYER_API_URL: '   ',
    VITE_STORE_API_URL: '',
    VITE_IM_API_URL: '  ',
    VITE_MQTT_URL: '',
  },
  forceProd: true,
});
assert.equal(blankOverrides.buyerHost, 'https://buyer-api.pickmall.cn');
assert.equal(blankOverrides.storeHost, 'https://admin-api.pickmall.cn');
assert.equal(blankOverrides.im, 'https://im-api.pickmall.cn/im');
assert.equal(blankOverrides.mqtt, 'wss://lilishop-mqtt-pull.dllll.xyz/mqtt');

// 4. 禁止在配置文件中出现裸 import.meta（非 import.meta.env），避免微信小程序 CJS 构建注入 require("url") 导致启动白屏
const currentDir = path.dirname(fileURLToPath(import.meta.url));
for (const relPath of ['../config/api.js', '../config/config.js']) {
  const source = fs.readFileSync(path.resolve(currentDir, relPath), 'utf8');
  const codeOnly = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  assert.equal(
    /import\.meta(?!\.env\b)/.test(codeOnly),
    false,
    `${relPath} 不允许出现非 import.meta.env 的裸 import.meta 引用`
  );
}

console.log('api config tests passed');
