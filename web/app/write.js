// 録音を文字にする画面。会議・取材・面談・通話の録音など、業種を問わず使う。電話メモ本体と同じ音声認識の係を使う
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let W=null,L=[],undo=null,busy=false,ready=false,src="",recBlob=null,saved=true,fromSec=0; // L=[{t,d,who:番号か-1,text,f:ファイル番号}]
const FILES=[],say=t=>$("ws").textContent=t||"",warn=t=>$("we").textContent=t||"",names=()=>$("sp").value.split(/[、,]/).map(s=>s.trim()).filter(Boolean),nameOf=n=>n<0?"":names()[n]||"話者"+(n+1),out=()=>L.map(l=>({...l,who:nameOf(l.who)}));
const save=(name,text,type)=>{const a=el("a"),u=URL.createObjectURL(text instanceof Blob?text:new Blob(["\ufeff"+text],{type}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),9000);saved=true};
const base=()=>((FILES[0]?.name||"録音").replace(/\.[^.]*$/,"").replace(/[\\/:*?"<>|]/g,"_"))+"_文字起こし";
// ---- 一覧 ----
function row(l,i){
  const d=el("div","ln"),t=el("button","tm0",clock(l.t)),w=el("button","who",nameOf(l.who)||"話者"),x=el("div","tx",l.text);d.lt=l;t.title="ここから聞く";t.onclick=()=>play(l);
  w.title="押すと話者が変わります";w.classList.toggle("no",l.who<0);w.onclick=()=>{const n=Math.max(1,names().length);l.who=l.who>=n-1?-1:l.who+1;w.textContent=nameOf(l.who)||"話者";w.classList.toggle("no",l.who<0);saved=false};
  x.contentEditable="plaintext-only";if(x.contentEditable!=="plaintext-only")x.contentEditable="true";x.setAttribute("role","textbox");x.setAttribute("aria-label",clock(l.t)+"の文章");x.oninput=()=>{l.text=x.textContent.replace(/\s*\n\s*/g," ");saved=false;$("pd").replaceChildren()};x.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();d.nextElementSibling?.querySelector?.(".tx")?.focus()}};
  d.append(t,w,x);return d}
function draw(){const kids=[];let f=-1;for(const l of L){if(FILES.length>1&&l.f!==f){f=l.f;kids.push(el("h3","",FILES[f].name))}kids.push(row(l))}
  $("ls").replaceChildren(...(kids.length?kids:[el("p","hint",busy?"最初の文章ができるまで、少しお待ちください。":"文字にした会話がここに出ます。")]));buttons()}
function add(l){const near=innerHeight+scrollY>document.body.scrollHeight-200;if(!L.length)$("ls").replaceChildren();if(FILES.length>1&&(!L.length||L[L.length-1].f!==l.f))$("ls").append(el("h3","",FILES[l.f].name));let k=L.length;while(k&&L[k-1].f===l.f&&L[k-1].t>l.t)k--;const nx=k<L.length?$("ls").querySelectorAll(".ln")[k]:null;L.splice(k,0,l);nx?nx.before(row(l)):$("ls").append(row(l)); // 左右の声は、話した順に並べる
  saved=false;if(near&&src==="mic")scrollTo(0,1e7);buttons()}
function buttons(){const n=!L.length;for(const i of["cp","s1","s2","s3"])$(i).disabled=n;for(const i of["clr","fx","ext","pgo","pts"])$(i).disabled=n||busy;$("un").disabled=!undo||busy;$("mic").disabled=$("wav").disabled=busy||!ready;$("wdir").disabled=busy;$("wav").parentElement.classList.toggle("dis",busy||!ready);$("stop").hidden=!busy;$("s4").hidden=!recBlob;$("wt").textContent="文字起こし"+(L.length?`(${L.length}件・${L.reduce((s,l)=>s+l.text.length,0).toLocaleString()}文字)`:"")}
function change(f){undo=L.map(l=>({...l}));L=f(L);saved=false;draw()}
function play(l){const f=FILES[l.f];if(!f?.url)return;const a=$("au");if(a.dataset.f!==String(l.f)){a.src=f.url;a.dataset.f=l.f}a.hidden=false;a.currentTime=Math.max(0,l.t-.3);a.play().catch(()=>{})}
// ---- 音の読み込み。長いWAVとMP3は区切って読み、メモリーを抑える ----
const u4=(b,i)=>String.fromCharCode(...b.subarray(i,i+4));
async function*pieces(file){
  const h=new Uint8Array(await file.slice(0,65536).arrayBuffer()),v=new DataView(h.buffer);
  if(u4(h,0)==="RIFF"&&u4(h,8)==="WAVE"){let p=12,fmt=null;while(p+8<=h.length){const id=u4(h,p),n=v.getUint32(p+4,true);
      if(id==="fmt ")fmt=h.slice(p,p+8+n);
      if(id==="data"&&fmt){const rate=v.getUint32(12+8+4,true),f=new DataView(fmt.buffer),al=f.getUint16(20,true),bps=f.getUint32(16,true),step=Math.floor(bps*60/al)*al,end=Math.min(file.size,p+8+(n||file.size));
        for(let a=p+8;a<end;a+=step){const b=file.slice(a,Math.min(end,a+step)),H=new Uint8Array(12+fmt.length+8),d=new DataView(H.buffer);H.set(h.slice(0,12));H.set(fmt,12);H.set([100,97,116,97],12+fmt.length);d.setUint32(16+fmt.length,b.size,true);d.setUint32(4,H.length-8+b.size,true);if(b.size>=al)yield new Blob([H,b])}return}
      p+=8+n+(n&1)}}
  const mp3=u4(h,0).startsWith("ID3")||h[0]===255&&(h[1]&0xe0)===0xe0&&(h[1]&6)===2;
  if(mp3&&file.size>4e6){const S=2e6;let a=0;while(a<file.size){let e=a+S;if(e>=file.size)e=file.size;else{const b=new Uint8Array(await file.slice(e,e+8192).arrayBuffer());e+=frame(b)}yield file.slice(a,e);a=e}return}
  yield file}
function frame(b){ // MP3の区切り(次の区切りも正しい位置にあるもの)を探す
  const len=i=>{if(b[i]!==255||(b[i+1]&0xe6)!==0xe2)return 0;const ver=b[i+1]>>3&3,br=b[i+2]>>4,sr=b[i+2]>>2&3;if(ver===1||!br||br===15||sr===3)return 0;const R=[44100,48000,32000][sr]>>(ver===3?0:ver===2?1:2),K=ver===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320][br]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160][br];return Math.floor((ver===3?144:72)*K*1000/R)+(b[i+2]>>1&1)};
  for(let i=0;i<b.length-4;i++){const n=len(i);if(n&&i+n+4<b.length&&len(i+n))return i}return 0}
