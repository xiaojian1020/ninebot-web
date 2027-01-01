// 九号调试 — Service Worker 离线缓存
//
// 策略：页面导航网络优先（新版立即生效，离线回退缓存）；静态资源缓存优先 + 后台更新
//   - 命中缓存立即返回，同时后台拉新版写入缓存，下次打开生效。
//   - 未命中走网络，成功后写入缓存再返回。
//   - 离线且未命中时，页面导航回退到缓存的 index.html。
// 固件包 .bin/.b64 体积大，一律只走网络、绝不进缓存；小资产缓存优先。
//
// 注意：本文件只是 Service Worker 本身，页面里还需要注册代码才会生效，例如：
//   if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
// 改动预缓存清单或策略后，把 CACHE_NAME 的版本号 +1，旧缓存会在 activate 时清掉。

'use strict';

const CACHE_NAME = 'ninebot-web-v128';
const CACHE_PREFIX = 'ninebot-web-';

// 预缓存：两个页面 + manifest + 图标（相对路径，兼容 GitHub Pages 子路径部署）
// 只预缓存打开必需的页面；图标/ui-editor 按需缓存，避免首次安装抢带宽拖慢打开
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon-32.png',
];

// 固件包不缓存：.bin/.b64 结尾。firmware/ 下的小资产（.enc 补丁表/overlay、
// 主题预览图）走缓存优先+后台更新，工坊重复生成不再重复下载
function isFirmware(url) {
  const path = url.pathname.toLowerCase();
  return path.endsWith('.bin') || path.endsWith('.b64');
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // 逐个缓存：图标等非关键文件失败不拖垮安装；但 index 预缓存失败
      // 绝不 skipWaiting（新 SW 接管后无页面缓存、旧缓存又被清=离线白屏），
      // 安装失败让旧 SW 继续服务，下次打开重试。
      // no-cache：预缓存绕过 HTTP 缓存校验，避免新版 SW 把旧页面装进新缓存
      Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(new Request(url, { cache: 'no-cache' }))))
        .then((results) => {
          const indexOk = results.some((r, i) =>
            (PRECACHE_URLS[i] === './index.html' || PRECACHE_URLS[i] === './') && r.status === 'fulfilled');
          if (!indexOk) throw new Error('index precache failed, keep old SW');
          return self.skipWaiting();
        })
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    // 新缓存里没有 index 时保留旧缓存兜底，不清
    caches.open(CACHE_NAME).then((c) => c.match('./index.html', { ignoreSearch: true }))
      .then((hasIndex) => {
        if (!hasIndex) return null;
        return caches.keys().then((keys) => Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        ));
      })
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

  // sw.js 纯网络不缓存：页面靠拉 sw.js 比对版本出更新横幅，
  // 若被 SW 缓存喂旧版文本，版本比对永远相等、横幅永远不出现（2027-01-01 实车教训）
  if (/\/sw\.js$/.test(url.pathname)) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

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
  const isNavigate = request.mode === 'navigate';
  // 导航请求强制校验 HTTP 缓存（no-cache），避免浏览器 HTTP 缓存把旧页面喂给 SW 当新版
  const bustCache = url.searchParams.has('r'); // ?r= 重试必须直通网络，不能命中坏缓存
  const fetchFresh = () => {
    try { return fetch(request, { cache: bustCache ? 'no-store' : 'no-cache' }); }
    catch (e) { return fetch(request); }
  };
  const revalidate = isNavigate || /\.(enc|png|jpg|jpeg|webp|svg|ico|html|js|css|webmanifest)$/i.test(url.pathname);
  const networkPromise = (!revalidate && !isNavigate && !bustCache)
    ? caches.open(CACHE_NAME).then(c=>c.match(request)).then(hit=>hit||fetch(request).then(async response=>{ if(response&&response.ok&&response.type==='basic'){ const cache=await cachePromise; try{ await cache.put(request,response.clone()); }catch(e){} } return response; })).catch(()=>null)
    : fetchFresh()
    .then(async (response) => {
      if (response && response.ok && response.type === 'basic') {
        const cache = await cachePromise;
        // ?r= 拉到的新资产覆盖原键，下次精确匹配命中新版
        const putKey = bustCache ? url.origin + url.pathname : request;
        try { await cache.put(putKey, response.clone()); } catch (e) { /* put 失败不拖垮响应 */ }
      }
      return response;
    })
    .catch(() => null);
  event.waitUntil(networkPromise);

  event.respondWith((async () => {
    const cache = await cachePromise;
    // ignoreSearch 只用于导航；资产精确匹配，?r= 不命中旧缓存
    const cached = bustCache ? null : await cache.match(request, { ignoreSearch: isNavigate });

    // 页面导航：有缓存时只等网络 800ms（2026-12-31 主人报再次打开慢：
    // 原网络优先等满下载/2.5 秒才给页面，github.io 校验慢就干等；
    // 解密实测仅几十毫秒，不是瓶颈）。800ms 内拿到新版直接用新版（400ms 时 github.io 校验常超时、新版迟迟不生效，2027-01-01 实车教训）；
    // 超时先给缓存秒开，迟到新版写缓存并通知页面出「立即刷新」横幅。
    // 无缓存仍等网络（2.5 秒竞速后走总超时逻辑）。?r= 不命中缓存、直通网络。
    // 静态资源缓存优先 + 后台更新。
    if (isNavigate) {
      let timedOut = false;
      const raceMs = cached ? 800 : 2500;
      const fresh = await Promise.race([networkPromise, new Promise(r=>setTimeout(()=>{ timedOut = true; r(null); },raceMs))]);
      if (fresh && fresh.ok) return fresh;
      if (cached) {
        // 先给旧缓存（超时）或网络回非 ok：都回退缓存，不把错误页给用户。
        // 超时后迟到的新版已写入缓存时通知页面，由页面按守卫决定刷新或只提示
        if (!fresh && timedOut) {
          const cEtag = cached.headers.get('etag');
          const cMod = cached.headers.get('last-modified');
          const notify = networkPromise.then(async (late) => {
            if (!late || !late.ok) return;
            const fEtag = late.headers.get('etag');
            const fMod = late.headers.get('last-modified');
            let changed;
            if (cEtag && fEtag) changed = cEtag !== fEtag;
            else if (cMod && fMod) changed = cMod !== fMod;
            else changed = true;
            if (!changed) return;
            const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            cs.forEach(c => { try { c.postMessage({ type: 'ninebot-sw-late-update' }); } catch (e) {} });
          }).catch(() => {});
          try { event.waitUntil(notify); } catch (e) {}
        }
        return cached;
      }
      if (fresh) return fresh; // 无缓存时非 ok 也原样返回，显示真实错误
      // 无缓存+慢网不能无限挂：总超时 10 秒后回退缓存 index 或 504
      const late = await Promise.race([networkPromise,
        new Promise(r => setTimeout(() => r(null), 7500))]);
      if (late) return late;
      const fallback = await cache.match('./index.html', { ignoreSearch: true });
      if (fallback) return fallback;
      return new Response('网络超时且无缓存，请检查网络后重试', { status: 504, statusText: 'Gateway Timeout' });
    } else if (/\.enc$/i.test(url.pathname) && cached) {
      // 工坊资产网络优先：旧补丁表/overlay 不能顶住新版；慢网 3 秒回退缓存
      const fresh = await Promise.race([networkPromise,
        new Promise(r => setTimeout(() => r(null), 3000))]);
      return (fresh && fresh.ok) ? fresh : cached;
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
