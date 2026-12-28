#!/usr/bin/env node
/**
 * 组装最终可部署的 index.html
 *
 * 当前策略（安全迁移期）：
 * - 如果 dist/app.encrypted.js 存在 → 用它生成新 index.html
 * - 否则 → 直接复用仓库根目录已有的加密 index.html（保持线上行为不变）
 */

import { readFileSync, writeFileSync, existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');

function main() {
  if (!existsSync(DIST)) mkdirSync(DIST, { recursive: true });

  const encryptedPath = join(DIST, 'app.encrypted.js');
  const templatePath = join(ROOT, 'index.template.html');
  const legacyIndex = join(ROOT, 'index.html');
  const outPath = join(DIST, 'index.html');

  if (existsSync(encryptedPath) && existsSync(templatePath)) {
    let html = readFileSync(templatePath, 'utf8');
    const encrypted = readFileSync(encryptedPath, 'utf8');
    html = html.replace('<!-- INJECT_ENCRYPTED_SCRIPT -->', `<script>${encrypted}</script>`);
    writeFileSync(outPath, html, 'utf8');
    console.log('[pack] 使用新加密产物生成 dist/index.html');
  } else if (existsSync(legacyIndex)) {
    copyFileSync(legacyIndex, outPath);
    console.log('[pack] 未找到新加密产物，复用现有 index.html → dist/index.html');
    console.log('[pack] （迁移完成前这是预期行为）');
  } else {
    console.error('[pack] 既没有 dist/app.encrypted.js，也没有根目录 index.html');
    process.exitCode = 1;
    return;
  }

  // 复制静态资源到 dist（方便后续 CI 部署）
  const staticFiles = [
    'manifest.webmanifest',
    'sw.js',
    'favicon.ico',
    'favicon-16.png',
    'favicon-32.png',
    'apple-touch-icon.png',
    'icon-512.png',
    'icon.svg',
    'robots.txt',
    '_worker.js',
  ];
  for (const f of staticFiles) {
    const src = join(ROOT, f);
    if (existsSync(src)) {
      copyFileSync(src, join(DIST, f));
    }
  }
  console.log('[pack] 完成');
}

main();
