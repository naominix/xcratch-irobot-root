# Root単体版の検証

このブランチは公式Xcratch `ae7b349` を基準にした検証版です。公開中のGitHub PagesおよびCloudflareには自動反映されません。ブラウザー保存データはホスト名とポートごとに分かれるので、検証用URLには既存サイトのプロジェクトは自動で現れません。大切なプロジェクトは `.sb3` として保存し、検証環境へコピーして使ってください。

## 作成とローカル起動

```sh
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci
NODE_ENV=production npm run build
python3 -m http.server 8601 --bind 127.0.0.1 --directory packages/scratch-gui/build
```

PCのChrome/Edgeで `http://localhost:8601/` を開きます。`localhost` はPC上のテスト用で、iPadの `localhost` はそのiPad自身を指します。iPad＋Scrubには別途HTTPSで配信する検証用サイトが必要です。

## 確認項目

1. スタート画面で新規・続ける・ファイル読み込みを試す。作った作品を保存し、再読み込みして一覧と履歴を確認する。
2. 拡張機能一覧にiRobot Root、micro:bit More v2、AkaDakoが表示され、NumberBankが組み込まれていないことを確認する。
3. Rootの数値欄のモーションピッカー、直接入力、テンキー、鍵盤とカラー指定を確認する。日本語・にほんご・Englishを切り替える。
4. 以前の単体版で保存したRoot作品のコピーを読み込み、旧拡張URLでもブロックが再現されることを確認する。NumberBankを使う旧作品は自動的には読み込めない場合がある。
5. シミュレーターで移動・ナビ・マーカー軌跡・LED消灯・障害物・ピンチズーム・再実行を確認する。
6. 実機でWeb Bluetooth、Scratch Link、iPad＋Scrubをそれぞれ接続し、移動・回転・マーカー上げ下げ直後の移動・LED・音・センサー・切断再接続を確認する。Windowsでもマーカー直後の移動を確認する。
7. PWAを使う場合、初回の先読み完了後にオンライン・オフライン切替とキャッシュ更新を確認する。

既存のGitHub Pages単体版とマルチ版は同一オリジンでブラウザー保存領域を共有します。検証前に作品をバックアップし、単体版作品とマルチ版作品の拡張読み込みを取り違えないことを確認してください。
