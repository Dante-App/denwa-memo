// 音声認識の係(別スレッド)。音はこの中だけで扱い、どこへも送らない
import*as ort from"./ort/ort.wasm.min.mjs";
import{features}from"./feat.js";import{Calls}from"./calls.js";import{SR,PRE,POST,quietSplit,floorOf,voice,Gate}from"./seg.js";
ort.env.wasm.wasmPaths=new URL("./ort/",import.meta.url).href;ort.env.logLevel="error";
let vad=null,head=null,layer=null,tail=null,plan=null,disk=null,buf=null,weight={},TOK=[],cfg={th:.1,sil:.6,keep:false},rule=null,S=null,kept=null,busyMs=0;
const post=(type,o={})=>postMessage({type,...o}),hex=b=>[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,"0")).join("");
// ---- モデルの準備(一度だけ受け取ってディスクに置き、使うときに少しずつ読む) ----
async function part(base,p,onByte){
  for(let k=0;;k++){let n=0;try{
    const r=await fetch(base+p.f);if(!r.ok)throw new Error("音声認識のデータを受け取れません("+r.status+")");
    const rd=r.body.getReader(),a=new Uint8Array(p.n);for(;;){const{done,value}=await rd.read();if(done)break;if(n+value.length>p.n)throw new Error("音声認識のデータが壊れています");a.set(value,n);n+=value.length;onByte(value.length)}
    if(n!==p.n||hex(await crypto.subtle.digest("SHA-256",a))!==p.h)throw new Error("音声認識のデータが壊れています");return a
  }catch(e){onByte(-n);if(k>=2)throw e;await new Promise(s=>setTimeout(s,1500*(k+1)))}}}
async function unpack(b,write){const rd=new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();for(;;){const{done,value}=await rd.read();if(done)break;write(value)}}
const opened=async(d,n,mode)=>{const f=await d.getFileHandle(n,{create:true});try{return await f.createSyncAccessHandle({mode})}catch(e){if(e.name==="NoModificationAllowedError"||e.name==="InvalidStateError")throw new Error("電話メモが別のタブで開いています。そのタブを閉じてから開き直してください");throw e}};
async function load(threads,place){
  const base=new URL(place||"./model/",import.meta.url).href,root=await navigator.storage.getDirectory(),mark=async()=>{try{return JSON.parse(await(await(await root.getFileHandle("denwa.json")).getFile()).text())}catch(e){return null}};
  let man=null;const have=await mark();try{const r=await fetch(base+"manifest.json",{cache:"no-cache"});if(r.ok)man=await r.json()}catch(e){}man??=have;
  if(!man)throw new Error("音声認識のデータを受け取れません。ネットの接続を確かめてください");
  const dir=await root.getDirectoryHandle("denwa-model",{create:true}),names=new Set(man.files.map(f=>man.version+"-"+f.name));
  if(!have||have.version!==man.version){
    if(self.caches)for(const k of await caches.keys().catch(()=>[]))if(k.startsWith("denwa-model-"))await caches.delete(k); // 前の版の保存先
    for await(const n of dir.keys())if(!names.has(n))await dir.removeEntry(n).catch(()=>{});
    const all=man.files.flatMap(f=>f.parts).reduce((s,p)=>s+p.n,0);let got=0,t=0;const tell=n=>{got+=n;const c=Date.now();if(c-t>200){t=c;post("load",{got,all})}};
    for(const f of man.files){const h=await opened(dir,man.version+"-"+f.name,"readwrite");let at=0;
      try{const done=h.getSize();for(const p of f.parts){ // 途中で切れても、受け取った分の続きから
          if(done>=at+p.u){at+=p.u;tell(p.n);continue}
          h.truncate(at);let w=at;await unpack(await part(base,p,tell),v=>{h.write(v,{at:w});w+=v.length});if(w!==at+p.u)throw new Error("音声認識のデータが壊れています");h.flush();at=w}
        if(at!==f.size)throw new Error("音声認識のデータが足りません")}
      catch(e){if(e.name==="QuotaExceededError")throw new Error("PCの空き容量が足りません。1GB以上空けてください");throw e}finally{h.close()}}
    const m=await(await root.getFileHandle("denwa.json",{create:true})).createWritable();await m.write(JSON.stringify(man));await m.close()}
  post("load",{got:1,all:1,build:true});
  const read=async n=>new Uint8Array(await(await(await dir.getFileHandle(man.version+"-"+n)).getFile()).arrayBuffer()),big=man.files.find(f=>f.name==="layers.bin"),
    open=async n=>ort.InferenceSession.create(await read(n),{executionProviders:["wasm"],enableCpuMemArena:false,enableMemPattern:false});
  disk=await opened(dir,man.version+"-"+big.name,"read-only");
  if(disk.getSize()!==big.size){disk.close();await root.removeEntry("denwa.json").catch(()=>{});throw new Error("音声認識のデータが壊れています。画面を開き直してください")}
  ort.env.wasm.numThreads=self.crossOriginIsolated?threads:1;TOK=new TextDecoder().decode(await read("tokens.txt")).split("\n").map(l=>l.replace(/ \d+$/,""));
  plan=JSON.parse(new TextDecoder().decode(await read("plan.json")));vad=await open("silero_vad.onnx");head=await open("head.onnx");layer=await open("layer.onnx");tail=await open("tail.onnx");
  buf=new Uint8Array(plan.stride);const A={float32:Float32Array,uint8:Uint8Array,int8:Int8Array,int64:BigInt64Array};
  for(const[n,t,d,at,len]of plan.weights)weight[n]=new ort.Tensor(t,new A[t](buf.buffer,at,len/A[t].BYTES_PER_ELEMENT),d);
  post("ready",{threads:ort.env.wasm.numThreads})}
