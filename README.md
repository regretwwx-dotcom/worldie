# Worldie

一个跑在 Mac 和 Windows 上的直播 / 视频播放器：既能播放 M3U / M3U8 视频源里的足球直播和电视直播，也能播放本地视频；并内置「实时语音翻译」和「内嵌字幕翻译」，AI 接口可以在设置里自由填写（OpenAI / Whisper 兼容协议）。

- 版本：1.5.2
- 适用系统：macOS 13.7.8（Intel x86_64，本机实测）；Windows 10 / 11 x64 便携版（已打包与内容校验，未在 Windows 实机运行）
- 技术栈：Electron 33 + 原生 HTML/CSS/JS + hls.js 1.7.5（本地内置，不依赖外网 CDN）

![首页](screenshots/01-home-idle.png)

---

## 1. 怎么装、怎么开

### 用打包好的应用（推荐）

**macOS**

1. 解压 `Worldie-1.5.2-mac-intel.zip`，把 `Worldie.app` 拖进「应用程序」。
2. 这个版本只做了本机 ad-hoc 签名，没有做 Apple 公证。第一次打开时：
   - 在「应用程序」里 **右键 → 打开 → 打开**；或者
   - 在终端执行：`xattr -dr com.apple.quarantine /Applications/Worldie.app`
3. 首次启动会请求访问网络（拉取公开播放列表），允许即可。

**Windows（便携版，免安装）**

1. 解压 `Worldie-1.5.2-win-x64.zip` 到任意文件夹（例如 `D:\Worldie`）。
2. 双击 `Worldie.exe` 运行。未做代码签名，Windows SmartScreen 可能提示「已保护你的电脑」，点 **更多信息 → 仍要运行** 即可。
3. 数据保存在 `%APPDATA%\WhocarePlayer`（与旧名版本一致，收藏、自定义源、AI 配置会保留）。
4. 便携版已自带 Electron（Chromium）运行时，无需另外安装运行环境；首次启动会请求联网拉取公开播放列表。

### 从源码运行

```bash
cd WhocarePlayer   # 项目文件夹名沿用旧名，应用本身已改叫 Worldie
npm install        # 安装 Electron 与打包工具（本机已复用上层 whocare/node_modules）
npm start          # 启动开发版
```

### 重新打包（可选）

```bash
npm run pack       # 只打 macOS：dist/Worldie-darwin-x64/Worldie.app + Worldie-<version>-mac-intel.zip
npm run pack:win   # 只打 Windows：dist/Worldie-win32-x64/Worldie.exe + Worldie-<version>-win-x64.zip
npm run pack:all   # 同时打两个平台
```

打包使用 `@electron/packager`，主要参数在 `scripts/pack.js`：`name=Worldie`、`executableName=Worldie`、`appBundleId=com.worldie.player`、`asar=true`、`arch=x64`；macOS 用 `icon.icns` + ad-hoc 签名 `codesign --deep -`，Windows 用 `icon.ico` 并通过纯 JS 的 `resedit` 写入 exe 图标 / 版本信息（不依赖 Wine）。Windows 产物为免安装便携目录，未签名。

---

## 2. 界面一览

| 区域 | 作用 |
| --- | --- |
| 顶部栏 | 品牌名、AI 状态（例如「AI 已就绪 · gpt-4o-mini」）、本地视频、添加视频源、设置 |
| 左侧 · 视频源 | 内置六个源（精选推荐 / 英超·意甲 / 海外综合 / CCTV 央视 / 足球·体育 / 中国电视）+ 我的收藏 + 自己添加的源；可搜索、按分组筛选、点星标收藏；可刷新的源右侧有刷新按钮 |
| 中间 · 播放器 | 16:9 播放区，支持直播 badge、实时翻译 badge、字幕浮层、进度/音量/清晰度/字幕（CC）/实时翻译/全屏控制条；启动后 2.8 秒无操作自动隐藏；收起底部面板时会占满剩余高度 |
| 下方 · 当前频道 | 显示频道名、分组、「复制地址」、「收藏」，以及「收起面板 / 展开面板」按钮 |
| 下方 · 实时翻译 | 开关、当前状态（未开启 / 监听中 / 识别中 / 翻译中 / 出错）、实时译文日志 |
| 下方 · AI 接口 | 一眼看到翻译模型、语音识别方式、目标语言，点「管理 AI 与翻译设置」进入弹窗 |
| 设置弹窗 | 三个标签页：**AI 接口**、**实时翻译**、**关于与数据** |
| 添加内容弹窗 | 两个标签页：**M3U 视频源**（URL / 本地文件 / 粘贴文本）、**直接播放链接** |

