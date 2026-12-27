"""Loopback-only static server plus constrained local FluidSynth renderer."""
import http.server
import json
import pathlib
import subprocess
import tempfile
import threading
import webbrowser
import os
import uuid
import base64
import binascii
from openutau_bridge import project_text

ROOT = pathlib.Path(__file__).resolve().parent
LOCAL = ROOT / "local"
FONT_DIR = LOCAL / "soundfonts"
TOOL_DIR = LOCAL / "fluidsynth"
LIMIT = 2_000_000
RENDER_LOCK = threading.Lock()

def fonts():
    return sorted(p.name for p in FONT_DIR.glob("*.sf2") if p.is_file() and p.resolve().parent == FONT_DIR.resolve())

def executable():
    return next((p for p in TOOL_DIR.rglob("fluidsynth.exe") if p.is_file()), None)

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def json_response(self, value, status=200):
        body = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def allowed(self):
        return self.headers.get("Host") in ("127.0.0.1:8766", "localhost:8766")

    def do_GET(self):
        if not self.allowed():
            self.send_error(403)
            return
        if self.path == "/api/openutau/status":
            self.json_response({"template": (LOCAL / "openutau_template.ustx").is_file()})
        elif self.path == "/api/audio-status":
            self.json_response({"fluidsynth": bool(executable()), "fonts": fonts()})
        elif self.path.split("?")[0] in ("/", "/index.html") or self.path.split("?")[0].startswith(("/src/", "/css/", "/songs/")):
            # Prevent local tool/model files and arbitrary paths from being served.
            path = pathlib.Path(self.translate_path(self.path)).resolve()
            if path == ROOT / "index.html" or self.path == "/" or any(path.is_relative_to(ROOT / d) for d in ("src", "css", "songs")):
                super().do_GET()
            else:
                self.send_error(403)
        else:
            self.send_error(404)

    def openutau_open(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 1 <= length <= LIMIT:
                raise ValueError("UST size invalid")
            ust = self.rfile.read(length).decode("utf-8")
            if not ust.startswith("[#VERSION]") or "[#TRACKEND]" not in ust:
                raise ValueError("Invalid UST")
            base = LOCAL / "openutau"
            exe = next((p for p in base.rglob("OpenUtau.exe") if p.is_file() and p.resolve().is_relative_to(base.resolve())), None)
            if exe is None:
                raise ValueError("local/openutau に OpenUtau.exe がありません")
            folder = LOCAL / "openutau_jobs"
            folder.mkdir(exist_ok=True)
            path = folder / (uuid.uuid4().hex + ".ust")
            path.write_bytes(ust.encode("utf-8"))
            subprocess.Popen([str(exe), str(path)], cwd=exe.parent)
            self.json_response({"ok": True})
        except (ValueError, OSError) as e:
            self.json_response({"error": str(e)}, 400)

    def openutau_project(self):
        if not RENDER_LOCK.acquire(blocking=False):
            self.json_response({"error": "別の音源生成が実行中です"}, 409)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 1 <= length <= LIMIT:
                raise ValueError("Project size invalid")
            data = json.loads(self.rfile.read(length))
            ust = data["ust"]
            if not isinstance(ust, str) or not ust.startswith("[#VERSION]"):
                raise ValueError("Invalid UST")
            template = LOCAL / "openutau_template.ustx"
            if not template.is_file():
                raise ValueError("local/openutau_template.ustx を保存してください")
            base = LOCAL / "openutau"
            exe = next((p for p in base.rglob("OpenUtau.exe") if p.is_file() and p.resolve().is_relative_to(base.resolve())), None)
            if exe is None:
                raise ValueError("OpenUtau.exe がありません")
            folder = LOCAL / "openutau_jobs" / uuid.uuid4().hex
            folder.mkdir(parents=True)
            wav = None
            title = str(data.get("title", "SoundForgeAI"))[:200]
            text = template.read_text(encoding="utf-8-sig")
            # Validate before starting the renderer.
            project_text(text, ust, title)
            if data.get("midi"):
                font = data.get("font")
                if font not in fonts():
                    raise ValueError("SoundFontを選択してください")
                fluid = executable()
                if fluid is None:
                    raise ValueError("FluidSynthがありません")
                midi = base64.b64decode(data["midi"], validate=True)
                if not midi.startswith(b"MThd"):
                    raise ValueError("Invalid MIDI")
                inp = folder / "backing.mid"
                wav = folder / "backing.wav"
                inp.write_bytes(midi)
                proc = subprocess.run([str(fluid), "-ni", "-F", str(wav), "-T", "wav", "-r", "44100", "-g", "0.6", str(FONT_DIR / font), str(inp)], cwd=fluid.parent, capture_output=True, timeout=120)
                if proc.returncode or not wav.exists():
                    raise ValueError("FluidSynth failed: " + proc.stderr.decode(errors="replace")[-800:])
                if wav.stat().st_size > 160_000_000:
                    raise ValueError("Rendered WAV too large")
            path = folder / "song.ustx"
            path.write_text(project_text(text, ust, title, wav), encoding="utf-8-sig")
            subprocess.Popen([str(exe), str(path)], cwd=exe.parent)
            self.json_response({"ok": True, "job": folder.name})
        except (ValueError, OSError, KeyError, TypeError, binascii.Error, subprocess.TimeoutExpired) as e:
            self.json_response({"error": str(e)}, 400)
        finally:
            RENDER_LOCK.release()

    def do_POST(self):
        if not self.allowed() or self.headers.get("Origin") not in ("http://127.0.0.1:8766", "http://localhost:8766"):
            self.send_error(403)
            return
        if self.path == "/api/openutau/project":
            self.openutau_project()
            return
        if self.path == "/api/openutau/open":
            self.openutau_open()
            return
        if self.path != "/api/render":
            self.send_error(404)
            return
        if not RENDER_LOCK.acquire(blocking=False):
            self.json_response({"error": "別の音源生成が実行中です"}, 409)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 14 <= length <= LIMIT:
                raise ValueError("MIDI size invalid")
            font = self.headers.get("X-SoundFont", "")
            # Header contains a URL-encoded file name, restricted to listed files.
            from urllib.parse import unquote
            font = unquote(font)
            if font not in fonts():
                raise ValueError("SoundFont not found")
            exe = executable()
            if not exe:
                raise ValueError("FluidSynth not found")
            midi = self.rfile.read(length)
            if midi[:4] != b"MThd":
                raise ValueError("Invalid MIDI")
            with tempfile.TemporaryDirectory() as tmp:
                inp = pathlib.Path(tmp) / "input.mid"
                out = pathlib.Path(tmp) / "output.wav"
                inp.write_bytes(midi)
                proc = subprocess.run([str(exe), "-ni", "-F", str(out), "-T", "wav", "-r", "44100", "-g", "0.6", str(FONT_DIR / font), str(inp)], cwd=exe.parent, capture_output=True, timeout=120)
                if proc.returncode or not out.exists():
                    raise ValueError("FluidSynth failed: " + proc.stderr.decode(errors="replace")[-800:])
                if out.stat().st_size > 160_000_000:
                    raise ValueError("Rendered WAV too large")
                self.send_response(200)
                self.send_header("Content-Type", "audio/wav")
                self.send_header("Content-Length", str(out.stat().st_size))
                self.end_headers()
                with out.open("rb") as f:
                    while chunk := f.read(65536):
                        self.wfile.write(chunk)
        except (ValueError, OSError, subprocess.TimeoutExpired) as e:
            self.json_response({"error": str(e)}, 400)
        finally:
            RENDER_LOCK.release()

def main():
    for p in (FONT_DIR, TOOL_DIR, LOCAL / "openutau"):
        p.mkdir(parents=True, exist_ok=True)
    with http.server.ThreadingHTTPServer(("127.0.0.1", 8766), Handler) as server:
        print("SoundForgeAI: http://127.0.0.1:8766/")
        webbrowser.open("http://127.0.0.1:8766/")
        server.serve_forever()

if __name__ == "__main__":
    main()
