# Zenith 通知（v64、試作）

全国共通のお知らせ（流星群の極大・月食／日食・月と惑星の接近）を Web Push で送る中継。Cloudflare Workers 無料プラン。

- `worker.js` … 受付（GET /vapid, POST /sub, POST /unsub、v68 から GET /wx＝日本以外の天気の中継）と毎日 17:30（日本時間）の送信。KV に購読の宛先と選んだ種類だけを保存（場所・名前は持たない）。送信用の鍵（VAPID）は Worker の中で作り、外に出さない。
- `events.js` … 今夜の文面を作る（アプリと同じ `src/almanac.js` で計算。基準点は東京。町ごとに変わる時刻は書かない。食の時刻だけは全国共通なので書く）。
- `webpush.js` … 暗号化（RFC 8291）と VAPID（RFC 8292）。WebCrypto だけで実装。`node notify/test-webpush.mjs` で RFC の試験値と一致を確認。
- `node notify/test-events.mjs` … 400日分の文面を一覧。
- 置き方：Cloudflare の Workers Builds が GitHub から自動で置く（ルートは notify、`npx wrangler deploy`）。`wrangler.toml` に KV・定期実行・設定がすべて書いてある。

無料プランの上限：1回の実行で外への送信は50件まで → 40件ずつ送り、残りは Worker が自分を呼んで続ける。上限を超えるとエラーになるだけで請求は起きない。
- 2026-12-12：Cloudflare の Workers Builds に接続（本番ブランチは当面 v64-notify、main へ合流後に main へ切り替える）。住所 https://zenith-notify.zenith-sky.workers.dev
