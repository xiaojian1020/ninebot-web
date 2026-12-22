// 协议自测：抽取 index.html 内嵌脚本，桩掉 DOM 后断言关键协议字节。
// 运行：node tests/protocol.test.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(m => m[1]).sort((a, b) => b.length - a.length)[0];
new Function(script); // 语法检查

const el = () => ({
  style: {}, classList: { add() {}, remove() {} }, appendChild() {},
  querySelectorAll: () => [], querySelector: () => el(), files: [],
  textContent: '', innerHTML: '', disabled: false, value: 'MZMIX2024',
  scrollTop: 0, scrollHeight: 0,
  getContext: () => ({ clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fillText() {} }),
});
globalThis.document = { getElementById: () => el(), createElement: () => el(), querySelectorAll: () => [] };
Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
const lsStore = new Map();
globalThis.localStorage = {
  getItem: k => lsStore.has(k) ? lsStore.get(k) : null,
  setItem: (k, v) => lsStore.set(k, String(v)),
  removeItem: k => lsStore.delete(k),
};
globalThis.setInterval = () => 0;
globalThis.location = { search: '' };

const cut = script.indexOf('(function init(){');
eval(script.slice(0, cut) +
  ';globalThis.__x={md5,bytesToHex,Lighting,PowerPeak,DisplayCap,firmwareLabelBySha,REMOVED_TFT_SHA256,PROFILES,Bfg,rescueCatalog,rescueDefaultItem,mcuFirmwareIssue,storeKey,savedKeyFor,hasPersistedKey};');
const x = globalThis.__x;

assert.equal(x.bytesToHex(x.md5(new TextEncoder().encode('abc'))),
  '900150983cd24fb0d6963f7d28e17f72', 'MD5 向量');

const st = {
  parking: { zone: 0, mode: 1, r: 255, g: 105, b: 180, r2: 0, g2: 215, b2: 255, hz: 4 },
  running: { zone: 1, mode: 0, r: 255, g: 255, b: 255, r2: 0, g2: 0, b2: 0, hz: 4 },
};
assert.equal(x.bytesToHex(x.Lighting.setRequest(st)),
  '5aa5103e0170f10419ff69b400d7ff18ffffff000000a5', '灯效设置帧');

assert.equal(x.bytesToHex(x.PowerPeak.setRequest(
  { enabled: true, threshold: 50, mode: 1, r: 255, g: 105, b: 180, r2: 0, g2: 215, b2: 255, hz: 4 })),
  '5aa50b3e0170f503013219ff69b400d7ffa5', '功率爆闪设置帧');

assert.equal(x.bytesToHex(x.DisplayCap.setRequest(true)),
  '5aa5033e0170f70201a5', '显示修复设置帧');

assert.equal(
  x.firmwareLabelBySha('7b1fe3e991e46bd17ae0f5bfd817efcaa00b94a4c895b58752c1e3742321e6f5', 'DIS'),
  'MZMIX2024 · DIS · 恢复原厂固件 v601', '固件识别');

assert.equal(x.REMOVED_TFT_SHA256.size, 3, '禁用固件名单');

assert.equal(x.Bfg.expectedCore(0x50), 26000, 'BFG Profile 容量');
assert.equal(x.Bfg.expectedCore(0x52), 24500, 'BFG Profile 例外');
assert.equal(x.Bfg.nominalVoltage(0x51), 60, 'BFG 电压档');
assert.equal(x.Bfg.disTarget(0xC1, 48), 0xC3, 'DIS 电压目标');
assert.throws(() => x.Bfg.disTarget(0xC0, 48), 'DIS 配置无法识别应拒绝');
assert.equal(
  x.Bfg.resolveCapacity(26000, [[26000, 26000, -1], [26000, 1, 26000], [0, 0, 0], [0, 0, 0], [0, 0, 0]]).selected,
  26000, 'BFG 容量兼容识别');
assert.equal(x.Bfg.resolveMode({
  profile: 0x50, soc: 80, capacity: 26000, disBattery: 80, scannedCapacity: -1,
}).mode, 'standard', 'BFG 标准模式');
assert.equal(x.Bfg.resolveMode({
  profile: 0x50, soc: 80, capacity: 0, disBattery: 80, scannedCapacity: -1,
}).writeSupported, false, 'BFG 未验证组合禁止写入');

