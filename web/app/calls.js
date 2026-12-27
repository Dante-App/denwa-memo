// 通話の始まりと終わりを判断し、お客様ごとに分ける。音も画面も扱わない純粋な計算だけ
export const RULE={greet:"お電話ありがとうございます、お電話いただきありがとうございます",close:"失礼いたします、失礼します、失礼致します、しつれいいたします、しつれいします、ありがとうございました、ごめんください",
  hold:"少々お待ち、お待ちください、お待ちいただ、保留",afterClose:5,quiet:60,onHold:300};
const nz=s=>s.normalize("NFKC").replace(/[\s、。,.!?!?ー〜]/g,""),words=s=>s.split(/[、,\n]/).map(nz).filter(Boolean),has=(t,w)=>w.some(x=>t.includes(x));
export class Calls{
  constructor(emit,rule){this.emit=emit;this.id=0;this.c=null;this.rule(rule||RULE)}
  rule(r){this.r={...RULE,...r};this.g=words(this.r.greet);this.x=words(this.r.close);this.h=words(this.r.hold)}
  get active(){return !!this.c}
  end(l){return l.t+l.d}
  open(lines){this.c={id:++this.id,lines,shown:false};this.show()}
  show(live=true){const c=this.c,w=new Set(c.lines.map(l=>l.who));if(!c.shown&&!(w.has("客")&&w.has("自")))return;c.shown=true;this.emit({id:c.id,live,lines:c.lines.slice()})}
  finish(){if(!this.c)return;this.show(false);this.c=null}
  limit(){ // 今の通話で、何秒の無音を終わりとみなすか
    const L=this.c.lines,n=L.length;let lim=this.c.shown?this.r.quiet:30;
    for(let i=n-1;i>=Math.max(0,n-3);i--){const t=nz(L[i].text);if(has(t,this.h)){lim=this.r.onHold;break}if(has(t,this.x)){lim=this.r.afterClose;break}}
    return lim}
  last(){return Math.max(...this.c.lines.map(l=>this.end(l)))}
  add(l){
    if(this.c&&l.t-this.last()>this.limit())this.finish();
    if(!this.c)return this.open([l]);
    const L=this.c.lines;let i=L.length;while(i&&L[i-1].t>l.t)i--;L.splice(i,0,l);
    // 自分の名乗りが途中で出たら、次のお客様とみなす
    if(l.who==="自"&&has(nz(l.text),this.g)){
      const b=L.slice(0,i),w=new Set(b.map(x=>x.who));let c=-1;b.forEach((x,j)=>{if(has(nz(x.text),this.x))c=j});
      const gap=b.length?l.t-Math.max(...b.map(x=>this.end(x))):0;
      if(w.size===2&&(c>=0&&c>=b.length-4||gap>=2.5)){
        let k=i;for(let j=Math.max(c,0)+1;j<i;j++)if(L[j].t-this.end(L[j-1])>=2&&L.slice(j,i).every(x=>x.who==="客")){k=j;break}
        const next=L.splice(k);this.finish();return this.open(next)}}
    this.show()}
  tick(now,busy){if(this.c&&!busy&&now-this.last()>this.limit())this.finish()}
}
