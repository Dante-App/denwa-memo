// 翻訳の係(別スレッド)。文字はこの中だけで扱い、どこへも送らない
import*as ort from"./ort/ort.wasm.min.mjs";import{Pair}from"./mt.js";import{take}from"./store.js";
ort.env.wasm.wasmPaths=new URL("./ort/",import.meta.url).href;ort.env.logLevel="error";
self.mid=t=>t.replace(/(?:JPY|¥)\s?([\d,]*\d)/g,"$1 yen").replace(/(\d)\s?yen\b/g,"$1 yen").replace(/yen yen/g,"yen").replace(/\b(\d) ?pm\b/g,"$1 p.m.").replace(/\b(\d+) ?am\b/g,"$1 a.m."); // phrase.js の mid と同じ
const P={},D={};let work=Promise.resolve();const post=(type,o={})=>postMessage({type,...o});
async function open(base,lang,keep){ // 日本語と英語の組、中国語・韓国語なら英語との組も用意する。使わない言葉は閉じる
  const G=lang==="en"?["ja"]:["ja",lang];for(const k in P)if(!k.split("-").some(x=>x!=="en"&&G.includes(x))){for(const s of[P[k].enc,P[k].dec])await s.release();delete P[k]}
  for(const g of G){D[g]??=await take(base+g+"/","denwa-multi-"+g,"denwa-multi-"+g+".json",(got,all)=>post("load",{got,all}));for(const k of[g+"-en","en-"+g])P[k]??=await Pair.open(ort,await D[g].read(k+".voc.bin"),await D[g].read(k+".enc.onnx"),await D[g].read(k+".dec.onnx"))}
  post("ready",{lang})}
const go=async(t,from,to)=>from===to?t:from==="en"||to==="en"?P[from+"-"+to].run(t):P["en-"+to].run(self.mid(await P[from+"-en"].run(t)));
onmessage=e=>{const m=e.data;work=work.then(async()=>{
  if(m.type==="open"){ort.env.wasm.numThreads=self.crossOriginIsolated?m.threads:1;await open(new URL(m.base,import.meta.url).href,m.lang)}
  else if(m.type==="tr"){const o=[];for(const s of m.parts)o.push(s.done||await go(s.text,m.from,m.to));post("tr",{id:m.id,parts:o})}
}).catch(x=>{console.error(x);post("error",{id:m.id,text:x.message||String(x)})})};
