"use strict";
const SAMPLES=[["標準(復唱あり・会社負担)",`自: お電話ありがとうございます。みほん引越センターの佐藤と申します。
客: あ、引っ越しの見積もりをお願いしたいんですけど。高橋健太と申します。
自: 高橋健太様ですね。お電話番号をお願いします。
客: 090の1234の5678です。
自: 090-1234-5678ですね。
客: はい。
自: 今のご住所をお願いします。
客: 神奈川県横浜市港北区日吉三丁目2の5、サンハイツ201です。
自: 神奈川県横浜市港北区日吉3丁目2-5、サンハイツ201ですね。
客: はい、そうです。
自: お引っ越し先はどちらですか。
客: 大阪府吹田市江坂町1丁目10の8です。
自: 大阪府吹田市江坂町1丁目10-8ですね。
客: はい。
自: ご希望のお日にちは。
客: 3月20日の土曜日で、午前中がいいです。
自: 3月20日の土曜日、午前中ですね。
客: はい、お願いします。
自: 費用は自己負担ですか、会社負担ですか。
客: 会社が出してくれます。
自: 会社負担ですね。
客: はい。
自: 何名様のお引っ越しですか。
客: 夫婦と子ども1人です。
自: エアコンの取り外しはございますか。
客: はい、2台あります。`],
["言い直し・移動中(途切れあり)",`自: お電話ありがとうございます。
客: えっと、転勤で東京から福岡に引っ越すんですけど。
自: お名前をお願いいたします。
客: 渡辺です。
自: 渡辺様ですね。
客: はい。
自: お電話番号は。
客: 080
自: はい。
客: 1111
自: はい。
客: 2222です。
自: ご希望日はお決まりですか。
客: 2月の20日、あ、すみません、20日じゃなくて21日の土曜日です。
自: 今のお住まいの住所をお願いします。
客: 世田谷区
自: はい。
客: 三軒茶屋1の2の3です。
自: お見積もりに伺う日ですが、1月10日の14時はいかがですか。
客: はい、大丈夫です。
自: 費用は自己負担でしょうか。
客: いえ、会社から上限20万までは出ます。
客: エアコンはないです。`],
["話者の区別なし",`山本といいます。来月の15日に千葉県船橋市本町2丁目3-4から埼玉県川口市栄町1-5-6へ引っ越します。電話番号は048-000-1234です。費用は自分で払います。1人暮らしです。照明の取り付けをお願いします。`]];
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
// 取り出す項目。SHOW=画面に出す順の [記号, 名前]、OWN=自分で作った項目
let FORMT=mem("form")||FORMS["引っ越し"],SHOW,OWN,HIDE;
const useForm=t=>{const f=parseForm(t);if(f.bad.length)return f.bad;FORMT=t;SHOW=f.show;OWN=f.own;HIDE=new Set(f.own.filter(o=>o.hide).map(o=>o.k));return null};
if(useForm(FORMT))useForm(FORMS["引っ越し"]);
const pull=(t,b)=>{const x=extract(t,b,OWN);for(const[k,l]of SHOW)x.res[k].label=l;return x};
let R=null,cur=0,LK={},CALLS=[],V=null;const inputs={}; // LK=人が直した・確認した値、V=表示中の通話
const opt=()=>({tel:$("pf").value,date:$("df").value});
SAMPLES.forEach((s,i)=>{const o=el("option","",s[0]);o.value=i;$("sample").append(o)});
{const n=new Date();$("base").value=iso(n)}
for(const k of["pf","df"]){try{const v=localStorage.getItem("cx-"+k);if(v)$(k).value=v}catch(e){}
  let was=$(k).value;$(k).onchange=()=>{try{localStorage.setItem("cx-"+k,$(k).value)}catch(e){}
    const now=opt(),old={...now,[k==="pf"?"tel":"date"]:was};was=$(k).value;
    if(R)for(const f of k==="pf"?["tel"]:["date","vdate"])if(inputs[f]&&inputs[f].value===fmt(f,R.res[f].value,old)){inputs[f].value=fmt(f,R.res[f].value,now);if(LK[f])LK[f].v=inputs[f].value}}}
async function copy(t){
  try{await navigator.clipboard.writeText(t);return true}catch(e){
    const a=el("textarea");a.value=t;a.style.position="fixed";a.style.opacity=0;document.body.append(a);a.select();let ok=false;try{ok=document.execCommand("copy")}catch(e){}a.remove();return ok}}
const say=t=>$("msg").textContent=t;
function mark(){document.querySelectorAll(".f").forEach(e=>e.classList.remove("next"));const k=nextKey();if(k)$("f-"+k).classList.add("next");$("next").textContent=k?`次をコピー: ${R.res[k].label}`:"最初の項目に戻る"}
function nextKey(){if(!R)return null;for(let i=cur;i<SHOW.length;i++)if(inputs[SHOW[i][0]].value.trim())return SHOW[i][0];return null}
async function copyF(k){const v=inputs[k].value.trim();if(!v){say("この項目は空です");return}
  const ok=await copy(v);say(ok?`${V?whoOf(V)+"の":""}「${R.res[k].label}」をコピーしました${R.res[k].status==="warn"?"(要確認の項目です)":""}`:"コピーできませんでした。欄を選んで Ctrl+C を押してください");
  if(ok){cur=SHOW.findIndex(f=>f[0]===k)+1;mark()}}
function show(i){document.querySelectorAll(".u.hit").forEach(e=>e.classList.remove("hit"));const e=$("u"+i);if(e){e.classList.add("hit");e.scrollIntoView({block:"nearest"})}}
// ---- 電卓の画面とキー入力 ----
let ce="",cdone=false,price="";const comma=s=>s.replace(/\d+(\.\d*)?/g,m=>{const[a,b]=m.split(".");return a.replace(/\B(?=(\d{3})+$)/g,",")+(b===undefined?"":"."+b)}),pretty=s=>comma(s).replace(/\*/g,"×").replace(/\//g,"÷").replace(/-/g,"−");
const plain=v=>String(Math.abs(v)<1e21?v:v.toExponential(6));
function cval(){try{return{v:calc(ce.replace(/[-+*/.]+$/,""))}}catch(e){return{e:e&&e.message||"式を確かめてください"}}}
function cdraw(){const r=cval();$("ex").textContent=cdone?"":pretty(ce);$("rv").textContent=r.e?r.e:pretty(plain(r.v));$("rv").style.fontSize=r.e?"15px":""}
function tape(l,v){const b=el("button","",l+" = "+pretty(plain(v)));b.title="この結果を使う";b.onclick=()=>{const add=/[-+*/]$/.test(ce);ce=add?ce+(v<0?"":plain(v)):plain(v);cdone=!add;cdraw()};$("tape").append(b);while($("tape").children.length>50)$("tape").firstChild.remove();$("tape").scrollTop=1e6}
function ckey(k){
  if(/^[0-9.]$/.test(k)||k==="00"||k==="000"){if(cdone){ce="";cdone=false}
    const n=ce.match(/[\d.]*$/)[0];if(ce.endsWith("%"))return;if(k==="."&&n.includes("."))return;if(n.length+k.length>13)return;if(/^0+$/.test(k)&&(n===""||n==="0")){if(n==="")ce+="0"}else ce=(n==="0"&&k!=="."?ce.slice(0,-1):ce)+(k==="."&&!n?"0.":k)}
  else if("+-*/".includes(k)){cdone=false;if(!ce){if(k!=="-")ce="0"}ce=ce.replace(/[-+*/.]+$/,"");ce+=k}
  else if(k==="%"){if(/\d$/.test(ce)){cdone=false;ce+="%"}}
  else if(k==="="){const r=cval();if(!r.e&&ce&&!cdone){if(/[-+*/%]/.test(ce.slice(1)))tape(pretty(ce.replace(/[-+*/.]+$/,"")),r.v);ce=plain(r.v);cdone=true}}
  else if(k==="BS"){if(cdone){ce="";cdone=false}else ce=ce.slice(0,-1)}
  else if(k==="C"){ce="";cdone=false}
  else if(k==="CE"){if(cdone){ce="";cdone=false}else ce=ce.replace(/[\d.%]+$/,"")}
  else if(k==="税込"||k==="税抜"){const r=cval();if(r.e||!ce)return;const v=k==="税込"?taxIn(r.v):taxOut(r.v);tape(pretty(/[-+*/%]/.test(ce.slice(1))?plain(r.v):ce)+" "+k,v);ce=plain(v);cdone=true}
  cdraw();
}
for(const[t,k,c]of[["C","C","op"],["CE","CE","op"],["⌫","BS","op"],["÷","/","op"],["7","7"],["8","8"],["9","9"],["×","*","op"],["4","4"],["5","5"],["6","6"],["−","-","op"],["1","1"],["2","2"],["3","3"],["+","+","op"],["0","0"],["000","000","t"],[".","."],["=","=","op"],["%","%","op"],["税込","税込","op t"],["税抜","税抜","op t w2"]]){const b=el("button",c||"",t);b.dataset.k=k;if(k==="BS")b.setAttribute("aria-label","1文字消す");b.onclick=()=>ckey(k);$("keys").append(b)}
const typing=()=>{const a=document.activeElement;return a&&(a.tagName==="TEXTAREA"||a.tagName==="INPUT"&&!/checkbox|file|range/.test(a.type))&&!a.readOnly&&!a.disabled};
function cmode(){const t=typing();$("calc").classList.toggle("off",t);$("ck").textContent=t?"入力欄を編集中です(Escで電卓に戻る)":"キーボードの数字は電卓に入ります"}
addEventListener("focusin",cmode);addEventListener("focusout",()=>setTimeout(cmode));cmode();cdraw();
// マウスで押したボタンに残ると、Enterで録音停止などが動いてしまうため外す
addEventListener("click",e=>{const b=e.target.closest("button,summary,input[type=checkbox],input[type=range]");if(b&&e.detail>0)b.blur()});
addEventListener("change",e=>{if(e.target.tagName==="SELECT"||e.target.type==="file")e.target.blur()});
addEventListener("keydown",e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(typing()){if(e.key==="Escape"&&!e.isComposing)document.activeElement.blur();return}
  const a=document.activeElement,onBtn=a&&/^(BUTTON|SELECT|A|SUMMARY)$/.test(a.tagName)||a&&/checkbox|file/.test(a.type||"");
  let k=e.key.normalize("NFKC");if((k==="Process"||k==="Unidentified")&&!e.shiftKey){const m=e.code.match(/^(?:Digit|Numpad)(\d)$/);k=m?m[1]:({NumpadAdd:"+",NumpadSubtract:"-",NumpadMultiply:"*",NumpadDivide:"/",NumpadDecimal:".",NumpadEnter:"Enter"})[e.code]||k}
  if(k==="Enter"&&onBtn&&e.code!=="NumpadEnter")return;
  const m={Enter:"=","=":"=",Backspace:"BS",Escape:"C",Delete:"CE","×":"*","÷":"/"}[k]||(/^[0-9.+*/%-]$/.test(k)?k:null);
  if(m){e.preventDefault();if(!(e.repeat&&m==="="))ckey(m)}
});
$("cpCalc").onclick=async()=>{const r=cval();if(r.e){say(r.e);return}say(await copy(plain(r.v))?"計算結果 "+pretty(plain(r.v))+" をコピーしました":"コピーできませんでした")};
$("toPrice").onclick=()=>{const r=cval();if(r.e||!ce){say(r.e||"先に計算してください");return}ckey("=");price=plain(r.v);
  if(R&&inputs.price){inputs.price.value=price;LK.price={v:price,s:"ok"};setTag("price","ok");mark();say("見積金額に "+pretty(price)+" 円を入れました")}else say("見積金額 "+pretty(price)+" 円を控えました。"+(SHOW.some(f=>f[0]==="price")?"抽出すると項目に入ります":"見積金額の項目は、今の設定にありません"))};
