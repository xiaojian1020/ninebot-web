// 协议自测：抽取 index.html 内嵌脚本，桩掉 DOM 后断言关键协议字节。
// 运行：node tests/protocol.test.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const rawHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
// 源码加密混淆：内嵌脚本为加密载荷，执行加载器捕获解密后脚本再断言
assert.ok(rawHtml.includes('__NBX1__'), '脚本加密载荷标记');
for (const plain of ['class BleClient', 'wsNosPatch', 'let authBusy', 'const PROFILES', 'contextmenu', '暂不对外公布\'', 'ninebot-ws-unlocked']) {
  assert.ok(!rawHtml.includes(plain), '明文不外露: ' + plain);
}
const decodeLoader = code => {
  let captured = null;
  const fakeDoc = {
    createElement: () => ({ textContent: '', remove() {} }),
    currentScript: { parentNode: { insertBefore: el => { captured = el.textContent; } }, nextSibling: null },
  };
  new Function('document', 'location', code)(fakeDoc, { hostname: 'xiaojian1020.github.io' });
  assert.ok(captured, '加载器解密注入');
  return captured;
};
// 域名锁：克隆到其他域名不执行
{
  let ran = false;
  const loader = [...rawHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
  new Function('document', 'location', loader)(
    { createElement: () => ({ remove() {} }), currentScript: { parentNode: { insertBefore: () => { ran = true; } }, nextSibling: null } },
    { hostname: 'clone.example.com' });
  assert.equal(ran, false, '域名锁拦截克隆站');
  // Cloudflare Pages 新站域名放行：4 个加载器全部解密注入
  for (const code of [...rawHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])) {
    let injected = false;
    new Function('document', 'location', code)(
      { createElement: () => ({ textContent: '', remove() {} }), currentScript: { parentNode: { insertBefore: () => { injected = true; } }, nextSibling: null } },
      { hostname: 'ninebot-web.pages.dev' });
    assert.equal(injected, true, '域名锁放行 ninebot-web.pages.dev');
  }
}
const html = rawHtml.replace(/<script>([\s\S]*?)<\/script>/g,
  (m, code) => '<script>' + (code.includes('__NBX1__') ? decodeLoader(code) : code) + '</script>');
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
  ';globalThis.__x={md5,bytesToHex,Lighting,StandbyLight,RegenLight,PowerPeak,srgbToLed,ledToSrgb,encodeLedColors,decodeLedColors,DisplayCap,firmwareLabelBySha,REMOVED_TFT_SHA256,PROFILES,Bfg,rescueCatalog,rescueDefaultItem,mcuFirmwareIssue,storeKey,savedKeyFor,hasPersistedKey,WS_NEW_THEMES,WS_PV_THEMES,wsApplyNewTheme,ws565,WS_DESC_OFF,WS_MENU_TABLE_OFF,WS_LABEL_OFF,wsRgb,wsApplyRgbDescriptor,wsDarkenHex,wsNosInspect,wsNosPatch,wsNosHeaderCrcOf,wsNosEncMovw,wsNosVaToOff,WS_NOS,lastSetting,saveLastSetting,FW_STALL_TIMEOUT,fwDecodeB64,wsLzoEncode,wsLzoDecodeCount,wsApplyWeatherShield,WS_WEATHER_WARN_OFF,wsSampledCrc32,healthJudge,errText,BleClient,client,wsLink,stopWsLink,waitForBleIdle,storedDeviceName,rememberDeviceName,sleep,setOtaForTest:v=>{otaInProgress=v}};');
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

// 灯条颜色校正：调色板 sRGB -> LED 线性占空比（固件无伽马），读回逆变换
assert.deepEqual([0xff,0x69,0xb4].map(x.srgbToLed), [0xff,0x24,0x74], '粉色 ff69b4 线性化');
assert.deepEqual([0x87,0xce,0xfa].map(x.srgbToLed), [0x3e,0x9d,0xf4], '天蓝 87cefa 线性化');
assert.equal(x.srgbToLed(0), 0, '黑不变');
assert.equal(x.srgbToLed(255), 255, '满值不变');
assert.equal(x.srgbToLed(128), 55, '中灰 128 线性化约 21% 占空比');
for (let v = 0; v <= 255; v++) {
  assert.ok(Math.abs(x.ledToSrgb(x.srgbToLed(v)) - v) <= 14, '颜色往返量化误差有界 ' + v);
  if (v > 0) assert.ok(x.srgbToLed(v) >= x.srgbToLed(v - 1), '线性化单调 ' + v);
}
assert.deepEqual(
  x.encodeLedColors({ r: 255, g: 105, b: 180, r2: 0, g2: 215, b2: 255 }),
  { r: 255, g: 36, b: 116, r2: 0, g2: 173, b2: 255 }, '双色统一校正');
assert.deepEqual(
  x.decodeLedColors({ r: 255, g: 36, b: 116, r2: 0, g2: 173, b2: 255 }),
  { r: 255, g: 105, b: 180, r2: 0, g2: 215, b2: 255 }, '读回逆变换还原调色板色');
assert.ok(html.includes('encodeLedColors({zone') && html.includes('decodeLedColors(raw)')
  && html.includes('encodeLedColors(') && html.includes('decodeLedColors(snap.settings)'),
  'P档/行车/待机/功率爆闪发送校正与读回逆变换已接线');

assert.equal(x.bytesToHex(x.DisplayCap.setRequest(true)),
  '5aa5033e0170f70201a5', '显示修复设置帧');

// 待机灯 BL（F1）：扩展写 len11 42 4C R G B mode freq R2 G2 B2 A5
// mode A0灭/A1常亮/A2呼吸/A3爆闪/A4双色交替/A5彩虹，freq=Hz 1-10；
// 读 len6 42 4C 00 00 00 A5，回 len11 全参数
const sb = { enabled: true, mode: 1, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 0x44, g2: 0x55, b2: 0x66 };
assert.equal(x.bytesToHex(x.StandbyLight.setRequest(sb)),
  '5aa50b3e0170f1424c112233a104445566a5', '待机灯写入帧（常亮 len11）');
assert.equal(x.bytesToHex(x.StandbyLight.setRequest({ ...sb, mode: 2 })),
  '5aa50b3e0170f1424c112233a204445566a5', '待机灯写入帧（呼吸）');
assert.equal(x.bytesToHex(x.StandbyLight.setRequest({ ...sb, mode: 3, hz: 10 })),
  '5aa50b3e0170f1424c112233a30a445566a5', '待机灯写入帧（爆闪 10Hz）');
assert.equal(x.bytesToHex(x.StandbyLight.setRequest({ ...sb, mode: 4 })),
  '5aa50b3e0170f1424c112233a404445566a5', '待机灯写入帧（双色交替）');
assert.equal(x.bytesToHex(x.StandbyLight.setRequest({ ...sb, mode: 5 })),
  '5aa50b3e0170f1424c112233a504445566a5', '待机灯写入帧（彩虹）');
assert.equal(x.bytesToHex(x.StandbyLight.setRequest({ ...sb, enabled: false, mode: 4 })),
  '5aa50b3e0170f1424c112233a004445566a5', '待机灯写入帧（关=灭，忽略模式）');
assert.equal(x.bytesToHex(x.StandbyLight.readRequest()),
  '5aa5063e0170f1424c000000a5', '待机灯读取帧');
assert.deepEqual(x.StandbyLight.parseReply(new Uint8Array(
  [0x5A, 0xA5, 11, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA4, 4, 0x44, 0x55, 0x66, 0xA5])),
  { enabled: true, mode: 4, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 0x44, g2: 0x55, b2: 0x66, legacy: false },
  '待机灯回执解析（双色交替全参数）');
assert.deepEqual(x.StandbyLight.parseReply(new Uint8Array(
  [0x5A, 0xA5, 11, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA0, 4, 0x44, 0x55, 0x66, 0xA5])),
  { enabled: false, mode: 0, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 0x44, g2: 0x55, b2: 0x66, legacy: false },
  '待机灯回执解析（灭）');
assert.equal(x.StandbyLight.isReply(new Uint8Array(
  [0x5A, 0xA5, 11, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA6, 4, 0x44, 0x55, 0x66, 0xA5])),
  false, '待机灯回执拒绝 A6');
// 旧 BL 固件兼容：len7 写/回，只常亮/灭+主色
assert.equal(x.bytesToHex(x.StandbyLight.setLegacyRequest(sb)),
  '5aa5073e0170f1424c112233a1a5', '待机灯旧固件写入帧 len7');
assert.equal(x.bytesToHex(x.StandbyLight.setLegacyRequest({ ...sb, enabled: false })),
  '5aa5073e0170f1424c112233a0a5', '待机灯旧固件写入帧 len7 灭');
assert.deepEqual(x.StandbyLight.parseReply(new Uint8Array(
  [0x5A, 0xA5, 7, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA1, 0xA5])),
  { enabled: true, mode: 1, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 255, g2: 255, b2: 255, legacy: true },
  '待机灯旧固件回执解析 len7');
assert.ok(x.StandbyLight.sameState({ ...sb, mode: 4 },
  { enabled: true, mode: 1, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 255, g2: 255, b2: 255, legacy: true }),
  '旧固件降级只比常亮+主色');
assert.ok(html.includes('setLegacyRequest') && html.includes('旧待机灯固件只支持常亮/灭+主色')
  && html.includes('落盘无回执，重启后读取仍一致才算保存成功')
  && html.includes('encodeLedColors(Lighting.defaultState(zone))')
  && html.includes('const z=decodeLedColors(raw)'),
  '旧固件降级/落盘回执文案/恢复默认伽马/体检逆变换已接线');
assert.ok(html.includes('zoneStandby') && html.includes('待机灯（蓝牙连接未开机）')
  && html.includes('standbyMode') && html.includes('双色交替') && html.includes('彩虹')
  && html.includes('standbyColor2') && html.includes('standbyHz')
  && html.includes('btnStandbyApply') && html.includes('btnStandbyRead')
  && html.includes('重启回粉'), '待机灯入口/五模式/双色/频率/持久化文案');


// 动能回收灯 RG（F1）：扩展写 len11 52 47 R G B mode freq R2 G2 B2 A5
// mode B0灭/B1常亮/B2呼吸/B3爆闪/B4双色交替/B5彩虹，freq=Hz 1-10；
// 读 len6 52 47 00 00 00 A5，回 len11 全参数；持久化同待机灯落 LFX1
assert.equal(x.bytesToHex(x.RegenLight.setRequest(sb)),
  '5aa50b3e0170f15247112233b104445566a5', '动能回收灯写入帧（常亮 len11）');
assert.equal(x.bytesToHex(x.RegenLight.setRequest({ ...sb, mode: 2 })),
  '5aa50b3e0170f15247112233b204445566a5', '动能回收灯写入帧（呼吸）');
assert.equal(x.bytesToHex(x.RegenLight.setRequest({ ...sb, mode: 3, hz: 10 })),
  '5aa50b3e0170f15247112233b30a445566a5', '动能回收灯写入帧（爆闪 10Hz）');
assert.equal(x.bytesToHex(x.RegenLight.setRequest({ ...sb, mode: 4 })),
  '5aa50b3e0170f15247112233b404445566a5', '动能回收灯写入帧（双色交替）');
assert.equal(x.bytesToHex(x.RegenLight.setRequest({ ...sb, mode: 5 })),
  '5aa50b3e0170f15247112233b504445566a5', '动能回收灯写入帧（彩虹）');
assert.equal(x.bytesToHex(x.RegenLight.setRequest({ ...sb, enabled: false, mode: 4 })),
  '5aa50b3e0170f15247112233b004445566a5', '动能回收灯写入帧（关=灭，忽略模式）');
assert.equal(x.bytesToHex(x.RegenLight.readRequest()),
  '5aa5063e0170f15247000000a5', '动能回收灯读取帧');
assert.deepEqual(x.RegenLight.parseReply(new Uint8Array(
  [0x5A, 0xA5, 11, 0x01, 0x3E, 0x71, 0xF1, 0x52, 0x47, 0x11, 0x22, 0x33, 0xB4, 4, 0x44, 0x55, 0x66, 0xA5])),
  { enabled: true, mode: 4, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 0x44, g2: 0x55, b2: 0x66 },
  '动能回收灯回执解析（双色交替全参数）');
assert.equal(x.RegenLight.isReply(new Uint8Array(
  [0x5A, 0xA5, 11, 0x01, 0x3E, 0x71, 0xF1, 0x52, 0x47, 0x11, 0x22, 0x33, 0xB6, 4, 0x44, 0x55, 0x66, 0xA5])),
  false, '动能回收灯回执拒绝 B6');
assert.equal(x.RegenLight.isReply(new Uint8Array(
  [0x5A, 0xA5, 11, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA4, 4, 0x44, 0x55, 0x66, 0xA5])),
  false, '动能回收灯不认待机灯回执');
assert.ok(x.RegenLight.sameState({ ...sb, mode: 4 },
  { enabled: true, mode: 4, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 0x44, g2: 0x55, b2: 0x66 }),
  '动能回收灯 sameState');
