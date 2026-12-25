// 模拟仪表通用真读取自测：抽取 simulator-single.html 脚本，桩 DOM 后断言扫描/分类
// 运行：node tests/simulator.test.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const html = readFileSync(new URL('../simulator-single.html', import.meta.url), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).sort((a, b) => b.length - a.length)[0];
new Function(script); // 语法检查

const ctx = () => new Proxy({}, {
  get: (t, k) => k in t ? t[k]
    : k === 'measureText' ? s => ({ width: String(s).length * 8 })
    : k === 'createLinearGradient' ? () => ({ addColorStop() {} })
    : k === 'createImageData' ? (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) })
    : () => {},
  set: (t, k, v) => (t[k] = v, true),
});
const els = {};
const el = id => ({ id, value: { soc: '86', spd: '0', volt: '7620' }[id] ?? '', textContent: '',
  width: 240, height: 320, style: {}, dataset: {}, getContext: ctx, addEventListener() {} });
globalThis.document = { getElementById: id => els[id] ??= el(id), createElement: () => el('c'),
  documentElement: { dataset: {} } };
globalThis.window = globalThis;
globalThis.matchMedia = () => ({ matches: false });
globalThis.Image = class { constructor() { this.complete = false; this.naturalWidth = 0; } set src(v) {} };
eval(script);
const scan = globalThis.__scanDescriptor, classify = globalThis.__classifyLayout;
assert.ok(scan && classify, '扫描/分类函数已暴露');

const VA = 0x0c028000;
// 合成明文：字符串/折线点在 0x800 区，描述符表放在非固定偏移 0x1234
function synth(tableOff, entries) {
  const plain = new Uint8Array(0x4000);
  const dv = new DataView(plain.buffer);
  let sp = 0x800;
  const putStr = s => { const o = sp; for (const c of s) plain[sp++] = c.charCodeAt(0); plain[sp++] = 0; sp = (sp + 3) & ~3; return o; };
  const putPts = pts => { const o = sp; for (const [x, y] of pts) { dv.setInt16(sp, x, true); dv.setInt16(sp + 2, y, true); sp += 4; } return o; };
  entries.forEach((e, i) => {
    const o = tableOff + i * 16;
    plain[o] = e.type; plain[o + 1] = e.b1 ?? 255;
    dv.setInt16(o + 2, e.x ?? 0, true); dv.setInt16(o + 4, e.y ?? 0, true);
    dv.setUint16(o + 6, e.color ?? 0xf800, true);
    dv.setInt16(o + 8, e.a ?? 0, true); dv.setInt16(o + 10, e.b ?? 0, true);
    let ptr = 0;
    if (e.type === 2) ptr = VA + putStr(e.str ?? '');
    if (e.type === 3) { ptr = VA + putPts(e.pts); dv.setInt16(o + 10, e.pts.length, true); }
    dv.setUint32(o + 12, ptr, true);
  });
  return { plain, dv };
}
const homeEntries = [
  { type: 1, x: 0, y: 0, a: 240, b: 320 },
  { type: 1, x: 6, y: 30, a: 92, b: 28 },
  { type: 1, x: 0, y: 248, a: 240, b: 72 },
  { type: 2, x: 12, y: 35, a: 0, str: 'OUTPUT' },
  { type: 2, x: 108, y: 35, a: 0, str: 'SPORT' },
  { type: 3, a: 5, pts: [[6, 40], [56, 40]] }, // 线宽5：旧固定校验(a≤4)曾整表拒绝
  { type: 3, a: 2, pts: [[8, 238], [92, 216], [184, 238]] },
  { type: 2, x: 8, y: 132, a: 0, str: 'POWER' },
  { type: 2, x: 6, y: 76, a: 2, b1: 52, str: '0.0' },
  { type: 2, x: 8, y: 256, a: 0, b1: 40, str: '' }, // 空字符串槽位合法
  { type: 2, x: 148, y: 100, a: 1, str: 'kW' },
  { type: 1, x: 52, y: 216, a: 118, b: 12 },
  { type: 1, x: 52, y: 216, a: 118, b: 12, b1: 32 },
  { type: 2, x: 192, y: 64, a: 1, b1: 36, str: '100%' },
];
// 1) 移位表（不在 0x1719a4）也能真读，条数/标签/线宽逐条对
{
  const { plain, dv } = synth(0x1234, homeEntries);
  const r = scan(plain, dv);
  assert.ok(r, '移位描述符表被扫到');
  assert.equal(r.off, 0x1234);
  assert.equal(r.entries.length, homeEntries.length);
  assert.equal(r.entries[3].str, 'OUTPUT');
  assert.equal(r.entries[5].a, 5);
  assert.deepEqual(r.entries[6].pts, [[8, 238], [92, 216], [184, 238]]);
}
// 2) 菜单式表（多矩形、仅2文字、无折线）不误判为主页描述符
{
  const menu = Array.from({ length: 20 }, (_, i) => ({ type: 1, x: 8, y: 10 + i * 14, a: 224, b: 12 }));
  menu.push({ type: 2, x: 8, y: 5, a: 0, str: 'STATUS' }, { type: 2, x: 196, y: 5, a: 0, str: 'READY' });
  const { plain, dv } = synth(0x2000, menu);
  assert.equal(scan(plain, dv), null, '菜单表不误判');
}
// 3) 主页表与菜单表同包时选主页表
{
  const a = synth(0x1234, homeEntries);
  const menu = Array.from({ length: 20 }, (_, i) => ({ type: 1, x: 8, y: 10 + i * 14, a: 224, b: 12 }));
  menu.push({ type: 2, x: 8, y: 5, a: 0, str: 'STATUS' }, { type: 2, x: 196, y: 5, a: 0, str: 'READY' });
  const b = synth(0x2000, menu);
  a.plain.set(b.plain.subarray(0x2000, 0x2000 + menu.length * 16), 0x2000);
  const r = scan(a.plain, a.dv);
  assert.ok(r && r.off === 0x1234, '同包选主页表');
}
// 4) 伪随机数据（模拟代码/图片区）不误判
{
  const plain = new Uint8Array(0x80000);
  let seed = 123456789;
  for (let i = 0; i < plain.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; plain[i] = seed >> 16; }
  assert.equal(scan(plain, new DataView(plain.buffer)), null, '随机数据不误判');
}
// 5) 分类：任意主壁纸尺寸都有去处，不再 unknown
assert.equal(classify(true, { w: 240, h: 118 }), 'descriptor');
assert.equal(classify(false, { w: 236, h: 94 }), 'framed');
assert.equal(classify(false, { w: 236, h: 114 }), 'framed');
assert.equal(classify(false, { w: 240, h: 290 }), 'glass');
assert.equal(classify(false, { w: 236, h: 160 }), 'silver');
assert.equal(classify(false, { w: 200, h: 100 }), 'wallpaper');
assert.equal(classify(false, { w: 240, h: 200 }), 'wallpaper');
assert.equal(classify(false, null), 'stock');

