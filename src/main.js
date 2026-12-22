'use strict';

/**
 * Worldie · 主进程
 * - 管理窗口 / 状态持久化 / M3U 视频源拉取与缓存
 * - 提供 OpenAI 兼容的翻译（chat/completions）与 Whisper 兼容的语音转写（audio/transcriptions）代理
 */

const { app, BrowserWindow, ipcMain, dialog, Menu, session, net, safeStorage, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { pathToFileURL } = require('url');

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

app.setName('Worldie');
// 数据目录沿用旧路径 WhocarePlayer，改名后收藏、AI 配置与自定义源都能原样保留
const DATA_ROOT = process.env.WHOCARE_DATA_DIR || path.join(app.getPath('appData'), 'WhocarePlayer');
app.setPath('userData', DATA_ROOT);
const STATE_FILE = path.join(DATA_ROOT, 'state.json');
const CACHE_DIR = path.join(DATA_ROOT, 'cache', 'playlists');
const BUILTIN_DIR = path.join(__dirname, 'builtin');
try { fs.mkdirSync(CACHE_DIR, { recursive: true }); } catch { /* ignore */ }

let BUILTINS = [];
try {
  BUILTINS = JSON.parse(fs.readFileSync(path.join(BUILTIN_DIR, 'sources.json'), 'utf8'));
} catch (err) {
  console.error('[main] 读取内置源配置失败:', err.message);
}

// ---------------------------------------------------------------------------
// 默认设置与状态读写
// ---------------------------------------------------------------------------

const DEFAULT_SETTINGS = {
  aiPreset: 'openai',
  aiBaseUrl: 'https://api.openai.com/v1',
  aiApiKey: '',
  translateModel: 'gpt-4o-mini',
  asrReuse: true,
  asrBaseUrl: '',
  asrApiKey: '',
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
  lastSourceId: 'featured',
};

const state = {
  settings: { ...DEFAULT_SETTINGS },
  customSources: [],
  favorites: [],
  window: null,
};

function openSecret(value) {
  if (!value) return '';
  try {
    if (value.startsWith('enc:')) return safeStorage.decryptString(Buffer.from(value.slice(4), 'base64'));
    if (value.startsWith('plain:')) return Buffer.from(value.slice(6), 'base64').toString('utf8');
    return String(value);
  } catch {
    return '';
  }
}

function sealSecret(value) {
  if (!value) return '';
  try {
    if (safeStorage.isEncryptionAvailable()) {
      return 'enc:' + safeStorage.encryptString(String(value)).toString('base64');
    }
  } catch { /* fall through */ }
  return 'plain:' + Buffer.from(String(value), 'utf8').toString('base64');
}

function loadState() {
  try {
    const raw = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    state.settings = { ...DEFAULT_SETTINGS, ...(raw.settings || {}) };
    if (raw.secrets) {
      state.settings.aiApiKey = openSecret(raw.secrets.aiApiKey);
      state.settings.asrApiKey = openSecret(raw.secrets.asrApiKey);
    } else {
      state.settings.aiApiKey = raw.settings?.aiApiKey || '';
      state.settings.asrApiKey = raw.settings?.asrApiKey || '';
    }
    state.customSources = Array.isArray(raw.customSources) ? raw.customSources : [];
    state.favorites = Array.isArray(raw.favorites) ? raw.favorites : [];
    state.window = raw.window || null;
    // 兼容旧版本字段
    if (!state.settings.chunkSeconds) state.settings.chunkSeconds = 6;
    if (typeof state.settings.volume !== 'number') state.settings.volume = 0.8;
  } catch { /* 首次启动没有状态文件 */ }
}

let saveTimer = null;
function saveState() {
  try {
    fs.mkdirSync(DATA_ROOT, { recursive: true });
    const { aiApiKey = '', asrApiKey = '', ...rest } = state.settings;
    const out = {
      settings: rest,
      secrets: { aiApiKey: sealSecret(aiApiKey), asrApiKey: sealSecret(asrApiKey) },
      customSources: state.customSources,
      favorites: state.favorites,
      window: state.window,
    };
    const tmp = STATE_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(out, null, 2), 'utf8');
    fs.renameSync(tmp, STATE_FILE);
  } catch (err) {
    console.error('[main] 保存状态失败:', err.message);
  }
}
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveState, 120);
}

