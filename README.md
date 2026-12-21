# SoundForgeAI
AIと共同でゲーム用音楽を制作するブラウザアプリ。v0.1。

## 起動 (Windows)
Python 3.11 とブラウザが必要。Node.js / npm は不要。
`start.bat` を実行し http://127.0.0.1:8765/ を開く。終了はサーバーのウィンドウで Ctrl+C。
手動: リポジトリ直下で `python -m http.server 8765 --bind 127.0.0.1`。

## 操作
歌唱・楽器ボタンで音階を再生。停止、ループ、テンポ、移調、声質、ビブラートを設定可能。変更は次回再生から適用。JSONを読み込むと別の曲を試せる。

歌声は母音中心のフォルマント合成であり、明瞭な日本語歌唱ではない。外部APIなし。ブラウザでの聴取確認は未実施。

[ロードマップ](ROADMAP.md) / [楽曲形式](docs/SONG_FORMAT.md) / [設計](docs/DESIGN.md) / [手動試験](tests/MANUAL.md)
