/**
 * 兼容纯 CLI 与 HBuilderX 双模构建：
 * 1) HBuilderX 环境下优先复用 IDE 内置 uniapp-cli-vite 插件及配套 @vue/* 运行时，避免依赖混用；
 * 2) 纯 CLI 环境下直接加载本仓库 node_modules 中的 @dcloudio/vite-plugin-uni，无需安装 HBuilderX。
 * @author Bulbasaur
 * @since 2026-11-20
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const isHBuilderX =
  process.env.UNI_PROJECT_TYPE === 'hbuilder' || Boolean(process.env.RUN_BY_HBUILDERX);
const hbuilderContext = isHBuilderX ? process.env.UNI_CLI_CONTEXT : null;
const hbuilderModules = hbuilderContext
  ? path.join(hbuilderContext, 'node_modules')
  : isHBuilderX && process.env.UNI_HBUILDERX_PLUGINS
    ? path.join(process.env.UNI_HBUILDERX_PLUGINS, 'uniapp-cli-vite', 'node_modules')
    : null;

const resolveBase =
  hbuilderModules && fs.existsSync(hbuilderModules)
    ? hbuilderModules
    : process.cwd();
const resolveFrom = createRequire(path.join(resolveBase, 'package.json'));
const uniPluginPkg = resolveFrom.resolve('@dcloudio/vite-plugin-uni/package.json');
const uniModule = resolveFrom('@dcloudio/vite-plugin-uni');
const uni = uniModule.default || uniModule;

// 无论 HBuilderX 还是纯 CLI 构建，都从 @dcloudio/vite-plugin-uni 同源解析配套 @vue/*（3.4.21），
// 防止 vue-tsc 等开发依赖将 @vue/shared 3.5.x 提升到根目录后，因 def(..., writable=false) 变更导致 uni-h5-vue/uni-mp-vue 报 read only property '_'。
const resolveFromCompiler = createRequire(uniPluginPkg);
const alias = {};
for (const name of ['shared', 'reactivity', 'runtime-core', 'runtime-dom']) {
  const hbuilderEntry =
    hbuilderModules && fs.existsSync(hbuilderModules)
      ? path.join(hbuilderModules, '@vue', name, 'dist', `${name}.esm-bundler.js`)
      : null;
  if (hbuilderEntry && fs.existsSync(hbuilderEntry)) {
    alias[`@vue/${name}`] = hbuilderEntry;
    continue;
  }
  try {
    alias[`@vue/${name}`] = resolveFromCompiler.resolve(`@vue/${name}/dist/${name}.esm-bundler.js`);
  } catch {
    // 忽略未安装的可选子包
  }
}

export default {
  envPrefix: ['VITE_', 'VUE_APP_'],
  plugins: [uni()],
  resolve: { alias },
  css: {
    preprocessorOptions: {
      scss: {
        // uview-plus 3.x 与 uni.scss 仍使用 @import 及旧 Sass JS API，静默弃用噪音以保持构建日志清晰
        silenceDeprecations: ['legacy-js-api', 'import'],
      },
    },
  },
};
