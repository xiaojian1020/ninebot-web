// 九号调试 — Service Worker 离线缓存
//
// 策略：页面导航网络优先（新版立即生效，离线回退缓存）；静态资源缓存优先 + 后台更新
//   - 命中缓存立即返回，同时后台拉新版写入缓存，下次打开生效。
//   - 未命中走网络，成功后写入缓存再返回。
//   - 离线且未命中时，页面导航回退到缓存的 index.html。
// 固件 .bin（及 firmware/ 目录下文件）体积大，一律只走网络、绝不进缓存。
//
// 注意：本文件只是 Service Worker 本身，页面里还需要注册代码才会生效，例如：
//   if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
// 改动预缓存清单或策略后，把 CACHE_NAME 的版本号 +1，旧缓存会在 activate 时清掉。

'use strict';

const CACHE_NAME = 'ninebot-web-v66';
const CACHE_PREFIX = 'ninebot-web-';

// 预缓存：两个页面 + manifest + 图标（相对路径，兼容 GitHub Pages 子路径部署）
// 只预缓存打开必需的页面；图标/ui-editor 按需缓存，避免首次安装抢带宽拖慢打开
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon-32.png',
];

// 固件不缓存：.bin 结尾，或位于 firmware/ 目录下
function isFirmware(url) {
  const path = url.pathname.toLowerCase();
  return path.endsWith('.bin') || path.includes('/firmware/');
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // 逐个缓存：单个文件失败（如图标缺失）不拖垮整个安装
      Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // 只处理 GET；其余（POST 等）直接走网络
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 跨域请求不拦截、不缓存（固件若走外部 CDN 也在此放行）
  if (url.origin !== self.location.origin) return;

  // 模拟器页纯网络：避免旧缓存让上传修复不生效
  if (/\/simulator-single(\.html)?$/.test(url.pathname)) {
    event.respondWith(fetch(request));
    return;
  }

  // 固件 .bin：纯网络，不读缓存、不写缓存
  if (isFirmware(url)) {
    event.respondWith(fetch(request));
    return;
  }

  // 带 Range 头的请求（断点续传等）不进缓存，避免缓存到不完整响应
  if (request.headers.has('range')) return;

  const cachePromise = caches.open(CACHE_NAME);

  // 后台更新：拉新版写入缓存；失败静默（离线时用旧缓存即可）。
  // waitUntil 同步调用，保证浏览器不会在响应返回后立刻杀掉更新任务。
  const networkPromise = fetch(request)
    .then(async (response) => {
      if (response && response.ok && response.type === 'basic') {
        const cache = await cachePromise;
        await cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);
  event.waitUntil(networkPromise);

  event.respondWith((async () => {
    const cache = await cachePromise;
    const cached = await cache.match(request, { ignoreSearch: true });

    // 页面导航：网络优先等新版（2026-12-25 固件页改版后旧缓存顶掉新版，
    // 700ms 竞速先给缓存会让主人看到没变化），网络失败才回退缓存。
    // 静态资源缓存优先 + 后台更新。
    if (request.mode === 'navigate') {
      const fresh = await networkPromise;
      if (fresh) return fresh;
      if (cached) return cached;
    } else if (cached) return cached;

    // 未命中：等网络；离线时导航回退 index.html，其余返回 504
    const response = await networkPromise;
    if (response) return response;
    if (request.mode === 'navigate') {
      const fallback = await cache.match('./index.html', { ignoreSearch: true });
      if (fallback) return fallback;
    }
    return new Response('离线且无缓存', { status: 504, statusText: 'Offline' });
  })());
});
