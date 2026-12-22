'use strict';

/**
 * Worldie · 渲染进程
 * 纯原生 JS + 本地 hls.js
 */

// ---------------------------------------------------------------------------
// 图标与通用工具
// ---------------------------------------------------------------------------
const ICON_SVG = {
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.54a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09c0 .68.4 1.3 1.03 1.56a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.26.62.88 1.03 1.56 1.03H21a2 2 0 1 1 0 4h-.09c-.68 0-1.3.4-1.56 1.03z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/></svg>',
  football: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.9-1.5 4.6h-5L8 10.4z"/><path d="M12 3v4.5M20.5 9.5l-4.5.9M18 19l-3.5-4M6 19l3.5-4M3.5 9.5l4.5.9"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v4.5a5 5 0 0 1-10 0z"/><path d="M7 5.5H4V7a3 3 0 0 0 3 3M17 5.5h3V7a3 3 0 0 1-3 3M12 13.5V18M9 20h6M10.5 18h3"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M8 3l4 3 4-3"/></svg>',
  broadcast: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M7.5 5.2v13.6L19 12z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/></svg>',
  volume: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6"/><path d="M18.3 6.5a8 8 0 0 1 0 11"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  fullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>',
  exitFullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M16 21v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.9.85-4.25 4.14 1 5.86L12 16.98l-5.25 2.77 1-5.86L3.5 9.75l5.9-.85z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',
  chevronDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  chevronUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>'
};
function ic(name) { return '<span class="ic">' + (ICON_SVG[name] || '') + '</span>'; }
function setIcon(el, name) { if (el) el.innerHTML = ICON_SVG[name] || ''; }
function hydrateStaticIcons(root) {
  (root || document).querySelectorAll('[data-icon]').forEach((el) => {
    el.innerHTML = ICON_SVG[el.dataset.icon] || '';
    el.removeAttribute('data-icon');
  });
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
function hashId(str) {
  let h1 = 0xdeadbeef ^ 0;
  let h2 = 0x41c6ce57 ^ 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}
function uid(prefix) { return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
function initialOf(name) {
  const s = String(name || '').trim();
  const cleaned = s.replace(/^[\s\p{P}\p{S}\d]+/u, '');
  const ch = Array.from(cleaned)[0] || Array.from(s)[0] || 'T';
  return ch.toUpperCase();
}
function stripExt(name) { return String(name || '').replace(/\.[a-z0-9]{2,5}$/i, ''); }
function deriveNameFromUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol === 'file:') {
      const p = decodeURIComponent((u.pathname || '').split('/').pop() || '');
      return stripExt(p) || '本地视频';
    }
    const seg = decodeURIComponent((u.pathname || '').split('/').filter(Boolean).pop() || '');
    const base = stripExt(seg);
    if (base && base.length <= 60 && !/^(index|live|playlist|master|chunklist|mono|index\.m3u8)$/i.test(base)) {
      return base.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    }
    return u.hostname.replace(/^www\./, '');
  } catch { return ''; }
}
function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const p2 = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p2(m)}:${p2(ss)}` : `${p2(m)}:${p2(ss)}`;
}
function formatClock(ts) { try { return new Date(ts).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' }); } catch { return ''; } }
function validHttpUrl(u) { try { const p = new URL(u); return p.protocol === 'http:' || p.protocol === 'https:'; } catch { return false; } }
function isLocalBaseUrl(u) {
  try { return ['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]'].includes(new URL(u).hostname.toLowerCase()); } catch { return false; }
}
function prettyHost(u) { try { return new URL(u).hostname; } catch { return u || '未填写'; } }
function isNativeUrl(url) {
  return /^(file:|blob:|data:)/i.test(url) || /\.(mp4|m4v|mov|webm|ogv|ogg|mkv|mp3|wav|m4a|aac|flac)(\?|#|$)/i.test(url);
}
function cleanCueText(t) {
  return String(t || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
}
function normalizeGroup(raw) {
  const g = String(raw || '').trim();
  if (!g) return '未分组';
  const key = g.toLowerCase();
  if (['sports', 'sport', '体育', '运动', '体育综合'].includes(key)) return '体育';
  if (['football', 'soccer', '足球'].includes(key)) return '足球';
  if (['news', '新闻'].includes(key)) return '新闻';
  if (['general', '综合'].includes(key)) return '综合';
  if (['undefined', 'unknown', 'other', '其他'].includes(key)) return '其他';
  return g;
}

// ---------------------------------------------------------------------------
// M3U 解析
// ---------------------------------------------------------------------------
function parseM3U(text, sourceId, sourceName) {
  const channels = [];
  const seen = new Set();
  let pending = null;
  const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/);
  const attrRe = /([\w-]+)\s*=\s*"([^"]*)"/g;
  const push = (raw) => {
    if (!raw) return;
    const url = String(raw.url || '').trim();
    if (!url) return;
    const name = String(raw.name || '').trim() || deriveNameFromUrl(url) || '未命名频道';
    const key = url + '|' + name;
    if (seen.has(key)) return;
    seen.add(key);
    channels.push({
      id: hashId(`${sourceId}|${name}|${url}`),
      name,
      url,
      group: normalizeGroup(raw.group),
      logo: String(raw.logo || '').trim(),
      tvgId: String(raw.tvgId || '').trim(),
      sourceId: String(sourceId || ''),
      sourceName: String(sourceName || '')
    });
  };
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      attrRe.lastIndex = 0;
      const attrs = {};
      let m;
      while ((m = attrRe.exec(line))) attrs[m[1].toLowerCase()] = m[2];
      const rest = line.replace(attrRe, '');
      const comma = rest.indexOf(',');
      let title = comma >= 0 ? rest.slice(comma + 1).trim() : '';
      if (!title) title = attrs['tvg-name'] || '';
      pending = {
        name: title,
        logo: attrs['tvg-logo'] || attrs['logo'] || '',
        group: attrs['group-title'] || '',
        tvgId: attrs['tvg-id'] || ''
      };
      continue;
    }
    if (line.startsWith('#')) {
      const up = line.toUpperCase();
      if (up.startsWith('#EXTGRP:') && pending) pending.group = line.slice(8).trim();
      continue;
    }
    if (/^(https?|file|rtmp|rtsp|udp|rtp):\/\//i.test(line) || line.startsWith('/')) {
      if (pending) {
        push({ ...pending, url: line });
        pending = null;
      } else if (/^https?:\/\//i.test(line)) {
        push({ url: line, name: deriveNameFromUrl(line) });
      }
    }
  }
  return channels;
}

// ---------------------------------------------------------------------------
// 全局变量
// ---------------------------------------------------------------------------
const api = window.whocare;
const $ = (id) => document.getElementById(id);

const FAVORITES_ID = 'favorites';
const PAGE_SIZE = 80;

let settings = {
  aiPreset: 'openai', aiBaseUrl: 'https://api.openai.com/v1', aiApiKey: '', translateModel: 'gpt-4o-mini',
  asrReuse: true, asrBaseUrl: '', asrApiKey: '', asrModel: 'whisper-1', asrLanguage: 'auto',
  asrPrompt: 'Live football / sports commentary. Keep player names, team names and score accurate.',
  targetLanguage: '简体中文', realtimeEnabled: false, translateSubtitles: true, chunkSeconds: 6,
  skipSilence: true, showOriginal: true, captionSize: 24, volume: 0.8, lastSourceId: 'featured'
};
let builtins = [];
let customSources = [];
let favorites = [];
let appInfo = {};

let currentSourceId = 'featured';
let activeGroup = 'all';
let searchQuery = '';
let visibleCount = PAGE_SIZE;
let currentFilteredChannels = [];
let channelIndex = new Map();
let playlistCache = new Map();
let selectSeq = 0;

const dom = {};
let playerState = 'idle';
let currentChannel = null;
let currentChannelTemp = false;
let currentChannelSourceName = '';
let currentLoadToken = 0;
let switchingMedia = false;
let ignorePauseUntil = 0;
let bufferTimer = null;
let controlsHideTimer = null;
let cardsCollapsed = false;
const CARDS_COLLAPSED_KEY = 'whocare.cardsCollapsed';

// HLS / 播放器
let hlsRef = null;
let manifestLoaded = false;
let nativeFallbackTried = false;
let retryCount = 0;
let isLive = false;
let hlsLevels = [];
let qualityOptions = [];
let selectedLevelIndex = -1;
let currentAutoLabel = '';
let qualityMenuOpen = false;
let draggingProgress = false;
let dragRatio = 0;

// 音频采集
let audio = { ctx: null, source: null, tap: null, mainGain: null };
let lastVolume = 0.8;

// 实时翻译
const rt = {
  active: false, demo: false, status: 'idle', queue: [], segments: [],
  processing: false, currentJob: null, lastError: '', errorTimer: null, jobSeq: 0
};
let captureBuffer = [];
let lastRtNote = '';
let segmentSeq = 0;
const transCache = new Map();
const transInflight = new Map();
const MAX_CACHE = 500;

// 字幕
let hlsSubtitleTracks = [];
let subtitleTrackIndex = -1;
let ccEnabled = false;
let cueList = [];
let activeSub = null;
let subSeq = 0;
let subDemo = false;

// 模态框
let settingsModalEl = null;
let settingsDraft = null;
let settingsTab = 'ai';
let addModalEl = null;
let addState = null;
let addDraft = null;

// 异步写入合并
let pendingPatch = {};
let patchTimer = null;

// ---------------------------------------------------------------------------
// 状态读写
// ---------------------------------------------------------------------------
function queuePatch(patch, delay = 350) {
  const merged = { ...pendingPatch };
  for (const k of Object.keys(patch)) {
    if (k === 'settings' && merged.settings) merged.settings = { ...merged.settings, ...patch.settings };
    else merged[k] = patch[k];
  }
  pendingPatch = merged;
  clearTimeout(patchTimer);
  patchTimer = setTimeout(() => { flushPatch(); }, delay);
}
async function flushPatch() {
  if (patchTimer) { clearTimeout(patchTimer); patchTimer = null; }
  const p = pendingPatch;
  pendingPatch = {};
  if (!p || !Object.keys(p).length) return;
  if (p.settings && !Object.keys(p.settings).length) delete p.settings;
  if (!Object.keys(p).length) return;
  try { await api.updateState(p); } catch (err) { console.warn('[state] 保存失败:', err.message); }
}

function hasAiConfig() {
  const base = String(settings.aiBaseUrl || '').trim();
  const model = String(settings.translateModel || '').trim();
  const key = String(settings.aiApiKey || '').trim();
  return !!(base && model && validHttpUrl(base) && (key || isLocalBaseUrl(base)));
}
function hasAsrConfig() {
  const base = String(settings.asrReuse ? settings.aiBaseUrl : (settings.asrBaseUrl || settings.aiBaseUrl) || '').trim();
  const key = String(settings.asrReuse ? settings.aiApiKey : (settings.asrApiKey || '')).trim();
  const model = String(settings.asrModel || '').trim();
  return !!(base && model && validHttpUrl(base) && (key || isLocalBaseUrl(base)));
}
function hasFullPipeline() { return hasAiConfig() && hasAsrConfig(); }
function sourceKind(id) { return customSources.some((s) => s.id === id) ? 'custom' : 'builtin'; }
function sourceNameOf(id) {
  if (id === FAVORITES_ID) return '我的收藏';
  const b = builtins.find((x) => x.id === id);
  if (b) return b.name;
  const c = customSources.find((x) => x.id === id);
  return c ? c.name : '';
}

// ---------------------------------------------------------------------------
// Toast
// ---------------------------------------------------------------------------
function toast(message, type = 'info', duration = 2400) {
  const root = dom.toastRoot;
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type === 'success' || type === 'error' ? type : '');
  el.innerHTML = '<span class="t-dot"></span><span>' + esc(message) + '</span>';
  root.appendChild(el);
  while (root.children.length > 4) root.removeChild(root.firstChild);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, Math.max(900, duration));
}

// ---------------------------------------------------------------------------
// 视频源 / 频道列表
// ---------------------------------------------------------------------------
function buildFavoriteChannels() {
  const byId = new Map();
  for (const [id, rec] of playlistCache) {
    if (id === FAVORITES_ID || !rec || !rec.channels) continue;
    for (const c of rec.channels) if (!byId.has(c.id)) byId.set(c.id, c);
  }
  const out = [];
  for (const fid of favorites) { const c = byId.get(fid); if (c) out.push(c); }
  return out;
}
function refreshFavoritesCache() {
  const rec = playlistCache.get(FAVORITES_ID);
  if (!rec || rec.loading) return;
  rec.channels = buildFavoriteChannels();
  if (currentSourceId === FAVORITES_ID) { renderGroupChips(); renderChannelList(); renderSourceNav(); }
}
function applyFavoritesCache() {
  const rec = playlistCache.get(FAVORITES_ID);
  if (rec && !rec.loading) rec.channels = buildFavoriteChannels();
}

async function ensurePlaylist(id, { force = false } = {}) {
  if (id === FAVORITES_ID) return ensureFavorites();
  const existing = playlistCache.get(id);
  if (existing && existing.loading && existing.promise && !force) return existing.promise;
  if (existing && existing.channels && !existing.error && !existing.loading && !force) return existing;
  const record = {
    channels: existing?.channels || null,
    error: null,
    loading: true,
    updatedAt: existing?.updatedAt || null,
    origin: existing?.origin || '',
    promise: null
  };
  playlistCache.set(id, record);
  record.promise = (async () => {
    let res;
    try { res = force ? await api.refreshPlaylist({ kind: sourceKind(id), id }) : await api.loadPlaylist({ kind: sourceKind(id), id }); }
    catch (err) { res = { ok: false, error: err?.message || String(err) }; }
    record.loading = false;
    if (res && res.ok) {
      record.channels = parseM3U(res.text || '', id, sourceNameOf(id));
      record.error = null;
      record.updatedAt = res.updatedAt || Date.now();
      record.origin = res.origin || '';
    } else {
      record.error = res?.error || '加载失败';
    }
    if (currentSourceId === id) { renderSourceNav(); renderGroupChips(); renderChannelList(); updateRefreshButton(); }
    refreshFavoritesCache();
    return record;
  })();
  return record.promise;
}

async function ensureFavorites() {
  const ids = [...builtins.map((b) => b.id), ...customSources.map((s) => s.id)];
  const missing = ids.filter((id) => !playlistCache.get(id)?.channels);
  const existing = playlistCache.get(FAVORITES_ID);
  if (!missing.length && existing && !existing.loading && existing.channels) {
    const fresh = buildFavoriteChannels();
    existing.channels = fresh;
    return existing;
  }
  const record = { channels: buildFavoriteChannels(), error: null, loading: missing.length > 0, updatedAt: Date.now(), origin: 'local', favorites: true };
  playlistCache.set(FAVORITES_ID, record);
  if (currentSourceId === FAVORITES_ID) { renderSourceNav(); renderGroupChips(); renderChannelList(); }
  if (!missing.length) return record;
  await Promise.all(missing.map(async (id) => { try { await ensurePlaylist(id); } catch { /* ignore */ } }));
  record.channels = buildFavoriteChannels();
  record.loading = false;
  if (currentSourceId === FAVORITES_ID) { renderSourceNav(); renderGroupChips(); renderChannelList(); }
  return record;
}

async function selectSource(id, { initial = false } = {}) {
  const valid = id === FAVORITES_ID || builtins.some((b) => b.id === id) || customSources.some((s) => s.id === id);
  if (!valid) id = builtins[0]?.id || 'featured';
  if (!initial && id === currentSourceId) {
    const rec = playlistCache.get(id);
    if (rec && (rec.loading || rec.channels)) { renderSourceNav(); return; }
  }
  if (id !== currentSourceId) {
    activeGroup = 'all';
    searchQuery = '';
    dom.searchInput.value = '';
    dom.searchClear.hidden = true;
    visibleCount = PAGE_SIZE;
    closeQualityMenu();
  }
  currentSourceId = id;
  if (settings.lastSourceId !== id) { settings.lastSourceId = id; queuePatch({ settings: { lastSourceId: id } }); }
  renderSourceNav();
  updateRefreshButton();
  const cached = playlistCache.get(id);
  if (!cached || !cached.channels) {
    renderGroupChips();
    renderChannelList();
  } else {
    renderGroupChips();
    renderChannelList();
  }
  const seq = ++selectSeq;
  if (id === FAVORITES_ID) {
    const rec = await ensureFavorites();
    if (seq !== selectSeq) return;
    if (currentSourceId === FAVORITES_ID) { renderSourceNav(); renderGroupChips(); renderChannelList(); updateRefreshButton(); }
    return;
  }
  const rec = await ensurePlaylist(id);
  if (seq !== selectSeq) return;
  if (rec.error && (!rec.channels || !rec.channels.length)) {
    toast(`「${sourceNameOf(id)}」加载失败：${rec.error}`, 'error', 3600);
  } else if (rec.error && rec.channels) {
    toast(`刷新失败，继续使用上次内容：${rec.error}`, 'error', 3200);
  }
  if (currentSourceId === id) { renderGroupChips(); renderChannelList(); renderSourceNav(); updateRefreshButton(); }
}

function renderSourceNav() {
  if (!dom.sourceNav) return;
  const countLabel = (id) => {
    if (id === FAVORITES_ID) return String(favorites.length);
    const rec = playlistCache.get(id);
    if (rec && rec.channels) return String(rec.channels.length);
    if (rec && rec.loading) return '···';
    return '…';
  };
  const itemHTML = (id, name, sub, iconName, count, extra = '') => {
    const active = currentSourceId === id;
    return `<div class="source-item ${active ? 'active' : ''}" data-source-id="${esc(id)}" title="${esc(name)}">
      <div class="source-icon"><span class="ic">${ICON_SVG[iconName] || ICON_SVG.tv}</span></div>
      <div class="source-main"><div class="source-name">${esc(name)}</div><div class="source-sub">${esc(sub)}</div></div>
      ${extra}
      <span class="source-count">${esc(count)}</span>
    </div>`;
  };
  let html = '';
  for (const b of builtins) html += itemHTML(b.id, b.name, b.subtitle || '', b.icon || 'tv', countLabel(b.id));
  html += '<div class="nav-sep"></div><div class="nav-label">我的视频源</div>';
  html += itemHTML(FAVORITES_ID, '我的收藏', favorites.length ? `${favorites.length} 个收藏频道` : '点击频道右侧星标收藏', 'star', countLabel(FAVORITES_ID));
  for (const c of customSources) {
    const sub = c.url ? prettyHost(c.url) : (c.filePath ? '本地 M3U 文件' : '粘贴的 M3U 文本');
    const iconName = c.url ? 'link' : (c.filePath ? 'folder' : 'list');
    const extra = `<button class="source-del" data-del-source="${esc(c.id)}" title="删除视频源">${ic('trash')}</button>`;
    html += itemHTML(c.id, c.name, sub, iconName, countLabel(c.id), extra);
  }
  dom.sourceNav.innerHTML = html;
  if (dom.sourceSummary) dom.sourceSummary.textContent = `内置 ${builtins.length} · 自定义 ${customSources.length}`;
}

function updateRefreshButton() {
  const btn = dom.btnRefreshSource;
  if (!btn) return;
  if (currentSourceId === FAVORITES_ID) { btn.hidden = true; return; }
  const b = builtins.find((x) => x.id === currentSourceId);
  const c = customSources.find((x) => x.id === currentSourceId);
  const can = (b && b.refreshable) || (c && c.url);
  btn.hidden = !can;
  btn.title = can ? '刷新当前视频源（在线拉取最新列表）' : '';
}

async function refreshCurrentSource() {
  const id = currentSourceId;
  if (id === FAVORITES_ID) return;
  const b = builtins.find((x) => x.id === id);
  const c = customSources.find((x) => x.id === id);
  const can = (b && b.refreshable) || (c && c.url);
  if (!can) { toast(b ? '该源是内置精选快照，暂不支持在线刷新' : '该源没有可刷新的订阅地址', 'info', 2400); return; }
  dom.btnRefreshSource.classList.add('spinning');
  toast('正在刷新视频源…', 'info', 1500);
  const rec = await ensurePlaylist(id, { force: true });
  dom.btnRefreshSource.classList.remove('spinning');
  if (rec.error) { toast('刷新失败：' + rec.error, 'error', 3600); return; }
  toast(`已刷新「${sourceNameOf(id)}」，共 ${rec.channels.length} 个频道`, 'success', 2400);
  renderSourceNav();
}

function computeFilteredChannels() {
  const rec = playlistCache.get(currentSourceId);
  let list = rec?.channels || [];
  if (activeGroup !== 'all') list = list.filter((c) => c.group === activeGroup);
  const q = searchQuery.trim().toLowerCase();
  if (q) {
    const terms = q.split(/\s+/).filter(Boolean);
    list = list.filter((c) => {
      const hay = `${c.name} ${c.group} ${c.sourceName || ''}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }
  return list;
}

