// 発言の区切りと声の測定(PC版 app.py と同じ計算)。ブラウザの機能は使わない
export const SR=16000,PRE=.5,POST=.5;
const pct=(a,p)=>{const s=Float64Array.from(a).sort(),k=(s.length-1)*p/100,i=Math.floor(k);return s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(k-i)};
const rms=(x,h)=>{const n=Math.floor(x.length/h),e=new Float64Array(n);for(let i=0;i<n;i++){let s=0;for(let j=i*h;j<i*h+h;j++)s+=x[j]*x[j];e[i]=Math.sqrt(s/h)}return e};
export function quietSplit(x,floor,sil){
  const h=320,r=rms(x,h),n=r.length;if(n<10)return[[0,x.length]];
  const e=r.map((_,i)=>{let s=0;for(let j=-2;j<=2;j++)s+=r[Math.min(n-1,Math.max(0,i+j))];return s/5}),th=Math.max(.0015,floor*1.35,.06*pct(e,95)),o=[];let a=-1,b=-1;
  for(let i=0;i<n;i++)if(e[i]>th){if(a<0)a=i;else if(i-b>sil*SR/h){o.push([a,b+1]);a=i}b=i}
  if(a<0)return[[0,x.length]];o.push([a,b+1]);const q=o.filter(([s,t])=>t-s>=5).map(([s,t])=>[s*h,t*h]);return q.length?q:[[0,x.length]]}
export function floorOf(x){const e=rms(x,320).filter(v=>v>1e-4);return e.length>50?pct(e,15):0}
// 声の高さの中央(半音)・幅・大きさ(dB)。大きさは高さが測れなくても返す
export function voice(x){
  const r=rms(x,320),e=r.length>=10?Math.round(200*Math.log10(Math.max(1e-5,pct(r,90))))/10:null,v=pitch(x);return{sd:v?v.sd:null,f0:v?v.f0:null,e}}
function pitch(x){
  const w=640,hop=320,lo=40,hi=267; // 60〜400Hz
  if(x.length<w*10)return null;
  const win=Float64Array.from({length:w},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(w-1))),ac=(f,k)=>{let s=0;for(let i=0;i+k<w;i++)s+=f[i]*f[i+k];return s},g=[];for(let k=0;k<=hi;k++)g[k]=ac(win,k);
  const F=[],E=[];for(let i=0;i+w<=x.length;i+=hop){const f=win.map((v,j)=>v*x[i+j]);let s=0;for(const v of f)s+=v*v;F.push(f);E.push(Math.sqrt(s/w))}
  const th=Math.max(.003,.25*pct(E,90)),st=[];
  F.forEach((f,i)=>{if(E[i]<=th)return;const z0=ac(f,0)+1e-12,z=[];let top=0;for(let k=lo;k<hi;k++){const v=ac(f,k)/z0/(g[k]/g[0]+1e-3);z.push(v);if(v>top)top=v}
    if(top<=.6)return;for(let j=1;j<z.length-1;j++)if(z[j]>=z[j-1]&&z[j]>=z[j+1]&&z[j]>=.88*top){st.push(12*Math.log2(SR/(j+lo)));break}});
  if(st.length<10)return null;const m=pct(st,50),q=st.filter((v,i)=>{const r=[];for(let j=-2;j<=2;j++)r.push(st[Math.min(st.length-1,Math.max(0,i+j))]);return Math.abs(v-m)<9&&Math.abs(v-pct(r,50))<3});
  if(q.length<10)return null;const a=q.reduce((s,v)=>s+v,0)/q.length;return{f0:Math.round(pct(q,50)*10)/10,sd:Math.round(Math.sqrt(q.reduce((s,v)=>s+(v-a)**2,0)/q.length)*100)/100}}
// 声の有無の確率を1窓(512点)ずつ受け取り、発言の範囲を返す
export class Gate{
  constructor(){this.on=false;this.a=0;this.run=0;this.quiet=0}
  push(p,i,cfg){ // i=窓の先頭の位置
    const neg=Math.max(cfg.th-.15,.01),W=512;
    if(!this.on){if(p>cfg.th){if(!this.run)this.a=i;this.run+=W;if(this.run>=.1*SR){this.on=true;this.quiet=0}}else this.run=0;return null}
    if(p<neg)this.quiet+=W;else if(p>cfg.th)this.quiet=0;else if(this.quiet)this.quiet+=W;
    const e=i+W;if(this.quiet>=cfg.sil*SR){this.on=false;this.run=0;return[this.a,e-this.quiet+W]}
    if(e-this.a>=18*SR){const r=[this.a,e];this.a=e;this.quiet=0;return r}
    return null}
  flush(end){if(!this.on)return null;this.on=false;this.run=0;return[this.a,end]}
}
