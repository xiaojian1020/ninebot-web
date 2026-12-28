/**
 * 全局配置与常量
 * 车型方案、固件列表、版本号等应逐步迁到这里
 */

export const VERSION = '2.9.5';

/** 允许的发布域名（构建时也会写入加载器） */
export const ALLOWED_HOSTS = [
  'xiaojian1020.github.io',
  'ninebot-web.pages.dev',
];

/** 占位：车型方案表，后续从现有代码提取 */
export const SCHEMES = {
  // MZMIX2024: { ... },
};

/** 占位：BFG 已验证计量模块版本 */
export const BFG_VERIFIED_METER_VERSIONS = ['2.8.6', '4.2.9'];
