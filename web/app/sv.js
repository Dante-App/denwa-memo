// 外国語の音声認識(SenseVoice)の前後の計算。特徴量はkaldiのfbankと同じ
const N=512,W=400,H=160,B=80;
const win=Float64Array.from({length:W},(_,i)=>.54-.46*Math.cos(2*Math.PI*i/(W-1))),m=f=>1127*Math.log(1+f/700);
const mel=(()=>{const lo=m(20),d=(m(8000)-lo)/(B+1);return Array.from({length:B},(_,b)=>{const a=lo+b*d,c=a+d,e=c+d,w=[];let s=-1;for(let k=0;k<N/2;k++){const x=m(k*16000/N);if(x>a&&x<e){if(s<0)s=k;w.push(x<=c?(x-a)/d:(e-x)/d)}}return[Math.max(s,0),Float64Array.from(w)]})})();
const rev=new Uint16Array(N),cs=new Float64Array(N/2),sn=new Float64Array(N/2),re=new Float64Array(N),im=new Float64Array(N);
for(let i=0;i<N;i++){let r=0;for(let b=0;b<9;b++)r|=((i>>b)&1)<<(8-b);rev[i]=r}for(let i=0;i<N/2;i++){cs[i]=Math.cos(2*Math.PI*i/N);sn[i]=-Math.sin(2*Math.PI*i/N)}
function fft(x){for(let i=0;i<N;i++){re[i]=x[rev[i]];im[i]=0}for(let s=2;s<=N;s*=2){const h=s/2,t=N/s;for(let i=0;i<N;i+=s)for(let j=0;j<h;j++){const c=cs[j*t],d=sn[j*t],a=i+j,b=a+h,u=re[b]*c-im[b]*d,v=re[b]*d+im[b]*c;re[b]=re[a]-u;im[b]=im[a]-v;re[a]+=u;im[a]+=v}}}
export function fbank(x,mean,vari){ // 7コマを6コマおきに重ねて [T,560]
  const n=x.length<W?1:Math.floor((x.length-W)/H)+1,F=new Float32Array(n*B),f=new Float64Array(N);
  for(let t=0;t<n;t++){f.fill(0);let s=0;for(let i=0;i<W;i++){f[i]=(x[t*H+i]||0)*32768;s+=f[i]}s/=W;for(let i=0;i<W;i++)f[i]-=s;for(let i=W-1;i>0;i--)f[i]-=.97*f[i-1];f[0]-=.97*f[0];for(let i=0;i<W;i++)f[i]*=win[i];fft(f);
    for(let b=0;b<B;b++){const[s0,w]=mel[b];let e=0;for(let k=0;k<w.length;k++){const q=s0+k;e+=w[k]*(re[q]*re[q]+im[q]*im[q])}F[t*B+b]=Math.log(Math.max(e,1.1920929e-7))}}
  const T=Math.ceil(n/6),o=new Float32Array(T*560);for(let t=0;t<T;t++)for(let k=0;k<7;k++){const i=Math.min(n-1,Math.max(0,t*6+k-3));for(let b=0;b<B;b++){const j=k*B+b;o[t*560+j]=(F[i*B+b]+mean[j])*vari[j]}}
  return{data:o,T}}
export const LANG={auto:0,zh:3,en:4,yue:7,ja:11,ko:12};
// 出力のかたまりを文字にする。英語はバイト単位の語彙がないので、そのままつなぐ
export function words(d,T,V,TOK){let p=-1,s="",tag=[];for(let t=0;t<T;t++){let k=0;for(let v=1;v<V;v++)if(d[t*V+v]>d[t*V+k])k=v;if(k!==p&&k!==0){const w=TOK[k];/^<\|.*\|>$/.test(w)?tag.push(w.slice(2,-2)):s+=w}p=k}
  return{text:s.replace(/▁/g," ").replace(/\s+/g," ").trim(),lang:tag[0]||""}}