// 24層の重み(約600MB)を全部は載せず、1層ぶん(約25MB)ずつディスクから読んで使い回す
async function infer(f){
  const c=await head.run({audio_signal:new ort.Tensor("float32",f.data,[1,80,f.T]),length:new ort.Tensor("int64",BigInt64Array.of(BigInt(f.T)),[1])});let v=null;
  for(let k=0;k<plan.layers.length;k++){if(disk.read(buf,{at:k*plan.stride})!==plan.stride)throw new Error("音声認識のデータを読めません。画面を開き直してください");
    const fd={...weight};for(const[n,s]of Object.entries(plan.layers[k]))fd[n]=s?c[s]:v;const r=await layer.run(fd);v?.dispose();v=r[plan.out]}
  const r=await tail.run({[plan.tail]:v});v.dispose();for(const n in c)c[n].dispose();return r[plan.logits]}
async function text(x){
  let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));if(pk<.003)return"";const g=Math.min(20,.7/pk),y=new Float32Array(x.length+SR/4);for(let i=0;i<x.length;i++)y[i]=x[i]*g;
  const f=features(y),L=await infer(f),V=L.dims[2],d=L.data;let pr=-1,s="";
  for(let i=0;i<L.dims[1];i++){let m=0;for(let v=1;v<V;v++)if(d[i*V+v]>d[i*V+m])m=v;if(m!==pr&&m!==V-1)s+=TOK[m];pr=m}
  L.dispose();return s.replace(/▁/g," ").replace(/([?？])[。、]+/g,"$1").trim()}
// 2人の声が続く所では、片方の文が抜けることがある。長さの割に文字が少なければ、いちばん静かな所で分けて聞き直し、文字が増えた方を使う
async function full(x,deep){
  const t=await text(x),sec=x.length/SR,len=s=>s.replace(/[\s、。?？]/g,"").length;if(!deep||sec<4||len(t)/sec>=4.5)return t;
  const h=1600,n=Math.floor(x.length/h);let best=1e9,at=0;for(let i=Math.floor(n*.25);i<n*.75-1;i++){let s=0;for(let j=i*h;j<(i+2)*h;j++)s+=x[j]*x[j];if(s<best){best=s;at=(i+1)*h}}
  const a=await full(x.slice(0,at+1600),deep-1),b=await full(x.slice(Math.max(0,at-1600)),deep-1);return len(a)+len(b)>=len(t)*1.2+2?(a+(a&&!/[。?？]$/.test(a)?"、":"")+b):t}
