"""Adds the ElevenLabs voiceover to the rendered walkthrough videos.

Usage (after video/render.py):
  ELEVENLABS_API_KEY=... python3 video/voiceover.py film-pt film-en  # the narrated story film (one voice file per scene)
  ELEVENLABS_API_KEY=... python3 video/voiceover.py tour-pt tour-en  # narrator of the self-presentation (public/voice)
  ELEVENLABS_API_KEY=... python3 video/voiceover.py                 # every video in narration.json
  python3 video/voiceover.py --key-file ~/elevenlabs.key v2-pt      # one video, key read from a file
  python3 video/voiceover.py --mux-only --audio-dir /tmp/voice      # reuse voice files already generated

Narration texts, model and voice live in video/narration.json. The voice files (v{n}-{lang}.mp3) are written
to --audio-dir, outside the repo by default: raw audio is not committed. Each video keeps its video stream
(-c:v copy) and gets an AAC track with the voice starting at `start_at` seconds, padded to the video length.
The API key is only read from the environment or the key file and only sent as the xi-api-key header.
Requires requests and ffmpeg/ffprobe.
"""
import argparse, json, os, subprocess, sys, tempfile

import requests

HERE = os.path.dirname(os.path.abspath(__file__))
VIDEOS = os.path.join(HERE, "..", "public", "videos")
API = "https://api.elevenlabs.io"
MAX_TEMPO = 1.1


def duration(path: str) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def auth_fail(r: requests.Response) -> None:
    if r.status_code in (401, 403):
        sys.exit(f"ElevenLabs refused the key ({r.status_code}): {r.text[:300]}")


def pick_voice(key: str) -> str:
    """A lively storytelling premade voice that handles European Portuguese and English (needs the voices_read permission)."""
    r = requests.get(f"{API}/v1/voices", headers={"xi-api-key": key}, timeout=30)
    auth_fail(r)
    r.raise_for_status()
    voices = r.json()["voices"]
    calm = ("energetic", "upbeat", "expressive", "confident", "narrative", "story", "social", "conversational", "warm")
    def score(v):
        labels = " ".join(str(x) for x in (v.get("labels") or {}).values()).lower()
        langs = {l.get("language") for l in (v.get("verified_languages") or [])}
        return (("pt" in langs) + ("en" in langs) + any(c in labels for c in calm) + (v.get("category") == "premade"))
    best = max(voices, key=score)
    print(f"voice: {best['name']} ({best['voice_id']}) labels={best.get('labels')}")
    return best["voice_id"]


def tts(key: str, voice: str, model: str, text: str, lang: str, out: str, speed: float = 1.0) -> None:
    body = {"text": text, "model_id": model, "language_code": lang,
            "voice_settings": {"stability": 0.32, "similarity_boost": 0.8, "style": 0.5, "use_speaker_boost": True, "speed": speed}}
    headers = {"xi-api-key": key, "Accept": "audio/mpeg", "Content-Type": "application/json"}
    url = f"{API}/v1/text-to-speech/{voice}?output_format=mp3_44100_128"
    r = requests.post(url, headers=headers, json=body, timeout=180)
    if r.status_code in (400, 422) and "language" in r.text.lower():  # model without language_code support
        body.pop("language_code")
        r = requests.post(url, headers=headers, json=body, timeout=180)
    auth_fail(r)
    r.raise_for_status()
    raw = out + ".raw.mp3"
    with open(raw, "wb") as f:
        f.write(r.content)
    # same loudness for every clip, and louder than the API default
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", "loudnorm=I=-13:TP=-1.0:LRA=9",
                    "-ar", "44100", "-b:a", "160k", out], check=True)
    os.remove(raw)


def mux(name: str, voice: str, start_at: float) -> None:
    video = os.path.join(VIDEOS, f"{name}.mp4")
    vdur = duration(video)
    adur = duration(voice)
    room = vdur - start_at - 0.3
    tempo = 1.0
    if adur > room:
        tempo = adur / room
        if tempo > MAX_TEMPO:
            sys.exit(f"{name}: the voice ({adur:.1f}s) does not fit the video ({vdur:.1f}s) even at {MAX_TEMPO}x; shorten the text")
    ms = int(start_at * 1000)
    chain = (f"atempo={tempo:.4f}," if tempo > 1 else "") + f"adelay={ms}|{ms},apad"
    tmp = os.path.join(VIDEOS, f".tmp-{name}.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-i", voice,
                    "-filter_complex", f"[1:a]{chain}[a]", "-map", "0:v", "-map", "[a]",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-ac", "2", "-t", f"{vdur:.3f}",
                    "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, video)
    print(f"{name}: video {vdur:.1f}s, voice {adur:.1f}s" + (f" at {tempo:.3f}x" if tempo > 1 else "")
          + f", {os.path.getsize(video) / 1e6:.2f} MB")


def film(cfg: dict, lang: str, key: str, voice: str, audio_dir: str, mux_only: bool) -> None:
    """The story film: one voice file per scene, each placed at its scene start and fitted to its slot."""
    name = f"film-{lang}"
    video = os.path.join(VIDEOS, f"{name}.mp4")
    vdur = duration(video)
    segs = cfg["film"][lang]
    inputs, filters, labels = [], [], []
    for i, (start, text) in enumerate(segs):
        mp3 = os.path.join(audio_dir, f"{name}-{i:02d}.mp3")
        if not mux_only:
            tts(key, voice, cfg["model_id"], text, lang, mp3, cfg.get("speed", {}).get("film", 1.0))
        slot = (segs[i + 1][0] if i + 1 < len(segs) else vdur) - start - 0.6
        adur = duration(mp3)
        tempo = min(max(adur / slot, 1.0), 1.15)
        if adur / slot > 1.15:
            print(f"warning: {name} segment {i} is {adur:.1f}s for a {slot:.1f}s scene; it will overlap the next one. Shorten the text.")
        ms = int((start + 0.4) * 1000)
        inputs += ["-i", mp3]
        filters.append(f"[{i + 1}:a]" + (f"atempo={tempo:.4f}," if tempo > 1 else "") + f"adelay={ms}|{ms}[a{i}]")
        labels.append(f"[a{i}]")
    has_audio = bool(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", video],
                                    capture_output=True, text=True).stdout.strip())
    if has_audio:  # keep the sound-effects track under the voice
        filters.append("[0:a]volume=0.32[bed]")
        labels.append("[bed]")
    filters.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0,volume=1.25,alimiter=limit=0.97,apad[a]")
    tmp = os.path.join(VIDEOS, f".tmp-{name}.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", video, *inputs, "-filter_complex", ";".join(filters),
                    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-ac", "2",
                    "-t", f"{vdur:.3f}", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, video)
    print(f"{name}: video {vdur:.1f}s with {len(segs)} voice segments, {os.path.getsize(video) / 1e6:.2f} MB")


