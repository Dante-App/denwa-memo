// 有料プランの利用キーを作る道具(運営者の手元だけで使う)。秘密鍵はリポジトリに入れない
//   鍵を作る(1回だけ): node tools/license.mjs new 秘密鍵の保存先.pem
//   利用キーを作る:     node tools/license.mjs issue 秘密鍵.pem "契約者名" 2027-12-31
import{generateKeyPairSync,createPrivateKey,sign}from"node:crypto";import fs from"node:fs";
const u=b=>Buffer.from(b).toString("base64url");
export const make=()=>{const{publicKey,privateKey}=generateKeyPairSync("ec",{namedCurve:"P-256"});return{pub:publicKey.export({type:"spki",format:"der"}).toString("base64"),pem:privateKey.export({type:"pkcs8",format:"pem"})}};
export const issue=(pem,who,to)=>{if(!/^\d{4}-\d\d-\d\d$/.test(to))throw new Error("期限は 2027-12-31 の形で書いてください");const h="denwa1."+u(JSON.stringify({who,to}));return h+"."+u(sign("sha256",Buffer.from(h),{key:createPrivateKey(pem),dsaEncoding:"ieee-p1363"}))};
if(process.argv[1]===new URL(import.meta.url).pathname){const[,,c,f,who,to]=process.argv;
  if(c==="new"&&f){if(fs.existsSync(f))throw new Error("同じ名前のファイルがあります。上書きしません");const k=make();fs.writeFileSync(f,k.pem,{mode:0o600});console.log("公開鍵(web/app/plan.js の PLAN_KEY に入れる):\n"+k.pub)}
  else if(c==="issue"&&to)console.log(issue(fs.readFileSync(f,"utf8"),who,to));else console.log("使い方はこのファイルの先頭を見てください")}
