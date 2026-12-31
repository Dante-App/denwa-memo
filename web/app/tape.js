// 通話の録音(左=相手、右=自分のWAV)と、聞き取る時間帯の判定。画面の部品は使わない
import{SR}from"./seg.js";
// 10秒ずつ Blob にして、メモリーではなくブラウザの一時ファイルに置かせる
export class Tape{
  constructor(){this.b=[];this.n=0;this.at=0;this.q=[];this.m=0}
  push([a,b]){const o=new Int16Array(a.length*2);for(let i=0;i<a.length;i++){o[2*i]=a[i];o[2*i+1]=b[i]}this.q.push(o);this.m+=a.length;this.n+=a.length;if(this.m>=10*SR)this.pack()}
  pack(){if(this.m){this.b.push({s:this.n-this.m,n:this.m,f:new Blob(this.q)});this.q=[];this.m=0}}
  drop(to){while(this.b.length&&this.b[0].s+this.b[0].n<=to)this.b.shift()}
  wav(from,to){this.pack();from=Math.max(this.b[0]?.s??0,Math.floor(from));to=Math.min(this.n,Math.floor(to));const P=[];let n=0;
    for(const x of this.b){const a=Math.max(from,x.s),z=Math.min(to,x.s+x.n);if(z>a){P.push(x.f.slice((a-x.s)*4,(z-x.s)*4));n+=z-a}}
    const h=new DataView(new ArrayBuffer(44)),w=(i,s)=>[...s].forEach((c,j)=>h.setUint8(i+j,c.charCodeAt(0)));w(0,"RIFF");h.setUint32(4,36+n*4,true);w(8,"WAVEfmt ");h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,2,true);h.setUint32(24,SR,true);h.setUint32(28,SR*4,true);h.setUint16(32,4,true);h.setUint16(34,16,true);w(36,"data");h.setUint32(40,n*4,true);
    return{blob:new Blob([h,...P],{type:"audio/wav"}),from:from/SR,secs:n/SR}}
}
// win={a:始まりの分,b:終わりの分,wd:平日だけ}。終わりが始まりより前なら、日をまたぐ
export function open(win,d){if(!win)return true;const m=d.getHours()*60+d.getMinutes(),night=win.b<=win.a,on=night?m>=win.a||m<win.b:m>=win.a&&m<win.b;if(!on||!win.wd)return on;const w=(d.getDay()+(night&&m<win.b?6:0))%7;return w>0&&w<6}
