// 九号调试 — Service Worker（简化版 v116）
//
// 目标：更新可预测、离线可打开、分支可读。
//
// 相对 v115 的主要变化：
// 1. 预缓存只保留 ./index.html（去掉 ./，避免双键半新半旧）
// 2. fetch 分支收敛为：firmware / simulator / navigate / enc / static
// 3. 导航仍网络优先；超时回退缓存；迟到新版继续 postMessage
// 4. 迟到更新消息附带 cacheVersion，页面可做更稳的提示
// 5. 逻辑拆成小函数，减少嵌套三元
//
// 页面侧仍需：
//   navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
//   监听 message：type === 'ninebot-sw-late-update'
// 改策略或预缓存清单时，务必把 CACHE_NAME 版本号 +1。

'use strict';

const CACHE_NAME = 'ninebot-web-v116';
const CACHE_PREFIX = 'ninebot-web-';
const NAV_TIMEOUT_MS = 3000;
const ENC_TIMEOUT_MS = 3000;
const NAV_TOTAL_TIMEOUT_MS = 10000;

// 只预缓存打开页面必需资源；大固件绝不预缓存
const PRECACHE_URLS = [
  './index.html',
  './manifest.webmanifest',
  './favicon-32.png',
];

function isFirmware(url) {
  const path = url.pathname.toLowerCase();
  return path.endsWith('.bin') || path.endsWith('.b64');
}

function isSimulator(url) {
  return /\/simulator-single(\.html)?$/.test(url.pathname);
}

function isEncAsset(url) {
  return /\.enc$/i.test(url.pathname);
}

function isStaticAsset(url) {
  return /\.(png|jpg|jpeg|webp|svg|ico|js|css|webmanifest|html)$/i.test(url.pathname);
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  const results = await Promise.allSettled(
    PRECACHE_URLS.map((url) => cache.add(new Request(url, { cache: 'no-cache' })))
  );
  const indexOk = results.some(
    (r, i) => PRECACHE_URLS[i] === './index.html' && r.status === 'fulfilled'
  );
  if (!indexOk) {
    // 没有可用 index 时不 skipWaiting，避免新 SW 接管后离线白屏
    throw new Error('index precache failed, keep old SW');
  }
  await self.skipWaiting();
}

async function activate() {
  const cache = await caches.open(CACHE_NAME);
  const hasIndex = await cache.match('./index.html', { ignoreSearch: true });
  if (hasIndex) {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    );
  }
  await self.clients.claim();
}

async function putOk(cache, request, response, bustCache) {
  if (!response || !response.ok || response.type !== 'basic') return;
  try {
    const putKey = bustCache
      ? new URL(request.url).origin + new URL(request.url).pathname
      : request;
    await cache.put(putKey, response.clone());
  } catch (_) {
    /* put 失败不拖垮响应 */
  }
}

function fetchFresh(request, bustCache) {
  try {
    return fetch(request, { cache: bustCache ? 'no-store' : 'no-cache' });
  } catch (_) {
    return fetch(request);
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => {
      if (!done) resolve({ timedOut: true, value: null });
    }, ms);
    promise.then(
      (value) => {
        done = true;
        clearTimeout(timer);
        resolve({ timedOut: false, value });
      },
      () => {
        done = true;
        clearTimeout(timer);
        resolve({ timedOut: false, value: null });
      }
    );
  });
}

async function notifyLateUpdate(cached, networkPromise) {
  try {
    const late = await networkPromise;
    if (!late || !late.ok) return;

    const cEtag = cached && cached.headers.get('etag');
    const cMod = cached && cached.headers.get('last-modified');
    const fEtag = late.headers.get('etag');
    const fMod = late.headers.get('last-modified');

    let changed = true;
    if (cEtag && fEtag) changed = cEtag !== fEtag;
    else if (cMod && fMod) changed = cMod !== fMod;

    if (!changed) return;

    const clients = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });
    for (const client of clients) {
      try {
        client.postMessage({
          type: 'ninebot-sw-late-update',
          cacheVersion: CACHE_NAME,
        });
      } catch (_) {}
    }
  } catch (_) {}
}

async function handleNavigate(event, request, cache, bustCache) {
  const networkPromise = fetchFresh(request, bustCache).then(async (response) => {
    await putOk(cache, request, response, bustCache);
    return response;
  }).catch(() => null);

  // 保持更新任务存活
  event.waitUntil(networkPromise);

  const cached = bustCache
    ? null
    : await cache.match(request, { ignoreSearch: true }) ||
      await cache.match('./index.html', { ignoreSearch: true });

  const first = await withTimeout(networkPromise, NAV_TIMEOUT_MS);
  if (first.value && first.value.ok) return first.value;

  if (cached) {
    // 慢网先出旧页；若后台拉到新版则通知页面
    if (first.timedOut) {
      event.waitUntil(notifyLateUpdate(cached, networkPromise));
    }
    return cached;
  }

  // 无缓存：再等一会儿，避免直接挂死
  const second = await withTimeout(networkPromise, NAV_TOTAL_TIMEOUT_MS - NAV_TIMEOUT_MS);
  if (second.value) return second.value;

  return new Response('网络超时且无缓存，请检查网络后重试', {
    status: 504,
    statusText: 'Gateway Timeout',
  });
}

async function handleEnc(event, request, cache, bustCache) {
  const networkPromise = fetchFresh(request, bustCache).then(async (response) => {
    await putOk(cache, request, response, bustCache);
    return response;
  }).catch(() => null);

  event.waitUntil(networkPromise);

  const cached = bustCache ? null : await cache.match(request);
  const first = await withTimeout(networkPromise, ENC_TIMEOUT_MS);
  if (first.value && first.value.ok) return first.value;
  if (cached) return cached;
  if (first.value) return first.value;
  return new Response('离线且无缓存', { status: 504, statusText: 'Offline' });
}

async function handleStatic(event, request, cache, bustCache) {
  const cached = bustCache ? null : await cache.match(request);

  const networkPromise = fetchFresh(request, bustCache).then(async (response) => {
    await putOk(cache, request, response, bustCache);
    return response;
  }).catch(() => null);

  // 后台更新
  event.waitUntil(networkPromise);

  if (cached) return cached;

  const response = await networkPromise;
  if (response) return response;
  return new Response('离线且无缓存', { status: 504, statusText: 'Offline' });
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(activate());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 模拟器：始终走网络，避免旧缓存掩盖修复
  if (isSimulator(url)) {
    event.respondWith(fetch(request));
    return;
  }

  // 大固件：不读不写缓存
  if (isFirmware(url)) {
    event.respondWith(fetch(request));
    return;
  }

  // Range 请求不进缓存，避免缓存到不完整响应
  if (request.headers.has('range')) return;

  const bustCache = url.searchParams.has('r');
  const isNavigate = request.mode === 'navigate';

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    if (isNavigate) {
      return handleNavigate(event, request, cache, bustCache);
    }
    if (isEncAsset(url)) {
      return handleEnc(event, request, cache, bustCache);
    }
    // 其余同源静态资源：缓存优先 + 后台更新
    if (isStaticAsset(url) || url.pathname.endsWith('/')) {
      return handleStatic(event, request, cache, bustCache);
    }

    // 未分类请求：网络优先，失败再试缓存
    try {
      const fresh = await fetchFresh(request, bustCache);
      await putOk(cache, request, fresh, bustCache);
      return fresh;
    } catch (_) {
      const cached = await cache.match(request);
      if (cached) return cached;
      return new Response('离线且无缓存', { status: 504, statusText: 'Offline' });
    }
  })());
});
