// 外国語の会話の画面。聞き取りの係(asr.js)と翻訳の係(trans.js)を別々に動かし、訳す間も聞き取りを止めない
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let W=null,T=null,lang=mem("lang")||"en",L=[],busy=false,okA=false,okT="",wait={},no=0,live=null,done=null,saved=true;
const say=t=>$("ws").textContent=t||"",warn=t=>$("we").textContent=t||"",clock=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(Math.floor(s%60)).padStart(2,"0");
const SIZE={en:235,zh:309,ko:309};
// ---- 訳す ----
const ask=(parts,from,to)=>new Promise((a,b)=>{wait[++no]=[a,b];T.postMessage({type:"tr",id:no,parts,from,to})});
async function translate(t,from,to){const S=split(t);if(!S.length)return"";const p=S.map(s=>{const f=from==="ja"?phrase(s,to):"";return f?{done:f}:{text:from==="ja"?easy(s):plain(s)}}),r=await ask(p,from,to);return r.map((x,i)=>p[i].done||after(S[i],x,from,to)).join(to==="ja"||to==="zh"?"":" ")}
async function fill(l){ // 訳し、日本語から訳した文は日本語へ戻して見比べられるようにする
  const n=l.n=(l.n||0)+1,from=l.lang==="yue"?"zh":l.lang,to=from==="ja"?lang:"ja";l.to=to;
  try{const tr=await translate(l.text,from,to);if(l.n!==n)return;l.tr=tr;l.num=numsOk(l.text,tr);l.back="";paint(l);
    if(from==="ja"&&!phrase(l.text,to)&&tr){const b=(await ask(split(tr).map(s=>({text:s})),to,"ja")).join("");if(l.n!==n)return;l.back=after(tr,b,to,"ja");paint(l)}}
  catch(e){l.tr="";l.err="訳せませんでした";paint(l)}}
// ---- 一覧 ----
const voice=k=>speechSynthesis.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith(k)); // 端末の中にある声だけを使う
function paint(l){
  const d=l.el;d.replaceChildren();d.className="wn"+(l.lang==="ja"?" me":"");const h=el("div","wh");h.append(el("b","",l.lang==="ja"?"日本語":LGN[l.lang]||l.lang));if(l.t!=null)h.append(el("span","",clock(l.t)));
  const x=el("div","tx wo",l.text);x.contentEditable="plaintext-only";if(x.contentEditable!=="plaintext-only")x.contentEditable="true";x.setAttribute("role","textbox");x.setAttribute("aria-label","話した言葉");x.lang=l.lang;x.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();x.blur()}};x.onblur=()=>{const t=x.textContent.trim();if(t&&t!==l.text){l.text=t;l.err="";fill(l)}};
  const r=el("div","wt",l.err||l.tr||"訳しています…");r.lang=l.to||"";d.append(h,x,r);
  if(l.back)d.append(el("div","hint","訳を日本語に戻すと: "+l.back));if(l.tr&&!l.num)d.append(el("span","tag warn","数字を確かめてください"));
  if(l.tr){const b=el("button","","コピー");b.onclick=async()=>{try{await navigator.clipboard.writeText(l.tr);b.textContent="コピーしました"}catch(e){}};h.append(b);if(l.lang==="ja"&&self.speechSynthesis&&voice(lang)){const s=el("button","","読み上げ");s.onclick=()=>{const u=new SpeechSynthesisUtterance(l.tr);u.voice=voice(lang);u.lang=u.voice.lang;u.rate=.9;speechSynthesis.cancel();speechSynthesis.speak(u)};h.append(s)}}}
function add(o){if(!L.length)$("ls").replaceChildren();const l={...o,el:el("div")};L.push(l);$("ls").append(l.el);saved=false;paint(l);$("ls").scrollTop=1e7;buttons();if(!l.tr)fill(l);return l}
function buttons(){for(const i of["cp","s1"])$(i).disabled=!L.length;$("clr").disabled=!L.length||busy;const r=okA&&okT===lang;$("prep").hidden=r;$("ctl").hidden=!r;$("sg").disabled=okT!==lang;for(const i of["g1","g2","wav"])$(i).disabled=busy;$("wav").parentElement.classList.toggle("dis",busy);$("stop").hidden=!busy;
  document.querySelectorAll("[data-l]").forEach(b=>{b.classList.toggle("main",b.dataset.l===lang);b.setAttribute("aria-pressed",b.dataset.l===lang);b.disabled=busy||prep.on});
  if(!r&&!prep.on)$("pt").textContent=(mem("multi")||[]).includes(lang)?"受け取り済みです。準備を始めます。":`最初に1回だけ、${LGN[lang]}のデータ(約${SIZE[lang]}MB)を受け取ります。Wi-Fiでの準備をお勧めします。`}
