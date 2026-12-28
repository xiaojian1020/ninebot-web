/**
 * BleClient 核心（占位）
 * 负责扫描、连接、GATT 读写、通知订阅
 */

export class BleClient {
  constructor() {
    this.device = null;
    this.server = null;
    this.connected = false;
  }

  async requestDevice(options = {}) {
    // TODO: 从现有实现迁移
    throw new Error('BleClient.requestDevice 尚未从加密源码迁移');
  }

  async connect() {
    throw new Error('BleClient.connect 尚未迁移');
  }

  async disconnect() {
    if (this.device?.gatt?.connected) {
      this.device.gatt.disconnect();
    }
    this.connected = false;
  }
}
