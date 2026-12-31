// 無料と有料の区分け。利用キーは署名付きの文字で、このPCの中だけで確かめる(どこへも問い合わせない)
// PLAN_KEY が空の間は販売前で、有料予定の機能も無料で試せる。販売を始めるときに tools/license.mjs で作った公開鍵を入れる
const PLAN_KEY="";
const PRO={form:"項目と確認事項の個別カスタマイズ",polish:"自動の推敲と要点の抜き出し"};
const PLAN={mode:"trial",pro:true,who:"",to:""};
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
async function checkKey(text,pub,today){ // 正しければ{who,to}、だめなら理由の文字
  const m=String(text||"").replace(/\s/g,"").match(/^denwa1\.([\w-]+)\.([\w-]+)$/);if(!m)return"利用キーの形が違います";
  try{const k=await crypto.subtle.importKey("spki",b64(pub),{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
    if(!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},k,b64(m[2]),new TextEncoder().encode("denwa1."+m[1])))return"この利用キーは使えません";
    const j=JSON.parse(new TextDecoder().decode(b64(m[1])));if(!/^\d{4}-\d\d-\d\d$/.test(j.to))return"この利用キーは使えません";
    return j.to<today?"利用キーの期限が切れています("+j.to+"まで)":{who:String(j.who||""),to:j.to}}catch(e){return"この利用キーは使えません"}}
async function loadPlan(){
  const force=APP.env==="test"?mem("force"):null,d=new Date(),day=new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
  if(force==="free"||force==="pro")Object.assign(PLAN,{mode:force,pro:force==="pro",who:"テスト",to:""});
  else if(!PLAN_KEY)Object.assign(PLAN,{mode:"trial",pro:true});
  else{const r=mem("key")?await checkKey(mem("key"),PLAN_KEY,day):"";Object.assign(PLAN,typeof r==="object"?{mode:"pro",pro:true,...r}:{mode:"free",pro:false,why:r})}
  document.querySelectorAll("[data-pro]").forEach(e=>{e.textContent=PLAN.mode==="trial"?"":PLAN.pro?"有料プラン":"有料プランの機能";e.hidden=!e.textContent});return PLAN}
const needPro=k=>PLAN.pro?"":`「${PRO[k]}」は有料プランの機能です。`;
