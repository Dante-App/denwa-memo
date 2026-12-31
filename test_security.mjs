// 安全のための決まりが守られているかを調べる。破ると公開の作業が止まる
import fs from"node:fs";let n=0,bad=0;const ok=(t,v)=>{n++;if(!v){bad++;console.log("NG",t)}},R=f=>fs.readFileSync(f,"utf8");
const app=R("web/app/index.html"),js=["ui.js","asr.js","calls.js","seg.js","feat.js","worklet.js","idea.js","sw.js","env.js","plan.js","common.js","polish.js","write.js","store.js","sv.js","mt.js","phrase.js","trans.js","world.js","tape.js","folder.js"].map(f=>[f,R("web/app/"+f)]).concat([["engine",R("app/index.html").match(/<script id="engine">([\s\S]*?)<\/script>/)[1]]]);
const csp=app.match(/Content-Security-Policy" content="([^"]*)"/)[1],sw=R("web/app/sw.js").match(/const CSP="([^"]*)"/)[1];
for(const[t,c]of[["画面",csp],["係",sw]]){ok(t+" 初めは全部禁止",c.startsWith("default-src 'none'"));ok(t+" unsafe-inlineなし",!/unsafe-inline|'unsafe-eval'|https?:|\*/.test(c));ok(t+" 通信先は自分だけ",c.includes("connect-src 'self';"))}
ok("埋め込み禁止",sw.includes("frame-ancestors 'none'"));ok("プログラムの限定",csp.includes("require-trusted-types-for 'script'"));
for(const f of["web/app/index.html","web/app/write.html","web/app/world.html","web/app/help.html","site/index.html","site/terms.html","site/privacy.html"]){const h=R(f);ok(f+" 直書きなし",!/ style=|<style|\son\w+=|<script(?![^>]*src=)/.test(h));ok(f+" CSPあり",h.includes("Content-Security-Policy"));ok(f+" 外部の部品なし",!/<(?:script|link|img|iframe)[^>]*(?:src|href)="(?:https?:)?\/\//.test(h))}
for(const[f,s]of js){ok(f+" 危ない書き方なし",!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|XMLHttpRequest|WebSocket|sendBeacon|EventSource|RTCPeerConnection/.test(s));ok(f+" 外部の住所なし",!s.replaceAll("https://docs.google.com","").match(/https?:\/\/[a-z]/))}
const w=R(".github/workflows/pages.yml");ok("公開作業の部品を固定",[...w.matchAll(/uses: \S+@(\S+)/g)].every(m=>/^[0-9a-f]{40}$/.test(m[1])));
ok("npmの部品にハッシュ",Object.entries(JSON.parse(R("package-lock.json")).packages).every(([k,v])=>!k||v.integrity));ok("Pythonの部品にハッシュ",R("requirements.txt").split("\n").filter(l=>l&&l[0]!=="#").every(l=>l.includes("--hash=sha256:")));
for(const f of["write","world"]){const wc=R("web/app/"+f+".html").match(/Content-Security-Policy" content="([^"]*)"/)[1];ok(f+"の画面 初めは全部禁止",wc.startsWith("default-src 'none'")&&!/unsafe-inline|'unsafe-eval'|https?:|\*/.test(wc)&&wc.includes("connect-src 'self';")&&wc.includes("require-trusted-types-for 'script'"))}
ok("秘密鍵が入っていない",!/BEGIN (?:EC )?PRIVATE KEY/.test(js.map(x=>x[1]).join("")));ok("本番の版が固定",/^[0-9a-f]{40}\s*$/.test(R("RELEASE")));
console.log(`安全の確認 ${n-bad}/${n}`);process.exit(bad?1:0);
