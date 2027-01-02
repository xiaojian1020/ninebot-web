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
  ';globalThis.__x={md5,bytesToHex,Lighting,StandbyLight,PowerPeak,srgbToLed,ledToSrgb,encodeLedColors,decodeLedColors,encodeStandbyColors,quantize565Led,expand565Channel,standbyBreathBrightness,standbyRainbowLed,standbyPreviewRgb,DisplayCap,firmwareLabelBySha,REMOVED_TFT_SHA256,PROFILES,Bfg,rescueCatalog,rescueDefaultItem,mcuFirmwareIssue,storeKey,savedKeyFor,hasPersistedKey,forgetKey,WS_NEW_THEMES,WS_PV_THEMES,wsApplyNewTheme,ws565,WS_DESC_OFF,WS_MENU_TABLE_OFF,WS_LABEL_OFF,wsRgb,wsApplyRgbDescriptor,wsDarkenHex,wsNosInspect,wsNosPatch,wsNosHeaderCrcOf,wsNosEncMovw,wsNosVaToOff,WS_NOS,lastSetting,saveLastSetting,FW_STALL_TIMEOUT,fwDecodeB64,wsLzoEncode,wsLzoDecodeCount,wsApplyWeatherShield,WS_WEATHER_WARN_OFF,wsApplyVoltDefault,wsVerifyFinalPackage,wsSampledCrc32,healthJudge,errText,BleClient,client,wsLink,stopWsLink,waitForBleIdle,storedDeviceName,rememberDeviceName,sleep,setOtaForTest:v=>{otaInProgress=v},runFlash,progressUi,acquireWakeLock,getFlashLock:()=>flashLockKind,setFlashLock:v=>{flashLockKind=v},getOta:()=>otaInProgress,loadResume,saveResume,clearResume,dismissResume,modalConfirm,getGenerateBusy:()=>generateBusy,setGenerateBusy:v=>{generateBusy=v},getRescueStarting:()=>rescueStarting,mz3SerialOk,mz3NitroReadFrame,mz3NitroIsU16,mz3NitroIsGear,mz3NitroGearReg,mz3LightConfigVals,mz3LightGenerateFromBase,MZ3_LIGHT_BASE,MZ3_SPEED_PATCH,wsTeaDecrypt,wsCrc32,currentMaxA,DUAL_WALL,dualPackContainer,dualVerifyContainer,dualChoosePair,dualCompBudget,wsWallRequest,wsPackLzpi,wsPaletteQuantize,wsLzoEncodeOptimal,wsVerifyWallLzpi};');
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
  { enabled: true, threshold: 1000, mode: 1, r: 255, g: 105, b: 180, r2: 0, g2: 215, b2: 255, hz: 4 })),
  '5aa50b3e0170f504011419ff69b400d7ffa5', '功率爆闪设置帧（版本4，固定功率1000编码字节20）');
assert.equal(x.PowerPeak.VERSION, 4, '功率爆闪协议版本4');
assert.equal(x.PowerPeak.defaults().threshold, 1000, '功率爆闪默认触发功率1000');
{ // 固定功率编码：threshold/50 取整到50步进并钳 code 2..100
  const codeOf = t => x.PowerPeak.setRequest({ enabled: true, threshold: t, mode: 1, r: 1, g: 2, b: 3, r2: 0, g2: 0, b2: 0, hz: 4 })[9];
  assert.equal(codeOf(100), 2, '触发功率100编码2');
  assert.equal(codeOf(1024), 20, '触发功率1024取整编码20');
  assert.equal(codeOf(1025), 21, '触发功率1025取整编码21');
  assert.equal(codeOf(5000), 100, '触发功率5000编码100');
  assert.equal(codeOf(0), 2, '触发功率过小钳到100');
  assert.equal(codeOf(99999), 100, '触发功率过大钳到5000');
}
// bit2 是迟滞锁存态，与瞬时过阈值不再相等，只做单向校验
const peakReply = ({ enabled = 1, thr = 20, flags = 15, raw = 450, peak = 1000, percent = 45, ver = 4 } = {}) =>
  new Uint8Array([0x5A, 0xA5, 21, 1, 0x3E, 0x71, 0xF5, ver, enabled, thr, 0x19,
    255, 105, 180, 0, 215, 255, flags, raw & 255, (raw >> 8) & 255,
    peak & 255, (peak >> 8) & 255, percent, 0, 0, 0, 0, 0xA5]);
assert.equal(x.PowerPeak.isReply(peakReply()), true,
  '迟滞保持带 code20(触发1000) raw450 peak1000 percent45 bit2=1 收');
assert.equal(x.PowerPeak.parseReply(peakReply()).settings.threshold, 1000,
  '回执阈值字节20解码固定功率1000');
assert.equal(x.PowerPeak.isReply(peakReply({ ver: 3 })), false, '旧协议版本3拒');
assert.equal(x.PowerPeak.isReply(peakReply({ thr: 1 })), false, '阈值字节code<2拒');
assert.equal(x.PowerPeak.isReply(peakReply({ thr: 101 })), false, '阈值字节code>100拒');
assert.equal(x.PowerPeak.isReply(peakReply({ thr: 100 })), true,
  '迟滞 code100(触发5000) percent45 bit2=1 收');
assert.equal(x.PowerPeak.isReply(peakReply({ flags: 11, raw: 600, percent: 60 })), true,
  '瞬时 met=1 bit2=0 收');
assert.equal(x.PowerPeak.isReply(peakReply({ enabled: 0 })), false,
  'bit2=1 但禁用拒');
// 功率爆闪链路修复：第二色仅双色交替(3)显示、读取入口、应用/清除超时不断连+回读探测、
// sameSettings 只比模式相关字段、this 显式引用防裸传
assert.ok(html.includes('btnReadLighting') && html.includes('读取灯效（P档/行车/待机/功率/25显示）') && !html.includes('btnPeakRead')
  && html.includes('peakColor2Wrap') && html.includes("syncPeakColor2")
  && html.includes("+$('peakMode').value===3"), '功率爆闪读取入口+第二色仅双色交替显示');
assert.ok(html.includes('PowerPeak.isReply, 2000, false')
  && html.includes('功率爆闪应用未确认'),
  '功率爆闪应用超时不断连+回读探测');
// 清除峰值换恢复默认（2026-12-28）：按钮/入口换名且真写 defaults，旧清除路径零残留
assert.ok(html.includes('id="btnPeakDefault">恢复默认</button>')
  && html.includes('resetPowerPeak(){ return this.setPowerPeak(encodeLedColors(PowerPeak.defaults())); }')
  && html.includes("actionLabel:'恢复功率爆闪默认'")
  && !html.includes('btnPeakClear') && !html.includes('清除峰值')
  && !html.includes('clearPowerPeak') && !html.includes('clearPeakRequest'),
  '功率爆闪恢复默认真写defaults，清除峰值已删');
assert.deepEqual(x.PowerPeak.defaults(),
  { enabled: false, threshold: 1000, mode: 1, r: 255, g: 105, b: 180, r2: 0, g2: 215, b2: 255, hz: 4 },
  '功率爆闪默认关/1000/爆闪/粉青/4Hz');
assert.ok(html.includes('灯效回帧未通过校验已忽略'), '灯效回帧校验失败留痕');
// 功率爆闪固定功率：readout 显示 raw · 触发 >T · 峰值（峰值不参与触发）、
// 滑杆100..5000步进50默认1000、未落盘提示所有状态分支都显示、
// 应用/读取点击时快照表单+编辑代次防覆盖新修改
assert.ok(html.includes("' · 触发 >'+s.threshold")
  && html.includes("' · 峰值 '+((snap.flags&2)?snap.peak:'尚未学到正值')")
  && !html.includes('实时功率超过触发功率后，行车灯按下方规则爆闪')
  && html.includes('<label>触发功率</label>')
  && html.includes('id="peakThreshold" min="100" max="5000" step="50" value="1000"')
  && html.includes('id="peakThresholdVal">1000</span>')
  && !html.includes('阈值是峰值 raw 的百分比，不是瓦数')
  && html.includes("+(snap.persistFailed?' · 未落盘':'')")
  && !html.includes("'暂无有效数值'+(snap.persistFailed"),
  '功率爆闪固定触发显示+未落盘全分支提示');
assert.ok(html.includes('peakEditGen++')
  && html.includes('const genAtClick=peakEditGen;')
  && html.includes('const editedDuring=peakEditGen!==genAtClick;')
  && html.includes('if(!editedDuring) peakDirty=false;')
  && html.includes('renderPeak(snap,null,!editedDuring);')
  && html.includes('encodeLedColors(form)'),
  '功率爆闪应用/读取快照表单与编辑代次，期间改表单不覆盖不清 dirty');
{
  const base={enabled:true,threshold:1000,mode:1,r:1,g:2,b:3,r2:9,g2:9,b2:9,hz:4};
  assert.equal(x.PowerPeak.sameSettings(base,{...base,r2:0,g2:0,b2:0}),true,'爆闪不比第二色');
  assert.equal(x.PowerPeak.isReply(peakReply({flags:31})),true,'opt10 bit4未落盘收');
  assert.equal(x.PowerPeak.parseReply(peakReply({flags:31})).persistFailed,true,'bit4解析未落盘');
  assert.equal(x.PowerPeak.isReply(peakReply({flags:16,raw:0,peak:0,percent:0})),true,'未取样+未落盘收');
  assert.equal(x.PowerPeak.sameSettings({...base,mode:3},{...base,mode:3,r2:0}),false,'双色比第二色');
  assert.equal(x.PowerPeak.sameSettings({...base,mode:0},{...base,mode:0,hz:9}),true,'常亮不比频率');
  assert.equal(x.PowerPeak.sameSettings({...base,mode:4},{...base,mode:4,r:0,r2:0}),true,'彩虹不比双色');
  const bare=x.PowerPeak.setRequest;
  assert.equal(x.bytesToHex(bare(base)),x.bytesToHex(x.PowerPeak.setRequest(base)),'setRequest 裸传不丢 VERSION');
}

