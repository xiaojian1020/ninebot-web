/**
 * 固件刷写（DIS / TFT / MCU）+ 断线续传（占位）
 */

export async function flashFirmware(client, { type, data, onProgress }) {
  throw new Error('flashFirmware 尚未迁移');
}

export function createResumeState() {
  return { offset: 0, total: 0, type: null };
}
