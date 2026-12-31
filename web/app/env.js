// 版と置き場所。テスト環境では build_web.py が env と model を書き換える
const APP={v:"0.9",env:"prod",model:"./model/"};
const mem=(k,v)=>{const p=(APP.env==="test"?"cxt-":"cx-")+k;try{if(v===undefined)return JSON.parse(localStorage.getItem(p));if(v===null)localStorage.removeItem(p);else localStorage.setItem(p,JSON.stringify(v))}catch(e){return null}};
