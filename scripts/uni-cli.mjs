/**
 * lilishop-uniapp 纯 CLI 跨平台启动/构建包装脚本。
 * 将 UNI_INPUT_DIR 固定为仓库根目录的绝对路径（避免相对路径 "." 导致 pages.json easycom 的 @/ 别名解析异常），
 * 并将 CLI 产物输出到 dist/{dev|build}/{platform}，不影响 HBuilderX 的 unpackage 目录。
 *
 * @author Bulbasaur
 * @since 2026-12-07
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawArgs = process.argv.slice(2);
const isBuild = rawArgs[0] === 'build';

let platform = 'h5';
for (let i = 0; i < rawArgs.length; i += 1) {
  const arg = rawArgs[i];
  if ((arg === '-p' || arg === '--platform') && rawArgs[i + 1]) {
    platform = rawArgs[i + 1];
    break;
  }
  if (arg.startsWith('--platform=')) {
    platform = arg.slice('--platform='.length);
    break;
  }
}

const uniCliEntry = path.join(rootDir, 'node_modules', '@dcloudio', 'vite-plugin-uni', 'bin', 'uni.js');
const env = {
  ...process.env,
  UNI_INPUT_DIR: process.env.UNI_INPUT_DIR
    ? path.resolve(rootDir, process.env.UNI_INPUT_DIR)
    : rootDir,
  UNI_OUTPUT_DIR: process.env.UNI_OUTPUT_DIR
    ? path.resolve(rootDir, process.env.UNI_OUTPUT_DIR)
    : path.join(rootDir, 'dist', isBuild ? 'build' : 'dev', platform),
};

const child = spawn(process.execPath, [uniCliEntry, ...rawArgs], {
  cwd: rootDir,
  env,
  stdio: 'inherit',
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