const i16=x=>Int16Array.from(x,v=>Math.max(-1,Math.min(1,v))*32767);
const length=f=>new Promise(r=>{const a=new Audio();a.preload="metadata";a.onloadedmetadata=()=>r(isFinite(a.duration)?a.duration:0);a.onerror=()=>r(0);a.src=f.url;setTimeout(()=>r(0),8000)});
// ---- 認識の係とのやりとり ----
let at=0,wake=null,cut=false,done=null;
const waitAt=n=>new Promise(r=>{const c=()=>{if(cut||at>=n){wake=null;r()}};wake=c;c()});
async function files(list,auto){
  if(busy||!ready||!list.length)return false;if(!clear(!auto))return false;warn("");busy=true;src="file";cut=false;list.forEach(f=>FILES.push({name:f.name,f,url:URL.createObjectURL(f)}));draw();let ok=0;const t0=Date.now();
  for(let k=0;k<FILES.length&&!cut;k++){const F=FILES[k],tag=FILES.length>1?`${k+1}/${FILES.length}件目 `:"";fromSec=k;at=0;say(tag+"音声を読み込んでいます");$("wp").hidden=false;$("wp").value=0;
    const all=await length(F);F.all=all;if(all>3600&&F.f.size>4e6&&!/\.(wav|mp3)$/i.test(F.name)){warn(`「${F.name}」は60分を超えています。分けるか、MP3かWAVに変えてください。`);continue}
    let two=null,sent=0,t1=Date.now();F.tag=tag;F.t1=t1;const fin=new Promise(r=>done=r);
    try{for await(const p of pieces(F.f)){if(cut)break;const o=new OfflineAudioContext(1,1,16000),b=await o.decodeAudioData(await p.arrayBuffer()),l=b.getChannelData(0),r=b.numberOfChannels>1?b.getChannelData(1):null;
        if(two===null){let d=0,s=0;if(r)for(let i=0;i<l.length;i+=7){d+=Math.abs(l[i]-r[i]);s+=Math.abs(l[i])+Math.abs(r[i])}two=!!r&&d>.3*s;W.postMessage({type:"scribe",who:two?[1,0]:[-1]})} // 左右で別の人なら、左=お客様・右=自分として分ける
        let c;if(two)c=[i16(l),i16(r)];else if(r){const m=new Float32Array(l.length);for(let i=0;i<m.length;i++)m[i]=(l[i]+r[i])/2;c=[i16(m)]}else c=[i16(l)];
        sent+=l.length/16000;F.sent=sent;W.postMessage({type:"feed",ch:c},c.map(x=>x.buffer));await waitAt(sent-180)}
      if(two===null)throw 0}catch(e){warn(`「${F.name}」を最後まで読めませんでした。MP3・M4A・WAVなどの音声か確かめてください。`);if(two===null)continue}
    W.postMessage({type:cut?"abort":"stop"});await fin;ok++}
  busy=false;$("wp").hidden=true;say(cut?"途中で止めました。ここまでの文章は残っています。":ok?`完了しました(${clock((Date.now()-t0)/1000)}かかりました)。聞き間違いがないか確かめてください。`:"");if(ok&&!L.length)warn("声を聞き取れませんでした。");src="";draw();return ok>0&&!cut}
