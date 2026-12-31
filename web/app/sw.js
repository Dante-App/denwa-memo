// 画面の部品だけを保存し、2回目からネットなしでも開けるようにする。音声認識を速くする設定(分離)も付ける
const HEAD="denwa-app-",NAME=HEAD+"1"; // テスト環境では別の入れ物を使う
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(HEAD)&&k!==NAME)await caches.delete(k);await self.clients.claim()})()));
// 画面だけでなく音声認識の係にも、このサイト以外との通信を禁じる
const CSP="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'self'; img-src 'self' data:; media-src blob:; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",HD={"Cross-Origin-Opener-Policy":"same-origin","Cross-Origin-Embedder-Policy":"require-corp","Cross-Origin-Resource-Policy":"same-origin","Content-Security-Policy":CSP,"X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Permissions-Policy":"camera=(), geolocation=(), microphone=(self), display-capture=(self)"};
const iso=r=>{if(!r||r.status===0)return r;const h=new Headers(r.headers);for(const k in HD)h.set(k,HD[k]);return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
// ほかのアプリの「共有」から届いた録音。端末の中に一時的に置き、録音の画面が受け取ったらすぐ消す
const SHARE="denwa-share-app",take=async q=>{const c=await caches.open(SHARE);for(const k of await c.keys())await c.delete(k);let i=0;for(const f of(await q.formData()).getAll("audio"))if(f.size)await c.put("share/"+i++,new Response(f,{headers:{"content-type":f.type||"application/octet-stream","x-name":encodeURIComponent(f.name)}}));return Response.redirect("write.html?share=1",303)};
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method==="POST"&&u.origin===location.origin&&u.pathname===new URL("share",self.registration.scope).pathname){e.respondWith(take(e.request).catch(()=>Response.redirect("write.html",303)));return}
  if(u.origin!==location.origin||e.request.method!=="GET"||/\/model\/.*\.part$/.test(u.pathname))return;
  e.respondWith((async()=>{const c=await caches.open(NAME),k=u.origin+u.pathname;try{const r=await fetch(e.request);if(r.ok)e.waitUntil(c.put(k,r.clone()).catch(()=>{}));return iso(r)}catch(x){const r=await c.match(k);if(r)return iso(r);throw x}})())});