// ---- 会話の整理・採点の表示 ----
let CFGT=mem("cfg")||PRESETS["引っ越し"],CFG=parseCfg(CFGT,SHOW),SEG=null,AN=null,MET=null,man={},MODEL=mem("model"),GOAL=mem("goal")||{...TARGET};
const goal=()=>MODEL?modelTarget(MODEL.m):GOAL,ms=s=>s>=60?Math.floor(s/60)+"分"+Math.round(s%60)+"秒":Math.round(s)+"秒";
function talk(us,an){const tag={};an.want.forEach(x=>tag[x.i]="要望");an.ask.forEach(x=>tag[x.i]="質問");an.promise.forEach(x=>tag[x.i]="約束");
  $("talk").replaceChildren(...us.map(u=>{const d=el("div","u "+(u.who==="c"?"c":""));d.id="u"+u.i;const s=el("span","",u.raw);if(V&&V.marks&&V.marks[u.i])s.append(el("em","",V.marks[u.i]));if(V&&u.i){const c=el("button","cutb","ここから次の通話");c.onclick=()=>splitAt(u.i);s.append(c)}if(tag[u.i])s.append(el("em","",tag[u.i]));d.append(el("b","",{c:"お客様",o:"自分","?":"―"}[u.who]),s);return d}))}
function todo(an){
  for(const x of[...an.tell,...an.confirm])if(man[x.label]!==undefined){x.ok=man[x.label];x.half=false}
  const row=(tx,cls,label,i,fn,say)=>{const d=el("div","td"+(cls==="ok"?" done":""));let t;if(fn){t=el("button","tag "+cls,label);t.title="押すと切り替わります";t.onclick=fn}else t=el("span","tag "+cls,label);const b=el(i==null?"span":"button","",tx);if(i!=null)b.onclick=()=>show(i);d.append(t,b);if(say&&cls!=="ok")d.append(el("small","",say));return d};
  const flip=x=>()=>{man[x.label]=!x.ok;x.ok=!x.ok;x.half=false;todo(an);if(MET)drawScore()};
  const box=(h,rows,empty)=>{const d=el("div");d.append(el("h3","",h),...(rows.length?rows:[el("p","hint",empty)]));return d};
  const top=box("お客様の要望と質問",[...an.want.map(x=>row(x.text,"none","要望",x.i)),...an.ask.map(x=>row(x.text,x.state==="ok"?"ok":"warn",{ok:"回答あり",hold:"折り返し",none:"未回答"}[x.state],x.i))],"まだありません");
  const two=el("div","two"),st=x=>x.ok?["ok","済み"]:x.half?["warn","要確認"]:["none","まだ"];
  const so=a=>[...a].sort((x,y)=>(x.ok?2:x.half?1:0)-(y.ok?2:y.half?1:0));
  two.append(box("伝えること",so(an.tell).map(x=>row(x.label,...st(x),x.i,flip(x),x.say)),"ありません"),box("確認すること",so(an.confirm).map(x=>row(x.label,...st(x),x.i,flip(x),x.say)),"ありません"));
  const a=[top,two];if(an.promise.length)a.push(box("自分が約束したこと",an.promise.map(x=>row(x.text,"warn","対応",x.i)),""));$("td").replaceChildren(...a);
}
function drawScore(){
  if(!SEG||!SEG.length||!R){$("score").hidden=$("feel").hidden=true;return}
  MET=metrics(SEG,R.us);const s=score(MET,R.us,R.res,AN,goal());$("score").hidden=false;
  const t=$("tot");t.replaceChildren();if(s.total==null)t.append("短すぎるため採点できません");else t.append(el("b","",s.total),"点(100点満点)");
  $("items").replaceChildren(...s.items.map(x=>{const d=el("div","si"),b=el("span","bar"),i=el("i");i.style.width=(x.s||0)+"%";b.append(i);d.append(el("span","",x.n),el("strong","",x.s==null?"―":x.s),b,el("span","goal",x.s==null?"測れませんでした":x.shown+(x.goal?`(目標 ${x.goal})`:"")));if(x.s!=null&&x.s<90&&x.tip)d.append(el("span","tip",x.tip));return d}));
  $("mi").textContent=MODEL?`お手本(${MODEL.d}に登録)の速さ・抑揚・間・割合を目標にしています。`:"上手な人の通話を文字起こしし、お手本に登録すると、その話し方が目標になります。";$("noModel").disabled=!MODEL;
  const mx=Math.max(...(MET.topic||[]).map(x=>x[1]),1);$("times").replaceChildren(...(MET.topic||[]).map(([n,v])=>{const d=el("div","tm"),w=el("span"),i=el("i");i.style.width=v/mx*100+"%";w.append(i);d.append(el("span","",n),w,el("span","",ms(v)));return d}),el("p","hint",`通話 ${ms(MET.total)}${MET.rep?`、うち復唱と返事 ${ms(MET.rep)}`:""}${MET.cspeed?`。お客様の速さ ${Math.round(MET.cspeed)}文字/分`:""}`));
  hist();drawFeel();return s;
}
function drawFeel(){ // 印象の目安。点数も内容も保存しない
  const f=mem("feel")===false?null:feel(SEG,R.us,MET,AN,goal());$("feel").hidden=!f;if(!f)return;
  const t=$("ft1");t.replaceChildren();if(f.total==null)t.append("短すぎるため、印象を推定できません");else t.append(el("b","",f.total),"点(100点満点)");$("ftx").textContent=f.text;
  $("fax").replaceChildren(...[...f.axes,{n:"お客様の反応",s:f.react,why:f.react==null?"気持ちが分かる言葉はありませんでした":"言葉から見た反応。60が中間です"}].map(x=>{const d=el("div","si"),b=el("span","bar"),i=el("i");i.style.width=(x.s||0)+"%";b.append(i);d.append(el("span","",x.n),el("strong","",x.s??"―"),b,el("span","goal",x.why));if(x.tip)d.append(el("span","tip",x.tip));return d}));
  const T0=SEG[0].t,cut=s=>s.length>46?s.slice(0,45)+"…":s;
  $("fev").replaceChildren(...(f.ev.length?f.ev.map(x=>{const d=el("div","fe"),b=el("button","",mmss(x.t-T0)+"「"+cut(R.us[x.i].raw)+"」");b.onclick=()=>show(x.i);
    d.append(el("span","tag "+(x.v>0?"ok":x.v<0?"warn":"none"),{不満:"不満かも",不安:"不安かも",安心:"安心・満足",お礼:"お礼",声:"声が強くなった"}[x.kind])," ",b);
    const n=[x.strong&&x.kind!=="声"?"声も、ふだんより高く大きくなっています":"",x.kind==="声"?"言葉からは理由が分かりません。喜びや急ぎ、周囲の音のこともあります":"",x.care===true?"この後、受け止めています":x.care===false?"この後、受け止める言葉がありません":""].filter(Boolean).join("。");
    if(x.q!=null){const p=el("button","pr","直前の自分:「"+cut(R.us[x.q].raw)+"」");p.onclick=()=>show(x.q);d.append(p)}if(n)d.append(el("span","pr",n+"。"));return d}):[el("p","hint","気持ちがはっきり分かる言葉や、声の大きな変化はありませんでした。")]))}
