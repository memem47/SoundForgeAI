import unittest
import tempfile
import wave
from pathlib import Path
from openutau_bridge import project_text

TEMPLATE = """name: test
ustx_version: "0.10"
bpm: 120
tempos:
- position: 0
  bpm: 120
tracks:
- singer: Test
  phonemizer: Test.Phonemizer
  renderer_settings:
    renderer: WORLDLINE-R
  mute: false
  solo: false
voice_parts: []
wave_parts: []
"""
UST = """[#VERSION]
UST Version1.2
[#SETTING]
Tempo=96
[#0000]
Length=3840
Lyric=R
NoteNum=60
[#0001]
Length=480
Lyric=あ
NoteNum=64
[#TRACKEND]
"""
class BridgeTest(unittest.TestCase):
    def test_vocal(self):
        text = project_text(TEMPLATE, UST, "test")
        self.assertIn("singer: Test", text)
        self.assertIn("position: 3840", text)
        self.assertIn("bpm: 96.0", text)
        self.assertIn("wave_parts: []", text)
    def test_backing(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "backing.wav"
            with wave.open(str(p), "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(8000)
                w.writeframes(b"\0\0" * 8000)
            text = project_text(TEMPLATE, UST, "test", p)
            self.assertIn('relative_path: "backing.wav"', text)
            self.assertIn("track_no: 1", text)
            self.assertIn("file_duration_ms:", text)