const profiles = Object.keys(x.PROFILES);
const items = profiles.flatMap(p => x.PROFILES[p].items);
assert.equal(profiles.length, 15, '方案数量');
assert.equal(items.length, 45, '固件数量'); // 含主题包/二级菜单三包
for (const item of items) {
  assert.match(item.sha, /^[0-9a-f]{64}$/, 'SHA 格式 ' + item.file);
  assert.ok(item.size > 0, '大小 ' + item.file);
}

assert.ok(!html.includes('id="tab-ntm"') && !html.includes('page-ntm') && !html.includes('ntmCard'), 'NTM主题页已删除');
// 首页无「不保存密钥」开关，配对/手动密钥默认自动保存到本机
assert.ok(!html.includes('noSaveKeyToggle') && !html.includes('noSaveKeyEnabled') && !html.includes('NO_SAVE_KEY_PREF'), '不保存密钥开关已删除');
assert.ok(!html.includes('不保存密钥'), '无不保存密钥文案残留');
lsStore.set('ninebot-no-save-key', '1'); // 旧版残留偏好不应阻止自动保存
assert.equal(x.storeKey('TESTSN12345678', new Uint8Array(16).fill(0xAB)), true, 'storeKey 自动保存');
assert.equal(lsStore.get('ninebot-key-TESTSN12345678'), 'ab'.repeat(16), '密钥写入 localStorage');
assert.equal(x.hasPersistedKey('TESTSN12345678'), true, '已保存密钥可检出');
assert.equal(x.bytesToHex(x.savedKeyFor('TESTSN12345678')), 'ab'.repeat(16), '已保存密钥可读回');
assert.ok(html.includes('id="currentCard"'), '电流调节卡片');
assert.ok(html.includes("'page-bfg':['bfgCard','currentCard']"), '电流调节在电量校准页 BFG 卡片之后');
assert.ok(!html.includes("'page-firmware':['fwCard','lightingCard','mz3Card','currentCard'"), '电流调节不在固件页');
assert.ok(html.includes('min="40" max="85"'), '电流 40-85A');
for (const m of ['M5 100','M3 95C Max','Mz3 30','N3 90']) assert.ok(html.includes(m), '适用车型 '+m);
assert.ok(html.includes('readRegister(DIS_BOARD,0xA6,2'), '电流检测读 DIS 0xA6');
assert.ok(html.includes('writeRegister(DIS_BOARD,0xA6,new Uint8Array([a&0xFF,0])'), '电流发送写 DIS 0xA6 小端');
assert.ok(!html.includes('电流协议未确认'), '无协议未确认残留');