assert.ok(html.includes('zoneRegen') && html.includes('动能回收灯')
  && html.includes('regenMode') && html.includes('regenColor2') && html.includes('regenHz')
  && html.includes('btnRegenApply') && html.includes('btnRegenRead')
  && html.includes('重启不丢失'), '动能回收灯入口/五模式/双色/频率/持久化文案');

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
assert.equal(items.length, 46, '固件数量'); // 含主题包/二级菜单三包/群友包
const qunyou = x.PROFILES['MZMIX2024'].items.find(i => i.sub === '群友包 别乱刷');
assert.ok(qunyou, '24 MZMIX 群友包条目');
assert.equal(qunyou.kind, 'TFT', '群友包 TFT');
assert.equal(qunyou.label, 'TFT · 群友包别乱刷', '群友包条目名');
assert.equal(qunyou.file, 'TFT_MZMIX24_v341_Unit02_SwapTFT_V5_PurpleNOS_13s_200ms_FramedMenu_blueEncrypt.bin', '群友包文件名');
assert.equal(qunyou.sha, '92eec4f023f5dc05cd74f124e0126c65ce4650dc249df814a49657b459fe3199', '群友包 SHA');
assert.equal(qunyou.size, 1804592, '群友包大小');
assert.equal(qunyou.b64, 1, '群友包 base64 资产');
assert.deepEqual([...x.fwDecodeB64(new TextEncoder().encode('AAEC\nAw=='))], [0,1,2,3], 'base64 固件解码');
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
// 断电恢复：原版无保存帧，网页记住上次设置供一键重发；电流绑定不能是死代码
assert.ok(html.includes('function initCurrent(){'), '电流初始化函数');
assert.ok(html.includes('initCurrent();'), '电流初始化被调用');
assert.ok(!/return new Promise[\s\S]{0,900}\$\('currentRange'\)\.oninput/.test(html), '电流绑定不在 timedConfirm return 之后');
assert.ok(html.includes('id="btnCurrentRestore"'), '恢复上次电流按钮');
assert.ok(html.includes('关空开/断电后'), '断电恢复提示');
x.saveLastSetting('TESTSN12345678', { current: 85, bfgProfile: 0x50 });
assert.equal(x.lastSetting('TESTSN12345678').current, 85, '记住上次电流');
assert.equal(x.lastSetting('TESTSN12345678').bfgProfile, 0x50, '记住上次 Profile');
assert.equal(x.lastSetting('OTHERSN0000000'), null, '按 SN 隔离上次设置');
assert.ok(html.includes('id="autoRestoreToggle"'), '自动恢复开关');
assert.ok(html.includes('async function autoRestoreSettings()'), '自动恢复函数');
assert.ok((html.match(/await autoRestoreSettings\(\);/g)||[]).length>=2, '登录与配对后自动恢复');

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
assert.ok(html.includes("if(slot.customPending||(slot.fw&&slot.fw.custom)) sel.value='__custom__';"), '切换类型不覆盖自定义槽位');
assert.ok(html.includes("kind==='TFT'&&REMOVED_TFT_SHA256.has(sha)"), '救砖自定义拦截禁用固件');
assert.ok(html.includes('DIS 15 条 / TFT 5 条'), '救砖原厂条数文案');
assert.ok(html.includes('id="wsHazard">实车双闪</button>'), '工坊实车双闪按钮');
assert.ok(html.includes('setLightingSettings({parking:amber(0),running:amber(1)})'), '双闪两区琥珀爆闪');
assert.ok(html.includes('mode:1,r:255,g:176,b:0'), '双闪琥珀色爆闪模式');
assert.ok(html.includes('for(let n=5;n>0;n--)'), '双闪 5 秒');
assert.ok(html.includes('await client.setLightingSettings(original)'), '双闪后恢复原灯效');
assert.ok(html.includes('左右转向灯无已知蓝牙协议'), '转向灯协议边界说明');
assert.ok(!html.includes('模拟急刹双闪'), '无模拟双闪残留');
// 工坊设计层级 + 预览/固件描述符一致性（2026-12-22）
assert.ok(html.includes('ws-theme-grid') && html.includes('custom_asuka_banner.png'), '工坊主题卡片网格');
// 只改明日香分框+菜单预览图：用该主题预览图（banner），自选壁纸仍优先，其余不变
assert.equal(x.WS_PV_THEMES.asuka.wallCustom, 'firmware/custom_asuka_banner.png', '明日香主题预览图=banner');
assert.ok(html.includes('const src=wsPv.wallUrl||wsPreviewWallSrc()'), '预览用主题图、自选优先');
assert.ok(!html.includes('wsThemePreviewSrc'), '无其他主题预览改动残留');
// 分框+菜单生成默认图同步预览主题图：仅该形态走 wallCustom，自选壁纸优先，其余形态仍 th.wall
assert.ok(html.includes('wsPortraitLzpi(cfg.pw,cfg.ph,budget,cfg.framedMenu)'), '生成传分框菜单标记');
assert.ok(html.includes('const src=wsPreviewWallSrc()'), 'overlay 生成默认图=预览图同源');
assert.ok(html.includes('let img=wsWallImage; // 自选壁纸优先'), '生成自选壁纸优先');
assert.ok(html.includes('未选壁纸时用明日香主题图裁切写入（与预览一致）'), '生成默认图说明与预览一致');
// 未上传壁纸用预览图（2026-12-25）：预览/模板生成/overlay 生成同一来源函数，自选优先
assert.ok(html.includes('function wsPreviewWallSrc()'), '预览图来源统一函数');
assert.equal((html.match(/wsPreviewWallSrc\(\)/g)||[]).length, 5, '预览+overlay+模板+快换四处同源调用');
assert.ok(html.includes('未选壁纸时用预览图裁切写入（与预览一致）'), '未选图用预览图文案');
assert.ok(!html.includes('该主题预览无主题图'), '透明/银灰已有预览壁纸无例外文案');
assert.ok(!html.includes('未选壁纸时保留模板原壁纸'), '无保留模板原壁纸旧文案残留');
assert.ok(html.includes('function wsCompressWall(img,w,h,budget)') && html.includes('wsPaletteQuantize'), '壁纸压缩链含调色板量化兜底');
assert.ok(html.includes('绝不出超槽包') && html.includes('已中止生成，请换更简单的图片'), '塞不进中止生成不出超槽包');
// 氮气补丁头部 CRC 必须与标准采样 CRC 一致（尾部掩码 ~4095；原厂包实证）
assert.ok(!html.includes('end&~4096'), '无错误尾部掩码残留');
{
  const plain=new Uint8Array(1804892);
  for(let i=0;i<plain.length;i+=997) plain[i]=(i>>3)&255;
  const parts=[];
  for(let i=0x400;i<plain.length;i+=0x1000) parts.push(plain[i]);
  for(let i=0xfff;i<plain.length;i+=0x1000) parts.push(plain[i]);
  for(let i=Math.floor(plain.length/0x1000)*0x1000;i<plain.length;i++) parts.push(plain[i]);
  // 与 wsCrc32 相同多项式独立复算
  let c=0xffffffff;
  for(const v of parts){ c^=v; for(let k=0;k<8;k++) c=c&1?0xedb88320^(c>>>1):c>>>1; }
  assert.equal(x.wsNosHeaderCrcOf(plain,1024,plain.length-1024),(c^0xffffffff)>>>0,'氮气补丁头部CRC=标准采样CRC');
}
// 预览切换性能：预加载解码 + 节点缓存 + 菜单/SVG 不重复重建
assert.ok(html.includes('function wsPreloadPreviewImages()') && html.includes('requestIdleCallback(wsPreloadPreviewImages'), '主题预览图空闲预加载');
assert.ok(html.includes('const wsThemeBtns=') && html.includes('wsThemeBtns.forEach'), '主题按钮节点缓存');
assert.ok(html.includes('if(wsPv.menuFramed!==framed)'), '菜单预览只在形态变化时重建');
assert.ok(html.includes('if(L.dataset.key!==lineKey)'), '预览边框线只在配色变化时重建');
assert.ok(html.includes('id="wsPvWallImg" alt="" draggable="false" decoding="async"'), '预览图异步解码');
assert.ok(html.includes('wsPv.wallToken') && html.includes('pre.onload=swap'), '新图解码好再换上不闪空');
assert.ok(html.includes('模板清单（已有 / 缺口）') && html.includes('自定义银灰 / 透明'), '工坊模板清单与缺口说明');
assert.ok(html.includes("descHome('F2Z110','ASUKA','#180818','#ff5d39','#291020'"), '明日香二级预览色=描述符RGB565展开');
assert.ok(html.includes("'#7b3ca4'") && !html.includes("'#7b3ca5'"), '初号机紫=描述符展开值');
assert.ok(html.includes("el.style.clipPath=clip||'none'"), '预览框默认方角不漏CSS切角');
assert.ok(html.includes("kind==='eva01'||kind==='asukaMenu')?'0':'2px'"), '描述符布局NOS槽方角');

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
assert.ok(html.includes('v2.9.4') && html.includes('versionCode>86'), 'v2.9.4 版本');
assert.ok(html.includes('3fe2124b494fe8e9a001c9b6fc512995f04c1e97057f73c4704e0db46cd1bed0'), 'MZMIX2024 新 TFT sha');
assert.ok(html.includes('f2zLightingCard') && html.includes('F2Z_110MAX_DIS_2401_lighting_base.bin'), 'F2z110Max 灯效生成');
assert.ok(html.includes("'page-firmware':['fwCard','lightingCard','f2zLightingCard','mz3Card','customFwCard']"), 'F2z 灯效卡片在固件页清单内（漏登记会留在页面外不显示）');
assert.ok(html.includes("$('f2zLightingCard').style.display=(fwSeg==='DIS'&&profile==='F2z 110 Max')?'block':'none'"), 'F2z 灯效卡片仅该方案 DIS 段显示');
assert.ok(html.includes("startsWith('0KDK')"), 'F2z 灯效 0KDK 门槛');
assert.ok(html.includes('F90M/Fz110 锁定 128B'), 'F90M 128B 分帧');
assert.ok(html.includes("'N9DF':'F90 / F90M / Fz110'"), 'N9DF 车型名在识别表');
assert.ok(html.includes('灯效底包由春知寒整理提供'), '春知寒署名（网页）');
assert.ok(html.includes('isF2zLightingPackage(sel)') && html.includes('请先切换到 F2z 110 Max 方案'), '自定义槽拦灯效包查方案');
assert.ok(html.includes('data-ws-view="menu"') && html.includes('二级菜单预览'), '工坊二级菜单预览切换');
assert.ok(html.includes('id="wsMenuPv"') && html.includes('功率限制') && html.includes('动能回收') && html.includes('装饰条'), '二级菜单预览固件菜单项');
assert.ok(html.includes('.ws-stage{position:sticky'), '工坊预览舞台吸顶，往下滑仍可见');
assert.ok(html.indexOf('id="wsStage"')<html.indexOf('ws-theme-tabs ws-theme-grid'), '预览在主题网格上方，进工坊先见预览');

// 新设计六模板：描述符坐标不变，只换配色/标签（2026-12-22）
for (const k of ['glacier','molten','sakura','aurora','abyss','mono']) {
  assert.ok(html.includes(`data-ws-theme="${k}"`), '新模板卡片 '+k);
  assert.ok(html.includes(`<option value="${k}">`), '新模板选项 '+k);
  assert.ok(x.WS_NEW_THEMES[k], '新模板定义 '+k);
  assert.equal(x.WS_NEW_THEMES[k].codeL.length, 6, '左标签同槽长 '+k);
  assert.equal(x.WS_NEW_THEMES[k].codeR.length, 5, '右标签同槽长 '+k);
}
assert.ok(html.includes('新设计六模板') && html.includes('坐标不变'), '新模板清单说明');
assert.ok(html.includes('wsNewWallCanvas') && html.includes('wsApplyNewTheme(plain'), '设计壁纸与配色写入生成');
{
  // 构造二级菜单模板明文骨架：描述符旧色 + 菜单表旧色 + 标签槽，验证只改颜色/标签
  const plain = new Uint8Array(0x1bac60 + 64);
  const dv = new DataView(plain.buffer);
  const old = [0x1843,0xfae7,0x2884,0xfae7,0xfae7,0xfae7,0xfae7,0xfae7,0xfae7,0xfae7,0xfae7,0xfae7,
    0xfdca,0xfdca,0xfae7,0xfae7,0xfdca,0xfae7,0xa1e5,0xfae7,0xffff,0xfae7,0xfdca,0xfdca];
  old.forEach((c,i)=>{ plain[x.WS_DESC_OFF+i*16]=1; plain[x.WS_DESC_OFF+i*16+2]=i; dv.setUint16(x.WS_DESC_OFF+i*16+6,c,true); });
  for (let off=x.WS_MENU_TABLE_OFF; off+16<=0x1bac60; off+=16) {
    plain[off]=1; dv.setUint16(off+6,0xfae7,true);
  }
  plain.set(new TextEncoder().encode('F2Z110'), x.WS_LABEL_OFF);
  plain.set(new TextEncoder().encode('ASUKA'), x.WS_LABEL_OFF+8);
  const before = plain.slice();
  const applied = x.wsApplyNewTheme(plain, 'glacier');
  assert.equal(applied.desc, 24, '描述符24条');
  assert.ok(applied.menu >= 30, '菜单表配色替换数');
  assert.equal(dv.getUint16(x.WS_DESC_OFF+6,true), x.ws565(x.WS_NEW_THEMES.glacier.panel), '面板色写入');
  assert.equal(dv.getUint16(x.WS_DESC_OFF+16+6,true), x.ws565(x.WS_NEW_THEMES.glacier.frame), '内框色写入');
  assert.equal(dv.getUint16(x.WS_DESC_OFF+18*16+6,true), x.ws565(x.WS_NEW_THEMES.glacier.slot), 'NOS槽色写入');
  assert.equal(dv.getUint16(x.WS_DESC_OFF+20*16+6,true), 0xffff, 'NOS%白色保留');
  assert.equal(new TextDecoder().decode(plain.subarray(x.WS_LABEL_OFF,x.WS_LABEL_OFF+6)), 'MZ-ICE', '左标签写入');
  assert.equal(new TextDecoder().decode(plain.subarray(x.WS_LABEL_OFF+8,x.WS_LABEL_OFF+13)), 'ICE01', '右标签写入');
  // 坐标等非颜色字节不变
  for (let i=0;i<24;i++) assert.equal(plain[x.WS_DESC_OFF+i*16+2], before[x.WS_DESC_OFF+i*16+2], '坐标字节不变 #'+i);
  assert.throws(()=>x.wsApplyNewTheme(before.slice(),'nope'), '未知模板拒绝');
  const bad = before.slice(); bad[x.WS_DESC_OFF+6] ^= 0xff;
  assert.throws(()=>x.wsApplyNewTheme(bad,'glacier'), '描述符不匹配中止');
}


