'use strict';

/**
 * 打包 Worldie 为 macOS Intel (x64) 应用：
 *   npm run pack
 * 输出：
 *   dist/Worldie-darwin-x64/Worldie.app
 *   Worldie-<version>-mac-intel.zip
 */

const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { packager } = require('@electron/packager');

const root = path.join(__dirname, '..');
const out = path.join(root, 'dist');
const version = require('../package.json').version;

const common = {
  dir: root,
  out,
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

(async () => {
  console.log('[pack] macOS Intel:', await packMac());
})().catch((err) => {
  console.error(err);
  process.exit(1);
});