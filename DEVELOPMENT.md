# 开发与迁移说明（refactor/modular-source）

本分支目标：在**不破坏现有线上行为**的前提下，引入可维护的明文模块结构 + 加密构建流水线。

## 当前状态

| 路径 | 说明 |
|------|------|
| `index.html` | 现有生产加密产物，行为不变 |
| `src/` | 明文模块骨架（占位实现） |
| `build/` | 加密与打包脚本 |
| `index.template.html` | 未来用加密脚本注入的 HTML 壳 |
| `dist/` | `npm run build` 输出目录（已 gitignore） |

## 常用命令

```bash
npm test                 # 现有协议自测（仍针对加密 index.html）
npm run build            # 打包到 dist/（当前会复用现有 index.html）
npm run lint:structure   # 检查生产 index.html 是否泄漏明文关键词
```

## 迁移原则

1. **默认分支（主要）保持可部署**，本分支只做结构演进。
2. 先迁「纯函数 / 配置 / 工具」，再迁有状态的 BLE 与 UI。
3. 每迁完一个模块，补对应单测，并保证 `npm run build` 仍可用。
4. 加密算法与现网 `__NBX1__` 对齐前，**不要**用新产物覆盖生产 `index.html`。

## 建议迁移顺序

1. `config.js`、工具函数、SHA、storage
2. `ble/protocol.js` + 把 `tests/protocol.test.mjs` 改为直接测明文模块
3. `ble/client.js` / `auth.js` / `flash.js`
4. features：BFG → 灯效 → 救砖 → 工坊
5. UI 层
6. 对齐加密算法后，切换生产构建产物

## 域名锁

允许域名集中在 `build/allowed-hosts.json`。  
新增镜像时只改该文件即可。

## 注意

- 工坊、MCU 刷写、NOS 补丁等涉及实车风险的逻辑，迁移后务必保留原有双重确认与警告。
- 不要把明文协议实现直接提交到默认分支的 `index.html`。