### 操作小提示

- 把鼠标移到播放器上或点击播放器，控制条会重新出现。
- 左侧频道列表一次渲染 80 条，滚动到底自动加载下一页；有几百个频道也不会卡。
- 频道右侧的 ☆ 可以收藏 / 取消收藏，收藏会出现在「我的收藏」。
- 觉得下方「实时翻译 + AI 接口」两块占地方，可以点当前频道信息条右侧的「收起面板」把它们隐藏，播放器会同步扩大到剩余高度；按钮会变成「展开面板」，再点一下即可复原（也可以按 `H`）。
- 「足球·体育」和「中国电视」可以点分组右侧的 ⟳ 在线刷新，拉取上游最新列表；「精选推荐」和「CCTV 央视」是随版本内置的快照，不提供刷新。

### 快捷键

| 按键 | 功能 |
| --- | --- |
| `Space` | 播放 / 暂停 |
| `F` | 全屏 / 退出全屏 |
| `M` | 静音 / 取消静音 |
| `T` | 开启 / 关闭实时语音翻译 |
| `H` | 收起 / 展开底部「实时翻译 + AI 接口」面板 |
| `/` | 聚焦左侧搜索框 |
| `←` / `→` | 后退 / 前进 5 秒（点播或时光平移可用时） |
| `↑` / `↓` | 音量 + / − |
| `Esc` | 关闭弹窗；没有弹窗时清空搜索 |

---

## 3. 内置视频源与验证结果

应用自带 6 个源、共 263 个频道，全部来自公开可访问的播放列表；`视频源/` 目录里另放了同样的 `.m3u` 文件，方便单独拿去别的播放器用。

| 内置源 | 频道数 | 分组 | 上游来源 | 是否可刷新 |
| --- | --- | --- | --- | --- |
| 精选推荐 | 28 | 足球 18、中文电视 10 | 从 iptv-org 与 live.zbds.top 人工筛选的精选快照 | 否（随版本更新） |
| 英超·意甲 | 11 | 英超·意甲 4、英超 1、意甲 6 | 从 iptv-org 体育分类人工挑选的英超 / 意甲海外频道快照 | 否（随版本更新） |
| 海外综合 | 25 | 凤凰卫视 3、新闻 8、纪录片 7、娱乐 7 | 凤凰卫视官方 fengshows CDN + iptv-org 新闻 / 纪录片 / 娱乐分类公开 FAST 频道 | 否（随版本更新） |
| CCTV 央视 | 22 | 综合 4、体育 3、电影·电视剧 2、新闻·专题 9、CGTN 4 | 公开 IPTV 镜像（CCTV-1~17、CCTV-5+）+ CGTN 官方公开流 | 否（随版本更新） |
| 足球·体育 | 122 | 足球 104、体育 18 | `https://iptv-org.github.io/iptv/categories/sports.m3u` | 是 |
| 中国电视 | 55 | 央视频道 1、卫视频道 11、地方频道 43 | `https://live.zbds.top/tv/iptv4.m3u` | 是 |

**精选推荐包含：**

- 足球（18）：FIFA+、FIFA+ 女足、beIN SPORTS XTRA、beIN SPORTS XTRA 西语、CBS Golazo Network、Red Bull TV、Eurosport 1、Eurosport 2、Premier Sports 1、DAZN 1 Spain、Ziggo Sport、Futbol、El Canal del Futbol、TyC Sports、M4 Sport、Win+ Futbol、Match! Premier、Sport 1 (Hungary)
- 中文电视（10）：CCTV-13 新闻、东方卫视、东方卫视 4K、湖南卫视、浙江卫视、安徽卫视、黑龙江卫视、东南卫视、甘肃卫视、吉林卫视

**英超·意甲包含（11 个，2026-12-21 逐个验证 m3u8 与首个 TS 分片可拉取）：**

- 英超·意甲（4）：DAZN 1 Spain、DAZN 3 Spain、Premier Sports 1、Premier Sports 2 (Ireland)
- 英超（1）：beIN Sports English 2
- 意甲（6）：Ziggo Sport SD、Ziggo Sport 2、Ziggo Sport 3、Ziggo Sport 4、Ziggo Sport 5、Ziggo Sport 6