// ---- 1人分の音 ----
class Lane{
  constructor(who){this.who=who;this.chunks=[];this.base=0;this.n=0;this.at=0;this.end=0;this.gate=new Gate();this.h=new Float32Array(128);this.c=new Float32Array(128)}
  push(i16){this.chunks.push(i16);this.n+=i16.length}
  get(a,b){a=Math.max(a,this.base);b=Math.min(b,this.n);const o=new Float32Array(Math.max(0,b-a));let p=this.base;for(const c of this.chunks){if(p+c.length>a&&p<b)for(let i=Math.max(0,a-p);i<c.length&&p+i<b;i++)o[p+i-a]=c[i]/32768;p+=c.length;if(p>=b)break}return o}
  drop(to){while(this.chunks.length&&this.base+this.chunks[0].length<=to)this.base+=this.chunks.shift().length}
  async step(max){ // 声の有無を調べる
    const out=[];for(let k=0;k<max&&this.at+512<=this.n;k++){const x=this.get(this.at,this.at+512);let r;
      if(x.every(v=>Math.abs(v)<2e-4)){r=0}else{const o=await vad.run({x:new ort.Tensor("float32",x,[1,512]),h:new ort.Tensor("float32",this.h,[2,1,64]),c:new ort.Tensor("float32",this.c,[2,1,64])});this.h=o.new_h.data.slice();this.c=o.new_c.data.slice();r=o.prob.data[0]}
      const s=this.gate.push(r,this.at,this.sil?{...cfg,sil:this.sil}:cfg);this.at+=512;if(s)out.push(...this.cut(s))}
    return out}
  cut([s,e]){const z=this.get(s,e),fl=floorOf(this.get(s-20*SR,e)),out=[];
    const sil=this.sil||cfg.sil,post=this.sil?Math.min(POST,sil):POST;for(const[u,w]of quietSplit(z,fl,sil)){const a=Math.max(this.end,s+u-PRE*SR),b=Math.min(this.n,s+w+post*SR);this.end=s+w;out.push({who:this.who,t:(s+u)/SR,d:(w-u)/SR,mix:!!this.sil&&!this.now,x:this.get(a,b)})}return out}
  flush(){const s=this.gate.flush(this.n);return s?this.cut(s):[]}
}
// ---- 待ち受け ----
// 雑音が「うん」などの短い返事に化けると、確認した印が誤って付く。その人のふだんの声よりずっと小さい短い返事は捨てる
const loud=x=>{const n=320,r=[];for(let i=0;i+n<=x.length;i+=n){let s=0;for(let j=0;j<n;j++)s+=x[i+j]**2;r.push(Math.sqrt(s/n))}const T=r.sort((p,q)=>q-p).slice(0,6);return T.length?T.reduce((p,q)=>p+q,0)/T.length:0}; // 大きい所の約0.1秒。短い「はい」も正しく測れる
class Ghost{
  constructor(){this.v={}}
  drop(who,tx,x){const t=tx.replace(/[\s、。,.!?！？ー]/g,"");if(!t)return true;const l=loud(x),h=this.v[who]??=[];
    if(t.length>=5){h.push(l);if(h.length>15)h.shift();return false}
    if(t.length>3||/\d/.test(t)||h.length<1)return false;const m=[...h].sort((p,q)=>p-q)[h.length>>1];return l<m*.4}
}
const line=(q,tx)=>({t:Math.round(q.t*100)/100,d:Math.round(q.d*100)/100,who:q.who,text:tx,...voice(q.x)});
class Session{
  constructor(live,whos,single){this.live=live;this.single=single;this.lanes=whos.map(w=>new Lane(w));this.q=[];this.stop=false;this.lv=[0,0];this.lt=0;this.first={};this.ghost=new Ghost();
    this.calls=new Calls(c=>{if(cfg.keep){this.first[c.id]??=Math.max(0,(c.lines[0].t-1)*SR);if(!c.live)kept={id:c.id,from:this.first[c.id],pcm:this.lanes.map(l=>[l.who,Int16Array.from(l.get(this.first[c.id],l.n),v=>v*32768)])}}post("call",{...c,file:!live,kept:!c.live&&cfg.keep})},rule);this.out=[]}
  feed(a){a.forEach((c,i)=>{if(!this.lanes[i])return;this.lanes[i].push(c);let m=0;for(const v of c)m=Math.max(m,Math.abs(v));this.lv[i]=Math.max(this.lv[i],m/32768)});this.wake?.()}
  async one(q){const c=performance.now(),t0=await(q.mix?full(q.x,2):text(q.x)),t=this.ghost.drop(q.who,t0,q.x)?"":t0;this.took=performance.now()-c;busyMs+=this.took;return t}
  async pump(){ // たまった発言を1つだけ文字にする
    const now=Math.max(...this.lanes.map(l=>l.at))/SR;this.q.sort((a,b)=>a.t-b.t);
    if(this.single){const q=this.q.shift();if(!q)return false;const t=await this.one(q);if(t){const l=line(q,t);if(this.tell)post("line",{line:l});else this.out.push(l)}return true}
    if(!this.calls.active){ // お客様の声が出るまで、自分の声は文字にしない
      const i=this.q.findIndex(q=>q.who==="客");if(i<0){this.q=this.q.filter(q=>now-q.t-q.d<30);return false}
      const q=this.q[i];q.tx??=await this.one(q);if(!q.tx){this.q.splice(i,1);return true}
      this.q=this.q.filter(x=>x.t+x.d>q.t-30)}
    const q=this.q.shift();if(!q)return false;const t=q.tx??await this.one(q);if(t)this.calls.add(line(q,t));return true}
  async run(){
    for(;;){let more=false;const last=this.stop;
      if(this.abort)break;
      for(const l of this.lanes){if(!this.tell||this.q.length<8)this.q.push(...await l.step(200));if(l.at+512<=l.n)more=true}
      if(this.tell&&Date.now()-this.lt>300){this.lt=Date.now();post("at",{at:Math.min(...this.lanes.map(l=>l.at),...this.q.map(q=>q.t*SR))/SR,lv:this.lv,wait:this.q.length});this.lv=[0,0]}
      if(last&&!more)for(const l of this.lanes)this.q.push(...l.flush());
      const did=await this.pump(),now=Math.min(...this.lanes.map(l=>l.at))/SR,talk=this.lanes.some(l=>l.gate.on);
      if(!this.single)this.calls.tick(now,talk||this.q.length>0||more);
      if(this.live&&Date.now()-this.lt>150){this.lt=Date.now();post("level",{lv:this.lv,took:(this.took||0)/1000,active:this.calls.active&&this.calls.c.shown,wait:this.q.length,lag:Math.round((this.lanes[0].n-this.lanes[0].at)/SR)});this.lv=[0,0]}
      const from=this.calls.active&&cfg.keep?(this.first[this.calls.c.id]??Infinity):Infinity;
      for(const l of this.lanes)l.drop(Math.min(from,(l.gate.on?l.gate.a:l.at)-25*SR));
      if(last&&!more&&!did&&!this.q.some(q=>this.calls.active||this.single||q.who==="客"))break;
      if(!more&&!did)await new Promise(r=>{this.wake=r;if(this.stop)r();setTimeout(r,500)})}
    if(!this.single)this.calls.finish()}
}
const fail=e=>{console.error(e);post("error",{text:e.message||String(e)})};
async function offline(chs,single){const s=new Session(false,chs.map(c=>c[0]),single);if(single&&!chs[0][0])s.lanes[0].sil=.4; // 2人の声が1本に入った録音は、短く区切らないと文が抜ける
  chs.forEach(([,p],i)=>s.lanes[i].push(p));s.stop=true;busyMs=0;await s.run();return s}
