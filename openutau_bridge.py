"""Create a USTX project from a locally saved single-singer template."""
import json
import re
import wave
import math

def project_text(template, ust, title, wav_path=None):
    # Keep the template's expressions and singer configuration verbatim.
    # This supports the single-track USTX 0.10 template saved by OpenUtau.
    template = template.lstrip("\ufeff").replace("\r\n", "\n")
    if not re.search(r'^ustx_version: ["\']?0\.10["\']?\s*$', template, re.M):
        raise ValueError("USTX 0.10 のテンプレートを保存してください")
    head, sep, _ = template.partition("\nvoice_parts:")
    if not sep or "\ntracks:" not in head:
        raise ValueError("テンプレートに tracks / voice_parts がありません")
    prefix, track = head.split("\ntracks:", 1)
    if len(re.findall(r'^- ', track, re.M)) != 1 or not re.search(r'^- singer: .+', track, re.M):
        raise ValueError("歌手設定済みの1トラックのUSTXが必要です")
    if not re.search(r'^  phonemizer: .+', track, re.M):
        raise ValueError("Phonemizerを設定してください")
    bpm_match = re.search(r'^Tempo=([0-9.]+)\s*$', ust, re.M)
    if not bpm_match:
        raise ValueError("UST tempo missing")
    bpm = float(bpm_match.group(1))
    if not 50 <= bpm <= 180:
        raise ValueError("Tempo out of range")
    notes = []
    pos = 0
    for block in re.split(r'^\[#\d+\]\s*$', ust, flags=re.M)[1:]:
        fields = dict(line.split("=", 1) for line in block.splitlines() if "=" in line)
        length = int(fields["Length"])
        tone = int(fields["NoteNum"])
        lyric = fields["Lyric"]
        if length <= 0 or not 0 <= tone <= 127:
            raise ValueError("Invalid UST note")
        if lyric != "R":
            notes.append((pos, length, tone, lyric))
        pos += length
    if not notes or pos > 256 * 480 or len(notes) > 4096:
        raise ValueError("Invalid UST duration or note count")
    q = lambda value: json.dumps(value, ensure_ascii=False)
    prefix = re.sub(r'^name:.*$', lambda _: "name: " + q(title), prefix, count=1, flags=re.M)
    prefix = re.sub(r'^bpm:.*$', "bpm: " + str(bpm), prefix, count=1, flags=re.M)
    prefix = re.sub(r'^tempos:\n.*\Z', "tempos:\n- position: 0\n  bpm: " + str(bpm), prefix, flags=re.M | re.S)
    if not re.search(r'^tempos:', prefix, re.M):
        prefix += "\ntempos:\n- position: 0\n  bpm: " + str(bpm)
    track = re.sub(r'^  (mute|solo):.*$', lambda m: "  " + m.group(1) + ": false", track, flags=re.M)
    track = re.sub(r'^  track_name:.*$', '  track_name: Vocal', track, flags=re.M)
    result = prefix.rstrip() + "\ntracks:" + track.rstrip() + "\n"
    if wav_path is not None:
        result += "- track_name: Backing\n  track_color: Blue\n  mute: false\n  solo: false\n  volume: 0\n  pan: 0\n"
    result += "voice_parts:\n- duration: " + str(max(1920, math.ceil(pos / 1920) * 1920)) + "\n  name: Vocal\n  comment: \"\"\n  track_no: 0\n  position: 0\n  notes:\n"
    for start, length, tone, lyric in notes:
        result += f"  - position: {start}\n    duration: {length}\n    tone: {tone}\n    lyric: {q(lyric)}\n    pitch:\n      data:\n      - {{x: -40, y: 0, shape: io}}\n      - {{x: 40, y: 0, shape: io}}\n      snap_first: true\n    vibrato: {{length: 0, period: 175, depth: 25, in: 10, out: 10, shift: 0, drift: 0, vol_link: 0}}\n    tuning: 0\n    phoneme_expressions: []\n    phoneme_overrides: []\n"
    result += "  curves: []\n  masked_curves: []\n"
    if wav_path is None:
        return result + "wave_parts: []\n"
    with wave.open(str(wav_path), "rb") as w:
        ms = w.getnframes() * 1000 / w.getframerate()
    return result + f"wave_parts:\n- name: Backing\n  track_no: 1\n  position: 0\n  relative_path: {q(wav_path.name)}\n  file_duration_ms: {ms}\n"
