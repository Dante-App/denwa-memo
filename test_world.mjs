// 外国語の画面で使う、定型文・数字の書き直し・食い違いの確認の試験
import{createRequire}from"node:module";import fs from"node:fs";import vm from"node:vm";
const m={exports:{}};vm.runInNewContext(fs.readFileSync(new URL("web/app/phrase.js",import.meta.url),"utf8"),{module:m});const{PH,phrase,plain,easy,mid,joinNum,after,numsOk,split}=m.exports;
let n=0,bad=0;const T=(t,a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b)){bad++;console.log("NG",t,JSON.stringify(a),JSON.stringify(b))}};
for(const[g,x]of Object.entries(PH))for(const r of x){T("3か国語がそろう "+r[0],r.length===4&&r.every(Boolean)&&/[a-z]/.test(r[1])&&/[一-龥]/.test(r[2])&&/[가-힣]/.test(r[3]),true);T("定型文を引ける "+r[0],phrase(r[0],"en"),r[1])}
T("言い回しの違い",phrase("はい、少々お待ち下さい","en"),"One moment, please.");T("質問は別の文",phrase("担当の者に代わりますか","en"),"");
for(const[a,b]of[["12万6千円です","126,000円です"],["1台1万5千円","1台15,000円"],["5千円","5,000円"],["080-1234-5678","080-1234-5678"],["第一営業所","第一営業所"],["1月1六日","1月16日"],["千葉県千代田区3丁目","千葉県千代田区3丁目"],["1億2千万円","1億2000万円"]])T("数字 "+a,plain(a),b);
for(const[a,b]of[["明後日の15時に伺います","2日後の午後3時に訪問します"],["土日は休みです","土曜日と日曜日は休みです"],["2時間ほどです","2時間ほどです"],["13時間かかります","13時間かかります"],["13時から","午後1時から"]])T("言い換え "+a,easy(a),b);
T("円を元にしない",after("50円です","费用为50元","ja","zh"),"费用为50日元");T("人民元の話は変えない",after("It is 50 yuan","50元","en","zh"),"50元");T("英語の円",mid("It costs ¥126,000 at 3 pm"),"It costs 126,000 yen at 3 p.m.");
T("切れた番号",joinNum("0,9,0,1,2,3,4,5,6,7,8"),"09012345678");T("3つまではつながない",joinNum("1, 2, 3"),"1, 2, 3");
for(const[a,b,c]of[["15時に伺います","at 3 p.m.",true],["126,000円","126000 yen",true],["080-1234-5678","080-1234-5679",false],["3月25日","March 25th",true],["5000円","500 yen",false],["12日","December 12",true]])T("食い違い "+a,numsOk(a,b),c);
T("文に分ける",split("はい。いくらですか?3.5kmです"),["はい。","いくらですか?","3.5kmです"]);
{const a=fs.readFileSync(new URL("web/app/phrase.js",import.meta.url),"utf8").match(/const mid=t=>(.*);/)[1],b=fs.readFileSync(new URL("web/app/trans.js",import.meta.url),"utf8").match(/self\.mid=t=>(.*?); \/\//)[1];T("2か所の書き直しが同じ",a,b)}
console.log(`外国語 ${n-bad}/${n}`);process.exit(bad?1:0);