console.log('simulator.test.mjs 全部通过');

// 6) 注入代码动态覆盖层：合成Thumb代码（字符串簇+tick钩子BL+rect/label调用立即数）真提取
{
  const scanInj = globalThis.__scanInjectedOverlay;
  assert.ok(scanInj, '注入覆盖层扫描函数已暴露');
  const plain = new Uint8Array(0x20000);
  const dv = new DataView(plain.buffer);
  const code = 0x1f000, strBase = 0x1ff00;
  const strs = ['OUTPUT','REGEN','SPORT','SOC','BMS','POWER FLOW 10s','BAT','RANGE','USED','AVG','TIME','RATIO'];
  const strOff = {};
  let sp = strBase;
  for (const s of strs) { strOff[s] = sp; for (const c of s) plain[sp++] = c.charCodeAt(0); plain[sp++] = 0; }
  const hw = (o, v) => dv.setUint16(o, v, true);
  const movs = (o, r, imm) => { hw(o, 0x2000 | (r << 8) | imm); return o + 2; };
  const mov = (o, rd, rm) => { hw(o, 0x4600 | ((rd & 8) << 4) | (rm << 3) | (rd & 7)); return o + 2; };
  const movw = (o, r, imm) => { hw(o, 0xf240 | (((imm >> 11) & 1) << 10) | ((imm >> 12) & 0xf));
    hw(o + 2, (((imm >> 8) & 7) << 12) | (r << 8) | (imm & 0xff)); return o + 4; };
  const movt = (o, r, imm) => { hw(o, 0xf2c0 | (((imm >> 11) & 1) << 10) | ((imm >> 12) & 0xf));
    hw(o + 2, (((imm >> 8) & 7) << 12) | (r << 8) | (imm & 0xff)); return o + 4; };
  const bl = (o, target) => { let off = target - (o + 4);
    const S = off < 0 ? 1 : 0; if (S) off += 1 << 25;
    const I1 = (off >> 23) & 1, I2 = (off >> 22) & 1;
    hw(o, 0xf000 | (S << 10) | ((off >> 12) & 0x3ff));
    hw(o + 2, 0xd000 | ((I1 ^ S ? 0 : 1) << 13) | ((I2 ^ S ? 0 : 1) << 11) | ((off >> 1) & 0x7ff));
    return o + 4; };
  const strdSp = (o, rt, rt2) => { hw(o, 0xe9cd); hw(o + 2, (rt << 12) | (rt2 << 8)); return o + 4; };
  const strSp8 = (o, rt) => { hw(o, 0x9000 | (rt << 8) | 2); return o + 2; }; // [sp,#8]
  let o = code;
  const rectHelper = code + 0x800, labelHelper = code + 0x900;
  // 全屏底矩形 240x320
  o = movs(o, 2, 0); o = movs(o, 3, 0); o = movw(o, 0, 240); o = movw(o, 1, 320);
  o = strdSp(o, 0, 1); o = movs(o, 4, 0); o = strSp8(o, 4); o = bl(o, rectHelper);
  // 循环矩形：x=r6步进15，计数r7 0x71->0x80 共15个
  o = movs(o, 7, 0x71); o = movs(o, 6, 5);
  o = mov(o, 2, 6); o = movs(o, 3, 6); o = movs(o, 0, 13); o = movs(o, 1, 8);
  o = strdSp(o, 0, 1); o = movw(o, 4, 0x2945); o = strSp8(o, 4); o = bl(o, rectHelper);
  hw(o, 0x3701); o += 2;              // adds r7,#1
  hw(o, 0x2f80); o += 2;              // cmp r7,#0x80
  hw(o, 0xf106); hw(o + 2, 0x060f); o += 4; // add.w r6,r6,#15
  // 标尺底+填充矩形
  for (const [w] of [[194],[1]]) {
    o = movs(o, 2, 6); o = movs(o, 3, 170); o = movw(o, 0, w); o = movs(o, 1, 7);
    o = strdSp(o, 0, 1); o = movw(o, 4, 0x2945); o = strSp8(o, 4); o = bl(o, rectHelper);
  }
  // 12个标签
  strs.forEach((s, i) => {
    const va = VA + strOff[s];
    o = movw(o, 7, va & 0xffff); o = movt(o, 7, va >>> 16);
    o = movs(o, 2, 6 + (i % 3) * 66); o = movs(o, 3, 20 + Math.floor(i / 3) * 40);
    o = movw(o, 6, 0xfea0); o = strdSp(o, 6, 7); o = bl(o, labelHelper);
  });
  bl(0x1000, code); // tick钩子
  const r = scanInj(plain, dv, plain.length);
  assert.ok(r, '合成注入覆盖层被扫到');
  assert.equal(r.codeOff, code);
  assert.equal(r.labels.length, 12);
  assert.equal(r.labels[0].str, 'OUTPUT');
  assert.deepEqual([r.labels[0].x, r.labels[0].y], [6, 20]);
  assert.equal(r.rects.length, 4);
  assert.deepEqual([r.rects[0].w, r.rects[0].h], [240, 320]);
  assert.deepEqual([r.rects[1].count, r.rects[1].stepX], [15, 15]);
  // 无OUTPUT/REGEN字符串簇不误判
  const plain2 = new Uint8Array(0x20000);
  assert.equal(scanInj(plain2, new DataView(plain2.buffer), plain2.length), null);
}
console.log('注入覆盖层提取测试通过');

// 主壁纸校验补齐：Adler三处/纯色/载荷内扫描
assert.ok(html.includes('主壁纸Adler三处'), '模拟器查主壁纸Adler三处');
assert.ok(html.includes('主壁纸几乎纯色/全白'), '模拟器查纯色壁纸');
assert.ok(html.includes('off+48<1024+payload'), '模拟器只扫载荷内素材');
console.log('simulator wall validation assertions passed');
