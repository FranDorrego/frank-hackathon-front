"""Synthesises the sound-effects track of the story film (no samples, no network).

Usage: python3 video/sfx.py   -> public/videos/.sfx.wav (picked up by `render.py film <lang>`).
Event times mirror src/film/story.tsx. Requires numpy.
"""
import os, wave
import numpy as np

SR = 44100
DUR = 100.0
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "videos", ".sfx.wav")
rng = np.random.default_rng(7)
mix = np.zeros(int(SR * DUR), dtype=np.float64)


def add(at: float, sig: np.ndarray, vol: float) -> None:
    i = int(at * SR)
    n = min(len(sig), len(mix) - i)
    if n > 0:
        mix[i:i + n] += sig[:n] * vol


def env(n: int, a: float, r: float) -> np.ndarray:
    e = np.ones(n)
    na, nr = max(int(a * SR), 1), max(int(r * SR), 1)
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e


def tone(f: float, d: float, a=0.005, r=0.08) -> np.ndarray:
    t = np.arange(int(d * SR)) / SR
    return np.sin(2 * np.pi * f * t) * env(len(t), a, min(r, d * 0.8))


def lowpass(x: np.ndarray, hz: float) -> np.ndarray:
    k = 1 - np.exp(-2 * np.pi * hz / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += k * (v - acc)
        y[i] = acc
    return y


def noise(d: float, lo: float, hi: float) -> np.ndarray:
    x = rng.standard_normal(int(d * SR))
    return lowpass(x, hi) - (lowpass(x, lo) if lo > 0 else 0)


def norm(x: np.ndarray) -> np.ndarray:
    return x / (np.max(np.abs(x)) + 1e-9)


# 1 — the road, the braking and the crash
road = norm(noise(5.0, 0, 160)); add(0, road * env(len(road), 0.6, 0.25), 0.22)
skid = norm(noise(1.5, 1800, 4200)); add(3.5, skid * env(len(skid), 0.25, 0.1), 0.10)
t = np.arange(int(0.7 * SR)) / SR
add(5.0, norm(noise(0.7, 0, 900)) * np.exp(-t * 7), 0.9)
add(5.0, np.sin(2 * np.pi * 52 * t) * np.exp(-t * 9), 0.8)
glass = norm(noise(1.1, 4500, 12000)); add(5.05, glass * np.exp(-np.arange(len(glass)) / SR * 4.5), 0.16)
# 2 — ringback, then busy
for at in (12.2, 15.2):
    add(at, tone(425, 1.0, 0.02, 0.05), 0.05)
for i in range(4):
    add(18.6 + i * 0.5, tone(425, 0.25, 0.01, 0.03), 0.06)
# 3 — notifications piling up
for at in (22.5, 24.8, 27.0, 29.2, 31.4):
    add(at, tone(1175, 0.09), 0.10); add(at + 0.09, tone(1568, 0.16, r=0.12), 0.10)
# 4 — chat: client messages (lower pop) and assistant replies (higher pop)
for at, f in ((35.2, 620), (37.6, 940), (40.6, 620), (44.2, 940), (48.2, 940), (49.6, 620), (51.4, 940), (53.2, 620), (54.6, 1240)):
    add(at, tone(f, 0.07, 0.003, 0.05), 0.11)
add(54.6, tone(1560, 0.22, r=0.18), 0.08)
# 5 — the case arrives
add(60.0, tone(880, 0.14), 0.12); add(60.14, tone(1320, 0.4, r=0.3), 0.12)
# 6 — clicks
for at in (64.6, 70.8):
    add(at, tone(2100, 0.02, 0.001, 0.015), 0.10)
add(74.0, tone(1320, 0.12), 0.06)
# 7 — access denied, then the trace lighting up
add(85.0, tone(220, 0.22, r=0.15), 0.10)
for i in range(5):
    add(87 + i * 0.6, tone(660 + i * 110, 0.08), 0.07)
# scene changes
for at in (10.8, 21.8, 33.8, 55.8, 61.8, 79.8, 91.3):
    w = norm(noise(0.55, 300, 1400)); add(at, w * env(len(w), 0.28, 0.25), 0.07)
# 8 — closing chord
for f in (392.0, 493.9, 587.3, 784.0):
    add(92.2, tone(f, 4.5, 0.6, 2.5), 0.035)

mix = np.tanh(mix * 1.1) * 0.9
pcm = (np.stack([mix, mix], axis=1) * 32767).astype(np.int16)
with wave.open(OUT, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print(OUT, f"{DUR:.0f}s")
