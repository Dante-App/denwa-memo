// 使う人が選んだフォルダーを覚え、録音や文章を置いたり、新しい録音を見つけたりする
const FOLD={can:!!self.showDirectoryPicker,
  db(){return new Promise((ok,ng)=>{const r=indexedDB.open(APP.env==="test"?"cxt-folder":"cx-folder",1);r.onupgradeneeded=()=>r.result.createObjectStore("k");r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error)})},
  async run(mode,f){const d=await this.db();try{return await new Promise((ok,ng)=>{const r=f(d.transaction("k",mode).objectStore("k"));r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error)})}finally{d.close()}},
  get(k){return this.run("readonly",s=>s.get(k)).catch(()=>null)},set(k,v){return this.run("readwrite",s=>v==null?s.delete(k):s.put(v,k))},
  async ok(h,ask){if(!h)return false;const o={mode:"readwrite"};try{return(await h.queryPermission(o))==="granted"||!!ask&&(await h.requestPermission(o))==="granted"}catch(e){return false}},
  async put(h,name,blob){let n=name,i=1;for(;;){try{await h.getFileHandle(n);n=name.replace(/(\.[^.]*)$/,`(${++i})$1`)}catch(e){if(e.name!=="NotFoundError")throw e;break}}const w=await(await h.getFileHandle(n,{create:true})).createWritable();await w.write(blob);await w.close();return n},
  // 録音らしいファイルを2段下まで探す。会議アプリは会議ごとのフォルダーに音と動画の両方を置くので、音があれば動画は数えない
  async list(h,deep=2,path=""){const o=[],sub=[];for await(const[n,x]of h.entries()){if(n[0]===".")continue;if(x.kind==="directory"){if(deep)sub.push([n,x])}else if(/\.(mp3|m4a|wav|ogg|webm|aac|flac|mp4|amr|3gp)$/i.test(n))o.push({path:path+n,dir:h,h:x})}
    const a=o.filter(x=>!/\.(mp4|webm|3gp)$/i.test(x.path)),r=path&&a.length?a:o;for(const[n,x]of sub)r.push(...await this.list(x,deep-1,path+n+"/").catch(()=>[]));return r}};
