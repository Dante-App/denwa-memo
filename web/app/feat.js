// NeMo用のメル特徴量(kaldi-native-fbank と同じ計算)。純粋な計算だけ
const N=512,W=400,H=160,B=80;
const win=Float64Array.from({length:W},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/W));
const mel=(()=>{const f2m=f=>f<1000?f/(200/3):15+Math.log(f/1000)/(Math.log(6.4)/27),m2f=m=>m<15?m*200/3:1000*Math.exp((m-15)*Math.log(6.4)/27);
  const hi=f2m(8000),p=Array.from({length:B+2},(_,i)=>m2f(hi*i/(B+1)));
  return Array.from({length:B},(_,b)=>{const[a,c,d]=[p[b],p[b+1],p[b+2]],w=[];let s=-1;for(let k=0;k<=N/2;k++){const f=k*16000/N,v=Math.max(0,Math.min((f-a)/(c-a),(d-f)/(d-c)))*2/(d-a);if(v>0){if(s<0)s=k;w.push(v)}}return[Math.max(s,0),Float64Array.from(w)]})})();
const rev=new Uint16Array(N),cs=new Float64Array(N/2),sn=new Float64Array(N/2);
for(let i=0;i<N;i++){let r=0;for(let b=0;b<9;b++)r|=((i>>b)&1)<<(8-b);rev[i]=r}for(let i=0;i<N/2;i++){cs[i]=Math.cos(2*Math.PI*i/N);sn[i]=-Math.sin(2*Math.PI*i/N)}
const re=new Float64Array(N),im=new Float64Array(N);
function fft(x){for(let i=0;i<N;i++){re[i]=x[rev[i]];im[i]=0}
  for(let s=2;s<=N;s*=2){const h=s/2,t=N/s;for(let i=0;i<N;i+=s)for(let j=0;j<h;j++){const c=cs[j*t],d=sn[j*t],a=i+j,b=a+h,u=re[b]*c-im[b]*d,v=re[b]*d+im[b]*c;re[b]=re[a]-u;im[b]=im[a]-v;re[a]+=u;im[a]+=v}}}
export function features(x){
  const T=Math.floor((x.length+H/2)/H),o=new Float32Array(B*T),fr=new Float64Array(N),n=x.length;
  for(let t=0;t<T;t++){let st=t*H+H/2-W/2;fr.fill(0);
    for(let i=0;i<W;i++){let j=st+i;while(j<0||j>=n)j=j<0?-j-1:2*n-1-j;fr[i]=x[j]*win[i]}
    fft(fr);for(let b=0;b<B;b++){const[s,w]=mel[b];let e=0;for(let k=0;k<w.length;k++){const q=s+k;e+=w[k]*(re[q]*re[q]+im[q]*im[q])}o[b*T+t]=Math.log(Math.max(e,1.1920929e-7))}}
  for(let b=0;b<B;b++){let m=0,v=0;for(let t=0;t<T;t++)m+=o[b*T+t];m/=T;for(let t=0;t<T;t++)v+=(o[b*T+t]-m)**2;const s=Math.sqrt(v/T)+1e-5;for(let t=0;t<T;t++)o[b*T+t]=(o[b*T+t]-m)/s}
  return{data:o,T}}
