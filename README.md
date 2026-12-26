# SoundForgeAI
AIと共同でゲーム用音楽を制作するブラウザアプリ。v0.2。

## 起動
Windowsで start.bat を実行。http://127.0.0.1:8765/ 。Python 3.11、ブラウザのみ。Node.js不要。

## 操作
曲選択でドレミまたはオリジナルRPG戦闘曲 Iron Horizon（16小節、136 BPM）を選ぶ。全トラック再生、または歌声のみピアノに置換して再生。ミキサーの音量・Mute・Soloは即時反映。Mute優先、ミュートしていないSoloがある場合のみ他を消音。表示トラック切替、JSON読込、停止・ループ対応。テンポ・移調・声質変更は次回再生から。楽器は合成音、歌声は母音中心。実機聴取は未確認。

[ロードマップ](ROADMAP.md) / [楽曲形式](docs/SONG_FORMAT.md) / [設計](docs/DESIGN.md) / [手動試験](tests/MANUAL.md)