这些都是海外综合体育频道：DAZN 西班牙有英超和意甲版权，Premier Sports 在英国播意甲、在爱尔兰有 53 场英超，beIN 中东北非有英超全量版权，荷兰 Ziggo Sport 有 Serie A 版权。不是每个时段都在播对应联赛，解说是英语 / 西班牙语 / 荷兰语；公开转发源可能有地区限制和版权问题，仅建议测试，想看中文解说请用咪咕、央视体育等正版渠道。看外文解说时可以打开应用的「实时翻译」配中文字幕。

**海外综合包含（25 个）：**

- 凤凰卫视（3）：凤凰中文、凤凰资讯、凤凰香港（官方 fengshows CDN，720p）
- 新闻（8）：DW English、NHK World-Japan、ABC News Live、Arirang TV、Bloomberg TV Asia、WION、CNBC UK、Africanews English
- 纪录片（7）：BBC Earth US、CGTN Documentary、Love Nature HD、History Hit、Curiosity NOW、Terra Mater WILD、China Travel
- 娱乐（7）：Top Gear、The Graham Norton Show、Entertainment Tonight、Heartland、People Are Awesome、Great Entertainment Television、Comedy Central France

这些是官方或公开 FAST 直播频道，不是 Netflix / Disney+ / HBO Max 等订阅点播平台。部分频道有地区限制或节目时段变化；凤凰卫视官方线路偶尔首次连接慢或失败，点播放器上的重试即可。

**CCTV 央视包含（22 个，2026-12-21 逐个验证 m3u8 与 TS 分片，并在 Electron 内实播）：**

- 综合（4）：CCTV-1 综合、CCTV-2 财经、CCTV-3 综艺、CCTV-4 中文国际
- 体育（3）：CCTV-5 体育、CCTV-5+ 体育赛事、CCTV-16 奥林匹克
- 电影·电视剧（2）：CCTV-6 电影、CCTV-8 电视剧
- 新闻·专题（9）：CCTV-7 国防军事、CCTV-9 纪录、CCTV-10 科教、CCTV-11 戏曲、CCTV-12 社会与法、CCTV-13 新闻、CCTV-14 少儿、CCTV-15 音乐、CCTV-17 农业农村
- CGTN（4）：CGTN、CGTN Documentary、CGTN Español、CGTN Arabic

CCTV-1~15、CCTV-17 走同一个直链 CDN 镜像，CCTV-5+、CCTV-16 走备用直链镜像，CGTN 四条为官方公开流。这 22 个频道都在 Electron 里逐个实播通过（22/22，CCTV 频道多为 1080p）；其中 CCTV-5+、CCTV-16 首次连接失败时点一下重试即可。公开源如果长期打不开，说明镜像或线路已失效，可在「添加视频源」里换用其他公开列表。

**说明：**

- 「足球·体育」的 122 个是内置快照；点刷新后会把 iptv-org 体育分类当下的全部频道拉回来（实测约 558 个），频道会比内置快照多。
- 内置源只是「地址簿」，实际视频由各电视台 / 平台的公开 HLS 流提供，**源能否播放取决于对方服务器的可用性与地区限制**。上游随时可能失效、换域名或限流，所以保留了刷新按钮与「添加视频源」。
- 频道分组优先取 M3U 里的 `group-title`，没有时按频道名关键词归类（足球 / 体育 / 英超·意甲 / 英超 / 意甲 / 央视频道 / 卫视频道 / 地方频道）。

更细的来源、筛选方法与合规提示见 [`视频源/视频源说明.md`](视频源/视频源说明.md)。

---

## 4. 添加自己的视频源

点右上角 **「＋ 添加视频源」**：

### 4.1 M3U 视频源

- **订阅地址**：填 M3U / M3U8 播放列表 URL，应用会通过系统代理拉取并缓存到本地（下次离线也能看到列表）。
- **选择本地 .m3u 文件**：读取本地列表文件。
- **粘贴 M3U 文本**：直接把 `#EXTM3U` / `#EXTINF` 内容贴进去。
- 源名称可以不填，应用会自动用域名或文件名命名。添加后出现在左侧「我的视频源」，鼠标移上去可以删除。

### 4.2 直接播放链接

