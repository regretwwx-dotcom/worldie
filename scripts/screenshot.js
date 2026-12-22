'use strict';

/**
 * 生成界面截图：node scripts/screenshot.js
 * 使用独立的临时数据目录（演示用 AI 配置），不会读写你本机的真实设置。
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
const shotDir = path.join(root, 'screenshots');
fs.mkdirSync(shotDir, { recursive: true });
// 仅清理本脚本生成的编号截图，不碰其他文件
for (const name of fs.readdirSync(shotDir)) {
  if (/^\d\d-.*\.png$/.test(name)) { try { fs.unlinkSync(path.join(shotDir, name)); } catch { /* ignore */ } }
}

const tmpDir = path.join(os.tmpdir(), 'whocare-shots-' + Date.now());
const dataDir = path.join(tmpDir, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const demoKey = 'sk-demo-whocare-screenshot-key';
const state = {
  settings: {
    aiPreset: 'openai',
    aiBaseUrl: 'https://api.openai.com/v1',
    translateModel: 'gpt-4o-mini',
    asrReuse: true,
    asrBaseUrl: '',
    asrModel: 'whisper-1',
    asrLanguage: 'auto',
    asrPrompt: 'Live football / sports commentary. Keep player names, team names and score accurate.',
    targetLanguage: '简体中文',
    realtimeEnabled: false,
    translateSubtitles: true,
    chunkSeconds: 6,
    skipSilence: true,
    showOriginal: true,
    captionSize: 24,
    volume: 0.8,
    lastSourceId: 'featured'
  },
  secrets: {
    aiApiKey: 'plain:' + Buffer.from(demoKey, 'utf8').toString('base64'),
    asrApiKey: 'plain:' + Buffer.from('', 'utf8').toString('base64')
  },
  customSources: [
    {
      id: 'src-demo-football',
      name: '我的足球源',
      url: 'https://iptv-org.github.io/iptv/categories/sports.m3u',
      createdAt: Date.now()
    }
  ],
  favorites: [],
  window: null
};
fs.writeFileSync(path.join(dataDir, 'state.json'), JSON.stringify(state, null, 2), 'utf8');

const env = {
  ...process.env,
  ELECTRON_DISABLE_SECURITY_WARNINGS: 'true',
  WHOCARE_DATA_DIR: dataDir,
  WHOCARE_TEST_DIR: tmpDir,
  WHOCARE_FLOW: path.join(__dirname, 'shot-flow.js'),
  WHOCARE_SHOT_DIR: shotDir
};

console.log('开始生成界面截图 →', shotDir);
const child = spawnSync(electronPath, ['.'], {
  cwd: root,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
  encoding: 'utf8',
  timeout: 220000,
  maxBuffer: 16 * 1024 * 1024
});
if (child.stdout) process.stdout.write(child.stdout);
if (child.stderr) process.stderr.write(child.stderr);
if (child.error && child.error.code !== 'ETIMEDOUT') console.error('Electron 执行出错:', child.error.message);

let summary = null;
try { summary = JSON.parse(fs.readFileSync(path.join(tmpDir, 'shot-summary.json'), 'utf8')); } catch { /* ignore */ }
const shotNames = fs.readdirSync(shotDir).filter((n) => n.endsWith('.png')).sort();
console.log('\n已生成截图:');
shotNames.forEach((n) => {
  const st = fs.statSync(path.join(shotDir, n));
  console.log(` - ${n}  (${(st.size / 1024 / 1024).toFixed(2)} MB)`);
});
if (!shotNames.length) { console.error('没有生成任何截图'); process.exit(1); }
process.exit(0);