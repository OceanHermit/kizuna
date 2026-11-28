# 合言葉で見られるサイトにする（Cloudflare Pages）

GitHub Pages には「見る人を限る」機能がないので、置き場所を Cloudflare Pages（無料）に移し、
サイトの手前に**合言葉の関門**を置きます。あわせて GitHub のリポジトリを非公開にします。

## しくみ

```
スプレッドシート ─(GitHub Actions)→ main に push
                                        │
                          Cloudflare が main を見て自動で公開
                                        │
                 functions/_middleware.js（合言葉の関門）→ サイトの中身
```

- 入りかたは2つ。**合言葉入りのリンク**（`https://<サイト>/?k=合言葉`）を開くか、入口のページで合言葉を入れる。
- 一度入ると、その端末では60日間そのまま見られる。
- 合言葉は **Cloudflare の環境変数 `SITE_PASSWORD` にだけ**置く。リポジトリには絶対に書かない。
- 合言葉を変えると全員が入りなおしになる。漏れたときはこれで締め出せる。
- 合言葉が設定されていないときは、だれも通さない（うっかり全部公開されることはない）。
- 公開されるのは `tools/cf_build.sh` が `dist/` に集めたものだけ。`data/` `docs/` `tools/` や `*.md` は出さない。

## 設定の手順（はじめの1回だけ）

### 1. Cloudflare でサイトを作る

1. https://dash.cloudflare.com/sign-up で無料アカウントを作る
2. 左のメニュー「Workers & Pages」→「作成（Create）」
3. **Pages** を選ぶ（「Workers」が先に出ていたら、Pages のタブか「Pages を使う」のリンクに切り替える）
4. 「Git に接続（Connect to Git / Import an existing Git repository）」→ GitHub を連携
   - 連携の画面で「Only select repositories」を選び、**OceanHermit/kizuna だけ**にチェック
5. 設定はこのとおりに：

| 項目 | 入れる値 |
|---|---|
| プロジェクト名 | `kizuna`（使われていたら `kizuna-club` など）→ これが URL になる |
| 本番ブランチ | `main` |
| フレームワーク プリセット | なし（None） |
| ビルドコマンド | `sh tools/cf_build.sh` |
| ビルド出力ディレクトリ | `dist` |
| 環境変数 | 名前 `SITE_PASSWORD`、値に**合言葉**、「暗号化（Encrypt）」にチェック |

6. 「保存してデプロイ」→ 1〜2分で `https://kizuna.pages.dev` のような URL ができる

**合言葉の選びかた**：10文字以上で、推測されにくいもの。ひらがな・漢字・数字まじりでも大丈夫（リンクに入れても動きます）。
「kizuna」やクラブの電話番号など、外から分かるものは避ける。

### 2. 確かめる

- 合言葉なしで開く → 入口のページが出る
- `https://<サイト>/?k=合言葉` を開く → 中身が見える

### 3. GitHub のリポジトリを非公開にする

**Cloudflare 側で見られるのを確かめてから**行う（先にやると、そのあいだサイトが見られなくなる）。

1. GitHub の OceanHermit/kizuna →「Settings」→「General」→ いちばん下の「Danger Zone」
2. 「Change repository visibility」→「Make private」

無料プランでは、非公開にすると GitHub Pages（`oceanhermit.github.io/kizuna/`）は自動で止まる。
「Settings」→「Pages」で止まっていることを確認する。

## 合言葉を変えるとき

Cloudflare の「Workers & Pages」→ kizuna →「設定（Settings）」→「環境変数」で `SITE_PASSWORD` を書きかえ、
「デプロイ（Deployments）」から最新のものを「再デプロイ（Retry deployment）」する。
書きかえただけでは反映されない。

## これで守れないもの

- 公開していた期間（2026-10-15〜）に、だれかが保存したコピーは消せない（検索には載らない設定にしていた）
- 合言葉を知っている人が、リンクを転送すれば見られる
- 前の Canva のサイト（kizuna.my.canva.site）は別。電話番号が載ったチラシ画像があるので、隠すなら Canva 側で非公開にする

## 費用

どれも無料の範囲で収まる見込み。

- Cloudflare Pages：無料。関門は1日10万回まで（1回ページを開くと、画像なども含めて10〜20回ほど）
- GitHub Actions：非公開のリポジトリは月2,000分まで。同期は朝7時〜夜11時の30分おきにして、月1,000分ほどに収めている