let mic=null;
async function record(){
  if(busy||!ready||!clear(true))return;warn("");let s;try{s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true,autoGainControl:true}})}catch(e){warn("マイクを使えませんでした。ブラウザの設定で、マイクを許可してください。");return}
  busy=true;src="mic";cut=false;at=0;fromSec=0;const d=new Date();FILES.push({name:`録音_${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}_${String(d.getHours()).padStart(2,"0")}${String(d.getMinutes()).padStart(2,"0")}`});draw();
  const c=new AudioContext({sampleRate:16000});await c.audioWorklet.addModule("worklet.js");const n=new AudioWorkletNode(c,"tap",{numberOfInputs:2,numberOfOutputs:1}),z=c.createGain();z.gain.value=0;c.createMediaStreamSource(s).connect(n,0,0);n.connect(z).connect(c.destination);
  const ch=new MessageChannel(),fin=new Promise(r=>done=r);W.postMessage({type:"scribe",who:[-1],port:ch.port2},[ch.port2]);n.port.postMessage(ch.port1,[ch.port1]);await c.resume();
  const parts=[];let R=null;try{R=new MediaRecorder(s,{audioBitsPerSecond:48000});R.ondataavailable=e=>e.data.size&&parts.push(e.data);R.start(5000)}catch(e){}
  let lock=null;const hold=async()=>{try{lock=await navigator.wakeLock?.request("screen")}catch(e){}};hold();const vis=()=>{if(!document.hidden&&mic)hold()};document.addEventListener("visibilitychange",vis);
  const t0=Date.now(),tick=setInterval(()=>say(`録音中 ${clock((Date.now()-t0)/1000)}${mic?.lag>12?"(文字にする作業が遅れています。録音は続いています)":""}`),500);
  const stop=()=>{if(!mic)return;mic=null;clearInterval(tick);document.removeEventListener("visibilitychange",vis);lock?.release?.().catch(()=>{});say("残りを文字にしています");$("stop").disabled=true;const end=()=>{s.getTracks().forEach(t=>{t.onended=null;t.stop()});if(parts.length){recBlob=new Blob(parts,{type:parts[0].type});FILES[0].url=URL.createObjectURL(recBlob)}};if(R&&R.state!=="inactive"){R.onstop=end;R.stop()}else end();setTimeout(()=>{c.close().catch(()=>{});W.postMessage({type:"stop"})},150)};
  mic={stop,t0};s.getTracks()[0].onended=()=>{warn("マイクが外れたため、録音を止めました。");stop()};await fin;busy=false;$("stop").disabled=false;src="";say("録音を終えました。聞き間違いがないか確かめてください。");if(!L.length)warn("声を聞き取れませんでした。マイクの向きと音量を確かめてください。");draw()}
