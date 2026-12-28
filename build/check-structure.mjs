#!/usr/bin/env node
/** 简单结构检查，防止明文关键词泄漏到最终产物 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const forbidden = [
  'class BleClient',
  'wsNosPatch',
  'let authBusy',
  'const PROFILES',
  'ninebot-ws-unlocked',
];

const indexPath = join(ROOT, 'index.html');
if (!existsSync(indexPath)) {
  console.log('[check] 无 index.html，跳过');
  process.exit(0);
}

const html = readFileSync(indexPath, 'utf8');
let failed = false;
for (const word of forbidden) {
  if (html.includes(word)) {
    console.error('[check] 明文关键词出现在 index.html:', word);
    failed = true;
  }
}
if (!html.includes('__NBX1__')) {
  console.error('[check] 缺少 __NBX1__ 加密标记');
  failed = true;
}

if (failed) process.exit(1);
console.log('[check] 结构检查通过');
