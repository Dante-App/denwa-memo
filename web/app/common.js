// 2つの画面で共通の部分: テスト環境の印、アプリとして追加、プランの登録
{const q=i=>document.getElementById(i);
if(APP.env==="test"){q("envb").hidden=false;q("envb").textContent="テスト環境 "+APP.v;document.title="[テスト] "+document.title}
let ask=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();ask=e;q("inst").hidden=false});addEventListener("appinstalled",()=>q("inst").hidden=true);
q("inst").onclick=async()=>{if(!ask)return;ask.prompt();await ask.userChoice;ask=null;q("inst").hidden=true};
const show=()=>{const p=PLAN;q("plt").textContent={trial:"今は公開前のため、有料プランに予定している機能も無料で使えます。有料になる機能: "+Object.values(PRO).join("、")+"。",free:"無料プランです。文字起こし、ひな形での項目の取り出し、保存は、無料で使えます。"+(p.why?p.why+"。":""),pro:`有料プランです${p.who?"("+p.who+"様"+(p.to?"、"+p.to+"まで":"")+")":""}。`}[p.mode];q("plk").hidden=!PLAN_KEY;q("plf").hidden=APP.env!=="test"};
const again=async()=>{await loadPlan();show();dispatchEvent(new Event("plan"))};
q("kset").onclick=async()=>{const r=await checkKey(q("key").value,PLAN_KEY,new Date().toISOString().slice(0,10));if(typeof r==="string"){q("km").textContent=r+"。";return}mem("key",q("key").value.trim());q("key").value="";q("km").textContent="登録しました。";again()};
q("kdel").onclick=()=>{mem("key",null);q("km").textContent="この端末から消しました。";again()};
q("plf").querySelectorAll("button").forEach(b=>b.onclick=()=>{mem("force",b.dataset.f||null);again()});again()}
// 動かしてよいプログラムを、決めた名前だけに限る
const TT=self.trustedTypes?.createPolicy("denwa",{createScriptURL:s=>{if(s==="asr.js"||s==="trans.js"||s==="sw.js")return s;throw new TypeError("許可していないプログラムです")}}),js=s=>TT?TT.createScriptURL(s):s;
async function isolate(){ // 音声認識を速くする設定が入るのは、2回目に開いたときから。初回だけ自動で開き直す
  if(!crossOriginIsolated&&navigator.serviceWorker){try{await navigator.serviceWorker.register(js("sw.js"));await navigator.serviceWorker.ready;if(!sessionStorage.getItem("cx-re")){sessionStorage.setItem("cx-re","1");location.reload();return true}}catch(e){}}
  else if(navigator.serviceWorker)navigator.serviceWorker.register(js("sw.js")).catch(()=>{});return false}
const cores=()=>Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1)),initMsg=()=>({type:"init",threads:cores(),model:APP.model});
