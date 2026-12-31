// 音声認識や翻訳のデータを、一度だけ受け取ってこの端末に置く。通信先はこのサイトだけ
const hex=b=>[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,"0")).join("");
async function part(base,p,onByte){ // no-store: ブラウザの一時保存にも同じデータ(約450MB)が残り、二重に場所を取るのを防ぐ
  for(let k=0;;k++){let n=0;try{
    const r=await fetch(base+p.f,{cache:"no-store"});if(!r.ok)throw new Error("データを受け取れません("+r.status+")");
    const rd=r.body.getReader(),a=new Uint8Array(p.n);for(;;){const{done,value}=await rd.read();if(done)break;if(n+value.length>p.n)throw new Error("データが壊れています");a.set(value,n);n+=value.length;onByte(value.length)}
    if(n!==p.n||hex(await crypto.subtle.digest("SHA-256",a))!==p.h)throw new Error("データが壊れています");return a
  }catch(e){onByte(-n);if(k>=2)throw e;await new Promise(s=>setTimeout(s,1500*(k+1)))}}}
async function unpack(b,write){const rd=new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();for(;;){const{done,value}=await rd.read();if(done)break;write(value)}}
export const opened=async(d,n,mode)=>{const f=await d.getFileHandle(n,{create:true});try{return await f.createSyncAccessHandle({mode})}catch(e){if(e.name==="NoModificationAllowedError"||e.name==="InvalidStateError")throw new Error("電話メモが別のタブで開いています。そのタブを閉じてから開き直してください");throw e}};
// base=置き場所のアドレス、box=端末の中の入れ物の名前、file=受け取り済みの印
export async function take(base,box,file,tell){
  const root=await navigator.storage.getDirectory(),mark=async()=>{try{return JSON.parse(await(await(await root.getFileHandle(file)).getFile()).text())}catch(e){return null}};
  let man=null;const have=await mark();try{const r=await fetch(base+"manifest.json",{cache:"no-cache"});if(r.ok)man=await r.json()}catch(e){}man??=have;
  if(!man)throw new Error("データを受け取れません。ネットの接続を確かめてください");
  const dir=await root.getDirectoryHandle(box,{create:true}),names=new Set(man.files.map(f=>man.version+"-"+f.name));
  if(!have||have.version!==man.version){
    for await(const n of dir.keys())if(!names.has(n))await dir.removeEntry(n).catch(()=>{});
    const all=man.files.flatMap(f=>f.parts).reduce((s,p)=>s+p.n,0);let got=0,t=0;const say=n=>{got+=n;const c=Date.now();if(c-t>200){t=c;tell(got,all)}};
    for(const f of man.files){const h=await opened(dir,man.version+"-"+f.name,"readwrite");let at=0;
      try{const done=h.getSize();for(const p of f.parts){ // 途中で切れても、受け取った分の続きから
          if(done>=at+p.u){at+=p.u;say(p.n);continue}
          h.truncate(at);let w=at;await unpack(await part(base,p,say),v=>{h.write(v,{at:w});w+=v.length});if(w!==at+p.u)throw new Error("データが壊れています");h.flush();at=w}
        if(at!==f.size)throw new Error("データが足りません")}
      catch(e){if(e.name==="QuotaExceededError")throw new Error("端末の空き容量が足りません。1GB以上空けてください");throw e}finally{h.close()}}
    const m=await(await root.getFileHandle(file,{create:true})).createWritable();await m.write(JSON.stringify(man));await m.close()}
  return{read:async n=>new Uint8Array(await(await(await dir.getFileHandle(man.version+"-"+n)).getFile()).arrayBuffer()),
    async big(n){const h=await opened(dir,man.version+"-"+n,"read-only");if(h.getSize()!==man.files.find(f=>f.name===n).size){h.close();await root.removeEntry(file).catch(()=>{});throw new Error("データが壊れています。画面を開き直してください")}return h}}}
