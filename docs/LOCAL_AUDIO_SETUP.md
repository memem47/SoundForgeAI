# Windows ローカル音源セットアップ
1. start.batを一度実行すると local/fluidsynth, local/soundfonts, local/openutau が作成される。
2. https://www.fluidsynth.org/download/ から公式Windows x64バイナリを取得し、ZIP全体を local/fluidsynth 以下に展開。exeとDLLの相対配置を維持する。
3. https://schristiancollins.com/generaluser から GeneralUser GS を取得し、展開した .sf2 を local/soundfonts 直下に置く。ライセンス文書もローカルに保存。音源の商用利用条件は付属規約で確認する。
4. ブラウザで音源再検索。FluidSynth検出とSF2件数を確認。曲選択→SoundFontで生成→audioプレイヤーで試聴。WAV保存も可能。従来再生とは別方式。生成時のミックスを反映し、リアルタイムミキサーは未対応。
5. https://github.com/openutau/OpenUtau/releases/latest から Windows x64 portable ZIPを取得して local/openutau に展開し、OpenUtau.exeを起動。公式手順 https://openutau.com/Install/ に従い歌手音源を導入する。音源は個別ライセンス確認。
6. SoundForgeAIで英語歌詞版を選択、表示トラックを英語リードボーカルにし、UST保存。OpenUtauでUSTを開き、歌手・対応するphonemizerを選び試聴する。日本語音源はドレミ等の日本語曲を利用。英語歌詞は英語対応音源が必要。USTは音程・歌詞・休符を出力し、発音調整やレンダリングはOpenUtau側で行う。
7. DiffSingerを試す場合は https://github.com/openutau/OpenUtau/wiki/DiffSinger-support に従って対応歌手、vocoder、DirectMLを設定。まず通常音源で導入確認してからでよい。
local以下はGit管理対象外。外部バイナリ、音源、モデルを同梱しない。CPUでSoundFontをレンダリング、GPU不要。実機検証待ち。
