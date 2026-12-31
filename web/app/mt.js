// 翻訳の計算(Mozillaの翻訳モデル)。語彙表はint8のまま1つだけ持ち、必要な行だけを使う。通信はしない
export class Vocab{ // SentencePiece(unigram)と同じ分け方
  constructor(L){this.p=L;this.m=new Map();this.max=1;let lo=0,hi=-1e9;L.forEach(([s,v,t],i)=>{if(t===2)this.unk=i;if(t===3){if(s==="</s>")this.eos=i;return}if(t===6){(this.by??={})[parseInt(s.slice(3,5),16)]=i;return}if(t!==2){this.m.set(s,i);this.max=Math.max(this.max,s.length);if(t===1){lo=Math.min(lo,v);hi=Math.max(hi,v)}}});this.low=lo-10;this.hi=hi}
  encode(t){
    const s="▁"+t.normalize("NFKC").replace(/[\u0000-\u001f\u007f\u200b-\u200f\ufeff]/g," ").trim().replace(/\s+/g,"▁");if(s==="▁")return[];
    const n=s.length,best=new Float64Array(n+1).fill(-1e18),from=new Int32Array(n+1),id=new Int32Array(n+1);best[0]=0;
    for(let i=0;i<n;i++){if(best[i]<-1e17)continue;const w=s.codePointAt(i)>65535?2:1;let one=false;
      for(let l=1;l<=this.max&&i+l<=n;l++){const k=this.m.get(s.slice(i,i+l));if(k===undefined)continue;if(l===w)one=true;const v=best[i]+(this.p[k][2]===4?l*this.hi-.1:this.p[k][1]);if(v>best[i+l]){best[i+l]=v;from[i+l]=i;id[i+l]=k}}
      if(!one){const v=best[i]+this.low;if(v>best[i+w]){best[i+w]=v;from[i+w]=i;id[i+w]=this.unk}}}
    const o=[];for(let e=n;e>0;e=from[e])if(id[e]!==this.unk||o[o.length-1]!==this.unk)o.push(id[e]);return o.reverse()}
  decode(a){let s="",b=[];const fl=()=>{if(b.length){s+=new TextDecoder().decode(Uint8Array.from(b));b=[]}};for(const i of a){if(this.p[i][2]===6){b.push(parseInt(this.p[i][0].slice(3,5),16));continue}fl();if(i!==this.unk)s+=this.p[i][0]}fl();return s.replace(/▁/g," ").trim()}
}
const D=384,pos=(a,n)=>{const o=new Float32Array(n*D),h=D/2;for(let t=0;t<n;t++)for(let i=0;i<h;i++){const v=(a+t)*Math.exp(-i*Math.log(10000)/(h-1));o[t*D+i]=Math.sin(v);o[t*D+h+i]=Math.cos(v)}return o};
export class Pair{
  static async open(ort,voc,enc,dec){
    const n=new DataView(voc.buffer,voc.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(voc.subarray(4,4+n))),o=new Pair(),at=(k,T)=>{const[a,l]=h.parts[k];return new T(voc.buffer,voc.byteOffset+4+n+a,l/T.BYTES_PER_ELEMENT)};
    o.ort=ort;o.first=h.first;o.V=h.vocab.map(v=>new Vocab(v));o.scale=h.scale;o.emb=h.scale.map((_,i)=>at("emb"+i,Int8Array));o.off=at("off",Uint32Array);o.list=at("list",Uint32Array);o.bias=at("bias",Float32Array);
    const c={executionProviders:["wasm"],enableCpuMemArena:false,enableMemPattern:false};o.enc=await ort.InferenceSession.create(enc,c);o.dec=await ort.InferenceSession.create(dec,c);return o}
  row(e,i,o,at){const E=this.emb[e],s=this.scale[e]*Math.sqrt(D);for(let j=0;j<D;j++)o[at+j]+=E[i*D+j]*s}
  async run(text){ // 1文を訳す
    const src=this.V[0],trg=this.V[this.V.length-1],te=this.emb.length-1,ids=src.encode(text).slice(0,120);if(!ids.length)return"";ids.push(src.eos);
    const T=(d,s)=>new this.ort.Tensor("float32",d,s),x=pos(0,ids.length);ids.forEach((v,i)=>this.row(0,v,x,i*D));const r=await this.enc.run({x:T(x,[ids.length,D])});
    const S=new Set();for(let i=0;i<this.first;i++)S.add(i);for(const v of new Set(ids)){if(te===0)S.add(v);for(let j=this.off[v];j<this.off[v+1];j++)S.add(this.list[j])}
    const C=[...S],E=this.emb[te],q=this.scale[te],out=[];let c=T(new Float32Array(4*D),[4,D]),last=-1;
    while(out.length<ids.length*3+10){const y=pos(out.length,1);if(last>=0)this.row(te,last,y,0);
      const d=await this.dec.run({y:T(y,[1,D]),c,k:r.k,v:r.v}),h=d.h.data;let b=-1e9;for(const w of C){let s=0;const o=w*D;for(let j=0;j<D;j++)s+=h[j]*E[o+j];s=s*q+this.bias[w];if(s>b){b=s;last=w}}
      c.dispose();c=d.c2;d.h.dispose();if(last===trg.eos)break;out.push(last)}
    c.dispose();r.k.dispose();r.v.dispose();return trg.decode(out)}
}
