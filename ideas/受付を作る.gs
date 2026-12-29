// アイデアの受付(Googleフォーム)と一覧(スプレッドシート)を作る。https://script.google.com で「作る」を1回だけ実行する
const JUDGE = ["未判断", "採用", "保留", "見送り", "対応済み"];

function 作る() {
  const p = PropertiesService.getScriptProperties();
  if (p.getProperty("url")) { 結果(); return; } // 2回実行しても増やさない
  const form = FormApp.create("電話メモ アイデア受付"), ss = SpreadsheetApp.create("電話メモ アイデア一覧");
  form.setDescription("お客様の名前・電話番号・住所や、通話の内容は書かないでください。");
  form.setCollectEmail(false);
  const add = (title, long, need) => (long ? form.addParagraphTextItem() : form.addTextItem()).setTitle(title).setRequired(need);
  const items = [[add("種類", false, true), "KIND"], [add("画面の場所", false, false), "PLACE"], [add("内容", true, true), "TEXT"], [add("版", false, false), "VER"]];
  form.setConfirmationMessage("アイデアを受け付けました。ありがとうございます。");
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  if (form.setPublished) form.setPublished(true);
  ScriptApp.newTrigger("届いたとき").forSpreadsheet(ss).onFormSubmit().create();
  const r = form.createResponse();
  items.forEach(([i, v]) => r.withItemResponse(i.createResponse(v)));
  p.setProperties({ sheet: ss.getUrl(), form: form.getEditUrl(), url: r.toPrefilledUrl() });
  結果();
}

function 結果() {
  const p = PropertiesService.getScriptProperties();
  console.log("一覧(自分だけが見る): " + p.getProperty("sheet") + "\nフォームの編集: " + p.getProperty("form") + "\n\nアドレス(idea.js に入れる): " + p.getProperty("url"));
}

// アイデアが届くたびに自動で動く。判断の欄を付けて、自分にメールで知らせる
function 届いたとき(e) {
  const sh = e.range.getSheet(), row = e.range.getRow(), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const col = name => { let i = head.indexOf(name); if (i < 0) { i = head.length; head.push(name); sh.getRange(1, i + 1).setValue(name); } return i + 1; };
  const c = col("判断"); col("判断のメモ");
  sh.getRange(row, c).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(JUDGE, true).build()).setValue(JUDGE[0]);
  const v = k => ((e.namedValues || {})[k] || [""])[0];
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "電話メモのアイデア: " + v("種類"), "場所: " + (v("画面の場所") || "指定なし") + "\n\n" + v("内容") + "\n\n判断する: " + sh.getParent().getUrl());
}
