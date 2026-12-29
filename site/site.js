/* ===== 公開するときに書き換えるのは、この部分だけです =====
   " " の中に書いて保存してください。空のままなら「準備中」と表示されます。 */
const SITE = {
  download: "",   // ZIPのダウンロード先(GitHub Releasesのアドレス)
  sha256: "bd2442a0181d557201857f011dd4a4a11dcb082d88ebf06ee8f2d7066f6cf380",     // ZIPの確認用の値(公開手順.txt に書いてあります)
  tested: "",     // 実際のPCで確認できた環境。例: "Windows 11、ヘッドセット、○○(電話アプリの名前)"
  owner: "",      // 運営者の名前(ペンネームや屋号でもよい)
  contact: "",    // 問い合わせ先(問い合わせフォームのアドレス)
  // 広告は、電話メモと同じアドレスに置かないこと(広告のプログラムがブラウザの保存領域を読めるため)。
  // 使うときは紹介ページを別のアドレスへ移し、各ページのCSPに広告の通信先を足す
  adClient: "",   // AdSenseの審査に通った後に入れる。例: "ca-pub-1234567890123456"
  adSlot: ""      // 広告ユニットの番号。例: "1234567890"
};
/* ===== ここから下は書き換えないでください ===== */
{
  const all = q => document.querySelectorAll(q), web = u => /^https:\/\//.test(u);
  for (const a of all("[data-dl]")) if (web(SITE.download)) { a.href = SITE.download; a.textContent = "無料でダウンロード(約37MB)"; a.removeAttribute("aria-disabled"); }
  for (const e of all("[data-v]")) { const v = SITE[e.dataset.v]; if (v) e.textContent = v; }
  for (const a of all("[data-contact]")) if (web(SITE.contact)) { a.href = SITE.contact; a.textContent = "問い合わせフォーム"; }
  const ads = /^ca-pub-\d+$/.test(SITE.adClient);
  for (const e of all("[data-ads]")) e.hidden = (e.dataset.ads === "on") !== ads;
  const box = document.getElementById("ad");
  if (ads && box && /^\d+$/.test(SITE.adSlot)) {
    box.hidden = false;
    const i = document.createElement("ins");
    i.className = "adsbygoogle"; i.style.display = "block";
    i.dataset.adClient = SITE.adClient; i.dataset.adSlot = SITE.adSlot; i.dataset.adFormat = "auto"; i.dataset.fullWidthResponsive = "true";
    box.append(i);
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }
  if (ads) {
    const s = document.createElement("script");
    s.async = true; s.crossOrigin = "anonymous";
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + SITE.adClient;
    document.head.append(s);
  }
}
