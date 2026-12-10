# AIスタグラム（公開版）

自分のAIフォロワーだけがいる、ちいさなSNS。Instagram風のフィードに投稿すると、
フォロワーが時間差でいいね・コメントしてくれる。フォロワーは自分で作れる。

- フロント：静的配信（Vercel）
- 生成：Groq（Vercel Functions `/api/groq` 経由。キーはサーバー側のみ）
- データ：localStorage-first（今すぐ動く）。Supabase設定でクラウド保存＋Googleログインへ移行可能
- 公開版の目玉：**キャラカスタム** — フォロワーの作成・編集・削除

## 構成

```
aistagram-public/
├── design.md            # 設計メモ（仕様。触らない）
├── package.json / vercel.json
├── .env.example         # 環境変数の雛形（値は入れない）
├── public/
│   ├── index.html       # シェル
│   ├── style.css        # 560px幅・#d62976アクセント
│   └── app.js           # アプリ本体（フィード/探索/ストーリー/通知/DM/プロフィール/キャラ管理）
├── api/
│   └── groq.js          # Vercel Function：Groq呼び出し＋簡易レート制限
└── supabase/
    └── schema.sql       # テーブル＋RLS（owner-only）
```

## ローカルで試す

```bash
# 1. 静的配信だけ（Groqなしでも動く。反応はテンプレ文になる）
npx serve public -l 3000
# -> http://localhost:3000

# 2. APIルート込みで試す場合（Groqのキーが要る）
cp .env.example .env.local   # GROQ_API_KEY=... を入れる
npx vercel dev
```

ブラウザで開いて確認すること：

1. フィードにフォロワーの投稿とストーリーが出る
2. ＋ボタンから内蔵イラストを選んで投稿 → しばらくすると（または再読み込みで）フォロワーのいいね・コメントが届く
3. 自分の写真をアップロードして投稿（長辺1080pxへ自動縮小）
4. プロフィール → フォロワーを管理 → 新しいフォロワーを作る（名前・アイコン・タグ・スライダー・口調）→ そのフォロワーが投稿に反応する
5. DMを開いてメッセージを送る → 数秒〜1分ほど遅れて返信が届く

## Vercelへデプロイする

1. このリポジトリをGitHubへpushする
2. Vercelで **Add New Project → Import** する（Framework Presetは **Other**、Build Commandなし、Output Directoryは `public`）
3. Environment Variablesに `GROQ_API_KEY` を入れる（[Groq Console](https://console.groq.com/keys)で発行）
4. Deploy

### Groqのモデルについて

`api/groq.js` は設計メモのモデル名（`llama-3.1-8b-instant` / `llama-3.3-70b-versatile` /
`meta-llama/llama-4-scout-17b-16e-instruct`）を使っている。Groqはモデルを定期的に廃止・改名するので、
**デプロイ前に https://console.groq.com/docs/models で現行のモデル名を確認し、変わっていれば
`api/groq.js` の `TEXT_MODELS` / `VISION_MODELS` を更新すること。** キー未設定・上限到達・障害時は
フロントがテンプレ文へフォールバックするので、アプリが無反応になることはない。

## Supabaseを設定する（任意・後からでよい）

現状はlocalStorage-firstで動く。クラウド保存＋Googleログインを使う場合：

1. **Supabaseプロジェクトを新規作成する。** ⚠️ **作成時に確認すること：**
   Supabase無料枠はアクティブプロジェクト2つまでで、既存のOrganizationにはすでに
   TypeDrift本番ほかのプロジェクトがある。新規プロジェクトを作るには、どれか1つを一時停止するか、
   別Organizationを作る等のやりくりが要る可能性がある。**これは未解決の確認事項**で、
   作成時にダッシュボードで実測して判断すること。既存プロジェクトを消してはいけない。
2. Dashboard → SQL Editor で `supabase/schema.sql` を実行する（全テーブル owner-only のRLS付き）
3. Authentication → Providers → Google を有効化する（Google Cloud ConsoleでOAuthクライアントを作り、
   Client ID / Secretを入れる。Redirect URLはSupabaseが表示するものを使う）
4. Storage → 新規バケット `photos` を作成し、**Private**にする。ポリシーは owner-only：
   `auth.uid() = (storage.foldername(name))[1]::uuid` の形で自分のフォルダだけ読み書き可にする
   （詳細はSupabaseのStorage RLSドキュメント参照。フロントからは `photos/<user-id>/...` に置く）
5. VercelのEnvironment Variablesに `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   （Dashboard → Project Settings → API）を入れる
6. フロントのSupabase連携（`@supabase/supabase-js` の導入と、localStorage→Supabaseへの
   同期レイヤー）は **未実装**。`supabase/schema.sql` のテーブル設計に沿って追加する想定。

## 仕組みのメモ

- **時間差の反応**：ブラウザを閉じている間に進むタイマーはないので、「次回アクセス時にまとめて届く」方式。
  投稿時に各フォロワーの反応予定時刻を決めておき、訪問時（＋30秒ごとのチェック）に時刻到来分を配信する。
- **自発投稿**：訪問時に20分クールダウンでフォロワーが自分の投稿をすることがある。
- **レート制限**：`/api/groq` はIP単位で1分20回・1日200回まで。超えると429を返し、フロントはテンプレ文に切り替える。
- **写真**：アップロード前に長辺1080px・JPEG品質0.85へ縮小。Vision用はさらに長辺1024pxへ縮小して送信する。
- **プリセット5人**：現行スペース版と同じ5人（ダーリンちゃん / LSI芋虫 / みりんてゃ / ドクダミ支援員 / 余白）。
  編集・削除可。アバターは現行版の提供写真ではなく、絵文字・イニシャル・アップロード画像を使う
  （公開版では提供写真を持ち込めないため）。

## 未決定事項（判断待ち）

1. 公開先のURL・プロジェクト名
2. 名称（「AIスタグラム」のまま公開するか、公開版の名前を付けるか）
3. プリセット5人の名前・設定を現行のまま出すか（身内ネタの強さの調整）
4. 試してもらうタイミング（まず身内テストか、いきなり公開か）
5. Supabase無料枠のやりくり（上記「Supabaseを設定する」参照）