// ---------------------------------------------------------------------------
// 通用工具
// ---------------------------------------------------------------------------

function withTimeout(promise, ms, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message || '请求超时')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function decodeText(buffer) {
  if (!buffer || !buffer.length) return '';
  if (buffer.length >= 3 && buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF) {
    return buffer.slice(3).toString('utf8');
  }
  const utf8 = buffer.toString('utf8');
  const bad = (utf8.match(/\uFFFD/g) || []).length;
  if (bad > 2) {
    try {
      return new TextDecoder('gbk').decode(buffer);
    } catch { /* ignore */ }
  }
  return utf8;
}

async function fetchText(url, { timeout = 25000 } = {}) {
  let parsed;
  try { parsed = new URL(url); } catch { throw new Error('播放列表地址格式不正确'); }
  if (!/^https?:$/.test(parsed.protocol)) throw new Error('仅支持 http / https 地址');
  const res = await withTimeout(
    net.fetch(url, { headers: { 'User-Agent': UA, Accept: '*/*' } }),
    timeout,
    '获取播放列表超时'
  );
  if (!res.ok) throw new Error('获取失败：HTTP ' + res.status);
  const ab = await res.arrayBuffer();
  if (ab.byteLength > 25 * 1024 * 1024) throw new Error('列表文件过大（超过 25MB）');
  return decodeText(Buffer.from(ab));
}

function cachePath(id) {
  return path.join(CACHE_DIR, String(id).replace(/[^a-zA-Z0-9_-]/g, '_') + '.m3u');
}
function readCache(id) {
  try {
    const p = cachePath(id);
    const stat = fs.statSync(p);
    const text = fs.readFileSync(p, 'utf8');
    if (text.trim()) return { text, updatedAt: stat.mtimeMs };
  } catch { /* ignore */ }
  return null;
}
function writeCache(id, text) {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(cachePath(id), text, 'utf8');
  } catch (err) {
    console.warn('[main] 写入缓存失败:', err.message);
  }
}

function builtinList() {
  return BUILTINS.map((b) => ({
    id: b.id,
    name: b.name,
    subtitle: b.subtitle || '',
    icon: b.icon || 'tv',
    refreshable: !!b.refreshable && Array.isArray(b.remoteUrls) && b.remoteUrls.length > 0,
    remoteNote: b.remoteNote || '',
    note: b.note || '',
  }));
}

// ---------------------------------------------------------------------------
// AI 接口（OpenAI 兼容）
// ---------------------------------------------------------------------------

function isLocalBase(u) {
  try {
    const h = new URL(u).hostname.toLowerCase();
    return ['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]'].includes(h);
  } catch {
    return false;
  }
}

function normalizeCfg(draft) {
  const s = { ...state.settings, ...(draft || {}) };
  const ai = {
    baseUrl: String(s.aiBaseUrl || '').trim(),
    apiKey: String(s.aiApiKey || '').trim(),
    model: String(s.translateModel || '').trim(),
    targetLanguage: String(s.targetLanguage || '简体中文').trim() || '简体中文',
  };
  const asr = {
    baseUrl: String(s.asrReuse ? ai.baseUrl : (s.asrBaseUrl || s.aiBaseUrl || '')).trim(),
    apiKey: String(s.asrReuse ? ai.apiKey : (s.asrApiKey || '')).trim(),
    model: String(s.asrModel || '').trim(),
    language: String(s.asrLanguage || 'auto'),
    prompt: String(s.asrPrompt || '').trim(),
  };
  return { ai, asr };
}

function chatEndpoint(base) {
  const b = String(base || '').trim().replace(/\/+$/, '');
  if (/\/chat\/completions$/i.test(b)) return b;
  return b + '/chat/completions';
}
function audioEndpoint(base) {
  const b = String(base || '').trim().replace(/\/+$/, '');
  if (/\/audio\/transcriptions$/i.test(b)) return b;
  return b + '/audio/transcriptions';
}