function renderGroupChips() {
  if (!dom.groupChips) return;
  const rec = playlistCache.get(currentSourceId);
  const chs = rec?.channels || [];
  if (!chs.length) { dom.groupChips.innerHTML = ''; return; }
  const counts = new Map();
  for (const c of chs) { const g = c.group || '未分组'; counts.set(g, (counts.get(g) || 0) + 1); }
  if (activeGroup !== 'all' && !counts.has(activeGroup)) activeGroup = 'all';
  let html = `<button class="chip ${activeGroup === 'all' ? 'active' : ''}" data-group="all">全部<span class="n">${chs.length}</span></button>`;
  for (const [g, n] of counts) {
    html += `<button class="chip ${activeGroup === g ? 'active' : ''}" data-group="${esc(g)}">${esc(g)}<span class="n">${n}</span></button>`;
  }
  dom.groupChips.innerHTML = html;
}

function channelItemHTML(c) {
  const active = currentChannel && currentChannel.id === c.id;
  const isFav = favorites.includes(c.id);
  const logoHTML = c.logo ? `<img class="logo-img" src="${esc(c.logo)}" loading="lazy" alt="">` : '';
  return `<div class="channel-item ${active ? 'active' : ''}" data-ch-id="${esc(c.id)}">
    <div class="ch-logo"><span class="ch-logo-fallback">${esc(initialOf(c.name))}</span>${logoHTML}</div>
    <div class="ch-meta"><div class="ch-name" title="${esc(c.name)}">${esc(c.name)}</div><div class="ch-sub">${esc(c.group)}${c.sourceName && c.sourceName !== c.group ? ' · ' + esc(c.sourceName) : ''}</div></div>
    <button class="ch-fav ${isFav ? 'on' : ''}" title="${isFav ? '取消收藏' : '收藏频道'}" aria-label="收藏">${ic('star')}</button>
  </div>`;
}

function showListSkeleton() {
  channelIndex = new Map();
  currentFilteredChannels = [];
  if (dom.listInfo) dom.listInfo.textContent = currentSourceId === FAVORITES_ID ? '正在同步收藏…' : '正在加载频道…';
  let html = '';
  for (let i = 0; i < 11; i++) {
    html += `<div class="skel-item"><div class="skel skel-logo"></div><div class="skel-lines"><div class="skel skel-l1" style="width:${52 + ((i * 13) % 28)}%"></div><div class="skel skel-l2" style="width:${26 + ((i * 7) % 20)}%"></div></div></div>`;
  }
  dom.channelList.innerHTML = html;
}

function renderChannelList() {
  if (!dom.channelList) return;
  const rec = playlistCache.get(currentSourceId);
  if (!rec || (rec.loading && !rec.channels)) { showListSkeleton(); return; }
  if (rec.error && (!rec.channels || !rec.channels.length)) {
    channelIndex = new Map();
    currentFilteredChannels = [];
    dom.groupChips.innerHTML = '';
    dom.listInfo.textContent = '加载失败';
    dom.channelList.innerHTML = `<div class="list-state error"><div class="state-ic">${ICON_SVG.info}</div><div class="state-title">视频源加载失败</div>${esc(rec.error || '未知错误')}<br><button class="btn btn-ghost" data-action="retry-source">${ic('refresh')}重试</button></div>`;
    return;
  }
  const all = rec.channels || [];
  if (!all.length) {
    channelIndex = new Map();
    currentFilteredChannels = [];
    dom.groupChips.innerHTML = '';
    dom.listInfo.textContent = '共 0 个频道';
    const isFav = currentSourceId === FAVORITES_ID;
    dom.channelList.innerHTML = `<div class="list-state"><div class="state-ic">${ICON_SVG[isFav ? 'star' : 'list']}</div><div class="state-title">${isFav ? '还没有收藏的频道' : '列表里没有解析到频道'}</div>${isFav ? '在频道列表里点击右侧的星标，收藏常看的频道，它们会出现在这里。' : '试试刷新视频源，或检查 M3U 文件内容是否包含 #EXTINF 与播放地址。<br><button class="btn btn-ghost" data-action="retry-source">' + ic('refresh') + '重新加载</button>'}</div>`;
    return;
  }
  const filtered = computeFilteredChannels();
  currentFilteredChannels = filtered;
  channelIndex = new Map(filtered.map((c) => [c.id, c]));
  const total = all.length;
  if (!filtered.length) {
    dom.listInfo.textContent = `找到 0 / ${total} 个频道`;
    dom.channelList.innerHTML = `<div class="list-state"><div class="state-ic">${ICON_SVG.search}</div><div class="state-title">没有匹配的频道</div>换个关键词，或清空搜索 / 切换分组<br><button class="btn btn-ghost" data-action="clear-filters">清空筛选</button></div>`;
    return;
  }
  let info = filtered.length === total ? `共 ${total} 个频道` : `找到 ${filtered.length} / ${total} 个频道`;
  if (rec.loading) info += ' · 刷新中…';
  dom.listInfo.textContent = info;
  if (!visibleCount || visibleCount < 1) visibleCount = PAGE_SIZE;
  visibleCount = Math.min(visibleCount, filtered.length);
  let html = '';
  for (let i = 0; i < visibleCount; i++) html += channelItemHTML(filtered[i]);
  if (visibleCount < filtered.length) html += `<div class="list-sentinel" id="listSentinel">继续向下滚动加载更多（${visibleCount} / ${filtered.length}）</div>`;
  else html += `<div class="list-sentinel">已显示全部 ${filtered.length} 个频道</div>`;
  dom.channelList.innerHTML = html;
  syncActiveChannelMarks(false);
}

function loadMoreChannels() {
  if (!currentFilteredChannels || visibleCount >= currentFilteredChannels.length) return;
  const prevTop = dom.channelList.scrollTop;
  visibleCount = Math.min(visibleCount + PAGE_SIZE, currentFilteredChannels.length);
  renderChannelList();
  dom.channelList.scrollTop = prevTop;
}

function syncActiveChannelMarks(scroll) {
  if (!dom.channelList) return;
  const activeId = currentChannel?.id;
  dom.channelList.querySelectorAll('.channel-item').forEach((el) => {
    const on = el.dataset.chId === activeId;
    el.classList.toggle('active', on);
    if (on && scroll) { try { el.scrollIntoView({ block: 'nearest' }); } catch { /* ignore */ } }
  });
}
function syncFavMarks() {
  if (!dom.channelList) return;
  dom.channelList.querySelectorAll('.channel-item').forEach((el) => {
    const on = favorites.includes(el.dataset.chId);
    const btn = el.querySelector('.ch-fav');
    if (btn) { btn.classList.toggle('on', on); btn.title = on ? '取消收藏' : '收藏频道'; }
  });
  updateNowFav();
}

function toggleFavorite(id) {
  if (!id) return;
  const i = favorites.indexOf(id);
  if (i >= 0) { favorites.splice(i, 1); toast('已取消收藏', 'info', 1300); }
  else { favorites.push(id); toast('已加入收藏，可在左侧「我的收藏」查看', 'success', 1700); }
  queuePatch({ favorites: [...favorites] }, 0);
  const rec = playlistCache.get(FAVORITES_ID);
  if (rec && !rec.loading) rec.channels = buildFavoriteChannels();
  if (currentSourceId === FAVORITES_ID && rec && !rec.loading) {
    visibleCount = Math.min(Math.max(visibleCount, PAGE_SIZE), Math.max(1, rec.channels.length));
    renderGroupChips();
    renderChannelList();
  } else {
    syncFavMarks();
  }
  renderSourceNav();
  updateNowFav();
}
function updateNowFav() {
  if (!dom.btnFavChannel) return;
  if (!currentChannel || currentChannelTemp) { dom.btnFavChannel.hidden = true; return; }
  dom.btnFavChannel.hidden = false;
  const on = favorites.includes(currentChannel.id);
  dom.btnFavChannel.classList.toggle('active', on);
  dom.btnFavText.textContent = on ? '已收藏' : '收藏';
  dom.btnFavChannel.title = on ? '点击取消收藏' : '收藏这个频道';
}

function confirmDialog({ title, message, confirmText = '确定', cancelText = '取消', danger = true, onConfirm }) {
  dom.modalRoot.innerHTML = `<div class="modal-backdrop" id="confirmModal"><div class="modal confirm-modal" style="width:min(440px,100%)" role="alertdialog" aria-modal="true">
    <div class="modal-head"><div><div class="modal-kicker">请确认</div><h2>${esc(title)}</h2></div></div>
    <div class="modal-body" style="padding-top:2px"><p class="about-p">${esc(message)}</p></div>
    <div class="modal-foot"><span class="foot-hint"></span><div><button class="btn btn-ghost" data-act="cancel">${esc(cancelText)}</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-act="ok">${esc(confirmText)}</button></div></div>
  </div></div>`;
  const root = $('confirmModal');
  root.addEventListener('click', (e) => {
    if (e.target === root || e.target.closest('[data-act="cancel"]')) { closeModals(); return; }
    if (e.target.closest('[data-act="ok"]')) { closeModals(); try { onConfirm && onConfirm(); } catch (err) { console.warn(err); } }
  });
}
function deleteCustomSource(id) {
  const src = customSources.find((s) => s.id === id);
  if (!src) return;
  confirmDialog({
    title: '删除视频源',
    message: `确定删除「${src.name}」吗？收藏夹里来自这个源但已不存在的频道将不再显示，视频源地址和缓存会一并从列表中移除。`,
    confirmText: '删除',
    onConfirm: async () => {
      customSources = customSources.filter((s) => s.id !== id);
      playlistCache.delete(id);
      try { await api.deletePlaylistCache({ kind: 'custom', id }); } catch { /* ignore */ }
      await api.updateState({ customSources });
      if (currentSourceId === id) await selectSource(builtins[0]?.id || 'featured');
      else { renderSourceNav(); refreshFavoritesCache(); }
      toast(`已删除视频源「${src.name}」`, 'info', 2000);
    }
  });
}

// ---------------------------------------------------------------------------
// 播放器核心
// ---------------------------------------------------------------------------
function ensureAudioGraph() {
  if (audio.ctx) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const source = ctx.createMediaElementSource(dom.video);
    const tap = ctx.createScriptProcessor(4096, 2, 2);
    const mainGain = ctx.createGain();
    mainGain.gain.value = typeof settings.volume === 'number' ? settings.volume : 0.8;
    source.connect(tap);
    tap.connect(mainGain);
    mainGain.connect(ctx.destination);
    tap.onaudioprocess = onAudioProcess;
    audio = { ctx, source, tap, mainGain };
    try { dom.video.volume = 1; dom.video.muted = false; } catch { /* ignore */ }
  } catch (err) {
    console.warn('[audio] 无法初始化音频采集:', err && err.message);
    audio = { ctx: null, source: null, tap: null, mainGain: null };
  }
}
function resumeAudio() {
  if (audio.ctx && audio.ctx.state === 'suspended') { try { audio.ctx.resume().catch(() => {}); } catch { /* ignore */ } }
}
function applyVolume(v, persist = true) {
  let val = Number(v);
  if (!isFinite(val)) val = 0.8;
  val = Math.min(1, Math.max(0, val));
  settings.volume = val;
  if (val > 0.005) lastVolume = val;
  if (audio.mainGain) audio.mainGain.gain.value = val;
  else { try { dom.video.volume = val; dom.video.muted = false; } catch { /* ignore */ } }
  if (dom.volumeSlider) dom.volumeSlider.value = String(Math.round(val * 100));
  if (dom.btnMute) { setIcon(dom.btnMute, val <= 0.001 ? 'mute' : 'volume'); dom.btnMute.title = val <= 0.001 ? '取消静音' : '静音'; }
  if (persist) queuePatch({ settings: { volume: val } }, 450);
}
function onAudioProcess(e) {
  const inCh = e.inputBuffer.numberOfChannels;
  const outCh = e.outputBuffer.numberOfChannels;
  const n = e.inputBuffer.length;
  for (let ch = 0; ch < outCh; ch++) {
    const src = e.inputBuffer.getChannelData(Math.min(ch, inCh - 1));
    e.outputBuffer.getChannelData(ch).set(src);
  }
  if (!rt.active || rt.demo || !audio.ctx) return;
  if (dom.video.paused || dom.video.ended) return;
  const c0 = e.inputBuffer.getChannelData(0);
  const c1 = inCh > 1 ? e.inputBuffer.getChannelData(1) : c0;
  for (let i = 0; i < n; i++) captureBuffer.push((c0[i] + c1[i]) * 0.5);
  const need = Math.round((Number(settings.chunkSeconds) || 6) * audio.ctx.sampleRate);
  while (captureBuffer.length >= need) {
    const chunk = captureBuffer.splice(0, need);
    enqueueChunk(chunk, audio.ctx.sampleRate);
  }
  if (captureBuffer.length > need * 3) captureBuffer.splice(0, captureBuffer.length - need * 2);
}

