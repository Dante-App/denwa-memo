// 録音の切り出しと、聞き取る時間帯の試験
import{Tape,open}from"./web/app/tape.js";let n=0,bad=0;const T=(t,a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b)){bad++;console.log("NG",t,JSON.stringify(a),JSON.stringify(b))}};
const t=new Tape();for(let k=0;k<400;k++)t.push([new Int16Array(1600).fill(k),new Int16Array(1600).fill(-k)]); // 40秒
t.drop(12*16000);T("古い分を捨てる",t.b[0].s,10*16000);
const w=t.wav(15*16000,32*16000),v=new DataView(await w.blob.arrayBuffer());T("位置と長さ",[w.from,w.secs,w.blob.size,v.getUint32(40,true)],[15,17,44+17*64000,17*64000]);
T("左右の中身",[v.getInt16(44,true),v.getInt16(46,true),v.getInt16(v.byteLength-4,true)],[150,-150,319]);T("範囲の外は詰める",t.wav(0,1e9).secs,30);
const d=s=>new Date(s),D={a:540,b:1080,wd:true},N={a:1320,b:360,wd:true}; // 2027-01-04は月曜
for(const[a,win,b]of[["2027-01-04T09:00",D,true],["2027-01-04T08:59",D,false],["2027-01-04T18:00",D,false],["2027-01-03T10:00",D,false],["2027-01-03T10:00",{...D,wd:false},true],["2027-01-08T23:00",N,true],["2027-01-09T05:00",N,true],["2027-01-04T05:00",N,false],["2027-01-04T12:00",N,false],["2027-01-03T03:00",null,true]])T(a,open(win,d(a)),b);
console.log(`録音と時間帯 ${n-bad}/${n}`);process.exit(bad?1:0);
