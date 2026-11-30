"""Synthesises the background loop of the self-presentation (public/audio/music.mp3).

Original material made with numpy only: 112 bpm, C major, C-G-Am-F, a plucked hook over a light beat.
Usage: python3 video/music.py   (needs numpy and ffmpeg)
"""
import os, subprocess, wave
import numpy as np

SR = 44100
BPM = 112
BEAT = 60 / BPM
BARS = 16
N = int(round(BARS * 4 * BEAT * SR))
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public", "audio", "music.mp3")
rng = np.random.default_rng(7)
mix = np.zeros((N, 2))


def hz(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


def put(sig: np.ndarray, at: float, gain: float = 1.0, pan: float = 0.0) -> None:
    """Adds a mono signal at `at` seconds, wrapping past the end so the loop is seamless."""
    i = int(round(at * SR)) % N
    idx = (i + np.arange(len(sig))) % N
    np.add.at(mix[:, 0], idx, sig * gain * (1 - max(pan, 0)))
    np.add.at(mix[:, 1], idx, sig * gain * (1 + min(pan, 0)))


def env(n: int, a: float, d: float) -> np.ndarray:
    t = np.arange(n) / SR
    return np.minimum(t / a, 1) * np.exp(-t / d)


def pluck(m: float, dur: float = 0.5, bright: float = 0.35) -> np.ndarray:
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t) + bright * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.05) + 0.2 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.12)
    return s * env(n, 0.003, dur / 4.5)


def bass(m: float, dur: float = 0.42) -> np.ndarray:
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.08)
    return np.tanh(1.6 * s) * env(n, 0.004, dur / 2.6)


def kick() -> np.ndarray:
    n = int(0.3 * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * (48 * t + (150 - 48) * 0.035 * (1 - np.exp(-t / 0.035)))
    return np.sin(ph) * np.exp(-t / 0.11)


def clap() -> np.ndarray:
    n = int(0.22 * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    noise = np.convolve(noise, [1, -0.86], mode="same")  # crude high-pass
    burst = sum(np.exp(-np.maximum(t - d, 0) / 0.012) * (t >= d) for d in (0, 0.011, 0.023))
    return noise * (0.5 * burst + np.exp(-t / 0.07)) * 0.35


def hat(dur: float = 0.05) -> np.ndarray:
    n = int(dur * SR * 3); t = np.arange(n) / SR
    noise = np.diff(rng.standard_normal(n + 2), 2)
    return noise * np.exp(-t / (dur / 2.5)) * 0.12


CHORDS = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]  # C G Am F
# the hook, in eighth notes per bar (None = rest); second half answers the first
HOOK_A = [[76, None, 79, 76, None, 72, 74, None], [74, None, 79, 74, None, 71, 72, None],
          [72, None, 76, 72, None, 69, 71, None], [72, None, 77, 76, None, 74, 72, None]]
HOOK_B = [[79, None, 84, 79, None, 76, 79, None], [79, None, 83, 79, None, 74, 76, None],
          [76, None, 81, 76, None, 72, 74, None], [77, 76, 74, 72, None, 74, 76, None]]
E = BEAT / 2
SWING = 0.03

for bar in range(BARS):
    t0 = bar * 4 * BEAT
    root, chord = CHORDS[(bar // 2) % 4]
    section = bar // 8  # 0 = first pass, 1 = fuller second pass
    for b in (0, 2):
        put(kick(), t0 + b * BEAT, 0.9)
    if bar % 2 == 1:
        put(kick(), t0 + 3.5 * BEAT, 0.6)
    for b in (1, 3):
        put(clap(), t0 + b * BEAT, 0.8, 0.1)
    for e in range(8):
        put(hat(), t0 + e * E + (SWING if e % 2 else 0), 1.0 if e % 2 else 0.6, -0.25)
    for e, g in ((0, 1.0), (3, 0.8), (4, 0.9), (6, 0.75), (7, 0.6)):
        put(bass(root + (12 if e == 7 else 0)), t0 + e * E + (SWING if e % 2 else 0), 0.55 * g)
    for e in (1, 3, 5, 7):  # off-beat chord stabs
        for k, m in enumerate(chord):
            put(pluck(m, 0.3, 0.2), t0 + e * E + SWING, 0.11, (k - 1) * 0.3)
    hook = (HOOK_B if section else HOOK_A)[(bar // 2) % 4]
    if bar % 2 == 0 or section:
        for e, m in enumerate(hook):
            if m is not None:
                put(pluck(m, 0.55), t0 + e * E + (SWING if e % 2 else 0), 0.3, 0.2)
                put(pluck(m + 12, 0.3, 0.1), t0 + e * E + (SWING if e % 2 else 0) + E * 1.5, 0.07, -0.45)  # echo

mix /= np.max(np.abs(mix)) * 1.12
mix = np.tile(mix, (7, 1))  # 4 minutes: the page never has to loop it
fade = int(3 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
pcm = (mix * 32767).astype("<i2")
wav = OUT.replace(".mp3", ".wav")
with wave.open(wav, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "96k", OUT], check=True)
os.remove(wav)
print(f"{OUT}: {len(mix) / SR:.1f}s")