let work=Promise.resolve();const job=f=>work=work.then(f).catch(fail);
onmessage=e=>{const m=e.data;
  if(m.type==="init")job(()=>load(m.threads,m.model));
  else if(m.type==="cfg"){cfg={...cfg,...m.cfg};if(m.rule){rule=m.rule;S?.calls.rule(rule)}if(!cfg.keep)kept=null}
  else if(m.type==="start")job(async()=>{S=new Session(true,["客","自"]);m.port.onmessage=v=>S?.feed(v.data);post("started");await S.run();S=null;m.port.close();post("stopped")});
  // 録音を文字にする画面: 音を少しずつ受け取り、できた文を1つずつ返す
  else if(m.type==="scribe")job(async()=>{const s=S=new Session(false,m.who,true);s.tell=true;busyMs=0;s.lanes.forEach(l=>{l.sil=.4;l.now=!!m.port}); // マイクのときは、遅れないよう聞き直しをしない
    if(m.port)m.port.onmessage=v=>s.feed(v.data);post("open");await s.run();S=null;m.port?.close();post("scribed",{busy:busyMs/1000,secs:Math.max(...s.lanes.map(l=>l.n))/SR,cut:!!s.abort})});
  else if(m.type==="feed")S?.feed(m.ch);
  else if(m.type==="abort"){if(S){S.abort=true;S.wake?.()}}
  else if(m.type==="stop"){if(S){S.stop=true;S.wake?.()}}
  else if(m.type==="cut")S?.calls.finish();
  else if(m.type==="file")job(async()=>{const one=m.ch.length===1,s=await offline(m.ch,one);if(one)post("call",{id:1,live:false,file:true,lines:s.out.sort((a,b)=>a.t-b.t)});post("filed",{secs:m.ch[0][1].length/SR,busy:busyMs/1000,n:one?+!!s.out.length:s.calls.id})});
  else if(m.type==="redo")job(async()=>{if(!kept){post("redone",{lines:null});return}const o=[];for(const[w,p]of kept.pcm){const s=await offline([[w,p]],true);o.push(...s.out)}o.forEach(l=>l.t=Math.round((l.t+kept.from/SR)*100)/100);post("redone",{id:kept.id,lines:o.sort((a,b)=>a.t-b.t),busy:busyMs/1000})});
};