把单条 `.m3u8` 或 `.mp4` 直播/点播地址贴进去就能立即播放，不会保存为一个源。适合临时看一场比赛。

### 4.3 本地视频

顶部「本地视频」选择本机视频文件（`.mp4` / `.webm` / `.m3u8` 本地播放列表等），播放器会走原生或 HLS 逻辑播放。

---

## 5. AI 接口设置

打开 **设置 → AI 接口**。翻译和语音识别都使用 **OpenAI 兼容协议**，可以直接对接官方或任何兼容网关（one-api / new-api / LiteLLM 等）。

![设置 · AI 接口](screenshots/04-settings-ai.png)

### 5.1 翻译模型

| 项目 | 说明 |
| --- | --- |
| 预设 | OpenAI、DeepSeek、通义千问、Kimi、硅基流动、Groq、Ollama 本地、自定义 |
| Base URL | 例如 `https://api.openai.com/v1`，应用会请求 `{Base URL}/chat/completions` |
| API Key | 密码框输入，可点右侧眼睛显示；只保存在本机，见第 8 节 |
| 翻译模型 | 例如 `gpt-4o-mini`、`deepseek-chat` |
| 测试翻译 | 向接口发送一句英文，返回的中文会显示在按钮下方，验证地址、Key、模型是否可用 |

请求体只发送 `system`（把内容翻译成目标语言）和 `user`（待翻译文本），不额外携带 `temperature`、`max_tokens`，兼容性最好。

### 5.2 语音识别（ASR）

- 打开 **「复用翻译接口」**（默认）：语音识别直接使用上面的 Base URL 和 API Key，只需要填 ASR 模型名，例如 `whisper-1`、`whisper-large-v3-turbo`。
- 关闭 **「复用翻译接口」**：可以单独填写 ASR 的 Base URL、API Key 和模型，适合翻译用 DeepSeek、识别用 Groq / 硅基流动这类组合。
- **识别语言**：`auto` 或指定语言（15 种可选），指定后可减少语种误判。
- **提示词**：默认是一句足球解说提示，帮助模型保留球员名、球队名和比分。可以按场景改成篮球、电竞等。
- **测试语音识别**：应用会发送一段 1 秒 16kHz 正弦测试音到 `/audio/transcriptions`，只要服务端接受请求并返回文本就算通过（不一定真的识别出内容）。

常见组合：

| 场景 | 翻译 | 语音识别 |
| --- | --- | --- |
| 省事 | OpenAI `gpt-4o-mini` | 复用翻译接口，`whisper-1` |
| 中文便宜 | DeepSeek `deepseek-chat` | 单独配置 Groq `whisper-large-v3-turbo` 或硅基流动 `FunAudioLLM/SenseVoiceSmall` |
| 全本地 | Ollama `qwen2.5:7b` | 单独配置本地 Whisper 兼容服务（如 faster-whisper server） |

填好后点右下角 **「保存设置」**。成功时顶部会出现「AI 已就绪 · 模型名」的绿色状态。

---

## 6. 实时翻译

### 6.1 实时语音翻译（解说 → 字幕）

播放任意直播/视频时，点播放器右下角的 **「译 · 实时翻译」**（或按 `T`，或点下方实时翻译卡片里的开关），应用会：

1. 从播放器内部截取音频（`createMediaElementSource → ScriptProcessor`），采集点在音量节点之前，所以即使你静音或把音量调到 0，依然能拿到声音；
2. 每累积 `N` 秒（默认 6 秒）打包成一段 16kHz 单声道 16-bit WAV；
3. 如果开启「跳过静音片段」且这段声音的 RMS 低于阈值（没有解说的安静片段），直接丢掉，不花 API 调用；
4. 把 WAV 发给设置的语音识别接口（`POST {ASR Base URL}/audio/transcriptions`），拿到原文；
5. 把原文发给翻译接口（`POST {翻译 Base URL}/chat/completions`），翻成目标语言；
6. 译文和原文显示在播放器底部的字幕浮层，同时记录在下方「实时翻译」卡片里。

几个行为细节：

- 队列最多排 3 段，串行处理，不会并发把接口打爆。
- 切换频道时会保持实时翻译开启，但会清空旧频道的日志与缓冲，从新频道重新采集。
- 暂停或播放结束后不再采集；重新开始播放时如果之前实时翻译是开的，会自动恢复。
- 同一句话在短时间内重复出现会命中本地翻译缓存，不重复请求（缓存上限 500 条）。
- 出错时状态变为「出错」，3.5 秒后自动回到「监听中」。

