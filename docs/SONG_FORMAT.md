# Song JSON v0.2
 title, bpm (50〜180), tracks (1〜16)。track: instrument (piano/bass/drums/strings/synth/vocal), name (任意), volume (0〜1、任意), notes。note: note (MIDI番号24〜96), beat (0起点), length (拍、最小0.0625), velocity (0より大〜1、任意、楽器用)。vocalには lyric と vowel (a/i/u/e/o) 必須。重複音符可。最大256拍、2048音符/トラック、4096音符/曲。drums: 36=キック、38=スネア、その他=ハイハット。v0.1のドレミJSONも読込可能。例: songs/iron-horizon.json。
v0.3: 空トラックを許容。全トラックが空のとき再生不可。JSON保存はBPM、音量、楽器、音符を保持し、Mute/Soloは一時的な状態。

英語歌詞版: 任意のトップレベル lyrics（表示用行配列）、音符 phonetics（onset/coda: 簡易子音クラスタ、glide: a/i/u/e/o）を追加。未指定なら従来合成。歌詞編集で発音情報は自動生成されない。