// 救砖固件列表只提供恢复原厂固件：DIS 15 + TFT 5，不列改装/主题/解速/临时兼容包；另保留自定义 .bin 入口
const rescueDis = x.rescueCatalog('DIS'), rescueTft = x.rescueCatalog('TFT');
assert.equal(rescueDis.length, 15, '救砖 DIS 原厂条数');
assert.equal(rescueTft.length, 5, '救砖 TFT 原厂条数');
assert.equal(new Set([...rescueDis, ...rescueTft].map(e => e.key)).size, 20, '救砖 key 唯一');
for (const kind of ['DIS', 'TFT']) {
  const catalog = profiles.flatMap(pn => x.PROFILES[pn].items
    .filter(i => i.kind === kind && i.label.includes('恢复原厂'))
    .map(i => pn + '|' + i.label + '|' + i.file));
  const rescue = x.rescueCatalog(kind).map(e => e.profileName + '|' + e.item.label + '|' + e.item.file);
  assert.deepEqual(rescue, catalog, '救砖 ' + kind + ' 只列恢复原厂');
  for (const e of x.rescueCatalog(kind)) assert.ok(e.item.label.includes('恢复原厂'), '救砖只列原厂 ' + e.item.label);
}
// 共用原厂固件在每个车型下都要出现
assert.equal(rescueTft.filter(e => e.item.file === 'MZ3_30_TFT_v607_stock.bin').length, 4, 'TFT v607 原厂四车型齐全');
assert.equal(rescueDis.filter(e => e.item.file === 'MZMIX25_stock.bin').length, 2, 'DIS 原厂两车型齐全');
assert.equal(x.rescueDefaultItem('TFT').profileName, 'MZMIX2024', '救砖 TFT 默认车型');
assert.ok(x.rescueDefaultItem('TFT').item.label.includes('恢复原厂 v341'), '救砖 TFT 默认原厂 v341');
assert.equal(x.rescueDefaultItem('DIS').profileName, 'MZMIX2024', '救砖 DIS 默认车型');
assert.ok(x.rescueDefaultItem('DIS').item.label.includes('恢复原厂固件 v601'), '救砖 DIS 默认原厂 v601');
assert.ok(html.includes('id="rescueFwCount"'), '救砖固件条数提示');
assert.ok(html.includes("createElement('optgroup')"), '救砖固件按车型分组');
assert.ok(html.includes('id="rescueFile"') && html.includes('id="rescueFileRow"'), '救砖有自定义 .bin 入口');
assert.ok(html.includes("customOpt.value='__custom__'"), '救砖下拉有自定义选项');
assert.ok(html.includes('slot.fw={data,name:file.name,sha,label,custom:true}'), '自定义 .bin 载入当前槽位');
assert.ok(html.includes("if(slot.fw&&slot.fw.custom) sel.value='__custom__'"), '切换类型不覆盖自定义槽位');
assert.ok(html.includes("kind==='TFT'&&REMOVED_TFT_SHA256.has(sha)"), '救砖自定义拦截禁用固件');
assert.ok(html.includes('DIS 15 条 / TFT 5 条'), '救砖原厂条数文案');
assert.ok(html.includes('id="wsHazard">实车双闪</button>'), '工坊实车双闪按钮');
assert.ok(html.includes('setLightingSettings({parking:amber(0),running:amber(1)})'), '双闪两区琥珀爆闪');
assert.ok(html.includes('mode:1,r:255,g:176,b:0'), '双闪琥珀色爆闪模式');
assert.ok(html.includes('for(let n=5;n>0;n--)'), '双闪 5 秒');
assert.ok(html.includes('await client.setLightingSettings(original)'), '双闪后恢复原灯效');
assert.ok(html.includes('左右转向灯无已知蓝牙协议'), '转向灯协议边界说明');
assert.ok(!html.includes('模拟急刹双闪'), '无模拟双闪残留');

// MCU 主控写入（Trace debug 协议移植，未实车验证）
assert.ok(html.includes('id="fileMcu"') && html.includes('id="btnWriteMcu"'), 'MCU 槽位');
assert.ok(html.includes('<option value="2" selected>0x02</option>'), 'MCU 默认地址 0x02');
assert.ok(html.includes('<option value="32">0x20</option>') && html.includes('<option value="33">0x21</option>'), 'MCU 地址候选');
assert.ok(html.includes('自动（trans_mode 2→1→3）'), 'MCU 自动方案顺序');
assert.ok(html.includes('MCU 刷坏无法通过蓝牙恢复，必须拆机重烧'), 'MCU 强警告');
assert.ok(html.includes("modalConfirm('二次确认 · MCU 高风险'"), 'MCU 双重确认');
assert.ok(html.includes('async runMcuOta(board, firmware, scheme'), 'MCU OTA 入口');
assert.ok(html.includes('writeMcuBlocks') && html.includes('writeMcuFlat'), 'MCU 分块/平铺');
assert.ok(x.mcuFirmwareIssue('a.nb', 100000), 'MCU 拦截 .nb');
assert.ok(x.mcuFirmwareIssue('a.bin', 100), 'MCU 拦截过小');
assert.ok(x.mcuFirmwareIssue('a.bin', 9*1024*1024), 'MCU 拦截超过 8MB');
assert.equal(x.mcuFirmwareIssue('a.bin', 100000), null, 'MCU 正常文件放行');
console.log('protocol.test.mjs: all assertions passed');