function clear(ask){if(L.length&&!saved&&!confirm("今の文章は保存していません。消してもよいですか?"))return false;FILES.forEach(f=>f.url&&URL.revokeObjectURL(f.url));FILES.length=0;L=[];undo=null;recBlob=null;saved=true;$("au").pause();$("au").removeAttribute("src");delete $("au").dataset.f;$("au").hidden=true;$("pd").replaceChildren();$("pm").textContent="";draw();return true}
$("wav").onchange=e=>{const f=[...e.target.files];e.target.value="";files(f)};$("mic").onclick=record;$("clr").onclick=()=>{if(clear())say("")};
$("stop").onclick=()=>{if(mic)mic.stop();else{cut=true;W.postMessage({type:"abort"});wake?.()}};
addEventListener("dragover",e=>{if([...e.dataTransfer.types].includes("Files")){e.preventDefault();$("drop").classList.add("on")}});addEventListener("dragleave",e=>{if(!e.relatedTarget)$("drop").classList.remove("on")});
addEventListener("drop",e=>{if(!e.dataTransfer.files.length)return;e.preventDefault();$("drop").classList.remove("on");files([...e.dataTransfer.files].filter(f=>/^(audio|video)\//.test(f.type)||/\.(mp3|m4a|wav|ogg|webm|aac|flac|mp4)$/i.test(f.name)))});
addEventListener("beforeunload",e=>{if(busy||!saved)e.preventDefault()});
// ---- 録音フォルダーの見張り。10秒ごとに調べ、大きさが変わらなくなった新しい録音を1件ずつ文字にする ----
{let dir=null,seen=new Set(),size={},on=false,run=false,made=0;const key=(x,f)=>x.path+"|"+f.size,tell=t=>$("wm").textContent=t;
  const show=()=>{$("wat").hidden=!FOLD.can;$("wdir").textContent=dir&&!on?"見張りを再開する":dir?"別のフォルダーにする":"フォルダーを選ぶ";$("woff").hidden=!dir;if(!dir)tell("");else if(!on)tell(`「${dir.name}」の見張りは止まっています。`)};
  const store=()=>FOLD.set("watch",{dir,seen:[...seen].slice(-3000)}).catch(()=>{});
  const scan=async()=>{if(!on||run||!ready)return;run=true;try{const all=await FOLD.list(dir);
      for(const x of all){const f=await x.h.getFile().catch(()=>null);if(!f||!f.size)continue;const k=key(x,f);if(seen.has(k))continue;const still=size[x.path]===f.size&&Date.now()-f.lastModified>8000;size[x.path]=f.size;if(!still)continue;
        if(busy||!saved&&L.length){if(!busy)tell("新しい録音があります。今の文章を保存するか消すと、続きを始めます。");break}
        tell(`「${x.path}」を文字にしています。`);const ok=await files([f],true);if(cut){tell("途中で止めたため、見張りも止めました。");on=false;seen.add(k);await store();$("wdir").textContent="見張りを再開する";return}seen.add(k);delete size[x.path];await store();
        if(ok&&L.length){await FOLD.put(x.dir,f.name.replace(/\.[^.]*$/,"")+"_文字起こし.txt",new Blob(["\ufeff"+toTxt(out(),true)]));saved=true;made++}break}
      if(on&&!busy&&(saved||!L.length))tell(`「${dir.name}」を見張っています。`+(made?`文字にした録音: ${made}件`:""))}
    catch(e){on=false;show();tell("フォルダーを読めなくなりました。選び直してください。")}finally{run=false}};
  $("wdir").onclick=async()=>{try{if(dir&&!on){if(!await FOLD.ok(dir,true))return}else{dir=await showDirectoryPicker({id:"denwa-watch",mode:"readwrite"});seen=new Set();for(const x of await FOLD.list(dir))seen.add(key(x,await x.h.getFile()));made=0;await store()}}catch(e){return}on=true;show();tell(`「${dir.name}」を見張っています。`);scan()};
  $("woff").onclick=()=>{on=false;dir=null;FOLD.set("watch",null).catch(()=>{});show()};
  FOLD.get("watch").then(async w=>{if(w?.dir){dir=w.dir;seen=new Set(w.seen);on=await FOLD.ok(dir)}show();if(on)tell(`「${dir.name}」を見張っています。`)});setInterval(scan,5000)}
// ---- ほかのアプリの「共有」と、ファイルを電話メモで開いたとき ----
let come=[];const arrive=async()=>{if(!ready||busy||!come.length)return;const f=come;come=[];await files(f)};
if(self.launchQueue)launchQueue.setConsumer(async p=>{if(p.files?.length){come.push(...await Promise.all(p.files.map(h=>h.getFile())));if(!ready)say("準備が終わると、受け取った録音を文字にします。");arrive()}});
if(new URLSearchParams(location.search).has("share"))(async()=>{const c=await caches.open(APP.share);for(const k of await c.keys()){const r=await c.match(k);if(r)come.push(new File([await r.blob()],decodeURIComponent(r.headers.get("x-name")||"録音"),{type:r.headers.get("content-type")||""}));await c.delete(k)}history.replaceState(null,"","write.html");if(come.length&&!ready)say("準備が終わると、受け取った録音を文字にします。");arrive()})().catch(()=>warn("共有された録音を受け取れませんでした。"));
// ---- 書き出しと置き換え ----
$("cp").onclick=async()=>{const t=toTxt(out(),$("tm").checked);try{await navigator.clipboard.writeText(t);say("コピーしました。")}catch(e){say("コピーできませんでした。「文章で保存」を使ってください。")}};
$("s1").onclick=()=>save(base()+".txt",toTxt(out(),$("tm").checked),"text/plain");$("s2").onclick=()=>save(base()+".srt",toSrt(out()),"text/plain");$("s3").onclick=()=>save(base()+".csv",toCsv(out()),"text/csv");
$("s4").onclick=()=>{const k=saved;save(FILES[0].name+(/mp4/.test(recBlob.type)?".m4a":".webm"),recBlob);saved=k};
$("sp").value=mem("sp")||$("sp").value;$("sp").onchange=()=>{mem("sp",$("sp").value);draw()};
$("fx").onclick=()=>{const a=$("ff").value,b=$("fr").value;if(!a){say("探す言葉を入れてください。");return}let n=0;const N=L.map(l=>{const p=l.text.split(a);n+=p.length-1;return{...l,text:p.join(b)}});if(n)change(()=>N);say(n?`${n}か所を置き換えました。`:"見つかりませんでした。")};
$("un").onclick=()=>{if(!undo)return;L=undo;undo=null;saved=false;$("pd").replaceChildren();draw();say("元に戻しました。")};
$("ext").onclick=()=>{const nm=names(),t=L.map(l=>(l.who<0?"":(/客|相手|顧客/.test(nm[l.who]||"")?"客: ":"自: "))+l.text).join("\n");if(!saved&&!confirm("通話の画面へ移ると、この画面の文章は消えます。保存していませんが、移りますか?"))return;try{sessionStorage.setItem("cx-hand",t)}catch(e){return}saved=true;location.href="index.html"};
// ---- 推敲と要点(有料プラン予定) ----
const opt=()=>({filler:$("p1").checked,punct:$("p2").checked,style:$("p3").checked,dict:parseDict($("dic").value)});$("dic").value=mem("dict")||"";$("dic").onchange=()=>mem("dict",$("dic").value);
$("pgo").onclick=()=>{const no=needPro("polish");if(no){$("pm").textContent=no;return}const o=opt(),src0=$("p4").checked?joinLines(L):L.map(l=>({...l})),N=src0.map(l=>({...l,old:l.text,text:polish(l.text,o)})),ch=N.filter(l=>l.text!==l.old),gone=N.filter(l=>!l.text).length;
  if(!ch.length&&N.length===L.length){$("pm").textContent="直す所はありませんでした。";$("pd").replaceChildren();return}
  $("pm").textContent=`${ch.length}か所を直す案です。`+(gone?`言いよどみだけの${gone}件は消えます。`:"")+(N.length<L.length?`${L.length}件を${N.length-gone}件にまとめます。`:"");
  const ok=el("button","main","この案に変える"),no2=el("button","","やめる"),r=el("div","row");r.append(ok,no2);ok.onclick=()=>{change(()=>N.filter(l=>l.text).map(({old,...l})=>l));$("pd").replaceChildren();$("pm").textContent="直しました。「元に戻す」で戻せます。"};no2.onclick=()=>{$("pd").replaceChildren();$("pm").textContent=""};
  $("pd").replaceChildren(r,...ch.slice(0,300).map(l=>{const d=el("div","df");d.append(el("span","tm1",clock(l.t)),el("del","",l.old),el("ins","",l.text||"(消える)"));return d}))};
$("pts").onclick=()=>{const no=needPro("polish");if(no){$("pm").textContent=no;return}const P=points(L);if(!P.length){$("pm").textContent="要点になりそうな言葉は見つかりませんでした。";$("pd").replaceChildren();return}
  const c=el("button","","要点をコピー"),r=el("div","row");r.append(c);c.onclick=async()=>{try{await navigator.clipboard.writeText(P.map(([n,x])=>"■ "+n+"\r\n"+x.map(y=>"・"+y.text+"["+clock(y.t)+"]").join("\r\n")).join("\r\n\r\n"));$("pm").textContent="コピーしました。"}catch(e){$("pm").textContent="コピーできませんでした。"}};
  $("pm").textContent="言葉の一致で抜き出しました。遠回しな言い方は拾えません。";$("pd").replaceChildren(r,...P.flatMap(([n,x])=>[el("h3","",n),...x.map(y=>{const b=el("button","pt0",clock(y.t)+" "+y.text);b.onclick=()=>{const e=$("ls").querySelectorAll(".ln")[y.i];e.scrollIntoView({block:"center"});e.classList.add("hit");setTimeout(()=>e.classList.remove("hit"),2500)};return b})]))};
// ---- 始まり ----
const lack=()=>!navigator.storage?.getDirectory||!self.DecompressionStream||!self.OfflineAudioContext||!self.AudioWorkletNode?"このブラウザでは使えません。最新のChrome・Edge・Safariで開いてください。":!self.isSecureContext?"安全な接続(https)で開いてください。":"";
function prep(){$("pb").hidden=true;$("pg").hidden=false;$("pt").textContent="音声認識の準備をしています";W.postMessage(initMsg())}
(async()=>{const x=lack();if(x){$("pt").textContent=x;return}if(await isolate())return;fetch("worklet.js").catch(()=>{}); // 準備の後すぐネットを切っても始められるように、先に保存しておく
  
  try{W=new Worker(js("asr.js"),{type:"module"})}catch(e){$("pt").textContent="音声認識を始められませんでした。";return}
  W.onerror=()=>{$("pt").textContent="音声認識を始められませんでした。ブラウザを最新にしてください。"};
  W.onmessage=e=>{const m=e.data;
    if(m.type==="load"){$("pg").value=m.got/m.all;$("pt").textContent=m.build?"音声認識を組み立てています":`音声認識のデータを受け取っています(${Math.round(m.got/1e6)} / ${Math.round(m.all/1e6)}MB)。最初の1回だけです`}
    else if(m.type==="ready"){mem("ok",1);ready=true;$("prep").hidden=true;$("ctl").hidden=false;draw();arrive()}
    else if(m.type==="at"){at=m.at;wake?.();if(mic)mic.lag=(Date.now()-mic.t0)/1000-m.at;else if(src==="file"){const F=FILES[fromSec],all=F.all||F.sent||1,p=Math.min(1,at/all),s=(Date.now()-F.t1)/1000;$("wp").value=p;say(`${F.tag}文字にしています ${Math.round(p*100)}%${p>.04&&F.all?`(残り 約${clock(s/p*(1-p))})`:""}`)}}
    else if(m.type==="line")add({t:m.line.t,d:m.line.d,who:m.line.who,text:m.line.text,f:fromSec});
    else if(m.type==="scribed"){done?.()}
    else if(m.type==="error"){warn("エラーが起きました: "+m.text);if(ready){cut=true;wake?.();mic?.stop();done?.()}else{$("pt").textContent=m.text;$("pb").textContent="もう一度";$("pb").hidden=false;$("pg").hidden=true;$("pb").onclick=()=>{warn("");prep()}}}};
  if(mem("ok"))prep();else{$("pb").hidden=false;$("pt").textContent="最初に1回だけ、音声認識のデータ(約430MB)を受け取ります。Wi-Fiでの準備をお勧めします。"}
  $("pb").onclick=()=>{navigator.storage?.persist?.().catch(()=>{});prep()};addEventListener("plan",()=>$("pm").textContent="");buttons()})();