function showControls() {
  if (!dom.playerShellEl) return;
  dom.playerShellEl.classList.remove('controls-hidden');
  clearTimeout(controlsHideTimer);
  if (playerState === 'playing' && !qualityMenuOpen) {
    controlsHideTimer = setTimeout(() => {
      if (playerState === 'playing' && !qualityMenuOpen && modalRootOpen() === false) {
        dom.playerShellEl.classList.add('controls-hidden');
      }
    }, 2800);
  }
}
function cancelControlsHide() {
  clearTimeout(controlsHideTimer);
  if (dom.playerShellEl) dom.playerShellEl.classList.remove('controls-hidden');
}
function modalRootOpen() { return dom.modalRoot && dom.modalRoot.children.length > 0; }

function refreshPlayerBadges() {
  if (!dom.liveBadge) return;
  const showLive = !!(currentChannel && isLive && ['loading', 'playing', 'buffering', 'paused'].includes(playerState));
  dom.liveBadge.classList.toggle('show', showLive);
}
function updatePlayButtonUI() {
  if (!dom.btnPlay) return;
  const playing = !dom.video.paused && !dom.video.ended && ['playing', 'loading', 'buffering'].includes(playerState);
  setIcon(dom.btnPlay, playing ? 'pause' : 'play');
  dom.btnPlay.title = playing ? '暂停（空格）' : '播放（空格）';
}
function renderCaptionLayer() {
  if (!dom.captionLayer) return;
  if (playerState === 'idle' || playerState === 'error') {
    dom.captionLayer.classList.remove('show');
    dom.captionLayer.innerHTML = '';
    return;
  }
  const cards = [];
  const hasSub = !!(activeSub && ccEnabled);
  if (hasSub) cards.push(subtitleCardHTML(activeSub));
  if (rt.active) {
    const segs = rt.segments.filter((s) => !s.system);
    const take = hasSub ? 1 : 2;
    const last = segs.slice(-take);
    last.forEach((seg, idx) => cards.push(rtCardHTML(seg, idx < last.length - 1)));
  }
  dom.captionLayer.innerHTML = cards.join('');
  dom.captionLayer.classList.toggle('show', cards.length > 0);
}
function subtitleCardHTML(sub) {
  let html = '';
  if (sub.trans) {
    if (settings.showOriginal) html += `<div class="cap-orig">${esc(sub.orig)}</div>`;
    html += `<div class="cap-trans">${esc(sub.trans)}</div>`;
  } else if (sub.pending) {
    html += `<div class="cap-orig cap-main">${esc(sub.orig)}</div><div class="cap-pending">翻译中…</div>`;
  } else {
    html += `<div class="cap-orig cap-main">${esc(sub.orig)}</div>`;
    if (sub.error) html += '<div class="cap-pending" style="color:#ff9c9c;animation:none">翻译失败，显示原文</div>';
  }
  return `<div class="caption-card sub-caption">${html}</div>`;
}
function rtCardHTML(seg, prev) {
  let transHtml;
  if (seg.trans) transHtml = `<div class="cap-trans">${esc(seg.trans)}</div>`;
  else if (seg.status === 'error') transHtml = `<div class="cap-pending" style="color:#ff9c9c;animation:none">翻译失败：${esc(seg.error || '请检查 AI 接口')}</div>`;
  else transHtml = '<div class="cap-pending">翻译中…</div>';
  const origHtml = (settings.showOriginal || !seg.trans) ? `<div class="cap-orig">${esc(seg.orig)}</div>` : '';
  return `<div class="caption-card ${prev ? 'prev' : ''} rt-caption">${origHtml}${transHtml}</div>`;
}
function setPlayerState(s) {
  playerState = s;
  dom.playerShellEl.dataset.state = s;
  dom.idlePanelEl.classList.toggle('hidden', s !== 'idle');
  dom.errorPanelEl.classList.toggle('show', s === 'error');
  dom.centerPlayEl.classList.toggle('show', s === 'paused');
  if (s !== 'buffering') dom.bufferingEl.classList.remove('show');
  if (s === 'idle' || s === 'error') cancelControlsHide();
  updatePlayButtonUI();
  refreshPlayerBadges();
  updateRealtimeUI();
  renderCaptionLayer();
}
function showBuffering(text) {
  dom.bufferingText.textContent = text || '缓冲中…';
  dom.bufferingEl.classList.add('show');
}
function hideBuffering() {
  clearTimeout(bufferTimer);
  dom.bufferingEl.classList.remove('show');
}
function updateProgressUI() {
  if (!dom.progressRow) return;
  const dur = dom.video.duration;
  const finite = !isLive && isFinite(dur) && dur > 0;
  if (!finite) { dom.progressRow.classList.add('hidden'); return; }
  dom.progressRow.classList.remove('hidden');
  const cur = draggingProgress ? dragRatio * dur : dom.video.currentTime;
  const ratio = Math.min(1, Math.max(0, cur / dur));
  dom.progressFill.style.width = (ratio * 100).toFixed(2) + '%';
  dom.progressThumb.style.left = (ratio * 100).toFixed(2) + '%';
  let bufEnd = 0;
  try {
    const b = dom.video.buffered;
    for (let i = 0; i < b.length; i++) {
      if (b.start(i) <= cur + 1) bufEnd = Math.max(bufEnd, b.end(i));
    }
  } catch { /* ignore */ }
  dom.progressBuffer.style.width = Math.min(100, (bufEnd / dur) * 100).toFixed(2) + '%';
  dom.timeLabel.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
}
function updateLiveUI() {
  updateProgressUI();
  refreshPlayerBadges();
  updateNowBar();
}

function levelLabel(lv) {
  if (!lv) return '';
  if (lv.height) return `${lv.height}P`;
  if (lv.width) return `${lv.width}P`;
  if (lv.name) return String(lv.name).toUpperCase();
  if (lv.bitrate) return `${Math.round(lv.bitrate / 1000)} kbps`;
  return '清晰度';
}
function populateQualityMenu() {
  const levels = hlsLevels || [];
  if (levels.length <= 1) {
    qualityOptions = [];
    dom.btnQuality.hidden = true;
    closeQualityMenu();
    return;
  }
  const seen = new Map();
  levels.forEach((lv, i) => {
    const label = levelLabel(lv);
    const prev = seen.get(label);
    const b = Number(lv.bitrate) || 0;
    if (!prev || b > prev.bitrate) seen.set(label, { idx: i, bitrate: b, height: lv.height || 0, label });
  });
  const list = [...seen.values()].sort((a, b) => (b.height - a.height) || (b.bitrate - a.bitrate));
  qualityOptions = [{ idx: -1, label: '自动' }, ...list.map((o) => ({ idx: o.idx, label: o.label }))];
  dom.btnQuality.hidden = false;
  if (selectedLevelIndex !== -1 && !qualityOptions.some((o) => o.idx === selectedLevelIndex)) selectedLevelIndex = -1;
  updateQualityLabel();
}
function updateQualityLabel() {
  if (!dom.btnQuality) return;
  if (selectedLevelIndex === -1) dom.btnQuality.textContent = currentAutoLabel ? `自动 · ${currentAutoLabel}` : '自动';
  else {
    const o = qualityOptions.find((x) => x.idx === selectedLevelIndex);
    dom.btnQuality.textContent = o ? o.label : '清晰度';
  }
  dom.btnQuality.classList.toggle('active', selectedLevelIndex !== -1);
}
function renderQualityMenu() {
  dom.qualityMenu.innerHTML = qualityOptions.map((o) =>
    `<button class="popup-item ${selectedLevelIndex === o.idx ? 'active' : ''}" data-level="${o.idx}"><span>${esc(o.label)}</span><span class="tag">${selectedLevelIndex === o.idx ? '✓' : ''}</span></button>`
  ).join('');
}
function closeQualityMenu() {
  qualityMenuOpen = false;
  if (dom.qualityMenu) dom.qualityMenu.hidden = true;
}

function describeHlsError(data) {
  const detail = data?.details || '';
  const map = {
    manifestLoadError: '播放列表加载失败', manifestLoadTimeOut: '播放列表加载超时', manifestParsingError: '播放列表格式无法解析',
    levelLoadError: '码率信息加载失败', levelLoadTimeOut: '码流信息加载超时', levelParsingError: '码率信息解析失败',
    fragLoadError: '视频分片加载失败', fragLoadTimeOut: '视频分片加载超时', fragParsingError: '视频分片解析失败',
    bufferStalledError: '缓冲停滞，数据没有继续到达', bufferAppendError: '视频数据写入失败', bufferNudgeOnStall: '缓冲停滞',
    keyLoadError: '解密密钥加载失败', audioTrackLoadError: '音轨加载失败', subtitleTrackLoadError: '字幕轨加载失败'
  };
  let msg = map[detail] || 'HLS 播放错误';
  const code = data?.response?.code || data?.networkDetails?.status;
  if (code) msg += `（HTTP ${code}）`;
  else if (detail) msg += `（${detail}）`;
  return msg;
}
function mediaErrorMessage(code) {
  if (code === 2) return '网络错误，视频加载中断';
  if (code === 3) return '视频解码失败：格式或编码可能不受支持（例如 H.265 / MKV）';
  if (code === 4) return '视频地址无法播放，或文件格式不受支持';
  return '未知播放错误';
}

function destroyHls() {
  if (hlsRef) { try { hlsRef.destroy(); } catch { /* ignore */ } hlsRef = null; }
  manifestLoaded = false;
}
function failPlayback(title, msg) {
  destroyHls();
  hlsLevels = [];
  qualityOptions = [];
  selectedLevelIndex = -1;
  populateQualityMenu();
  hideBuffering();
  resetSubtitleSystem();
  dom.errorTitle.textContent = title || '播放失败';
  dom.errorMsg.textContent = msg || '未知错误';
  cancelControlsHide();
  setPlayerState('error');
  console.warn('[player] 播放失败:', title, msg);
}
function retryCurrentPlayback() {
  if (!currentChannel) return;
  playChannelInternal(currentChannel, { temp: currentChannelTemp, sourceName: currentChannelSourceName });
}
function attemptPlay() {
  try {
    const p = dom.video.play();
    if (p && p.catch) p.catch((err) => {
      if (err && err.name === 'AbortError') return;
      if (playerState === 'loading') { hideBuffering(); setPlayerState('paused'); }
    });
  } catch { /* ignore */ }
}

function startNativePlayback(url, token) {
  manifestLoaded = true;
  isLive = false;
  hlsLevels = [];
  populateQualityMenu();
  dom.video.src = url;
  try { dom.video.load(); } catch { /* ignore */ }
  updateLiveUI();
  attemptPlay();
}

function startHlsPlayback(url, token) {
  isLive = true;
  manifestLoaded = false;
  nativeFallbackTried = false;
  const Hls = window.Hls;
  const hls = new Hls({
    enableWorker: true,
    lowLatencyMode: false,
    backBufferLength: 30,
    maxBufferLength: 36,
    liveSyncDurationCount: 3,
    liveMaxLatencyDurationCount: 8,
    manifestLoadingTimeOut: 16000,
    manifestLoadingMaxRetry: 1,
    levelLoadingTimeOut: 16000,
    fragLoadingTimeOut: 28000,
    fragLoadingMaxRetry: 3,
    startFragPrefetch: true,
    renderTextTracksNatively: false,
    enableWebVTT: true,
    enableIMSC1: true,
    enableCEA708Captions: true
  });
  hlsRef = hls;
  hls.on(Hls.Events.MEDIA_ATTACHED, () => {
    if (token !== currentLoadToken || hlsRef !== hls) return;
    try { hls.loadSource(url); } catch (err) { failPlayback('播放失败', err?.message || '无法加载播放列表'); }
  });
  hls.on(Hls.Events.MANIFEST_PARSED, (evt, data) => {
    if (token !== currentLoadToken || hlsRef !== hls) return;
    manifestLoaded = true;
    hlsLevels = data.levels || [];
    populateQualityMenu();
    if (!hlsSubtitleTracks.length) syncSubtitleTracks(data.subtitleTracks || []);
    const live = data.levels?.[0]?.details?.live;
    if (typeof live === 'boolean') { isLive = live; updateLiveUI(); }
    attemptPlay();
  });
  hls.on(Hls.Events.LEVEL_LOADED, (evt, data) => {
    if (token !== currentLoadToken || hlsRef !== hls) return;
    const live = !!data.details?.live;
    if (live !== isLive) { isLive = live; updateLiveUI(); }
  });
  hls.on(Hls.Events.LEVEL_SWITCHED, (evt, data) => {
    if (token !== currentLoadToken || hlsRef !== hls) return;
    if (selectedLevelIndex === -1) {
      const lv = hls.levels?.[data.level];
      currentAutoLabel = lv ? levelLabel(lv) : '';
      updateQualityLabel();
    }
  });
  hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, (evt, data) => {
    if (token !== currentLoadToken || hlsRef !== hls) return;
    syncSubtitleTracks(data.subtitleTracks || []);
  });
  hls.on(Hls.Events.CUES_PARSED, (evt, data) => {
    if (token !== currentLoadToken || hlsRef !== hls) return;
    if (data) ingestCueObjects(data.cues);
  });
  hls.on(Hls.Events.ERROR, (evt, data) => {
    if (token !== currentLoadToken || hlsRef !== hls || !data || !data.fatal) return;
    if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
      if (!manifestLoaded && !nativeFallbackTried) {
        nativeFallbackTried = true;
        destroyHls();
        startNativePlayback(currentChannel.url, token);
        return;
      }
      if (retryCount < 2) {
        retryCount++;
        showBuffering('连接中断，正在重试…');
        setTimeout(() => {
          if (token !== currentLoadToken || !hlsRef) return;
          try { if (manifestLoaded) hlsRef.startLoad(); else hlsRef.loadSource(currentChannel.url); }
          catch (err) { failPlayback('网络错误', err?.message || describeHlsError(data)); }
        }, 900 * retryCount);
        return;
      }
      failPlayback('网络错误，无法继续播放', describeHlsError(data));
      return;
    }
    if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
      if (retryCount < 2) {
        retryCount++;
        try { hls.recoverMediaError(); showBuffering('正在恢复解码…'); }
        catch { failPlayback('视频解码失败', describeHlsError(data)); }
        return;
      }
      failPlayback('视频解码失败', describeHlsError(data));
      return;
    }
    failPlayback('播放失败', describeHlsError(data));
  });
  hls.attachMedia(dom.video);
}

function resetSubtitleSystem() {
  subDemo = false;
  hlsSubtitleTracks = [];
  ccEnabled = false;
  subtitleTrackIndex = -1;
  cueList = [];
  subSeq++;
  activeSub = null;
  updateCCButton();
  renderCaptionLayer();
}

async function playChannel(channel, opts = {}) {
  if (!channel || !channel.url) return;
  ensureAudioGraph();
  resumeAudio();
  if (!opts.force && currentChannel && currentChannel.id === channel.id && playerState !== 'error' && playerState !== 'idle' && !opts.temp) {
    togglePlay();
    return;
  }
  if (!opts.force && currentChannel && currentChannel.id === channel.id && opts.temp && playerState !== 'error' && playerState !== 'idle') {
    togglePlay();
    return;
  }
  return playChannelInternal(channel, opts);
}

async function playChannelInternal(channel, { temp = false, sourceName = '' } = {}) {
  const token = ++currentLoadToken;
  switchingMedia = true;
  ignorePauseUntil = Date.now() + 380;
  cancelControlsHide();
  closeQualityMenu();
  destroyHls();
  if (rt.demo) stopRealtime({ persist: false, silent: true });
  try { dom.video.pause(); } catch { /* ignore */ }
  try { dom.video.removeAttribute('src'); dom.video.load(); } catch { /* ignore */ }
  hlsLevels = [];
  qualityOptions = [];
  selectedLevelIndex = -1;
  currentAutoLabel = '';
  retryCount = 0;
  nativeFallbackTried = false;
  hideBuffering();
  resetSubtitleSystem();
  dom.errorPanelEl.classList.remove('show');
  currentChannel = channel;
  currentChannelTemp = !!temp;
  currentChannelSourceName = sourceName || channel.sourceName || '';
  isLive = !isNativeUrl(channel.url);
  setPlayerState('loading');
  populateQualityMenu();
  updateNowBar();
  syncActiveChannelMarks(true);
  updateProgressUI();
  refreshPlayerBadges();
  showBuffering(isNativeUrl(channel.url) ? '正在打开视频…' : '正在连接直播源…');
  cancelControlsHide();
  if (rt.active && !rt.demo) {
    rt.queue = [];
    rt.segments = [];
    rt.lastError = '';
    captureBuffer = [];
    setRtStatus('listening');
    renderRtLog();
  }
  renderCaptionLayer();
  updateRealtimeUI();
  if (isNativeUrl(channel.url)) startNativePlayback(channel.url, token);
  else if (window.Hls && window.Hls.isSupported()) startHlsPlayback(channel.url, token);
  else startNativePlayback(channel.url, token);
  setTimeout(() => { if (token === currentLoadToken) switchingMedia = false; }, 70);
}

