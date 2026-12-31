// 推敲・要点・書き出し・利用キーの試験
import fs from"node:fs";import vm from"node:vm";import{make,issue}from"./tools/license.mjs";
const R=f=>fs.readFileSync(new URL("web/app/"+f,import.meta.url),"utf8"),c={crypto:globalThis.crypto,atob,TextEncoder,TextDecoder,Uint8Array,console};
const P=vm.runInNewContext(R("polish.js")+";({polish,parseDict,joinLines,points,toTxt,toSrt,toCsv,clock})",c),K=vm.runInNewContext("const APP={env:'prod'},mem=()=>null;"+R("plan.js")+";({checkKey,PLAN,needPro})",c);
let n=0,bad=0;const T=(t,a,b)=>{n++;a=JSON.stringify(a);b=JSON.stringify(b);if(a!==b){bad++;console.log("NG",t,"\n  結果",a,"\n  期待",b)}},A={filler:1,punct:1,style:1};
for(const[a,b]of[["えーと、明日の会議なんですけど","明日の会議なのですが。"],["あのー 資料をお送りします","資料をお送りします。"],["あの人が担当です","あの人が担当です。"],["そのまま進めてください","そのまま進めてください。"],["お名前は?。","お名前は?"],["確認してます","確認しています。"],["電話番号は090の1234の5678です","電話番号は090の1234の5678です。"],["明日の、明日の午後です","明日の午後です。"],["3、3です","3、3です。"],["じゃあ、10時にします","では、10時にします。"],["こっちゃんと呼んでます","こっちゃんと呼んでいます。"],["すいません、やっぱり15時でお願いします","すみません、やはり15時でお願いします。"],["えーと","" ],["絵とか写真とか","絵とか写真とか。"],["ええ、そうです","ええ、そうです。"],["あと、請求書も必要です","また、請求書も必要です。"],["2、3日かかりますけど、大丈夫ですか?","2、3日かかりますが、大丈夫ですか?"],["照らしてるんです","照らしているのです。"],["買ってる","買っている。"]])T(a,P.polish(a,A),b);
T("何も選ばないと変えない",P.polish("えーと、テストですけど",{}),"えーと、テストですけど");T("用語",P.polish("石川さんとサンプル社",{dict:P.parseDict("サンプル社=株式会社サンプル\n石川=石河\nだめな行")}),"石河さんと株式会社サンプル");T("用語が自分を含んでも止まる",P.polish("AとA",{dict:[["A","AA"]]}),"AAとAA");
const L=[{t:0,d:2,who:"A",text:"見積書は1月20日までに"},{t:2.5,d:1,who:"A",text:"お送りします"},{t:4,d:1,who:"B",text:"お願いします"},{t:3700.25,d:2,who:"",text:"=1+1は\"式\"です"}];
T("つなぐ",P.joinLines(L).map(x=>x.text),["見積書は1月20日までに、お送りします","お願いします",'=1+1は"式"です']);T("元を変えない",L[0].text,"見積書は1月20日までに");
T("文字",P.toTxt(L.slice(0,1),true),"[00:00] A: 見積書は1月20日までに");T("字幕",P.toSrt(L.slice(3)),'1\r\n01:01:40,250 --> 01:01:42,250\r\n=1+1は"式"です\r\n');T("表",P.toCsv(L.slice(3)).split("\r\n")[1],'"1:01:40","1:01:42","","\'=1+1は""式""です"');
T("要点",P.points([{t:0,text:"見積書は1月20日までに送付します"},{t:1,text:"送付していただけますか?"},{t:2,text:"はい"}]).map(x=>[x[0],x[1].map(y=>y.i)]),[["これからすること",[0]],["日付・期限",[0]]]);
{const e=fs.readFileSync(new URL("app/index.html",import.meta.url),"utf8").match(/<script id="engine">([\s\S]*?)<\/script>/)[1],X=vm.runInNewContext(e+";({FORMS,PRESETS,parseForm,parseCfg,extract})",{URL,Object});
for(const n in X.FORMS){const f=X.parseForm(X.FORMS[n]);T("ひな形 "+n,[f.bad,X.parseCfg(X.PRESETS[n],f.show).bad],[[],[]])}
const f=X.parseForm(X.FORMS["会議・打ち合わせ"]),r=X.extract("自: 次回は1月20日の午後3時からにします\n客: 見積書は来週までに送ります\n自: 予算が足りないのが課題です","2026-12-31",f.own).res;T("会議",f.show.map(([k])=>r[k].value),["2027-01-20","15:00から","次回は1月20日の午後3時からにします","見積書は来週までに送ります","予算が足りないのが課題です"])}
const k=make(),k2=make(),s=issue(k.pem,"株式会社みほん","2027-12-31");
T("正しいキー",await K.checkKey(s,k.pub,"2027-01-01"),{who:"株式会社みほん",to:"2027-12-31"});T("期限切れ",await K.checkKey(s,k.pub,"2028-01-01"),"利用キーの期限が切れています(2027-12-31まで)");T("別の鍵",await K.checkKey(s,k2.pub,"2027-01-01"),"この利用キーは使えません");
const z=s.split(".");z[1]=Buffer.from(JSON.stringify({who:"偽",to:"2099-12-31"})).toString("base64url");T("書き換え",await K.checkKey(z.join("."),k.pub,"2027-01-01"),"この利用キーは使えません");T("でたらめ",await K.checkKey("abc",k.pub,"2027-01-01"),"利用キーの形が違います");
T("販売前は全部使える",[K.PLAN.mode,K.needPro("form")],["trial",""]);console.log(`推敲と利用キー ${n-bad}/${n}`);process.exit(bad?1:0);