**延迟与费用心里有数**：默认 6 秒一段，加上语音识别与翻译两次接口耗时，译文通常比现场声音慢 8–12 秒；把分段调短可以减少延迟，但 API 请求次数会变多。实时语音翻译需要你自备可用的翻译接口 + Whisper 兼容的语音识别接口。

### 6.2 内嵌字幕翻译

如果直播流本身带 WebVTT / 内嵌字幕轨：

- 打开「翻译内嵌字幕」后，字幕一出现就会送给翻译模型，画面上以双语显示（原文一行 + 译文一行）。
- 点控制条上的 **CC** 可以在字幕轨之间循环切换或关闭；关闭字幕后不会翻译。
- 「双语字幕」开关控制是否同时显示原文，字幕字号在「实时翻译」里可调（18–36px），并带即时预览。

![设置 · 实时翻译](screenshots/07-settings-realtime.png)

### 6.3 实时翻译设置项

| 设置 | 默认 | 说明 |
| --- | --- | --- |
| 目标语言 | 简体中文 | 15 种语言可选 |
| 语音识别分段时长 | 6 秒 | 越短越快，API 调用次数越多；建议直播解说 5–6 秒 |
| 翻译内嵌字幕 | 开 | 直播流带 WebVTT / 内嵌字幕轨时自动翻译并显示 |
| 跳过静音片段 | 开 | 没有解说的安静片段不发送识别，省调用 |
| 双语字幕 | 开 | 字幕浮层同时显示原文和译文（关掉则只显示译文） |
| 字号 | 24px | 18–36px 滑块，立即应用到画面与预览 |

---

## 7. 播放器实现说明（给想改代码的人）

- **主进程** `src/main.js`（约 785 行）：
  - 状态与缓存读写，数据目录见第 8 节；
  - `net.fetch` 拉取播放列表（走系统代理），带本地缓存与刷新；
  - IPC 暴露播放列表加载、翻译、语音转写、连接测试、选文件等能力；
  - API Key 优先用 Electron `safeStorage` 加密存储；本机实测保存为 `enc:` 开头的密文，`state.json` 里没有明文 key；
  - 开发模式支持 `WHOCARE_FLOW` 环境变量加载流程脚本，自动截图与自测都靠它。
- **预加载** `src/preload.js`：通过 `contextBridge` 暴露 `window.whocare`。
- **渲染进程** `src/renderer/app.js`（约 2600 行）+ `styles.css` + `index.html`：
  - 播放：hls.js 1.7.5 本地文件；网络致命错误最多重试 2 次；没有扩展名的直链在 manifest 阶段失败时回退原生 `<video>` 播放一次；点播显示进度条，直播隐藏进度条；
  - 清晰度：按 label 去重取最高码率，自动模式下显示「自动 · 720P」；
  - 字幕：hls.js 关闭原生字幕渲染，自己收集 cue，每 250ms 按当前时间二分查找，再交给翻译；
  - 实时音频：`ScriptProcessor(4096)` 采集 → 重采样 16kHz → RMS 静音检测 → 手写 WAV 头 → IPC 转写 → 翻译；
  - 调试接口 `window.__wp` 只在渲染进程里，用于自测与截图（`snapshot`、`playChannelByName`、`toggleRealtime`、`injectCues` 等），不影响正常使用。

---

## 8. 数据存在哪、隐私说明

- 应用数据目录：`~/Library/Application Support/WhocarePlayer/`（沿用旧目录名，改名后收藏、自定义源与 AI 配置都原样保留）
  - `state.json`：设置、自定义源、收藏、刷新后的列表缓存；
  - 可用环境变量 `WHOCARE_DATA_DIR=/some/tmp/dir` 临时改到别的目录（开发与测试用）。
- **API Key 只保存在本机**，优先用系统安全存储加密；应用不会把 Key 发到除你在设置里填写的 AI 地址之外的任何服务器。
- 翻译与语音识别请求由主进程直接发往你填写的 Base URL，不经过任何第三方中转。
- 应用不收集任何统计或遥测数据。
- 设置 → 关于与数据里可以打开数据目录、清除播放列表缓存。

![设置 · 关于与数据](screenshots/08-settings-about.png)

---

