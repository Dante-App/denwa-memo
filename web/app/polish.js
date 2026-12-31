// 推敲と要点の抜き出し。AIではなく決まった規則で直すので、数字や名前を作り変えることはない
const POLISH={
  filler:[/(^|[。、?\s])(?:え+[ーっ]?と+|えーっ?と|あの[ーう]+|その[ーう]+|え[ー]+|あ[ー]+|う[ー]+ん?|ん[ー]+)(?:[、。\s]+|$|(?=[^\s、。と]))/g,/(^|[。、?])(?:あの|その|まあ|なんか|なんていうか|こう)、/g],
  style:[[/んですけれど?も?|んですけど/g,"のですが"],[/んですが/g,"のですが"],[/((?:です|ます|ました|でした|ません))けれど?も?|((?:です|ます|ました|でした|ません))けど/g,(m,a,b)=>(a||b)+"が"],[/けれども、|けど、/g,"が、"],[/んです/g,"のです"],[/じゃな(?=[いくか])/g,"ではな"],[/じゃありません/g,"ではありません"],[/(^|。)じゃあ?、/g,"$1では、"],[/(^|。)なので、/g,"$1そのため、"],[/(^|。)でも、/g,"$1しかし、"],[/(^|。)あと、/g,"$1また、"],[/っていう/g,"という"],[/すいません/g,"すみません"],[/やっぱり?/g,"やはり"],[/いろんな/g,"いろいろな"],[/([しっいえきせけめれねべげ])てる(?=[。、?]|$|の|と|が|ん|人|時)/g,"$1ている"],[/([しっいえきせけめれねべげ])てます/g,"$1ています"],[/([しっいえきせけめれねべげ])てました/g,"$1ていました"],[/んで(る(?=[。、?]|$|の|と|が|ん|人|時)|ます|ました)/g,"んでい$1"],[/(こ|そ|あ|ど)っち(?!ゃ)/g,"$1ちら"]]};
const nums=s=>s.normalize("NFKC").replace(/\D/g,"");
function parseDict(t){return(t||"").split(/\r?\n/).map(l=>l.split(/[=＝]/).map(x=>x.trim())).filter(x=>x.length===2&&x[0]).sort((a,b)=>b[0].length-a[0].length)}
function polish(s,o={}){
  let t=s.trim();const step=f=>{const n=f(t);if(nums(n)===nums(t))t=n}; // 数字が変わる直しは取り消す
  if(o.filler){for(const r of POLISH.filler)step(x=>x.replace(r,"$1"));step(x=>x.replace(/([^\d、。]{2,8})、\1(?=[^\d])/g,"$1"))}
  if(o.punct)step(x=>{x=x.replace(/([ぁ-んァ-ヶー一-龥、。])[ 　]+(?=[ぁ-んァ-ヶー一-龥])/g,"$1").replace(/[?？][。、]*/g,"?").replace(/。{2,}/g,"。").replace(/、{2,}/g,"、").replace(/、。/g,"。").replace(/^[、。\s]+/,"").replace(/[、\s]+$/,"");return x&&!/[。?!！」)）]$/.test(x)?x+"。":x});
  if(o.style)for(const[a,b]of POLISH.style)step(x=>x.replace(a,b));
  for(const[a,b]of o.dict||[]){let r="",i=0;for(;;){const j=t.indexOf(a,i);if(j<0)break;r+=t.slice(i,j)+b;i=j+a.length}t=r+t.slice(i)}
  return t||(/[^\s、。?!ー]/.test(s)&&!o.filler?s:t)}
function joinLines(L,gap=1.2,max=140){ // 同じ人が続けて話した分を1つの段落にする
  const o=[];for(const l of L){const p=o[o.length-1];if(p&&p.who===l.who&&l.t-(p.t+p.d)<=(l.who===""||l.who<0?Math.min(gap,.5):gap)&&p.text.length+l.text.length<=max&&!/[?？]$/.test(p.text)){p.d=l.t+l.d-p.t;p.text+=(/[。、?!！]$/.test(p.text)?"":"、")+l.text}else o.push({...l})}return o}
const POLITE=/^(?:はい|ええ|では|それでは)?[、。]?(?:よろしく)?お願い(?:いた)?します[。]?$|(?:番号|住所|名前|日にち)[^。]{0,4}(?:を|も)お願い(?:いた)?します[。]?$|お電話ありがとう/; // 決まり文句は要点にしない
const POINTS=[["決まったこと",/決ま(?:り|っ)|決定|ことにし|にします|で(?:進め|いき)ま|承知(?:し|いた)|了解|合意/],["頼まれたこと・頼んだこと",/お願い(?:し(?:たい|ます)|でき)|(?:て|で)(?:ほしい|欲しい|ください|いただけ|もらえ)|依頼/],["これからすること",/(?:お送り|送付|連絡|電話|確認|手配|準備|用意|対応|提出|報告|訪問|共有)(?:を?(?:し|いた)(?:ま|とき)|させて)|伺いま|折り返/],["困っていること・問題",/困(?:っ|り)|問題|課題|トラブル|不具合|故障|遅れ|できな(?:い|かっ)|動かな|壊れ|不満|クレーム/],["日付・期限",/\d+\s*月\s*\d+|\d+日(?!間)|来週|今週|再来週|来月|月末|明日|明後日|まで(?:に|です)|締め?切|期限/],["金額・数",/\d[\d,万千]*\s*(?:円|万円|%|パーセント|名|人|台|個|件|本|枚|箱)/]];
function points(L){return POINTS.map(([n,r])=>[n,L.map((l,i)=>({i,t:l.t,text:l.text})).filter(x=>x.text.length>=6&&!POLITE.test(x.text)&&r.test(x.text.normalize("NFKC"))&&!(n!=="日付・期限"&&n!=="金額・数"&&/か[。?？]*$/.test(x.text)))]).filter(x=>x[1].length)}
// ---- 書き出し ----
const clock=(s,srt)=>{s=Math.max(0,s);const ms=Math.round(s*1000),z=(v,n=2)=>String(v).padStart(n,"0"),h=Math.floor(ms/36e5),m=Math.floor(ms/6e4)%60,q=Math.floor(ms/1000)%60;return srt?`${z(h)}:${z(m)}:${z(q)},${z(ms%1000,3)}`:h?`${h}:${z(m)}:${z(q)}`:`${z(m)}:${z(q)}`};
const toTxt=(L,time)=>L.map(l=>(time?"["+clock(l.t)+"] ":"")+(l.who?l.who+": ":"")+l.text).join("\r\n");
const toSrt=L=>L.map((l,i)=>`${i+1}\r\n${clock(l.t,1)} --> ${clock(Math.max(l.t+.5,Math.min(l.t+l.d,L[i+1]?.t>l.t?L[i+1].t:Infinity)),1)}\r\n${(l.who?l.who+": ":"")+l.text}\r\n`).join("\r\n");
const toCsv=L=>{const q=s=>'"'+(/^[=+\-@\t]/.test(s)?"'":"")+String(s).replace(/"/g,'""')+'"';return["開始,終了,話者,文章",...L.map(l=>[clock(l.t),clock(l.t+l.d),l.who||"",l.text].map(q).join(","))].join("\r\n")};