// RGB 调色：主色/副色预览与生成同步（2026-12-22）
assert.ok(html.includes('id="wsRgbOn"') && html.includes('id="wsRgbPrimary"') && html.includes('id="wsRgbAccent"'), 'RGB调色器控件');
assert.ok(html.includes('type="color" id="wsRgbPrimary"') && html.includes('type="color" id="wsRgbAccent"'), 'RGB主副色选择器');
assert.ok(html.includes('RGB 主色') && html.includes('已同步'), 'RGB生成同步文案');
assert.ok(html.includes("wsRgbActive()"), 'RGB生效判定');
{
  const plain = new Uint8Array(0x1bac60 + 64);
  const dv = new DataView(plain.buffer);
  const old = [0x1843,0xfae7,0x2884,0xfae7,0xfae7,0xfae7,0xfae7,0xfae7,0xfae7,0xfae7,0xfae7,0xfae7,
    0xfdca,0xfdca,0xfae7,0xfae7,0xfdca,0xfae7,0xa1e5,0xfae7,0xffff,0xfae7,0xfdca,0xfdca];
  old.forEach((c,i)=>dv.setUint16(x.WS_DESC_OFF+i*16+6,c,true));
  for (let off=x.WS_MENU_TABLE_OFF; off+16<=0x1bac60; off+=16) { plain[off]=1; dv.setUint16(off+6,0xfae7,true); }
  x.wsRgb.primary='#ff00aa'; x.wsRgb.accent='#00ffcc';
  const applied=x.wsApplyRgbDescriptor(plain);
  assert.ok(applied.menu>=10,'RGB菜单表替换');
  assert.equal(dv.getUint16(x.WS_DESC_OFF+16+6,true),x.ws565('#ff00aa'),'RGB主色写内框');
  assert.equal(dv.getUint16(x.WS_DESC_OFF+3*16+6,true),x.ws565('#ff00aa'),'RGB主色写标签');
  assert.equal(dv.getUint16(x.WS_DESC_OFF+5*16+6,true),x.ws565('#00ffcc'),'RGB副色写分隔线');
  assert.equal(dv.getUint16(x.WS_DESC_OFF+18*16+6,true),x.ws565(x.wsDarkenHex('#00ffcc',0.45)),'RGB副色暗版写NOS槽');
  assert.equal(dv.getUint16(x.WS_DESC_OFF+6,true),x.ws565(x.wsDarkenHex('#ff00aa',0.12)),'RGB面板为主色暗版');
  assert.equal(dv.getUint16(x.WS_DESC_OFF+12*16+6,true),0xfdca,'RGB不改数值色');
}

// 免责声明功能来处：页脚与首次弹窗均须标注（2026-12-22）
for (const source of [
  '本网页基于开源项目 EVWD1337/NinebotDebug（作者：EVWD1337）',
  'sunce66666666/Ninebot-BFG-Calibration（作者：极光枫叶good）',
  'Anmoeny/NinebotLab（作者：Anmoeny）二次开发；电流调节来自闪骑 APK（作者：乐干面）',
]) {
  assert.equal(html.split(source).length - 1, 2, '免责声明来处两处齐全：' + source);
}

// 氮气条修复补丁（evatft NOS 阈值补丁移植，2026-12-22）
assert.ok(html.includes('id="wsNosFile"') && html.includes('id="wsNosBoost"') && html.includes('id="wsNosActive"'), '氮气条补丁控件');
assert.ok(html.includes('id="wsBarPos"') && html.includes('id="wsBarRegen"'), '分段功率条上限控件');
assert.ok(html.includes('id="wsNosGenerate"') && html.includes('id="wsNosDownload"') && html.includes('id="wsNosFlash"'), '补丁生成/下载/刷入按钮');
assert.ok(html.includes('氮气条修复补丁（evatft NOS 阈值补丁移植）'), '补丁来处标注');
assert.ok(html.includes("doubleConfirm('TFT 显示屏（蓝牙）',gen.name,gen.data.length,{profile:'MZMIX2024'})"), '补丁刷入双重确认');
assert.ok(html.includes('id="wsFuseNos"') && html.includes('生成时一并打补丁，不用单独选文件'), '氮气补丁融合开关');
assert.ok(html.includes('wsFuseNosPatch(out,name)') && (html.match(/await wsFuseNosPatch\(out,name\)/g)||[]).length===2, '模板与 overlay 生成均融合补丁');
assert.ok(html.indexOf('id="wsFuseNos"') < html.indexOf('id="wsGenerate"'), '融合参数在生成设置区');
assert.ok(html.indexOf('id="wsNosBoost"') < html.indexOf('id="wsNosFile"'), '阈值参数与单独入口共用且在生成前');
{
  // 合成 evatft 明文骨架：签名入口 + NOS 文案块 + 分段条 movw，验证检测/补丁/二次修改
  const plain = new Uint8Array(1791276);
  const dv = new DataView(plain.buffer);
  plain.set(new TextEncoder().encode('RAW4TFT\0'), 0);
  dv.setUint32(12, plain.length - 1024, true);
  dv.setUint32(24, 1024, true);
  dv.setUint32(44, 341, true);
  plain.set(new TextEncoder().encode('TFTAPP'), 48);
  const hexB = h => Uint8Array.from(h.match(/../g).map(v => parseInt(v, 16)));
  const pctOff = x.wsNosVaToOff(x.WS_NOS.pctVa), stOff = x.wsNosVaToOff(x.WS_NOS.statusVa);
  plain.set(hexB('08b5fff7edff1ae000bf00bf00bf'), pctOff);
  plain.set(hexB('70b5144672f0d2ff0c4d2d68'), stOff);
  plain.set(hexB('b0f5006f'), stOff + 20);           // Boost 原厂 800W 指令形态
  plain[stOff + 26] = 32; plain[stOff + 27] = 0x28;  // cmp Active 32
  plain[pctOff + 114] = 45; plain[pctOff + 115] = 0x2d;
  plain.set(hexB('4e4f532043484152474500004e4f532052454144590000bf4e4f532041435449564500004e4f5320424f4f53540000bf4e4f5320454d5054590000bf'),
    x.wsNosVaToOff(x.WS_NOS.strBlockVa));
  plain.set(x.wsNosEncMovw(7, 15000), x.wsNosVaToOff(x.WS_NOS.barPosVa));
  plain.set(x.wsNosEncMovw(7, 4000), x.wsNosVaToOff(x.WS_NOS.barRegVa));
  plain.set(x.md5(plain.subarray(1024)), 28);
  dv.setUint32(16, x.wsNosHeaderCrcOf(plain, 1024, plain.length - 1024), true);
  const info = x.wsNosInspect(plain);
  assert.equal(info.full, true, '合成包完整 NOS');
  assert.equal(info.boostW, 800, '检测 Boost 原厂值');
  assert.equal(info.activeW, 32, '检测 Active 原厂值');
  assert.equal(info.barFound, true, '检测分段功率条');
  assert.equal(info.barPosW, 15000, '检测正功率上限');
  assert.equal(info.barRegenW, 4000, '检测动能回收上限');
  assert.equal(info.headerOk, true, '合成包头部 CRC');
  assert.equal(info.md5Ok, true, '合成包 payload MD5');
  const r = x.wsNosPatch(plain, {wantNos:true, boostW:1200, activeW:50, wantBar:true, posW:18000, regenW:5000});
  assert.equal(r.noop, false, '补丁生成');
  assert.equal(r.mode, 'nos+bar', '补丁模式');
  const j = x.wsNosInspect(r.data);
  assert.equal(j.canRepatch, true, '补丁后可二次修改');
  assert.equal(j.boostW, 1200, '补丁后 Boost');
  assert.equal(j.activeW, 50, '补丁后 Active');
  assert.equal(j.barPosW, 18000, '补丁后正功率上限');
  assert.equal(j.barRegenW, 5000, '补丁后回收上限');
  assert.equal(j.headerOk, true, '补丁后头部 CRC 重算');
  assert.equal(j.md5Ok, true, '补丁后 payload MD5 重算');
  const r2 = x.wsNosPatch(r.data, {wantNos:true, boostW:900, activeW:40, wantBar:true, posW:18000, regenW:5000});
  assert.equal(r2.mode, 'nos-again', '二次改阈值模式');
  const k = x.wsNosInspect(r2.data);
  assert.equal(k.boostW, 900, '二次改 Boost');
  assert.equal(k.activeW, 40, '二次改 Active');
  assert.equal(x.wsNosPatch(r2.data, {wantNos:true, boostW:900, activeW:40, wantBar:true, posW:18000, regenW:5000}).noop,
    true, '参数一致 noop');
  const rf = x.wsNosPatch(plain, {wantNos:true, boostW:800, activeW:32, wantBar:true, posW:15000, regenW:4000, forceNos:true});
  assert.equal(rf.noop, false, '融合生成默认阈值也注入修复补丁');
  assert.equal(x.wsNosInspect(rf.data).canRepatch, true, '融合补丁后可二次修改');
  assert.throws(() => x.wsNosPatch(plain, {wantNos:true, boostW:40000, activeW:50, wantBar:false, posW:15000, regenW:4000}),
    'NOS 阈值越界拒绝');
  assert.throws(() => x.wsNosPatch(plain, {wantNos:false, boostW:800, activeW:32, wantBar:true, posW:70000, regenW:4000}),
    '分段条上限越界拒绝');
  const stock = plain.slice(); stock.fill(0, pctOff, pctOff + 16); stock.fill(0, stOff, stOff + 16);
  stock.set(x.md5(stock.subarray(1024)), 28);
  new DataView(stock.buffer).setUint32(16, x.wsNosHeaderCrcOf(stock, 1024, stock.length - 1024), true);
  assert.equal(x.wsNosInspect(stock).full, false, '无 NOS 函数不完整');
  assert.equal(x.wsNosPatch(stock, {wantNos:true, boostW:1200, activeW:50, wantBar:false, posW:15000, regenW:4000}).noop,
    true, '无 NOS 函数拒绝处理');
}

// 明日香分框主页 + 二级菜单（NbMenu 嵌入，未实车验证）
assert.ok(html.includes('id="wsFramedMenu"') && html.includes('分框+菜单'), '分框+菜单开关');
assert.ok(html.includes('function wsFramedMenu()'), '分框菜单判定');
assert.ok(html.includes("theme==='asuka'&&(!menu||wsFramedMenu())"), '分框菜单预览保留分框主页');
assert.ok(html.includes('menu:true,framedMenu:true'), '分框菜单生成配置走 overlay+菜单');
assert.ok(html.includes('(!cfg.glass&&!cfg.framedMenu)'), '菜单嵌入允许分框主页路径');
assert.ok(html.includes('_FramedMenu') && html.includes('NbMenu 二级菜单已嵌入，未实车验证'), '分框菜单文件名与未验证标注');
assert.ok(html.includes("theme==='asuka'&&$('wsMenu').checked&&!wsFramedMenu()"), '分框菜单不冒充 RGB 描述符调色');


// 采样 CRC 按载荷长度算，TEA 填充字节不计入（明日香 pad=1 实证，旧公式误判好包）
assert.ok(html.includes('1024+payload<=plain.length?1024+payload:plain.length'), '采样CRC按载荷末端算');
assert.ok(!html.includes('plain.subarray(Math.floor(plain.length/0x1000)*0x1000)'), '采样CRC不再按明文全长算');

// 全站密码门已删（2026-12-25 主人要求）：进私用链接直接进站，只弹免责声明
assert.ok(!rawHtml.includes('id="siteGate"') && !html.includes('siteGate'), '全站密码门已移除');
assert.ok(!html.includes('initSiteGate') && !html.includes('访问密码'), '密码校验逻辑已移除');
assert.ok(html.includes("localStorage.removeItem('ninebot-site-unlocked')"), '旧解锁状态进站清理');
assert.ok(!rawHtml.includes('id="discExit"') && rawHtml.includes('id="discOk"'), '声明退出按钮已删、继续保留');
console.log('site gate removed assertions passed');

