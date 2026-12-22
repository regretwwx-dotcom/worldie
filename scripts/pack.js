'use strict';

/**
 * 打包 Worldie 桌面应用：
 *   node scripts/pack.js mac   （默认）生成 macOS Intel 应用与 Worldie-<version>-mac-intel.zip
 *   node scripts/pack.js win   生成 Windows x64 便携版与 Worldie-<version>-win-x64.zip
 *   node scripts/pack.js all   同时生成以上两个平台
 * 输出：
 *   dist/Worldie-darwin-x64/Worldie.app
 *   dist/Worldie-win32-x64/Worldie.exe
 */

const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { packager } = require('@electron/packager');

const root = path.join(__dirname, '..');
const out = path.join(root, 'dist');
const version = require('../package.json').version;
// 可选：ELECTRON_ZIP_DIR 指向已下载好的 electron-v<ver>-<platform>-<arch>.zip 所在目录，避免重复联网下载
const electronZipDir = process.env.ELECTRON_ZIP_DIR;

const common = {
  dir: root,
  out,
  ...(electronZipDir ? { electronZipDir } : {}),
  name: 'Worldie',
  executableName: 'Worldie',
  appVersion: version,
  overwrite: true,
  asar: true,
  prune: true,
  ignore: [
    /^\/dist($|\/)/,
    /^\/node_modules($|\/)/, // 应用无运行时第三方依赖，全部是开发/打包工具
    /^\/screenshots($|\/)/,
    /^\/scripts($|\/)/,
    /^\/视频源($|\/)/, // 面向用户单独提供的 M3U 副本，应用内已内置同样内容
    /^\/assets\/icon-src\.png$/,
    /^\/assets\/icon_1024\.png$/,
    /^\/assets\/icon\.(icns|ico)$/, // 图标由 packager 嵌入应用本体，无需进 asar
    /^\/README\.md$/,
    /^\/package-lock\.json$/,
    /\.zip$/,
    /^\/\.git($|\/)/,
    /^\/\.DS_Store$/,
  ],
};

function zipFolder(folder, zipPath) {
  try { fs.unlinkSync(zipPath); } catch { /* ignore */ }
  execFileSync('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', folder, zipPath], { stdio: 'inherit' });
  const mb = (fs.statSync(zipPath).size / 1024 / 1024).toFixed(1);
  console.log(`[pack] zip: ${path.basename(zipPath)} ${mb} MB`);
}

async function packMac() {
  const appPaths = await packager({
    ...common,
    icon: path.join(root, 'assets', 'icon.icns'),
    platform: 'darwin',
    arch: 'x64',
    appBundleId: 'com.worldie.player',
    appCategoryType: 'public.app-category.video',
    extendInfo: {
      NSHighResolutionCapable: true,
      LSMinimumSystemVersion: '11.0.0',
      NSHumanReadableCopyright: 'Worldie · 公开网络直播源仅供个人学习与测试使用',
    },
  });
  const appPath = path.join(appPaths[0], 'Worldie.app');
  // ad-hoc 签名，避免本机首次打开时的签名告警（非 Developer ID 公证）
  try {
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', appPath], { stdio: 'inherit' });
    console.log('[pack] ad-hoc 签名完成');
  } catch (err) {
    console.warn('[pack] 签名失败（可忽略）:', err.message);
  }
  zipFolder(appPath, path.join(root, `Worldie-${version}-mac-intel.zip`));
  return appPath;
}

async function packWin() {
  const appPaths = await packager({
    ...common,
    icon: path.join(root, 'assets', 'icon.ico'),
    platform: 'win32',
    arch: 'x64',
    appCopyright: 'Worldie · 公开网络直播源仅供个人学习与测试使用',
    win32metadata: {
      CompanyName: 'Worldie',
      FileDescription: 'Worldie — 直播 / 视频播放器',
      ProductName: 'Worldie',
      OriginalFilename: 'Worldie.exe',
      InternalName: 'Worldie',
    },
  });
  const appDir = appPaths[0];
  const exePath = path.join(appDir, 'Worldie.exe');
  if (!fs.existsSync(exePath)) throw new Error('Windows 可执行文件未生成: ' + exePath);
  const zipPath = path.join(root, `Worldie-${version}-win-x64.zip`);
  try { fs.unlinkSync(zipPath); } catch { /* ignore */ }
  // 以应用目录为根打 zip，解压后直接看到 Worldie.exe，不再多套一层文件夹
  execFileSync('zip', ['-r', '-q', '-y', zipPath, '.'], { cwd: appDir, stdio: 'inherit' });
  const mb = (fs.statSync(zipPath).size / 1024 / 1024).toFixed(1);
  console.log(`[pack] zip: ${path.basename(zipPath)} ${mb} MB`);
  return exePath;
}

(async () => {
  const target = (process.argv[2] || 'mac').toLowerCase();
  if (target === 'win' || target === 'all') {
    console.log('[pack] Windows x64:', await packWin());
  }
  if (target === 'mac' || target === 'all') {
    console.log('[pack] macOS Intel:', await packMac());
  }
  if (!['win', 'mac', 'all'].includes(target)) {
    throw new Error(`未知目标 "${target}"，可用：mac / win / all`);
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});