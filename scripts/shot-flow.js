'use strict';

/**
 * 截图流程（在 Electron 主进程内运行，由 scripts/screenshot.js 调度）
 * 使用临时数据目录中的演示配置，不读取用户真实设置。
 */

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = async function flow(win, shotDir) {
  const tmpDir = process.env.WHOCARE_TEST_DIR || path.join(app.getPath('temp'), 'whocare-shots');
  fs.mkdirSync(tmpDir, { recursive: true });
  fs.mkdirSync(shotDir, { recursive: true });
  const logs = [];
  const log = (...a) => { const line = a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '); logs.push(line); console.log('[shots] ' + line); };
  const shots = [];

  win.webContents.on('console-message', (...args) => {
    let level, message;
    if (args[1] && typeof args[1] === 'object') { level = args[1].level; message = args[1].message; }
    else { level = args[1]; message = args[2]; }
    if (Number(level) >= 3) log('[console:error]', message);
  });

  const js = async (code) => {
    try { return await win.webContents.executeJavaScript(code, true); }
    catch (err) { log('[exec-error]', err && err.message, String(code).slice(0, 120)); return null; }
  };
  const snap = () => js('window.__wp ? window.__wp.snapshot() : null');
  async function waitUntil(fn, timeout = 12000, interval = 250) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      let v = null;
      try { v = await fn(); } catch { v = null; }
      if (v) return v;
      await sleep(interval);
    }
    return null;
  }
  async function shot(name) {
    try {
      await sleep(220);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(shotDir, name), img.toPNG());
      shots.push(name);
      log('saved', name);
    } catch (err) { log('shot failed', name, err && err.message); }
  }
  async function wakeControls() {
    await js(`(() => { const el = document.getElementById('playerShell'); el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true })); return true; })()`);
    await sleep(120);
  }

  try {
    await waitUntil(async () => (await js('!!window.__wpReady')) === true, 15000, 200);
    await waitUntil(async () => { const x = await snap(); return x && x.lists.find((l) => l.id === 'featured' && l.count === 28 && !l.loading); }, 6000, 200);
    await sleep(1500);

    // 01 首页空闲
    await shot('01-home-idle.png');

    // 收藏 FIFA+（首个频道）
    await js(`(() => { const el = document.querySelector('#channelList .channel-item'); if (el) el.querySelector('.ch-fav').click(); return true; })()`);
    await sleep(400);

    // 02 播放 FIFA+ 足球直播
    await js(`window.__wp.playChannelByName('featured', 'FIFA+')`);
    const playing = await waitUntil(async () => { const x = await snap(); return x.playerState === 'playing' && x.player.videoWidth > 0 ? x : null; }, 18000, 300);
    log('playing:', playing ? JSON.stringify({ ch: playing.currentChannel && playing.currentChannel.name, video: playing.player, levels: playing.hlsLevels }) : 'FAILED');
    await sleep(1200);
    await wakeControls();
    await shot('02-playing-football.png');

    // 05 实时翻译演示（语音翻译 + 内嵌字幕翻译）
    await js(`window.__wp.demoRealtime(); true`);
    await js(`window.__wp.demoSubtitle(${JSON.stringify("He shoots... and it's in the top corner!")}, ${JSON.stringify('他起脚射门……球直挂死角！')}); true`);
    await sleep(350);
    await wakeControls();
    await shot('05-realtime-translation.png');
    await js(`window.__wp.stopRealtime({ persist: false, silent: true }); window.__wp.clearSubtitles(); true`);
    await sleep(250);

    // 03 足球·体育列表（按“足球”分组）
    await js(`window.__wp.selectSource('sports')`);
    await waitUntil(async () => { const x = await snap(); return x && x.lists.find((l) => l.id === 'sports' && !l.loading && l.count > 0); }, 6000, 200);
    await sleep(350);
    await js(`(() => { const c = document.querySelector('#groupChips .chip[data-group="足球"]'); if (c) c.click(); return true; })()`);
    await sleep(450);
    await shot('03-football-list.png');

    // 04 设置：AI 接口
    await js(`window.__wp.openSettings('ai'); true`);
    await sleep(450);
    await shot('04-settings-ai.png');

    // 07 设置：实时翻译
    await js(`(() => { const t = document.querySelector('.stab[data-tab="realtime"]'); if (t) t.click(); return true; })()`);
    await sleep(400);
    await shot('07-settings-realtime.png');

    // 08 设置：关于与数据
    await js(`(() => { const t = document.querySelector('.stab[data-tab="about"]'); if (t) t.click(); return true; })()`);
    await sleep(400);
    await shot('08-settings-about.png');
    await js(`window.__wp.closeModals(); true`);
    await sleep(300);

    // 06 添加视频源
    await js(`window.__wp.openAddModal('playlist'); true`);
    await sleep(250);
    await js(`(() => {
      const n = document.getElementById('addName'); if (n) n.value = '我的足球源';
      const u = document.getElementById('addUrl'); if (u) u.value = 'https://iptv-org.github.io/iptv/categories/sports.m3u';
      return true;
    })()`);
    await sleep(300);
    await shot('06-add-source.png');
    await js(`window.__wp.closeModals(); true`);
    await sleep(250);

    // 09 中国电视（尽力而为：尝试播放一个中文频道）
    await js(`window.__wp.selectSource('china')`);
    await waitUntil(async () => { const x = await snap(); return x && x.lists.find((l) => l.id === 'china' && !l.loading && l.count > 0); }, 8000, 200);
    await sleep(500);
    log('china source loaded, channels=', (await snap()).lists.find((l) => l.id === 'china')?.count);
    const cnCandidates = ['CCTV-13 新闻', '东方卫视', '浙江卫视', '湖南卫视', '安徽卫视', '黑龙江卫视'];
    let cnPlayed = null;
    for (const name of cnCandidates) {
      const started = await js(`window.__wp.playChannelByName('china', ${JSON.stringify(name)})`);
      if (!started) continue;
      const ok = await waitUntil(async () => {
        const x = await snap();
        if (x.currentChannel && x.currentChannel.name === name && x.playerState === 'error') return { error: true };
        if (x.playerState === 'playing' && x.player.videoWidth > 0) return { ok: true, state: x };
        return null;
      }, 10000, 300);
      if (ok && ok.ok) { cnPlayed = name; log('china channel playing:', name, JSON.stringify(ok.state.player)); break; }
      log('china channel failed:', name, JSON.stringify((await snap()).player));
    }
    if (cnPlayed) {
      await sleep(1500);
      await wakeControls();
      await shot('09-china-tv.png');
      log('china channel screenshot taken:', cnPlayed);
    } else {
      log('no china channel played in time; skip 09-china-tv.png');
    }

    // 10 英超·意甲内置源：播放 DAZN 1 Spain（失败则退回列表截图）
    await js(`window.__wp.selectSource('epl-seriea')`);
    await waitUntil(async () => { const x = await snap(); return x && x.lists.find((l) => l.id === 'epl-seriea' && !l.loading && l.count > 0); }, 8000, 200);
    await sleep(350);
    await js(`window.__wp.playChannelByName('epl-seriea', 'DAZN 1 Spain')`);
    const eplOk = await waitUntil(async () => {
      const x = await snap();
      if (x.currentChannel && x.currentChannel.name === 'DAZN 1 Spain' && x.playerState === 'error') return { error: true };
      if (x.playerState === 'playing' && x.player.videoWidth > 0) return { ok: true, state: x };
      return null;
    }, 14000, 300);
    log('epl-seriea channel playing:', eplOk ? JSON.stringify({ ok: !!eplOk.ok, error: !!eplOk.error, video: eplOk.state && eplOk.state.player }) : 'FAILED');
    await sleep(1200);
    await js(`(() => { document.querySelectorAll('#groupChips .chip[data-group="all"]').forEach((c) => c.click()); return true; })()`);
    await sleep(250);
    await wakeControls();
    await shot('10-epl-seriea.png');

    // 11 海外综合内置源：凤凰中文（官方 fengshows CDN，失败则重试一次）
    await js(`window.__wp.selectSource('overseas')`);
    await waitUntil(async () => { const x = await snap(); return x && x.lists.find((l) => l.id === 'overseas' && !l.loading && l.count > 0); }, 8000, 200);
    await sleep(350);
    const playOverseas = () => js(`window.__wp.playChannelByName('overseas', '凤凰中文 (720p)')`);
    const overseasCheck = async (ms) => waitUntil(async () => {
      const x = await snap();
      if (x.currentChannel && x.currentChannel.name === '凤凰中文 (720p)' && x.playerState === 'error') return { error: true };
      if (x.playerState === 'playing' && x.player.videoWidth > 0) return { ok: true, state: x };
      return null;
    }, ms, 300);
    await playOverseas();
    let osOk = await overseasCheck(10000);
    if (!osOk || !osOk.ok) {
      log('overseas first attempt not playing, retry once');
      await sleep(800);
      await playOverseas();
      osOk = await overseasCheck(12000);
    }
    log('overseas channel playing:', osOk ? JSON.stringify({ ok: !!osOk.ok, error: !!osOk.error, video: osOk.state && osOk.state.player }) : 'FAILED');
    await sleep(1400);
    await js(`(() => { document.querySelectorAll('#groupChips .chip[data-group="all"]').forEach((c) => c.click()); return true; })()`);
    await sleep(250);
    await wakeControls();
    await shot('11-overseas-tv.png');

    // 12 CCTV 央视内置源：CCTV-1 综合（失败重试一次，再失败换 CCTV-13 新闻）
    await js(`window.__wp.selectSource('cctv')`);
    await waitUntil(async () => { const x = await snap(); return x && x.lists.find((l) => l.id === 'cctv' && !l.loading && l.count > 0); }, 8000, 200);
    await sleep(350);
    const cctvCheck = async (name, ms) => waitUntil(async () => {
      const x = await snap();
      if (x.currentChannel && x.currentChannel.name === name && x.playerState === 'error') return { error: true };
      if (x.playerState === 'playing' && x.player.videoWidth > 0) return { ok: true, state: x };
      return null;
    }, ms, 300);
    let cOk = null;
    for (const name of ['CCTV-1 综合', 'CCTV-1 综合', 'CCTV-13 新闻']) {
      const playCctv = () => js(`window.__wp.playChannelByName('cctv', ${JSON.stringify(name)})`);
      await playCctv();
      cOk = await cctvCheck(name, 11000);
      if (cOk && cOk.ok) break;
      log('cctv not playing yet:', name, 'retry/fallback');
      await sleep(700);
      if (cOk && cOk.error) await js(`window.__wp.retryCurrentPlayback && window.__wp.retryCurrentPlayback()`);
    }
    log('cctv channel playing:', cOk ? JSON.stringify({ ok: !!cOk.ok, error: !!cOk.error, video: cOk.state && cOk.state.player }) : 'FAILED');
    await sleep(1400);
    await js(`(() => { document.querySelectorAll('#groupChips .chip[data-group="all"]').forEach((c) => c.click()); return true; })()`);
    await sleep(250);
    await wakeControls();
    await shot('12-cctv.png');

    // 13 收起底部「实时翻译 + AI 接口」面板：播放器扩大，信息条右侧保留「展开面板」按钮
    await js(`document.getElementById('btnCardsToggle').click(); true`);
    await sleep(700);
    await wakeControls();
    const collapsedState = await js(`(() => { const s = window.__wp.snapshot(); const b = document.getElementById('btnCardsToggle'); const r = b.getBoundingClientRect(); return { collapsed: s.cardsCollapsed, layout: s.layout, text: document.getElementById('btnCardsToggleText').textContent, btnVisible: r.width > 0 && r.height > 0 }; })()`);
    log('cards collapsed state:', JSON.stringify(collapsedState));
    await shot('13-cctv-panel-hidden.png');
    // 恢复展开状态
    await js(`document.getElementById('btnCardsToggle').click(); true`);
    await sleep(300);
  } catch (err) {
    log('SHOT FLOW ERROR', err && err.stack || String(err));
  } finally {
    const summary = { shots, logs, finishedAt: new Date().toISOString() };
    try { fs.writeFileSync(path.join(tmpDir, 'shot-summary.json'), JSON.stringify(summary, null, 2), 'utf8'); } catch { /* ignore */ }
    log('done, total shots:', shots.length);
    try { app.quit(); } catch { /* ignore */ }
  }
};