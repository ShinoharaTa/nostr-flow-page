# nostr-flow-page

流れの入力(JSON)から、Nostr の投稿をそのまま時刻順に並べ、レーンに分けて見せる「流れのページ」(HTML)を書き出す。
書き出したページを Cloudflare Pages に置くための仕上げ、Pages の前段の IP 制限、手元のプレビュー、PNG に撮る道具もここにある。

2026-12-02 に nostr-topic-digest(コミット 2a3a9c1)から分けた。それより前の履歴はそちらにある。

## 3 つのリポジトリ

| リポジトリ | 役目 |
| --- | --- |
| nostr-topic-digest | 分類のコア。収集、保存、判定、話題とレーンの定義。`npm run export` で話題の書き出し(JSON Lines)を出す |
| nostr-flow-extract | 書き出しとイベントの定義から、場面を見つけ、載せる投稿を決めて、流れの入力(JSON)を出す |
| nostr-flow-page(ここ) | 流れの入力から HTML を書き出し、Pages に置く |

このリポジトリは、リレーにもデータベースにも触らない。受け取るのは流れの入力だけ。

## まず読むもの

- nostr-topic-digest の `docs/design.md` 14 章: 流れのページの目的、載せる投稿、見た目(14.5 節)、置き方と公開(14.11 節)。
- [schemas/flow-input-v1.json](schemas/flow-input-v1.json): 流れの入力の形(版 1)。型は `src/flow/build.ts` の `FlowInput`。見本は `templates/flow/sample-input.json`(投稿は作りもの)。

## 約束事

- 会話・コメント・コミットメッセージは日本語。
- 流れの入力の形を変えるときは版を上げ、nostr-flow-extract の `schemas/` の写しも直す。
- テンプレートは値の埋め込みと繰り返しだけ。値は必ず HTML の特殊文字を置き換える(置き換えない書き方は使えない)。ページにはスクリプトを動かさない指定(CSP)を入れ、絞り込みはスタイルシートだけで動かす。
- 投稿の本文は他人が書いた文字列として扱う。書き換えない、要約しない。
- ページやテンプレートの見た目は、PNG に出して送ってから確認を求める(幅 375px と 1280px)。
- 「直った」「動いた」と報告する前に実際に動かし、何をどう確かめたかを書く。確かめていないものは未確認と書く。数字は実際に数えた値だけを書く。
- 秘密(Cloudflare のトークン、許可する IP アドレスの一覧)をコミットしない。`data/`(書き出したページ。他人の投稿がそのまま入る)はコミットしない。
- commit、push、Cloudflare へのデプロイ、秘密の値の書き換えは、頼まれたときだけ行う。
- 1 つの変更は小さく。テストが通ってから次へ進む。

## 置いてあるもの

- `src/flow/`: `build.ts` が流れの入力から行・レーン・交わる時間・帯グラフへの組み立て、`input.ts` がファイルで受け取った入力の形の確かめ、`text.ts` が名前と本文の整形(`url.ts` は URL の見つけ方。コアの `src/preprocess/links.ts` の写し)、`page.ts` がテンプレートでの描画。
- `src/template/render.ts`: テンプレートの描画。
- `templates/flow/`: テンプレート(`page.html`、`post.html`、`style.css`)と見本(`sample-input.json` が入力、`sample.json` がそこから組み立てたデータ)。
- `src/site/` と `src/cli/site.ts`: Pages に置くディレクトリ(`data/site`)の仕上げ。ページの一覧(index.html)と、応答ヘッダーの指定(_headers)を書く。
- `src/pages/` と `functions/_middleware.ts`: Pages の前段の処理。許可した IP アドレス(Pages の秘密の値 `ALLOWED_IPS`、コンマ区切り)の端末にだけ返し、値がなければ誰にも返さない。IP の判定(`src/pages/ip.ts`)は手元のプレビューと共通。
- `src/preview/` と `src/cli/preview.ts`: 書き出したページを、許可した IP アドレスの端末にだけ返すプレビュー用のサーバー(読むだけ)。
- `tools/shot.mjs`: HTML を、端末の幅を指定して PNG に撮る(ヘッドレスの Chrome を使う)。`--scheme dark` で暗い画面、`--anchor <id>` か `--top` と `--height` でページの一部を撮る。
- `src/test/`: テスト(vitest)。

## コマンド

- `npm test`、`npm run typecheck`、`npm run lint`(`npm run format` で整形)、`npm run build`。
- `npm run page -- --input data/flow/nostrasia-2026.json --out data/site/nostrasia-2026/index.html`: 流れの入力から HTML を書き出す。入力は nostr-flow-extract で作る(公開用は `--publish` を付けて作ったもの)。見本は `npm run page -- --input templates/flow/sample-input.json --out data/flow/sample.html`。
- `npm run site`: `data/site` に、ページの一覧と応答ヘッダーの指定を書く。
- `npm run preview -- --allow 100.64.0.0/10`: `data/site` を配信する。許可した IP アドレスとアドレスの範囲(コンマ区切り)の端末にだけ返し、それ以外は 403。この Mac 自身からはいつでも見られる。
- `node tools/shot.mjs data/flow/x.html data/flow/x-375.png --width 375`: HTML を PNG に撮る。幅 1280 は `--width 1280`。
- `npx wrangler pages deploy data/site --project-name nostr-topic-digest --branch main`: Cloudflare Pages に置く(リポジトリの直下で動かす。`functions/` も一緒に置かれる)。Pages のプロジェクト名は分ける前のまま `nostr-topic-digest`。許可する IP アドレスは `npx wrangler pages secret put ALLOWED_IPS --project-name nostr-topic-digest` で入れる(値は git に入れない)。置くのは頼まれたときだけ。
