'use strict';

const path = require('path');
const { spawn } = require('child_process');

// 复用上层 whocare/node_modules 中已安装的 Electron（也可在项目目录内单独 npm install）
let electronPath;
try {
  electronPath = require('electron');
} catch (err) {
  console.error('找不到 Electron：请先在项目目录（WhocarePlayer）执行 npm install（或在上层目录安装）。');
  process.exit(1);
}
if (typeof electronPath !== 'string') {
  console.error('Electron 可执行文件定位失败');
  process.exit(1);
}

const args = process.argv.slice(2);
const appArgs = args.length ? args : ['.'];
const child = spawn(electronPath, appArgs, {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit',
  env: { ...process.env, ELECTRON_DISABLE_SECURITY_WARNINGS: 'true' },
});
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});