// 工坊密码门已去掉：点工坊直接进入
assert.ok(!html.includes('id="wsGateModal"') && !html.includes('暂不对外公布'), '工坊密码弹窗已移除');
assert.ok(!html.includes('wsUnlocked') && !html.includes('openWsGate') && !html.includes('wsGateHash'), '工坊门禁逻辑已移除');
assert.ok(html.includes("localStorage.removeItem('ninebot-ws-unlocked')")
  && !/localStorage\.(getItem|setItem)\('ninebot-ws-unlocked'/.test(html)
  && !html.includes('ninebot-ws:'), '工坊解锁键仅进站清理、密码校验已移除');
assert.ok(html.includes("data-page=\"workshop\"") && html.includes('id="page-workshop"'), '工坊页签与页面保留');

// 认证竞态：连接/登录与配对互斥，认证中禁用配对按钮
assert.ok(html.includes('let authBusy=false'), 'authBusy锁');
assert.ok(html.includes('if(!client.identity||authBusy||rescueRunning) return'), 'doPair互斥');
assert.ok(html.includes('otaInProgress||authBusy||rescueRunning'), '认证中禁用配对按钮');

// Bluefy 下载：iOS 走系统分享保存到文件，普通浏览器 a[download] 必须挂载到页面
assert.ok(html.includes('async function downloadBin(data,name)'), 'downloadBin下载助手');
assert.ok(html.includes('navigator.share({files:[file],title:name})'), 'iOS分享保存');
assert.ok(html.includes('document.body.appendChild(a)'), '下载链接挂载到页面');
assert.ok(html.includes('downloadBin(wsGenerated.data,wsGenerated.name)'), '工坊下载走downloadBin');
assert.ok(html.includes('downloadBin(wsNosGenerated.data,wsNosGenerated.name)'), '补丁下载走downloadBin');
assert.ok(!html.includes('a.download=wsGenerated.name; a.click()'), '旧未挂载下载已删');

// BFG/仪表电压写入反馈：状态必须显示在校准页，按钮可点说明原因，取消/失败有提示
assert.ok(html.includes('id="bfgStatus"'), '校准页可见状态行');
assert.ok(html.includes('function bfgStatus(msg)'), 'bfgStatus同步校准页与首页状态');
assert.ok(html.includes("b.id==='btnBfgRead'||b.id==='btnBfgWriteProfile'||b.id==='btnBfgWriteDis') b.disabled=otaInProgress||panelBusy"), '写入按钮未读/未认证也可点并提示');
assert.ok(html.includes('还没读取电量参数，未写入'), '未读取点写入有提示');
assert.ok(html.includes('未连接认证，未写入'), '未认证点写入有提示');
assert.ok(html.includes('已取消写入仪表电压档位，未发送'), '取消仪表电压写入有提示');
assert.ok(html.includes("'写入仪表电压档位失败',bfgStatus"), '仪表电压写入失败显示在校准页');
assert.ok(html.includes("'写入 Profile 失败',bfgStatus"), 'Profile写入失败显示在校准页');
assert.ok(html.includes('四项固件版本未全部命中白名单'), '白名单未命中明示版本');
assert.ok(html.includes('仍实验写入'), '白名单未命中可强确认实验写入');
assert.ok(!html.includes('本次未发送写入指令。当前版本'), '白名单不再硬拦截');
assert.ok(html.includes('可能断电保持，但断电保持未实车验证'), '仪表电压持久化未验证标注');

console.log('protocol.test.mjs: all assertions passed');
assert.ok(html.includes('车端延迟保存约 8 秒'), '仪表电压延迟保存提示');
assert.ok(html.includes('const waits=[1000,2000,3000,3000,3000,3000]'), '仪表电压回读等满16秒');
assert.ok(html.includes('超出已观测的单字节范围'), '仪表配置高字节非零拒绝');
assert.ok(html.includes('车端可能把仪表配置回退到计量档位'), '计量档位不一致警告');

// 原生App桥适配：有桥走原生BLE（原仓库GATT协议），无桥不覆盖Web Bluetooth
assert.ok(html.includes('window.__NB_NATIVE_APP__=true'), '原生桥标记');
assert.ok(html.includes('if(!hasNative) return'), '无原生桥时适配层不生效');
assert.ok(html.includes("Object.defineProperty(navigator,'bluetooth'"), '原生桥注入navigator.bluetooth');
assert.ok(html.includes("call('requestDevice'"), '桥扫描');
assert.ok(html.includes("call('connect'"), '桥连接');
assert.ok(html.includes("call('startNotifications'"), '桥通知');
assert.ok(html.includes("call('write'"), '桥写入');
assert.ok(html.includes("window.__NB.call('saveDownload'"), 'App内下载保存');
assert.ok(html.indexOf('__NB_NATIVE_APP__') < html.indexOf('class BleClient'), '桥适配在BleClient之前');
console.log('native bridge assertions passed');
assert.ok(html.includes('html.app-mode .tabs{position:fixed'), 'App底部导航');
assert.ok(html.includes("classList.add('app-mode')"), 'App模式标记');
console.log('app layout assertions passed');

// 为爱发电赞赏：悬浮入口已删（2026-12-25 主人要求），关于区二维码 + 点击放大保留
assert.ok(!html.includes('sponsorFab'), '赞赏悬浮入口已删');
assert.ok(html.includes('id="sponsorImg" src="data:image/jpeg;base64,'), '关于区赞赏二维码内嵌');
assert.ok(html.includes('给曾小健赞赏'), '赞赏二维码说明');
assert.ok(html.includes("$('sponsorImg').onclick=sponsorOpen"), '点关于区二维码放大');
assert.ok(rawHtml.includes('--nav-bg:rgba(11,18,32,.82)'), '第一版UI深色液态玻璃');
assert.ok(rawHtml.includes('.tabs{position:fixed;top:auto;left:14px;right:14px;bottom:calc(14px + env(safe-area-inset-bottom))'), '底部悬浮导航定位');
assert.ok(!rawHtml.includes('.rescue-actions{position:fixed'), '救砖操作条不悬浮');
assert.ok(!rawHtml.includes('body:has(#page-rescue.active)'), '救砖页无悬浮留白/抬升规则');
assert.ok(rawHtml.indexOf('id="rescueDownloads"') < rawHtml.indexOf('class="rescue-actions"') && rawHtml.indexOf('class="rescue-actions"') < rawHtml.indexOf('id="rescueTutorialModal"'), '救砖操作条在救砖卡片内');
assert.ok(!rawHtml.includes('safe - area'), 'safe-area 未被压缩拆坏');
assert.ok(!rawHtml.includes('safe - area'), 'CSS压缩不得拆坏safe-area-inset-bottom');
assert.ok((rawHtml.match(/env\(safe-area-inset-bottom\)/g)||[]).length >= 5, 'safe-area定位全部完好');
console.log('sponsor assertions passed');

assert.equal(x.FW_STALL_TIMEOUT,25000,'固件下载停滞超时');
assert.ok(!html.includes('jsdelivr.net/gh/xiaojian1020')&&!html.includes('gh-proxy'),'私有仓库失效镜像已移除（jsdelivr 仅用于公开仓版本检查兜底）');
assert.ok(html.includes('resp.body.getReader()'),'固件流式下载报进度');
assert.equal((rawHtml.match(/class="tab-ic"/g)||[]).length,5,'底部导航五个统一SVG图标');
assert.ok(rawHtml.includes('.tabs .tab-ic{width:23px;height:23px'), '导航图标统一尺寸描边');
assert.ok(!rawHtml.includes("#tab-home::before{content:'⌂'}"), '旧字符图标已移除');
console.log('nav icon assertions passed');
assert.ok(html.includes("var theme=saved||'dark'"), '默认深色与预览一致');
assert.ok(rawHtml.includes('class="eyebrow">NINEBOT'), '眉题NINEBOT');
assert.ok(rawHtml.includes('连接车辆，刷写固件，校准参数。'), '短副标题与预览一致');
assert.ok(rawHtml.includes('class="eyebrow">FIRMWARE')&&rawHtml.includes('class="eyebrow">WORKSHOP'), '每页页头');
assert.ok(!rawHtml.includes('quickCard')&&!html.includes('quick-row'), '快捷操作已删除');
assert.ok(rawHtml.includes('<span>校准</span>'), '底栏短标签校准');
console.log('preview align assertions passed');
assert.ok(rawHtml.includes('作者抖音：<a href="https://v.douyin.com/EdCBURpiABE/"'), '关于区作者抖音链接');
assert.ok(rawHtml.includes('>屋顶拾荒人</a>'), '作者抖音名字可点击');
console.log('douyin assertions passed');
// 打开速度优化：工坊懒初始化、上游/SW 延后、赞赏码瘦身
assert.ok(html.includes('function ensureWorkshop()'), '工坊懒初始化');
assert.ok(html.includes("if(name==='workshop') ensureWorkshop();"), '进工坊页才初始化');
assert.ok(!html.includes('initRescue();\n  initWorkshop();'), '启动不初始化工坊');
assert.ok(html.includes('deferIdle(()=>{'), 'SW/上游检查延后到空闲');
assert.ok((rawHtml.match(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/)[1].length) < 36000, '赞赏码已压缩瘦身');
assert.ok(rawHtml.includes('.ws-stage .ws-dash-wrap{width:min(100%,172px)'), '工坊悬浮预览缩小');
// 固件页 C 版分段切换：车辆卡/换车型/DIS-TFT-自定义/标签写入行
assert.ok(rawHtml.includes('id="fwVehicleState"')&&!rawHtml.includes('btnFwConnect')&&!html.includes('去连接'),'固件页车辆状态卡无去连接按钮');
assert.ok(rawHtml.includes('id="fwProfileName"')&&rawHtml.includes('id="btnFwProfile"'),'固件页车型行与换车型');
assert.equal((rawHtml.match(/data-fwseg=/g)||[]).length,3,'固件页三段切换');
assert.ok(html.includes("let fwSeg='DIS'")&&html.includes('function setFwSeg(seg)'),'固件分段状态');
assert.ok(html.includes('prof.items.filter(item=>item.kind===fwSeg)'),'固件按 DIS/TFT 过滤');
assert.ok(html.includes("$('customFwCard').style.display=fwSeg==='custom'?'block':'none'"),'自定义段显示自定义固件卡');
assert.ok(html.includes('function fwTag(item)')&&html.includes('function fwSub(item)'),'固件标签与说明');
assert.ok(rawHtml.includes('.fw-seg button.active')&&rawHtml.includes('.fw-write'),'固件分段与写入按钮样式');
console.log('firmware C layout assertions passed');

// UI 12项优化 + bug修复（2026-12-25）
assert.equal((rawHtml.match(/class="ver-pill">v2\.9\.4</g)||[]).length,5,'五页胶囊统一v2.9.4');
assert.ok(rawHtml.includes('id="btnBackTop"')&&html.includes("$('btnBackTop').onclick"),'回顶部按钮');
assert.ok(rawHtml.includes('button{min-height:44px}'),'点击区≥44');
assert.ok(rawHtml.includes('#bfgCard:not(.bfg-read) .bfg-extra{display:none}')&&html.includes("classList.add('bfg-read')"),'校准空态折叠读取后展开');
assert.ok(rawHtml.includes('button:disabled{opacity:.55;color:var(--muted)'),'禁用态统一灰色');
assert.equal((rawHtml.match(/data-ws-step=/g)||[]).length,0,'工坊1-5步骤导航已删');
assert.ok(!rawHtml.includes('ws-stepnav'),'工坊步骤导航样式已删');
assert.ok(rawHtml.includes('.ws-stage.ws-compact .ws-view-tabs{max-width:min(100%,172px)'),'悬浮预览缩放时切换钮不溢出');
assert.ok(rawHtml.includes('class="rescue-intro"'),'救砖说明拆短句');
assert.ok(rawHtml.includes('--blob-opacity:.38'),'浅色降曝');
assert.ok(rawHtml.includes('.sponsor-qr{width:min(180px,60vw)}')&&rawHtml.includes('class="about-disclaimer"'),'关于二维码缩小声明折叠');
assert.ok(rawHtml.includes('.ws-stage.ws-compact .ws-dash-wrap{width:min(100%,172px);padding:6px;transform:translateY(-56px) scale(.42)}'),'工坊预览滚动缩小transform');
assert.ok(rawHtml.includes('input::placeholder{color:#8fa3ba'),'占位字提亮');
assert.ok(html.includes("const lc=$('logCard'); if(lc) $('page-'+name).appendChild(lc);"),'日志卡校准页也显示');
assert.ok(html.includes("'page-home':['btWarn'"),'蓝牙警告只在首页');
console.log('ui12 assertions passed');

// 按钮 A 版清爽胶囊全站 + 救砖 SN 留空（2026-12-25 主人选定）
assert.ok(rawHtml.includes('button{border-radius:999px'),'全站按钮胶囊圆角');
assert.ok(rawHtml.includes('button.primary{border:0;color:#fff;background:linear-gradient(90deg,#2563eb,#0ea5e9)'),'主按钮蓝青渐变胶囊');
assert.ok(rawHtml.includes('button.danger,button.fw-danger{color:#fda4af'),'危险按钮玫瑰描边胶囊');
assert.ok(rawHtml.includes('#fwButtons .fwbtn{border-radius:24px'),'固件列表行不胶囊化');
assert.ok(rawHtml.includes('.ws-theme-grid button{border-radius:16px'),'工坊主题卡不胶囊化');
assert.ok(rawHtml.includes('.kind-toggle{gap:4px;padding:5px;border-radius:999px'),'救砖 DIS/TFT 胶囊轨道');
assert.ok(rawHtml.includes('.kind-toggle button.active{background:linear-gradient(90deg,#38bdf8,#22d3ee);color:#082f49'),'救砖类型选中青胶囊');
assert.ok(rawHtml.includes('#btnRescueStart{width:100%;min-height:68px'),'开始救砖大胶囊');
assert.ok(rawHtml.includes('id="rescueSn"')&&rawHtml.includes('value="" placeholder="输入 14 位序列号"'),'救砖序列号留空');
assert.ok(!rawHtml.includes('value="0WDAL2420J5383"'),'救砖序列号不预填');
assert.ok(rawHtml.includes('id="rescueSnCount">0 / 14<'),'救砖序列号计数');
assert.ok(html.includes("cnt.textContent=sn.length+' / 14'"),'救砖序列号计数随输入更新');
console.log('button A assertions passed');

// 全局液态玻璃（2026-12-25 主人确认预览上线）
assert.ok(rawHtml.includes('.switch{width:51px!important;height:31px!important'),'开关苹果51x31');
assert.ok(rawHtml.includes('.switch input:checked + i{background:#34c759}'),'开关苹果绿');
assert.ok(rawHtml.includes('transition:left .5s var(--spring),width .35s var(--spring)'),'开关弹簧过渡');
assert.ok(rawHtml.includes('.switch input:active + i:after{width:34px!important}'),'开关按住拉长');
assert.ok(rawHtml.includes('backdrop-filter:blur(28px) saturate(210%)'),'液态玻璃模糊饱和');
console.log('liquid glass assertions passed');

// 滑动控件液态玻璃重做（2026-12-25 主人确认预览上线）
assert.ok(rawHtml.includes('input[type=range]::-webkit-slider-runnable-track{height:12px'),'滑杆12px玻璃轨道');
assert.ok(rawHtml.includes('input[type=range]{-webkit-appearance:none;appearance:none;height:44px'),'滑杆44px触控透明底');
assert.ok(rawHtml.includes('transform:translateX(calc(var(--seg-i)*100%))'),'分段玻璃滑块真滑动');
assert.ok(rawHtml.includes('.ws-theme-tabs.ws-mode-tabs button[data-ws-mode].active{background:transparent!important'),'模式页签实色块删除');
assert.ok(html.includes("setProperty('--seg-i'"),'分段滑块位置同步');
assert.ok(html.includes("setProperty('--p'"),'滑杆填充百分比同步');
console.log('slider glass assertions passed');

// UI polish + bottom nav display fix (2026-12-25, direct ship)
assert.ok(rawHtml.includes('.ws-scale{display:grid;grid-template-columns:auto 1fr auto'),'画面缩放滑杆网格不挤压');
assert.ok(rawHtml.includes('#wsWallReset{grid-column:1/-1'),'重置按钮整行');
assert.ok(rawHtml.includes('.tabs::before{top:6px;bottom:6px'),'底栏滑块内收');
assert.ok(rawHtml.includes('rgba(16,26,46,.92)'),'底栏深色不透明玻璃');
assert.ok(rawHtml.includes('input[type=text],input[type=number],input[type=password],select,textarea{font-size:16px}'),'输入框16px防iOS缩放');
console.log('ui polish assertions passed');

// firmware cards redo + dark bottom nav fix (2026-12-25, direct ship)
assert.ok(rawHtml.includes('#fwButtons{gap:0;overflow:hidden;border-radius:24px'),'固件改分组清单容器');
assert.ok(rawHtml.includes('#fwButtons .fwbtn{position:relative;min-height:78px'),'固件紧凑行');
assert.ok(rawHtml.includes('border-radius:0!important'),'固件行去巨型胶囊');
assert.ok(rawHtml.includes('#fwButtons .fwbtn:has(.fw-tag.unlock)::before{background:#fb7185}'),'固件左侧状态色条');
assert.ok(rawHtml.includes('html[data-theme="dark"] .tabs::before{top:10px;bottom:10px;left:11px'),'深色底栏滑块内收');
assert.ok(rawHtml.includes('rgba(9,15,28,.98)'),'深色底栏不透明');
console.log('firmware card + dark nav assertions passed');

// 版本检查文案去“上游”字样（2026-12-25 主人要求）
assert.ok(!html.includes('上游')&&!rawHtml.includes('上游'),'网页文案无上游字样');
assert.ok(html.includes("log('版本检查：已是最新')"),'最新日志文案');
assert.ok(html.includes('安卓版已更新到 v${info.versionName}'),'新版提示文案');
assert.ok(html.includes("log('版本检查：发现新版 v'+info.versionName)"),'发现新版日志文案');
console.log('version wording assertions passed');

// 版本检查多源兜底（2026-12-25 主人报 HTTP 503：单源 raw 在其网络下回 503）
assert.ok(html.includes('https://cdn.jsdelivr.net/gh/EVWD1337/NinebotDebug@main/version.json'),'版本检查 jsDelivr 兜底源');
assert.ok(html.includes('https://cdn.statically.io/gh/EVWD1337/NinebotDebug/main/version.json'),'版本检查 statically 兜底源');
assert.ok(!html.includes('版本检查失败'),'版本检查全失败静默不刷日志');
console.log('version check fallback assertions passed');

// 按钮边边修复（2026-12-25 主人要求，直接上线）
assert.ok(rawHtml.includes('button{border-width:.5px!important'),'按钮发丝边');
assert.ok(rawHtml.includes('.ws-theme-grid button{border-radius:18px!important}'),'主题卡不胶囊化');
assert.ok(rawHtml.includes('width:calc((100% - 6px)/var(--seg-n) - 4px)'),'分段滑块内收');
assert.ok(rawHtml.includes('transform:translateX(calc(var(--seg-i)*(100% + 4px)))'),'分段滑块步距');
assert.ok(rawHtml.includes('width:calc((100% - 18px)/var(--seg-n) - 6px)'),'底栏滑块内收');
assert.ok(rawHtml.includes('transform:translateX(calc(var(--seg-i)*(100% + 8px)))'),'底栏滑块步距');
console.log('button edge assertions passed');

// 开关圆钮贴边修复（2026-12-25 主人截图指出）
assert.ok(rawHtml.includes('.switch{width:56px!important;height:34px!important'),'开关轨道56x34');
assert.ok(rawHtml.includes('.switch i:after{width:26px!important;height:26px!important;top:4px;left:4px'),'圆钮26px四周内收4px');
assert.ok(rawHtml.includes('.switch input:checked + i:after{left:26px!important}'),'开态圆钮右内收4px');
assert.ok(rawHtml.includes('.switch input:checked:active + i:after{left:18px!important}'),'按住拉长仍右内收4px');
console.log('switch knob inset assertions passed');

// 深色底栏双边修复（2026-12-25）
assert.ok(rawHtml.includes('html[data-theme="dark"] .tabs::before{border:0!important'),'深色底栏滑块无描边');
assert.ok(rawHtml.includes('html[data-theme="dark"] .tabs{border:.5px solid rgba(255,255,255,.10)!important'),'深色底栏单发丝边');
console.log('dark bottom nav edge assertions passed');

// 苹果液态玻璃开关（2026-12-25 主人视频）：胶囊钮、按下膨胀透镜、松手弹簧
assert.ok(rawHtml.includes('.switch i:after{width:34px!important;height:26px!important;top:4px;left:4px'),'开关胶囊钮34x26内收4px');
assert.ok(rawHtml.includes('.switch input:checked + i:after{left:18px!important}'),'开态胶囊钮右内收4px');
assert.ok(rawHtml.includes('.switch.sw-press i:after{width:46px!important;height:42px!important;top:-4px;left:-2px'),'按下膨胀透镜超出轨道');
assert.ok(rawHtml.includes('.switch.sw-press input:checked + i:after{left:12px!important}'),'开态按下透镜右探');
assert.ok(rawHtml.includes('backdrop-filter:blur(1.5px) saturate(190%)'),'透镜玻璃折射');
console.log('apple liquid switch assertions passed');

// 浅色禁用按钮看不清修复（2026-12-25 主人截图）
assert.ok(rawHtml.includes('html[data-theme="light"] button.primary:disabled'),'浅色禁用主按钮单独规则');
assert.ok(rawHtml.includes('color:rgba(24,44,70,.66)!important'),'浅色禁用按钮可读灰字');
assert.ok(rawHtml.includes('color:rgba(205,224,246,.66)!important'),'深色禁用按钮可读字');
assert.ok(rawHtml.includes('button:disabled,button.primary:disabled,button.danger:disabled,button.fw-danger:disabled{opacity:1!important'),'禁用按钮取消整体透明度');
console.log('disabled button readability assertions passed');

// 开关玻璃透镜重做（2026-12-25 主人视频逐帧对照）
assert.ok(rawHtml.includes('.switch:has(>input:checked){--sw-x:14px}'),'开关位置变量');
assert.ok(rawHtml.includes('width:54px!important;height:42px!important;top:-4px'),'按下透镜54x42超出轨道');
assert.ok(rawHtml.includes('backdrop-filter:blur(.6px) saturate(125%) brightness(1.05)'),'透镜折射');
assert.ok(rawHtml.includes('transform:translateX(calc(var(--sw-x) - 10px))'),'透镜居中膨胀');
assert.ok(html.includes('swDrag={s,input,id:e.pointerId'),'开关拖动跟手');
assert.ok(html.includes("input.dispatchEvent(new Event('change',{bubbles:true}))"),'拖动落位触发change');
console.log('switch glass lens redo assertions passed');

// 开关透镜 v3（2026-12-25 主人第二段视频）：透镜大于轨道、中心透明透轨道色、快速膨胀
assert.ok(rawHtml.includes('width:62px!important;height:46px!important;top:-6px'),'按下透镜62x46大于轨道');
assert.ok(rawHtml.includes('transform:translateX(calc(var(--sw-x) - 14px))'),'透镜居中膨胀v3');
assert.ok(rawHtml.includes('backdrop-filter:blur(.35px) saturate(230%) contrast(1.10) brightness(1.07)'),'透镜高饱和折射');
assert.ok(rawHtml.includes('rgba(255,255,255,.02) 0%'),'透镜中心近透明');
assert.ok(rawHtml.includes('width .18s cubic-bezier(.2,1.25,.36,1)'),'按下快速膨胀');
assert.ok(rawHtml.includes('.switch.sw-preview-off.sw-press i:after{background-color:rgba(120,120,128,.16)!important}'),'拖动预览关态透镜色');
console.log('switch lens v3 assertions passed');

// 开关点按透镜 v4（2026-12-25 主人：点击也要玻璃效果）：松手透镜保持滑过去再落位
assert.ok(rawHtml.includes('.switch.sw-press i:after,.switch.sw-tap i:after{'),'点按透镜与按下同款玻璃');
assert.ok(rawHtml.includes('.switch.sw-tap i:after{transition:transform .42s var(--spring)'),'点按透镜弹簧滑动');
assert.ok(html.includes('const swTapLens=s=>'),'点按透镜保持逻辑');
assert.ok(html.includes("s._swTapT=setTimeout(()=>s.classList.remove('sw-tap'),300)"),'透镜保持300ms后收缩');
assert.ok(html.includes('if(commit)swTapLens(s);'),'松手透镜保持到落位');
console.log('switch tap lens assertions passed');

// 进站免责声明（2026-12-25 主人截图）：红色倒卖区醒目、浏览5秒才能进入
assert.ok(rawHtml.includes('SAFETY NOTICE') && rawHtml.includes('id="disclaimer"'),'进站声明弹层');
assert.ok(rawHtml.includes('关于倒卖与付费') && rawHtml.includes('倒卖狗死妈，倒卖狗的一切盈利行为与开发者无关，如果你是付费拿到的，恭喜你成为了大冤种。'),'红色倒卖文案');
assert.ok(rawHtml.includes('animation:discGlow'),'红色区发光脉冲醒目');
assert.ok(rawHtml.includes('id="discOk" type="button" disabled'),'继续按钮初始禁用');
assert.ok(html.includes('let left=5;') && html.includes("setInterval(()=>{ left--;"),'浏览5秒倒计时');
assert.ok(html.includes('showEntryDisclaimer();'),'解锁后/已解锁进站显示声明');
assert.ok(html.includes("ok.textContent='我已知晓并继续';"),'倒计时结束可进入');
console.log('entry disclaimer assertions passed');

// 丝滑玻璃 v5（2026-12-25 主人：不够丝滑 + 底栏丝滑玻璃 + 删为爱发电悬浮）
assert.ok(rawHtml.includes('.switch i:before{content:'),'开关静止胶囊层');
assert.ok(rawHtml.includes('opacity:0;scale:.55 .57'),'开关透镜固定尺寸缩放');
assert.ok(rawHtml.includes('-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:.5px solid rgba(255,255,255,.85)'),'开关透镜无backdrop重绘');
assert.ok(rawHtml.includes('.switch input{touch-action:none'),'开关拖动不被滚动抢走');
assert.ok(html.includes('requestAnimationFrame(()=>{\n      if(!swDrag)return;swDrag.raf=0;'),'开关拖动rAF合帧');
assert.ok(html.includes('Math.abs(vel)>.35?vel>0:x>7'),'开关甩动落位');
assert.ok(rawHtml.includes('.tabs.tabs-press::before{scale:1.07 .94}'),'底栏按下透镜膨胀');
assert.ok(rawHtml.includes('.tabs.tabs-drag::before{transition:scale'),'底栏拖动透镜跟手');
assert.ok(html.includes('tabsEl.style.setProperty(\'--seg-i\',tbIndex(tbDrag.x))'),'底栏拖动分数位置');
assert.ok(!html.includes('sponsorFab'),'为爱发电悬浮已删');
console.log('silky glass v5 assertions passed');

// 玻璃性能 v6（2026-12-25 主人：按钮玻璃还是卡顿）：按钮/嵌套面去 backdrop，卡片单层便宜模糊，按压只动 transform
assert.ok(rawHtml.includes('transition:transform .34s cubic-bezier(.3,1.22,.38,1),opacity .2s var(--ease)!important'),'按钮按压只动transform');
assert.ok(rawHtml.includes('button{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;'),'按钮无backdrop重模糊');
assert.ok(rawHtml.includes('.glass,.card{-webkit-backdrop-filter:blur(12px) saturate(150%)'),'卡片便宜模糊');
assert.ok(rawHtml.includes('button:active{filter:none!important}'),'按压无filter重绘');
assert.ok(rawHtml.includes('#disclaimer .redbox{animation:none}'),'声明红框无阴影动画重绘');
assert.ok(html.includes('tbRect=tabsEl.getBoundingClientRect()'),'底栏拖动缓存矩形不逐帧读布局');
console.log('glass perf v6 assertions passed');

// 开关透镜 v7（2026-12-25 主人录屏对照苹果视频：差距很大）：钮36x28内收3、透镜68x48中心透明+镜面带、单元素backdrop饱和折射、点按约0.4s
assert.ok(rawHtml.includes('.switch i:before{width:36px;height:28px;top:3px;left:3px'),'开关钮36x28内收3px');
assert.ok(rawHtml.includes('width:68px!important;height:48px!important;top:-7px;left:-13px!important'),'透镜68x48大于轨道');
assert.ok(rawHtml.includes('backdrop-filter:blur(.8px) saturate(215%) contrast(1.06) brightness(1.06)!important'),'透镜backdrop饱和折射');
assert.ok(rawHtml.includes('background-color:rgba(52,199,89,.07)'),'透镜中心近透明绿透出');
assert.ok(rawHtml.includes('scale:.529 .583'),'透镜从钮尺寸膨胀');
console.log('switch lens v7 assertions passed');

// 工坊选主题 B 版（2026-12-25 主人三版预览选 B）：三列网格一屏看全、悬浮只留仪表无框
assert.ok(html.includes('ws-theme-grid') && html.includes('ws-theme-tag') && html.includes('ws-theme-note'), '选主题B三列网格');
assert.ok(!html.includes('ws-theme-rail') && !html.includes('wsThemeDots') && !html.includes('左右滑选'), '横滑画廊已删');
assert.equal((html.match(/<button type="button" data-ws-theme=/g) || []).length, 12, '主题卡仍12张');
assert.ok(html.includes('ws-theme-check') && html.includes('12 款 · 一屏看全'), '选中对勾与计数');
assert.ok(html.includes('ws-theme-select-field') && rawHtml.includes('.ws-theme-select-field{display:none!important}'), '重复主题下拉已隐藏');
assert.ok(rawHtml.includes('grid-template-columns:repeat(3,1fr);gap:10px'), '主题三列网格');
assert.ok(rawHtml.includes('.ws-stage{background:transparent!important;border:0!important;box-shadow:none!important'), '悬浮只主题无框');
assert.ok(rawHtml.includes('.ws-stage.ws-compact .ws-view-tabs{display:flex!important;opacity:0;visibility:hidden;pointer-events:none}'), '悬浮收起只留仪表');
console.log('workshop theme B grid assertions passed');

// 液态玻璃加强（2026-12-25 主人：浅色液态加强、深色明显）：浓彩光晕+更透玻璃+镜面斜光，按钮仍无 backdrop 防卡顿
assert.ok(rawHtml.includes('--blob1:#2f7bff;--blob2:#ff4fa3;--blob3:#00b8d9;--blob-opacity:1'),'浅色光晕加强');
assert.ok(rawHtml.includes('--blob1:#2563eb;--blob2:#e11d78;--blob3:#06b6d4;--blob-opacity:1'),'深色光晕明显');
assert.ok(rawHtml.includes('backdrop-filter:blur(18px) saturate(205%) brightness(1.05)'),'卡片液态模糊加强');
assert.ok(rawHtml.includes('button{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;'),'按钮仍无backdrop防卡顿');
console.log('liquid stronger assertions passed');

// 工坊预览缩放/悬浮性能（2026-12-25 主人：预览缩放悬浮有点卡顿）：
// 缩放只动壁纸 transform+rAF 合帧，不再全量 wsPvRender；悬浮缩小 transform-only，
// 不再动画 width 触发 cqw 子元素逐帧重排；滚动 rAF 合帧+迟滞防抖。
assert.ok(html.includes('wsPvLayoutWallSoon();') && html.includes('Zoom only moves the wallpaper'), '缩放滑杆不全量重绘预览');
assert.ok(!html.includes("wsPv.wallScale=parseFloat($('wsWallScale').value)||1;\n    wsPvInvalidate(); wsPvRender();"), '缩放不再调用wsPvRender');
assert.ok(html.includes("img.style.transform='translate(-50%,-50%) translate('"), '壁纸缩放平移transform-only');
assert.ok(html.includes('if(img._wsBaseW!==baseW)'), '壁纸基准宽度只写一次');
assert.ok(html.includes('wallDrag={x:e.clientX,y:e.clientY,offX:wsPv.offX,offY:wsPv.offY,sx:wr.w/r.width,sy:wr.h/r.height}'), '壁纸拖动缓存矩形不逐帧读布局');
assert.ok(rawHtml.includes('.ws-stage .ws-dash-wrap{transition:transform .3s cubic-bezier(.32,.72,0,1);transform-origin:50% 0;will-change:transform}'), '悬浮缩小只动transform');
assert.ok(rawHtml.includes('.ws-stage{transition:none}'), '悬浮stage无padding布局动画');
assert.ok(html.includes('const want=wsPageEl.classList.contains(\'active\')&&(wsCompactOn?y>460:y>520);'), '滚动悬浮迟滞防抖');
assert.ok(html.includes('if(!scrollUiRaf) scrollUiRaf=requestAnimationFrame(onScrollUi);'), '滚动处理rAF合帧');
console.log('workshop preview perf assertions passed');

// 工坊滚动/缩放性能 v2（2026-12-25 主人：还是卡）：瓶颈在绘制合成不在 JS。
// 整个工坊是一张 ~4700px 巨型卡带 backdrop blur(18px) saturate(205%)，滚动时
// WKWebView 每帧重模糊整层；工坊卡改染色玻璃去 backdrop，底栏模糊 16->10px，
// 仪表默认亮度100%不再挂30个 filter 层，滑杆 touch-action 防与页面滚动打架。
assert.ok(rawHtml.includes('#page-workshop .card{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}'), '工坊巨型卡去backdrop重模糊');
assert.ok(rawHtml.includes('.tabs{-webkit-backdrop-filter:blur(10px) saturate(150%)!important;backdrop-filter:blur(10px) saturate(150%)!important}'), '底栏模糊降档');
assert.ok(rawHtml.includes('.ws-dash.ws-bright-off>*:not(.ws-wall){filter:none}'), '仪表默认亮度无filter层');
assert.ok(html.includes("dash.classList.toggle('ws-bright-off',wsPv.brightness===100)"), '亮度100切无filter');
assert.ok(rawHtml.includes('input[type=range]{touch-action:pan-y}'), '滑杆横拖不与页面滚动打架');
assert.ok(rawHtml.includes('#wsWallScaleVal{min-width:3.4em'), '缩放标签定宽不重排');
console.log('workshop scroll perf v2 assertions passed');

// 工坊壁纸上传位置（2026-12-25 主人：壁纸上传按钮移到第三步最上面）：
// 第 3 步标题后第一个控件即壁纸文件选择（隐藏的主题下拉在其后），全页仅一个上传入口。
{
  const iStep3 = html.indexOf('id="wsStep3"');
  const iWall = html.indexOf('id="wsWallFile"');
  const iMenu = html.indexOf('id="wsMenu"');
  assert.ok(iStep3 > 0 && iWall > iStep3 && iWall < iMenu, '壁纸上传在第三步最上面');
  assert.equal((html.match(/id="wsWallFile"/g) || []).length, 1, '壁纸上传入口仅一个无重复');
  assert.ok(html.includes("$('wsWallFile').onchange"), '壁纸上传逻辑保留');
}
console.log('workshop wallpaper upload position assertions passed');

// 全站长卡滚动性能（2026-12-25）：灯效卡~2099px/救砖卡~2204px/校准卡~1117px
// 与日志/关于卡全带 backdrop blur(18px) saturate(205%)，6倍节流滚动固件页
// p90 33.3ms、19%帧>32ms；全站卡改染色玻璃去 backdrop（填充加深补偿），
// 底栏 blur(10px) 保留不动。
assert.ok(rawHtml.includes('.card{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}'), '全站卡去backdrop重模糊');
assert.ok(rawHtml.includes('.fw-vehicle{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}'), '车辆状态卡去backdrop');
assert.ok(rawHtml.includes('.tabs{-webkit-backdrop-filter:blur(10px) saturate(150%)!important;backdrop-filter:blur(10px) saturate(150%)!important}'), '底栏模糊保持10px未动');
console.log('site-wide card perf assertions passed');

// 蓝牙连接稳定性审计（2026-12-25 主人：检查一下蓝牙连接稳定性）：
// 连接各步超时防挂死、断开全清理、通知监听去重、计数器与写顺序串行、
// 旧会话残帧只丢不杀、刷写 wake lock 防休眠。
assert.ok(html.includes("withTimeout(this.device.gatt.connect(),12000,'蓝牙连接')"), 'gatt.connect 12秒超时');
assert.ok(html.includes("withTimeout(this.rx.startNotifications(),8000,'开启蓝牙通知')"), 'startNotifications 超时');
assert.ok(html.includes('半开连接清理'), '连接失败半开清理');
assert.ok(html.includes('this.identity=null; this.enc=null; this.server=null; this.tx=null; this.rx=null;'), '断开全清理会话');
assert.ok(html.includes('if(!this.rx._ninebotNotifyHooked)'), '通知监听去重防重连叠加');
assert.ok(html.includes('计数器分配+加密+写入在同一写队列任务内串行'), '计数器与上wire顺序串行');
assert.ok(html.includes("if(!this.enc) throw new Error('蓝牙未连接，未发送')"), '断开后发送快速失败说人话');
assert.ok(html.includes('忽略 MAC 不匹配的响应帧（旧会话残帧）'), '残帧只丢不杀pending');
assert.ok(html.includes("navigator.wakeLock.request('screen')"), '刷写wake lock防休眠');
assert.ok(html.includes("document.addEventListener('visibilitychange'"), '切后台提示刷写保前台');
console.log('bluetooth stability assertions passed');

// 快换壁纸实车失败修复（2026-12-25）：原版 WallProtocol 分包 ack 应答
// 4 字节包号（网页误写 7 导致第一窗口就误判未确认）、启用新壁纸走
// cmd139（网页误写 138）；回帧不符/无回帧日志带 cmd/idx/len/帧头；
// 失败日志不重复（setStatus 已记日志）；工坊底部/日志按钮两列不挤两行，
// 回顶部移右侧且日志行留位。
assert.ok(html.includes('wsWallRequest(119,i%win,chunk,4)'), '快换分包ack应答4字节');
assert.ok(!html.includes('wsWallRequest(119,i%win,chunk,7)'), '快换ack不再误写7字节');
assert.ok(html.includes('wsWallRequest(139,5,new Uint8Array([0x4d,0x5a,0x50,0x34,1,0]),1)'), '启用新壁纸cmd139');
assert.ok(html.includes('快换壁纸回帧不符'), '回帧不符日志带帧信息');
assert.ok(html.includes('快换壁纸无回帧'), '无回帧超时日志区分');
assert.ok(!html.includes("log('快换壁纸失败：'"), '快换失败日志不重复');
assert.ok(rawHtml.includes('#workshopCard .row button,#logCard .row button{flex:1 1 calc(50% - 5px)'), '工坊/日志按钮两列');
assert.ok(rawHtml.includes('#logCard .row{padding-right:52px'), '日志行给回顶部留位');
assert.ok(html.includes("6160620:'MZP5'"), '236x94版本MZP5');
assert.ok(html.includes('const w=sup.w, h=sup.h'), '快换尺寸随主题配置不写死240x118');
assert.ok(html.includes('非蓄能分框（236×114）不支持快换壁纸'), '非蓄能236x114明确拦截');
assert.ok(html.includes('id="wsWallNote"')||rawHtml.includes('id="wsWallNote"'), '快换支持状态提前提示');
assert.ok(html.includes('btn.disabled=!sup.ok'), '不支持快换时发送按钮禁用');
assert.ok(html.includes('或直接用上方生成固件刷入换壁纸'), '不支持时指明生成刷写替代路径');
assert.ok(!html.includes('7471476'), '236x114无版本标识不硬编');
assert.ok(html.includes('f[6]===expectIdx0&&f[2]===respLen'), '快换回帧严格idx+len过滤杂帧');
assert.ok(rawHtml.includes('scale(.42)'), '悬浮预览缩小不压按钮');
assert.ok(html.includes('Math.floor(Math.max(0,el.scrollTop-10)/lh)*lh'), '日志滚动对齐行高');
assert.ok(html.includes('async function wsWallAction(restore)'), '快换统一入口带锁');
assert.ok(html.includes('wsWallBusy=true; stopAllPollers(); acquireWakeLock();'), '快换停轮询+保亮屏');
assert.ok(html.includes('otaInProgress=true; panelBusy=true; client.resetOtaPace(); updateUi();'), '快换占用OTA锁走流控写');
assert.ok(html.includes('if(client.pending||client.busy){ setStatus('), '快换要求无pending请求(原版wallLock)');
assert.ok(html.includes("$('wsWallSend').onclick=()=>wsWallAction(false);"), '快换发送走带锁入口');
assert.ok(html.includes("$('wsWallRestore').onclick=()=>wsWallAction(true);"), '恢复内置走带锁入口');
console.log('quick wallpaper fix assertions passed');

// flashing disconnect fix assertions
{
  assert.ok(!rawHtml.includes('otaFlow'),'deployed index obfuscated');
  const src=html; // 解密后脚本（勿读仓库外明文备份，CI 无此文件）
  assert.ok(src.includes('otaFlow && canWithoutResp'),'OTA hybrid no-response flow');
  assert.ok(src.includes('this.otaWriteCount%16===0'),'OTA barrier write-with-response every 16');
  assert.ok(src.includes('this.otaPaceMs=Math.min(20,this.otaPaceMs*1.5)'),'OTA pacing backoff on slow barrier');
  assert.ok(src.includes('resetOtaPace(){ this.otaPaceMs=8;'),'OTA pace reset per flash');
  assert.ok((src.match(/this\.resetOtaPace\(\);/g)||[]).length>=4,'DIS/TFT/MCU/wall reset pace');
  assert.ok(src.includes('if(!canWithResp && this.otaPaceMs<20) this.otaPaceMs=20;'),'no barrier -> conservative pace floor');
  assert.ok((src.match(/this\.noteOtaRetransmit\(\);/g)||[]).length>=3,'retransmit widens pace DIS/TFT/MCU');
  assert.ok(src.includes('刷写中断：蓝牙断开时进度'),'disconnect logs flash progress');
  assert.ok(src.includes('自动重连续刷（第 ${attempt+1}/2 次）'),'TFT auto reconnect resume max 2');
  assert.ok(src.includes("kind!=='TFT'||flashAbort||attempt>=2"),'DIS/MCU no auto resume');
  assert.ok(src.includes('stopAllPollers();\n  await stopWsLink'),'pollers stopped + wake lock in runFlash');
  console.log('flashing disconnect fix assertions passed');
}

// 工坊自定义壁纸白底 No data 修复（2026-12-25 实车）：overlay 打包 LZPI
// 格式字误写 0x8050c，原包 RGB565 为 0x8020c(524812)，仪表解码失败。
// 模板/快换漏重算 +44 头 Adler；生成后自检头/校验/解码/非纯色。
assert.ok(html.includes('dv.setUint32(4,524812,true); // 0x8020c'), 'overlay壁纸格式字8020c');
assert.ok(!html.includes('(8<<16)|(5<<8)|12'), '旧错误格式字8050c已删');
assert.ok(html.includes('function wsVerifyWallLzpi(lzpi,w,h)'), '壁纸生成自检函数');
assert.ok(html.includes('wsVerifyWallLzpi(lzpi,w,h);'), 'overlay/快换生成后自检');
assert.ok(html.includes('wsVerifyWallLzpi(plain.subarray(wallOff,wallOff+48+chosen.comp.length),w,h)'), '模板生成后自检');
assert.ok(html.includes('dv.setUint32(wallOff+44,wsAdler32(plain.subarray(wallOff+12,wallOff+44)),true)'), '模板头校验重算');
assert.ok(html.includes('const lzpi=wsPackLzpi(chosen.raw,w,h,chosen.comp);'), '快换与生成共用打包(头校验齐全)');
assert.ok(html.includes('const budget=cfg.mode===1?22160:30298;'), 'overlay壁纸槽预算按模式');
assert.ok(html.includes('pw:236,ph:mode===1?94:114'), '蓄能壁纸236x94非蓄能236x114');
assert.ok(!html.includes('ph:mode===1?114:94'), '旧写反高度已删');
assert.ok(html.includes('plain.fill(0,1489216,1519562);'), '原版整槽清零');
console.log('workshop custom wallpaper No-data fix assertions passed');

// 工坊全量复查修复（2026-12-25）：不选壁纸用预览图全主题生效
assert.ok(html.includes('function wsClassicWallUrl(key)'), '透明/银灰预览设计壁纸画布');
assert.ok(html.includes("WS_PV_THEMES.glass.wall=wsClassicWallUrl('glass')"), '透明预览壁纸同源');
assert.ok(html.includes("WS_PV_THEMES.silver.wall=wsClassicWallUrl('silver')"), '银灰预览壁纸同源');
assert.ok(!html.includes('未选图保留原壁纸'), '无保留原壁纸例外文案');
assert.ok(html.includes('const src=wsPreviewWallSrc();'), '快换未选图用预览图同源');
assert.ok(html.includes('wsCompressWall(img,w,h,22176-48)'), '快换完整压缩链');
assert.ok(html.includes('[128,96,64,48,32,24,16,12,8]'), '压缩链调色板降至8色');
assert.ok(html.includes("0x0820:'inner'") && html.includes("0x1865:'inner'") && html.includes("0x0061:'inner'"), 'RGB菜单映射含赤刃/自定义模板');
assert.ok(html.includes('银灰主题需蓄能喷射模式'), '银灰非蓄能明确报错');
assert.ok(html.includes('B_if_nosGate_regardless_of_silver'), 'B补丁键名正确');
assert.ok(html.includes("wsPv.mode==='drain'?{x:2,y:121,w:236,h:94}:{x:2,y:101,w:236,h:114}"), '预览壁纸矩形按模式高度');
console.log('workshop full audit fix assertions passed');

// 工坊 LZO hash bug 修复（2026-12-25 全量审计）：hashAt 曾用符号右移 >>，
// 约半数 hash 为负、head[负数] 永不匹配，纯色 #203040 压出 56867B 误报太复杂。
assert.ok(html.includes('const hashAt=i=>(((src[i]<<16)^(src[i+1]<<8)^src[i+2])*0x9e3779b1>>>0)>>>(32-HASH_BITS);'), 'LZO hashAt 无符号右移');
assert.ok(!html.includes('>>>0)>>(32-HASH_BITS)'), 'LZO hashAt 不再符号右移');
{
  // 纯色 #203040 的 RGB565 小端字节 0x88,0x21，240x118 壁纸槽尺寸
  const solid = new Uint8Array(240 * 118 * 2);
  for (let i = 0; i < solid.length; i += 2) { solid[i] = 0x88; solid[i + 1] = 0x21; }
  const comp = x.wsLzoEncode(solid);
  assert.ok(comp.length < 1024, '纯色 #203040 LZO 压缩 <1KB，实际 ' + comp.length + 'B');
  const dec = x.wsLzoDecodeCount(comp, solid.length);
  assert.equal(dec.data.length, solid.length, '纯色 LZO 解码长度');
  assert.ok(dec.data.every((v, i) => v === solid[i]), '纯色 LZO 解码逐字节一致');
  assert.equal(dec.counts.M1, 0, '纯色 LZO 无 M1');
  assert.equal(dec.counts.FLR, 0, '纯色 LZO 无 FLR');
  // 近纯色：同底色 + 左上小白块，同样应远小于壁纸槽预算
  const near = Uint8Array.from(solid);
  for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) {
    const o = (yy * 240 + xx) * 2; near[o] = 0xff; near[o + 1] = 0xff;
  }
  const nearComp = x.wsLzoEncode(near);
  assert.ok(nearComp.length < 1024, '近纯色 LZO 压缩 <1KB，实际 ' + nearComp.length + 'B');
  const nearDec = x.wsLzoDecodeCount(nearComp, near.length);
  assert.ok(nearDec.data.length === near.length && nearDec.data.every((v, i) => v === near[i]), '近纯色 LZO 解码逐字节一致');
}
// 选图失败（非图片文件）必须清旧已选图并同步界面，生成不得再用旧图
{
  const m = html.match(/img\.onerror=\(\)=>\{[\s\S]*?\n    \};/);
  assert.ok(m, '壁纸选图 onerror 处理存在');
  assert.ok(m[0].includes('wsWallImage=null'), '选图失败清 wsWallImage');
  assert.ok(m[0].includes("wsPv.wallUrl=null"), '选图失败清预览 wallUrl');
  assert.ok(m[0].includes("$('wsWallFile').value=''"), '选图失败清文件输入');
  assert.ok(m[0].includes('wsPvInvalidate()'), '选图失败作废已生成包');
  assert.ok(m[0].includes('wsSyncUi()'), '选图失败同步界面状态');
}
console.log('workshop LZO hash + wallpaper pick-failure assertions passed');

