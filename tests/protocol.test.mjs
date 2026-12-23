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
  ';globalThis.__x={md5,bytesToHex,Lighting,PowerPeak,DisplayCap,firmwareLabelBySha,REMOVED_TFT_SHA256,PROFILES,Bfg,rescueCatalog,rescueDefaultItem,mcuFirmwareIssue,storeKey,savedKeyFor,hasPersistedKey,WS_NEW_THEMES,WS_PV_THEMES,wsApplyNewTheme,ws565,WS_DESC_OFF,WS_MENU_TABLE_OFF,WS_LABEL_OFF,wsRgb,wsApplyRgbDescriptor,wsDarkenHex,wsNosInspect,wsNosPatch,wsNosHeaderCrcOf,wsNosEncMovw,wsNosVaToOff,WS_NOS,lastSetting,saveLastSetting,FW_MIRRORS,FW_CHUNK,FW_PARALLEL};');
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
// 工坊设计层级 + 预览/固件描述符一致性（2026-12-22）
assert.ok(html.includes('ws-theme-grid') && html.includes('custom_asuka_banner.png'), '工坊主题卡片网格');
// 只改明日香分框+菜单预览图：用该主题预览图（banner），自选壁纸仍优先，其余不变
assert.equal(x.WS_PV_THEMES.asuka.wallCustom, 'firmware/custom_asuka_banner.png', '明日香主题预览图=banner');
assert.ok(html.includes('const src=wsPv.wallUrl||(wsFramedMenu()?th.wallCustom:'), '分框+菜单预览用主题图、自选优先');
assert.ok(!html.includes('wsThemePreviewSrc'), '无其他主题预览改动残留');
// 分框+菜单生成默认图同步预览主题图：仅该形态走 wallCustom，自选壁纸优先，其余形态仍 th.wall
assert.ok(html.includes('wsPortraitLzpi(cfg.pw,cfg.ph,budget,cfg.framedMenu)'), '生成传分框菜单标记');
assert.ok(html.includes('const src=th&&(framedMenu?th.wallCustom:th.wall)'), '仅分框菜单生成默认图=banner');
assert.ok(html.includes('let img=wsWallImage; // 自选壁纸优先'), '生成自选壁纸优先');
assert.ok(html.includes('未选壁纸时用明日香主题图裁切写入（与预览一致）'), '生成默认图说明与预览一致');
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
assert.ok(html.includes('v2.9.2') && html.includes('versionCode<=86'), 'v2.9.2 版本');
assert.ok(html.includes('3fe2124b494fe8e9a001c9b6fc512995f04c1e97057f73c4704e0db46cd1bed0'), 'MZMIX2024 新 TFT sha');
assert.ok(html.includes('f2zLightingCard') && html.includes('F2Z_110MAX_DIS_2401_lighting_base.bin'), 'F2z110Max 灯效生成');
assert.ok(html.includes("'page-firmware':['fwCard','lightingCard','f2zLightingCard','mz3Card','customFwCard']"), 'F2z 灯效卡片在固件页清单内（漏登记会留在页面外不显示）');
assert.ok(html.includes("$('f2zLightingCard').style.display=profile==='F2z 110 Max'?'block':'none'"), 'F2z 灯效卡片仅该方案显示');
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
  '电流调节来自闪骑 APK（作者：乐干面）',
  '电压/BFG 校准来自 sunce66666666/Ninebot-BFG-Calibration（作者：极光枫叶good）',
  '救砖来自 Anmoeny/NinebotLab',
]) {
  assert.equal(html.split(source).length - 1, 2, '免责声明来处两处齐全：' + source);
}

// 氮气条修复补丁（evatft NOS 阈值补丁移植，2026-12-22）
assert.ok(html.includes('id="wsNosFile"') && html.includes('id="wsNosBoost"') && html.includes('id="wsNosActive"'), '氮气条补丁控件');
assert.ok(html.includes('id="wsBarPos"') && html.includes('id="wsBarRegen"'), '分段功率条上限控件');
assert.ok(html.includes('id="wsNosGenerate"') && html.includes('id="wsNosDownload"') && html.includes('id="wsNosFlash"'), '补丁生成/下载/刷入按钮');
assert.ok(html.includes('氮气条修复补丁（evatft NOS 阈值补丁移植）'), '补丁来处标注');
assert.ok(html.includes("doubleConfirm('TFT 显示屏（蓝牙）',gen.name,gen.data.length)"), '补丁刷入双重确认');
assert.ok(html.includes('id="wsFuseNos"') && html.includes('生成时一并打补丁，不用单独选文件'), '氮气补丁融合开关');
assert.ok(html.includes('wsFuseNosPatch(out,name)') && (html.match(/await wsFuseNosPatch\(out,name\)/g)||[]).length===2, '模板与 overlay 生成均融合补丁');
assert.ok(html.indexOf('id="wsFuseNos"') < html.indexOf('id="wsGenerate"'), '融合参数在生成设置区');
assert.ok(html.indexOf('id="wsNosBoost"') < html.indexOf('id="wsNosFile"'), '阈值参数与单独入口共用且在生成前');
{
  // 合成 evatft 明文骨架：签名入口 + NOS 文案块 + 分段条 movw，验证检测/补丁/二次修改
  const plain = new Uint8Array(1520000);
  const dv = new DataView(plain.buffer);
  plain.set(new TextEncoder().encode('RAW4TFT\0'), 0);
  dv.setUint32(12, plain.length - 1024, true);
  dv.setUint32(24, 1024, true);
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

// 工坊密码门：未解锁点击提示暂不对外公布，解锁状态本机记住
assert.ok(html.includes('id="wsGateModal"') && html.includes('暂不对外公布'), '工坊密码弹窗');
assert.ok(html.includes("name==='workshop'&&!wsUnlocked()"), '工坊页签门禁');
assert.ok(html.includes("'ninebot-ws-unlocked'"), '工坊解锁状态持久化');
assert.ok(html.includes("saved==='workshop'&&!wsUnlocked()"), '未解锁恢复页面回首页');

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

// 为爱发电赞赏：全页面悬浮入口 + 关于区二维码 + 点击放大
assert.ok(html.includes('id="sponsorFab"'), '赞赏悬浮入口');
assert.ok(html.includes('♥ 为爱发电'), '赞赏入口标注为爱发电');
assert.ok(html.includes('id="sponsorImg" src="data:image/jpeg;base64,'), '关于区赞赏二维码内嵌');
assert.ok(html.includes('给曾小健赞赏'), '赞赏二维码说明');
assert.ok(html.includes("$('sponsorFab').onclick=sponsorOpen"), '点悬浮入口打开二维码');
assert.ok(html.includes('html.app-mode #sponsorFab'), 'App模式悬浮入口避开底栏');
console.log('sponsor assertions passed');

assert.equal(x.FW_MIRRORS.length,5,'固件镜像数');
assert.ok(x.FW_MIRRORS[0]('a b.bin').includes('a%20b.bin'),'本站镜像编码');
assert.ok(x.FW_MIRRORS[1]('x.bin').startsWith('https://fastly.jsdelivr.net/'),'CDN镜像');
assert.ok(x.FW_MIRRORS.every(f=>f('x.bin').includes('firmware/')),'镜像路径');
assert.equal(x.FW_CHUNK,262144,'分片大小');
assert.ok(x.FW_PARALLEL>=2,'并行分片');
