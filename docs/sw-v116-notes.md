# Service Worker v116 变更说明

分支：`refactor/modular-source`  
文件：`sw.js`  
缓存名：`ninebot-web-v116`

## 为什么改

v115 功能完整，但分支多、导航双键（`./` + `./index.html`）、ETag 判断依赖 GitHub Pages 响应头，更新体验不够可预测。

## 行为对照

| 场景 | v115 | v116 |
|------|------|------|
| 预缓存 | `./` + `./index.html` + manifest + favicon | 仅 `./index.html` + manifest + favicon |
| 导航 | 网络优先，2.5s 超时回退缓存 | 网络优先，3s 超时回退缓存 |
| 迟到新版 | `postMessage({ type: 'ninebot-sw-late-update' })` | 同上，并附带 `cacheVersion` |
| `.enc` | 网络优先 3s | 同左（函数化） |
| `.bin/.b64` | 纯网络 | 同左 |
| 静态资源 | 缓存优先 + 后台更新 | 同左 |
| 预缓存失败 | 不 skipWaiting | 同左 |

## 页面侧建议（仍需在加密业务代码里确认）

1. 注册：
   ```js
   navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
   ```
2. 监听：
   ```js
   navigator.serviceWorker.addEventListener('message', (ev) => {
     if (ev.data && ev.data.type === 'ninebot-sw-late-update') {
       // 空闲：提示刷新；刷写中：只记标志
     }
   });
   ```
3. 提供「清缓存并刷新」自救入口（unregister SW + delete ninebot-web-* caches）。

## 合并前检查

- [ ] 本地/预览环境验证：强刷后 CACHE_NAME 变为 v116
- [ ] 弱网下导航仍能打开（回退旧 index）
- [ ] 工坊 `.enc` 更新不被旧缓存长期顶住
- [ ] 大固件下载不受 SW 缓存影响
- [ ] 确认页面仍处理 `ninebot-sw-late-update`

## 回滚

若有问题：把默认分支的 `sw.js` 恢复为 v115，或把本文件 `CACHE_NAME` 改回并重新部署。
