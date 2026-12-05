/**
 * lilishop-uniapp 单元测试统一入口，按当前 Node 版本自动适配模块语法检测参数。
 *
 * @author Bulbasaur
 * @since 2026-12-05
 */

import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const [major, minor] = process.versions.node.split('.').map(Number);
const supportsStripTypes = typeof require('node:module').stripTypeScriptTypes === 'function';
const needsDetectModuleFlag = major === 21 || (major === 22 && minor < 12);

const suites = [
  { name: 'test:api-config', script: 'scripts/test-api-config.mjs', detectModule: true },
  { name: 'test:payment-orders', script: 'scripts/test-payment-orders.mjs' },
  { name: 'test:arrival-notice', script: 'scripts/test-arrival-notice.mjs' },
  { name: 'test:mqtt-app-runtime', script: 'scripts/test-mqtt-app-runtime.js' },
  { name: 'test:lottery-wheel', script: 'scripts/test-lottery-wheel.mjs' },
  { name: 'test:payment-success', script: 'scripts/test-payment-success.mjs', detectModule: true },
  { name: 'test:order-evaluation', script: 'scripts/test-order-evaluation.mjs', detectModule: true },
  { name: 'test:goods-sku', script: 'scripts/test-goods-sku.mjs', requiresStripTypes: true },
];

for (const suite of suites) {
  if (suite.requiresStripTypes && !supportsStripTypes) {
    console.log(`[skip] ${suite.name}: 需要 Node >= 22.13 (stripTypeScriptTypes)，当前为 v${process.versions.node}`);
    continue;
  }
  const args = [];
  if (suite.detectModule && needsDetectModuleFlag) {
    args.push('--experimental-detect-module');
  }
  args.push(suite.script);
  console.log(`\n>>> ${suite.name} (node ${args.join(' ')})`);
  const res = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}
