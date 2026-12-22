'use strict';

/**
 * 自测流程（在 Electron 主进程内运行）
 * 由 scripts/selftest.js 通过 WHOCARE_FLOW 环境变量加载。
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const { app } = require('electron');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeWav(filePath, seconds, sr) {
  const n = Math.floor(seconds * sr);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const env = 0.55 + 0.45 * Math.sin(2 * Math.PI * 2.2 * t);
    const v = (Math.sin(2 * Math.PI * 440 * t) * 0.26 + Math.sin(2 * Math.PI * 660 * t) * 0.10) * env;
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
  return buf.length;
}

module.exports = async function flow(win, shotDir) {
  const testDir = process.env.WHOCARE_TEST_DIR || path.join(app.getPath('temp'), 'whocare-selftest');
  fs.mkdirSync(testDir, { recursive: true });
  const dataDir = process.env.WHOCARE_DATA_DIR;
  const stateFile = path.join(dataDir, 'state.json');
  const resultFile = process.env.WHOCARE_RESULT_FILE || path.join(testDir, 'results.json');

  const results = [];
  const logs = [];
  const consoleErrors = [];
  const networkNotes = {};
  const progressFile = process.env.WHOCARE_PROGRESS_FILE || '';
  const trace = (line) => { if (!progressFile) return; try { fs.appendFileSync(progressFile, `${new Date().toISOString().slice(11, 19)} ${line}\n`); } catch { /* ignore */ } };
  const addResult = (name, pass, detail = '', soft = false) => {
    results.push({ name, pass: !!pass, soft: !!soft, detail: String(detail == null ? '' : detail).slice(0, 500) });
    const line = `[${pass ? 'PASS' : (soft ? 'WARN' : 'FAIL')}] ${name}${detail ? ' :: ' + String(detail).slice(0, 300) : ''}`;
    logs.push(line);
    trace(line);
  };
  const log = (...a) => { const line = a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '); logs.push(line); trace(line); };

  win.webContents.on('console-message', (...args) => {
    let level, message, line, source;
    if (args[1] && typeof args[1] === 'object') { level = args[1].level; message = args[1].message; line = args[1].lineNumber; source = args[1].sourceId; }
    else { level = args[1]; message = args[2]; line = args[3]; source = args[4]; }
    const lineStr = `[console:${level}] ${message} (${source || ''}:${line || ''})`;
    if (Number(level) >= 3) consoleErrors.push(lineStr);
    logs.push(lineStr);
  });

  const js = async (code) => {
    try { return await win.webContents.executeJavaScript(code, true); }
    catch (err) { logs.push('[exec-error] ' + (err && err.message) + ' :: ' + String(code).slice(0, 160)); return { __execError: err && err.message }; }
  };
  const snap = () => js('window.__wp ? window.__wp.snapshot() : null');
  async function waitUntil(fn, timeout = 10000, interval = 250) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      let v = null;
      try { v = await fn(); } catch { v = null; }
      if (v) return v;
      await sleep(interval);
    }
    return null;
  }

  // ------------------------------------------------------------------ Mock AI 服务
  const TRANSLATIONS = {
    'Hello! This is a connection test.': '你好！这是一次连接测试。',
    'What a great goal by Real Madrid!': '皇家马德里打进了一粒精彩的进球！',
    'The crowd is going wild here at the Bernabeu.': '伯纳乌球场的观众陷入了狂欢。',
    'What a night of football!': '多么美妙的足球之夜！',
    'Second half kick off.': '下半场比赛开始。'
  };
  const mockTranslate = (text) => TRANSLATIONS[text] || ('【译文】' + String(text || '').slice(0, 60));
  const mock = { asr: [], chat: [] };
  let realtimeAsrIdx = 0;
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks);
      if (req.url.includes('/chat/completions')) {
        let payload = {};
        try { payload = JSON.parse(raw.toString('utf8')); } catch { /* ignore */ }
        const userMsg = (payload.messages || []).find((m) => m.role === 'user');
        const text = userMsg ? String(userMsg.content || '') : '';
        mock.chat.push({ model: payload.model, messages: payload.messages || [], hasTemperature: Object.prototype.hasOwnProperty.call(payload, 'temperature'), hasMaxTokens: Object.prototype.hasOwnProperty.call(payload, 'max_tokens') });
        setTimeout(() => {
          const body = JSON.stringify({ id: 'chatcmpl-mock', object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', content: mockTranslate(text) }, finish_reason: 'stop' }] });
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(body);
        }, 90);
        return;
      }
      if (req.url.includes('/audio/transcriptions')) {
        const textAll = raw.toString('utf8');
        const modelMatch = /name="model"\r\n\r\n([^\r\n]+)/.exec(textAll);
        const hasPrompt = /name="prompt"\r\n\r\n/.test(textAll);
        const hasResponseJson = /name="response_format"\r\n\r\njson/.test(textAll);
        const riffIdx = raw.indexOf('RIFF');
        let dataSize = 0;
        let sampleRate = 0;
        if (riffIdx >= 0) {
          dataSize = raw.readUInt32LE(riffIdx + 40);
          sampleRate = raw.readUInt32LE(riffIdx + 24);
        }
        const isTestTone = dataSize > 0 && dataSize <= 50000;
        mock.asr.push({ model: modelMatch ? modelMatch[1] : '', dataSize, sampleRate, isTestTone, hasPrompt, hasResponseJson });
        let text;
        if (isTestTone) text = '测试音已收到';
        else {
          const list = ['What a great goal by Real Madrid!', 'The crowd is going wild here at the Bernabeu.', 'What a night of football!'];
          text = list[Math.min(realtimeAsrIdx, list.length - 1)];
          realtimeAsrIdx++;
        }
        setTimeout(() => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ text }));
        }, 180);
        return;
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'not found' } }));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const mockBase = `http://127.0.0.1:${port}/v1`;
  const mockKey = 'sk-test-secret-123';
  log('mock server on', mockBase);

  try {
    // ------------------------------------------------------------------ 准备
    for (let i = 0; i < 100; i++) { if (await js('!!window.__wpReady')) break; await sleep(200); }
    const ready = await js('!!window.__wpReady');
    addResult('应用完成初始化', ready, '');
    if (!ready) return;

    // ------------------------------------------------------------------ 1. 初始状态 / 解析
    let s = await snap();
    addResult('内置 6 个视频源', s.builtins.length === 6 && ['featured', 'epl-seriea', 'overseas', 'cctv', 'sports', 'china'].every((id) => s.builtins.some((b) => b.id === id)), JSON.stringify(s.builtins));
    addResult('精选推荐默认加载 28 个频道', s.currentSourceId === 'featured' && s.lists.find((l) => l.id === 'featured')?.count === 28, JSON.stringify(s.lists));
    const parsed = await js(`window.__wp.parseM3U(['#EXTM3U',
      '#EXTINF:-1 tvg-id="a" tvg-logo="https://x/l.png" group-title="Sports",Channel, with comma',
      '#EXTVLCOPT:http-user-agent=abc',
      'https://example.com/a.m3u8',
      '#EXTINF:-1,Plain Channel',
      '#EXTGRP:Football',
      'https://example.com/b.m3u8',
      '#EXTINF:-1,Duplicate',
      'https://example.com/b.m3u8',
      '#EXTINF:-1,Duplicate',
      'https://example.com/b.m3u8',
      'https://example.com/bare.m3u8'].join('\\n'), 'unit', 'Unit')`);
    addResult('M3U 解析：带引号属性 / 标题逗号 / EXTGRP / 去重 / 裸链接',
      Array.isArray(parsed) && parsed.length === 4 && parsed[0].name === 'Channel, with comma' && parsed[0].group === '体育' && parsed[0].logo === 'https://x/l.png'
      && parsed[1].group === '足球' && parsed[2].name === 'Duplicate' && parsed[3].url === 'https://example.com/bare.m3u8',
      JSON.stringify(parsed));

    // 精选源 28 个频道、分组
    const featCh = await js(`window.__wp.getChannels('featured')`);
    const featGroups = featCh.reduce((m, c) => { m[c.group] = (m[c.group] || 0) + 1; return m; }, {});
    addResult('精选推荐分组：足球 18 / 中文电视 10', featGroups['足球'] === 18 && featGroups['中文电视'] === 10, JSON.stringify(featGroups));
    const featChannels = featCh.map((c) => c.name);
    addResult('精选推荐含 FIFA+、东方卫视等频道', featChannels.includes('FIFA+') && featChannels.includes('东方卫视'), featChannels.slice(0, 6).join(','));

    // 英超·意甲内置源 11 个频道、分组
    await js(`window.__wp.selectSource('epl-seriea')`);
    await waitUntil(async () => { const x = await snap(); return x.lists.find((l) => l.id === 'epl-seriea' && !l.loading && l.count > 0); }, 9000, 200);
    s = await snap();
    const eplCount = s.lists.find((l) => l.id === 'epl-seriea')?.count || 0;
    addResult('英超·意甲 内置列表解析 11 个频道', s.currentSourceId === 'epl-seriea' && eplCount === 11, 'count=' + eplCount);
    const eplCh = await js(`window.__wp.getChannels('epl-seriea')`);
    const eplGroups = eplCh.reduce((m, c) => { m[c.group] = (m[c.group] || 0) + 1; return m; }, {});
    addResult('英超·意甲 分组：英超·意甲 4 / 英超 1 / 意甲 6', eplGroups['英超·意甲'] === 4 && eplGroups['英超'] === 1 && eplGroups['意甲'] === 6, JSON.stringify(eplGroups));
    const eplNames = eplCh.map((c) => c.name);
    addResult('英超·意甲 含 DAZN 1 Spain、Premier Sports 1、Ziggo Sport、beIN Sports English 2', ['DAZN 1 Spain', 'Premier Sports 1 (1080p)', 'Ziggo Sport SD (1080p)', 'beIN Sports English 2'].every((n) => eplNames.includes(n)), eplNames.join(','));

    // 海外综合内置源 25 个频道、分组
    await js(`window.__wp.selectSource('overseas')`);
    await waitUntil(async () => { const x = await snap(); return x.lists.find((l) => l.id === 'overseas' && !l.loading && l.count > 0); }, 9000, 200);
    s = await snap();
    const osCount = s.lists.find((l) => l.id === 'overseas')?.count || 0;
    addResult('海外综合 内置列表解析 25 个频道', s.currentSourceId === 'overseas' && osCount === 25, 'count=' + osCount);
    const osCh = await js(`window.__wp.getChannels('overseas')`);
    const osGroups = osCh.reduce((m, c) => { m[c.group] = (m[c.group] || 0) + 1; return m; }, {});
    addResult('海外综合 分组：凤凰卫视 3 / 新闻 8 / 纪录片 7 / 娱乐 7', osGroups['凤凰卫视'] === 3 && osGroups['新闻'] === 8 && osGroups['纪录片'] === 7 && osGroups['娱乐'] === 7, JSON.stringify(osGroups));
    const osNames = osCh.map((c) => c.name);
    addResult('海外综合 含凤凰中文/资讯/香港、BBC Earth US、Top Gear', ['凤凰中文 (720p)', '凤凰资讯 (720p)', '凤凰香港 (720p)', 'BBC Earth US (1080p)', 'Top Gear (1080p)'].every((n) => osNames.includes(n)), osNames.join(','));

    // CCTV 央视内置源 22 个频道、分组
    await js(`window.__wp.selectSource('cctv')`);
    await waitUntil(async () => { const x = await snap(); return x.lists.find((l) => l.id === 'cctv' && !l.loading && l.count > 0); }, 9000, 200);
    s = await snap();
    const cctvCount = s.lists.find((l) => l.id === 'cctv')?.count || 0;
    addResult('CCTV 央视 内置列表解析 22 个频道', s.currentSourceId === 'cctv' && cctvCount === 22, 'count=' + cctvCount);
    const cctvCh = await js(`window.__wp.getChannels('cctv')`);
    const cctvGroups = cctvCh.reduce((m, c) => { m[c.group] = (m[c.group] || 0) + 1; return m; }, {});
    addResult('CCTV 央视 分组：综合 4 / 体育 3 / 电影·电视剧 2 / 新闻·专题 9 / CGTN 4', cctvGroups['综合'] === 4 && cctvGroups['体育'] === 3 && cctvGroups['电影·电视剧'] === 2 && cctvGroups['新闻·专题'] === 9 && cctvGroups['CGTN'] === 4, JSON.stringify(cctvGroups));
    const cctvNames = cctvCh.map((c) => c.name);
    addResult('CCTV 央视 含 CCTV-1 综合、CCTV-5+ 体育赛事、CCTV-13 新闻、CCTV-16 奥林匹克、CGTN Arabic', ['CCTV-1 综合', 'CCTV-5+ 体育赛事', 'CCTV-13 新闻', 'CCTV-16 奥林匹克', 'CGTN Arabic'].every((n) => cctvNames.includes(n)), cctvNames.join(','));

    // 底部「实时翻译 + AI 接口」面板收起 / 展开
    const cardsState = () => js(`(() => { const s = window.__wp.snapshot(); const b = document.getElementById('btnCardsToggle'); const r = b.getBoundingClientRect(); return { collapsed: s.cardsCollapsed, layout: s.layout, text: document.getElementById('btnCardsToggleText').textContent, aria: b.getAttribute('aria-expanded'), btnVisible: r.width > 0 && r.height > 0 }; })()`);
    await sleep(250);
    const lay0 = await cardsState();
    addResult('底部面板默认展开，信息条提供「收起面板」按钮', !lay0.collapsed && lay0.layout.cardsVisible && lay0.btnVisible && lay0.text === '收起面板' && lay0.aria === 'true', JSON.stringify(lay0));
    await js(`document.getElementById('btnCardsToggle').click(); true`);
    await sleep(350);
    const lay1 = await cardsState();
    addResult('点击收起：底部面板隐藏、播放器同步扩大、按钮变为「展开面板」', lay1.collapsed && !lay1.layout.cardsVisible && lay1.btnVisible && lay1.text === '展开面板' && lay1.aria === 'false' && lay1.layout.playerHeight > lay0.layout.playerHeight + 60, JSON.stringify({ before: lay0.layout, after: lay1.layout, text: lay1.text }));
    await js(`document.getElementById('btnCardsToggle').click(); true`);
    await sleep(350);
    const lay2 = await cardsState();
    addResult('点击展开：底部面板复原、播放器高度恢复', !lay2.collapsed && lay2.layout.cardsVisible && lay2.text === '收起面板' && lay2.aria === 'true' && Math.abs(lay2.layout.playerHeight - lay0.layout.playerHeight) <= 2, JSON.stringify({ before: lay0.layout, after: lay2.layout }));
    await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true })); true`);
    await sleep(300);
    const lay3 = await cardsState();
    await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true })); true`);
    await sleep(300);
    const lay4 = await cardsState();
    addResult('快捷键 H 可隐藏 / 复原底部面板', lay3.collapsed && !lay3.layout.cardsVisible && !lay4.collapsed && lay4.layout.cardsVisible, JSON.stringify({ hidden: lay3.collapsed, restored: lay4.collapsed }));

    // ------------------------------------------------------------------ 2. 导航 / 搜索 / 分组 / 分页
    await js(`window.__wp.selectSource('sports')`);
    await waitUntil(async () => { const x = await snap(); return x.lists.find((l) => l.id === 'sports' && !l.loading && l.count > 0); }, 9000, 200);
    s = await snap();
    const sportsCount = s.lists.find((l) => l.id === 'sports')?.count || 0;
    addResult('足球·体育 内置列表解析 122 个频道', s.currentSourceId === 'sports' && sportsCount === 122, 'count=' + sportsCount);
    const sportsCh = await js(`window.__wp.getChannels('sports')`);
    const spGroups = sportsCh.reduce((m, c) => { m[c.group] = (m[c.group] || 0) + 1; return m; }, {});
    addResult('足球·体育 分组：足球 104 / 体育 18', spGroups['足球'] === 104 && spGroups['体育'] === 18, JSON.stringify(spGroups));
    const initialItems = await js(`document.querySelectorAll('#channelList .channel-item').length`);
    addResult('长列表渐进渲染：首屏 80 条', initialItems === 80, 'items=' + initialItems);
    await js(`(() => { const el = document.getElementById('channelList'); el.scrollTop = el.scrollHeight; el.dispatchEvent(new Event('scroll')); return true; })()`);
    await sleep(500);
    const afterScroll = await js(`document.querySelectorAll('#channelList .channel-item').length`);
    addResult('滚动到底自动加载剩余频道（共 122 条）', afterScroll === 122, 'items=' + afterScroll);
    // 分组筛选
    await js(`(() => { const c = document.querySelector('#groupChips .chip[data-group="体育"]'); if (c) c.click(); return !!c; })()`);
    await sleep(200);
    const chipInfo = await js(`document.getElementById('listInfo').textContent`);
    const chipItems = await js(`document.querySelectorAll('#channelList .channel-item').length`);
    addResult('分组筛选：体育 18 个', /18/.test(chipInfo) && chipItems === 18, chipInfo + ' / items=' + chipItems);
    await js(`(() => { const c = document.querySelector('#groupChips .chip[data-group="all"]'); if (c) c.click(); return true; })()`);
    await sleep(200);
    // 搜索
    await js(`(() => { const i = document.getElementById('searchInput'); i.value = 'FIFA'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    await sleep(350);
    const searchNames = await js(`Array.from(document.querySelectorAll('#channelList .channel-item .ch-name')).map(e => e.textContent)`);
    addResult('搜索频道：FIFA 命中', Array.isArray(searchNames) && searchNames.length > 0 && searchNames.every((n) => /fifa/i.test(n)), searchNames.join(' | '));
    await js(`document.getElementById('searchClear').click()`);
    await sleep(250);

    // 中国电视
    await js(`window.__wp.selectSource('china')`);
    await waitUntil(async () => { const x = await snap(); return x.lists.find((l) => l.id === 'china' && !l.loading && l.count > 0); }, 6000, 200);
    s = await snap();
    const chinaCount = s.lists.find((l) => l.id === 'china')?.count || 0;
    addResult('中国电视 内置列表解析 55 个频道', chinaCount === 55, 'count=' + chinaCount);
    const chinaGroups = await js(`Array.from(document.querySelectorAll('#groupChips .chip')).map(e => e.textContent)`);
    addResult('中国电视 分组：央视频道 1 / 卫视频道 11 / 地方频道 43', Array.isArray(chinaGroups) && chinaGroups.some((t) => t.includes('央视频道') && t.includes('1')) && chinaGroups.some((t) => t.includes('卫视频道') && t.includes('11')) && chinaGroups.some((t) => t.includes('地方频道') && t.includes('43')), JSON.stringify(chinaGroups));

    // ------------------------------------------------------------------ 3. 收藏
    await js(`window.__wp.selectSource('featured')`);
    await sleep(300);
    const favTarget = await js(`(() => { const el = document.querySelector('#channelList .channel-item'); const name = el.querySelector('.ch-name').textContent; const id = el.dataset.chId; el.querySelector('.ch-fav').click(); return { id, name }; })()`);
    await sleep(450);
    s = await snap();
    addResult('收藏频道：写入状态', s.favorites.length === 1 && s.favorites[0] === favTarget.id, JSON.stringify({ favTarget, favorites: s.favorites }));
    let disk = null;
    try { disk = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { /* ignore */ }
    addResult('收藏频道：持久化到 state.json', !!disk && Array.isArray(disk.favorites) && disk.favorites[0] === favTarget.id, disk ? JSON.stringify(disk.favorites) : 'state.json 尚未生成');
    await js(`window.__wp.selectSource('favorites')`);
    await sleep(500);
    const favNames = await js(`Array.from(document.querySelectorAll('#channelList .channel-item .ch-name')).map(e => e.textContent)`);
    addResult('「我的收藏」显示收藏的频道', Array.isArray(favNames) && favNames.length === 1 && favNames[0] === favTarget.name, JSON.stringify(favNames));
    await js(`window.__wp.selectSource('featured')`);
    await sleep(250);
    await js(`window.__wp.toggleFavorite(${JSON.stringify(favTarget.id)})`);
    await sleep(450);
    s = await snap();
    addResult('取消收藏', s.favorites.length === 0, JSON.stringify(s.favorites));

    // ------------------------------------------------------------------ 4. 自定义源（本地 M3U 文件）
    const customM3u = '#EXTM3U\n#EXTINF:-1 tvg-logo="https://example.com/x.png" group-title="足球",测试足球一台\nhttps://example.com/t1.m3u8\n#EXTINF:-1 group-title="足球",测试足球二台\nhttps://example.com/t2.m3u8\n#EXTINF:-1 group-title="新闻",测试新闻台\nhttps://example.com/t3.m3u8\n';
    const customFile = path.join(testDir, 'custom-test.m3u');
    fs.writeFileSync(customFile, customM3u, 'utf8');
    const addCustomOk = await js(`window.__wp.injectCustomSourceTest(${JSON.stringify({ id: 'src-test-1', name: '测试本地源', filePath: customFile, content: customM3u, createdAt: Date.now() })})`);
    await waitUntil(async () => { const x = await snap(); return x.lists.find((l) => l.id === 'src-test-1' && !l.loading && l.count > 0); }, 6000, 200);
    await sleep(350);
    s = await snap();
    addResult('添加自定义 M3U 视频源并选中', addCustomOk === true && s.customSources.some((c) => c.id === 'src-test-1') && s.currentSourceId === 'src-test-1', JSON.stringify(s.customSources));
    addResult('自定义源解析 3 个频道', s.lists.find((l) => l.id === 'src-test-1')?.count === 3, JSON.stringify(s.lists));
    const customChips = await js(`Array.from(document.querySelectorAll('#groupChips .chip')).map(e => e.textContent)`);
    addResult('自定义源分组：足球 / 新闻', Array.isArray(customChips) && customChips.some((t) => t.includes('足球') && t.includes('2')) && customChips.some((t) => t.includes('新闻') && t.includes('1')), JSON.stringify(customChips));
    disk = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    addResult('自定义源持久化到 state.json', Array.isArray(disk.customSources) && disk.customSources.some((c) => c.id === 'src-test-1' && c.name === '测试本地源'), JSON.stringify(disk.customSources?.map((c) => c.name)));
    await js(`window.__wp.deleteSourceTest('src-test-1')`);
    await sleep(400);
    s = await snap();
    addResult('删除自定义源', !s.customSources.some((c) => c.id === 'src-test-1'), JSON.stringify(s.customSources));
    await js(`window.__wp.selectSource('featured')`);
    await sleep(300);

    // ------------------------------------------------------------------ 5. 设置：AI 接口 + 测试 + 保存
    await js(`window.__wp.openSettings('ai')`);
    await sleep(250);
    const presetCount = await js(`document.querySelectorAll('#presetRow .preset-chip').length`);
    addResult('设置弹窗：8 个 AI 预设', presetCount === 8, 'presets=' + presetCount);
    // 点一下 DeepSeek 预设，检查表单自动填充
    await js(`(() => { const c = document.querySelector('.preset-chip[data-preset="deepseek"]'); if (c) c.click(); return true; })()`);
    await sleep(200);
    const deepseekBase = await js(`document.getElementById('fAiBase') ? document.getElementById('fAiBase').value : ''`);
    addResult('AI 预设：DeepSeek 自动填入地址与模型', deepseekBase === 'https://api.deepseek.com/v1', deepseekBase);
    // 填入 mock 服务
    await js(`(() => {
      document.getElementById('fAiBase').value = ${JSON.stringify(mockBase)};
      document.getElementById('fAiKey').value = ${JSON.stringify(mockKey)};
      document.getElementById('fTransModel').value = 'mock-translator';
      const r = document.getElementById('fAsrReuse'); if (!r.checked) r.click();
      return true;
    })()`);
    await sleep(250);
    await js(`(() => { document.getElementById('fAsrModel').value = 'mock-whisper'; return true; })()`);
    // 测试翻译
    await js(`document.getElementById('btnTestAi').click(); true`);
    const testAiText = await waitUntil(async () => { const t = await js(`document.getElementById('testAiResult') ? document.getElementById('testAiResult').textContent : ''`); return (t && (t.includes('连接成功') || t.includes('✗'))) ? t : null; }, 8000, 200);
    addResult('测试翻译接口（mock /chat/completions）', !!testAiText && testAiText.includes('连接成功') && testAiText.includes('你好！这是一次连接测试。'), testAiText || '超时');
    // 测试语音识别
    await js(`document.getElementById('btnTestAsr').click(); true`);
    const testAsrText = await waitUntil(async () => { const t = await js(`document.getElementById('testAsrResult') ? document.getElementById('testAsrResult').textContent : ''`); return (t && (t.includes('连接成功') || t.includes('✗'))) ? t : null; }, 8000, 200);
    addResult('测试语音识别（发送 1 秒测试音）', !!testAsrText && testAsrText.includes('连接成功') && testAsrText.includes('测试音已收到'), testAsrText || '超时');
    const asrTestReq = mock.asr.find((r) => r.isTestTone);
    addResult('测试音请求：multipart 含 model / response_format=json / prompt，WAV 16kHz',
      !!asrTestReq && asrTestReq.model === 'mock-whisper' && asrTestReq.hasResponseJson && asrTestReq.hasPrompt && asrTestReq.sampleRate === 16000,
      JSON.stringify(asrTestReq));
    // 保存
    await js(`document.getElementById('settingsSave').click(); true`);
    await waitUntil(async () => { const x = await snap(); return x.hasFullPipeline && x.settings.aiBaseUrl === mockBase; }, 6000, 200);
    await sleep(300);
    s = await snap();
    addResult('保存 AI 设置：翻译 + 语音识别复用', s.hasAi && s.hasAsr && s.hasFullPipeline && s.settings.translateModel === 'mock-translator' && s.settings.asrModel === 'mock-whisper' && s.settings.aiApiKey === mockKey, JSON.stringify({ base: s.settings.aiBaseUrl, model: s.settings.translateModel, asr: s.settings.asrModel, reuse: s.settings.asrReuse }));
    addResult('设置保存后关闭弹窗', s && (await js(`document.getElementById('settingsModal') === null`)) === true, '');
    const pillClass = await js(`document.getElementById('aiPill').className`);
    const pillText = await js(`document.getElementById('aiPillText').textContent`);
    addResult('顶栏 AI 状态更新为已就绪', /ready/.test(pillClass) && /AI 已就绪/.test(pillText), pillClass + ' / ' + pillText);
    disk = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    const diskRaw = fs.readFileSync(stateFile, 'utf8');
    addResult('state.json 不保存明文 API Key（使用 safeStorage 或 base64 封装）', !disk.settings.aiApiKey && !diskRaw.includes(mockKey) && !!disk.secrets && typeof disk.secrets.aiApiKey === 'string' && disk.secrets.aiApiKey.length > 8, 'secrets.aiApiKey prefix=' + String(disk.secrets?.aiApiKey || '').slice(0, 12));

    // ------------------------------------------------------------------ 6. 实时翻译设置（分段 4 秒、字号 26）
    await js(`window.__wp.openSettings('realtime')`);
    await sleep(250);
    const rtTabOk = await js(`!!document.getElementById('fTargetLang') && !!document.getElementById('fChunk')`);
    addResult('实时翻译设置页渲染', rtTabOk === true, '');
    await js(`(() => {
      const c = document.getElementById('fChunk'); c.value = '4';
      const r = document.getElementById('fCaptionSize'); r.value = '26'; r.dispatchEvent(new Event('input', { bubbles: true }));
      return { chunk: c.value, size: r.value };
    })()`);
    await sleep(200);
    const previewSize = await js(`document.getElementById('previewTrans') ? document.getElementById('previewTrans').style.fontSize : ''`);
    addResult('字幕字号预览联动', previewSize === '26px', previewSize);
    await js(`document.getElementById('settingsSave').click(); true`);
    await waitUntil(async () => { const x = await snap(); return x.settings.chunkSeconds === 4 && x.settings.captionSize === 26; }, 5000, 200);
    s = await snap();
    const cssCaption = await js(`getComputedStyle(document.documentElement).getPropertyValue('--caption-size').trim()`);
    addResult('保存实时翻译设置：4 秒分段、26px 字号', s.settings.chunkSeconds === 4 && s.settings.captionSize === 26 && cssCaption === '26px', JSON.stringify({ chunk: s.settings.chunkSeconds, size: s.settings.captionSize, css: cssCaption }));

    // ------------------------------------------------------------------ 7. 本地 WAV 播放 + 实时翻译（静音下采集）
    const wavFile = path.join(testDir, 'realtime-test.wav');
    const wavBytes = makeWav(wavFile, 12, 44100);
    const wavUrl = require('url').pathToFileURL(wavFile).href;
    log('wav generated', wavFile, wavBytes);
    await js(`window.__wp.openAddModal('direct')`);
    await sleep(200);
    await js(`(() => {
      document.getElementById('directUrl').value = ${JSON.stringify(wavUrl)};
      document.getElementById('directName').value = '实时翻译测试音频';
      return true;
    })()`);
    await js(`document.getElementById('addConfirm').click(); true`);
    const wavPlaying = await waitUntil(async () => { const x = await snap(); return x.currentChannel && x.currentChannel.name === '实时翻译测试音频' && x.playerState === 'playing'; }, 8000, 200);
    s = await snap();
    addResult('直接播放链接弹窗：播放本地 WAV 音频', !!wavPlaying && s.player.paused === false, JSON.stringify({ state: s.playerState, player: s.player, ch: s.currentChannel && s.currentChannel.name }));
    if (!wavPlaying) {
      log('WAV 播放失败详情:', JSON.stringify(s.player), 'channel=', JSON.stringify(s.currentChannel));
    }
    // 静音（volume=0），音频采集应发生在音量节点之前
    await js(`window.__wp.setVolumeForTest(0); true`);
    const audioDbg = await js(`window.__wp.audioDebug()`);
    addResult('音频采集图已建立（AudioContext 运行中，输出音量=0）', audioDbg && audioDbg.hasCtx && audioDbg.gain === 0, JSON.stringify(audioDbg));
    await sleep(300);
    const rtStarted = await js(`window.__wp.startRealtime()`);
    addResult('开启实时翻译（AI 配置完整）', rtStarted === true, String(rtStarted));
    const firstSeg = await waitUntil(async () => { const x = await snap(); const seg = x.rt.segments.find((g) => !g.system && g.orig && g.trans); return seg ? { seg, state: x.rt.status, q: x.rt.queue } : null; }, 24000, 400);
    s = await snap();
    addResult('静音下音频采集 → WAV → mock ASR → mock 翻译 全链路', !!firstSeg, firstSeg ? JSON.stringify(firstSeg.seg) : ('rt=' + JSON.stringify(s.rt) + ' audio=' + JSON.stringify(await js(`window.__wp.audioDebug()`)) + ' player=' + JSON.stringify(s.player)));
    const rtChunkReqs = mock.asr.filter((r) => !r.isTestTone);
    const chunkReq = rtChunkReqs[0];
    addResult('实时分片 WAV：16kHz、约 4 秒（约 128KB 数据）', !!chunkReq && chunkReq.sampleRate === 16000 && chunkReq.dataSize > 118000 && chunkReq.dataSize < 140000, JSON.stringify(rtChunkReqs.slice(0, 3)));
    addResult('ASR 转写文本进入实时翻译卡片日志', /What a great goal|皇家马德里/.test(s.rtLogText), s.rtLogText.slice(0, 140));
    addResult('翻译结果进入画面字幕浮层', /皇家马德里打进了一粒精彩的进球/.test(s.captionText), s.captionText.slice(0, 160));
    const chatReqs = mock.chat.filter((r) => r.messages && r.messages.some((m) => m.role === 'user' && /goal|Bernabeu|football/i.test(String(m.content))));
    const chatReq = chatReqs[0];
    addResult('翻译请求格式：system + user 两条消息、不含 temperature / max_tokens',
      !!chatReq && chatReq.messages.length === 2 && chatReq.messages[0].role === 'system' && chatReq.messages[1].role === 'user' && /简体中文/.test(chatReq.messages[0].content) && !chatReq.hasTemperature && !chatReq.hasMaxTokens,
      chatReq ? JSON.stringify({ model: chatReq.model, roles: chatReq.messages.map((m) => m.role), hasTemp: chatReq.hasTemperature, hasMax: chatReq.hasMaxTokens }) : '无匹配请求');
    // 关闭静音，恢复音量
    await js(`window.__wp.restoreVolumeForTest(); true`);
    const volDbg = await js(`window.__wp.audioDebug()`);
    addResult('取消静音后输出增益恢复', volDbg && volDbg.gain > 0.2, JSON.stringify(volDbg));

    // ------------------------------------------------------------------ 8. 内嵌字幕翻译
    await js(`window.__wp.clearSubtitles(); true`);
    const injected = await js(`window.__wp.injectCues([{ startTime: 0, endTime: 99999, text: 'What a night of football!' }])`);
    const subRes = await waitUntil(async () => { const x = await snap(); return x.activeSub && x.activeSub.trans ? x.activeSub : null; }, 6000, 200);
    addResult('内嵌字幕：注入 cue 并触发翻译', injected === 1 && !!subRes && subRes.trans === '多么美妙的足球之夜！', JSON.stringify(subRes));
    addResult('字幕浮层显示原文 + 译文（双语）', /What a night of football!/.test((await snap()).captionText) && /多么美妙的足球之夜！/.test((await snap()).captionText), (await snap()).captionText.slice(0, 160));
    // 关闭字幕翻译 → 只显示原文
    await js(`window.__wp.setSettingsForTest({ translateSubtitles: false }); window.__wp.clearSubtitles(); window.__wp.injectCues([{ startTime: 0, endTime: 99999, text: 'Second half kick off.' }]); true`);
    await sleep(700);
    let subSnap = (await snap()).activeSub;
    addResult('关闭字幕翻译后只显示原文', !!subSnap && subSnap.orig === 'Second half kick off.' && !subSnap.trans && !subSnap.pending, JSON.stringify(subSnap));
    await js(`window.__wp.setSettingsForTest({ translateSubtitles: true }); window.__wp.clearSubtitles(); true`);
    await sleep(300);

    // 停止实时翻译（保存 realtimeEnabled=false）
    await js(`window.__wp.stopRealtime(); true`);
    await sleep(500);
    s = await snap();
    addResult('关闭实时翻译并恢复空闲状态', s.rt.active === false && s.settings.realtimeEnabled === false, JSON.stringify({ active: s.rt.active, enabled: s.settings.realtimeEnabled }));

    // 精选源不可刷新提示
    const refreshFeatured = await js(`window.whocare.refreshPlaylist({ kind: 'builtin', id: 'featured' })`);
    addResult('精选快照源刷新提示（不可在线刷新）', !!refreshFeatured && refreshFeatured.ok === false && /快照|暂不支持/.test(refreshFeatured.error || ''), JSON.stringify(refreshFeatured));

    // ------------------------------------------------------------------ 9. 真实 HLS 流播放
    const candidates = ['FIFA+', 'Red Bull TV', 'CCTV-13 新闻', '东方卫视', 'beIN SPORTS XTRA', 'Eurosport 1'];
    let hlsSuccess = null;
    const hlsAttempts = [];
    for (const name of candidates) {
      await js(`window.__wp.selectSource('featured')`);
      await sleep(180);
      const started = await js(`window.__wp.playChannelByName('featured', ${JSON.stringify(name)})`);
      if (!started) { hlsAttempts.push({ name, error: 'not found' }); continue; }
      const t0 = Date.now();
      const ok = await waitUntil(async () => {
        const x = await snap();
        if (x.currentChannel && x.currentChannel.name === name && x.playerState === 'error') return { error: true, state: x };
        if (x.playerState === 'playing' && x.player.videoWidth > 0) return { error: false, state: x };
        return null;
      }, 14000, 300);
      if (ok && !ok.error) {
        hlsSuccess = { name, elapsed: Date.now() - t0, levels: ok.state.hlsLevels, video: ok.state.player, channel: ok.state.currentChannel };
        break;
      }
      const st = (await snap());
      hlsAttempts.push({ name, elapsed: Date.now() - t0, state: st.playerState, error: st.player.error, msg: await js(`document.getElementById('errorMsg').textContent`) });
      // 等待下一条前停止重试计时
    }
    networkNotes.hls = { success: hlsSuccess, attempts: hlsAttempts };
    if (hlsSuccess) {
      await sleep(1500);
      const st = await snap();
      addResult('真实 HLS 直播流播放成功（视频画面已解码）', st.player.videoWidth > 0 && st.playerState === 'playing' && st.player.error === 0, JSON.stringify({ name: hlsSuccess.name, elapsedMs: hlsSuccess.elapsed, video: st.player, levels: st.hlsLevels, liveBadge: await js(`document.getElementById('liveBadge').classList.contains('show')`) }));
      try {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(path.join(testDir, 'selftest-playing.png'), img.toPNG());
      } catch { /* ignore */ }
    } else {
      addResult('真实 HLS 直播流播放成功（视频画面已解码）', false, JSON.stringify(hlsAttempts), true);
    }

    // ------------------------------------------------------------------ 10. 刷新足球·体育（在线源）
    await js(`window.__wp.selectSource('sports')`);
    await sleep(400);
    const beforeSports = (await snap()).lists.find((l) => l.id === 'sports');
    const beforeUpdated = beforeSports ? beforeSports.updatedAt : 0;
    const refreshPromise = js(`window.__wp.refreshCurrentSource()`);
    const refreshed = await waitUntil(async () => { const x = await snap(); const l = x.lists.find((v) => v.id === 'sports'); return l && !l.loading && l.origin === 'remote' && l.updatedAt !== beforeUpdated ? l : null; }, 40000, 500);
    await refreshPromise;
    if (refreshed && refreshed.count > 150) {
      addResult('刷新「足球·体育」在线源（拉取 iptv-org 最新列表）', true, JSON.stringify(refreshed));
    } else {
      const st = (await snap()).lists.find((l) => l.id === 'sports');
      addResult('刷新「足球·体育」在线源（拉取 iptv-org 最新列表）', false, JSON.stringify(st), true);
    }
    networkNotes.sports = (await snap()).lists.find((l) => l.id === 'sports');

  } catch (err) {
    log('SELFTEST FLOW ERROR:', err && err.stack || String(err));
    addResult('自测流程异常', false, err && err.message);
  } finally {
    try { server.close(); } catch { /* ignore */ }
    const summary = {
      results,
      networkNotes,
      logs,
      consoleErrors,
      finishedAt: new Date().toISOString()
    };
    try { fs.writeFileSync(resultFile, JSON.stringify(summary, null, 2), 'utf8'); } catch (err) { console.error('写入结果失败:', err); }
    logs.forEach((l) => console.log(l));
    try { app.quit(); } catch { /* ignore */ }
  }
};