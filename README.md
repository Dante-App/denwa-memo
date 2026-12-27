# 電話メモ

電話の会話をPCの中だけで文字にし、氏名・住所・日程などを書き出すブラウザ用のソフトです(試作版)。音声と文字は外部へ送りません。

サイト: https://dante-app.github.io/denwa-memo/

- 待ち受けにしておくと、会話が始まったことを聞き分けて自動で文字にします
- 続けて来た電話を、お客様ごとに分けます
- PC版の最新のChromeかEdgeで動きます。初回だけ約480MBのデータを受け取ります
- 聞き間違いがあります。必ず人が確かめてから使ってください

## 中身

| 場所 | 内容 |
|---|---|
| `web/app/` | ブラウザ版の画面、録音、音声認識、通話の区切り |
| `app/index.html` | 項目の抽出と採点の計算(`engine` の部分をブラウザ版でも使用) |
| `site/` | 紹介ページ |
| `build_web.py` | 公開用フォルダーの作成 |

## 確認と公開

```bash
node test.js && node test_calls.mjs
```

`main` に登録すると、GitHub Actionsが試験をしてからGitHub Pagesへ公開します。

利用条件は `site/terms.html`、使用部品のライセンスは `LICENSES.txt` にあります。