// ---- アイデア。この画面からは送信せず、受付フォームに書き写して開くだけ。送るのは本人 ----
{const F=ideaUrl(IDEA_FORM,{k:"",p:"",x:"",v:""})!=null,all=()=>mem("idea")||[],D=$("idea");
  $("is").textContent=F?"受付フォームを開く":"アイデアを保存する";$("in").textContent=F?"内容が入ったGoogleフォームが別のタブで開きます。確かめて「送信」を押すと届きます。":"このPCに保存します。まとめてファイルにして、担当者に渡してください。";
  const draw=()=>{const a=all();$("il").hidden=!a.length;$("il").firstChild.textContent=`このPCで書いたアイデア(${a.length}件)`;$("io").replaceChildren(...a.map(x=>el("p","",`${x.d} ${x.k}${x.p?" / "+x.p:""}\n${x.x}`)))};
  $("ib").onclick=()=>{$("im").textContent="";draw();D.showModal();$("ix").focus()};$("ic").onclick=()=>D.close();
  $("is").onclick=()=>{const x={d:iso(new Date()),k:$("ik").value,p:$("ip").value,x:$("ix").value.trim(),v:APP.v};if(!x.x){$("im").textContent="内容を書いてください。";return}
    const bad=ideaCheck(x.x,["name","kana","tel","from","to","company"].map(k=>inputs[k]?.value||""));if(bad.length){$("im").textContent=bad.join("、")+"が入っているようです。消してから進めてください。";return}
    mem("idea",[x,...all()].slice(0,100));$("ix").value="";draw();
    if(F)open(ideaUrl(IDEA_FORM,x),"_blank","noopener");$("im").textContent=F?"別のタブで「送信」を押してください。":"保存しました。"};
  $("if").onclick=()=>{const a=el("a"),q=s=>'"'+(/^[=+\-@]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"',u=URL.createObjectURL(new Blob(["\ufeff"+["日付,種類,画面の場所,内容,版",...all().map(x=>[x.d,x.k,x.p,x.x,x.v].map(q).join(","))].join("\r\n")],{type:"text/csv"}));a.href=u;a.download="電話メモ_アイデア.csv";a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)};
  let sure=0;$("iw").onclick=()=>{if(Date.now()-sure>4000){sure=Date.now();$("iw").textContent="もう一度押すと消えます";setTimeout(()=>$("iw").textContent="この一覧を消す",4000);return}mem("idea",null);sure=0;draw()}}
const mmss=s=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
$("fon").checked=mem("feel")!==false;$("fon").onchange=()=>{mem("feel",$("fon").checked?null:false);if(R&&SEG)drawScore()};
function hist(){const h=mem("scores")||[];$("hist").textContent=h.length?h.slice(-10).map(x=>x.s).join(" → ")+(h.length>1?`(平均 ${Math.round(h.reduce((a,x)=>a+x.s,0)/h.length)}点、${h.length}回)`:""):"まだありません";$("noHist").disabled=!h.length}
$("asModel").onclick=()=>{if(MET.speed==null&&MET.sd==null){$("mi").textContent="短すぎるため、お手本にできません。";return}const{speed,sd,share,gap}=MET;MODEL={d:iso(new Date()),m:{speed,sd,share,gap}};mem("model",MODEL);drawScore();goals()};
$("noModel").onclick=()=>{MODEL=null;mem("model",null);drawScore();goals()};$("noHist").onclick=()=>{mem("scores",null);hist()};
function goals(){const g=goal();$("tg").replaceChildren(...[["lo","速さの下限(文字/分)",10],["hi","速さの上限(文字/分)",10],["slo","話す割合の下限(%)",5],["shi","話す割合の上限(%)",5],["sd","抑揚",.1],["gap","返事までの秒数",.1]].map(([k,l,s])=>{const b=el("label","",l),i=el("input");i.type="number";i.step=s;i.min=0;i.value=Math.round(g[k]*10)/10;i.disabled=!!MODEL;i.onchange=()=>{const v=parseFloat(i.value),n={...GOAL,[k]:v};if(!(v>0)||n.lo>=n.hi||n.slo>=n.shi||n.sd<=.4){i.value=GOAL[k];return}GOAL=n;mem("goal",n);drawScore()};b.append(i);return b}),...(MODEL?[el("p","hint","お手本の登録中は変更できません。")]:[]))}
$("tgr").onclick=()=>{GOAL={...TARGET};mem("goal",null);goals();drawScore()};goals();
// 確認すること・伝えることの編集。1行ずつ直せるようにし、中身は #cfg の文字に写す
const cfgRows=t=>t.split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&l[0]!=="#").map(l=>{const f=l.normalize("NFKC").split("|").map(x=>x.trim());return{k:f[0],a:f[1]||"",on:f[2]||"",ok:f[3]||"",say:f[4]||""}}),
  rowText=r=>(r.k==="必須"?[r.k,r.a]:[r.k,r.a,r.on,r.ok,r.say]).map(x=>x.replace(/\|/g,"/").trim()).join("|").replace(/\|+$/,""),STDROW=new Set([...Object.values(PRESETS),...Object.values(SETS)].flatMap(t=>cfgRows(t).map(rowText)));
let CR=[];const chkDirty=()=>{$("cfg").value=CR.map(rowText).join("\n");$("cfgm").textContent="変更は、まだ反映していません。"};
function chkDraw(){const inp=(r,k,l,ph)=>{const i=el("input");i.value=r[k];i.placeholder=ph;i.setAttribute("aria-label",l);i.oninput=()=>{r[k]=i.value;chkDirty()};return i},hd=el("div","fr fh");for(const t of["","種類","表示する文","出す場面","済みの言葉","言い方の例"])hd.append(el("span","",t));
  $("ct").replaceChildren(hd,...CR.map((r,i)=>{const d=el("div","fr"),mv=el("span","mv");for(const[t,a,f,off]of[["↑","上へ",()=>CR.splice(i-1,0,CR.splice(i,1)[0]),!i],["↓","下へ",()=>CR.splice(i+1,0,CR.splice(i,1)[0]),i===CR.length-1],["×","消す",()=>CR.splice(i,1)]]){const b=el("button","",t);b.disabled=!!off;b.setAttribute("aria-label",(r.a||"新しい行")+"を"+a);b.onclick=()=>{f();chkDraw();chkDirty()};mv.append(b)}
    const s=el("select");s.setAttribute("aria-label","種類");for(const k of["確認","伝える","必須"])s.append(el("option","",k));s.value=r.k;s.onchange=()=>{r.k=s.value;chkDraw();chkDirty()};d.append(mv,s);
    if(r.k==="必須"){const x=inp(r,"a","必ず聞く項目","例: 氏名、電話番号");x.className="wide";d.append(x)}else d.append(inp(r,"a","表示する文","例: 保証書の有無"),inp(r,"on","出す場面","空なら毎回"),inp(r,"ok","済みの言葉","例: 保証書、保証期間"),inp(r,"say","言い方の例","なくてもかまいません"));return d}));
  for(const b of $("sets").children)b.disabled=cfgRows(SETS[b.textContent]).filter(r=>r.k!=="必須").every(r=>CR.some(c=>c.k===r.k&&c.a===r.a))}
function chkLoad(t){CR=cfgRows(t);$("cfg").value=t;chkDraw()}
for(const n in PRESETS)$("preset").append(el("option","",n));for(const n in SETS){const b=el("button","",n);b.onclick=()=>{for(const r of cfgRows(SETS[n])){if(r.k==="必須"?!CR.some(c=>c.k==="必須"):!CR.some(c=>c.k===r.k&&c.a===r.a))CR.push(r)}chkDraw();chkDirty()};$("sets").append(b)}
$("ca").onclick=()=>{CR.push({k:"確認",a:"",on:"",ok:"",say:""});chkDraw();chkDirty();$("ct").lastElementChild.querySelector("input").focus()};chkLoad(CFGT);
$("preset").onchange=()=>{if($("preset").value){chkLoad(PRESETS[$("preset").value]);$("cfgm").textContent="「この内容で使う」を押すと切り替わります。";$("preset").value=""}};
$("cfgs").onclick=()=>{if(needPro("form")&&!cfgRows($("cfg").value).every(r=>STDROW.has(rowText(r)))){$("cfgm").textContent=needPro("form")+"用意された行の組み合わせなら、無料で使えます。";return}const c=parseCfg($("cfg").value,SHOW);if(c.bad.length){$("cfgm").textContent="保存していません。"+c.bad.map(b=>b.replace(/^(\d+)行目を読めません/,"$1行目は「表示する文」と「済みの言葉」の両方がいります")).join("。");return}CFGT=$("cfg").value;CFG=c;man={};mem("cfg",CFGT);$("cfgm").textContent="保存しました。";if(R){AN=analyze(R.us,R.res,CFG);talk(R.us,AN);todo(AN);drawScore()}};
function setTag(k,s){R.res[k].status=s;const t=$("t-"+k);t.className="tag "+s;t.textContent={ok:"確認済み",warn:"要確認",none:"未取得"}[s];$("f-"+k).classList.toggle("warn",s==="warn");$("f-"+k).classList.toggle("non",s==="none"&&!R.res[k].notes.length);$("c-"+k).hidden=s!=="warn";empties()}
// 取れていない項目はたたむ。押すと全部出る(選んだ方を覚える)
function empties(){for(const e of document.querySelectorAll("#out .f"))e.classList.toggle("must",CFG.need.includes(e.id.slice(2)));const n=document.querySelectorAll("#out .f.non:not(.must)").length,few=mem("emp")!==true;$("out").classList.toggle("few",few);$("emp").hidden=!n;$("emp").textContent=few?`取れていない項目も出す(${n}件)`:`取れていない項目をたたむ(${n}件)`}
$("emp").onclick=()=>{mem("emp",mem("emp")===true?null:true);empties()};
$("how").open=!mem("ran");$("paste").open=mem("paste")===true;$("paste").ontoggle=()=>mem("paste",$("paste").open?true:null);
const segText=l=>(l||[]).map(x=>(x.who?x.who+": ":"")+x.text).join("\n");
function field(k){
  const r=R.res[k],d=el("div","f"),auto=fmt(k,r.value,opt()),lock=LK[k];d.id="f-"+k;
  const l=el("label","n",r.label);if(HIDE.has(k))l.append(el("small","","まとめてコピーに入りません"));l.htmlFor="i-"+k;l.style.color="inherit";
  const inp=el("input");inp.id="i-"+k;inp.autocomplete="off";inp.value=lock?lock.v:auto;inputs[k]=inp;const set=s=>{LK[k]={v:inp.value,s};if(k==="price")price=inp.value.trim();setTag(k,s);mark()};
  inp.onfocus=()=>r.src!=null&&show(r.src);inp.oninput=()=>set(inp.value.trim()?"warn":"none");
  const b=el("div","b"),c=el("button","","コピー");c.onclick=()=>copyF(k);c.setAttribute("aria-label",r.label+"をコピー");b.append(c);
  const n=el("div","d"),t=el("span","tag");t.id="t-"+k;n.append(t);
  const ck=el("button","","確認した");ck.id="c-"+k;ck.onclick=()=>set("ok");n.append(ck);
  if(r.src!=null){const s=el("button","","元の発言");s.onclick=()=>show(r.src);n.append(s)}
  const alts=r.alts.slice(0,3).map(a=>fmt(k,a,opt()));if(lock){if(auto&&auto!==lock.v){n.append(el("span","","会話から読み取った内容と違います。"));if(!alts.includes(auto))alts.unshift(auto)}}else if(r.notes.length)n.append(el("span","",r.notes.join("。")+"。"));
  alts.filter(a=>a!==inp.value).forEach(a=>{const x=el("button","","候補: "+a);x.onclick=()=>{inp.value=a;set("warn")};n.append(x)});
  d.append(l,inp,b,n);return d}
function run(live){
  live=live===true;if(!$("src").value.trim()){if(!live)say("文字起こしの文章を入れてください");return}
  if(!$("base").value){say("通話日を入れてください");return}
  R=pull($("src").value,$("base").value);if(!live){cur=0;say("")}
  AN=analyze(R.us,R.res,CFG);talk(R.us,AN);todo(AN);
  if(price&&!LK.price)LK.price={v:price,s:"ok"};
  // 入力中の欄は、通話が進んでも書き換えない
  const f=document.activeElement,keepK=live&&f&&f.id.startsWith("i-")?f.id.slice(2):"";
  if(!live||!$("out").children.length)$("out").replaceChildren(...SHOW.map(([k])=>field(k)));
  else SHOW.forEach(([k])=>{if(k!==keepK)$("f-"+k).replaceWith(field(k))});
  SHOW.forEach(([k])=>setTag(k,LK[k]?LK[k].s:R.res[k].status));mark();
  if(live)SEG=null;if(SEG&&segText(SEG)!==$("src").value)SEG=null;drawScore();
}
$("run").onclick=()=>run();
$("sample").onchange=e=>{if(e.target.value!==""){const v=e.target.value;blank();$("sample").value=v;$("src").value=SAMPLES[v][1];run();list()}};
$("file").onchange=async e=>{const f=e.target.files[0];if(!f)return;const b=await f.arrayBuffer();let t;try{t=new TextDecoder("utf-8",{fatal:true}).decode(b)}catch(x){t=new TextDecoder("shift_jis").decode(b)}e.target.value="";blank();$("src").value=t;run();list()};
$("clear").onclick=()=>{if(V){if(V.live){say("通話中のため消去できません");return}CALLS=CALLS.filter(c=>c!==V)}blank();list();say("消去しました")};
$("next").onclick=()=>{if(!R){say("先に抽出してください");return}const k=nextKey();if(k)copyF(k);else{cur=0;mark()}};
const hidden=()=>{const h=SHOW.filter(([k])=>HIDE.has(k)&&inputs[k].value.trim());return h.length?`。「${h.map(x=>x[1]).join("」「")}」は入れていません`:""};
$("all").onclick=async()=>{if(!R){say("先に抽出してください");return}
  const P=SHOW.filter(([k])=>!HIDE.has(k)),t=P.map(([k])=>`${R.res[k].label}: ${inputs[k].value.trim()||"未確認"}`).join("\r\n"),n=P.filter(([k])=>R.res[k].status==="warn").length,hd=hidden();
  say(await copy(t)?`全項目をコピーしました${n?`(要確認が${n}件あります)`:""}${hd}`:"コピーできませんでした")};

// ---- 通話ごとの切り替え ----
const hm=d=>d.getHours()+":"+String(d.getMinutes()).padStart(2,"0");
const nameOf=c=>(c===V?(R?(inputs.name?inputs.name.value:R.res.name.value).trim():""):c.LK.name?c.LK.name.v:c.name)||"";
const whoOf=c=>hm(c.start)+"の通話"+(nameOf(c)?"("+nameOf(c)+"様)":"");
const at=p=>({s:STREAM[p.sid],l:(STREAM[p.sid]||{lines:[]}).lines.filter(l=>l.t>=p.from&&l.t<p.to).sort((a,b)=>a.t-b.t)});
function linesOf(c){ // つなげた通話は順に並べ、間に別の電話があった時間は数えない
  const o=[];let end=null,real=0;c.marks={};
  for(const p of c.parts){const{s,l}=at(p);if(!l.length)continue;const t0=s.t0+l[0].t*1000,wait=end===null?0:(t0-real)/1000;
    if(end!==null&&wait>30)c.marks[o.length]=hm(new Date(t0))+" 続きの電話";
    const d=end===null?0:end+(wait>=0&&wait<=30?wait:2)-l[0].t;for(const x of l){o.push({...x,t:x.t+d,src:x,p});end=Math.max(end??0,x.t+d+x.d);real=Math.max(real,s.t0+(x.t+x.d)*1000)}}
  return o}
const digits=s=>(s||"").replace(/\D/g,""),telOf=c=>digits(c===V&&R&&inputs.tel?inputs.tel.value:c.LK.tel?c.LK.tel.v:c.tel),bare=s=>(s||"").replace(/[\s ]|様$/g,"");
function likely(c){ // 前に話した、同じお客様らしい通話(新しい順)。決めるのは人
  const n=bare(nameOf(c)),t=telOf(c);if(!n&&!t)return null;
  return CALLS.filter(p=>p!==c&&p.start<c.start&&!p.live&&!(c.not||[]).includes(p)).reverse().find(p=>{const m=bare(nameOf(p)),u=telOf(p);if(t.length>=10&&u.length>=10)return t===u;return n&&m&&(n===m||n.length>1&&m.startsWith(n)||m.length>1&&n.startsWith(m))})||null}
const STREAM={};let run0=0;
function blank(){ // 画面を空にする。表示中の通話の内容は通話側に残す
  stash();V=null;LK={};man={};price="";cur=0;R=SEG=AN=MET=null;$("src").value="";$("src").readOnly=false;$("sample").value="";$("base").value=iso(new Date());for(const i of["talk","out","td"])$(i).replaceChildren();$("score").hidden=$("feel").hidden=true;ce="";cdone=false;$("tape").replaceChildren();cdraw();$("next").textContent="次の項目をコピー";say("")}
function stash(){if(!V)return;Object.assign(V,{LK,man,price,cur,name:nameOf(V),ce,cdone,tape:[...$("tape").children]});if(!V.live&&$("src").value!==segText(V.lines))V.text=$("src").value}
function view(c){
  blank();V=c;LK=c.LK;man=c.man;price=c.price;$("base").value=iso(c.start);$("src").readOnly=c.live;draw(false);cur=c.cur;if(R)mark();
  ce=c.ce||"";cdone=!!c.cdone;$("tape").replaceChildren(...c.tape||[]);cdraw();list()}
function draw(live){const c=V;SEG=c.live?null:c.lines;$("src").value=c.text??segText(c.lines);if($("src").value)run(live);$("src").scrollTop=1e6;if(c.live)$("talk").scrollTop=1e6}
function finish(c){ // 通話が終わったとき、点数を1回だけ記録する
  if(c.scored||c.live)return;c.scored=true;const x=pull(segText(c.lines),iso(c.start)),a=analyze(x.us,x.res,CFG),s=score(metrics(c.lines,x.us),x.us,x.res,a,goal());if(s.total!=null){const h=mem("scores")||[];h.push({d:iso(c.start),s:s.total});mem("scores",h.slice(-200));hist()}}
function refresh(c,quiet){c.lines=linesOf(c);const w=c.live;c.live=c.parts.some(p=>p.to===Infinity&&STREAM[p.sid]?.live);
  {const x=pull(segText(c.lines),iso(c.start));c.name=x.res.name.value;c.tel=x.res.tel.value}
  if(c===V){$("src").readOnly=c.live;draw(c.live)}if(w&&!c.live&&!quiet)finish(c)}
function onCall(m,t0){ // 認識の係から届いた通話の内容
  const sid=run0+"-"+m.id,isNew=!STREAM[sid];STREAM[sid]={lines:m.lines,live:m.live,t0};
  let cs=CALLS.filter(c=>c.parts.some(p=>p.sid===sid));
  if(isNew){const c={parts:[{sid,from:-Infinity,to:Infinity}],start:new Date(t0+(m.lines[0]?m.lines[0].t:0)*1000),lines:[],live:m.live,LK:{},man:{},price:"",cur:0,name:"",done:false};CALLS.push(c);cs=[c]}
  cs.forEach(c=>refresh(c));if(isNew&&!m.live)finish(cs[0]);
  // 前のお客様の入力が終わっていないうちは、勝手に画面を切り替えない
  if(isNew&&(V?V.done:!$("src").value.trim()))view(cs[0]);else list()}
function splitAt(i){const c=V,l=c.lines[i];if(!l)return;stash();const t=l.src.t,at=c.parts.indexOf(l.p);if(at<0)return;
  const p=c.parts[at],n={parts:[{sid:p.sid,from:t,to:p.to},...c.parts.slice(at+1)],start:new Date(STREAM[p.sid].t0+t*1000),lines:[],live:false,LK:{},man:{},price:"",cur:0,name:"",done:false,scored:true};
  c.parts=[...c.parts.slice(0,at),...(l===c.lines.find(x=>x.p===p)?[]:[{sid:p.sid,from:p.from,to:t}])];delete c.text;c.done=false;const whole=at>0&&l===c.lines.find(x=>x.p===p);if(!whole){c.LK={};c.man={};LK=c.LK;man=c.man}else(n.not=[c]);CALLS.splice(CALLS.indexOf(c)+1,0,n);refresh(n,true);refresh(c,true);view(c);say(whole?"続きの電話を、別の通話に分けました":"通話を2つに分けました。確認した印は、もう一度付けてください")}
function join(c,p){const i=CALLS.indexOf(c);if(i<0||!p||p===c||p.live)return;stash();p.parts=[...p.parts,...c.parts];delete p.text;p.done=false;if(!p.price)p.price=c.price;for(const k in c.LK)if(!p.LK[k])p.LK[k]=c.LK[k];CALLS.splice(i,1);V=null;refresh(p,true);view(p);say(whoOf(p)+"の続きにしました")}
function list(){
  $("cl").replaceChildren(...CALLS.map(c=>{const b=el("button",(c===V?"on ":"")+(c.live?"live ":"")+(c.done?"fin":""));b.append(el("b","",hm(c.start)+" "+(nameOf(c)?nameOf(c)+"様":"お名前まだ")),el("i","",c.live?"通話中":c.done?"入力済み":"未入力"));b.setAttribute("aria-pressed",c===V);b.onclick=()=>{if(c!==V)view(c)};return b}));
  if(!CALLS.length)$("cl").append(el("p","hint","まだ通話はありません。"));
  $("who").hidden=!V;if(V)$("who").textContent="表示中: "+whoOf(V)+(V.live?" 通話中":"");
  const l=CALLS.find(c=>c.live&&c!==V);$("next2").hidden=!l||!$("src").value;if(l)$("nx").textContent=V&&V.live?"":`別のお客様と通話中です(${whoOf(l)})。今の画面は前の内容のままです。`;
  $("done").disabled=!V||V.live;$("done").textContent=V&&V.done?"未入力に戻す":"入力済みにする";const js=V?CALLS.filter(c=>c!==V&&!c.live&&c.start<V.start).reverse():[],jk=js.map(c=>CALLS.indexOf(c)+hm(c.start)+nameOf(c)).join("/");
  if(jk!==list.jk){list.jk=jk;$("join").replaceChildren(el("option","","前の電話の続きにする…"),...js.map(c=>{const o=el("option","",hm(c.start)+" "+(nameOf(c)?nameOf(c)+"様":"お名前まだ"));o.value=CALLS.indexOf(c);return o}))}$("join").selectedIndex=0;$("join").disabled=!js.length;
  const sc=l||V,sp=sc&&likely(sc);$("same").hidden=!sp;if(sp){$("sm").textContent=`${hm(sc.start)}の電話は、${hm(sp.start)}に話した${nameOf(sp)||"お名前まだ"}様の続きかもしれません。`;$("yes").onclick=()=>join(sc,sp);$("no").onclick=()=>{(sc.not??=[]).push(sp);list()}}
  $("wipe").disabled=!CALLS.some(c=>c.done&&!c.live)}
$("goLive").onclick=()=>{const l=CALLS.find(c=>c.live);if(l)view(l)};
$("done").onclick=()=>{V.done=!V.done;const l=CALLS.find(c=>c.live);if(V.done&&l)view(l);else list()};$("join").onchange=e=>{if(e.target.selectedIndex)join(V,CALLS[+e.target.value])};
$("wipe").onclick=()=>{const gone=CALLS.filter(c=>c.done&&!c.live);CALLS=CALLS.filter(c=>!gone.includes(c));if(gone.includes(V)){V=null;blank()}list();say(gone.length+"件を消しました")};
$("out").addEventListener("input",e=>{if(e.target.id==="i-name"||e.target.id==="i-tel")list()});
// ---- 記録を保存 ----
$("note").onclick=()=>{if(!R){say("先に抽出してください");return}
  const w=[],sec=(t,a)=>{if(a.length)w.push("",`■ ${t}`,...a)},ln=x=>`・${x.text}`;w.push(`通話日: ${$("base").value}${V?" "+hm(V.start):""}`,...SHOW.filter(([k])=>!HIDE.has(k)).map(([k])=>`${R.res[k].label}: ${inputs[k].value.trim()||"未確認"}${R.res[k].status==="warn"?"(要確認)":""}`));
  sec("お客様の要望",AN.want.map(ln));sec("お客様の質問",AN.ask.map(x=>ln(x)+(x.state==="ok"?"":"(未回答)")));sec("自分が約束したこと",AN.promise.map(ln));sec("まだ伝えていないこと",AN.tell.filter(x=>!x.ok).map(x=>"・"+x.label));sec("まだ確認していないこと",AN.confirm.filter(x=>!x.ok).map(x=>"・"+x.label+(x.half?"(もう一度)":"")));sec("会話",R.us.map(u=>`${{c:"お客様",o:"自分","?":"―"}[u.who]}: ${u.raw}`));
  const a=el("a"),u=URL.createObjectURL(new Blob(["\ufeff"+w.join("\r\n")],{type:"text/plain"}));a.href=u;a.download=`電話メモ_${$("base").value}_${V?hm(V.start).replace(":",""):"手入力"}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);say("記録をダウンロードフォルダーに保存しました"+hidden()+(hidden()?"(会話の欄には残ります)":""))};
// ---- 試した結果をまとめる。数だけを入れ、通話の内容や直した文字は入れない ----
const PERF={secs:0,busy:0,took:[]};
function trial(){
  stash();const L=CALLS.filter(c=>!c.live),N=new Map(SHOW.map(([k])=>[k,[0,0,0,0,0]]));
  for(const c of L){const r=pull(c.text??segText(c.lines),iso(c.start)).res;
    for(const[k]of SHOW){const n=N.get(k),a=fmt(k,r[k].value,opt()).trim(),x=c.LK[k],v=x?x.v.trim():null;if(a)n[0]++;
      if(!x){if(a)n[4]++}else if(v===a){if(a&&x.s==="ok")n[1]++;else if(a)n[4]++}else if(a)n[2]++;else n[3]++}}
  const b=navigator.userAgent.match(/(Edg|Chrome|Firefox)\/(\d+)/),t=PERF.took,w=["電話メモの試用結果(数だけ。お客様の情報は入っていません)","版: "+APP.v+(APP.env==="test"?"(テスト環境)":""),`PC: 同時に動く数 ${navigator.hardwareConcurrency||"不明"}、メモリー ${navigator.deviceMemory?navigator.deviceMemory+"GB(目安)":"不明"}、ブラウザ ${b?b[1].replace("Edg","Edge")+" "+b[2]:"不明"}`,`通話: ${L.length}件`];
  if(PERF.secs)w.push(`録音ファイル: ${Math.round(PERF.secs)}秒の音声を${PERF.busy.toFixed(1)}秒で処理`);
  if(t.length)w.push(`通話中: 1つの発言を文字にするまで 平均${(t.reduce((a,c)=>a+c,0)/t.length).toFixed(1)}秒、最長${Math.max(...t).toFixed(1)}秒`);
  w.push("","項目: 読み取れた通話 / 合っていた / 直した / 空だったので手で入れた / まだ確かめていない",...SHOW.filter(([k])=>N.get(k).some(x=>x)).map(([k,l])=>l+": "+N.get(k).join(" / ")));return w.join("\r\n")}
$("tr").onclick=async()=>{if(!CALLS.some(c=>!c.live)){$("trm").textContent="まだ通話がありません。録音ファイルか待ち受けで試してから押してください。";return}
  const t=trial();$("tro").hidden=false;$("tro").value=t;$("trm").textContent=await copy(t)?"コピーしました。下の内容がすべてです。":"コピーできませんでした。下の文字を選んでコピーしてください。"};
// ---- 取り出す項目の編集 ----
{const T=$("ft"),line=l=>l.normalize("NFKC").trim(),HOLD={有無:"例: 駐車場、車を停め",選択:"例: 席、部屋",数:"例: エアコン+外し",品目:"例: 外に置",発言:"例: 動かな、壊れ",全員の発言:"例: 決ま、ことにし"},HANS={有無:"なくてもかまいません",選択:"例: ドラム式=ドラム、縦型",数:"数える単位。例: 台",品目:"例: 物置、自転車",発言:"使いません",全員の発言:"使いません"};
  let rows=[];const read=t=>t.split(/\r?\n/).map(line).filter(l=>l&&l[0]!=="#").map(l=>{const[a,k,on,ans,h]=l.split("|").map(x=>x.trim());if(k===undefined){const[b,as]=a.split("=").map(x=>x.trim());return{b,name:as||b}}return{name:a,k,on:on||"",ans:ans||"",h:!!h}});
  const text=()=>rows.map(r=>r.b?(r.name.trim()===r.b||!r.name.trim()?r.b:r.b+"="+r.name.trim()):[r.name,r.k,r.on,r.ans,...(r.h?["控"]:[])].map(x=>x.replace(/\|/g,"/").trim()).join("|")).join("\n");
  const inp=(r,k,l,ph)=>{const i=el("input");i.value=r[k];i.placeholder=ph||"";i.setAttribute("aria-label",l);i.oninput=()=>{r[k]=i.value;dirty()};return i},dirty=()=>$("fm").textContent="変更は、まだ反映していません。";
  const draw=()=>{const hd=el("div","fr fh");for(const t of["","項目の名前","種類","きっかけの言葉","答えの言葉・単位",""])hd.append(el("span","",t));T.replaceChildren(hd,...rows.map((r,i)=>{const d=el("div","fr"),mv=el("span","mv");
    for(const[t,a,f,off]of[["↑","上へ",()=>rows.splice(i-1,0,rows.splice(i,1)[0]),!i],["↓","下へ",()=>rows.splice(i+1,0,rows.splice(i,1)[0]),i===rows.length-1],["×","消す",()=>rows.splice(i,1)]]){const b=el("button","",t);b.disabled=!!off;b.setAttribute("aria-label",(r.name||"新しい項目")+"を"+a);b.onclick=()=>{f();draw();dirty()};mv.append(b)}
    d.append(mv,inp(r,"name","項目の名前","項目の名前"));
    if(r.b)d.append(el("span","bi","専用の読み取り"+(r.name!==r.b?`(${r.b})`:"")));
    else{const s=el("select");s.setAttribute("aria-label","種類");for(const k of KINDS)s.append(el("option","",k));s.value=r.k;s.onchange=()=>{r.k=s.value;draw();dirty()};
      const a=inp(r,"ans","答えの言葉",HANS[r.k]);a.disabled=/発言$/.test(r.k);const c=el("label"),x=el("input");x.type="checkbox";x.checked=r.h;x.onchange=()=>{r.h=x.checked;dirty()};c.append(x," 個別コピーだけ");c.title="まとめてコピーと記録の項目に入れません";d.append(s,inp(r,"on","きっかけの言葉",HOLD[r.k]),a,c)}
    return d}));
    const un=FIELDS.filter(f=>!rows.some(r=>r.b===f[1].normalize("NFKC")));$("fb").replaceChildren(el("option","","用意されている項目を足す…"),...un.map(f=>el("option","",f[1])));$("fb").disabled=!un.length};
  const load=t=>{rows=read(t);draw()},end=()=>{T.lastElementChild&&T.lastElementChild.querySelector("input").focus()};
  // ひな形はだれでも使える。項目を自分で変えるのは有料プラン
  const std=(()=>{const o=[];for(const n in FORMS){rows=read(FORMS[n]);o.push(text())}return new Set(o)})();
  const apply=()=>{const t=text();if(!std.has(t)&&needPro("form")){$("fm").textContent=needPro("form")+"ひな形のままなら、無料で使えます。";return false}const bad=useForm(t);if(bad){$("fm").textContent="まだ反映していません。"+bad.map(b=>b.replace(/^(\d+)行目/,"上から$1番目の項目")).join("。");return false}
    mem("form",t);for(const k in inputs)delete inputs[k];cur=0;CFG=parseCfg(CFGT,SHOW);$("fm").textContent="反映しました。"+(CFG.bad.length?"「伝えること・確認すること」も直してください: "+CFG.bad.join("。"):"");
    $("out").replaceChildren();if($("src").value.trim())run(!!(V&&V.live));return true};
  $("fa").onclick=()=>{rows.push({name:"",k:"有無",on:"",ans:"",h:false});draw();end();dirty()};$("fb").onchange=e=>{const v=e.target.value;if(e.target.selectedIndex){rows.push({b:v.normalize("NFKC"),name:v.normalize("NFKC")});draw();dirty()}};
  for(const n in FORMS)$("fp").append(el("option","",n));$("fp").onchange=e=>{const v=e.target.value;if(!e.target.selectedIndex)return;e.target.selectedIndex=0;load(FORMS[v]);if(PRESETS[v])chkLoad(PRESETS[v]);$("fm").textContent=`「${v}」のひな形です。「この項目で使う」を押すと切り替わります。`;pend=v};let pend="";
  $("fs").onclick=()=>{if(apply()&&pend){CFGT=$("cfg").value;$("cfgs").click();pend=""}};
  // 設定のファイル。ほかのPCや店舗へ渡せる。会話やお客様の情報は入らない
  $("fo").onclick=()=>{const a=el("a"),u=URL.createObjectURL(new Blob([JSON.stringify({app:"denwa-memo",v:1,items:FORMT,checks:CFGT},null,1)],{type:"application/json"}));a.href=u;a.download="電話メモ_項目の設定.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);$("fm").textContent="今使っている設定を保存しました。お客様の情報は入っていません。"};
  $("fi").onchange=async e=>{const f=e.target.files[0];if(!f)return;e.target.value="";let j;try{j=JSON.parse(await f.text())}catch(x){}
    if(!j||j.app!=="denwa-memo"||typeof j.items!=="string"||typeof j.checks!=="string"||parseForm(j.items).bad.length){$("fm").textContent="このファイルは、電話メモの設定として読めません。";return}
    load(j.items);chkLoad(j.checks);pend="file";$("fm").textContent="読み込みました。「この項目で使う」を押すと切り替わります。"};
  load(FORMT);
  // 初めて開いた人には、仕事を選んでもらう
  if(!mem("form")&&!mem("ok")&&!mem("picked")){$("pick").hidden=false;for(const n in FORMS){const b=el("button","",n);b.onclick=()=>{$("fp").value=n;$("fp").onchange({target:$("fp")});$("fs").click();mem("picked",1);$("pick").hidden=true;say("「"+n+"」の項目で使います。「取り出す項目を変える」で、後から変えられます")};$("pk").append(b)}}
  // 「録音を文字にする」画面から渡された会話。1回だけ受け取る
  try{const h=sessionStorage.getItem("cx-hand");if(h){sessionStorage.removeItem("cx-hand");setTimeout(()=>{blank();$("src").value=h;$("paste").open=true;run();list()})}}catch(e){}}
// ---- 録音と認識 ----
{
  const W=new Worker(js("asr.js"),{type:"module"}),warn=t=>$("rw").textContent=t||"";
  let st="load",ctx=null,streams=[],t0=0,fileT=0,quiet=[0,0],peak=[0,0],lastBeat=0;
  const TH=[0,.4,.25,.15,.1,.05],S=Object.assign({th:4,sil:.6,keep:false,how:"now",wav:false,wn:false,wa:"09:00",wb:"18:00",wd:true,au:false},mem("rec")||{}),RD={greet:"お電話ありがとうございます、お電話いただきありがとうございます",close:"失礼いたします、失礼します、失礼致します、しつれいいたします、しつれいします、ありがとうございました、ごめんください",afterClose:5,quiet:60},Q=Object.assign({},RD,mem("rule")||{});
  const send=()=>{$("thv").textContent=["","低い","やや低い","ふつう","高い(標準)","とても高い"][S.th];$("silv").textContent=S.sil.toFixed(1)+"秒";mem("rec",S);mem("rule",Q);const mi=t=>{const[h,m]=t.split(":").map(Number);return h*60+m};W.postMessage({type:"cfg",cfg:{th:TH[S.th],sil:S.sil,keep:S.keep,how:S.how,wav:S.wav,win:S.wn&&S.wa!==S.wb?{a:mi(S.wa),b:mi(S.wb),wd:S.wd}:null},rule:Q});if(!S.keep)$("redo").disabled=true};
  $("th").value=S.th;$("sil").value=S.sil;$("keep").checked=S.keep;$("th").onchange=()=>{S.th=+$("th").value;send()};$("sil").onchange=()=>{S.sil=+$("sil").value;send()};$("keep").onchange=()=>{S.keep=$("keep").checked;send()};
  for(const[i,k]of[["greet","greet"],["close","close"],["ac","afterClose"],["qt","quiet"]]){$(i).value=Q[k];$(i).onchange=()=>{const v=typeof RD[k]==="number"?+$(i).value:$(i).value.trim();if(!v||v<0){$(i).value=Q[k]=RD[k]}else Q[k]=v;send()}}
  const how=()=>{$("wvl").hidden=S.how==="rec";$("hwm").textContent={now:"",after:"通話中のPCの負担が軽くなります。",rec:"後から「録音を文字にする」で文字にできます。"}[S.how];$("recs").hidden=!(S.wav||S.how==="rec"||RECS.length)};
  // 録音の保存。フォルダーを選んであれば自動で置き、なければ一覧から1件ずつ保存する
  const RECS=[];let dir=null;const p2=n=>String(n).padStart(2,"0"),dirSay=async()=>{$("rdir").hidden=!FOLD.can;$("rdm").textContent=!FOLD.can?"通話が終わるたびに下に並びます。「保存」を押してください。":!dir?"選んでおくと、通話が終わるたびに自動で保存します。":await FOLD.ok(dir)?`通話が終わるたびに「${dir.name}」へ保存します。`:`「${dir.name}」への保存には、もう一度許可がいります。`;$("rdir").textContent=dir&&!await FOLD.ok(dir)?"フォルダーの許可を戻す":dir?"保存先を変える":"保存先のフォルダーを選ぶ"};
  const recDraw=()=>{$("rl").replaceChildren(...RECS.map(r=>{const d=el("div","row flush"),b=el("button","",r.done?"もう一度保存":"保存"),x=el("button","","一覧から消す");d.append(el("span","",r.name+"("+mmss(r.secs)+")"+(r.done?" "+r.done:"")),b,x);b.onclick=()=>{const a=el("a"),u=URL.createObjectURL(r.blob);a.href=u;a.download=r.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),9000);r.done="保存しました";recDraw()};x.onclick=()=>{if(!r.done&&!confirm("この録音は保存していません。消してもよいですか?"))return;RECS.splice(RECS.indexOf(r),1);recDraw()};return d}));how()};
  const keepRec=async r=>{if(r.done||!await FOLD.ok(dir))return;try{r.name=await FOLD.put(dir,r.name,r.blob);r.done="「"+dir.name+"」に保存しました";r.auto=true;const old=RECS.filter(x=>x.auto);if(old.length>20)RECS.splice(RECS.indexOf(old[0]),1)}catch(e){r.done="";warn("録音をフォルダーに保存できませんでした。一覧の「保存」を使ってください")}recDraw()};
  $("rdir").onclick=async()=>{try{if(dir&&!await FOLD.ok(dir)){if(!await FOLD.ok(dir,true))return}else{dir=await showDirectoryPicker({id:"denwa-rec",mode:"readwrite"});await FOLD.set("rec",dir)}}catch(e){return}await dirSay();for(const r of[...RECS])await keepRec(r)};
  FOLD.get("rec").then(h=>{dir=h||null;dirSay()});
  $("hw").value=S.how;$("wv").checked=S.wav;$("hw").onchange=()=>{S.how=$("hw").value;send();how()};$("wv").onchange=()=>{S.wav=$("wv").checked;send();how()};how();
  $("wn").checked=S.wn;$("wa").value=S.wa;$("wb").value=S.wb;$("wd").checked=S.wd;$("au").checked=S.au;for(const[i,k]of[["wn","wn"],["wd","wd"],["au","au"]])$(i).onchange=()=>{S[k]=$(i).checked;send()};for(const k of["wa","wb"])$(k).onchange=()=>{if($(k).value)S[k]=$(k).value;else $(k).value=S[k];send()};
  send();
  const ui=()=>{const on=st==="on";$("prep").hidden=!/load|need/.test(st);$("ctl").hidden=/load|need/.test(st);$("go").textContent=on?"待ち受けを終える":"待ち受けを始める";$("go").className=on?"stop":"main";$("go").disabled=!/idle|on/.test(st);$("cut").disabled=!on;
    for(const i of["spk","mic","wav","sample","file","hw","wv"])$(i).disabled=st!=="idle";$("redo").disabled=st!=="idle"||!S.keep||!redoOK;
    $("rs").textContent={load:"",need:"",idle:"待機中",on:"電話を待っています",work:"文字起こし中",stop:"終わりの処理をしています"}[st]||""};
  let redoOK=false,redoC=null;
  async function dev(){try{const d=await navigator.mediaDevices.enumerateDevices(),a=d.filter(x=>x.kind==="audioinput");
    const fill=(k,head)=>{const keep=mem(k)||"";$(k).replaceChildren(...head,...a.filter(x=>x.deviceId&&x.deviceId!=="communications").map((x,i)=>{const o=el("option","",x.label||"マイク"+(i+1));o.value=x.deviceId;return o}));if([...$(k).options].some(o=>o.value===keep))$(k).value=keep;$(k).onchange=()=>mem(k,$(k).value)};
    const o=el("option","","PCから出る音(画面の共有で取り込む)");o.value="";fill("spk",[o]);if(!a.some(x=>x.deviceId)){const m=el("option","","既定のマイク");m.value="";$("mic").replaceChildren(m)}else fill("mic",[])}catch(e){}}
  const why=(e,w)=>({NotAllowedError:w+"の取り込みが許可されませんでした。もう一度押して「許可」または「共有」を選んでください。会社の設定で止められている場合もあります",NotFoundError:w+"の機器が見つかりません",OverconstrainedError:w+"の機器が見つかりません。選び直してください",NotReadableError:w+"を取り込めません。機器の選択を変えるか、ほかのソフトを閉じてください"})[e.name]||e.message;
  const raw={echoCancellation:false,noiseSuppression:false,autoGainControl:false};
  function close(){streams.forEach(s=>s.getTracks().forEach(t=>{t.onended=null;t.stop()}));streams=[];ctx?.close().catch(()=>{});ctx=null;for(const i of["lspk","lmic"])$(i).style.width="0"}
  async function start(){
    warn("");$("go").disabled=true;let w="お客様の声";
    try{
      let a;const id=$("spk").value;
      if(id)a=await navigator.mediaDevices.getUserMedia({audio:{...raw,deviceId:{exact:id}}});
      else{if(!navigator.mediaDevices.getDisplayMedia)throw new Error("このブラウザでは使えません。PCのChromeかEdgeで開いてください");
        a=await navigator.mediaDevices.getDisplayMedia({video:{width:{max:16},height:{max:16},frameRate:{max:1},displaySurface:"monitor"},audio:{...raw,suppressLocalAudioPlayback:false},systemAudio:"include",monitorTypeSurfaces:"include",surfaceSwitching:"exclude",selfBrowserSurface:"exclude"})}
      streams.push(a);if(!a.getAudioTracks().length)throw new Error("音が共有されていません。もう一度押し、「画面全体」の画像を押して選び、「システム オーディオを共有」をオンにしてください");
      w="自分のマイク";const m=await navigator.mediaDevices.getUserMedia({audio:{...raw,...($("mic").value?{deviceId:{exact:$("mic").value}}:{})}});streams.push(m);dev();
      ctx=new AudioContext({sampleRate:16000});await ctx.audioWorklet.addModule("worklet.js");const n=new AudioWorkletNode(ctx,"tap",{numberOfInputs:2,numberOfOutputs:1,channelCountMode:"max"}),z=ctx.createGain();z.gain.value=0;
      ctx.createMediaStreamSource(new MediaStream(a.getAudioTracks())).connect(n,0,0);ctx.createMediaStreamSource(m).connect(n,0,1);n.connect(z).connect(ctx.destination);
      const ch=new MessageChannel();n.port.postMessage(ch.port1,[ch.port1]);run0++;t0=Date.now();peak=[0,0];W.postMessage({type:"start",port:ch.port2},[ch.port2]);const c0=ctx;if(!await Promise.race([c0.resume().then(()=>true),new Promise(r=>setTimeout(r,1500))])&&c0.state!=="running"){warn("画面を1回押すと、聞き取りが始まります");addEventListener("pointerdown",()=>{c0.resume();warn("")},{once:true})}
      if((S.wav||S.how==="rec")&&dir)FOLD.ok(dir,true).then(dirSay);
      a.getTracks().forEach(t=>t.onended=()=>{if(st==="on"){stop();warn("お客様の音の取り込みが止まりました。「待ち受けを始める」を押し直してください")}});m.getTracks()[0].onended=()=>{if(st==="on"){stop();warn("マイクが外れました。つなぎ直して、もう一度始めてください")}};
      st="on";lastBeat=Date.now();mem("ran",1);$("how").open=false
    }catch(e){close();st="idle";warn(why(e,w))}ui()}
  function stop(){close();st="stop";W.postMessage({type:"stop"});ui()}
  $("go").onclick=()=>st==="on"?stop():start();$("cut").onclick=()=>W.postMessage({type:"cut"});
  $("wav").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;warn("");st="work";ui();
    try{const o=new OfflineAudioContext(1,1,16000),b=await o.decodeAudioData(await f.arrayBuffer()),i16=x=>Int16Array.from(x,v=>Math.max(-1,Math.min(1,v))*32767),L=b.getChannelData(0),Rr=b.numberOfChannels>1?b.getChannelData(1):null;let d=0,s=0;if(Rr)for(let i=0;i<L.length;i+=7){d+=Math.abs(L[i]-Rr[i]);s+=Math.abs(L[i])}
      run0++;fileT=t0=f.lastModified||Date.now();const ch=Rr&&d>.2*s?[["客",i16(L)],["自",i16(Rr)]]:[["",i16(L)]];W.postMessage({type:"file",ch},ch.map(c=>c[1].buffer))}catch(x){st="idle";ui();warn("このファイルは読めません。WAVやMP3などの音声を選んでください")}};
  $("redo").onclick=()=>{st="work";ui();W.postMessage({type:"redo"})};
  const load=()=>{st="load";$("pt").textContent="音声認識の準備をしています";$("pb").hidden=true;ui();W.postMessage(initMsg())};
  $("pb").onclick=()=>{mem("ok",1);navigator.storage?.persist?.().catch(()=>{});load()};
  W.onerror=e=>{st="need";ui();$("pb").hidden=true;$("pt").textContent="音声認識を始められませんでした。最新のChromeかEdgeで開いてください。"};
  W.onmessage=e=>{const m=e.data;
    if(m.type==="load"){$("pg").value=m.got/m.all;$("pt").textContent=m.build?"音声認識を組み立てています":`音声認識のデータを受け取っています(${Math.round(m.got/1e6)} / ${Math.round(m.all/1e6)}MB)`}
    else if(m.type==="ready"){mem("ok",1);st="idle";if(S.au&&!load.once)dev().then(()=>{if($("spk").value&&st==="idle")start()});load.once=true;$("rt").textContent=m.threads>1?"":"(ゆっくり動く設定です。画面を開き直すと速くなることがあります)";ui()}
    else if(m.type==="level"){lastBeat=Date.now();m.lv.forEach((v,i)=>{peak[i]=Math.max(peak[i],v);$(["lspk","lmic"][i]).style.width=Math.min(100,Math.sqrt(v)*100)+"%"});
      if(m.took&&m.took!==PERF.last){PERF.last=m.took;PERF.took.push(m.took);if(PERF.took.length>500)PERF.took.shift()}
      if(st==="on"){const s=(Date.now()-t0)/1000;$("rs").textContent=(m.off?`時間外です(${S.wa}から聞き取ります)`:m.hold?"通話中(終わってから文字にします)":m.active?S.how==="rec"?"録音中":S.how==="after"?"文字にしています":"通話中":"電話を待っています")+(m.lag>8||m.wait>4?"(文字起こしが遅れています)":m.took?`(直前の発言は${m.took.toFixed(1)}秒で文字に)`:"");if(m.active&&s>20)warn(peak[1]<.003?"自分の声が入っていません。マイクの選択を確認してください":"")}}
    else if(m.type==="call"){onCall(m,t0);if(m.kept)redoOK=true;if(!m.live)ui()}
    else if(m.type==="wav"){const d=new Date(t0+m.from*1000),r={name:`通話_${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}.wav`,blob:m.blob,secs:m.secs,done:""};RECS.push(r);recDraw();keepRec(r)}
    else if(m.type==="stopped"){st="idle";ui()}
    else if(m.type==="filed"){st="idle";PERF.secs+=m.secs;PERF.busy+=m.busy;ui();$("rs").textContent=`完了(${mmss(m.secs)}の音声を${m.busy.toFixed(1)}秒で処理、${m.n}件)`;if(!m.n)say("声を聞き取れませんでした")}
    else if(m.type==="redone"){st="idle";ui();const k=run0+"-"+m.id,s=STREAM[k];if(!m.lines||!m.lines.length||!s){warn(m.lines&&s?"声を聞き取れなかったため、前の結果のままです":"やり直せる通話がありません");return}s.lines=m.lines;CALLS.filter(c=>c.parts.some(p=>p.sid===k)).forEach(c=>{if(c===V)stash();delete c.text;refresh(c,true)});list();$("rs").textContent=`やり直しました(${m.busy.toFixed(1)}秒)`}
    else if(m.type==="error"){const was=st;close();st=was==="load"?"need":"idle";ui();if(st==="need"){$("pt").textContent=m.text;$("pb").textContent="もう一度";$("pb").hidden=false}else warn("エラーが起きました: "+m.text)}};
  addEventListener("beforeunload",e=>{if(st==="on"||CALLS.some(c=>!c.done)||RECS.some(r=>!r.done))e.preventDefault()});
  navigator.mediaDevices?.addEventListener?.("devicechange",dev);
  (async()=>{
    if(await isolate())return;fetch("worklet.js").catch(()=>{}); // 準備の後すぐネットを切っても始められるように、先に保存しておく
  
    list();ui();dev();fetch("jusho.txt").then(r=>{if(!r.ok)throw 0;return r.text()}).then(loadAddr).catch(()=>warn("住所データを読めませんでした。住所の照合なしで動きます"));
    if(mem("ok"))load();else{st="need";ui()}})()
}
