# OpenUtau 連携 v0.5.1
ユーザー環境: OpenUtau 0.1.576.0、重音テトOU日本語音源、JA VCV & CVVC、WORLDLINE-R。UST読込後、ひらがな化と先頭再生により歌唱成功（原因の個別切り分け未実施）。
- 日本語曲のUSTを自動変換し、ローカルのOpenUtau.exeをファイル引数付きで起動する。local/openutau_jobs に作業USTを残す。既存プロジェクトの上書きなし。起動済みインスタンスの動作は未検証。
- 歌声なし伴奏をSoundFontで出力できる。
- 公式GUIのWAV書き出し: https://github.com/openutau/openutau.com/blob/main/wiki/Getting-Started.md
- 公式ヘッドレス要望: https://github.com/openutau/OpenUtau/issues/1615
- 非公式HTTP実装候補: https://github.com/stuffed-cat/openutau-api （互換性、ライセンス、ビルド、音源検出、出力品質を検証してから採用。現時点では未導入）
- 起動時ファイル引数の参考: https://github.com/kryspetrie/xml2ustx
次段階: USTX生成、歌手/phonemizerの設定保存、ローカルAPIまたはCoreラッパーの検証、WAV自動取得・同期合成。既存の歌声エンジンは維持。

## v0.5.2
公式USTX仕様 https://openutau.com/USTX-file-format/ に基づき wave_parts の relative_path と file_duration_ms を設定。ローカルの1歌手USTX 0.10テンプレートの設定を再利用し、音符は現在の曲から再生成。伴奏はボーカルを除いたMIDIでFluidSynth生成。テンポ・移調を共有。テンプレートはGitに含めない。歌唱トラックは選択した1つ。ミキサーの伴奏設定を反映し、歌唱音量はテンプレートを利用。GUIでの再生は手動。