// 灯条颜色校正：调色板 sRGB -> LED 线性占空比（固件无伽马），读回逆变换
assert.deepEqual([0xff,0x69,0xb4].map(x.srgbToLed), [0xff,0x24,0x74], '粉色 ff69b4 线性化');
assert.deepEqual([0x87,0xce,0xfa].map(x.srgbToLed), [0x3e,0x9d,0xf4], '天蓝 87cefa 线性化');
assert.equal(x.srgbToLed(0), 0, '黑不变');
for (let v = 1; v <= 6; v++) assert.equal(x.srgbToLed(v), 1, '极暗 sRGB 保底 LED1 不消失 ' + v);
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
assert.ok(html.includes('encodeLedColors(form)') && html.includes('decodeLedColors(raw)')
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
assert.equal(x.bytesToHex(x.StandbyLight.clearRequest()),
  '5aa50b3e0170f1424c000000a602ffffffa5', '待机灯清除配置帧 A6 len11');
assert.deepEqual(x.StandbyLight.parseReply(new Uint8Array(
  [0x5A, 0xA5, 11, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA4, 4, 0x44, 0x55, 0x66, 0xA5])),
  { enabled: true, mode: 4, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 0x44, g2: 0x55, b2: 0x66, legacy: false, persist: 'unknown', persistRaw: { modeFlag: false, freqFlag: false, extra: null } },
  '待机灯回执解析（双色交替全参数）');
assert.deepEqual(x.StandbyLight.parseReply(new Uint8Array(
  [0x5A, 0xA5, 11, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA0, 4, 0x44, 0x55, 0x66, 0xA5])),
  { enabled: false, mode: 0, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 0x44, g2: 0x55, b2: 0x66, legacy: false, persist: 'unknown', persistRaw: { modeFlag: false, freqFlag: false, extra: null } },
  '待机灯回执解析（灭）');
assert.equal(x.StandbyLight.isReply(new Uint8Array(
  [0x5A, 0xA5, 11, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA6, 4, 0x44, 0x55, 0x66, 0xA5])),
  false, '待机灯回执拒绝 A6');
// 回归（2026-12-27 实车）：exchange 把 isReply 裸传给 dispatchFrame 作
// req.predicate(plain) 调用，this 变成 req；isReply 内用 this.isLegacyReply
// 必抛 TypeError，真回帧被扔、读/应用 2 秒超时。裸传调用必须成立。
{
  const req = { predicate: x.StandbyLight.isReply };
  assert.equal(req.predicate(new Uint8Array(
    [0x5A, 0xA5, 11, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA1, 4, 0x44, 0x55, 0x66, 0xA5])),
    true, '待机灯 isReply 裸传 predicate 调用不丢 this');
  assert.equal(req.predicate(new Uint8Array(
    [0x5A, 0xA5, 7, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA1, 0xA5])),
    true, '待机灯旧固件 isReply 裸传 predicate 调用不丢 this');
  assert.ok(html.includes('响应匹配判断异常（按不匹配处理）')
    && html.includes('处理通知帧失败（已跳过该帧）'),
    'dispatch predicate/单帧异常不吞真回帧');
}
// 旧 BL 固件兼容：len7 写/回，只常亮/灭+主色
assert.equal(x.bytesToHex(x.StandbyLight.setLegacyRequest(sb)),
  '5aa5073e0170f1424c112233a1a5', '待机灯旧固件写入帧 len7');
assert.equal(x.bytesToHex(x.StandbyLight.setLegacyRequest({ ...sb, enabled: false })),
  '5aa5073e0170f1424c112233a0a5', '待机灯旧固件写入帧 len7 灭');
assert.deepEqual(x.StandbyLight.parseReply(new Uint8Array(
  [0x5A, 0xA5, 7, 0x01, 0x3E, 0x71, 0xF1, 0x42, 0x4C, 0x11, 0x22, 0x33, 0xA1, 0xA5])),
  { enabled: true, mode: 1, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 255, g2: 255, b2: 255, legacy: true, persist: 'unknown', persistRaw: null },
  '待机灯旧固件回执解析 len7');
assert.ok(x.StandbyLight.sameState({ ...sb, mode: 4 },
  { enabled: true, mode: 1, hz: 4, r: 0x11, g: 0x22, b: 0x33, r2: 255, g2: 255, b2: 255, legacy: true, persist: 'unknown', persistRaw: null }),
  '旧固件降级只比常亮+主色');
assert.ok(html.includes('setLegacyRequest') && html.includes('旧待机灯固件只支持常亮/灭+主色')
  && html.includes('落盘无回执，重启后读取仍一致才算保存成功')
  && html.includes('encodeLedColors(Lighting.defaultState(zone))')
  && html.includes('const z=decodeLedColors(raw)'),
  '旧固件降级/落盘回执文案/恢复默认伽马/体检逆变换已接线');
assert.ok(html.includes('zoneStandby') && html.includes('待机灯（蓝牙连接未开机）')
  && html.includes('standbyMode') && html.includes('双色交替') && html.includes('彩虹')
  && html.includes('standbyColor2') && html.includes('standbyHz')
  && html.includes('btnStandbyApply') && !html.includes('btnStandbyRead') && !html.includes('btnCapRead')
  && html.includes('btnStandbyClear') && html.includes('清除待机配置')
  && html.includes('clearStandbyLight')
  && !html.includes('清除待机配置：降级原厂固件前先清除')
  && !html.includes('蓝牙已连接、车辆未开机时灯条的模式与颜色')
  && !html.includes('102/255'), '待机灯入口/五模式/双色/频率，说明整段已删');
assert.ok(!html.includes('makePoller') && !html.includes('btnPeakPoll') && !html.includes('btnDiagPoll'), '实时读取轮询已删除');
assert.ok(html.includes('上次读取 raw / 触发 / 峰值') && !html.includes('实时 raw / 触发 / 峰值'), '功率爆闪读数是上次读取快照，不冒充实时');
// opt6 轮询并发：双轮询全局互斥排队、toggle 在途关开补排、
// BFG 电流与实车双闪路径暂停轮询防吞发送
assert.ok(!html.includes('pollInFlight') && !html.includes('suspendAllPollers'), '轮询基础设施已删干净');
// opt4 残余 1：panelAction 期间暂停功率轮询，防帧间隙抢锁误报失败
assert.ok(html.includes('id="peakPreview"') && html.includes('功率爆闪网页模拟预览'), '功率爆闪网页预览');
// opt4 残余 3：第二色发送前 565 感知量化+暗色保底，重启恢复值=发送值
assert.equal(x.quantize565Led(0, 5), 0, '565 量化黑不变');
assert.equal(x.quantize565Led(1, 5), 8, '565 暗色保底 R/B 非零不消失');
assert.equal(x.quantize565Led(1, 6), 4, '565 暗色保底 G 非零不消失');
assert.equal(x.quantize565Led(x.srgbToLed(16), 5), 8, 'sRGB16 伽马后不再重启消失');
for (let v = 0; v <= 255; v++) {
  for (const bits of [5, 6]) {
    const q = x.quantize565Led(v, bits);
    const restored = x.expand565Channel(bits === 5 ? q >> 3 : q >> 2, bits);
    assert.equal(restored, q, '565 量化值重启恢复不变 ' + v + '/' + bits);
    const roundPacked = bits === 5 ? (q * 31 + 128) >> 8 : (q * 63 + 128) >> 8;
    assert.equal(x.expand565Channel(roundPacked, bits), q,
      'opt5 565 舍入打包恢复量化值 ' + v + '/' + bits);
    assert.equal(x.quantize565Led(q, bits), q, '565 量化幂等 ' + v + '/' + bits);
    if (v > 0) assert.ok(q > 0, '565 非零保底 ' + v + '/' + bits);
  }
  const e1 = x.encodeStandbyColors({ r: 0, g: 0, b: 0, r2: v, g2: v, b2: v });
  const d = x.decodeLedColors(e1);
  const e2 = x.encodeStandbyColors({ r: 0, g: 0, b: 0, r2: d.r2, g2: d.g2, b2: d.b2 });
  assert.deepEqual([e2.r2, e2.g2, e2.b2], [e1.r2, e1.g2, e1.b2],
    '第二色读回逆变换后再应用稳定 ' + v);
}
assert.ok(html.includes('encodeStandbyColors('),
  '待机应用走第二色量化编码');
// opt4 残余 4：预览呼吸下限/周期、彩虹转速、全局亮度与固件对齐
assert.equal(x.standbyBreathBrightness(0, 2), 0, '呼吸下限 0 全灭');
assert.equal(x.standbyBreathBrightness(1024, 2), 255, '呼吸峰值全亮');
assert.equal(x.standbyBreathBrightness(2048, 2), 0, '呼吸周期 4096/2=2048ms');
assert.equal(x.standbyBreathBrightness(1024, 4), 0, '呼吸周期 4096/4=1024ms');
assert.deepEqual(x.standbyRainbowLed(0, 2), [255, 0, 0], '彩虹起点红');
assert.deepEqual(x.standbyRainbowLed(1024, 2), [0, 255, 255], '彩虹半圈青');
assert.deepEqual(x.standbyRainbowLed(2048, 2), [255, 0, 0], '彩虹周期 4096/2=2048ms');
assert.deepEqual(x.standbyPreviewRgb(
  { enabled: true, mode: 1, hz: 4, r: 255, g: 105, b: 180, r2: 0, g2: 215, b2: 255 }, 0),
  [255, 105, 180], '预览常亮全亮原色');
assert.deepEqual(x.standbyPreviewRgb(
  { enabled: true, mode: 1, hz: 4, r: 255, g: 255, b: 255, r2: 0, g2: 0, b2: 0 }, 0, 50),
  [188, 188, 188], '预览全局亮度 50% 过缩放尾');
assert.ok(html.includes('standbyPreviewRgb('),
  '待机预览接固件时序');
// opt4 残余 2：旧持久化固件 A6 清除重试+回读探测+明示
assert.ok(html.includes('疑似旧持久化固件不支持清除帧 A6')
  && html.includes('先刷 opt7') && !html.includes('opt6') && !html.includes('先刷 opt4') && !html.includes('先刷 opt5') && html.includes('切勿直接降级'),
  '旧持久化固件清除不完全明示');
// opt5 落盘回执定版：freq|0x80=未落盘（如 0x85=freq5），掩 bit7 取
// freq、置位报 failed 明确提示未保存，不判整帧无效；未置位含旧固件
// 无回执仍 unknown 不冒充已保存。a0 关灯 opt5 起落 legacy 解冻结。
{
  const mk = (mode, hz, extra) => extra === undefined
    ? new Uint8Array([0x5A, 0xA5, 11, 1, 0x3E, 0x71, 0xF1, 0x42, 0x4C,
      0x11, 0x22, 0x33, mode, hz, 0x44, 0x55, 0x66, 0xA5])
    : new Uint8Array([0x5A, 0xA5, 12, 1, 0x3E, 0x71, 0xF1, 0x42, 0x4C,
      0x11, 0x22, 0x33, mode, hz, 0x44, 0x55, 0x66, extra, 0xA5]);
  const failed = x.StandbyLight.parseReply(mk(0xA4, 0x85));
  assert.equal(failed.hz, 5, 'opt5 0x85 掩 bit7 取 freq5');
  assert.equal(failed.mode, 4, 'opt5 未落盘 mode 不变');
  assert.deepEqual([failed.r, failed.g, failed.b, failed.r2, failed.g2, failed.b2],
    [0x11, 0x22, 0x33, 0x44, 0x55, 0x66], 'opt5 未落盘颜色不变');
  assert.equal(failed.persist, 'failed', 'opt5 freq|0x80 报未落盘');
  assert.equal(x.StandbyLight.isReply(mk(0xA4, 0x85)), true, 'opt5 未落盘不判整帧无效');
  assert.equal(x.StandbyLight.parseReply(mk(0xA0, 0x82)).persist, 'failed',
    'opt5 清除回帧 0x82 报未落盘');
  for (const [f, raw] of [
    [mk(0xB4, 4), { modeFlag: true, freqFlag: false, extra: null }],
    [mk(0xA4, 4, 1), { modeFlag: false, freqFlag: false, extra: 1 }],
  ]) {
    const parsed = x.StandbyLight.parseReply(f);
    assert.equal(parsed.mode, 4, '预留位置掩码解析模式');
    assert.equal(parsed.hz, 4, '预留位置掩码解析频率');
    assert.equal(parsed.persist, 'unknown', '未置位不冒充已保存');
    assert.deepEqual(parsed.persistRaw, raw, '预留位置原始标志记录');
  }
  assert.equal(x.StandbyLight.isReply(mk(0xB6, 4)), false, '仍拒 B6');
  assert.equal(x.StandbyLight.isReply(mk(0xA4, 0x80)), false, '仍拒频率 0（0x80）');
  assert.equal(x.StandbyLight.isReply(mk(0xA4, 0x8B)), false, '仍拒频率 11（0x8B）');
  assert.ok(html.includes("actual.persist==='failed'")
    && html.includes('固件回执未落盘（已重试仍未保存）')
    && html.includes('保存记录损坏')
    && html.includes('opt7 固件关灯同时清除已保存配置解冻结')
    && html.includes('旧格式 a0（关灯带色）记录未清除，也会这样报、不是假报')
    && html.includes('须发 a0 关灯应用或 a6 清除待机配置落 legacy')
    && html.includes('再读取确认无 freq|0x80（不再报未落盘）后才能降级原厂')
    && !html.includes('旧记录假报'),
    'opt7 未落盘/坏记录/旧格式a0未清除区分提示/a0 解冻结文案已接线');
}


assert.ok(!html.includes('zoneRegen') && !html.includes('动能回收灯')
  && !html.includes('RegenLight') && !html.includes('btnRegenApply'),
  '动能回收灯区已删除');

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
assert.equal(items.length, 47, '固件数量'); // 含主题包/二级菜单三包；修复巅值0.4kw上限与群友包已下线
assert.ok(!items.some(i => i.label === 'DIS · 修复巅值0.4kw上限' || i.sub === '修复巅值0.4kw上限版本' || i.sha === 'd7befe070d3cfcacbcff3d42495fd66624d4e48f94a3383d67e2bd79d901ee9d'), '修复巅值0.4kw上限条目已下线');
// 明日香主题包固件已按主人要求改成原群友包的包，条目名/备注不变；群友包条目已下线
const asuka = x.PROFILES['MZMIX2024'].items.find(i => i.label === 'TFT · 明日香主题包');
assert.ok(asuka, '24 MZMIX 明日香主题包条目');
assert.equal(asuka.sub, 'Unit02 主题 · NOS 充能条', '明日香主题包备注');
assert.equal(asuka.file, 'TFT_MZMIX24_v341_Unit02_SwapTFT_V5_PurpleNOS_13s_200ms_FramedMenu_blueEncrypt.bin', '明日香主题包文件名（原群友包）');
assert.equal(asuka.sha, '92eec4f023f5dc05cd74f124e0126c65ce4650dc249df814a49657b459fe3199', '明日香主题包 SHA（原群友包）');
assert.equal(asuka.size, 1804592, '明日香主题包大小（原群友包）');
assert.equal(asuka.b64, 1, '明日香主题包 base64 资产（原群友包）');
assert.ok(!items.some(i => i.label === 'TFT · 群友包别乱刷' || i.sub === '群友包 别乱刷'), '群友包条目已下线');
// DIS v14 菜单配套已按主人要求换 opt13 包并改名 v15
const v15 = x.PROFILES['MZMIX2024'].items.find(i => i.label === 'DIS · v15 TFT R4 菜单配套');
assert.ok(v15, '24 MZMIX v15 TFT R4 菜单配套条目');
assert.equal(v15.kind, 'DIS', 'v15 菜单配套 DIS');
assert.equal(v15.file, 'DIS_v14_noclamp400_plus_standby_BL_persist_opt13_candidate_blueEncrypt.bin', 'v15 菜单配套文件名（opt13）');
assert.equal(v15.sha, 'a51d790fcaf01b557b6f36a24fd72efae1a95ed873d4e48e72b33107842bfcb9', 'v15 菜单配套 SHA（opt13）');
assert.equal(v15.size, 392968, 'v15 菜单配套大小');
assert.equal(v15.b64, 1, 'v15 菜单配套 base64 资产');
assert.ok(!items.some(i => i.label === 'DIS · v14 TFT R4 菜单配套' || i.sha === '77c36de59ecd2dcea6e660bf70fddbd4611982922536879fa5ba96feeff4fd5c'), '旧 v14 菜单配套条目已替换');
assert.ok(x.PROFILES['MZMIX2024'].note.includes('DIS v15 TFT R4'), '方案 note 同步 v15');
const v16 = x.PROFILES['MZMIX2024'].items.find(i => i.label === 'DIS · v16 档位联动版');
assert.ok(v16, '24 MZMIX v16 档位联动版条目');
assert.equal(v16.kind, 'DIS', 'v16 档位联动版 DIS');
assert.equal(v16.file, 'DIS_MZMIX24_v16_menu_blueEncrypt.bin', 'v16 档位联动版文件名');
assert.equal(v16.sha, '1e0b278cfedb92f3fead67724356ae91ec49d590ce4b370ae2f4563a67ce9654', 'v16 档位联动版 SHA');
assert.equal(v16.size, 392968, 'v16 档位联动版大小');
assert.equal(v16.b64, 1, 'v16 档位联动版 base64 资产');
assert.ok(!v16.sub.includes('无超速提醒') && !x.PROFILES['MZMIX2024'].note.includes('无超速提醒'), 'v16 文案不含无超速提醒');
const v20 = x.PROFILES['MZMIX2024'].items.find(i => i.label === 'TFT · v20.0 档位联动版');
assert.ok(v20, '24 MZMIX v20.0 档位联动版条目');
assert.equal(v20.kind, 'TFT', 'v20.0 档位联动版 TFT');
assert.equal(v20.file, 'TFT_Z019CYX25E8C8297_v341_practical_v20_0_blueEncrypt.bin', 'v20.0 档位联动版文件名');
assert.equal(v20.sha, '9ea34e6b274bc522cd585208892dea8239584e2fa6f7cfcac8a3cd9573b61777', 'v20.0 档位联动版 SHA');
assert.equal(v20.size, 1812784, 'v20.0 档位联动版大小');
assert.equal(v20.b64, 1, 'v20.0 档位联动版 base64 资产');
assert.ok(x.PROFILES['MZMIX2024'].note.includes('DIS v16') && x.PROFILES['MZMIX2024'].note.includes('TFT v20.0'), '方案 note 同步 v16/v20.0');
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
for (const m of ['M5 100','M3 95C Max','Mz3 30']) assert.ok(html.includes(m), '适用车型 '+m);
assert.ok(html.includes('SN 以 N 开头的车辆（含 N3）只读不写'), '电流 N-SN 禁写文案一致');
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
assert.ok(html.includes("if(REMOVED_TFT_SHA256.has(sha))"), '救砖自定义拦截禁用固件（不分槽位）');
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
assert.ok(html.includes('function wsPreloadPreviewImages()') && html.includes('requestIdleCallback(prefetch'), '主题预览图空闲预加载');
assert.ok(html.includes('const wsThemeBtns=') && html.includes('wsThemeBtns.forEach'), '主题按钮节点缓存');
assert.ok(html.includes('if(wsPv.menuKey!==menuKey)'), '菜单预览只在形态变化时重建');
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
assert.ok(html.includes('v2.9.5') && html.includes('versionCode>87'), 'v2.9.5 版本');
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
assert.ok(html.includes('id="wsMenuPv"') && html.includes('车辆数据') && html.includes('音乐') && html.includes('设置') && !html.includes('功率限制'), '二级菜单预览 NbMenu 五项');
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
  assert.equal(applied.desc, 23, '描述符实际写入23条（1条白色保留不写）');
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
  'MZ3 30 功能来自 nailongtangwang-67/NinebotControllerDebug（作者：nailongtangwang-67）',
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
assert.ok(html.includes("b.id==='btnBfgWriteProfile'||b.id==='btnBfgWriteDis') b.disabled=!bfgReady"), '写入按钮加认证/bfgState/serial 条件');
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
assert.ok(!rawHtml.includes('项目仓库：') && !rawHtml.includes('github.com/xiaojian1020/ninebot-web'), '关于区项目仓库行已删（2026-12-31 主人要求）');
console.log('douyin assertions passed');
// 打开速度优化：工坊懒初始化、上游/SW 延后、赞赏码瘦身
assert.ok(html.includes('function ensureWorkshop()'), '工坊懒初始化');
assert.ok(html.includes("if(name==='workshop'&&!(opts&&opts.deferWorkshop)){ ensureWorkshop();"), '进工坊页才初始化');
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
assert.equal((rawHtml.match(/class="ver-pill">v2\.9\.5</g)||[]).length,5,'五页胶囊统一v2.9.5');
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
assert.ok(html.includes('const deadline=Date.now()+5000;'),'浏览5秒倒计时');
assert.ok(html.includes('showEntryDisclaimer();'),'解锁后/已解锁进站显示声明');
assert.ok(html.includes("ok.textContent='我已知晓并继续';"),'倒计时结束可进入');
assert.ok(html.includes("classList.add('nb-entry-gate')") && rawHtml.includes('html.nb-entry-gate body::before'), '首帧遮罩head先挂类+CSS整页盖住，刷新不先露主页');
assert.ok(rawHtml.includes('<div id="disclaimer" class="open"'), '声明弹层默认open，解析到即显示不等主脚本');
assert.ok(html.includes("(function init(){\n  showEntryDisclaimer();"), 'init最先弹声明倒计时');
assert.ok(html.includes("classList.remove('nb-entry-gate')"), '声明关闭摘首帧遮罩');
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
assert.ok(html.includes("蓝牙连接超时（12 秒）"), 'gatt.connect 12秒超时');
assert.ok(html.includes("withTimeout(this.rx.startNotifications(),8000,'开启蓝牙通知')"), 'startNotifications 超时');
assert.ok(html.includes('半开连接清理'), '连接失败半开清理');
assert.ok(html.includes('this.identity=null; this.enc=null; this.server=null; this.tx=null; this.rx=null;'), '断开全清理会话');
assert.ok(html.includes('if(!this.rx._ninebotNotifyHooked)'), '通知监听去重防重连叠加');
assert.ok(html.includes('计数器分配+加密+写入在同一写队列任务内串行'), '计数器与上wire顺序串行');
assert.ok(html.includes("if(!this.enc){ const e=new Error('蓝牙未连接，未发送')"), '断开后发送快速失败说人话');
assert.ok(html.includes('忽略 MAC 不匹配的响应帧（旧会话残帧或丢字节错位）'), '残帧只丢不杀pending');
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
assert.ok(html.includes("label+'回帧不符") && html.includes("label=label||'快换壁纸'"), '回帧不符日志带帧信息（标签区分快换/双图）');
assert.ok(html.includes("label+'无回帧"), '无回帧超时日志区分');
assert.ok(!html.includes("log('快换壁纸失败：'"), '快换失败日志不重复');
assert.ok(rawHtml.includes('#workshopCard .row button,#logCard .row button{flex:1 1 calc(50% - 5px)'), '工坊/日志按钮两列');
assert.ok(rawHtml.includes('#logCard .row{padding-right:52px'), '日志行给回顶部留位');
assert.ok(html.includes("6160620:'MZP5'"), '236x94版本MZP5');
assert.ok(html.includes('const w=sup.w, h=sup.h'), '快换尺寸随主题配置不写死240x118');
assert.ok(html.includes('非蓄能分框（236×114）不支持快换壁纸'), '非蓄能236x114明确拦截');
assert.ok(html.includes('id="wsWallNote"')||rawHtml.includes('id="wsWallNote"'), '快换支持状态提前提示');
assert.ok(html.includes('btn.disabled=!sup.ok||globalLockActive()'), '不支持快换时发送按钮禁用');
assert.ok(html.includes('或直接用上方生成固件刷入换壁纸'), '不支持时指明生成刷写替代路径');
assert.ok(!html.includes('7471476'), '236x114无版本标识不硬编');
assert.ok(html.includes('f[6]===expectIdx0&&(f[2]===respLen||(tlv138&&f[2]===14))'), '快换/双图回帧严格idx+len过滤杂帧，138另接受原厂14B TLV');
assert.ok(rawHtml.includes('scale(.42)'), '悬浮预览缩小不压按钮');
assert.ok(html.includes('Math.floor(Math.max(0,el.scrollTop-10)/lh)*lh'), '日志滚动对齐行高');
assert.ok(html.includes('async function wsWallAction(restore)'), '快换统一入口带锁');
assert.ok(html.includes('await acquireWakeLock();'), '快换保亮屏');
assert.ok(html.includes("otaInProgress=true; const panelToken=acquirePanelBusy('wall');"), '快换占用OTA锁走流控写');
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
  assert.ok(src.includes('this.otaPaceMs=Math.min(25,this.otaPaceMs*1.5)'),'OTA pacing backoff on slow barrier');
  assert.ok(src.includes('resetOtaPace(preserve){'),'OTA pace reset per flash, resume preserves');
  assert.ok((src.match(/this\.resetOtaPace\(/g)||[]).length>=4,'DIS/TFT/MCU/wall reset pace');
  assert.ok(src.includes('if(!canWithResp && this.otaPaceMs<20) this.otaPaceMs=20;'),'no barrier -> conservative pace floor');
  assert.ok((src.match(/this\.noteOtaRetransmit\(\);/g)||[]).length>=3,'retransmit widens pace DIS/TFT/MCU');
  assert.ok(src.includes('刷写中断：蓝牙断开时进度'),'disconnect logs flash progress');
  assert.ok(src.includes('自动重连续刷（第 ${attempt+1}/2 次）'),'TFT auto reconnect resume max 2');
  assert.ok(src.includes("kind!=='TFT'||flashAbort||attempt>=2"),'DIS/MCU no auto resume');
  assert.ok(src.includes('await stopWsLink'),'stop link + wake lock in runFlash');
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
assert.ok(html.includes('const budget=cfg.mode===1?22160:30298;'), 'overlay生成预算22-30KB');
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
assert.ok(html.includes('wsCompressWall(img,w,h,22128)'), '快换完整压缩链且预算调回最高22128');
assert.ok(html.includes('[256,192,128,96,64,48,32,24,16,12,8]'), '压缩链调色板降至8色');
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
  assert.ok(m[0].includes('wsSyncUi(true)'), '选图失败同步界面状态且不重置 NOS');
}
console.log('workshop LZO hash + wallpaper pick-failure assertions passed');

// 全网页 bug 排查修复回归（2026-12-25）：1/2/4/6/8/14/16 + 旧键清理
{
  // 1 救砖停止：connect 后、认证后、runFlash 前都查停止标志，runFlash 不清救砖停止
  assert.ok((html.match(/rescueStopRequested\|\|!rescueRunning/g) || []).length >= 2
    && html.includes('while(rescueRunning&&gen===rescueGen&&!rescueStopRequested)'), '救砖停止多点检查');
  assert.ok(html.includes("if(rescueRunning&&rescueStopRequested){ log('救砖已请求停止，未开始刷写。'); return failEarly(null); }"), 'runFlash 救砖停止守卫+清锁');
  assert.ok(html.includes('if(!rescueRunning) flashAbort=false;'), 'runFlash 不清救砖停止标志');
  // 2 bfgState 绑 SN
  assert.ok(html.includes('serial:client.identity?client.identity.serial:null'), 'readBfgAll 记录 SN');
  assert.ok((html.match(/bfgState\.serial!==client\.identity\.serial/g) || []).length >= 2, 'Profile/0x92 写入前校验 SN');
  assert.ok(html.includes('clearCalibrationUi(calSerial?'), '断开/换车清校准DOM');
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
  assert.ok(html.includes('let modalBusy=false, modalOpenedAt=0;'), 'modalBusy 守卫');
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
  assert.ok(html.includes('无法确认已屏蔽，已中止生成'), '原字节不匹配中止生成fail-closed');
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
  assert.throws(()=>x.wsApplyWeatherShield(bad), /已中止生成/, '原字节不匹配中止');
  assert.equal(bad[0xb60c], 0x00, '跳过时不硬打');
}
console.log('weather warn shield assertions passed');

// 一键全车体检：卡片注册、只读、异常判定、未读到标注、分享
{
  assert.ok(html.includes('id="healthCard"'), '体检卡存在');
  assert.ok(html.includes("'page-home':['btWarn','resumeBanner','connectCard','vehicleCard','healthCard','logCard']"), '体检卡注册首页连接卡下');
  assert.ok(html.includes('<div class="card glass" id="healthCard">'), '体检卡未连接也显示');
  assert.ok(!html.includes('id="healthCard" style="display:none"'), '体检卡不隐藏');
  assert.ok(html.includes('连接认证后可用'), '未连接体检提示');
  assert.ok(html.includes("$('healthCard').style.display='block'"), '体检卡始终显示');
  assert.ok(html.indexOf('id="connectCard"')<html.indexOf('id="vehicleCard"')&&html.indexOf('id="vehicleCard"')<html.indexOf('id="healthCard"'), '车辆卡在连接卡下方体检卡上方，临时配对不被体检卡压到屏外');
  assert.ok(html.indexOf('id="btnPair"')>html.indexOf('id="connectCard"')&&html.indexOf('id="btnPair"')<html.indexOf('id="vehicleCard"')&&html.includes("pairRow.style.display=(connected&&client.identity&&!client.authenticated)?'flex':'none'"), '临时配对按钮在连接卡内、未认证时显示');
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
  assert.ok(x.errText(netErr,'x','write').includes('蓝牙写入失败（已断开）') && x.errText(netErr,'x','ble').includes('已断开') && x.errText(netErr,'x','connect').includes('连接失败'),'NetworkError 语境区分');
  assert.ok(x.errText(netErr,'x').includes('网络连接失败'),'非蓝牙语境仍为网络失败');
  assert.ok(html.includes("errText(e,'蓝牙写入失败（已断开），请重新连接车辆','write')"),'writeWireNow 带蓝牙语境重抛');

  // 1 联动/快换走 exchange 共用锁，不再直接 newPending；刷写/救砖/面板先停联动
  assert.ok(!html.includes('client.newPending'),'无直接 client.newPending 绕锁');
  assert.ok(html.includes('await stopWsLink(\'开始刷写\')'),'runFlash 停联动');
  assert.ok(html.includes('await stopWsLink(\'开始救砖\')'),'startRescue 停联动');
  assert.ok(html.includes('await stopWsLink(\'开始其他操作\')'),'panelAction 停联动');
  assert.ok(html.includes('wsLink.loopPromise=wsLinkLoop(session)'),'联动循环 promise 可等待');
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
  assert.ok(html.includes('已清除该设备并重新显示'),'已选车后 SecurityError 不循环弹选车');
  assert.ok(html.includes('继续轮换扫描其他已授权设备'),'救砖扫描轮换不卡首个设备');
  assert.ok(html.includes("el.id==='btnRescuePick') return rescueRunning"),'救砖点选按钮不被全局锁禁用');

  // 8 设备名按 id 存本机回退
  x.rememberDeviceName('dev-1','NB-TEST');
  assert.equal(x.storedDeviceName('dev-1'),'NB-TEST','设备名按 id 存储');
  assert.ok(html.includes('storedDeviceName(device.id)'),'connect 空名回退');

  // 低风险：计数器检查 / properties / SW 刷新避让 / fwDb 单例
  assert.ok(html.includes('加密计数器剩余不足'),'刷写前计数器检查');
  assert.ok(html.includes('props.write!==false'),'写入方式查 properties.write（部分缺失按可用）');
  assert.ok(html.includes('swBlockReason')&&html.includes('generateBusy')&&html.includes('modalBusy'),'SW 刷新避开配对/校准/生成/确认');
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
// App 重新配对轮换车端密钥后，浏览器旧密钥认证失败必须保持连接可直接临时配对，
// 不能断开逼清浏览器缓存（2026-12-27 实车反馈）
{
  assert.ok(html.includes("e.code='STALE_KEY'"), '旧密钥失效判定');
  assert.ok(html.includes('不用清浏览器缓存'), '失效后免清缓存文案');
  assert.ok(html.includes('forgetKey(identity.serial)'), '失效清本机旧密钥');
  assert.ok(html.includes('6000, false, !savedKeyLogin'), '保存密钥登录超时不断开');
  const c=new x.BleClient();
  let disconnected=false;
  c.disconnect=()=>{ disconnected=true; };
  c.enc={establish:async()=>{},
    decryptFrame:async()=>({valid:false,counter:1,plain:new Uint8Array(7)})};
  c.sendEncryptedRequest=async()=>{
    setTimeout(()=>c.handleNotification(
      new Uint8Array([0x5a,0xa5,0,4,0x3e,0x5d,1,0,0,0,0,0,1])),0);
  };
  const identity={savedKey:true,authParameter:new Uint8Array(16),
    serialBytes:new Uint8Array(14),serial:'TESTSN12345678'};
  await assert.rejects(()=>c.login(identity,new Uint8Array(16)),
    e=>e.code==='STALE_KEY','MAC 不匹配立即判旧密钥失效');
  assert.equal(disconnected,false,'旧密钥失效不断开蓝牙');
  assert.equal(c.pending,null,'失效后无残留 pending，可直接配对');
  x.storeKey('TESTSN12345678',new Uint8Array(16).fill(0xCD));
  x.forgetKey('TESTSN12345678');
  assert.equal(x.savedKeyFor('TESTSN12345678'),null,'forgetKey 清会话与本机旧密钥');
}
console.log('stale saved-key regression assertions passed');
console.log('audit 13-item regression assertions passed');

// 刷写蓝牙断连全面修复（2026-12-27）：行为测试
{
  const mkClient = () => {
    const c = new x.BleClient();
    c.device = { gatt: { connected: true, disconnect() { this.connected = false; } } };
    c.tx = { properties: { write: true, writeWithoutResponse: true },
      writeValueWithResponse: async () => {}, writeValueWithoutResponse: async () => {} };
    c.enc = { encryptFrame: async (counter, plain) => plain,
      decryptFrame: async () => ({ valid: true, counter: 99,
        plain: new Uint8Array([0x5a, 0xa5, 0, 0x23, 0x3e, 8, 0]) }) };
    c.authenticated = true;
    return c;
  };

  // GATT 写挂死：超时抛错+断开清理，不再卡死 writeChain/刷写
  {
    const c = mkClient();
    c.gattWriteTimeoutMs = 60;
    c.tx.writeValueWithoutResponse = () => new Promise(() => {});
    await assert.rejects(() => c.writeWireNow(new Uint8Array([1, 2, 3])),
      e => e.code === 'BLE_WRITE_TIMEOUT' && e.resumable, 'GATT 写挂死超时抛错');
    assert.equal(c.device.gatt.connected, false, '写超时断开清理防迟到帧串入');
    assert.equal(c.tx, null, '写超时后 tx 清空');
    // iapAndWait 写挂死同样进失败路径（旧版 pending 超时 unhandled、永不抛错）
    const c2 = mkClient();
    c2.gattWriteTimeoutMs = 60;
    c2.tx.writeValueWithoutResponse = () => new Promise(() => {});
    await assert.rejects(
      () => c2.iapAndWait(0x23, 8, 0, new Uint8Array(128), 5000, 'TFT IAP WRITE 0'),
      e => e.code === 'BLE_WRITE_TIMEOUT' && e.resumable, 'iapAndWait 写挂死进续刷路径');
    assert.equal(c2.pending, null, '写挂死后无残留 pending');
  }

  // IAP 响应超时：不断连、标志 resumable、pending 清理
  {
    const c = mkClient();
    await assert.rejects(
      () => c.iapAndWait(0x23, 8, 0, new Uint8Array(128), 80, 'TFT IAP WRITE 0'),
      e => e.code === 'BLE_TIMEOUT' && e.resumable, 'IAP 超时标志 resumable');
    assert.equal(c.device.gatt.connected, true, 'IAP 超时保持蓝牙连接不主动断');
    assert.equal(c.pending, null, 'IAP 超时后无残留 pending');
    assert.ok(html.includes('设备 IAP 状态不明'), 'IAP 超时明示状态不明不假装确定');
    assert.ok(html.includes("10000, 'DIS IAP WRITE '") && html.includes("8000, 'DIS IAP BEGIN'")
      && html.includes("10000, 'TFT IAP BEGIN'") && html.includes("10000, 'TFT IAP CRC'"),
      'DIS/TFT IAP 超时放宽');
    assert.ok(html.includes('armAfterSend'), '响应定时器发送完成后才启动');
  }

  // drain 总上限 2 秒：持续回帧也不能让 BEGIN/CRC 永不发送
  {
    const c = mkClient();
    let drainCounter = 100;
    c.enc.decryptFrame = async () => ({ valid: true, counter: ++drainCounter,
      plain: new Uint8Array([0x5a, 0xa5, 0, 0x23, 0x3e, 8, 0]) });
    let feeding = true;
    const feed = async () => {
      while (feeding) {
        await x.sleep(100);
        await c.handleNotification(new Uint8Array([0x5a, 0xa5, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
      }
    };
    const feedP = feed();
    const t0 = Date.now();
    await c.drainStrayIapAcks(0x23);
    const elapsed = Date.now() - t0;
    feeding = false; await feedP;
    assert.ok(elapsed >= 1800 && elapsed < 2800, 'drain 持续回帧 2 秒上限，实际 ' + elapsed + 'ms');
    assert.equal(c.pending, null, 'drain 上限后无残留 pending');
    // drain 中断开明确抛错不继续发送
    const c2 = mkClient();
    c2.device.gatt.connected = false;
    await assert.rejects(() => c2.drainStrayIapAcks(0x23),
      e => e.code === 'BLE_DISCONNECTED', 'drain 断开明确抛错');
  }

  // exchange 刷写期硬拦截 + 快换豁免
  {
    const c = mkClient();
    x.setOtaForTest(true);
    try {
      await assert.rejects(() => c.exchange(new Uint8Array([0x5a]), () => true, 100, false),
        e => e.code === 'OTA_IN_PROGRESS', '刷写期 exchange 硬拦截');
      c.sendEncryptedRequest = async (plain, req) => {
        if (c.pending === req) { c.pending = null; clearTimeout(req.timer); }
        req.resolve(new Uint8Array([0x5a, 0xa5, 0, 1, 0x3e, 8, 0]));
      };
      const f = await c.exchange(new Uint8Array([0x5a]), () => true, 1000, false, { otaExempt: true });
      assert.equal(f[6], 0, '快换豁免 exchange 放行');
    } finally { x.setOtaForTest(false); }
    assert.ok(!html.includes('otaExchangeExempt'), '全局 exchange 豁免标志已删，只认显式 otaExempt');
    assert.ok(html.includes("flashLockKind='TFT'; applyGlobalLock();"),
      '工坊刷写入口准备期上全局锁');
  }

  // RESET 写失败仍判成功（CRC 已过），不触发续刷
  {
    const c = mkClient();
    c.iapAndWait = async (board, cmd) =>
      new Uint8Array([0x5a, 0xa5, 0, board, 0x3e, cmd, 0]);
    c.iapNoWait = async () => { throw new Error('蓝牙写入失败（已断开），请重新连接车辆'); };
    let lastPercent = -1;
    await c.runTftOta(new Uint8Array(128), () => {}, p => { lastPercent = p; });
    assert.equal(lastPercent, 100, 'TFT RESET 失败仍完成 100%');
    await c.runDisOta(new Uint8Array(128), () => {}, p => { lastPercent = p; });
    assert.equal(lastPercent, 100, 'DIS RESET 失败仍完成 100%');
    assert.ok(html.includes('CRC 已通过，固件已写入，但 RESET 发送失败'), 'RESET 失败日志明示已写入');
    assert.ok(html.includes('车辆重启，蓝牙断开（刷写已完成，属预期）'), 'RESET 后断开不打刷写中断误报');
  }

  // resumeIndex == packetCount 允许进 CRC；status=5 耗尽 resumable
  {
    const c = mkClient();
    const stages = [];
    c.iapAndWait = async (board, cmd, index, data, timeout, stage) => {
      stages.push(stage);
      if (cmd === 7) return new Uint8Array([0x5a, 0xa5, 7, 0x23, 0x3e, 7, 0, 0, 0, 0, 2, 0, 0, 0]);
      return new Uint8Array([0x5a, 0xa5, 0, 0x23, 0x3e, cmd, 0]);
    };
    c.iapNoWait = async () => {};
    await c.runTftOta(new Uint8Array(256), () => {}, () => {});
    assert.deepEqual(stages, ['TFT IAP BEGIN', 'TFT IAP CRC'],
      'resumeIndex=packetCount 跳过写包直接 CRC');
    const c2 = mkClient();
    c2.iapAndWait = async (board, cmd) =>
      new Uint8Array([0x5a, 0xa5, 0, 0x23, 0x3e, cmd, cmd === 8 ? 5 : 0]);
    c2.iapNoWait = async () => {};
    await assert.rejects(() => c2.runTftOta(new Uint8Array(128), () => {}, () => {}),
      e => e.code === 'IAP_RETRANSMIT_EXHAUSTED' && e.resumable,
      'status=5 重传耗尽带 resumable 标志进自动续刷');
  }

  // pair 发送失败清 pending；旧设备断开事件不误杀新会话；灯效超时不断连
  {
    const c = mkClient();
    c.enc = { establish: async () => {}, establishPairing: async () => {} };
    c.sendEncryptedNoWait = async () => {};
    c.sendEncryptedRequest = async () => { throw new Error('蓝牙写入失败（已断开），请重新连接车辆'); };
    const identity = { authParameter: new Uint8Array(16), serialBytes: new Uint8Array(14) };
    await assert.rejects(() => c.pair(identity), /蓝牙写入失败/, 'pair 发送失败抛错');
    assert.equal(c.pending, null, 'pair 发送失败清 pending 不泄漏 60 秒定时器');

    const c2 = mkClient();
    const oldDev = { gatt: { connected: false } };
    c2.onDisconnected(oldDev);
    assert.equal(c2.authenticated, true, '旧设备断开事件不误杀新会话');
    const chainBefore = c2.recvChain;
    c2.device.gatt.connected = false;
    c2.onDisconnected(c2.device);
    assert.equal(c2.authenticated, false, '本设备断开正常清理');
    assert.notEqual(c2.recvChain, chainBefore, '断开重置 recvChain');

    const c3 = mkClient();
    let exchangeArgs = null;
    c3.exchange = async (...args) => {
      exchangeArgs = args;
      const reply = x.Lighting.setRequest({
        parking: { zone: 0, mode: 1, r: 1, g: 2, b: 3, r2: 4, g2: 5, b2: 6, hz: 4 },
        running: { zone: 1, mode: 0, r: 7, g: 8, b: 9, r2: 10, g2: 11, b2: 12, hz: 4 } });
      reply[3] = 0x01; reply[4] = 0x3E; reply[5] = 0x71;
      return reply;
    };
    await c3.readLighting();
    assert.equal(exchangeArgs[3], false, '灯效读超时不断连');
    await c3.setLighting({ zone: 0, mode: 1, r: 1, g: 2, b: 3, r2: 4, g2: 5, b2: 6, hz: 4 });
    assert.equal(exchangeArgs[3], false, '灯效写超时不断连');
  }

  // 节流下限 8ms、进度 DOM 节流、WakeLock 失败日志、计数器余量
  assert.ok(html.includes('Math.max(8,this.otaPaceMs*0.95)'), 'TFT 节流下限 8ms、衰减放慢');
  assert.ok(!html.includes('Math.max(4,this.otaPaceMs'), '旧 4ms 节流下限已删');
  assert.ok(html.includes('idx-lastProgressUiIdx<16'), '进度 DOM 每 16 包节流');
  assert.ok(html.includes('WakeLock 申请失败') && html.includes('await acquireWakeLock();'),
    'WakeLock await+失败打日志');
  assert.ok(html.includes('Math.ceil(packetCount*2*1.25)+128'),
    '计数器余量按发送+应答+25%重传预检');
  assert.ok(html.includes("el.id==='modalOk'"), '全局锁豁免确认弹窗按钮');
  // runFlash 早期 return 清 flashLockKind，全局锁不永久卡死
  {
    x.setFlashLock('TFT');
    const savedCounter = x.client.counter;
    x.client.counter = 0xFFFF;
    try {
      assert.equal(await x.runFlash('TFT', new Uint8Array(128), 'test'), false,
        '计数器不足 runFlash 早期返回');
      assert.equal(x.getFlashLock(), null, '早期 return 清 flashLockKind');
      assert.equal(x.getOta(), false, '早期 return 不留 ota 锁');
    } finally { x.client.counter = savedCounter; x.setFlashLock(null); }
  }
  console.log('flashing BLE disconnect comprehensive fix assertions passed');
}

// 刷固件中途断开四路审计修复（2026-12-27 SW v89）
{
  const mkClient = () => {
    const c = new x.BleClient();
    c.device = { gatt: { connected: true, disconnect() { this.connected = false; } } };
    c.tx = { properties: { write: true, writeWithoutResponse: true },
      writeValueWithResponse: async () => {}, writeValueWithoutResponse: async () => {} };
    c.enc = { encryptFrame: async (counter, plain) => plain,
      decryptFrame: async () => ({ valid: true, counter: 99,
        plain: new Uint8Array([0x5a, 0xa5, 0, 0x23, 0x3e, 8, 0]) }) };
    c.authenticated = true;
    return c;
  };
  // 路2-1 旧会话写超时不重置新会话写链
  {
    const c = mkClient();
    const timeoutErr = () => { const e = new Error('蓝牙写入超时'); e.code = 'BLE_WRITE_TIMEOUT'; return e; };
    let releaseOld;
    const oldTask = c.enqueueWrite(c.connGen, () => new Promise((_, rej) => { releaseOld = () => rej(timeoutErr()); }));
    await x.sleep(10);
    c.connGen++; // 断开/重连新会话
    const sentinel = Promise.resolve('new-session');
    c.writeChain = sentinel;
    releaseOld();
    await assert.rejects(() => oldTask);
    assert.equal(c.writeChain, sentinel, '旧会话超时不孤立新会话队列');
    // 同会话但已有后续排队也不重置（链身份守卫）
    const c2 = mkClient();
    const first = c2.enqueueWrite(c2.connGen, async () => { await x.sleep(20); throw timeoutErr(); });
    const second = c2.enqueueWrite(c2.connGen, async () => 'second-ran');
    await assert.rejects(() => first);
    assert.equal(await second, 'second-ran', '后续排队写不被超时重置孤立、顺序执行');
  }
  // 路2-2 节流：续刷保留 pace、上限统一 25、衰减放慢、start-to-start
  {
    const c = mkClient();
    c.otaPaceMs = 20; c.resetOtaPace(true);
    assert.equal(c.otaPaceMs, 20, '续刷保留已学慢速 pace 不回 8ms');
    c.resetOtaPace(false); assert.equal(c.otaPaceMs, 8, '全新刷写 pace 从 8ms');
    c.otaPaceMs = 20; c.noteOtaRetransmit();
    assert.equal(c.otaPaceMs, 25, '重传升速上限 25');
    assert.ok(html.includes('Math.min(25,this.otaPaceMs*1.5)'), '屏障升速上限统一 25 不反降');
    assert.ok(html.includes('this.otaLastWriteAt=Date.now();\n        };'), 'pace start-to-start 赋值');
    assert.ok(html.includes('{preservePace:attempt>0}'), '自动续刷保留 pace');
  }
  // 路2-3 properties 部分缺失按可用 + 同帧换模式重试 + withResp 节流
  {
    const c = mkClient();
    let used = '';
    c.tx = { properties: { writeWithoutResponse: true },
      writeValueWithResponse: async () => { used = 'with'; },
      writeValueWithoutResponse: async () => { used = 'without'; } };
    c.resetOtaPace(); c.otaWriteCount = 15;
    x.setOtaForTest(true);
    try { await c.writeWireNow(new Uint8Array([1])); } finally { x.setOtaForTest(false); }
    assert.equal(used, 'with', 'properties 缺 write 字段按可用，屏障走有响应写');
    const c2 = mkClient();
    const modes = [];
    c2.tx.writeValueWithoutResponse = async () => { modes.push('without');
      const e = new Error('write not supported'); e.name = 'NotSupportedError'; throw e; };
    c2.tx.writeValueWithResponse = async () => { modes.push('with'); };
    await c2.writeWireNow(new Uint8Array([1]));
    assert.deepEqual(modes, ['without', 'with'], '写方式不支持同帧换模式重试一次');
    assert.ok(html.includes("if(this.otaPaceMs<20) this.otaPaceMs=20; await paceWait();"),
      '只有有响应写时刷写也节流');
  }
  // 路2-4 写挂死但 ack 已到不断健康会话
  {
    const c = mkClient();
    c.gattWriteTimeoutMs = 60;
    setTimeout(() => { c.lastFrameAt = Date.now(); }, 15);
    await assert.rejects(() => c.gattWrite(() => new Promise(() => {}), c.connGen),
      e => e.code === 'BLE_WRITE_TIMEOUT' && e.ackProgress === true, 'ack 进展标记');
    assert.equal(c.device.gatt.connected, true, 'ack 已到不主动断健康会话');
    assert.notEqual(c.tx, null, '健康会话 tx 保留');
  }
  // 路2-5 通知重同步 + DataView byteOffset
  {
    assert.ok(html.includes('dv.buffer.slice(dv.byteOffset,dv.byteOffset+dv.byteLength)'),
      '通知 DataView 尊重 byteOffset');
    const c = mkClient();
    let validCount = 0;
    c.enc.decryptFrame = async wire => {
      if (wire[3] === 0x23) { validCount++;
        return { valid: true, counter: 50, plain: new Uint8Array([0x5a,0xa5,0,0x23,0x3e,8,0]) }; }
      return { valid: false, counter: 0, plain: new Uint8Array(0) };
    };
    // 坏帧(13B)内嵌真帧头，真帧后半在坏帧之后：重同步应救回真帧
    const bad = new Uint8Array([0x5a,0xa5,0,1,2, 0x5a,0xa5,0,0x23,0x3e,8,0,9, 9,9,9,9,9]);
    await c.handleNotification(bad);
    assert.equal(validCount, 1, '丢字节错位后重同步救回被吞 ack');
    assert.ok(html.includes('通知帧错位已重同步'), '重同步留痕');
    assert.ok(html.includes('cur.slice(stale.length)'), '半帧清理只剥过期前缀不删合并真帧');
  }
  // 路2-6 nextCounter 不毒化 + resumable
  {
    const c = mkClient();
    c.counter = 0x10000;
    assert.throws(() => c.nextCounter(), e => e.code === 'COUNTER_EXHAUSTED' && e.resumable);
    assert.equal(c.counter, 0x10000, '计数器耗尽抛错不再递增毒化');
    c.counter = 0xFFFF;
    assert.equal(c.nextCounter(), 0xFFFF, '上限值可用');
  }
  // 路2-7 MTU 只留痕不盲改
  assert.ok(html.includes('MTU 更小时无协议实证不盲降分片'), 'MTU 无回退明确日志');
  // 路1 R5 status=0 ackIdx 落后退回重发
  {
    const c = mkClient();
    const writeStages = [];
    let ackSeq = [0, 0, 1];
    c.iapAndWait = async (board, cmd, index, data, timeout, stage) => {
      if (cmd === 7) return new Uint8Array([0x5a,0xa5,7,0x23,0x3e,7,0, 0,1,0,255,255,255,255]);
      if (cmd === 8) { writeStages.push(stage);
        const ack = ackSeq.shift();
        return new Uint8Array([0x5a,0xa5,4,0x23,0x3e,8,0, ack,0,0,0]); }
      return new Uint8Array([0x5a,0xa5,0,0x23,0x3e,cmd,0]);
    };
    c.iapNoWait = async () => {};
    await c.runTftOta(new Uint8Array(256), () => {}, () => {});
    assert.deepEqual(writeStages, ['TFT IAP WRITE 0','TFT IAP WRITE 1','TFT IAP WRITE 1'],
      'ackIdx 落后当前包退回重发不跳包');
  }
  // 路1 R4 MCU 分块 status=5 整块重试
  {
    const c = mkClient();
    let noWait = 0, waits = 0;
    c.iapNoWait = async () => { noWait++; };
    c.iapAndWait = async () => { waits++;
      return new Uint8Array([0x5a,0xa5,0,0x02,0x3e,8, waits === 1 ? 5 : 0]); };
    const stages = [];
    await c.writeMcuBlocks(0x02, new Uint8Array(4096), m => stages.push(m), () => {}, {sent:0,acked:0});
    assert.equal(waits, 2, 'MCU 分块 status=5 重试整块');
    assert.equal(noWait, 64, '整块重发全部无应答分片');
    assert.ok(stages.some(m => m.includes('请求重传整块')), '整块重传留痕');
  }
  // 路1 R6/R10 无 pending IAP 错误日志 + RESET 警告不被完成文案覆盖
  {
    assert.ok(html.includes('收到无等待请求的 IAP 错误帧'), '无 pending IAP 错误帧留痕');
    assert.ok(html.includes('收到未匹配当前等待的 IAP 错误帧'), '未匹配 IAP 错误帧留痕');
    const c = mkClient();
    c.iapAndWait = async (board, cmd) => new Uint8Array([0x5a,0xa5,0,board,0x3e,cmd,0]);
    c.iapNoWait = async () => { throw new Error('蓝牙写入失败（已断开），请重新连接车辆'); };
    const stages = [];
    await c.runTftOta(new Uint8Array(128), m => stages.push(m), () => {});
    assert.ok(stages[stages.length - 1].includes('RESET 发送失败'), '完成文案保留 RESET 警告');
    assert.ok(c.lastResetWarning.includes('RESET 发送失败'), 'RESET 警告存档供最终状态显示');
  }
  // 路3 并发：救砖代次/生成锁/自检读校准 busy/双击隔离/电流双闪停联动/原生桥去重/预览定时器
  assert.ok(html.includes('rescueStarting') && html.includes('const gen=++rescueGen'),
    '救砖准备期锁+代次令牌防双开双循环');
  assert.ok(html.includes("$('btnRescueStart').disabled=rescueRunning||rescueStarting"),
    '救砖 settle 前禁用开始');
  assert.ok(html.includes('generateBusy=true; applyGlobalLock();')
    && html.includes('正在刷写固件，不能同时下载固件')
    && html.includes("if(otaInProgress&&title!=='写入固件') return;"),
    '独立生成/下载锁+OTA 进度不被覆盖');
  assert.ok(html.includes('不能左屏自检') && html.includes('不能读取油门校准'),
    '自检/读校准 busy 守卫');
  assert.ok(html.includes('minOkDelayMs:800') && html.includes('Date.now()-openedAt<minOkDelayMs'),
    'doubleConfirm 双击间隔隔离');
  assert.ok(html.includes("await stopWsLink('电流调节')")
    && html.includes("await stopWsLink('实车双闪')"), '电流/双闪先停联动');
  assert.ok(html.includes('charRegistry') && html.includes('deviceRegistry'),
    '原生桥通知监听对象复用不只增不减');
  assert.ok(html.includes('刷写期预览定时器停转'), '灯效预览定时器 OTA 停转');
  assert.ok(html.includes('救砖扫描期同样申请屏幕常亮')
    && html.includes('屏幕常亮申请失败：刷写期间'), 'WakeLock 救砖申请+失败明确提示');
  // 路4 恢复：resumable/旧记录不污染/重连重试/横幅取消重现/救砖停止文案
  assert.ok(html.includes('activeResume=null;') && html.includes('if(hadResume) clearResume(kind);'),
    '无 sha 不写/不删旧续刷记录');
  assert.ok(html.includes('(fw.sha&&!fw.custom)'), '救砖自定义固件不写续刷记录');
  assert.ok(html.includes('自动重连 3 次未认证成功'), '自动续刷重连纳入预算重试');
  assert.ok(html.includes('function dismissResume()') && html.includes('记录保留，重新连接车辆后会再次提示'),
    '续刷横幅取消后重连重现');
  {
    x.saveResume({sn:'TESTSN12345678',kind:'TFT',sha:'abc',label:'x',percent:10,at:1});
    x.dismissResume();
    assert.equal(x.loadResume().sha, 'abc', '取消横幅保留续刷记录');
    x.clearResume();
    assert.equal(x.loadResume(), null, 'clearResume 真清记录');
  }
  assert.ok(html.includes('配对已停止（蓝牙已断开）') && html.includes('救砖已停止，未再刷入'),
    '救砖停止不落入配对文案');
  assert.ok(html.includes("e.code='BLE_DISCONNECTED'; e.resumable=true; throw e;"),
    '无应答包断开带 resumable 进续刷');
  console.log('mid-flash disconnect four-route audit assertions passed');
}

// 工坊生成后下载/刷入失效回归（2026-12-28）：全局锁快照恢复不得盖掉生成结果，
// updateUi 统一重算工坊按钮；初号机/赤刃默认图不得串图；参数变更失效旧包
assert.ok(html.includes('function wsRefreshActionButtons()'), '工坊按钮统一重算');
assert.ok(html.includes("if(typeof wsRefreshActionButtons==='function') wsRefreshActionButtons();"),
  'updateUi 重算工坊按钮（解锁/认证变化）');
assert.ok(html.includes('if(workshopInited) wsSyncUi(true)'), '解锁后工坊控件重算');
assert.ok(!html.includes('eva01_ref'), '初号机预览不再用手机截图');
assert.ok(html.includes("el.id==='discOk') return 'leave'"), '声明按钮不被全局锁强制启用');
assert.ok(html.includes('阈值同时进主题融合包与单独补丁包'), '氮气参数同时失效主题包');
assert.ok(html.includes('电压修正进生成包，改了旧包失效'), '电压修正变更失效旧包');
assert.ok(html.includes('let downloadBusy=false'), '下载防连点');
assert.ok(html.includes('Promise.all([') && html.includes('wsLoadOverlay()'), '生成资产并行下载');
console.log('workshop button/download regression assertions passed');

// 全面检查回归（2026-12-28）：旧 DIS 候选下架、禁用包全槽位拦截、
// 换车不复检、救砖 SN 显示、体检轮询恢复、工坊状态不被盖回
assert.ok(!html.includes('opt13'), 'opt13 未经主人同意不得上网页目录');
assert.ok(html.includes('if(REMOVED_TFT_SHA256.has(sha))'), '禁用固件不分槽位拦截');
assert.ok(html.includes('这是目录里的 DIS/TFT 固件，不能当 MCU 刷入'), 'MCU 目录固件拦截');
assert.ok(html.includes('车辆已变更，本次未写入，请重新读取电量参数'), 'BFG 写入复检车辆');
assert.ok(html.includes('capSerial!==') && html.includes('mz3Serial!=='), '25/MZ3 开关绑车辆');
assert.ok(html.includes('snOverride:sn'), '救砖确认显示目标 SN');
assert.ok(html.includes('if(!await waitForBleIdle())'), '体检等蓝牙空闲');
assert.ok(html.includes('healthBusy=false; releasePanelBusy(panelToken);'), '体检结束释放锁');
assert.ok(html.includes('pairingActive'), '配对期可断开取消');
assert.ok(html.includes('async function wsCompressWall'), '壁纸压缩异步让步');
assert.ok(html.includes('customFileToken'), '自定义文件选择防竞态');
console.log('full-page audit regression assertions passed');

// 工坊全面排查回归（2026-12-28）：电压编码/融合解耦/组合矩阵/成品自检等
{
  const plain=new Uint8Array(1517364+4); plain.set([20,33,73,66],1517364);
  assert.equal(x.wsApplyVoltDefault(plain,20),true,'电压正值签名命中');
  assert.deepEqual([...plain.subarray(1517364,1517368)],[20,0x21,0,0xbf],'电压正值编码不错位');
  plain.set([20,33,73,66],1517364); x.wsApplyVoltDefault(plain,0);
  assert.deepEqual([...plain.subarray(1517364,1517368)],[0,0x21,0,0xbf],'电压归零真归零');
  plain.set([20,33,73,66],1517364); x.wsApplyVoltDefault(plain,-20);
  assert.deepEqual([...plain.subarray(1517364,1517368)],[20,0x21,73,66],'电压负值保留原指令尾');
}
assert.ok(html.includes('模板路径同样应用电压修正') && html.includes('不谎称已写入'), '模板电压修正+失败明示');
assert.ok(html.includes('默认修正 −0.20 V，可在第 4 步归零'), '默认电压修正生成信息明示');
assert.ok(html.includes('只看 checked，不用 disabled 推断') && !html.includes("$('wsNosWantNos').disabled||"), '融合 want 只看 checked');
assert.ok(html.includes('勾选项与单独入口解耦'), '融合勾选可取消');
assert.ok(html.includes('氮气双确认刷入：必须已认证 + 文件有效 + 至少勾一项'), '氮气刷入按钮条件');
assert.ok(html.includes('result.applied=modes.slice()') && html.includes('未应用：'), '融合部分 noop 明示');
assert.ok(html.includes('function wsComboError()') && html.includes('id="wsComboNote"'), '模式×NOS 组合前置校验+界面提示');
assert.ok(html.includes('明日香无菜单非蓄能布局未验证'), '明日香无菜单非蓄能拦截');
assert.ok(html.includes("theme!=='silver'") && html.includes('银灰无二级菜单'), '银灰无菜单禁用预览');
assert.ok(html.includes('NbMenu 统一 5 项') && !html.includes('车辆设置清单'), 'NbMenu 五项统一');
assert.ok(html.includes('用局部 theme，custom 初号机不吃透明度') && html.includes('0 不吞'), '透明度局部 theme+0 不吞');
assert.ok(html.includes('该主题不支持底板透明度写入，滑杆已禁用'), '不支持主题禁用透明度滑杆');
assert.ok(html.includes('color-mix(in srgb,var(--ws-primary) 68%,#000)'), '浅色生成按钮/步骤徽标压暗防白字白底');
assert.ok(html.includes('.ws-tpl span{flex:1 1 100%;order:3}'), '320 模板清单不竖条');
assert.ok(html.includes('拖壁纸不重置 NOS') && html.includes('选图不重置 NOS') && html.includes('重置保持 enabled、不重置 NOS'), 'NOS 模式不被静默重置');
assert.ok(html.includes('恢复内置不看 sup.ok'), '快换恢复不看 sup.ok');
assert.ok(html.includes('不会随快换发送'), '快换 RGB/透明度不发送提示');
assert.ok(html.includes('0xbdf7:\'muted\''), 'RGB 菜单 muted 映射');
assert.ok(html.includes('生成结束统一隐藏进度卡'), '进度卡生成后隐藏');
assert.ok(html.includes('in-flight 去重'), '资产 in-flight 去重');
assert.ok(html.includes('全局锁期间不预取'), '预取避开全局锁');
assert.ok(html.includes('失败回滚标志，允许重试初始化'), 'initWorkshop 失败回滚');
assert.ok(html.includes('Bluefy 分享兜底：一种 type 失败继续试下一种'), 'Bluefy 分享 continue 试下一种');
assert.ok(html.includes('下载中禁用下载/刷入'), '下载中禁用下载/刷入');
assert.ok(html.includes('选文件当刻失效旧包') && html.includes('加载中禁用生成/刷入'), '异步加载失效+禁用');
assert.ok(html.includes('导入改参数后主题融合包失效'), '导入氮气失效融合包');
assert.ok(html.includes('迟到结果已丢弃'), '生成代次校验丢弃迟到结果');
assert.ok(html.includes('上限 20 MB') && html.includes('长边≤1024') && html.includes('上限 2 MB'), '大图/大文件上限+降采样');
assert.ok(html.includes('function wsIntVal(') && html.includes('0~65535 整数'), '数值整数范围校验');
assert.ok(!html.includes('id="wsSimSpeed"'), '模拟车速死控件已删');
assert.ok(html.includes('手动定格不与回充打架') && html.includes('到 0 / 回满即停 rAF') && html.includes('锁定期不触发模拟'), 'NOS% 定格/停 rAF/锁定期');
assert.ok(html.includes('模式说明/组合提示随模式更新'), '模式说明随模式更新');
assert.ok(html.includes('function wsPaintRange('), '程序改滑杆刷填充条');
assert.ok(html.includes('RGB 拖动 rAF 合并渲染'), 'RGB 拖动节流');
assert.ok(html.includes('function wsVerifyFinalPackage(') && html.includes('成品自检失败'), '融合后成品自检');
assert.ok(html.includes('纯色壁纸允许') && !html.includes('图片几乎纯色'), '纯色壁纸允许');
assert.ok(html.includes('透明 PNG 先填预览衬底') && html.includes('GIF 壁纸只取首帧'), '透明衬底+GIF 首帧提示');
assert.ok(html.includes('overlay 真生成，原厂 v341 为底'), 'wsInfo overlay 文案真生成');
assert.ok(html.includes('function wsSyncThumbs()') && html.includes('缩略图与预览/生成默认图同源'), '缩略图同源');
console.log('workshop full-audit regression assertions passed');

// 电量校准页全面排查回归（2026-12-28）
assert.equal(x.Bfg.resolveMode({profile:0x50,soc:80,capacity:0,disBattery:80,scannedCapacity:26000,scanRegister:0x0E}).mode,'compat','兼容扫描与期望一致+BFG SOC有效放行');
assert.equal(x.Bfg.resolveMode({profile:0x50,soc:80,capacity:0,disBattery:80,scannedCapacity:10000,scanRegister:0x0E}).writeSupported,false,'扫描容量超容差不放行');
assert.equal(x.Bfg.resolveMode({profile:0x50,soc:255,capacity:0,disBattery:80,scannedCapacity:26000,scanRegister:0x0E}).writeSupported,false,'BFG SOC255不放行');
assert.equal(x.Bfg.resolveCapacity(26000,[[10000,10000,10000],[10000,10000,10000],[0,0,0],[26000,26000,26000],[0,0,0]]).register,0x1C,'resolveCapacity期望一致优先于互证');
assert.equal(x.Bfg.formatVersion(0x05CA),'5.12.10','版本nibble 12不判异常');
assert.ok(html.includes('function currentWriteGate(') && html.includes('不在闪骑放流适用清单内'), '电流车型门控');
assert.ok(html.includes('检测失败清解锁状态') && html.includes('function clearCalibrationUi('), '断开/换车/检测失败清校准状态');
assert.ok(html.includes('等满落盘窗口 ≥10 秒再报成功') && html.includes('回读超时继续等待不中止'), '0x92落盘窗口+回读超时容错');
assert.ok(html.includes('写前复读比对') && html.includes('容量回读') && html.includes('重读参数失败'), 'Profile写前复读/容量判定/重读单独提示');
assert.ok(html.includes('两段独立 try') && html.includes('体检入口同步置锁') && html.includes('function acquirePanelBusy('), '自动恢复独立try/体检同步锁/panel计数');
assert.ok(html.includes('render 以 r.serial 为准') && html.includes('!bfgReady'), 'render serial为准/写入按钮条件');
assert.ok(html.includes('全局开关，对所有车辆生效') && html.includes('autoRestoreCancel=true'), '自动恢复明示全局+进行中可取消');
assert.ok(html.includes('timedConfirmToken') && html.includes('可见时长累计') && html.includes('onclick 复查'), 'timedConfirm令牌/可见时长/复查');
assert.ok(html.includes('ACK 验 index') && html.includes('status/echo='), 'writeRegister ACK验index/status日志');
assert.ok(html.includes('辅助量 optional 降级') && html.includes('单次读取超时跳过') && html.includes('optional 只吞超时'), 'optional降级/扫描跳过/只吞超时');
assert.ok(html.includes('异常（'+'') || html.includes("r.soc>100?'异常"), 'SOC255异常显示');
assert.ok(html.includes('r.vrla>15000'), '电压655异常显示');
assert.ok(html.includes('48V 档为 24.5Ah') && html.includes('76V / 80Ah 等超档电池无合适档位'), '容量档标签/76V无档提示');
assert.ok(html.includes('推算值不预选') && html.includes('未检测不显假 40A') && html.includes('下拉默认值不代表车辆档位'), '推算不预选/未检测假值/默认Profile误读');
assert.ok(html.includes('function paintRangeEl(') && html.includes('.bfg-warn-danger') && html.includes('.bfg-auto-row'), '滑杆填充/警告色/320自动恢复行');
assert.ok(html.includes('写入中禁 selects/开关') && html.includes('副标题')===false, '写入中禁控件');
assert.ok(html.includes('id="autoRestoreNote"'), '自动恢复副标题随开关');
console.log('bfg calibration full-audit regression assertions passed');

// 全网页功能排查回归（2026-12-28，SW v95）
assert.ok(html.includes('分段刷写，耗尽后自动重连续刷换新计数器'), 'TFT大包计数器分段续刷不预检拦截');
assert.ok(html.includes('配对已生效，新密钥已保存'), '配对回帧后立即存钥');
assert.ok(html.includes('throwIfFlashAbort(stage){'), 'TFT停止BEGIN/CRC/RESET前检查');
assert.ok(html.includes('function resetPanelStateForVehicle('), '换车重置灯效域状态');
assert.ok(html.includes('车辆已变更，本次操作已中止，未发送'), 'panel换车快照中止');
assert.ok(html.includes('function isF2zLightingPackage('), 'F2z灯效包内容识别防改名绕过');
assert.ok(html.includes('整包写入（含速度解锁'), '解速整包文案');
assert.ok(html.includes('disclaimerOpen'), '声明打开状态供SW守卫');
assert.ok(html.includes('手动密钥未保存，输入已保留'), '救砖手动密钥确认后落盘');
console.log('full-site audit regression assertions passed');

// gzip 传输长度误杀回归（2026-12-28，SW v96）：明日香原包 1791280，
// GitHub Pages gzip 后 Content-Length 1791848，旧上限判定误杀几乎全部目录包。
assert.ok(html.includes('Content-Length 是传输层（压缩后）长度') && html.includes('wireCap=rawCap?rawCap+Math.ceil(rawCap*0.01)+4096:0'), 'Content-Length留gzip膨胀余量不误杀');
assert.ok(html.includes('got>rawCap') && html.includes('固件大小不符'), '解压后大小与SHA仍精确校验');
console.log('gzip content-length regression assertions passed');

// 全面排查修复回归（2026-12-28，SW v97）
{
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes("ninebot-web-v135"), 'SW v135');
  assert.ok(sw.includes('index precache failed, keep old SW'), 'index预缓存失败不skipWaiting');
  assert.ok(sw.includes('ignoreSearch: isNavigate'), 'ignoreSearch只用于导航');
  assert.ok(sw.includes("bustCache ? 'no-store' : 'no-cache'"), '?r=直通网络/revalidate no-cache');
  assert.ok(sw.includes('网络超时且无缓存'), '无缓存导航总超时');
  assert.ok(sw.includes('工坊资产网络优先'), '.enc网络优先');
  assert.ok(sw.includes('const raceMs = cached ? 800 : 2500'), '导航有缓存等网络800ms，迟到新版走横幅');
  assert.ok(sw.includes('sw.js 纯网络不缓存'), 'sw.js不进缓存防版本比对被旧文本喂死');
}
assert.ok(html.includes('AUTH_FW_ENABLED=true') && html.includes("AUTH_FW_API_BASE='https://ninebot-auth.pages.dev'"), '刹车倒车双闪一键25包已开启且指向正式服务端');
assert.ok(!html.includes('REPLACE-WITH-CLOUDFLARE-WORKER'), '授权服务端无占位地址');
assert.ok(html.includes("label:'刹车倒车双闪一键25包'"), '条目新名刹车倒车双闪一键25包');
assert.ok(!html.includes('24mzmix收费包'), '旧条目名不再出现');
assert.ok(html.includes('items.unshift(AUTH_FW_ITEM)'), '授权条目置顶DIS/TFT列表');
assert.ok(!html.includes('AUTH_FW_SN_PREFIX') && html.includes('authFwCrossWarn') && html.includes('跨车型警告') && html.includes('可能被车辆拒绝') && html.includes('甚至变砖'), '授权条目去车型前缀门控、白名单唯一授权、非0WDA写入跨车型警告');
// 成套刷 DIS 重启断蓝牙自动重连（2027-01-01，SW v123）：等重启断开后
// doConnect(true, device) 自动重连认证、SN 核对一致才刷 TFT，失败落 pending
assert.ok(html.includes('authFwReconnectAfterDis') && html.includes('正在自动重连')
  && html.includes('attempt<=6') && html.includes('doConnect(true,device||client.device)'),
  '成套刷DIS后自动重连6次');
assert.ok(html.includes("reconnected==='mismatch'") && html.includes('重连后不是同一台车，TFT 未刷'),
  '重连SN不一致不刷TFT清pending');
assert.ok(html.includes('自动重连多次未成功，TFT 未刷') && html.includes('只续刷 TFT，不会重刷 DIS'),
  '自动重连失败落手动续刷');
assert.ok(html.includes('车辆正在自动重启。等仪表开机完成，不要关机')
  && html.includes('sawDisconnect') && html.includes('现在整车关机、等 60 秒')
  && html.includes('待续包只在内存，刷新就没了'),
  'DIS后三段引导:等自动重启开机完成→关机60秒→开机重连');
assert.ok(html.includes('先等仪表开机完成，再整车关机等 60 秒、开机'),
  '兜底文案同步等开机→关机60秒→开机顺序');
assert.ok(html.includes("rej.stage==='TFT IAP BEGIN'&&rej.status===6") && html.includes('[20,40,60][attempt]')
  && html.includes('TFT 忙（status=6），等待后自动重试'),
  'TFT BEGIN status=6等待递增重试');
assert.ok(html.includes('lastIapReject={stage,status:resp[6]'),
  'IAP拒绝记录stage/status供判别');
assert.ok(html.includes('NB_SW_VERSION=135') && html.includes('setInterval(checkSwUpdate,5*60*1000)'), 'SW周期检查');
assert.ok(html.includes("addEventListener('pageshow',checkSwUpdate)") && html.includes("addEventListener('online',checkSwUpdate)"), 'SW可见/回前台/联网检查');
assert.ok(html.includes('id="btnSwReload"') && html.includes('不会自动刷新'), 'SW横幅立即刷新不自动刷');
assert.ok(!html.includes('btnSwDismiss') && !html.includes('暂不刷新') && !html.includes('ninebot-sw-dismissed') && html.includes("u.searchParams.set('r',Date.now())") && html.includes('v<=NB_SW_VERSION'), 'SW横幅无暂不刷新、刷新带?r=绕旧缓存、已是新版不误报');
assert.ok(html.includes('首装不算更新'), 'hadSwController区分首装/更新');
assert.ok(html.includes("fetch('sw.js?r='+Date.now(),{cache:'no-store'})"), 'sw.js版本兜底比对带?r=绕缓存');
assert.ok(html.includes('id="btnUpdateDismiss"'), '版本横幅关闭钮');
assert.ok(html.includes('换设备先断旧 GATT') && html.includes('ev.target!==this.rx'), '换设备断旧/通知校验来源');
assert.ok(html.includes("e.code='IAP_DEVICE_REJECT'") && html.includes('不自动重连续刷'), '设备拒绝不续刷');
assert.ok(html.includes("e.code==='IAP_DEVICE_REJECT'&&activeResume&&activeResume.kind===kind")
  && html.includes("rec.kind!=='TFT'&&!(rec.percent>0)"),
  '设备拒绝清续刷记录/DIS 0%旧记录不弹继续横幅');
assert.ok(html.includes('固件下载停滞超时') && html.includes('服务器返回 HTTP'), '下载停滞/HTTP真因文案');
assert.ok(html.includes('预载等待已放弃') && html.includes('准备期停止不断开已有连接'), '救砖预载停止/不断已有连接');
assert.ok(html.includes("kind==='MCU'?8*1024*1024:16*1024*1024") && html.includes('file.size>16*1024*1024'), '自定义/救砖文件大小预检');
assert.ok(html.includes('FLASH_ABORT_CRC_PASSED') && html.includes('续刷记录已清除'), 'CRC通过后停止文案');
assert.ok(html.includes('认证失败且蓝牙已断开'), '救砖登录失败按连接选文案');
assert.ok(html.includes('Math.min(100,Math.floor(got*100/total))'), '下载进度clamp');
assert.ok(!html.includes('btnPeakPoll') && !html.includes('开始实时读取'), '实时读取入口已删');
assert.ok(html.includes('只缓存 in-flight，不钉死旧补丁表') && html.includes('只缓存 in-flight，不钉死旧 overlay'), '工坊资产memoize只缓存inflight');
assert.ok(html.includes('壁纸 LZPI 签名缺失') && !html.includes('[1489216,0x16b940]'), '成品自检签名必需+偏移去重');
assert.ok(html.includes('电压修正编码不在位'), '成品自检电压编码');
assert.ok(html.includes('当前浏览器不支持系统分享保存') && html.includes('已交系统处理'), 'Bluefy无share报失败/share文案');
assert.ok(html.includes('wsCompressWall(wallImg,w,h,22160)') && html.includes('plain.fill(0,wallOff+48,0x171000)'), '模板生成预算22160清零到槽尾');
assert.ok(html.includes('muted:wsRgb.primary') && html.includes('desc 按实际写入计数'), 'RGB muted同步/desc实际计数');
assert.ok(html.includes('准星跟 RGB 副色') && html.includes('rgba(90,8,8,0.38)') && html.includes('预览为近似效果'), '预览生成一致/透明度近似注明');
assert.ok(html.includes('末轮质心更新后再分配一次') && html.includes('best.mse===0'), 'kmeans末轮重分配/MSE0早退');
assert.ok(html.includes('RGB 改色缩略图同步'), 'RGB改色缩略图更新');
assert.ok(html.includes('回读越界') && html.includes('清解锁要求重检'), '电流回读越界重新锁定');
assert.ok(html.includes('断开等真失败不吞') && html.includes('读取结果与当前车辆不符'), 'BFG扫描只吞超时/按渲染报完成');
assert.ok(html.includes("actionLabel:'切换 25 显示修复'") && html.includes("confirmPanelProfile(client.identity.serial,'MZMIX2024','实车双闪')"), '25显示/双闪跨车型确认');
assert.ok(html.includes('高字节异常，仪表电压未知、未预选'), '0x92高字节未知不预选');
assert.ok(html.includes('换车复位下拉') && html.includes('换车复位灯效表单'), '换车残留清理');
assert.ok(html.includes('当前功率 raw 无效，不显百分比') && html.includes('最后一项后断开/换车也算中断'), '体检峰值无效/断开不报完成');
assert.ok(html.includes('点击时重读上次值'), '恢复电流按钮闭包不过期');
assert.ok(html.includes('曾回读到目标值') && html.includes('落盘未确认（不是未接受）'), '0x92曾观测目标区分未确认');
assert.ok(html.includes('bfgState.stale=true') && html.includes('!bfgState.stale'), '读取失败stale禁写');
assert.ok(html.includes('function openTrueModal(') && html.includes('Escape'), '确认/赞赏真模态');
assert.ok(html.includes('width:min(340px,100%)'), '赞赏图不溢出');
assert.ok(html.includes('取消拖动恢复滑块位置'), '底栏拖动取消恢复');
assert.ok(html.includes('.tabs button:disabled{opacity:.38'), '全局锁底栏禁用视觉区别');
assert.ok(html.includes('>复制日志</button>') && !html.includes('最近500行') && html.includes('贴底才跟随'), '日志文案无最近500行/贴底跟随');
assert.ok(html.includes("closest('#log,input,textarea,#sponsorImg,#sponsorImgBig')"), 'contextmenu豁免长按');
assert.ok(!html.includes('html.app-mode #tab-bfg{flex:2.2'), 'app-mode校准键flex已删');
assert.ok(html.includes("meta[name=\"theme-color\"]") && html.includes('当前浏览器不支持 Web Bluetooth'), 'theme-color同步/无蓝牙文案泛化');
console.log('full-audit SW v97/v98 regression assertions passed');
assert.ok(html.includes('灯效读取合并为一个按钮') && html.includes('灯效读取完成：')
  && html.includes("actionLabel:'读取灯效'"), '灯效读取合并单按钮一次回填各区');
console.log('lighting read merged-button assertions passed');
assert.ok(!html.includes('makePoller') && !html.includes('togglePoller') && !html.includes('diagChart') && !html.includes('btnDiagPoll')
  && html.includes('id="peakPreview"') && !html.includes('上方为网页模拟预览'), '删实时读取+功率爆闪预览说明句已删');
console.log('realtime-read removal + peak preview assertions passed');

// ---- MZ3 移植（3.11.1）：氮气帧/灯效生成/高级电流 ----
assert.equal(x.bytesToHex(x.mz3NitroReadFrame(0x01,0x8A,2)),'5aa5023e01018a02','氮气读功能位帧');
assert.equal(x.bytesToHex(x.mz3NitroReadFrame(0x01,0x84,2)),'5aa5023e01018402','氮气读CTL帧');
assert.equal(x.bytesToHex(x.mz3NitroReadFrame(0x02,0x22,32)),'5aa5023e02012220','氮气读gear X1帧');
assert.equal(x.bytesToHex(x.mz3NitroReadFrame(0x02,0x3A,32)),'5aa5023e02013a20','氮气读gear X2帧');
assert.equal(x.bytesToHex(x.mz3NitroReadFrame(0x22,0x79,18)),'5aa5023e22017912','FL读18B帧');
assert.equal(x.mz3NitroGearReg(1),0x22,'X1 gear reg'); assert.equal(x.mz3NitroGearReg(2),0x3A,'X2 gear reg');
assert.equal(x.mz3NitroIsU16(0x01,0x84)(new Uint8Array([0x5A,0xA5,2,1,0x3E,4,0x84,0,0x20])),true,'CTL回帧判定');
assert.equal(x.mz3NitroIsU16(0x01,0x84)(new Uint8Array([0x5A,0xA5,2,2,0x3E,4,0x84,0,0x20])),false,'CTL回帧错board拒绝');
{
  const gear=new Uint8Array(39); gear.set([0x5A,0xA5,0x20,2,0x3E,4,0x22]);
  assert.equal(x.mz3NitroIsGear(0x22)(gear),true,'gear回帧判定');
  assert.equal(x.mz3NitroIsGear(0x3A)(gear),false,'gear回帧错reg拒绝');
}
assert.equal(x.mz3SerialOk('4LDA1234567890'),true,'MZ3 SN门控4LDA');
assert.equal(x.mz3SerialOk('4LDB1234567890'),true,'MZ3 SN门控4LDB');
assert.equal(x.mz3SerialOk('0WDA1234567890'),false,'MZ3 SN门控拦截其他车型');
assert.ok(html.includes("boardFrame(0x01,0x03,0x84"),'CTL写cmd03');
assert.ok(html.includes("boardFrame(0x02,0x02,reg,next)"),'gear整块写cmd02');
assert.ok(!html.includes('FL-APL')&&!html.includes('mz3NitroFl')&&!html.includes('boardFrame(0x22,0x06,0x79'),'FL-APL紫灯功能已删');
assert.ok(html.includes('仅 MZ3 30 / 闪骑（SN 前缀 4LDA/4LDB）可写。') && !html.includes('每步写入后回读确认；仅限本人车辆、封闭赛道/授权场地。'),'MZ3氮气说明句已删、车型限制保留');
assert.ok(html.includes('id="currentAdvanced"')&&html.includes('高级段 86–120A'),'电流高级段开关');
assert.ok(html.includes('电流高级段强警告')&&html.includes('currentMaxA()'),'高级段强警告/上限判定');
assert.ok(html.includes('id="btnMz3LiveStart"')&&html.includes('非实时放电电流'),'MZ3实时显示+电流标注');
assert.ok(!html.includes('btnExportLogJson')&&!html.includes('btnExportLogTxt')&&!html.includes('logExportPassword')&&!html.includes('bleRawFrames')&&!html.includes('recordBleFrame')&&!html.includes('exportBleLog')&&!html.includes('导出原始帧'),'原始帧导出功能已删');
assert.ok(html.includes("$('mz3Card').style.display=(fwSeg==='DIS'&&profile==='MZ3 30')?'block':'none'"),'MZ3区仅DIS段MZ3方案显示');
// 灯效配置值与生成全校验（底包从仓库 .b64 资产解码，独立核对）
{
  const vals=x.mz3LightConfigVals({breathing:true,color1:0x0000ff,color2:0x87cefa,color3:0xfa00d9});
  assert.equal(vals.length,20,'F2ZL配置20个u32');
  assert.equal(vals[0],0x4C5A3246,'F2ZL magic'); assert.equal(vals[1],1,'F2ZL版本1');
  assert.equal(vals[8],3,'nitro_source=3'); assert.equal(vals[9],1,'triggerType=1');
  assert.equal(vals[11],90,'peakPercent=90'); assert.equal(vals[13],5000,'minSpeed=5000');
  const {readFileSync}=await import('node:fs');
  const b64=readFileSync(new URL('../firmware/MZ3_30_DIS_lighting_v1_BASE.bin.b64',import.meta.url),'utf8');
  const base=new Uint8Array(Buffer.from(b64.replace(/\s/g,''),'base64'));
  assert.equal(base.length,420128,'MZ3灯效底包大小');
  const {createHash}=await import('node:crypto');
  assert.equal(createHash('sha256').update(base).digest('hex'),x.MZ3_LIGHT_BASE.sha,'MZ3灯效底包SHA');
  const enc=x.mz3LightGenerateFromBase(base,{breathing:true,color1:0x0000ff,color2:0x87cefa,color3:0xfa00d9});
  assert.equal(enc.length,420128,'生成包大小');
  const plain=new Uint8Array(x.wsTeaDecrypt(enc));
  const dv=new DataView(plain.buffer);
  assert.equal(new TextDecoder().decode(plain.subarray(0,12)),'RAW 95PROVC1','生成包RAW标识');
  assert.equal(dv.getUint32(0x10,true),x.wsCrc32(plain.subarray(1024,1024+dv.getUint32(0x0c,true))),'生成包CRC@0x10');
  for(let i=0;i<20;i++) assert.equal(dv.getUint32(418100+i*4,true),vals[i]>>>0,'生成包配置['+i+']');
  for(const [off,locked] of x.MZ3_SPEED_PATCH) assert.equal(plain[off],locked,'速度补丁锁定@'+off);
  assert.throws(()=>x.mz3LightGenerateFromBase(new Uint8Array(10),{breathing:true,color1:0,color2:0,color3:0}),/大小不匹配/,'底包大小拦截');
}
console.log('mz3 port assertions passed');

// 工坊画质优化回归（2026-12-28，SW v114）：生成预算22-30KB，快换保持最高
assert.ok(html.includes('function wsLzoEncodeOptimal(src,chain)'), 'DP最优解析编码器在');
assert.ok(html.includes('wsLzoEncodeOptimal(r.raw,128)'), '近预算档DP两段式重编码');
assert.ok(html.includes('RGB565 舍入代替截断'), '565舍入');
assert.ok(html.includes("initMode==='sse'"), '调色板SSE双初值');
assert.ok(html.includes('iter<12'), 'k-means上限12轮早停');
assert.ok(html.includes('高斯 sigma'), '高斯柔化候选');
assert.ok(html.includes('[8,5,4,3]'), '色阶档删冗余7/6');
assert.ok(html.includes('wsCompressWall(img,w,h,22128)') && html.includes('wsCompressWall(wallImg,w,h,22160)') && html.includes('const budget=cfg.mode===1?22160:30298;') && !html.includes('14080'), '生成预算22-30KB、快换保持最高22128');
console.log('workshop quality regression assertions passed');

// 双图推图（主页120x160+音乐216x96，MZD2 容器 slot5）：入口/容器/选档/协议骨架
assert.ok(html.includes('id="dualHomeFile"') && html.includes('id="dualMusicFile"')
  && html.includes('id="dualSend"') && html.includes('id="dualDisable"')
  && html.includes('双图推图（主页 + 音乐）') && html.includes('同槽互覆'), '双图入口与互覆提示');
assert.ok(html.includes('dualWallInit();') && html.includes('async function dualAction(disableOnly)'), '双图绑定与带锁入口');
assert.equal(x.DUAL_WALL.magic, 'MZD2', '双图魔数 MZD2');
assert.equal(x.DUAL_WALL.slotSize, 22184, '双图 slot5 固定 22184');
assert.equal(x.dualCompBudget(), 22052, '双图压缩预算 22184-32-4-96');
{
  const mkRaw=(w,h,seed)=>{ const raw=new Uint8Array(w*h*2);
    for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){
      const v=((Math.round(31*xx/w)+seed)%32<<11)|(Math.round(63*y/h)<<5)|(Math.round(31*(xx+y)/(w+h))&31);
      const i=(y*w+xx)*2; raw[i]=v&255; raw[i+1]=v>>8; }
    return raw; };
  const homeRaw=x.wsPaletteQuantize(mkRaw(120,160,3),64);
  const musicRaw=x.wsPaletteQuantize(mkRaw(216,96,9),64);
  const homeLzpi=x.wsPackLzpi(homeRaw,120,160,x.wsLzoEncodeOptimal(homeRaw,128));
  const musicLzpi=x.wsPackLzpi(musicRaw,216,96,x.wsLzoEncodeOptimal(musicRaw,128));
  const box=x.dualPackContainer(homeLzpi,musicLzpi);
  assert.equal(box.length,22184,'容器整包 22184');
  assert.equal(new TextDecoder().decode(box.subarray(0,4)),'MZD2','容器魔数');
  assert.equal(new TextDecoder().decode(box.subarray(22180)),'MZD2','容器尾标');
  const dv=new DataView(box.buffer);
  assert.equal(box[4],1,'容器版本1'); assert.equal(box[5],3,'容器 flags 双图在');
  assert.equal(dv.getUint16(6,true),32,'容器头长32');
  assert.equal(dv.getUint32(8,true),32,'主页图偏移32');
  assert.equal(dv.getUint32(12,true),homeLzpi.length,'主页图长度');
  assert.equal(dv.getUint16(16,true),120,'主页宽120'); assert.equal(dv.getUint16(18,true),160,'主页高160');
  assert.equal(dv.getUint32(20,true),32+homeLzpi.length,'音乐图紧随主页图');
  assert.equal(dv.getUint16(28,true),216,'音乐宽216'); assert.equal(dv.getUint16(30,true),96,'音乐高96');
  const info=x.dualVerifyContainer(box);
  assert.ok(info.pad>=0,'容器填充非负');
  for(const [off,len,w,h,raw] of [[info.homeOff,info.homeLen,120,160,homeRaw],[info.musicOff,info.musicLen,216,96,musicRaw]]){
    const lzpi=box.subarray(off,off+len);
    x.wsVerifyWallLzpi(lzpi,w,h);
    const dec=x.wsLzoDecodeCount(lzpi.subarray(48),w*h*2);
    assert.deepEqual([...dec.data],[...raw],'双图子图 LZPI 解码逐字节 '+w+'x'+h);
    assert.equal(dec.counts.M1,0,'零 M1'); assert.equal(dec.counts.FLR,0,'零 FLR');
  }
  const bad=Uint8Array.from(box); bad[0]=0;
  assert.throws(()=>x.dualVerifyContainer(bad),/自检失败/,'坏魔数容器拦截');
  const mk=(comp,mse,label)=>({comp:new Uint8Array(comp),mse,label,raw:new Uint8Array(4)});
  const pair=x.dualChoosePair([mk(20000,1,'h-hi'),mk(8000,50,'h-lo')],[mk(9000,1,'m-hi'),mk(6000,40,'m-lo')],22052);
  assert.ok(pair&&pair.total<=22052,'联合选档塞进预算自动降档');
  assert.equal(x.dualChoosePair([mk(30000,1,'h')],[mk(30000,1,'m')],22052),null,'无组合时返回 null 走柔化档');
}
assert.ok(html.includes("D.magic+'?!'") && html.includes("D.magic+'ST'")
  && html.includes("dualRequest(D.cmd.begin,5,header,11,'BEGIN118')")
  && html.includes("dualRequest(D.cmd.data,i%win,chunk,4,'DATA119包'+i)")
  && html.includes("dualRequest(D.cmd.finish,0,new Uint8Array(0),0,'FINISH120')"), '双图探活/状态/BEGIN/DATA/FINISH 同快换路');
console.log('dual-wall assertions passed');

// 2027-01-02 实车日志回归：138 探活回原厂 file_res_query 14B TLV
// 帧=5a a5 0e 23 3e 8a 05 03 01 04 <code> 02 02 3f 21 03 01 00（日志截断于 03，
// 末两字节按固件 TLV 结构 [03 01 state=0] 还原）。旧版期望 len=6 把它判不符→5秒超时；
// 新版应接受并解析：探活快速报「固件未确认」，ST 按未启用，6B OK 照常通过。
{
  const enc=new TextEncoder(), dec=new TextDecoder();
  const tlv=code=>new Uint8Array([0x5a,0xa5,14,0x23,0x3e,138,5,3,1,4,...enc.encode(code),2,2,0x3f,0x21,3,1,0]);
  const ok6=code=>new Uint8Array([0x5a,0xa5,6,0x23,0x3e,138,5,...enc.encode(code+'OK')]);
  let reply=null;
  x.client.boardFrame=(b,c,i,d)=>new Uint8Array([0x5a,0xa5,d.length,0x3e,b,c,i,...d]);
  x.client.exchange=async(frame,filter)=>{ if(filter(reply)) return reply; throw new Error('车辆响应超时'); };
  reply=tlv('MZD2');
  await assert.rejects(()=>x.wsWallRequest(138,5,enc.encode('MZD2?!'),6,'双图推图'),/固件未确认/,'双图探活TLV快速报错不超时');
  reply=tlv('MZPI');
  await assert.rejects(()=>x.wsWallRequest(138,5,enc.encode('MZPI?!'),6,'快换壁纸'),/固件未确认/,'快换探活TLV快速报错不超时');
  reply=tlv('MZD2');
  assert.equal(dec.decode(await x.wsWallRequest(138,5,enc.encode('MZD2ST'),6,'双图推图')),'MZD2--','ST经TLV按未启用');
  reply=ok6('MZD2');
  assert.equal(dec.decode(await x.wsWallRequest(138,5,enc.encode('MZD2?!'),6,'双图推图')),'MZD2OK','overlay 6B OK照常通过');
  reply=tlv('MZP5');
  await assert.rejects(()=>x.wsWallRequest(138,5,enc.encode('MZD2?!'),6,'双图推图'),/资源标识不符/,'TLV code不符拦截');
}
console.log('wall 138 TLV assertions passed');
