# Root単体版の検証

このブランチは公式Xcratch `ae7b349` を基準にした検証版です。公開中のGitHub PagesおよびCloudflareには自動反映されません。ブラウザー保存データはホスト名とポートごとに分かれるので、検証用URLには既存サイトのプロジェクトは自動で現れません。大切なプロジェクトは `.sb3` として保存し、検証環境へコピーして使ってください。

iPad＋Scrub向けには、正式サイトと別のCloudflare Worker `root-xcratch-next` にこのブランチのビルドを公開する。検証URLは <https://root-xcratch-next.irobotroot.workers.dev/>。公開前に `NODE_ENV=production npm run build:dev` を `packages/scratch-gui` で実行し、リポジトリルートで `node packages/scratch-gui/scripts/preload-mirror.mjs --rules packages/scratch-gui/scripts/preload-rules.json --out packages/scratch-gui/build/preload --origin-timeout 5000`、続けて `wrangler deploy --config wrangler.preview.toml` を実行する。正式版のWorker名・GitHub Pagesにはデプロイしない。

## 作成とローカル起動

```sh
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci
NODE_ENV=production npm run build
python3 -m http.server 8601 --bind 127.0.0.1 --directory packages/scratch-gui/build
```

PCのChrome/Edgeで `http://localhost:8601/` を開きます。`localhost` はPC上のテスト用で、iPadの `localhost` はそのiPad自身を指します。iPad＋Scrubには別途HTTPSで配信する検証用サイトが必要です。

## 確認項目

1. スタート画面で新規・続ける・ファイル読み込みを試す。作った作品を保存し、再読み込みして一覧と履歴を確認する。
2. 拡張機能一覧に iRobot Root、micro:bit More v2、AkaDako、NumberBank、PoseNet2Scratch、TM2Scratch、TMPose2Scratch、Scratch2Maqueen、Speech2Scratch が表示されることを確認する。標準Scratch拡張機能も引き続き表示される。
3. Rootの数値欄のモーションピッカー、直接入力、テンキー、鍵盤とカラー指定を確認する。日本語・にほんご・Englishを切り替える。
4. 以前の単体版で保存したRoot作品のコピーを読み込み、旧拡張URLでもブロックが再現されることを確認する。NumberBankを使う旧作品は、保存された拡張URLが旧サイト内の相対パスの場合に自動復元できない可能性があるため、別途確認する。
5. シミュレーターで移動・ナビ・マーカー軌跡・LED消灯・障害物・ピンチズーム・再実行を確認する。
6. 実機でWeb Bluetooth、Scratch Link、iPad＋Scrubをそれぞれ接続し、移動・回転・マーカー上げ下げ直後の移動・LED・音・センサー・切断再接続を確認する。Windowsでもマーカー直後の移動を確認する。
7. PWAを使う場合、初回の先読み完了後にオンライン・オフライン切替とキャッシュ更新を確認する。
8. PoseNet2Scratch、TM2Scratch、TMPose2Scratchはカメラ権限を確認し、それぞれ別プロジェクトで試す。TM2ScratchとTMPose2Scratchは同じ作品に入れない。
9. Speech2Scratchはマイク権限とブラウザーの音声認識対応を確認する。NumberBankはクラウドへの読み書きを確認する（ミラーは拡張機能本体のみで、クラウド通信は別途必要）。
10. Scratch2Maqueenは従来版を移植したもので、Maqueen Lite V5への対応はまだ実機未検証。実機到着後、ユーザー管理の拡張機能リポジトリでファームウェア・BLE接続・モーター・センサーを検証し、その変更をこの独立したVM拡張コードへ取り込む。Root本体や他の拡張機能の変更と混ぜない。

既存のGitHub Pages単体版とマルチ版は同一オリジンでブラウザー保存領域を共有します。検証前に作品をバックアップし、単体版作品とマルチ版作品の拡張読み込みを取り違えないことを確認してください。