function playChannelByName(sourceId, name) {
  const rec = playlistCache.get(sourceId);
  if (!rec || !rec.channels) return false;
  const ch = rec.channels.find((c) => c.name === name) || rec.channels.find((c) => c.name.includes(name));
  if (!ch) return false;
  playChannel(ch, { force: true });
  return true;
}
function playTempUrl(url, name, group = '直连播放') {
  const u = String(url || '').trim();
  if (!u) return false;
  const ch = { id: 'temp-' + hashId(u + '|' + (name || '')), name: name || deriveNameFromUrl(u) || '直连播放', url: u, group, logo: '', sourceId: 'temp', sourceName: group };
  playChannel(ch, { temp: true, force: true, sourceName: group });
  return true;
}
async function openLocalVideo() {
  try {
    const res = await api.pickVideoFile();
    if (!res || res.canceled) return;
    if (!res.ok) { toast('无法打开文件：' + (res.error || '未知错误'), 'error', 2800); return; }
    playTempUrl(res.url, res.name, '本地视频');
  } catch (err) { toast('打开本地视频失败：' + err.message, 'error', 2800); }
}

function updateNowBar() {
  if (!dom.nowBar) return;
  if (!currentChannel) {
    dom.nowName.textContent = '还没有播放频道';
    dom.nowSub.textContent = '从左侧选一个频道，或直接播放链接 / 本地视频';
    dom.nowLogo.innerHTML = '<span>待</span>';
    dom.btnCopyUrl.hidden = true;
    dom.btnFavChannel.hidden = true;
    dom.ctrlTitle.textContent = '还没有播放频道';
    document.title = 'Worldie';
    return;
  }
  const c = currentChannel;
  dom.nowName.textContent = c.name;
  dom.nowName.title = c.name;
  const parts = Array.from(new Set([c.group || '未分组', currentChannelSourceName || c.sourceName || ''].filter(Boolean)));
  if (isLive) parts.push('直播中');
  dom.nowSub.textContent = parts.join(' · ');
  dom.nowLogo.innerHTML = `<span>${esc(initialOf(c.name))}</span>` + (c.logo ? `<img class="logo-img" src="${esc(c.logo)}" alt="">` : '');
  dom.btnCopyUrl.hidden = false;
  dom.ctrlTitle.textContent = c.name;
  dom.ctrlTitle.title = c.name;
  document.title = `${c.name} · Worldie`;
  updateNowFav();
}

function togglePlay() {
  if (!currentChannel || playerState === 'idle') return;
  if (playerState === 'error') { retryCurrentPlayback(); return; }
  resumeAudio();
  if (dom.video.paused || dom.video.ended) {
    attemptPlay();
  } else {
    try { dom.video.pause(); } catch { /* ignore */ }
  }
}
async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) await dom.playerShellEl.requestFullscreen();
    else await document.exitFullscreen();
  } catch (err) { console.warn('全屏切换失败:', err && err.message); }
}
async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fallback */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch { return false; }
}

// ---------------------------------------------------------------------------
// 内嵌字幕
// ---------------------------------------------------------------------------
function shouldTranslateSubtitles() { return !!(settings.translateSubtitles && hasAiConfig()); }

function cleanCueTextRaw(t) { return cleanCueText(t); }
function extractCueList(rawCues) {
  const arr = Array.isArray(rawCues) ? rawCues : (rawCues ? [rawCues] : []);
  const out = [];
  for (const c of arr) {
    if (!c) continue;
    const text = cleanCueTextRaw(c.text ?? c.payload ?? '');
    const start = Number(c.startTime ?? c.start ?? c.start_time);
    const end = Number(c.endTime ?? c.end ?? c.end_time);
    if (!text || !isFinite(start) || !isFinite(end) || end <= start) continue;
    out.push({ start, end, text });
  }
  return out;
}
function ingestCueObjects(rawCues) {
  const cues = extractCueList(rawCues);
  if (!cues.length) return 0;
  for (const c of cues) cueList.push(c);
  cueList.sort((a, b) => a.start - b.start || a.end - b.end);
  if (cueList.length > 3000) cueList.splice(0, cueList.length - 3000);
  return cues.length;
}
function updateCCButton() {
  if (!dom.btnCC) return;
  if (!hlsSubtitleTracks.length) { dom.btnCC.hidden = true; return; }
  dom.btnCC.hidden = false;
  const t = ccEnabled ? hlsSubtitleTracks[subtitleTrackIndex] : null;
  dom.btnCC.textContent = ccEnabled ? 'CC 开' : 'CC';
  dom.btnCC.classList.toggle('active', ccEnabled);
  dom.btnCC.title = ccEnabled
    ? `内嵌字幕：${t?.name || t?.lang || ('轨道 ' + (subtitleTrackIndex + 1))}（点击切换 / 关闭）`
    : '开启内嵌字幕（配置 AI 后可自动翻译）';
}
function selectSubtitleTrack(idx, { auto = false, manual = false } = {}) {
  if (idx < 0 || idx >= hlsSubtitleTracks.length) {
    if (hlsRef) { try { hlsRef.subtitleTrack = -1; } catch { /* ignore */ } try { hlsRef.subtitleDisplay = false; } catch { /* ignore */ } }
    ccEnabled = false;
    subtitleTrackIndex = -1;
    cueList = [];
    subSeq++;
    activeSub = null;
    updateCCButton();
    renderCaptionLayer();
    return;
  }
  if (hlsRef) {
    try { hlsRef.subtitleTrack = idx; hlsRef.subtitleDisplay = true; } catch (err) { console.warn('[subtitle] 选择字幕轨失败:', err && err.message); }
  }
  ccEnabled = true;
  subtitleTrackIndex = idx;
  cueList = [];
  subSeq++;
  activeSub = null;
  updateCCButton();
  renderCaptionLayer();
  if (manual && !auto && shouldTranslateSubtitles() === false) {
    // 有 AI 配置但关闭了字幕翻译时，提示当前为原文显示
  }
}
function syncSubtitleTracks(tracks) {
  hlsSubtitleTracks = Array.isArray(tracks) ? tracks : [];
  if (!hlsSubtitleTracks.length) {
    ccEnabled = false; subtitleTrackIndex = -1; cueList = []; subSeq++; activeSub = null; updateCCButton(); renderCaptionLayer();
    return;
  }
  if (ccEnabled && subtitleTrackIndex >= hlsSubtitleTracks.length) {
    ccEnabled = false; subtitleTrackIndex = -1; cueList = []; subSeq++; activeSub = null;
    if (hlsRef) { try { hlsRef.subtitleTrack = -1; } catch { /* ignore */ } }
  }
  updateCCButton();
  if (!ccEnabled && shouldTranslateSubtitles()) selectSubtitleTrack(0, { auto: true });
}
function syncSubtitleAuto() {
  if (!hlsRef || !hlsSubtitleTracks.length) return;
  if (!ccEnabled && shouldTranslateSubtitles()) selectSubtitleTrack(0, { auto: true });
}
function activateSubtitleText(text) {
  const seq = ++subSeq;
  const wantTranslate = shouldTranslateSubtitles();
  const cached = wantTranslate ? transCacheGet(text) : '';
  if (!wantTranslate || cached) {
    activeSub = { orig: text, trans: cached || '', pending: false, error: '' };
    renderCaptionLayer();
    return;
  }
  activeSub = { orig: text, trans: '', pending: true, error: '' };
  renderCaptionLayer();
  safeTranslate(text).then((res) => {
    if (seq !== subSeq || !activeSub || activeSub.orig !== text) return;
    if (res.ok) { activeSub.trans = res.text; activeSub.pending = false; activeSub.error = ''; }
    else { activeSub.pending = false; activeSub.error = res.error || '翻译失败'; }
    renderCaptionLayer();
  });
}
function tickSubtitles() {
  if (subDemo) return;
  if (!ccEnabled || !cueList.length || !currentChannel) {
    if (activeSub && (!ccEnabled || !cueList.length)) { subSeq++; activeSub = null; renderCaptionLayer(); }
    return;
  }
  const t = dom.video.currentTime || 0;
  let lo = 0, hi = cueList.length - 1, idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cueList[mid].start <= t + 0.06) { idx = mid; lo = mid + 1; } else hi = mid - 1;
  }
  let found = null;
  for (let i = Math.max(0, idx - 4); i <= Math.min(cueList.length - 1, idx + 4); i++) {
    const c = cueList[i];
    if (c.start <= t + 0.06 && c.end >= t - 0.02) { found = c; break; }
  }
  if (found) {
    if (!activeSub || activeSub.orig !== found.text) activateSubtitleText(found.text);
  } else if (activeSub) {
    subSeq++;
    activeSub = null;
    renderCaptionLayer();
  }
}
function reEvalActiveSubtitle() {
  if (!activeSub) return;
  if (shouldTranslateSubtitles()) {
    if (!activeSub.trans && !activeSub.pending) activateSubtitleText(activeSub.orig);
  } else if (activeSub.trans || activeSub.pending) {
    subSeq++;
    activeSub = { orig: activeSub.orig, trans: '', pending: false, error: '' };
    renderCaptionLayer();
  }
}

// ---------------------------------------------------------------------------
// 实时翻译（语音识别 + 翻译）
// ---------------------------------------------------------------------------
function transCacheGet(text) {
  const key = (settings.targetLanguage || '') + '\u0001' + text;
  return transCache.get(key) || '';
}
function transCacheSet(text, translated) {
  const key = (settings.targetLanguage || '') + '\u0001' + text;
  if (transCache.has(key)) transCache.delete(key);
  transCache.set(key, translated);
  while (transCache.size > MAX_CACHE) { const first = transCache.keys().next().value; transCache.delete(first); }
}
async function safeTranslate(text) {
  const str = String(text || '').trim();
  if (!str) return { ok: false, error: '没有可翻译的文本' };
  const key = (settings.targetLanguage || '') + '\u0001' + str;
  if (transCache.has(key)) return { ok: true, text: transCache.get(key) };
  if (transInflight.has(key)) return transInflight.get(key);
  const p = (async () => {
    let res;
    try { res = await api.translate(str); }
    catch (err) { res = { ok: false, error: err?.message || String(err) }; }
    if (res && res.ok && res.text) { transCacheSet(str, res.text); return { ok: true, text: res.text }; }
    return { ok: false, error: res?.error || '翻译失败' };
  })().finally(() => { transInflight.delete(key); });
  transInflight.set(key, p);
  return p;
}

function resampleLinear(input, inRate, outRate) {
  if (inRate === outRate) return input;
  const ratio = inRate / outRate;
  const outLen = Math.max(1, Math.round(input.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const frac = pos - i0;
    const a = input[i0] ?? 0;
    const b = input[Math.min(i0 + 1, input.length - 1)] ?? a;
    out[i] = a + (b - a) * frac;
  }
  return out;
}
function encodeWav16(samples, sampleRate) {
  const n = samples.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const view = new DataView(buf);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + n * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, n * 2, true);
  let off = 44;
  for (let i = 0; i < n; i++) {
    let s = samples[i];
    s = Math.max(-1, Math.min(1, s));
    view.setInt16(off, s < 0 ? Math.round(s * 32768) : Math.round(s * 32767), true);
    off += 2;
  }
  return buf;
}
function enqueueChunk(floatSamples, sampleRate) {
  if (!rt.active || rt.demo || !floatSamples || !floatSamples.length) return;
  const pcm16k = resampleLinear(floatSamples, sampleRate, 16000);
  let sum = 0;
  for (let i = 0; i < pcm16k.length; i++) sum += pcm16k[i] * pcm16k[i];
  const rms = Math.sqrt(sum / pcm16k.length);
  if (settings.skipSilence && rms < 0.0022) return;
  const job = { id: ++rt.jobSeq, wav: encodeWav16(pcm16k, 16000), duration: (pcm16k.length / 16000).toFixed(1) };
  rt.queue.push(job);
  if (rt.queue.length > 3) rt.queue.splice(0, rt.queue.length - 3);
  processRtQueue();
}
function trimSegments() {
  const sys = rt.segments.filter((s) => s.system);
  while (rt.segments.length > 30) rt.segments.shift();
}
function pushErrorSegment(msg) {
  const now = Date.now();
  const last = rt.segments[rt.segments.length - 1];
  if (last && last.system && last.error === msg && now - last.ts < 10000) return;
  rt.segments.push({ id: 'e' + (++segmentSeq), ts: now, orig: '', trans: '', status: 'error', error: msg, system: true });
  trimSegments();
  renderRtLog();
}
async function processRtQueue() {
  if (rt.processing || !rt.active || rt.demo) return;
  rt.processing = true;
  try {
    while (rt.active && !rt.demo && rt.queue.length) {
      const job = rt.queue.shift();
      rt.currentJob = job;
      setRtStatus('recognizing');
      let res;
      try { res = await api.transcribe(job.wav); }
      catch (err) { res = { ok: false, error: err?.message || String(err) }; }
      if (!rt.active || rt.demo) break;
      if (!res || !res.ok) {
        rt.lastError = res?.error || '语音识别失败';
        rt.segments.push({ id: 'e' + (++segmentSeq), ts: Date.now(), orig: '', trans: '', status: 'error', error: rt.lastError, system: true });
        trimSegments();
        renderRtLog();
        setRtStatus('error');
        continue;
      }
      const text = String(res.text || '').trim();
      if (!text) { setRtStatus('listening'); continue; }
      const seg = { id: 's' + (++segmentSeq), ts: Date.now(), orig: text, trans: '', status: 'translating', error: '', system: false };
      rt.segments.push(seg);
      trimSegments();
      renderRtLog();
      renderCaptionLayer();
      setRtStatus('translating');
      const tr = await safeTranslate(text);
      if (!rt.active || rt.demo) break;
      if (tr.ok) { seg.trans = tr.text; seg.status = 'done'; }
      else { seg.status = 'error'; seg.error = tr.error || '翻译失败'; }
      trimSegments();
      renderRtLog();
      renderCaptionLayer();
      setRtStatus('listening');
    }
  } finally {
    rt.processing = false;
    rt.currentJob = null;
    if (rt.active && !rt.demo && rt.queue.length) setTimeout(processRtQueue, 0);
    else if (rt.active && !rt.demo && rt.status === 'recognizing') setRtStatus('listening');
  }
}
function updateRtBadgeText() {
  if (!dom.rtBadgeText) return;
  const map = { idle: '未开启', listening: '实时翻译 · 正在聆听', recognizing: '实时翻译 · 识别语音中…', translating: '实时翻译 · 翻译中…', error: '实时翻译 · 出错，稍后重试' };
  dom.rtBadgeText.textContent = map[rt.status] || '实时翻译';
  dom.rtBadge.classList.toggle('err', rt.status === 'error');
}
function setRtStatus(status) {
  rt.status = status;
  clearTimeout(rt.errorTimer);
  rt.errorTimer = null;
  if (status === 'error') {
    rt.errorTimer = setTimeout(() => {
      if (rt.active && rt.status === 'error') { rt.status = 'listening'; updateRealtimeUI(); }
    }, 3500);
  }
  updateRealtimeUI();
}
function updateRealtimeUI() {
  if (!dom.btnTranslate) return;
  const active = rt.active;
  dom.btnTranslate.classList.toggle('active', active);
  dom.btnTranslate.innerHTML = '<span class="trans-glyph">译</span><span>' + (active ? '实时翻译中' : '实时翻译') + '</span>';
  dom.btnTranslate.title = active ? '实时语音翻译已开启，点击关闭（快捷键 T）' : '开启实时语音翻译（快捷键 T）';
  dom.rtSwitch.setAttribute('aria-checked', active ? 'true' : 'false');
  dom.rtSwitch.title = active ? '关闭实时翻译' : '开启实时翻译';
  const showBadge = active && playerState !== 'idle' && playerState !== 'error';
  dom.rtBadge.classList.toggle('show', showBadge);
  updateRtBadgeText();
  const statusMap = { idle: '未开启', listening: '聆听中', recognizing: '识别中…', translating: '翻译中…', error: '出错，重试中' };
  dom.rtStatus.textContent = active ? (statusMap[rt.status] || '聆听中') : '未开启';
  dom.rtStatus.className = 'rt-status' + (active && rt.status !== 'idle' ? ' ' + rt.status : '');
  const target = settings.targetLanguage || '简体中文';
  dom.rtHint.textContent = `目标：${target} · 分段 ${Number(settings.chunkSeconds) || 6} 秒`;
  dom.rtSwitch.setAttribute('aria-checked', active ? 'true' : 'false');
}
function rtEmptyHTML() {
  const target = esc(settings.targetLanguage || '简体中文');
  const chunk = Number(settings.chunkSeconds) || 6;
  if (rt.active) {
    return `<div class="rt-empty"><span class="ic">${ICON_SVG.sparkles}</span><span>正在聆听视频声音：每 ${chunk} 秒切一段自动识别，再翻译成${target}。第一句通常需要几秒钟，请稍候…</span></div>`;
  }
  let tip = `打开视频后，点击播放器右下角「译」或这里的开关，就能实时识别解说并翻译成${target}。`;
  if (!hasFullPipeline()) tip += ' 请先在「设置 → AI 接口」填写翻译与语音识别接口。';
  return `<div class="rt-empty"><span class="ic">${ICON_SVG.sparkles}</span><span>${tip}</span></div>`;
}
function renderRtLog() {
  if (!dom.rtLog) return;
  if (!rt.segments.length) { dom.rtLog.innerHTML = rtEmptyHTML(); return; }
  let html = '';
  for (const seg of rt.segments) {
    if (seg.system) { html += `<div class="log-item"><div class="log-err">${esc(seg.error || '请求失败')}</div></div>`; continue; }
    let tr;
    if (seg.trans) tr = `<div class="log-trans">${esc(seg.trans)}</div>`;
    else if (seg.status === 'error') tr = `<div class="log-err">${esc(seg.error || '翻译失败')}</div>`;
    else tr = '<div class="log-pending">翻译中…</div>';
    html += `<div class="log-item"><div class="log-orig">${esc(seg.orig)}</div>${tr}</div>`;
  }
  dom.rtLog.innerHTML = html;
  dom.rtLog.scrollTop = dom.rtLog.scrollHeight;
}