function validateAi(ai) {
  if (!ai.baseUrl) throw new Error('请先填写 AI 接口地址');
  try { new URL(ai.baseUrl); } catch { throw new Error('AI 接口地址格式不正确'); }
  if (!ai.model) throw new Error('请填写翻译模型名');
  if (!ai.apiKey && !isLocalBase(ai.baseUrl)) throw new Error('请填写 API Key');
}

function friendlyHttpError(status, body) {
  let msg = '';
  try {
    const j = JSON.parse(body);
    msg = j.error?.message || j.error?.code || j.message || j.detail || '';
    if (typeof msg !== 'string') msg = JSON.stringify(msg);
  } catch {
    msg = String(body || '').replace(/\s+/g, ' ').slice(0, 180);
  }
  if (status === 401 || status === 403) return `API Key 无效或没有权限（${status}）` + (msg ? '：' + msg : '');
  if (status === 404) return '接口地址或模型名不正确（404）' + (msg ? '：' + msg : '');
  if (status === 429) return '请求过于频繁或额度不足（429）' + (msg ? '：' + msg : '');
  return `接口返回 ${status}` + (msg ? '：' + msg : '');
}

async function callTranslate(ai, text, timeout = 25000) {
  validateAi(ai);
  const payload = {
    model: ai.model,
    stream: false,
    messages: [
      {
        role: 'system',
        content: `You are a real-time subtitle translator for live sports and TV. Translate the user's text into ${ai.targetLanguage}. Keep names, scores and tone natural. Output ONLY the translation, without quotes or explanations.`,
      },
      { role: 'user', content: text },
    ],
  };
  const res = await withTimeout(
    net.fetch(chatEndpoint(ai.baseUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(ai.apiKey ? { Authorization: 'Bearer ' + ai.apiKey } : {}),
      },
      body: JSON.stringify(payload),
    }),
    timeout,
    '翻译请求超时，请检查网络或接口地址'
  );
  const raw = await res.text();
  if (!res.ok) throw new Error(friendlyHttpError(res.status, raw));
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error('翻译接口返回了无法解析的内容'); }
  let content = data.choices?.[0]?.message?.content;
  if (Array.isArray(content)) content = content.map((p) => (typeof p === 'string' ? p : p.text || '')).join('');
  if (typeof content !== 'string' || !content.trim()) throw new Error('翻译接口没有返回译文');
  return content.trim().replace(/^["“]([\s\S]*)["”]$/, '$1').trim();
}

function buildMultipart(fields, fileBuffer, filename = 'audio.wav', mime = 'audio/wav') {
  const boundary = '----WhocareBoundary' + crypto.randomBytes(8).toString('hex');
  const parts = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === '') continue;
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`, 'utf8'));
  }
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n`, 'utf8'));
  parts.push(fileBuffer);
  parts.push(Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8'));
  return { body: Buffer.concat(parts), contentType: `multipart/form-data; boundary=${boundary}` };
}

async function callTranscribe(asr, wavBuffer, timeout = 45000) {
  if (!asr.baseUrl) throw new Error('请填写语音识别接口地址');
  try { new URL(asr.baseUrl); } catch { throw new Error('语音识别接口地址格式不正确'); }
  if (!asr.model) throw new Error('请填写语音识别模型名（Whisper 兼容）');
  if (!asr.apiKey && !isLocalBase(asr.baseUrl)) throw new Error('请填写语音识别 API Key');
  const fields = { model: asr.model, response_format: 'json' };
  if (asr.language && asr.language !== 'auto') fields.language = asr.language;
  if (asr.prompt) fields.prompt = asr.prompt;
  const { body, contentType } = buildMultipart(fields, Buffer.from(wavBuffer));
  const res = await withTimeout(
    net.fetch(audioEndpoint(asr.baseUrl), {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        ...(asr.apiKey ? { Authorization: 'Bearer ' + asr.apiKey } : {}),
      },
      body,
    }),
    timeout,
    '语音识别请求超时'
  );
  const raw = await res.text();
  if (!res.ok) throw new Error('语音识别失败：' + friendlyHttpError(res.status, raw));
  let text = '';
  try {
    const j = JSON.parse(raw);
    text = j.text ?? j.transcription ?? j.data?.text ?? '';
  } catch {
    text = raw;
  }
  return String(text || '').trim();
}