const text=()=>L.map(l=>(l.t!=null?"["+clock(l.t)+"] ":"")+(LGN[l.lang]||l.lang)+": "+l.text+"\r\n  → "+(l.tr||"")).join("\r\n");
$("cp").onclick=async()=>{try{await navigator.clipboard.writeText(text());say("会話と訳をコピーしました。")}catch(e){say("コピーできませんでした。")}};
$("s1").onclick=()=>{const a=el("a"),u=URL.createObjectURL(new Blob(["\ufeff"+text()],{type:"text/plain"}));a.href=u;a.download="外国語の会話.txt";a.click();setTimeout(()=>URL.revokeObjectURL(u),9000);saved=true};
$("clr").onclick=()=>{if(!saved&&!confirm("保存していません。消してもよいですか?"))return;L=[];saved=true;$("ls").replaceChildren(el("p","hint","話した言葉と訳がここに出ます。"));say("");buttons()};
$("fm").onsubmit=e=>{e.preventDefault();const t=$("say").value.trim();if(!t||okT!==lang)return;$("say").value="";add({lang:"ja",text:t})};
function phrases(){$("ph").replaceChildren(...Object.entries(PH).flatMap(([n,x])=>[el("h3","",n),...x.map(r=>{const b=el("button","pt0",r[0]);b.append(el("small","",r[LGI[lang]]));b.lastChild.lang=lang;b.onclick=()=>add({lang:"ja",text:r[0],tr:r[LGI[lang]],to:lang,num:true});return b})]))}
document.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>{lang=b.dataset.l;mem("lang",lang);phrases();buttons();if((mem("multi")||[]).includes(lang))prep()});
// ---- 準備 ----
function prep(){if(prep.on)return;prep.on=true;warn("");navigator.storage?.persist?.().catch(()=>{});$("pb").hidden=true;$("pg").hidden=false;buttons();
  if(!okA)W.postMessage({type:"init",threads:cores(),model:APP.multi+"speech/",multi:true});else T.postMessage({type:"open",base:APP.multi,lang,threads:cores()>2?2:1})}
const got=(m,n)=>{$("pg").value=m.got/m.all;$("pt").textContent=m.build?"組み立てています":`${n}のデータを受け取っています(${Math.round(m.got/1e6)} / ${Math.round(m.all/1e6)}MB)`};
const fail=t=>{warn("エラーが起きました: "+t);prep.on=false;$("pb").hidden=false;$("pb").textContent="もう一度";$("pg").hidden=true;stop();done?.();buttons()};
// ---- 聞き取り ----
const stop=()=>{live?.();live=null};
async function listen(two){
  if(busy)return;warn("");const raw={echoCancellation:false,noiseSuppression:false,autoGainControl:false},S=[];let c=null;const close=()=>{S.forEach(s=>s.getTracks().forEach(t=>{t.onended=null;t.stop()}));c?.close().catch(()=>{})};
  try{let a=null;if(two){if(!navigator.mediaDevices.getDisplayMedia)throw new Error("この使い方は、PCのChromeかEdgeでできます。");
      a=await navigator.mediaDevices.getDisplayMedia({video:{width:{max:16},height:{max:16},frameRate:{max:1},displaySurface:"monitor"},audio:{...raw,suppressLocalAudioPlayback:false},systemAudio:"include",monitorTypeSurfaces:"include",surfaceSwitching:"exclude",selfBrowserSurface:"exclude"});S.push(a);if(!a.getAudioTracks().length)throw new Error("PCの音が入っていません。「システム オーディオを共有」をオンにして、もう一度始めてください。")}
    const m=await navigator.mediaDevices.getUserMedia({audio:two?raw:{...raw,noiseSuppression:true,autoGainControl:true}});S.push(m);
    c=new AudioContext({sampleRate:16000});await c.audioWorklet.addModule("worklet.js");const n=new AudioWorkletNode(c,"tap",{numberOfInputs:2,numberOfOutputs:1}),z=c.createGain();z.gain.value=0;c.createMediaStreamSource(two?new MediaStream(a.getAudioTracks()):m).connect(n,0,0);if(two)c.createMediaStreamSource(m).connect(n,0,1);n.connect(z).connect(c.destination);
    const ch=new MessageChannel(),fin=new Promise(r=>done=r);busy=true;buttons();W.postMessage({type:"scribe",who:two?["客","自"]:["?"],port:ch.port2,langs:["ja",...lang==="zh"?["yue"]:[],lang],force:two?{自:"ja"}:{}},[ch.port2]);n.port.postMessage(ch.port1,[ch.port1]);await c.resume();
    const t0=Date.now(),k=setInterval(()=>say("聞き取り中 "+clock((Date.now()-t0)/1000)),500);let lock=null;navigator.wakeLock?.request("screen").then(l=>lock=l).catch(()=>{});
    live=()=>{clearInterval(k);lock?.release?.().catch(()=>{});say("残りを文字にしています");close();setTimeout(()=>W.postMessage({type:"stop"}),150)};
    S.forEach(s=>s.getTracks().forEach(t=>t.onended=()=>{warn("音の取り込みが止まりました。続けるときは、もう一度始めてください。");stop()}));
    await fin;busy=false;say("止めました。");buttons()}
  catch(e){close();busy=false;buttons();warn(e.name==="NotAllowedError"?"許可されなかったため、始めていません。":e.message||String(e))}}