function startRealtime({ persist = true, silent = false } = {}) {
  if (rt.active && !rt.demo) return true;
  if (!currentChannel) { toast('请先选择一个频道或打开视频，再开启实时翻译', 'info', 2600); return false; }
  if (!hasAiConfig()) { toast('请先在「设置 → AI 接口」配置翻译模型', 'error', 3000); openSettings('ai'); return false; }
  if (!hasAsrConfig()) { toast('请先配置语音识别接口（可复用上面的翻译接口）', 'error', 3000); openSettings('ai'); return false; }
  ensureAudioGraph();
  resumeAudio();
  if (!audio.ctx) { toast('音频采集初始化失败，无法开启实时翻译', 'error', 3000); return false; }
  rt.active = true;
  rt.demo = false;
  rt.status = 'listening';
  rt.lastError = '';
  rt.queue = [];
  rt.segments = [];
  rt.currentJob = null;
  segmentSeq = 0;
  captureBuffer = [];
  clearTimeout(rt.errorTimer);
  if (persist) { settings.realtimeEnabled = true; queuePatch({ settings: { realtimeEnabled: true } }, 100); }
  updateRealtimeUI();
  renderRtLog();
  renderCaptionLayer();
  syncSubtitleAuto();
  if (!silent) toast('实时翻译已开启：正在聆听音频并按段翻译', 'success', 1900);
  return true;
}
function stopRealtime({ persist = true, silent = false } = {}) {
  const wasActive = rt.active;
  rt.active = false;
  rt.demo = false;
  rt.status = 'idle';
  rt.lastError = '';
  rt.queue = [];
  rt.segments = [];
  rt.currentJob = null;
  captureBuffer = [];
  clearTimeout(rt.errorTimer);
  rt.errorTimer = null;
  if (persist) {
    if (settings.realtimeEnabled) { settings.realtimeEnabled = false; queuePatch({ settings: { realtimeEnabled: false } }, 100); }
  }
  updateRealtimeUI();
  renderRtLog();
  renderCaptionLayer();
  if (!silent && wasActive) toast('实时翻译已关闭', 'info', 1400);
}
function toggleRealtime() {
  if (rt.active) stopRealtime(); else startRealtime();
}

// ---------------------------------------------------------------------------
// 顶栏 AI 状态 / 卡片
// ---------------------------------------------------------------------------
function renderAiPill() {
  if (!dom.aiPill) return;
  const full = hasFullPipeline();
  const ai = hasAiConfig();
  dom.aiPill.classList.toggle('ready', full);
  dom.aiPill.classList.toggle('warn', !full && ai);
  if (full) dom.aiPillText.textContent = 'AI 已就绪 · ' + (settings.translateModel || '已配置');
  else if (ai) dom.aiPillText.textContent = '翻译已就绪 · 语音识别未完成';
  else dom.aiPillText.textContent = 'AI 未配置';
  dom.aiPill.title = full ? '翻译与语音识别接口已配置，可以开启实时翻译' : '点击配置 AI 翻译 / 语音识别接口';
}
function renderAiCard() {
  if (!dom.aiCardBody) return;
  const ai = hasAiConfig();
  const asr = hasAsrConfig();
  const asrBase = settings.asrReuse ? settings.aiBaseUrl : (settings.asrBaseUrl || settings.aiBaseUrl);
  const rows = [
    ['翻译模型', ai ? (settings.translateModel || '已配置') : '未配置', ai],
    ['语音识别', asr ? (settings.asrReuse ? '复用翻译接口 · ' + settings.asrModel : (settings.asrModel || '已配置')) : '未配置', asr],
    ['目标语言', settings.targetLanguage || '简体中文', true]
  ];
  let html = rows.map(([k, v, ok]) => `<div class="ai-row"><span class="k">${esc(k)}</span><span class="v ${ok ? 'ok' : 'bad'}" title="${esc(v)}">${esc(v)}</span></div>`).join('');
  const btnText = !ai ? '去配置 AI 接口' : (!asr ? '补全语音识别配置' : '管理 AI 与翻译设置');
  html += `<button class="ai-setup-btn" id="aiSetupBtn">${esc(btnText)}</button>`;
  dom.aiCardBody.innerHTML = html;
  const b = $('aiSetupBtn');
  if (b) b.addEventListener('click', () => openSettings(!ai || !asr ? 'ai' : 'realtime'));
}

function applySettingsRuntime(prev) {
  document.documentElement.style.setProperty('--caption-size', (Number(settings.captionSize) || 24) + 'px');
  if (prev) {
    const aiChanged = ['aiBaseUrl', 'aiApiKey', 'translateModel', 'targetLanguage', 'asrReuse', 'asrBaseUrl', 'asrApiKey', 'asrModel'].some((k) => String(prev[k] ?? '') !== String(settings[k] ?? ''));
    if (aiChanged) transCache.clear();
    if (prev.targetLanguage !== settings.targetLanguage) {
      if (rt.active && !rt.demo) { rt.segments = []; renderRtLog(); }
      if (activeSub && activeSub.orig) { activeSub.trans = ''; activeSub.pending = false; activateSubtitleText(activeSub.orig); }
    }
    if (prev.chunkSeconds !== settings.chunkSeconds) captureBuffer = [];
  }
  renderAiPill();
  renderAiCard();
  renderRtHint();
  updateRealtimeUI();
  renderRtLog();
  renderCaptionLayer();
  syncSubtitleAuto();
  reEvalActiveSubtitle();
  if (rt.active && !rt.demo && !hasFullPipeline()) {
    stopRealtime({ persist: false, silent: true });
    toast('AI 接口配置不完整，实时翻译已暂停', 'error', 2600);
  }
  if (!rt.active && !rt.demo && settings.realtimeEnabled && hasFullPipeline() && playerState === 'playing' && currentChannel) {
    startRealtime({ persist: false, silent: true });
  }
}
function renderRtHint() {
  if (dom.rtHint) dom.rtHint.textContent = `目标：${settings.targetLanguage || '简体中文'} · 分段 ${Number(settings.chunkSeconds) || 6} 秒`;
}