function makeTestToneWav() {
  const sr = 16000;
  const n = sr; // 1 秒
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
    const v = Math.sin((2 * Math.PI * 440 * i) / sr) * 0.08 * Math.sin((Math.PI * i) / n);
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buf;
}

// ---------------------------------------------------------------------------
// IPC
// ---------------------------------------------------------------------------

ipcMain.handle('state:get', async () => ({
  settings: state.settings,
  customSources: state.customSources,
  favorites: state.favorites,
  builtins: builtinList(),
  appInfo: {
    version: app.getVersion(),
    dataDir: DATA_ROOT,
    packaged: app.isPackaged,
  },
}));

ipcMain.handle('state:update', async (_event, patch = {}) => {
  try {
    if (patch.settings && typeof patch.settings === 'object') {
      state.settings = { ...state.settings, ...patch.settings };
    }
    if (Array.isArray(patch.customSources)) state.customSources = patch.customSources;
    if (Array.isArray(patch.favorites)) state.favorites = patch.favorites;
    if (patch.window && typeof patch.window === 'object') state.window = patch.window;
    saveState();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('app:info', async () => ({
  version: app.getVersion(),
  dataDir: DATA_ROOT,
  builtins: builtinList(),
  platform: process.platform,
}));

ipcMain.handle('playlist:load', async (_event, ref) => {
  try {
    if (!ref) throw new Error('缺少视频源信息');
    if (ref.kind === 'builtin') {
      const b = BUILTINS.find((x) => x.id === ref.id);
      if (!b) throw new Error('未知的内置源');
      const cached = readCache('builtin-' + b.id);
      if (cached) return { ok: true, text: cached.text, origin: 'cache', updatedAt: cached.updatedAt };
      const file = path.join(BUILTIN_DIR, b.file);
      const text = fs.readFileSync(file, 'utf8');
      return { ok: true, text, origin: 'bundled', updatedAt: fs.statSync(file).mtimeMs };
    }
    if (ref.kind === 'custom') {
      const c = state.customSources.find((x) => x.id === ref.id);
      if (!c) throw new Error('找不到该视频源');
      if (c.content && String(c.content).trim()) return { ok: true, text: c.content, origin: 'inline' };
      const cached = readCache(c.id);
      if (cached) return { ok: true, text: cached.text, origin: 'cache', updatedAt: cached.updatedAt };
      if (c.url) {
        const text = await fetchText(c.url);
        writeCache(c.id, text);
        return { ok: true, text, origin: 'remote', updatedAt: Date.now() };
      }
      if (c.filePath) {
        const text = decodeText(fs.readFileSync(c.filePath));
        writeCache(c.id, text);
        return { ok: true, text, origin: 'file', updatedAt: Date.now() };
      }
      throw new Error('该视频源没有可用内容');
    }
    throw new Error('不支持的视频源类型');
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle('playlist:refresh', async (_event, ref) => {
  try {
    let urls = [];
    let cacheId = null;
    if (ref?.kind === 'builtin') {
      const b = BUILTINS.find((x) => x.id === ref.id);
      if (!b) throw new Error('未知的内置源');
      if (!b.refreshable || !Array.isArray(b.remoteUrls) || !b.remoteUrls.length) {
        throw new Error('该源是内置精选快照，暂不支持在线刷新');
      }
      urls = b.remoteUrls;
      cacheId = 'builtin-' + b.id;
    } else if (ref?.kind === 'custom') {
      const c = state.customSources.find((x) => x.id === ref.id);
      if (!c) throw new Error('找不到该视频源');
      if (!c.url) throw new Error('该源没有可刷新的订阅地址');
      urls = [c.url];
      cacheId = c.id;
    } else {
      throw new Error('不支持的视频源类型');
    }
    let lastErr = null;
    for (const url of urls) {
      try {
        const text = await fetchText(url, { timeout: 30000 });
        if (!/#EXTM3U|#EXTINF/i.test(text.slice(0, 3000))) throw new Error('返回内容不是有效的 M3U 列表');
        writeCache(cacheId, text);
        return { ok: true, text, origin: 'remote', updatedAt: Date.now(), url };
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('刷新失败');
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle('playlist:fetchUrl', async (_event, { url }) => {
  try {
    const text = await fetchText(url);
    if (!/#EXTM3U|#EXTINF/i.test(text.slice(0, 3000))) throw new Error('返回内容不是有效的 M3U 列表');
    return { ok: true, text };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle('playlist:deleteCache', async (_event, ref) => {
  try {
    if (!ref?.id) return { ok: false, error: '缺少源 ID' };
    const id = ref.kind === 'builtin' ? 'builtin-' + ref.id : ref.id;
    try { fs.unlinkSync(cachePath(id)); } catch { /* ignore */ }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('dialog:pickPlaylistFile', async () => {
  try {
    const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    const result = await dialog.showOpenDialog(win, {
      title: '选择 M3U 播放列表',
      properties: ['openFile'],
      filters: [
        { name: 'M3U 播放列表', extensions: ['m3u', 'm3u8', 'txt'] },
        { name: '所有文件', extensions: ['*'] },
      ],
    });
    if (result.canceled || !result.filePaths.length) return { ok: false, canceled: true };
    const filePath = result.filePaths[0];
    const stat = fs.statSync(filePath);
    if (stat.size > 15 * 1024 * 1024) throw new Error('文件过大（超过 15MB）');
    const text = decodeText(fs.readFileSync(filePath));
    return { ok: true, path: filePath, name: path.basename(filePath), text };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle('dialog:pickVideoFile', async () => {
  try {
    const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    const result = await dialog.showOpenDialog(win, {
      title: '打开本地视频',
      properties: ['openFile'],
      filters: [
        { name: '视频文件', extensions: ['mp4', 'm4v', 'mov', 'webm', 'mkv', 'ogv'] },
        { name: '所有文件', extensions: ['*'] },
      ],
    });
    if (result.canceled || !result.filePaths.length) return { ok: false, canceled: true };
    const filePath = result.filePaths[0];
    return { ok: true, path: filePath, name: path.basename(filePath), url: pathToFileURL(filePath).href };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle('ai:translate', async (_event, { text }) => {
  try {
    const { ai } = normalizeCfg();
    const out = await callTranslate(ai, String(text || ''));
    return { ok: true, text: out };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle('ai:transcribe', async (_event, wav) => {
  try {
    const buf = wav instanceof Uint8Array ? Buffer.from(wav) : Buffer.from(new Uint8Array(wav));
    if (buf.length < 44) throw new Error('音频数据为空');
    const { asr } = normalizeCfg();
    const text = await callTranscribe(asr, buf);
    return { ok: true, text };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle('ai:test', async (_event, { draft } = {}) => {
  const start = Date.now();
  try {
    const { ai } = normalizeCfg(draft);
    const text = await callTranslate(ai, 'Hello! This is a connection test.', 30000);
    return { ok: true, text, latency: Date.now() - start };
  } catch (err) {
    return { ok: false, error: err.message || String(err), latency: Date.now() - start };
  }
});

ipcMain.handle('ai:testAsr', async (_event, { draft } = {}) => {
  const start = Date.now();
  try {
    const { asr } = normalizeCfg(draft);
    const text = await callTranscribe(asr, makeTestToneWav(), 45000);
    return { ok: true, text: text || '（接口连通，返回空文本）', latency: Date.now() - start };
  } catch (err) {
    return { ok: false, error: err.message || String(err), latency: Date.now() - start };
  }
});

ipcMain.handle('app:openExternal', async (_event, { url }) => {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return { ok: false, error: '仅支持打开网页链接' };
    await shell.openExternal(url);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('app:openDataDir', async () => {
  try {
    await shell.openPath(DATA_ROOT);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('app:clearCache', async () => {
  let removed = 0;
  try {
    for (const name of fs.readdirSync(CACHE_DIR)) {
      if (name.endsWith('.m3u')) {
        try { fs.unlinkSync(path.join(CACHE_DIR, name)); removed++; } catch { /* ignore */ }
      }
    }
  } catch { /* ignore */ }
  return { ok: true, removed };
});

// ---------------------------------------------------------------------------
// 窗口与菜单
// ---------------------------------------------------------------------------

let mainWindow = null;

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{
      label: 'Worldie',
      submenu: [
        { role: 'about', label: '关于 Worldie' },
        { type: 'separator' },
        { role: 'hide', label: '隐藏 Worldie' },
        { role: 'hideOthers', label: '隐藏其他' },
        { role: 'unhide', label: '全部显示' },
        { type: 'separator' },
        { role: 'quit', label: '退出 Worldie' },
      ],
    }] : []),
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' },
      ],
    },
    {
      label: '视图',
      submenu: [
        { role: 'togglefullscreen', label: '切换全屏' },
        { type: 'separator' },
        { role: 'reload', label: '重新加载' },
        { role: 'toggleDevTools', label: '开发者工具' },
        { type: 'separator' },
        { role: 'resetZoom', label: '实际大小' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
      ],
    },
    {
      label: '窗口',
      submenu: [
        { role: 'minimize', label: '最小化' },
        { role: 'zoom', label: '缩放' },
        ...(isMac ? [{ type: 'separator' }, { role: 'front', label: '前置全部窗口' }] : [{ role: 'close', label: '关闭' }]),
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const saved = state.window || {};
  const isMac = process.platform === 'darwin';
  const win = new BrowserWindow({
    width: saved.width || 1400,
    height: saved.height || 900,
    x: saved.x,
    y: saved.y,
    minWidth: 1120,
    minHeight: 720,
    title: 'Worldie',
    backgroundColor: '#0b0e13',
    ...(isMac
      ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 18, y: 19 } }
      : {
          titleBarStyle: 'hidden',
          titleBarOverlay: { color: '#0b0e13', symbolColor: '#9fb4c9', height: 54 },
          autoHideMenuBar: true,
        }),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false,
      allowRunningInsecureContent: true,
      backgroundThrottling: false,
      spellcheck: false,
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  mainWindow = win;
  if (saved.x === undefined || saved.y === undefined) win.center();
  win.webContents.setUserAgent(UA);
  win.webContents.on('did-finish-load', () => {
    if (!isMac) win.webContents.executeJavaScript("document.documentElement.classList.add('platform-win')").catch(() => {});
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.once('ready-to-show', () => win.show());

  let winTimer = null;
  const saveBounds = () => {
    clearTimeout(winTimer);
    winTimer = setTimeout(() => {
      if (win.isDestroyed() || win.isFullScreen() || win.isMinimized()) return;
      const b = win.getBounds();
      state.window = { x: b.x, y: b.y, width: b.width, height: b.height };
      scheduleSave();
    }, 400);
  };
  win.on('resize', saveBounds);
  win.on('move', saveBounds);
  win.on('closed', () => { if (mainWindow === win) mainWindow = null; });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });

  if (!app.isPackaged && process.env.WHOCARE_FLOW) {
    try {
      const flow = require(process.env.WHOCARE_FLOW);
      setTimeout(() => {
        Promise.resolve(flow(win, process.env.WHOCARE_SHOT_DIR || path.join(__dirname, '..', 'screenshots')))
          .catch((err) => console.error('[flow] 执行失败:', err));
      }, 300);
    } catch (err) {
      console.error('[flow] 加载失败:', err);
    }
  }
  return win;
}

const gotLock = app.requestSingleInstanceLock();
if (gotLock) {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
  app.whenReady().then(() => {
    loadState();
    try {
      const ses = session.defaultSession;
      ses.setUserAgent(UA);
      ses.webRequest.onBeforeSendHeaders((details, callback) => {
        const headers = details.requestHeaders;
        headers['User-Agent'] = UA;
        if (!headers['Accept-Language']) headers['Accept-Language'] = 'zh-CN,zh;q=0.9,en;q=0.8';
        callback({ requestHeaders: headers });
      });
    } catch (err) {
      console.warn('[main] session 初始化失败:', err.message);
    }
    buildMenu();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
} else {
  app.quit();
}

module.exports = { state, DATA_ROOT };