async function file(f){
  if(busy||!f)return;warn("");busy=true;buttons();say("音声を読み込んでいます");
  try{const b=await new OfflineAudioContext(1,1,16000).decodeAudioData(await f.arrayBuffer()),l=b.getChannelData(0),r=b.numberOfChannels>1?b.getChannelData(1):null,i16=x=>Int16Array.from(x,v=>Math.max(-1,Math.min(1,v))*32767);let two=false;if(r){let d=0,s=0;for(let i=0;i<l.length;i+=7){d+=Math.abs(l[i]-r[i]);s+=Math.abs(l[i])+Math.abs(r[i])}two=d>.3*s}
    if(b.duration>3600)throw new Error("60分を超える録音は、分けてください。");
    const ch=two?[i16(l),i16(r)]:[i16(r?l.map((v,i)=>(v+r[i])/2):l)],fin=new Promise(r=>done=r);W.postMessage({type:"scribe",who:two?["客","自"]:["?"],langs:["ja",...lang==="zh"?["yue"]:[],lang],force:{}});W.postMessage({type:"feed",ch},ch.map(x=>x.buffer));W.postMessage({type:"stop"});say("文字にして、訳しています");live=()=>W.postMessage({type:"abort"});await fin;live=null;say("終わりました。")}
  catch(e){warn(e.message&&!/decode/i.test(e.message)?e.message:"この音声を読めませんでした。MP3・M4A・WAVなどを選んでください。");say("")}busy=false;buttons()}
$("g1").onclick=()=>listen(true);$("g2").onclick=()=>listen(false);$("stop").onclick=stop;$("wav").onchange=e=>{const f=e.target.files[0];e.target.value="";file(f)};
addEventListener("beforeunload",e=>{if(busy||!saved)e.preventDefault()});
// ---- 始まり ----
if(!navigator.mediaDevices?.getDisplayMedia){$("g1").hidden=true;$("g1").parentElement.nextElementSibling.hidden=true;$("g2").classList.add("main")}
(async()=>{phrases();buttons();self.speechSynthesis?.getVoices();
  if(!navigator.storage?.getDirectory||!self.DecompressionStream||!self.AudioWorkletNode||!self.isSecureContext){$("pt").textContent="このブラウザでは使えません。最新のChromeかEdgeで開いてください。";$("pb").hidden=true;return}
  if(await isolate())return;fetch("worklet.js").catch(()=>{}); // 準備の後すぐネットを切っても始められるように、先に保存しておく
  
  try{W=new Worker(js("asr.js"),{type:"module"});T=new Worker(js("trans.js"),{type:"module"})}catch(e){$("pt").textContent="始められませんでした。ブラウザを最新にしてください。";return}
  W.onerror=T.onerror=()=>fail("ブラウザを最新にしてください");
  W.onmessage=e=>{const m=e.data;if(m.type==="load")got(m,"聞き取り");else if(m.type==="ready"){okA=true;T.postMessage({type:"open",base:APP.multi,lang,threads:cores()>2?2:1})}else if(m.type==="line")add({t:m.line.t,lang:m.line.lang,text:joinNum(m.line.text)});else if(m.type==="scribed")done?.();else if(m.type==="error")fail(m.text)};
  T.onmessage=e=>{const m=e.data;if(m.type==="load")got(m,"翻訳");else if(m.type==="ready"){okT=m.lang;prep.on=false;$("pb").hidden=false;$("pg").hidden=true;mem("multi",[...new Set([...(mem("multi")||[]),lang])]);buttons()}else if(m.type==="tr"){wait[m.id]?.[0](m.parts);delete wait[m.id]}else if(m.type==="error"){if(m.id){wait[m.id]?.[1](new Error(m.text));delete wait[m.id]}else fail(m.text)}};
  $("pb").onclick=prep;if((mem("multi")||[]).includes(lang))prep()})();