// ---------------------------------------------------------------------------
// 设置弹窗
// ---------------------------------------------------------------------------
const AI_PRESETS = [
  { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', translateModel: 'gpt-4o-mini', asrReuse: true, asrModel: 'whisper-1', note: '' },
  { id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', translateModel: 'deepseek-chat', asrReuse: false, asrModel: 'whisper-1', note: 'DeepSeek 适合字幕与文本翻译；语音识别需另填兼容 Whisper 的接口。' },
  { id: 'qwen', name: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', translateModel: 'qwen-plus', asrReuse: false, asrBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', asrModel: 'qwen-audio-asr', note: '翻译走 OpenAI 兼容模式；语音识别模型需使用支持 /audio/transcriptions 的模型（以服务商控制台为准）。' },
  { id: 'kimi', name: 'Kimi', baseUrl: 'https://api.moonshot.cn/v1', translateModel: 'moonshot-v1-8k', asrReuse: false, asrModel: 'whisper-1', note: 'Kimi 用于字幕与文本翻译；实时语音识别需另配 Whisper 兼容接口。' },
  { id: 'siliconflow', name: '硅基流动', baseUrl: 'https://api.siliconflow.cn/v1', translateModel: 'Qwen/Qwen2.5-7B-Instruct', asrReuse: true, asrModel: 'FunAudioLLM/SenseVoiceSmall', note: '语音识别默认填 SenseVoiceSmall，如提示模型不存在请改为 whisper-1 或服务商当前支持的语音模型。' },
  { id: 'groq', name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', translateModel: 'llama-3.3-70b-versatile', asrReuse: true, asrModel: 'whisper-large-v3-turbo', note: '' },
  { id: 'ollama', name: 'Ollama 本地', baseUrl: 'http://127.0.0.1:11434/v1', translateModel: 'qwen2.5:7b', asrReuse: false, asrBaseUrl: '', asrModel: 'whisper-1', note: '本地 Ollama 不需要 API Key；若需实时语音识别，可另配本地 faster-whisper 等 OpenAI 兼容转写服务。' },
  { id: 'custom', name: '自定义', baseUrl: '', translateModel: '', asrReuse: true, asrModel: 'whisper-1', note: '适用于 one-api / new-api / LiteLLM 等任意 OpenAI 兼容网关。' }
];
const ASR_LANGS = [['auto', '自动检测'], ['zh', '中文'], ['en', '英语'], ['es', '西班牙语'], ['pt', '葡萄牙语'], ['fr', '法语'], ['de', '德语'], ['it', '意大利语'], ['ja', '日语'], ['ko', '韩语'], ['ar', '阿拉伯语'], ['ru', '俄语'], ['nl', '荷兰语'], ['tr', '土耳其语'], ['id', '印尼语']];
const CHUNK_OPTIONS = [4, 5, 6, 8, 10, 12];

function settingsModalHTML() {
  const tabs = [['ai', 'AI 接口'], ['realtime', '实时翻译'], ['about', '关于与数据']];
  return `<div class="modal-backdrop" id="settingsModal"><div class="modal" role="dialog" aria-modal="true" aria-label="设置">
    <div class="modal-head"><div><div class="modal-kicker">Worldie</div><h2>设置</h2></div><button class="icon-btn modal-close" id="settingsClose" title="关闭">${ic('close')}</button></div>
    <div class="settings-tabs">${tabs.map(([id, label]) => `<button class="stab ${settingsTab === id ? 'active' : ''}" data-tab="${id}">${label}</button>`).join('')}</div>
    <div class="modal-body" id="settingsBody"></div>
    <div class="modal-foot"><span class="foot-hint">API Key 只保存在本机（优先使用系统钥匙串加密），不会上传到其他服务器</span><div><button class="btn btn-ghost" id="settingsCancel">取消</button><button class="btn btn-primary" id="settingsSave">保存设置</button></div></div>
  </div></div>`;
}
function openSettings(tab = 'ai') {
  settingsDraft = { ...settings };
  settingsTab = tab === 'realtime' || tab === 'about' ? tab : 'ai';
  dom.modalRoot.innerHTML = settingsModalHTML();
  settingsModalEl = $('settingsModal');
  bindSettingsModal();
  renderSettingsBody();
}
function closeSettingsModal() {
  dom.modalRoot.innerHTML = '';
  settingsModalEl = null;
  settingsDraft = null;
}
function renderSettingsBody() {
  const body = $('settingsBody');
  if (!body) return;
  body.innerHTML = settingsTab === 'ai' ? aiTabHTML() : settingsTab === 'realtime' ? realtimeTabHTML() : aboutTabHTML();
  body.scrollTop = 0;
  bindSettingsBody();
}
function collectSettingsDraft() {
  if (!settingsDraft) return;
  const g = (id) => document.getElementById(id);
  if (settingsTab === 'ai') {
    if (!g('fAiBase')) return;
    settingsDraft.aiBaseUrl = g('fAiBase').value.trim();
    settingsDraft.aiApiKey = g('fAiKey').value.trim();
    settingsDraft.translateModel = g('fTransModel').value.trim();
    settingsDraft.asrReuse = g('fAsrReuse').checked;
    settingsDraft.asrModel = g('fAsrModel').value.trim();
    settingsDraft.asrLanguage = g('fAsrLang').value;
    settingsDraft.asrPrompt = g('fAsrPrompt').value.trim();
    if (g('fAsrBase')) settingsDraft.asrBaseUrl = g('fAsrBase').value.trim();
    if (g('fAsrKey')) settingsDraft.asrApiKey = g('fAsrKey').value.trim();
  } else if (settingsTab === 'realtime') {
    if (!g('fTargetLang')) return;
    settingsDraft.targetLanguage = g('fTargetLang').value.trim() || '简体中文';
    settingsDraft.chunkSeconds = parseInt(g('fChunk').value, 10) || 6;
    settingsDraft.translateSubtitles = g('fTransSub').checked;
    settingsDraft.skipSilence = g('fSkipSilence').checked;
    settingsDraft.showOriginal = g('fShowOrig').checked;
    settingsDraft.captionSize = parseInt(g('fCaptionSize').value, 10) || 24;
  }
}
function aiTabHTML() {
  const d = settingsDraft;
  const ai = hasAiConfigFrom(d);
  const note = (AI_PRESETS.find((p) => p.id === d.aiPreset) || {}).note || '';
  const langList = ASR_LANGS.slice();
  if (!langList.some(([v]) => v === d.asrLanguage)) langList.push([d.asrLanguage, d.asrLanguage]);
  return `
  <div class="form-section">
    <div class="sec-head"><h3>翻译模型</h3><p>OpenAI 兼容接口（/chat/completions），用于字幕和语音翻译；点预设可快速填好地址与默认模型。</p></div>
    <div class="preset-row" id="presetRow">${AI_PRESETS.map((p) => `<button type="button" class="preset-chip ${d.aiPreset === p.id ? 'active' : ''}" data-preset="${p.id}">${esc(p.name)}</button>`).join('')}</div>
    <div class="preset-note ${note ? 'show' : ''}">${esc(note)}</div>
    <div class="field-grid">
      <label class="field"><span>接口地址 Base URL</span><input id="fAiBase" value="${esc(d.aiBaseUrl || '')}" placeholder="https://api.openai.com/v1" autocomplete="off" spellcheck="false"></label>
      <label class="field"><span>API Key</span><div class="input-group"><input id="fAiKey" type="password" value="${esc(d.aiApiKey || '')}" placeholder="sk-..." autocomplete="off" spellcheck="false"><button type="button" class="input-eye" id="toggleAiKey">显示</button></div></label>
      <label class="field full"><span>翻译模型</span><input id="fTransModel" value="${esc(d.translateModel || '')}" placeholder="gpt-4o-mini" autocomplete="off" spellcheck="false"></label>
    </div>
    <div class="field-help">${ai ? '当前翻译接口配置完整。' : '本地地址（localhost / 127.0.0.1）可以不填 API Key；其他地址请填写 Key。'}</div>
    <div class="test-row"><button type="button" class="btn btn-soft" id="btnTestAi">测试翻译接口</button><span class="test-result" id="testAiResult"></span></div>
  </div>
  <div class="form-section">
    <div class="sec-head"><h3>语音识别</h3><p>Whisper 兼容接口（/audio/transcriptions），把解说音频转写为文字后再交给翻译模型。</p></div>
    <label class="check-row"><input type="checkbox" id="fAsrReuse" ${d.asrReuse ? 'checked' : ''}><span>复用上面的接口地址和 API Key（推荐 OpenAI / Groq / 硅基流动）</span></label>
    <div id="asrExtra" class="${d.asrReuse ? 'hidden' : ''}">
      <div class="field-grid">
        <label class="field"><span>语音识别 Base URL</span><input id="fAsrBase" value="${esc(d.asrBaseUrl || '')}" placeholder="https://api.openai.com/v1" autocomplete="off" spellcheck="false"></label>
        <label class="field"><span>语音识别 API Key</span><div class="input-group"><input id="fAsrKey" type="password" value="${esc(d.asrApiKey || '')}" placeholder="sk-..." autocomplete="off" spellcheck="false"><button type="button" class="input-eye" id="toggleAsrKey">显示</button></div></label>
      </div>
    </div>
    <div class="field-help" id="asrReuseHint">${d.asrReuse ? '将复用翻译接口的地址与 Key：' + esc(prettyHost(d.aiBaseUrl)) : '独立填写语音识别服务的地址与 Key。'}</div>
    <div class="field-grid">
      <label class="field"><span>语音识别模型</span><input id="fAsrModel" value="${esc(d.asrModel || '')}" placeholder="whisper-1" autocomplete="off" spellcheck="false"></label>
      <label class="field"><span>识别语言</span><select id="fAsrLang">${langList.map(([v, label]) => `<option value="${esc(v)}" ${d.asrLanguage === v ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>
    </div>
    <label class="field"><span>识别提示词（可选，帮助识别球员名、球队名与比分）</span><input id="fAsrPrompt" value="${esc(d.asrPrompt || '')}" placeholder="Live football / sports commentary..." autocomplete="off" spellcheck="false"></label>
    <div class="test-row"><button type="button" class="btn btn-soft" id="btnTestAsr">测试语音识别（发送 1 秒测试音）</button><span class="test-result" id="testAsrResult"></span></div>
  </div>`;
}
function hasAiConfigFrom(d) {
  const base = String(d.aiBaseUrl || '').trim();
  const model = String(d.translateModel || '').trim();
  const key = String(d.aiApiKey || '').trim();
  return !!(base && model && validHttpUrl(base) && (key || isLocalBaseUrl(base)));
}
function realtimeTabHTML() {
  const d = settingsDraft;
  const chunks = CHUNK_OPTIONS.slice();
  const curChunk = Number(d.chunkSeconds) || 6;
  if (!chunks.includes(curChunk)) chunks.push(curChunk);
  chunks.sort((a, b) => a - b);
  const size = Math.min(40, Math.max(16, Number(d.captionSize) || 24));
  return `
  <div class="form-section">
    <div class="sec-head"><h3>字幕与翻译</h3><p>控制实时语音翻译的分段节奏、目标语言与双语字幕显示方式。</p></div>
    <div class="field-grid">
      <label class="field"><span>目标语言</span><input id="fTargetLang" list="targetLangList" value="${esc(d.targetLanguage || '简体中文')}" placeholder="简体中文" autocomplete="off"><datalist id="targetLangList"><option value="简体中文"></option><option value="繁體中文"></option><option value="English"></option><option value="日本語"></option><option value="한국어"></option><option value="Español"></option><option value="Français"></option><option value="Deutsch"></option><option value="Português"></option><option value="Italiano"></option><option value="العربية"></option></datalist></label>
      <label class="field"><span>语音识别分段时长</span><select id="fChunk">${chunks.map((n) => `<option value="${n}" ${n === curChunk ? 'selected' : ''}>${n} 秒</option>`).join('')}</select></label>
    </div>
    <div class="field-help">分段越短，出字越快，但 API 请求次数更多；直播解说建议 5–6 秒。</div>
    <label class="check-row"><input type="checkbox" id="fTransSub" ${d.translateSubtitles ? 'checked' : ''}><span>翻译内嵌字幕：直播流带有 WebVTT / 内嵌字幕轨时，自动翻译字幕并显示在画面上</span></label>
    <label class="check-row"><input type="checkbox" id="fSkipSilence" ${d.skipSilence ? 'checked' : ''}><span>跳过静音片段：没有解说的安静片段不发送识别，节省 API 调用</span></label>
    <label class="check-row"><input type="checkbox" id="fShowOrig" ${d.showOriginal ? 'checked' : ''}><span>双语字幕：字幕浮层同时显示原文和译文</span></label>
  </div>
  <div class="form-section">
    <div class="sec-head"><h3>字幕样式预览</h3><p>字幕字号会立即应用到播放器浮层。</p></div>
    <div class="caption-preview">
      <div class="range-row"><span>字号</span><input type="range" id="fCaptionSize" min="16" max="40" step="1" value="${size}"><span class="val" id="capSizeVal">${size}px</span></div>
      <div class="preview-stage"><div class="caption-card"><div class="cap-orig">What a goal by Real Madrid!</div><div class="cap-trans" id="previewTrans" style="font-size:${size}px">皇家马德里进球了，太精彩了！</div></div></div>
    </div>
  </div>
  <div class="form-section">
    <div class="sec-head"><h3>实时翻译是怎么工作的？</h3></div>
    <ul class="tips-list">
      <li>播放视频时点播放器里的 <strong>「译」</strong> 或本页开关（快捷键 <strong>T</strong>）。应用会从播放器内部截取音频，每 ${curChunk} 秒打包成一段发送给<strong>语音识别接口</strong>。</li>
      <li>识别出的文字会发送给<strong>翻译模型</strong>翻译成目标语言，显示在画面字幕和下方“实时翻译”卡片里。</li>
      <li>延迟通常在 <strong>3–8 秒</strong>，取决于接口速度；只调整音量或静音不会影响采集。</li>
      <li>需要同时配置<strong>翻译模型</strong>和<strong>语音识别</strong>；未配置时会自动打开设置。</li>
    </ul>
  </div>`;
}
function aboutTabHTML() {
  const refreshable = builtins.filter((b) => b.refreshable).length;
  return `
  <div class="form-section">
    <div class="sec-head"><h3>关于 Worldie</h3><p>为 ${appInfo.platform === 'win32' ? 'Windows' : 'Mac'} 打造的直播 / 本地视频播放器，内置足球、体育与中文电视频道，并支持实时语音与字幕翻译。</p></div>
    <div class="about-grid">
      <span class="k">应用版本</span><span class="v">v${esc(appInfo.version || '1.0.0')}</span>
      <span class="k">数据目录</span><span class="v">${esc(appInfo.dataDir || '—')}</span>
      <span class="k">内置视频源</span><span class="v">${builtins.length} 个（其中 ${refreshable} 个支持在线刷新）</span>
      <span class="k">自定义视频源</span><span class="v">${customSources.length} 个 · 收藏 ${favorites.length} 个频道</span>
      <span class="k">播放内核</span><span class="v">hls.js ${esc(window.Hls?.version || '1.7.x')} + Chromium 原生播放</span>
      <span class="k">运行环境</span><span class="v">${appInfo.packaged ? '已打包应用' : '开发模式'} · ${esc(navigator.platform || 'Mac')}</span>
    </div>
  </div>
  <div class="form-section">
    <div class="sec-head"><h3>数据与缓存</h3><p>设置、收藏与自定义源保存在本机数据目录；播放列表缓存可由下面的按钮清除，不会删除你的设置和收藏。</p></div>
    <div class="about-actions">
      <button type="button" class="btn btn-ghost" id="btnOpenDataDir">${ic('folder')}打开数据目录</button>
      <button type="button" class="btn btn-ghost" id="btnClearCache">${ic('trash')}清除播放列表缓存</button>
    </div>
  </div>
  <div class="form-section">
    <div class="sec-head"><h3>视频源与版权说明</h3></div>
    <p class="about-p">内置的足球、体育与中文电视频道整理自 <strong>iptv-org</strong>（iptv-org.github.io）和 <strong>zbds.top</strong> 等公开可访问的 IPTV 列表，并做过可用性筛选；公开直播源随时可能失效、限地区或调整地址，可在对应视频源旁点击刷新，或到设置里清空缓存。</p>
    <p class="about-p">所有视频内容均来自第三方公开链接，本应用不存储、不转播任何受版权保护的频道；请只在所在地区法律允许的范围内观看，并尊重版权方的授权要求。</p>
    <div class="about-actions">
      <button type="button" class="btn btn-ghost" id="btnLinkIptvOrg">${ic('link')}iptv-org</button>
      <button type="button" class="btn btn-ghost" id="btnLinkZbds">${ic('link')}zbds.top</button>
    </div>
  </div>`;
}
function bindSettingsModal() {
  const root = settingsModalEl;
  if (!root) return;
  root.addEventListener('click', (e) => {
    if (e.target === root) { closeSettingsModal(); return; }
    if (e.target.closest('#settingsClose') || e.target.closest('#settingsCancel')) { closeSettingsModal(); return; }
    const tab = e.target.closest('.stab');
    if (tab && tab.dataset.tab) {
      if (tab.dataset.tab === settingsTab) return;
      collectSettingsDraft();
      settingsTab = tab.dataset.tab;
      root.querySelectorAll('.stab').forEach((b) => b.classList.toggle('active', b.dataset.tab === settingsTab));
      renderSettingsBody();
      return;
    }
    if (e.target.closest('#settingsSave')) { saveSettingsFromModal(); }
  });
}
function bindSettingsBody() {
  const body = $('settingsBody');
  if (!body) return;
  if (settingsTab === 'ai') {
    body.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        collectSettingsDraft();
        const p = AI_PRESETS.find((x) => x.id === chip.dataset.preset);
        if (!p) return;
        settingsDraft.aiPreset = p.id;
        if (p.id !== 'custom') {
          settingsDraft.aiBaseUrl = p.baseUrl;
          settingsDraft.translateModel = p.translateModel;
          settingsDraft.asrReuse = p.asrReuse;
          settingsDraft.asrModel = p.asrModel;
          settingsDraft.asrBaseUrl = p.asrBaseUrl || '';
        }
        renderSettingsBody();
      });
    });
    const eyeAi = $('toggleAiKey');
    if (eyeAi) eyeAi.addEventListener('click', () => {
      const inp = $('fAiKey');
      inp.type = inp.type === 'password' ? 'text' : 'password';
      eyeAi.textContent = inp.type === 'password' ? '显示' : '隐藏';
    });
    const eyeAsr = $('toggleAsrKey');
    if (eyeAsr) eyeAsr.addEventListener('click', () => {
      const inp = $('fAsrKey');
      inp.type = inp.type === 'password' ? 'text' : 'password';
      eyeAsr.textContent = inp.type === 'password' ? '显示' : '隐藏';
    });
    const reuse = $('fAsrReuse');
    if (reuse) reuse.addEventListener('change', () => {
      collectSettingsDraft();
      settingsDraft.asrReuse = reuse.checked;
      renderSettingsBody();
    });
    const btnTestAi = $('btnTestAi');
    if (btnTestAi) btnTestAi.addEventListener('click', async () => {
      collectSettingsDraft();
      const result = $('testAiResult');
      btnTestAi.disabled = true;
      if (result) { result.className = 'test-result'; result.textContent = '正在测试翻译接口…'; }
      let res;
      try { res = await api.testTranslation(settingsDraft); }
      catch (err) { res = { ok: false, error: err?.message || String(err) }; }
      btnTestAi.disabled = false;
      if (!result || !result.isConnected) return;
      if (res && res.ok) { result.className = 'test-result ok'; result.textContent = `✓ 连接成功（${res.latency != null ? res.latency + 'ms' : '已响应'}）：${String(res.text || '').slice(0, 90)}`; }
      else { result.className = 'test-result err'; result.textContent = '✗ ' + (res?.error || '测试失败'); }
    });
    const btnTestAsr = $('btnTestAsr');
    if (btnTestAsr) btnTestAsr.addEventListener('click', async () => {
      collectSettingsDraft();
      const result = $('testAsrResult');
      btnTestAsr.disabled = true;
      if (result) { result.className = 'test-result'; result.textContent = '正在上传测试音并等待识别…'; }
      let res;
      try { res = await api.testAsr(settingsDraft); }
      catch (err) { res = { ok: false, error: err?.message || String(err) }; }
      btnTestAsr.disabled = false;
      if (!result || !result.isConnected) return;
      if (res && res.ok) { result.className = 'test-result ok'; result.textContent = `✓ 连接成功（${res.latency != null ? res.latency + 'ms' : '已响应'}）：${String(res.text || '').slice(0, 80)}`; }
      else { result.className = 'test-result err'; result.textContent = '✗ ' + (res?.error || '测试失败'); }
    });
  } else if (settingsTab === 'realtime') {
    const range = $('fCaptionSize');
    const val = $('capSizeVal');
    const prev = $('previewTrans');
    if (range) range.addEventListener('input', () => {
      const v = Math.min(40, Math.max(16, parseInt(range.value, 10) || 24));
      if (val) val.textContent = v + 'px';
      if (prev) prev.style.fontSize = v + 'px';
    });
  } else if (settingsTab === 'about') {
    const g = (id) => document.getElementById(id);
    if (g('btnOpenDataDir')) g('btnOpenDataDir').addEventListener('click', async () => {
      const res = await api.openDataDir();
      if (res && res.ok === false) toast('打开数据目录失败：' + (res.error || ''), 'error');
    });
    if (g('btnClearCache')) g('btnClearCache').addEventListener('click', async () => {
      const res = await api.clearCache();
      if (res && res.ok) {
        for (const [id, rec] of [...playlistCache]) if (rec && rec.origin === 'cache' && id !== FAVORITES_ID) playlistCache.delete(id);
        toast(`已清除 ${res.removed || 0} 个播放列表缓存文件`, 'success', 2400);
      } else toast('清除缓存失败：' + (res?.error || ''), 'error');
    });
    if (g('btnLinkIptvOrg')) g('btnLinkIptvOrg').addEventListener('click', () => api.openExternal('https://iptv-org.github.io/'));
    if (g('btnLinkZbds')) g('btnLinkZbds').addEventListener('click', () => api.openExternal('https://live.zbds.top/'));
  }
}
async function saveSettingsFromModal() {
  collectSettingsDraft();
  if (!settingsDraft) return;
  const prev = { ...settings };
  const next = { ...settings, ...settingsDraft };
  next.aiBaseUrl = String(next.aiBaseUrl || '').trim();
  next.aiApiKey = String(next.aiApiKey || '').trim();
  next.translateModel = String(next.translateModel || '').trim();
  next.asrBaseUrl = String(next.asrBaseUrl || '').trim();
  next.asrApiKey = String(next.asrApiKey || '').trim();
  next.asrModel = String(next.asrModel || '').trim();
  next.asrPrompt = String(next.asrPrompt || '').trim();
  next.asrReuse = !!next.asrReuse;
  next.targetLanguage = String(next.targetLanguage || '简体中文').trim() || '简体中文';
  next.chunkSeconds = Math.min(12, Math.max(4, parseInt(next.chunkSeconds, 10) || 6));
  next.captionSize = Math.min(40, Math.max(16, parseInt(next.captionSize, 10) || 24));
  next.translateSubtitles = !!next.translateSubtitles;
  next.skipSilence = !!next.skipSilence;
  next.showOriginal = !!next.showOriginal;
  if (next.aiBaseUrl && !validHttpUrl(next.aiBaseUrl)) { toast('翻译接口地址格式不正确，应以 http:// 或 https:// 开头', 'error', 3000); return; }
  if (next.asrBaseUrl && !validHttpUrl(next.asrBaseUrl)) { toast('语音识别接口地址格式不正确', 'error', 3000); return; }
  await flushPatch();
  let res;
  try { res = await api.updateState({ settings: next }); }
  catch (err) { res = { ok: false, error: err?.message || String(err) }; }
  if (!res || !res.ok) { toast('保存设置失败：' + (res?.error || '未知错误'), 'error', 3200); return; }
  settings = next;
  applySettingsRuntime(prev);
  closeSettingsModal();
  toast('设置已保存', 'success', 1500);
}

// ---------------------------------------------------------------------------
// 添加视频源 / 直接播放弹窗
// ---------------------------------------------------------------------------
function addModalHTML() {
  return `<div class="modal-backdrop" id="addModal"><div class="modal add-modal" role="dialog" aria-modal="true" aria-label="添加内容">
    <div class="modal-head"><div><div class="modal-kicker">扩展频道</div><h2>添加内容</h2></div><button class="icon-btn modal-close" id="addClose" title="关闭">${ic('close')}</button></div>
    <div class="settings-tabs"><button class="stab ${addState.tab === 'playlist' ? 'active' : ''}" data-addtab="playlist">M3U 视频源</button><button class="stab ${addState.tab === 'direct' ? 'active' : ''}" data-addtab="direct">直接播放链接</button></div>
    <div class="modal-body" id="addBody"></div>
    <div class="modal-foot"><span class="foot-hint">视频源仅保存在本机；请只添加你有权访问的公开合法源</span><div><button class="btn btn-ghost" id="addCancel">取消</button><button class="btn btn-primary" id="addConfirm">${addState.tab === 'playlist' ? '添加视频源' : '立即播放'}</button></div></div>
  </div></div>`;
}
function openAddModal(tab = 'playlist') {
  addState = { tab: tab === 'direct' ? 'direct' : 'playlist', pickedFile: null };
  addDraft = { name: '', url: '', text: '', directUrl: '', directName: '' };
  dom.modalRoot.innerHTML = addModalHTML();
  addModalEl = $('addModal');
  addModalEl.addEventListener('click', (e) => {
    if (e.target === addModalEl) { closeModals(); return; }
    if (e.target.closest('#addClose') || e.target.closest('#addCancel')) { closeModals(); return; }
    const tabBtn = e.target.closest('.stab');
    if (tabBtn && tabBtn.dataset.addtab) {
      if (tabBtn.dataset.addtab === addState.tab) return;
      collectAddDraft();
      addState.tab = tabBtn.dataset.addtab === 'direct' ? 'direct' : 'playlist';
      addModalEl.querySelectorAll('.stab').forEach((b) => b.classList.toggle('active', b.dataset.addtab === addState.tab));
      const confirmBtn = $('addConfirm');
      if (confirmBtn) confirmBtn.textContent = addState.tab === 'playlist' ? '添加视频源' : '立即播放';
      renderAddBody();
      return;
    }
    if (e.target.closest('#addConfirm')) { confirmAdd(); }
  });
  renderAddBody();
}
function collectAddDraft() {
  if (!addDraft) return;
  const g = (id) => document.getElementById(id);
  if (addState.tab === 'playlist') {
    if (g('addName')) addDraft.name = g('addName').value.trim();
    if (g('addUrl')) addDraft.url = g('addUrl').value.trim();
    if (g('addText')) addDraft.text = g('addText').value;
  } else {
    if (g('directUrl')) addDraft.directUrl = g('directUrl').value.trim();
    if (g('directName')) addDraft.directName = g('directName').value.trim();
  }
}
function renderAddBody() {
  const body = $('addBody');
  if (!body) return;
  if (addState.tab === 'playlist') {
    const fileName = addState.pickedFile ? `${addState.pickedFile.name}` : '未选择文件';
    body.innerHTML = `<div class="form-section">
        <div class="sec-head"><h3>添加到我的视频源</h3><p>支持 M3U / M3U8 播放列表。可以直接填订阅地址、选择本地 .m3u 文件，或粘贴列表文本。</p></div>
        <label class="field"><span>源名称（可选）</span><input id="addName" value="${esc(addDraft.name || '')}" placeholder="例如：我的足球源 / 朋友分享的列表" autocomplete="off"></label>
        <label class="field"><span>订阅地址（M3U / M3U8 播放列表 URL）</span><input id="addUrl" value="${esc(addDraft.url || '')}" placeholder="https://example.com/playlist.m3u" autocomplete="off" spellcheck="false"></label>
        <div class="divider"><span>或者</span></div>
        <div class="add-alt-row"><button type="button" class="btn btn-soft" id="addPickFile">${ic('folder')}选择本地 .m3u 文件</button><span class="file-name" id="addFileName">${esc(fileName)}</span></div>
        <details class="paste-details" ${addDraft.text ? 'open' : ''}><summary>粘贴 M3U 文本</summary><textarea id="addText" rows="5" spellcheck="false" placeholder="#EXTM3U&#10;#EXTINF:-1 tvg-logo=&quot;https://...&quot; group-title=&quot;足球&quot;,示例频道&#10;https://example.com/live.m3u8">${esc(addDraft.text || '')}</textarea></details>
        <div class="form-error" id="addError"></div>
      </div>`;
    body.scrollTop = 0;
    const pick = $('addPickFile');
    if (pick) pick.addEventListener('click', async () => {
      try {
        const res = await api.pickPlaylistFile();
        if (!res || res.canceled) return;
        if (!res.ok) { showAddError('无法读取文件：' + (res.error || '未知错误')); return; }
        addState.pickedFile = res;
        const fn = $('addFileName'); if (fn) fn.textContent = res.name;
        const nameInp = $('addName');
        if (nameInp && !nameInp.value.trim()) { nameInp.value = stripExt(res.name) || '本地播放列表'; addDraft.name = nameInp.value; }
        showAddError('');
      } catch (err) { showAddError('选择文件失败：' + err.message); }
    });
  } else {
    body.innerHTML = `<div class="form-section">
        <div class="sec-head"><h3>直接播放一个地址</h3><p>不会保存到视频源列表。支持 HLS（.m3u8）以及 mp4 / webm / mov 等可直接播放的链接。</p></div>
        <label class="field"><span>视频 / 直播流地址</span><input id="directUrl" value="${esc(addDraft.directUrl || '')}" placeholder="https://example.com/live/master.m3u8 或 https://example.com/video.mp4" autocomplete="off" spellcheck="false"></label>
        <label class="field"><span>显示名称（可选）</span><input id="directName" value="${esc(addDraft.directName || '')}" placeholder="例如：冠军杯决赛直播" autocomplete="off"></label>
        <div class="form-error" id="addError"></div>
      </div>`;
    body.scrollTop = 0;
    setTimeout(() => { const inp = $('directUrl'); if (inp) inp.focus(); }, 30);
  }
}
function showAddError(msg) {
  const el = $('addError');
  if (!el) return;
  el.textContent = msg || '';
  el.classList.toggle('show', !!msg);
}
async function confirmAdd() {
  collectAddDraft();
  showAddError('');
  if (addState.tab === 'playlist') {
    let source = null;
    const name = (addDraft.name || '').trim();
    const url = (addDraft.url || '').trim();
    const text = (addDraft.text || '').trim();
    if (addState.pickedFile) {
      const f = addState.pickedFile;
      const parsed = parseM3U(f.text || '', 'preview', 'preview');
      if (!parsed.length) { showAddError('这个文件里没有解析到有效频道，请确认它是标准的 M3U 播放列表。'); return; }
      source = { id: uid('src'), name: name || stripExt(f.name) || '本地播放列表', filePath: f.path, content: f.text, createdAt: Date.now() };
    } else if (text) {
      const parsed = parseM3U(text, 'preview', 'preview');
      if (!parsed.length) { showAddError('没有在文本里解析到有效频道（需要 #EXTINF 或 http 播放链接）。'); return; }
      source = { id: uid('src'), name: name || '粘贴的播放列表', content: text, createdAt: Date.now() };
    } else if (url) {
      if (!validHttpUrl(url)) { showAddError('订阅地址格式不正确，需要以 http:// 或 https:// 开头。'); return; }
      source = { id: uid('src'), name: name || deriveNameFromUrl(url) || '我的视频源', url, createdAt: Date.now() };
    } else {
      showAddError('请填写订阅地址、选择本地 M3U 文件，或粘贴 M3U 文本。');
      return;
    }
    await addCustomSource(source);
  } else {
    const url = (addDraft.directUrl || '').trim();
    if (!url) { showAddError('请填写要播放的视频或直播流地址。'); return; }
    let ok = validHttpUrl(url);
    if (!ok) { try { const p = new URL(url); ok = ['file:', 'blob:'].includes(p.protocol); } catch { ok = false; } }
    if (!ok) { showAddError('地址格式不正确，需要是 http(s):// 或 file:// 链接。'); return; }
    const name = addDraft.directName || deriveNameFromUrl(url) || '直连播放';
    closeModals();
    playTempUrl(url, name, '直连播放');
  }
}
async function addCustomSource(source) {
  const prevCustom = customSources;
  customSources = [source, ...customSources];
  let res;
  try { res = await api.updateState({ customSources }); }
  catch (err) { res = { ok: false, error: err?.message || String(err) }; }
  if (!res || !res.ok) {
    customSources = prevCustom;
    showAddError('保存视频源失败：' + (res?.error || '未知错误'));
    toast('保存视频源失败', 'error', 2600);
    return false;
  }
  closeModals();
  renderSourceNav();
  await selectSource(source.id);
  const rec = playlistCache.get(source.id);
  if (!rec || rec.error) {
    toast('已添加，但加载失败：' + (rec?.error || '未知错误'), 'error', 3800);
  } else {
    const n = rec.channels?.length || 0;
    if (n > 0) toast(`已添加「${source.name}」，共 ${n} 个频道`, 'success', 2400);
    else toast(`已添加「${source.name}」，但列表里没有解析到频道`, 'error', 3200);
  }
  return true;
}

function closeModals() {
  dom.modalRoot.innerHTML = '';
  settingsModalEl = null;
  settingsDraft = null;
  addModalEl = null;
  addState = null;
  addDraft = null;
  closeQualityMenu();
}

// ---------------------------------------------------------------------------
// 事件绑定
// ---------------------------------------------------------------------------
function bindTitlebar() {
  dom.btnOpenLocal.addEventListener('click', openLocalVideo);
  dom.btnAddSource.addEventListener('click', () => openAddModal('playlist'));
  dom.btnSettings.addEventListener('click', () => openSettings('ai'));
  dom.aiPill.addEventListener('click', () => openSettings(hasFullPipeline() ? 'realtime' : 'ai'));
}
function bindSidebar() {
  dom.sourceNav.addEventListener('click', (e) => {
    const del = e.target.closest('[data-del-source]');
    if (del) { e.stopPropagation(); deleteCustomSource(del.dataset.delSource); return; }
    const item = e.target.closest('.source-item');
    if (item && item.dataset.sourceId) selectSource(item.dataset.sourceId);
  });
  dom.groupChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    activeGroup = chip.dataset.group || 'all';
    visibleCount = PAGE_SIZE;
    renderGroupChips();
    renderChannelList();
    dom.channelList.scrollTop = 0;
  });
  dom.channelList.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]');
    if (action) {
      const act = action.dataset.action;
      if (act === 'retry-source') {
        const rec = playlistCache.get(currentSourceId);
        if (rec && rec.error) playlistCache.delete(currentSourceId);
        selectSource(currentSourceId);
      } else if (act === 'clear-filters') {
        activeGroup = 'all'; searchQuery = ''; dom.searchInput.value = ''; dom.searchClear.hidden = true; visibleCount = PAGE_SIZE;
        renderGroupChips(); renderChannelList();
      }
      return;
    }
    const favBtn = e.target.closest('.ch-fav');
    const item = e.target.closest('.channel-item');
    if (!item) return;
    const id = item.dataset.chId;
    if (favBtn) { e.stopPropagation(); toggleFavorite(id); return; }
    const ch = channelIndex.get(id);
    if (ch) playChannel(ch);
  });
  let scrollTick = false;
  dom.channelList.addEventListener('scroll', () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      scrollTick = false;
      if (!currentFilteredChannels || visibleCount >= currentFilteredChannels.length) return;
      if (dom.channelList.scrollTop + dom.channelList.clientHeight >= dom.channelList.scrollHeight - 150) loadMoreChannels();
    });
  });
  let searchTimer = null;
  dom.searchInput.addEventListener('input', () => {
    dom.searchClear.hidden = !dom.searchInput.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      searchQuery = dom.searchInput.value.trim();
      visibleCount = PAGE_SIZE;
      renderChannelList();
      dom.channelList.scrollTop = 0;
    }, 100);
  });
  dom.searchClear.addEventListener('click', () => {
    dom.searchInput.value = ''; searchQuery = ''; dom.searchClear.hidden = true; visibleCount = PAGE_SIZE;
    renderChannelList(); dom.searchInput.focus();
  });
  dom.btnRefreshSource.addEventListener('click', refreshCurrentSource);
}
function bindPlayer() {
  // 点击视频切换播放 / 双击全屏
  let clickTimer = null;
  dom.video.addEventListener('click', () => {
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => { togglePlay(); showControls(); }, 220);
  });
  dom.video.addEventListener('dblclick', () => {
    clearTimeout(clickTimer);
    toggleFullscreen();
  });
  dom.centerPlayEl.addEventListener('click', (e) => { e.stopPropagation(); togglePlay(); });
  dom.btnPlay.addEventListener('click', togglePlay);
  dom.btnRetry.addEventListener('click', retryCurrentPlayback);
  dom.btnErrorLocal.addEventListener('click', openLocalVideo);
  dom.btnMute.addEventListener('click', () => {
    if (settings.volume > 0.005) applyVolume(0); else applyVolume(lastVolume || 0.8);
  });
  dom.volumeSlider.addEventListener('input', () => { resumeAudio(); applyVolume(Number(dom.volumeSlider.value) / 100); });
  dom.btnFullscreen.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    setIcon(dom.btnFullscreen, document.fullscreenElement ? 'exitFullscreen' : 'fullscreen');
    dom.btnFullscreen.title = document.fullscreenElement ? '退出全屏（Esc）' : '全屏（F）';
  });
  // 控制条自动隐藏
  dom.playerShellEl.addEventListener('mousemove', () => { if (playerState === 'playing') showControls(); });
  dom.playerShellEl.addEventListener('mouseleave', () => {
    if (playerState === 'playing' && !qualityMenuOpen) { clearTimeout(controlsHideTimer); controlsHideTimer = setTimeout(() => { if (playerState === 'playing' && !qualityMenuOpen) dom.playerShellEl.classList.add('controls-hidden'); }, 900); }
  });
  dom.controls.addEventListener('pointerdown', () => { if (playerState === 'playing') showControls(); });
  // 清晰度菜单
  dom.btnQuality.addEventListener('click', (e) => {
    e.stopPropagation();
    if (qualityOptions.length <= 1) return;
    qualityMenuOpen = !qualityMenuOpen;
    dom.qualityMenu.hidden = !qualityMenuOpen;
    if (qualityMenuOpen) { clearTimeout(controlsHideTimer); dom.playerShellEl.classList.remove('controls-hidden'); renderQualityMenu(); }
    else showControls();
  });
  dom.qualityMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('.popup-item');
    if (!btn) return;
    e.stopPropagation();
    const idx = parseInt(btn.dataset.level, 10);
    selectedLevelIndex = isFinite(idx) ? idx : -1;
    if (hlsRef) { try { hlsRef.currentLevel = selectedLevelIndex; } catch (err) { console.warn(err); } }
    currentAutoLabel = '';
    closeQualityMenu();
    updateQualityLabel();
    showControls();
  });
  document.addEventListener('click', (e) => {
    if (qualityMenuOpen && !e.target.closest('.quality-wrap')) { closeQualityMenu(); showControls(); }
  });
  dom.btnCC.addEventListener('click', () => {
    if (!hlsSubtitleTracks.length) return;
    let next;
    if (!ccEnabled) next = 0;
    else next = (subtitleTrackIndex + 1 < hlsSubtitleTracks.length) ? subtitleTrackIndex + 1 : -1;
    selectSubtitleTrack(next, { manual: true });
    showControls();
  });
  dom.btnTranslate.addEventListener('click', () => { toggleRealtime(); showControls(); });
  dom.rtSwitch.addEventListener('click', toggleRealtime);
  dom.btnFavChannel.addEventListener('click', () => { if (currentChannel && !currentChannelTemp) toggleFavorite(currentChannel.id); });
  dom.btnCopyUrl.addEventListener('click', async () => {
    if (!currentChannel) return;
    const ok = await copyText(currentChannel.url);
    toast(ok ? '播放地址已复制到剪贴板' : '复制失败，请手动复制', ok ? 'success' : 'error', 1600);
  });
  // 进度条拖动
  const calcRatio = (e) => {
    const rect = dom.progressTrack.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
  };
  dom.progressTrack.addEventListener('pointerdown', (e) => {
    const dur = dom.video.duration;
    if (isLive || !isFinite(dur) || dur <= 0) return;
    e.preventDefault();
    draggingProgress = true;
    dragRatio = calcRatio(e);
    try { dom.progressTrack.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    updateProgressUI();
  });
  dom.progressTrack.addEventListener('pointermove', (e) => {
    if (!draggingProgress) return;
    dragRatio = calcRatio(e);
    updateProgressUI();
  });
  const endDrag = (e) => {
    if (!draggingProgress) return;
    draggingProgress = false;
    try { dom.video.currentTime = dragRatio * dom.video.duration; } catch { /* ignore */ }
    updateProgressUI();
  };
  dom.progressTrack.addEventListener('pointerup', endDrag);
  dom.progressTrack.addEventListener('pointercancel', () => { draggingProgress = false; updateProgressUI(); });

  // 视频元素事件
  dom.video.addEventListener('playing', () => {
    if (!currentChannel) return;
    hideBuffering();
    retryCount = 0;
    setPlayerState('playing');
    resumeAudio();
    showControls();
    updatePlayButtonUI();
    if (settings.realtimeEnabled && !rt.active && hasFullPipeline()) startRealtime({ persist: false, silent: true });
  });
  dom.video.addEventListener('waiting', () => {
    if (!currentChannel || playerState !== 'playing') return;
    clearTimeout(bufferTimer);
    bufferTimer = setTimeout(() => { if (currentChannel && !dom.video.paused && dom.video.readyState < 3) showBuffering('缓冲中…'); }, 320);
  });
  dom.video.addEventListener('canplay', () => { clearTimeout(bufferTimer); hideBuffering(); });
  dom.video.addEventListener('pause', () => {
    if (switchingMedia || Date.now() < ignorePauseUntil) return;
    if (!currentChannel || playerState === 'idle' || playerState === 'error') return;
    hideBuffering();
    cancelControlsHide();
    if (playerState !== 'paused') setPlayerState('paused');
    updatePlayButtonUI();
  });
  dom.video.addEventListener('ended', () => {
    if (!currentChannel) return;
    cancelControlsHide();
    setPlayerState('paused');
    updateProgressUI();
  });
  dom.video.addEventListener('timeupdate', () => { if (!draggingProgress) updateProgressUI(); });
  dom.video.addEventListener('progress', updateProgressUI);
  dom.video.addEventListener('durationchange', updateProgressUI);
  dom.video.addEventListener('loadedmetadata', () => { updateProgressUI(); updatePlayButtonUI(); });
  dom.video.addEventListener('error', () => {
    if (switchingMedia || !currentChannel) return;
    if (hlsRef) return; // HLS 错误由 hls.js 统一处理
    const err = dom.video.error;
    if (!err || err.code === 1) return;
    if (playerState === 'idle' || playerState === 'error') return;
    failPlayback('无法播放这个视频', mediaErrorMessage(err.code));
  });
}
function applyCardsCollapsed(next, opts = {}) {
  cardsCollapsed = !!next;
  if (dom.stage) dom.stage.classList.toggle('cards-collapsed', cardsCollapsed);
  if (dom.btnCardsToggle) {
    dom.btnCardsToggle.setAttribute('aria-expanded', String(!cardsCollapsed));
    dom.btnCardsToggle.title = (cardsCollapsed ? '展开' : '收起') + '实时翻译与 AI 面板（快捷键 H）';
    if (dom.btnCardsToggleText) dom.btnCardsToggleText.textContent = cardsCollapsed ? '展开面板' : '收起面板';
    setIcon(dom.btnCardsToggleIcon, cardsCollapsed ? 'chevronUp' : 'chevronDown');
  }
  if (opts.persist !== false) {
    try { localStorage.setItem(CARDS_COLLAPSED_KEY, cardsCollapsed ? '1' : '0'); } catch { /* ignore */ }
  }
}
function setCardsCollapsed(next) { applyCardsCollapsed(next); }
function bindCards() {
  dom.btnCardsToggle.addEventListener('click', () => setCardsCollapsed(!cardsCollapsed));
  dom.btnAiConfig.addEventListener('click', () => openSettings(hasFullPipeline() ? 'realtime' : 'ai'));
  dom.quickFifa.addEventListener('click', async () => {
    await ensurePlaylist('featured');
    if (currentSourceId !== 'featured') { await selectSource('featured'); }
    if (!playChannelByName('featured', 'FIFA+')) toast('精选推荐里没有找到 FIFA+，请从左侧列表选择其他频道', 'info', 2600);
  });
  dom.quickTv.addEventListener('click', async () => {
    await ensurePlaylist('featured');
    if (currentSourceId !== 'featured') await selectSource('featured');
    if (!playChannelByName('featured', '东方卫视')) toast('精选推荐里没有找到东方卫视', 'info', 2600);
  });
  dom.quickLocal.addEventListener('click', openLocalVideo);
  dom.quickPaste.addEventListener('click', () => openAddModal('direct'));
}
function bindGlobal() {
  // 图片加载失败时移除，露出首字/图标占位
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.classList.contains('logo-img')) { try { t.remove(); } catch { /* ignore */ } }
  }, true);
  document.addEventListener('load', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.classList.contains('logo-img')) t.classList.add('loaded');
  }, true);
  // Esc 关闭弹窗
  document.addEventListener('keydown', (e) => {
    const typing = (() => { const a = document.activeElement; const tag = a && a.tagName; return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable); })();
    if (e.key === 'Escape') {
      if (dom.modalRoot.children.length) { e.preventDefault(); closeModals(); return; }
      if (dom.searchInput.value) { dom.searchInput.value = ''; searchQuery = ''; dom.searchClear.hidden = true; visibleCount = PAGE_SIZE; renderChannelList(); }
      return;
    }
    if (typing || dom.modalRoot.children.length) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); togglePlay(); showControls(); return; }
    const k = e.key.toLowerCase();
    if (k === 'f') { e.preventDefault(); toggleFullscreen(); return; }
    if (k === 'm') { e.preventDefault(); dom.btnMute.click(); return; }
    if (k === 't') { e.preventDefault(); toggleRealtime(); return; }
    if (k === 'h') { e.preventDefault(); setCardsCollapsed(!cardsCollapsed); return; }
    if (k === '/') { e.preventDefault(); dom.searchInput.focus(); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const dur = dom.video.duration;
      if (!isLive && currentChannel && isFinite(dur) && dur > 0) {
        e.preventDefault();
        const delta = e.key === 'ArrowLeft' ? -5 : 5;
        try { dom.video.currentTime = Math.min(dur, Math.max(0, dom.video.currentTime + delta)); } catch { /* ignore */ }
        showControls();
      }
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const delta = e.key === 'ArrowUp' ? 0.05 : -0.05;
      resumeAudio();
      applyVolume(settings.volume + delta);
      showControls();
    }
  });
}

// ---------------------------------------------------------------------------
// 调试 / 自动化测试接口（供自测与截图脚本使用）
// ---------------------------------------------------------------------------
function debugSnapshot() {
  return {
    currentSourceId, activeGroup, searchQuery, playerState,
    currentChannel: currentChannel ? { id: currentChannel.id, name: currentChannel.name, group: currentChannel.group, url: currentChannel.url, temp: currentChannelTemp, sourceName: currentChannelSourceName } : null,
    settings: { ...settings },
    builtins: builtins.map((b) => ({ id: b.id, name: b.name, refreshable: !!b.refreshable })),
    customSources: customSources.map((s) => ({ id: s.id, name: s.name, url: s.url || '', filePath: s.filePath || '', hasContent: !!s.content })),
    favorites: [...favorites],
    lists: [...playlistCache.entries()].map(([id, r]) => ({ id, count: r.channels ? r.channels.length : 0, loading: !!r.loading, error: r.error || '', origin: r.origin || '', updatedAt: r.updatedAt || null })),
    rt: { active: rt.active, demo: rt.demo, status: rt.status, segments: rt.segments.map((s) => ({ orig: s.orig, trans: s.trans, status: s.status, error: s.error || '', system: !!s.system })), queue: rt.queue.length, processing: rt.processing },
    hasAi: hasAiConfig(), hasAsr: hasAsrConfig(), hasFullPipeline: hasFullPipeline(),
    subtitleTracks: hlsSubtitleTracks.length, ccEnabled, activeSub: activeSub ? { ...activeSub } : null, cueCount: cueList.length,
    hlsLevels: hlsLevels.length,
    captionText: dom.captionLayer ? dom.captionLayer.innerText : '',
    rtLogText: dom.rtLog ? dom.rtLog.innerText : '',
    cardsCollapsed,
    layout: (() => {
      const p = dom.playerShell ? dom.playerShell.getBoundingClientRect() : null;
      const c = dom.stageCards ? dom.stageCards.getBoundingClientRect() : null;
      return { playerWidth: p ? Math.round(p.width) : 0, playerHeight: p ? Math.round(p.height) : 0, cardsVisible: !!(c && c.width > 0 && c.height > 0) };
    })(),
    player: { currentTime: dom.video.currentTime, duration: dom.video.duration, readyState: dom.video.readyState, paused: dom.video.paused, videoWidth: dom.video.videoWidth, videoHeight: dom.video.videoHeight, error: dom.video.error ? dom.video.error.code : 0 }
  };
}
function exposeDebugApi() {
  window.__wp = {
    get ready() { return !!window.__wpReady; },
    snapshot: debugSnapshot,
    parseM3U,
    selectSource,
    loadPlaylist: (id) => ensurePlaylist(id),
    getChannels(id) { const r = playlistCache.get(id || currentSourceId); return (r?.channels || []).map((c) => ({ id: c.id, name: c.name, group: c.group, url: c.url, logo: c.logo })); },
    playChannelByName,
    playTempUrl,
    playLocalFileUrl: (url, name) => playTempUrl(url, name, '本地视频'),
    togglePlay, retryCurrentPlayback, toggleFullscreen, refreshCurrentSource,
    setCardsCollapsed: (v) => setCardsCollapsed(v),
    toggleCardsCollapsed: () => setCardsCollapsed(!cardsCollapsed),
    toggleRealtime, startRealtime: (o) => startRealtime(o || {}), stopRealtime: (o) => stopRealtime(o || {}),
    demoRealtime() {
      rt.demo = true;
      rt.active = true;
      rt.status = 'listening';
      rt.lastError = '';
      rt.processing = false;
      rt.queue = [];
      rt.segments = [
        { id: 's1', ts: Date.now() - 6000, orig: "Welcome to tonight's live coverage from the Santiago Bernabéu.", trans: '欢迎收看今晚在伯纳乌球场带来的直播。', status: 'done', error: '', system: false },
        { id: 's2', ts: Date.now() - 3000, orig: 'What a beautiful move down the right wing!', trans: '右路这次配合太漂亮了！', status: 'done', error: '', system: false },
        { id: 's3', ts: Date.now(), orig: "Bellingham squares it, and it's a goal for Real Madrid!", trans: '贝林厄姆横传，皇家马德里进球了！', status: 'done', error: '', system: false }
      ];
      updateRealtimeUI();
      renderRtLog();
      renderCaptionLayer();
    },
    demoSubtitle(orig, trans) {
      subDemo = true;
      ccEnabled = true;
      subSeq++;
      activeSub = { orig: String(orig || ''), trans: String(trans || ''), pending: false, error: '' };
      updateCCButton();
      renderCaptionLayer();
    },
    setVolumeForTest(v) { applyVolume(v, false); },
    muteForTest() { applyVolume(0, false); },
    restoreVolumeForTest() { applyVolume(lastVolume || 0.8, false); },
    flushCapturedAudioForTest() {
      if (!captureBuffer.length) return false;
      const chunk = captureBuffer; captureBuffer = [];
      enqueueChunk(chunk, audio.ctx ? audio.ctx.sampleRate : 48000);
      return true;
    },
    audioDebug() {
      return { hasCtx: !!audio.ctx, state: audio.ctx ? audio.ctx.state : 'none', sampleRate: audio.ctx ? audio.ctx.sampleRate : 0, buffered: captureBuffer.length, gain: audio.mainGain ? audio.mainGain.gain.value : null };
    },
    transcribeTest(wav) { return api.transcribe(wav); },
    translateTest(text) { return safeTranslate(text); },
    injectCues(cues) {
      ccEnabled = true;
      updateCCButton();
      const n = ingestCueObjects(cues);
      tickSubtitles();
      renderCaptionLayer();
      return n;
    },
    subtitleTrackState() { return { tracks: hlsSubtitleTracks.map((t) => ({ name: t.name, lang: t.lang, id: t.id })), ccEnabled, subtitleTrackIndex, cueCount: cueList.length }; },
    toggleCC() { dom.btnCC.click(); },
    clearSubtitles() { resetSubtitleSystem(); },
    openSettings, closeModals, openAddModal,
    saveSettingsFromModal,
    setSettingsForTest(patch) { settings = { ...settings, ...patch }; applySettingsRuntime({}); },
    injectCustomSourceTest: addCustomSource,
    deleteSourceTest(id) { customSources = customSources.filter((s) => s.id !== id); playlistCache.delete(id); return api.updateState({ customSources }); },
    toggleFavorite,
    copyUrlText() { return currentChannel ? currentChannel.url : ''; },
    toast,
    sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
  };
}

// ---------------------------------------------------------------------------
// 初始化
// ---------------------------------------------------------------------------
async function init() {
  [
    'aiPill', 'aiPillText', 'btnOpenLocal', 'btnAddSource', 'btnSettings', 'sourceSummary', 'sourceNav', 'searchInput', 'searchClear',
    'groupChips', 'btnRefreshSource', 'listInfo', 'channelList', 'stage', 'playerShell', 'video', 'idlePanel', 'quickFifa', 'quickTv',
    'quickLocal', 'quickPaste', 'buffering', 'bufferingText', 'errorPanel', 'errorTitle', 'errorMsg', 'btnRetry', 'btnErrorLocal',
    'centerPlay', 'rtBadge', 'rtBadgeText', 'liveBadge', 'captionLayer', 'controls', 'progressRow', 'progressTrack', 'progressBuffer',
    'progressFill', 'progressThumb', 'timeLabel', 'btnPlay', 'btnMute', 'volumeSlider', 'ctrlTitle', 'btnQuality', 'qualityMenu', 'btnCC',
    'btnTranslate', 'btnFullscreen', 'nowBar', 'nowLogo', 'nowName', 'nowSub', 'btnCopyUrl', 'btnFavChannel', 'btnFavText', 'rtStatus',
    'btnCardsToggle', 'btnCardsToggleIcon', 'btnCardsToggleText', 'stageCards',
    'rtHint', 'rtSwitch', 'rtLog', 'btnAiConfig', 'aiCardBody', 'modalRoot', 'toastRoot'
  ].forEach((id) => { dom[id] = document.getElementById(id); });
  dom.playerShellEl = dom.playerShell;
  dom.idlePanelEl = dom.idlePanel;
  dom.errorPanelEl = dom.errorPanel;
  dom.centerPlayEl = dom.centerPlay;
  dom.bufferingEl = dom.buffering;
  dom.bufferingText = dom.bufferingText;
  dom.liveBadge = dom.liveBadge;
  dom.rtBadge = dom.rtBadge;
  dom.rtBadgeText = dom.rtBadgeText;
  dom.captionLayerEl = dom.captionLayer;
  dom.rtLogEl = dom.rtLog;
  dom.channelListEl = dom.channelList;
  dom.searchInputEl = dom.searchInput;
  dom.sourceNavEl = dom.sourceNav;
  dom.btnPlayEl = dom.btnPlay;
  dom.volumeSliderEl = dom.volumeSlider;
  dom.progressTrackEl = dom.progressTrack;
  dom.progressRowEl = dom.progressRow;
  dom.progressFillEl = dom.progressFill;
  dom.progressBufferEl = dom.progressBuffer;
  dom.progressThumbEl = dom.progressThumb;
  dom.nowBarEl = dom.nowBar;
  dom.nowNameEl = dom.nowName;
  dom.ctrlTitleEl = dom.ctrlTitle;

  hydrateStaticIcons();
  try { cardsCollapsed = localStorage.getItem(CARDS_COLLAPSED_KEY) === '1'; } catch { cardsCollapsed = false; }
  applyCardsCollapsed(cardsCollapsed, { persist: false });
  exposeDebugApi();
  if (!api) { toast('预加载脚本不可用，应用无法工作', 'error', 6000); return; }

  try {
    const st = await api.getState();
    settings = { ...settings, ...(st.settings || {}) };
    builtins = Array.isArray(st.builtins) ? st.builtins : [];
    customSources = Array.isArray(st.customSources) ? st.customSources : [];
    favorites = Array.isArray(st.favorites) ? st.favorites : [];
    appInfo = st.appInfo || {};
  } catch (err) {
    toast('读取本地状态失败：' + err.message, 'error', 4200);
  }
  if (typeof settings.volume !== 'number' || !isFinite(settings.volume)) settings.volume = 0.8;
  lastVolume = settings.volume > 0.02 ? settings.volume : 0.8;

  bindTitlebar();
  bindSidebar();
  bindPlayer();
  bindCards();
  bindGlobal();
  setInterval(tickSubtitles, 250);
  window.addEventListener('beforeunload', () => { flushPatch(); });

  ensureAudioGraph();
  document.documentElement.style.setProperty('--caption-size', (Number(settings.captionSize) || 24) + 'px');
  applyVolume(settings.volume, false);
  renderAiPill();
  renderAiCard();
  renderRtHint();
  updateRealtimeUI();
  renderRtLog();
  renderCaptionLayer();
  updateNowBar();
  setPlayerState('idle');
  renderSourceNav();

  const savedId = settings.lastSourceId;
  const validSaved = savedId === FAVORITES_ID || builtins.some((b) => b.id === savedId) || customSources.some((s) => s.id === savedId);
  await selectSource(validSaved ? savedId : (builtins[0]?.id || 'featured'), { initial: true });
  window.__wpReady = true;
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();