// 全网页 bug 排查修复回归（2026-12-25）：1/2/4/6/8/14/16 + 旧键清理
{
  // 1 救砖停止：connect 后、认证后、runFlash 前都查停止标志，runFlash 不清救砖停止
  assert.ok((html.match(/rescueStopRequested\|\|!rescueRunning/g) || []).length >= 2
    && html.includes('while(rescueRunning&&!rescueStopRequested)'), '救砖停止多点检查');
  assert.ok(html.includes("if(rescueRunning&&rescueStopRequested){ log('救砖已请求停止，未开始刷写。'); return false; }"), 'runFlash 救砖停止守卫');
  assert.ok(html.includes('if(!rescueRunning) flashAbort=false;'), 'runFlash 不清救砖停止标志');
  // 2 bfgState 绑 SN
  assert.ok(html.includes('serial:client.identity?client.identity.serial:null'), 'readBfgAll 记录 SN');
  assert.equal((html.match(/bfgState\.serial!==client\.identity\.serial/g) || []).length, 2, 'Profile/0x92 写入前校验 SN');
  assert.ok(html.includes('if(!client.identity) bfgState=null;'), '断开清 bfgState');
  // 4 救砖自定义 pending 不弹回默认
  assert.ok(html.includes('customPending'), '救砖 customPending 状态');
  assert.ok(html.includes("if(slot.customPending||(slot.fw&&slot.fw.custom)) sel.value='__custom__';"), '下拉保持自定义');
  assert.ok(html.includes('if(slot.customPending&&!slot.fw)'), '无文件开始救砖拦截');
  // 6 工坊状态不泄漏
  assert.ok(html.includes('wsUserCustom') && html.includes('wsUserMenu'), '工坊保存用户原选择');
  assert.ok(html.includes('$(\'wsCustom\').checked=wsUserCustom; wsUserCustom=null;'), '离开绿色恢复自定义选择');
  assert.ok(html.includes('$(\'wsMenu\').checked=wsUserMenu; wsUserMenu=null;'), 'menuFixed 不覆盖明日香菜单选择');
  // 8 底栏拖动先 click 再设抑制
  const tb = html.slice(html.indexOf('const tbEnd='));
  assert.ok(tb.indexOf('tabBtns[i].click();') >= 0
    && tb.indexOf('tabBtns[i].click();') < tb.indexOf('tbSuppress=true;'), '底栏拖动先 click 再设 tbSuppress');
  // 14 救砖历史损坏校验
  assert.ok(html.includes('if(!Array.isArray(v)) return [];'), '救砖历史数组校验');
  assert.ok(html.includes("r.kind==='DIS'||r.kind==='TFT'"), '救砖历史条目过滤');
  const addHist = html.slice(html.indexOf('function addRescueHistory'), html.indexOf('async function fwCacheKeys'));
  assert.ok(addHist.includes('try{') && addHist.includes('catch(e)'), 'addRescueHistory 内部 try/catch');
  // 16 modal 重入守卫 + timedConfirm 清 interval
  assert.ok(html.includes('let modalBusy=false;'), 'modalBusy 守卫');
  assert.equal((html.match(/if\(modalBusy\) return Promise\.resolve\(false\);/g) || []).length, 2, 'modalConfirm/timedConfirm 重入 resolve(false)');
  const tc = html.slice(html.indexOf('function timedConfirm'), html.indexOf('function initCurrent'));
  assert.ok(tc.includes('clearInterval(timer);'), 'timedConfirm interval 必清');
  // 22 旧键只清理、无功能残留
  assert.equal((html.match(/ninebot-ws-unlocked/g) || []).length, 1, '旧键仅清理代码一处');
  assert.ok(html.includes("localStorage.removeItem('ninebot-ws-unlocked')"), '旧键进站清理');
  assert.ok(!/localStorage\.(getItem|setItem)\('ninebot-ws-unlocked'/.test(html), '旧键无功能残留');
}
console.log('full-page bugfix regression assertions passed');

// TFT 全排查追加修复（2026-12-25）：LZO EOF / 车型校验 / overlay 空壁纸 / NaN 阈值
{
  assert.ok(html.includes('out.push(17,0,0);'), 'LZO 标准 EOF 17,0,0');
  assert.ok(!html.includes('out.push(16,0,0);'), 'LZO 旧结束标记 16 已删');
  assert.ok(html.includes('dec.consumed!==compLen'), '壁纸自检 consumed==compLen');
  assert.ok(html.includes('dec.consumed===comp.length'), '压缩链自检 consumed==compLen');
  const solid = new Uint8Array(240 * 118 * 2);
  for (let i = 0; i < solid.length; i += 2) { solid[i] = 0x88; solid[i + 1] = 0x21; }
  const comp = x.wsLzoEncode(solid);
  assert.deepEqual([...comp.slice(-3)], [17, 0, 0], 'LZO 编码尾标记 17,0,0');
  const dec = x.wsLzoDecodeCount(comp, solid.length);
  assert.equal(dec.consumed, comp.length, 'LZO consumed==compLen');
  assert.ok(dec.data.every((v, i) => v === solid[i]), 'LZO 解码逐字节一致');
  // 非 MzMIX24 包拒绝：v342 头
  const fake = new Uint8Array(1791548);
  fake.set(new TextEncoder().encode('RAW4TFT\0'));
  new DataView(fake.buffer).setUint32(44, 342, true);
  fake.set(new TextEncoder().encode('TFTAPP'), 48);
  assert.equal(x.wsNosInspect(fake).isMzMix24, false, 'v342 非 MzMIX24 拒绝');
  assert.ok(html.includes('不是 24 款 MzMIX（v341）TFT 固件，已拒绝'), '氮气补丁车型校验文案');
  assert.ok(html.includes('壁纸为空，已中止生成'), 'overlay 空壁纸中止');
  assert.ok(!html.includes("let wallInfo='保留 overlay 原壁纸';"), 'overlay 保留原壁纸回退已删');
  assert.ok(html.includes('Boost / Active 阈值不能为空'), 'Boost/Active 空输入拦截');
  assert.ok(html.includes('!Number.isInteger(boostW)'), 'NaN 阈值拦截');
}
console.log('TFT appendix fix assertions passed');

// 屏蔽天气报警页（方案A，2026-12-25）：生成包默认打、目录包不动
{
  assert.ok(html.includes('id="wsWeatherShield" checked'), '屏蔽天气报警页开关默认开');
  assert.equal((html.match(/const weatherShield=wsApplyWeatherShield\(plain\);/g) || []).length, 2, 'overlay+模板两条生成路径都打补丁');
  assert.ok(html.includes('跳过不硬打'), '原字节不匹配跳过并日志');
  const plain = new Uint8Array(1791276);
  const dv = new DataView(plain.buffer);
  plain.set(new TextEncoder().encode('RAW4TFT\0'), 0);
  dv.setUint32(12, plain.length - 1024, true);
  dv.setUint32(24, 1024, true);
  dv.setUint32(44, 341, true);
  plain.set(new TextEncoder().encode('TFTAPP'), 48);
  plain[0xb60c] = 0x07; plain[0xb60d] = 0x4b;
  for (let i = 0; i < 4096; i++) plain[1489216 + i] = i & 0xff; // 壁纸槽哨兵
  plain.set(x.md5(plain.subarray(1024)), 0x1c);
  dv.setUint32(0x10, x.wsSampledCrc32(plain), true);
  const orig = plain.slice();
  assert.equal(x.wsApplyWeatherShield(plain), 'applied', '天气屏蔽补丁应用');
  assert.deepEqual([plain[0xb60c], plain[0xb60d]], [0x70, 0x47], '补丁字节 70 47 (bx lr)');
  plain.set(x.md5(plain.subarray(1024)), 0x1c);
  dv.setUint32(0x10, x.wsSampledCrc32(plain), true);
  const diffs = [];
  for (let i = 0; i < plain.length; i++) if (plain[i] !== orig[i]) diffs.push(i);
  assert.ok(diffs.every(i => i === 0xb60c || i === 0xb60d || (i >= 0x10 && i < 0x14) || (i >= 0x1c && i < 0x2c)),
    'diff 只许补丁+头，实际 ' + diffs.slice(0, 20).join(','));
  assert.ok(diffs.includes(0xb60c) && diffs.includes(0xb60d), 'diff 含补丁两字节');
  assert.equal(x.bytesToHex(plain.subarray(0x1c, 0x2c)), x.bytesToHex(x.md5(plain.subarray(1024))), 'MD5 重算正确');
  assert.equal(dv.getUint32(0x10, true), x.wsSampledCrc32(plain), '采样 CRC 重算正确');
  assert.ok(plain.subarray(1489216, 1489216 + 4096).every((v, i) => v === (i & 0xff)), '壁纸槽不动');
  const bad = orig.slice(); bad[0xb60c] = 0x00;
  assert.equal(x.wsApplyWeatherShield(bad), 'skipped', '原字节不匹配跳过');
  assert.equal(bad[0xb60c], 0x00, '跳过时不硬打');
}
console.log('weather warn shield assertions passed');

// 一键全车体检：卡片注册、只读、异常判定、未读到标注、分享
{
  assert.ok(html.includes('id="healthCard"'), '体检卡存在');
  assert.ok(html.includes("'page-home':['btWarn','resumeBanner','connectCard','healthCard','vehicleCard','logCard']"), '体检卡注册首页连接卡下');
  assert.ok(html.includes('<div class="card glass" id="healthCard">'), '体检卡未连接也显示');
  assert.ok(!html.includes('id="healthCard" style="display:none"'), '体检卡不隐藏');
  assert.ok(html.includes('连接认证后可用'), '未连接体检提示');
  assert.ok(html.includes("$('healthCard').style.display='block'"), '体检卡始终显示');
  assert.ok(html.indexOf('id="connectCard"')<html.indexOf('id="healthCard"')&&html.indexOf('id="healthCard"')<html.indexOf('id="vehicleCard"'), '体检卡在连接卡下方车辆卡上方');
  assert.ok(html.includes('id="btnHealth"'), '体检按钮');
  assert.ok(html.includes('id="btnHealthShare"'), '分享报告按钮');
  assert.ok(html.includes('async function runHealthCheck()'), '体检流程');
  assert.ok(html.includes("value:'未读到',level:'unknown'"), '读失败标注未读到不编造');
  assert.ok(html.includes('体检完成（只读，未写入任何数据）'), '只读声明');
  assert.ok(!/runHealthCheck[\s\S]{0,6000}writeRegister/.test(html), '体检流程不写寄存器');
  const sum = x.healthJudge([
    {name:'a',value:'1',level:'ok'},{name:'b',value:'2',level:'warn'},
    {name:'c',value:'3',level:'bad'},{name:'d',value:'未读到',level:'unknown'}]);
  assert.deepEqual(sum, {bad:1,warn:1,unknown:1,ok:1}, '体检异常判定计数');
  assert.ok(html.includes('client.readLighting(true)'),'体检灯效读超时不断连');
  assert.ok(html.includes('client.readPowerPeak(true)'),'体检功率峰值读超时不断连');
  assert.ok(html.includes('client.readPowerDiagnostic(true)'),'体检功率诊断读超时不断连');
  assert.ok(html.includes("if(!rescueRunning&&(healthBusy||panelBusy))"),'体检中禁止刷写');
  assert.ok(html.includes('serialSnap'),'体检快照SN防张冠李戴');
  assert.ok(html.includes('体检中断'),'体检中途断开标中断');
  assert.ok(html.includes('油门联动运行中'),'体检与油门联动互斥');
  assert.ok(html.includes('healthVersionItem'),'版本垃圾值判定');
  assert.ok(html.includes('#healthCard .row{flex-wrap:nowrap}'),'体检按钮不换行堆叠');
}
console.log('health check assertions passed');

// 2026-12-26 审计清单 13 项回归
{
  // 5 蓝牙 NetworkError 不再显示网络失败，且含“已断开”供 TFT 自动续刷识别
  const netErr=new Error('GATT operation failed for unknown reason'); netErr.name='NetworkError';
  assert.ok(x.errText(netErr,'x','ble').includes('蓝牙写入失败（已断开）'),'ble NetworkError 语境');
  assert.ok(x.errText(netErr,'x').includes('网络连接失败'),'非蓝牙语境仍为网络失败');
  assert.ok(html.includes("errText(e,'蓝牙写入失败（已断开），请重新连接车辆','ble')"),'writeWireNow 带蓝牙语境重抛');

  // 1 联动/快换走 exchange 共用锁，不再直接 newPending；刷写/救砖/面板先停联动
  assert.ok(!html.includes('client.newPending'),'无直接 client.newPending 绕锁');
  assert.ok(html.includes('await stopWsLink(\'开始刷写\')'),'runFlash 停联动');
  assert.ok(html.includes('await stopWsLink(\'开始救砖\')'),'startRescue 停联动');
  assert.ok(html.includes('await stopWsLink(\'开始其他操作\')'),'panelAction 停联动');
  assert.ok(html.includes('wsLink.loopPromise=wsLinkLoop(wsLink.session)'),'联动循环 promise 可等待');
  x.wsLink.running=true;
  let loopEnded=false;
  x.wsLink.loopPromise=x.sleep(60).then(()=>{loopEnded=true;});
  await x.stopWsLink('测试');
  assert.equal(x.wsLink.running,false,'stopWsLink 置 running=false');
  assert.equal(loopEnded,true,'stopWsLink 等当前一轮结束');

  // 2 BEGIN/CRC 前排空迟到应答 + 应答 cmd 日志（不猜严格匹配）
  assert.ok(html.includes('drainStrayIapAcks'),'迟到 IAP 应答排空');
  assert.ok(html.includes('排空迟到 IAP 应答'),'排空日志');
  assert.ok(html.includes('应答 cmd=${resp[5]}'),'BEGIN/CRC 应答命令号日志');
  {
    const c=new x.BleClient();
    c.enc={decryptFrame:async()=>({valid:true,counter:99,plain:new Uint8Array([0x5a,0xa5,0,0x23,0x3e,8,0])})};
    const t0=Date.now();
    const drain=c.drainStrayIapAcks(0x23);
    await x.sleep(40);
    await c.handleNotification(new Uint8Array([0x5a,0xa5,0,1,2,3,4,5,6,7,8,9,10]));
    await drain;
    assert.ok(Date.now()-t0<600,'排空窗口有限时长');
    assert.equal(c.pending,null,'排空后无残留 pending');
  }

  // 3 TFT 重传应答不带包号时重发当前包，不跳包
  {
    const c=new x.BleClient();
    const stages=[];
    let writeCalls=0;
    c.iapAndWait=async(board,cmd,index,data,timeout,stage)=>{
      stages.push(stage);
      if(cmd===7) return new Uint8Array([0x5a,0xa5,7,0x23,0x3e,7,0,0,0,0,0,0,0,0]);
      if(cmd===9) return new Uint8Array([0x5a,0xa5,0,0x23,0x3e,9,0]);
      writeCalls++;
      if(writeCalls===1) return new Uint8Array([0x5a,0xa5,0,0x23,0x3e,8,5]); // status=5 无包号
      return new Uint8Array([0x5a,0xa5,0,0x23,0x3e,8,0]);
    };
    c.iapNoWait=async()=>{};
    await c.runTftOta(new Uint8Array(256),()=>{},()=>{});
    assert.deepEqual(stages.filter(v=>v.startsWith('TFT IAP WRITE')),
      ['TFT IAP WRITE 0','TFT IAP WRITE 0','TFT IAP WRITE 1'],'TFT 重传不带包号重发当前包');
  }

  // 4 MCU 自动方案：已写入后不换布局；BEGIN/首包拒绝才换
  {
    const c=new x.BleClient(); let calls=0;
    c.runMcuOtaOnce=async(b,f,m,o,p2,state)=>{calls++;state.phase='write';state.sent=5;state.acked=5;
      throw new Error('MCU IAP WRITE 失败，status=1，packet=4');};
    await assert.rejects(()=>c.runMcuOta(0x02,new Uint8Array(8192),0,()=>{},()=>{}));
    assert.equal(calls,1,'MCU 已写入后不换布局');
    calls=0;
    c.runMcuOtaOnce=async(b,f,m,o,p2,state)=>{calls++;
      if(calls===1){state.phase='write';state.sent=1;state.acked=0;
        throw new Error('MCU IAP WRITE 失败，status=1，packet=0');}};
    await c.runMcuOta(0x02,new Uint8Array(8192),0,()=>{},()=>{});
    assert.equal(calls,2,'MCU 首包被拒可换布局');
    calls=0;
    c.runMcuOtaOnce=async(b,f,m,o,p2,state)=>{calls++;state.phase='crc';state.sent=64;state.acked=64;
      throw new Error('MCU IAP CRC 被拒，status=1');};
    await assert.rejects(()=>c.runMcuOta(0x02,new Uint8Array(8192),0,()=>{},()=>{}));
    assert.equal(calls,1,'MCU CRC 失败不换布局');
  }

  // 6 通知排队：长帧先到、短帧后到，解密再快也不能乱序丢帧
  {
    const c=new x.BleClient();
    const order=[];
    c.enc={decryptFrame:async wire=>{
      await x.sleep(wire[2]>10?60:5);
      return {valid:true,counter:wire[3],plain:new Uint8Array([0x5a,0xa5,0,1,0x3e,8,wire[3]])};
    }};
    c.pending={predicate:f=>{order.push(f[6]);return false;},timer:null,interim:null,initial:false,
      resolve(){},reject(){}};
    const long=new Uint8Array(33); long[0]=0x5a;long[1]=0xa5;long[2]=20;long[3]=1;
    const short=new Uint8Array(13); short[0]=0x5a;short[1]=0xa5;short[2]=0;short[3]=2;
    const p1=c.handleNotification(long), p2=c.handleNotification(short);
    await Promise.all([p1,p2]);
    assert.deepEqual(order,[1,2],'通知按到达顺序处理不丢帧');
    assert.equal(c.highestReceived,2,'highestReceived 顺序推进');
    c.pending=null;
    // 半帧 300ms 超时清理 + 新请求清残留
    await c.handleNotification(new Uint8Array([0x5a,0xa5,200,1,2]));
    assert.ok(c.recvBuf.length>0,'半帧暂存');
    await x.sleep(360);
    assert.equal(c.recvBuf.length,0,'半帧超时清理');
    c.recvBuf=new Uint8Array([1,2,3]);
    const {req}=c.newPending(()=>false,1000,false,false);
    assert.equal(c.recvBuf.length,0,'新请求清残留半帧');
    clearTimeout(req.timer); c.pending=null;
  }

  // 7 救砖 SecurityError 显示点选按钮
  assert.ok(html.includes('id="btnRescuePick"'),'救砖点选车辆按钮');
  assert.ok(html.includes('点此选择车辆'),'救砖点选文案');
  assert.ok(html.includes("ename==='SecurityError'"),'救砖 SecurityError 分支');
  assert.ok(html.includes('rescuePickedDevice=device'),'选到设备复用同一对象直连');
  assert.ok(html.includes('不再重复弹选车'),'已选车后 SecurityError 不循环弹选车');
  assert.ok(html.includes('先回首页连接认证'),'选车循环停止后给绕过指引');
  assert.ok(html.includes("el.id==='btnRescuePick') return rescueRunning"),'救砖点选按钮不被全局锁禁用');

  // 8 设备名按 id 存本机回退
  x.rememberDeviceName('dev-1','NB-TEST');
  assert.equal(x.storedDeviceName('dev-1'),'NB-TEST','设备名按 id 存储');
  assert.ok(html.includes('storedDeviceName(this.device.id)'),'connect 空名回退');

  // 低风险：计数器检查 / properties / SW 刷新避让 / fwDb 单例
  assert.ok(html.includes('加密计数器剩余不足'),'刷写前计数器检查');
  assert.ok(html.includes('props.write'),'写入方式查 properties.write');
  assert.ok(html.includes('otaInProgress||flashLockKind||rescueRunning||authBusy||panelBusy'),'SW 刷新避开配对/校准');
  assert.ok(html.includes('fwDbPromise'),'fwDb 连接单例不泄漏');
  {
    const c=new x.BleClient();
    let used='';
    c.device={gatt:{connected:true}};
    c.tx={properties:{write:false,writeWithoutResponse:true},
      writeValueWithResponse:async()=>{used='with';},
      writeValueWithoutResponse:async()=>{used='without';},
      writeValue:async()=>{used='legacy';}};
    x.setOtaForTest(true);
    try{ await c.writeWireNow(new Uint8Array([1,2,3])); }
    finally{ x.setOtaForTest(false); }
    assert.equal(used,'without','未声明 write 时刷写不用 writeValueWithResponse');
    const netErr2=new Error('GATT operation failed'); netErr2.name='NetworkError';
    c.tx={properties:{write:true,writeWithoutResponse:false},
      writeValueWithResponse:async()=>{throw netErr2;}};
    await assert.rejects(()=>c.writeWireNow(new Uint8Array([1])),
      e=>/蓝牙写入失败（已断开）/.test(e.message),'蓝牙写失败重抛中文已断开');
  }
}
console.log('audit 13-item regression assertions passed');
