'use strict';

/**
 * 一键自测：使用临时数据目录 + 本地 mock AI 服务，验证解析、收藏、自定义源、设置、
 * 实时语音翻译（静音采集）、内嵌字幕翻译以及真实 HLS 流播放。
 * 用法：node scripts/selftest.js
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

let electronPath;
try { electronPath = require('electron'); }
catch (err) {
  console.error('找不到 Electron：请先在项目目录（WhocarePlayer）或上层目录执行 npm install。');
  process.exit(1);
}
if (typeof electronPath !== 'string') { console.error('Electron 可执行文件定位失败'); process.exit(1); }

const root = path.join(__dirname, '..');
const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
const testDir = path.join(os.tmpdir(), 'whocare-selftest-' + stamp);
const dataDir = path.join(testDir, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const resultFile = path.join(testDir, 'results.json');

console.log('自测目录:', testDir);
const env = {
  ...process.env,
  ELECTRON_DISABLE_SECURITY_WARNINGS: 'true',
  WHOCARE_DATA_DIR: dataDir,
  WHOCARE_TEST_DIR: testDir,
  WHOCARE_FLOW: path.join(__dirname, 'selftest-flow.js'),
  WHOCARE_RESULT_FILE: resultFile,
  WHOCARE_PROGRESS_FILE: path.join(os.tmpdir(), 'whocare-selftest-progress.log')
};

const child = spawnSync(electronPath, ['.'], {
  cwd: root,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
  encoding: 'utf8',
  timeout: 240000,
  maxBuffer: 16 * 1024 * 1024
});

if (child.stdout) process.stdout.write(child.stdout);
if (child.stderr) process.stderr.write(child.stderr);
if (child.error) {
  console.error('启动 Electron 失败:', child.error.message);
  process.exit(1);
}

if (!fs.existsSync(resultFile)) {
  console.error('未生成自测结果文件（exit=' + child.status + ', signal=' + child.signal + '）');
  process.exit(1);
}
const summary = JSON.parse(fs.readFileSync(resultFile, 'utf8'));
const hard = summary.results.filter((r) => !r.soft);
const soft = summary.results.filter((r) => r.soft);
const failed = hard.filter((r) => !r.pass);
const warned = soft.filter((r) => !r.pass);

console.log('\n========================= 自测结果 =========================');
summary.results.forEach((r) => {
  const tag = r.pass ? 'PASS' : (r.soft ? 'WARN' : 'FAIL');
  console.log(`[${tag}] ${r.name}${r.detail ? '  —  ' + r.detail.slice(0, 160) : ''}`);
});
console.log('------------------------------------------------------------');
console.log(`硬性检查: ${hard.length - failed.length}/${hard.length} 通过` + (failed.length ? `，${failed.length} 项失败` : ''));
if (soft.length) console.log(`网络软检查: ${soft.length - warned.length}/${soft.length} 通过` + (warned.length ? `，${warned.length} 项未通过（不影响核心功能）` : ''));
if (summary.consoleErrors && summary.consoleErrors.length) {
  console.log('渲染进程 error 级日志:');
  summary.consoleErrors.slice(0, 10).forEach((l) => console.log('  ' + l));
}
console.log('结果文件:', resultFile);
process.exit(failed.length ? 1 : 0);