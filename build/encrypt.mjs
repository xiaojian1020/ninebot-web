#!/usr/bin/env node
/**
 * 明文 JS → 加密载荷 + 域名锁加载器
 *
 * 设计目标：
 * 1. 开发时在 src/ 写明文模块
 * 2. 发布时用本脚本生成与现有 index.html 同风格的加密 <script>
 * 3. 仅在 allowed-hosts.json 列出的域名解密执行
 *
 * 当前状态：骨架已就绪。
 * 完整加密算法需与现有 __NBX1__ 加载器保持一致后才能替换生产产物。
 * 在算法对齐完成前，pack.mjs 会继续使用仓库中已有的加密 index.html。
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');

const hostsPath = join(__dirname, 'allowed-hosts.json');
const ALLOWED_HOSTS = JSON.parse(readFileSync(hostsPath, 'utf8'));

/**
 * 占位加密：目前只做 base64 + 简单混淆，方便流水线跑通。
 * TODO: 替换为与现网 __NBX1__ 完全一致的 XOR/PRNG/压缩算法。
 */
function encryptPayload(plainJs) {
  const buf = Buffer.from(plainJs, 'utf8');
  // 简单可逆变换，仅用于骨架验证
  const key = 0x5a;
  const out = Buffer.alloc(buf.length);
  for (let i = 0; i < buf.length; i++) {
    out[i] = buf[i] ^ ((key + i) & 0xff);
  }
  return out.toString('base64');
}

function makeLoader(b64Payload, hosts) {
  const hostsJson = JSON.stringify(hosts);
  return `/*__NBX1__*/(function(){
  var _h=${hostsJson};
  if(_h.indexOf(location.hostname)<0)return;
  // TODO: 在此替换为与生产环境一致的解密逻辑
  try {
    var raw=atob(${JSON.stringify(b64Payload)});
    var key=0x5a, o='';
    for(var i=0;i<raw.length;i++) o+=String.fromCharCode(raw.charCodeAt(i)^((key+i)&255));
    var s=document.createElement('script');
    s.textContent=o;
    document.currentScript.parentNode.insertBefore(s,document.currentScript.nextSibling);
    s.remove();
  } catch(e) {}
})();`;
}

function main() {
  const plainPath = join(DIST, 'app.plain.js');
  if (!existsSync(plainPath)) {
    console.error('[encrypt] 找不到 dist/app.plain.js');
    console.error('          请先完成模块打包，或暂时继续使用现有加密 index.html');
    process.exitCode = 1;
    return;
  }

  const plain = readFileSync(plainPath, 'utf8');
  const payload = encryptPayload(plain);
  const loader = makeLoader(payload, ALLOWED_HOSTS);

  if (!existsSync(DIST)) mkdirSync(DIST, { recursive: true });
  writeFileSync(join(DIST, 'app.encrypted.js'), loader, 'utf8');
  console.log('[encrypt] 已生成 dist/app.encrypted.js');
  console.log('[encrypt] 允许域名:', ALLOWED_HOSTS.join(', '));
}

main();
