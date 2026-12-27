// お客様の音と自分の音を同じ時刻でそろえ、0.1秒ごとに認識の係へ渡す
class Tap extends AudioWorkletProcessor{
  constructor(){super();this.fresh();this.port.onmessage=e=>{this.out=e.data}}
  fresh(){this.n=0;this.b=[new Int16Array(1600),new Int16Array(1600)]}
  process(inp){
    for(let i=0;i<128;i++){
      for(let c=0;c<2;c++){const ch=inp[c]||[];let v=0;for(const a of ch)v+=a[i]/ch.length;this.b[c][this.n]=Math.max(-1,Math.min(1,v))*32767}
      if(++this.n===1600){if(this.out)this.out.postMessage(this.b,this.b.map(x=>x.buffer));this.fresh()}}
    return true}
}
registerProcessor("tap",Tap);