## 9. 自测、截图与项目结构

```bash
npm run selftest   # 在 Electron 里跑 64 项端到端检查（本地 mock AI 接口 + 真实 HLS）
npm run shot       # 重新生成 screenshots/ 下 13 张界面截图
```

自测使用临时数据目录与本地 Node mock 服务（随机端口），不会碰你的真实 `state.json`。覆盖范围：M3U 解析、6 个内置源的数量与分组（含英超·意甲 11 个频道、海外综合 25 个频道、CCTV 央视 22 个频道）、底部「实时翻译 + AI 接口」面板收起 / 展开与播放器自适应、搜索、收藏与持久化、自定义源增删、AI 预设与测试连接、Key 加密、实时翻译全链路（静音下也能采集 → mock ASR → mock 翻译）、内嵌字幕翻译、频道切换、真实 HLS 播放 FIFA+ 与在线刷新等。

```
WhocarePlayer/   # 项目文件夹沿用旧名，应用产品名为 Worldie
├── src/
│   ├── main.js / preload.js
│   ├── builtin/            内置六份 M3U 与 sources.json
│   └── renderer/           index.html / styles.css / app.js + vendor/hls.min.js
├── assets/                 icon.icns（macOS）、icon.ico（Windows）、icon_1024.png、icon-src.png
├── scripts/                run.js / selftest*.js / screenshot.js / shot-flow.js / pack.js
├── screenshots/            13 张界面截图
├── 视频源/                 可单独取用的 M3U、源清单.json、视频源说明.md
├── dist/                   打包输出（运行 npm run pack / pack:win / pack:all 后生成）
├── README.md
└── package.json
```

### 截图清单

| 文件 | 内容 |
| --- | --- |
| `01-home-idle.png` | 首页空闲态 |
| `02-playing-football.png` | 播放 FIFA+ 直播 |
| `03-football-list.png` | 足球·体育源 / 足球分组列表 |
| `04-settings-ai.png` | 设置 · AI 接口 |
| `05-realtime-translation.png` | 播放 FIFA+ + 实时翻译与双语字幕浮层（**演示数据**，见下方说明） |
| `06-add-source.png` | 添加 M3U 视频源弹窗 |
| `07-settings-realtime.png` | 设置 · 实时翻译 |
| `08-settings-about.png` | 设置 · 关于与数据 |
| `09-china-tv.png` | 播放东方卫视（1080p） |
| `10-epl-seriea.png` | 英超·意甲内置源（优先播放 DAZN 1 Spain，失败时显示频道列表） |
| `11-overseas-tv.png` | 海外综合内置源（播放凤凰中文，列表含凤凰卫视 / 新闻 / 纪录片 / 娱乐） |
| `12-cctv.png` | CCTV 央视内置源（播放 CCTV-1 综合，列表含综合 / 体育 / 电影·电视剧 / 新闻·专题 / CGTN） |
| `13-cctv-panel-hidden.png` | 收起底部「实时翻译 + AI 接口」面板：播放器占满剩余高度，信息条右侧保留「展开面板」按钮 |

> 说明：`05-realtime-translation.png` 里的译文与字幕是用 `__wp.demoRealtime()` / `__wp.demoSubtitle()` 写入的演示数据，截图时没有真实调用 AI；真实的「采集 → ASR → 翻译 → 浮层」链路已由 `npm run selftest` 用本地 mock 接口逐项验证。其他播放截图是真实公开流。

---

## 10. 已知限制

- **只打并验证了 macOS Intel（x64）**。Apple Silicon 机器需要 Rosetta 2 才能运行，未实测。
- 应用是 ad-hoc 签名，没有 Apple 公证，首次打开要右键 → 打开（或移除 quarantine 属性）。
- 公开源随时可能失效、限流或按地区屏蔽；本机实测「东方卫视」「FIFA+」可播，不代表所有频道一直可用。遇到打不开先试刷新或换一个清晰度/频道。
- 实时语音翻译依赖第三方接口质量与速度，需要自备 Key；默认 6 秒分段本身就有几秒延迟。
- 内嵌字幕翻译只在流提供 WebVTT / 内嵌字幕轨时生效；纯视频流请用实时语音翻译。
- 不支持 DRM（受保护）内容。
- 公开频道列表仅供个人学习、测试与技术研究，请遵守当地法律与各内容方的使用条款，不要用于商业传播。
