// 接客でよく使う文と、その訳。翻訳の計算より先にここを見る。決まり文句は直訳すると失礼になったり意味が変わったりするため
const PH={"はじめ":[
["お電話ありがとうございます。","Thank you for calling.","感谢您的来电。","전화 주셔서 감사합니다."],
["少しだけ日本語が分かりますか?","Do you speak a little Japanese?","您会说一点日语吗?","일본어를 조금 하실 수 있나요?"],
["翻訳を使ってお話しします。ゆっくり短くお話しください。","I'm using a translation tool. Please speak slowly and in short sentences.","我正在使用翻译工具。请您慢慢说,每句话尽量简短。","번역 도구를 사용하고 있습니다. 천천히 짧게 말씀해 주세요."],
["この通話は、対応の確認のために記録しています。","This call is being recorded so we can check the details later.","为确认服务内容,本次通话将被记录。","이 통화는 상담 내용 확인을 위해 기록됩니다."],
["ご用件をお聞かせください。","How may I help you?","请问您有什么事?","무엇을 도와드릴까요?"]],
"確かめる":[
["お名前をお願いします。","May I have your name, please?","请问您贵姓?","성함이 어떻게 되시나요?"],
["お名前のつづりを教えてください。","Could you spell your name, please?","请告诉我您的名字怎么写。","성함의 철자를 알려 주세요."],
["お電話番号をお願いします。","May I have your phone number, please?","请告诉我您的电话号码。","전화번호를 알려 주세요."],
["ご住所をお願いします。","May I have your address, please?","请告诉我您的地址。","주소를 알려 주세요."],
["ご希望の日にちはいつですか?","What date would you prefer?","您希望哪一天?","원하시는 날짜가 언제인가요?"],
["ご希望の時間は何時ですか?","What time would you prefer?","您希望几点?","원하시는 시간은 몇 시인가요?"],
["何階にお住まいですか?","Which floor do you live on?","您住在几楼?","몇 층에 사시나요?"],
["エレベーターはありますか?","Is there an elevator in the building?","楼里有电梯吗?","건물에 엘리베이터가 있나요?"],
["家の前にトラックを停められますか?","Is there space to park a truck in front of your home?","您家门前可以停卡车吗?","집 앞에 트럭을 세울 수 있나요?"],
["本人確認のため、生年月日を教えてください。","To confirm your identity, please tell me your date of birth.","为了核实您的身份,请告诉我您的出生日期。","본인 확인을 위해 생년월일을 말씀해 주세요."],
["メールアドレスを教えてください。","May I have your email address, please?","请告诉我您的电子邮箱地址。","이메일 주소를 알려 주세요."],
["ご予約番号はありますか?","Do you have a reservation number?","您有预约号码吗?","예약 번호가 있으신가요?"],
["今のお話で合っていますか?","Is that correct?","这样对吗?","맞습니까?"]],
"聞き直す":[
["もう一度お願いします。","Could you say that again, please?","请您再说一遍。","다시 한번 말씀해 주세요."],
["もう少しゆっくりお願いします。","Could you speak a little more slowly, please?","请您说慢一点。","조금만 천천히 말씀해 주세요."],
["お声が遠いようです。","I'm sorry, I can't hear you very well.","不好意思,我听不太清楚。","죄송하지만 잘 들리지 않습니다."],
["数字を1つずつお願いします。","Please say the numbers one by one.","请把数字一个一个地说。","숫자를 하나씩 말씀해 주세요."]],
"案内する":[
["少々お待ちください。","One moment, please.","请稍等。","잠시만 기다려 주세요."],
["お待たせいたしました。","Thank you for waiting.","让您久等了。","기다려 주셔서 감사합니다."],
["担当の者に代わります。","I'll transfer you to the person in charge.","我帮您转接给负责人。","담당자에게 연결해 드리겠습니다."],
["担当の者から折り返しお電話いたします。","The person in charge will call you back.","负责人会给您回电话。","담당자가 다시 전화드리겠습니다."],
["折り返しお電話いたします。","We will call you back.","我们会给您回电话。","다시 전화드리겠습니다."],
["確認してからご連絡いたします。","We will check and get back to you.","我们确认后再联系您。","확인한 후 연락드리겠습니다."],
["何時ごろのお電話がよろしいですか?","What time would be good for us to call you?","几点给您打电话比较方便?","몇 시쯤 전화드리면 될까요?"],
["担当者は席を外しております。","The person in charge is not available at the moment.","负责人现在不在座位上。","담당자가 지금 자리에 없습니다."],
["在庫がございません。","I'm sorry, it is out of stock.","非常抱歉,目前缺货。","죄송하지만 재고가 없습니다."],
["追加料金がかかります。","There will be an additional charge.","需要另外收费。","추가 요금이 있습니다."],
["貴重品はお客様ご自身でお運びください。","Please carry your valuables with you.","贵重物品请您自行携带。","귀중품은 직접 옮겨 주세요."],
["日本語が分かる方はいらっしゃいますか?","Is there anyone with you who speaks Japanese?","您身边有会说日语的人吗?","주변에 일본어를 하시는 분이 계신가요?"],
["金額は税込みです。","The price includes tax.","价格含税。","가격은 세금이 포함된 금액입니다."],
["申し訳ございません。","We are very sorry.","非常抱歉。","대단히 죄송합니다."],
["申し訳ございませんが、できません。","I'm sorry, but we are unable to do that.","非常抱歉,我们无法办理。","죄송하지만 불가능합니다."]],
"終わり":[
["ほかにご質問はありますか?","Do you have any other questions?","您还有其他问题吗?","다른 질문이 있으신가요?"],
["お電話ありがとうございました。失礼いたします。","Thank you for calling. Goodbye.","感谢您的来电,再见。","전화 주셔서 감사합니다. 안녕히 계세요."]]};
const LGN={ja:"日本語",en:"英語",zh:"中国語",ko:"韓国語",yue:"広東語"},LGI={en:1,zh:2,ko:3};
const bareP=s=>s.normalize("NFKC").replace(/[\s、。,.!?]/g,"").replace(/いただけますか$|いただけますでしょうか$/,"ください").replace(/お願い(?:いたし|致し|し)ます$/,"お願いします").replace(/^(?:はい|それでは|では|かしこまりました|承知しました|承知いたしました)/,"").replace(/でしょうか$/,"ですか").replace(/申し訳ありません/,"申し訳ございません").replace(/お待ち下さい/,"お待ちください");
const PHM=new Map(Object.values(PH).flat().map(r=>[bareP(r[0]),r]));
const phrase=(t,to)=>{const r=PHM.get(bareP(t));return r&&LGI[to]?r[LGI[to]]:""};
// 「12万6千円」のような書き方は訳し間違えやすいので、先に数字だけの形へそろえる
const KN={一:1,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,〇:0};
const plain=t=>t.normalize("NFKC").replace(/(?<=\d)[一二三四五六七八九〇](?=[\d月日時分円万千番号])|(?<![一-龥])[一二三四五六七八九](?=[月時]\d|[月日時分円万千]?\d)/g,c=>KN[c]).replace(/(\d+(?:\.\d+)?)万(?:(\d+)千)?(?!\d*万)(\d{1,4})?/g,(a,m,s,r)=>String(Math.round(m*1e4)+(s?s*1e3:0)+(r?+r:0))).replace(/(?<!\d)(\d)千(\d{1,3})?(?!\d)/g,(a,s,r)=>String(s*1e3+(r?+r:0))).replace(/(\d{4,})(?=円)/g,x=>Number(x).toLocaleString("en-US"));
// 実際に訳し間違えた言い方を、間違えにくい日本語へ言い換えてから訳す
const EASY=[[/(?:明後日|あさって)/g,"2日後"],[/明々後日|しあさって/g,"3日後"],[/一昨日|おととい/g,"2日前"],[/土日/g,"土曜日と日曜日"],[/(?<!\d)(1[3-9]|2[0-3])時(?!間)/g,(a,h)=>"午後"+(h-12)+"時"],[/午後午後/g,"午後"],[/担当者|担当の者/g,"担当スタッフ"],[/(?<=[時分日に前後で])伺います/g,"訪問します"],[/お伺い(?:いた|致)?します/g,"訪問します"],[/電源は?が?入り/g,"電源がつき"],[/在庫/g,"商品の在庫"],[/引越(?!し)/g,"引っ越し"],[/いたしま/g,"しま"],[/ございます/g,"あります"],[/承りま/g,"受け付けま"]];
const easy=t=>EASY.reduce((s,[a,b])=>s.replace(a,b),plain(t));
// 途中で英語を通すときの直し。聞き取りで「0,9,0,1…」と切れた番号はつなぐ
const mid=t=>t.replace(/(?:JPY|¥)\s?([\d,]*\d)/g,"$1 yen").replace(/(\d)\s?yen\b/g,"$1 yen").replace(/yen yen/g,"yen").replace(/\b(\d) ?pm\b/g,"$1 p.m.").replace(/\b(\d+) ?am\b/g,"$1 a.m.");
const joinNum=t=>t.replace(/(?<!\d)\d(?:[,、 ]\s?\d(?!\d)){3,}/g,x=>x.replace(/\D/g,""));
// 訳した後の直し。日本の会話なので、中国語で「円」が「元」に変わるのを防ぐ
const after=(src,out,from,to)=>{out=out.normalize("NFC").replace(/￥/g,"¥");if(from==="ja"&&to==="zh"&&/円/.test(src))out=out.replace(/(?<!日)元/g,"日元").replace(/(?:JPY|¥)\s?([\d,]+)(?!日元|\d|,)/g,"$1日元");if(to==="en")out=mid(out);if(to==="ko")out=out.replace(/(?:JPY|¥)\s?([\d,]*\d)(?!엔)/g,"$1엔");if(to==="ja")out=out.replace(/(?:JPY|¥)\s?([\d,]*\d)(?!円)/g,"$1円");return out.trim()};
const numsOf=t=>{const W={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,January:1,February:2,March:3,April:4,May:5,June:6,July:7,August:8,September:9,October:10,November:11,December:12};
  return(plain(t).replace(/(?<=\d),(?=\d{3})/g,"").replace(/[A-Za-z]+/g,w=>W[w]??W[w[0].toUpperCase()+w.slice(1).toLowerCase()]??w).match(/\d+/g)||[]).map(Number)};
// 電話番号や金額など、2桁以上の数字が訳の中に残っていなければ印を付ける(時刻は12時間表記も認める)
const numsOk=(a,b)=>{const B=numsOf(b),A=numsOf(a);return A.filter(n=>n>9).every(n=>B.includes(n)||n<=24&&B.includes(n-12))&&B.filter(n=>n>31).every(n=>A.includes(n))};
const split=t=>t.match(/[^。！？!?]+?(?:[。！？!?]+|\.(?=\s|$)|$)/g)?.map(s=>s.trim()).filter(s=>/[^\s。、.!?！？]/.test(s))||[];
if(typeof module!=="undefined")module.exports={PH,phrase,plain,easy,mid,joinNum,after,numsOk,split,LGN};