def voice_for(cfg: dict, kind: str, lang: str, fallback: str) -> str:
    v = cfg.get("voices", {}).get(kind)
    return (v.get(lang) if isinstance(v, dict) else v) or fallback


def tour(lang: str, key: str, voice: str, model: str, speeds: dict) -> None:
    """Narration of the self-presentation: one mp3 per sentence in public/voice/<lang>/<slide>-NN.mp3."""
    import hashlib
    script = json.load(open(os.path.join(HERE, "..", "src", "data", "tour.json"), encoding="utf-8"))
    out = os.path.join(HERE, "..", "public", "voice", lang)
    os.makedirs(out, exist_ok=True)
    digest = hashlib.sha1()
    for slide, lines in script[lang].items():
        for i, text in enumerate(lines):
            mp3 = os.path.join(out, f"{slide}-{i:02d}.mp3")
            first = slide == script["order"][0]
            tts(key, voice, model, text, lang, mp3, speeds.get("tour_first" if first else "tour", 1.0))
            digest.update(open(mp3, "rb").read())
    manifest = os.path.join(HERE, "..", "public", "voice", "manifest.json")
    data = json.load(open(manifest)) if os.path.exists(manifest) else {}
    data[lang] = True
    data["v"] = digest.hexdigest()[:8]
    json.dump(data, open(manifest, "w"))
    print(f"tour-{lang}: {sum(len(v) for v in script[lang].values())} sentences in {out}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("only", nargs="*", help="e.g. v2-pt (default: every entry in narration.json)")
    ap.add_argument("--key-file", help="file holding the ElevenLabs API key (default: $ELEVENLABS_API_KEY)")
    ap.add_argument("--voice-id", help="overrides narration.json voice_id")
    ap.add_argument("--audio-dir", default=os.path.join(tempfile.gettempdir(), "frank-voice"))
    ap.add_argument("--mux-only", action="store_true", help="skip the API, use the mp3 files in --audio-dir")
    args = ap.parse_args()
    cfg = json.load(open(os.path.join(HERE, "narration.json"), encoding="utf-8"))
    names = args.only or [*cfg["texts"], *(f"film-{l}" for l in ("pt", "en") if "film" in cfg)]
    films = [n for n in names if n.startswith("film-")]
    tours = [n for n in names if n.startswith("tour-")]
    names = [n for n in names if not n.startswith(("film-", "tour-"))]
    os.makedirs(args.audio_dir, exist_ok=True)
    if not args.mux_only:
        key = open(os.path.expanduser(args.key_file)).read().strip() if args.key_file else os.environ.get("ELEVENLABS_API_KEY", "")
        if not key:
            sys.exit("Set ELEVENLABS_API_KEY or pass --key-file")
        voice = args.voice_id or cfg.get("voice_id") or (cfg.get("voices") and "-") or pick_voice(key)
    else:
        key = voice = ""
    if not args.mux_only:
        for name in names:
            tts(key, voice, cfg["model_id"], cfg["texts"][name], name.split("-")[1], os.path.join(args.audio_dir, f"{name}.mp3"))
    for name in names:
        mux(name, os.path.join(args.audio_dir, f"{name}.mp3"), cfg.get("start_at", 0.5))
    for name in films:
        film(cfg, name.split("-")[1], key, args.voice_id or voice_for(cfg, "film", name.split("-")[1], voice), args.audio_dir, args.mux_only)
    for name in tours:
        if args.mux_only:
            sys.exit("tour-* needs the API (no --mux-only)")
        tour(name.split("-")[1], key, args.voice_id or voice_for(cfg, "tour", name.split("-")[1], voice), cfg["model_id"], cfg.get("speed", {}))
    print("Update public/videos/manifest.json if a duration changed.")


if __name__ == "__main__":
    main()
