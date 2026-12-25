// 公开上线（2026-12-25 主人决定：只用公开地址，私密地址废弃）。
// 本文件只做直通 + 页面/SW 禁止 HTTP 缓存，避免改版后浏览器还拿旧 index/sw；
// 旧私密路径（/k-<32位十六进制>/）直接 404，不再作为入口。
// 主地址为 GitHub Pages；本 Worker 仅影响 Cloudflare Pages 镜像。

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const seg = url.pathname.split('/')[1] || '';
    if (/^k-[0-9a-f]{32}$/.test(seg)) {
      return new Response('Not Found', { status: 404 });
    }
    const resp = await env.ASSETS.fetch(request);
    const path = url.pathname;
    if (path === '/' || path.endsWith('.html') || path.endsWith('/sw.js')) {
      const headers = new Headers(resp.headers);
      headers.set('cache-control', 'no-store');
      return new Response(resp.body, {
        status: resp.status,
        statusText: resp.statusText,
        headers,
      });
    }
    return resp;
  },
};
