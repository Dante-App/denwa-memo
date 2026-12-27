// 画面の部品だけを保存し、2回目からネットなしでも開けるようにする。音声認識を速くする設定(分離)も付ける
const NAME="denwa-app-1";
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith("denwa-app-")&&k!==NAME)await caches.delete(k);await self.clients.claim()})()));
// 画面だけでなく音声認識の係にも、このサイト以外との通信を禁じる
const CSP="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'";
const iso=r=>{if(!r||r.status===0)return r;const h=new Headers(r.headers);h.set("Cross-Origin-Opener-Policy","same-origin");h.set("Cross-Origin-Embedder-Policy","require-corp");h.set("Cross-Origin-Resource-Policy","same-origin");h.set("Content-Security-Policy",CSP);return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=="GET"||/\/model\/.*\.part$/.test(u.pathname))return;
  e.respondWith((async()=>{const c=await caches.open(NAME),k=u.origin+u.pathname;try{const r=await fetch(e.request);if(r.ok)e.waitUntil(c.put(k,r.clone()).catch(()=>{}));return iso(r)}catch(x){const r=await c.match(k);if(r)return iso(r);throw x}})())});
