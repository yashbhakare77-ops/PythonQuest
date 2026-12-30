"""
Python Quest — Pure Python 44.1 kHz 16-bit PCM WAV Sound Effects Generator.
Generates crisp, unmistakable fantasy RPG sound effects in app/public/sfx/:
  - click.wav          (crisp crystal tap)
  - scroll.wav         (magical parchment swoosh + harp shimmer)
  - correct.wav        (bright ascending victory chime)
  - wrong.wav          (distinct low descending buzzer/gong)
  - level-complete.wav (uplifting quest-complete fanfare)
  - reward.wav         (golden treasure-chest unlock sparkle fanfare)
  - rank-up.wav        (royal coronation brass/chime chord)
Zero external packages required (uses stdlib math, struct, wave, random).
"""

import math
import random
import struct
import wave
from pathlib import Path

SR = 44100
OUT_DIR = Path(__file__).resolve().parent.parent / "app" / "public" / "sfx"


def _wave_sample(phase: float, kind: str) -> float:
    p = phase % 1.0
    if kind == "sine":
        return math.sin(2.0 * math.pi * p)
    if kind == "triangle":
        return 4.0 * abs(p - 0.5) - 1.0
    if kind == "saw":
        return 2.0 * p - 1.0
    if kind == "square":
        return 1.0 if p < 0.5 else -1.0
    if kind == "bell":
        return (
            0.60 * math.sin(2.0 * math.pi * p)
            + 0.28 * math.sin(4.0 * math.pi * p)
            + 0.12 * math.sin(6.0 * math.pi * p)
        )
    if kind == "harp":
        return (
            0.70 * math.sin(2.0 * math.pi * p)
            + 0.22 * math.sin(4.0 * math.pi * p)
            + 0.08 * math.sin(8.0 * math.pi * p)
        )
    return 0.0


def _mix_tone(buf: list[float], freq: float, start_s: float, dur_s: float, amp: float = 0.5,
              kind: str = "bell", slide_to: float | None = None, attack_s: float = 0.008, decay: float = 4.2):
    n_start = int(start_s * SR)
    n_len = int(dur_s * SR)
    phase = 0.0
    for i in range(n_len):
        idx = n_start + i
        if idx >= len(buf):
            break
        t = i / SR
        frac = i / max(1, n_len - 1)
        cur_freq = freq * ((slide_to / freq) ** frac) if slide_to else freq
        phase += cur_freq / SR

        # Smooth attack + exponential release envelope
        if t < attack_s:
            env = t / max(1e-6, attack_s)
        else:
            env = math.exp(-decay * (t - attack_s) / max(0.02, dur_s - attack_s))
        # Soft tail fade-out last 8ms to avoid clicks
        rem = dur_s - t
        if rem < 0.008:
            env *= max(0.0, rem / 0.008)

        buf[idx] += _wave_sample(phase, kind) * amp * env


def _mix_noise_swoosh(buf: list[float], start_s: float, dur_s: float, amp: float = 0.12):
    rng = random.Random(42)
    n_start = int(start_s * SR)
    n_len = int(dur_s * SR)
    lp = 0.0
    for i in range(n_len):
        idx = n_start + i
        if idx >= len(buf):
            break
        frac = i / max(1, n_len - 1)
        alpha = 0.04 + 0.22 * math.sin(math.pi * frac)
        lp += alpha * (rng.uniform(-1.0, 1.0) - lp)
        env = math.sin(math.pi * frac) ** 1.4
        buf[idx] += lp * amp * env


def _save_wav(name: str, buf: list[float], target_peak: float = 0.88):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    peak = max((abs(x) for x in buf), default=1.0) or 1.0
    scale = (target_peak / peak) if peak > 0 else 1.0
    path = OUT_DIR / name
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        frames = bytearray()
        for s in buf:
            v = max(-1.0, min(1.0, s * scale))
            frames.extend(struct.pack("<h", int(v * 32767)))
        wf.writeframes(bytes(frames))
    print(f"Generated {path.name:20s} ({len(buf)/SR:.2f}s, {path.stat().st_size:,} bytes)")


def make_all():
    # 1. Crisp crystal UI click (0.09s)
    b = [0.0] * int(0.09 * SR)
    _mix_tone(b, 1080, 0.0, 0.065, 0.65, "triangle", slide_to=580, attack_s=0.002, decay=6.5)
    _mix_tone(b, 2160, 0.0, 0.040, 0.28, "sine", slide_to=1240, attack_s=0.002, decay=7.5)
    _save_wav("click.wav", b, 0.72)

    # 2. Enchanted scroll open (0.50s)
    b = [0.0] * int(0.50 * SR)
    _mix_noise_swoosh(b, 0.0, 0.34, 0.28)
    for i, f in enumerate([392.0, 493.88, 587.33, 783.99]):
        _mix_tone(b, f, 0.05 + i * 0.065, 0.30, 0.36, "harp", attack_s=0.01, decay=4.0)
    _save_wav("scroll.wav", b, 0.78)

    # 3. Correct answer — joyful bright ascending chime (0.78s)
    b = [0.0] * int(0.78 * SR)
    for i, f in enumerate([523.25, 659.25, 783.99, 1046.50]):
        _mix_tone(b, f, i * 0.075, 0.42, 0.48, "bell", attack_s=0.006, decay=3.6)
    # Sparkling upper octave chime
    _mix_tone(b, 1318.51, 0.24, 0.50, 0.28, "sine", attack_s=0.008, decay=3.2)
    _save_wav("correct.wav", b, 0.88)

    # 4. Wrong answer — distinct deep descending buzzer/gong (0.68s)
    b = [0.0] * int(0.68 * SR)
    _mix_tone(b, 240.0, 0.00, 0.26, 0.55, "saw", slide_to=175.0, attack_s=0.006, decay=2.8)
    _mix_tone(b, 234.0, 0.00, 0.26, 0.35, "triangle", slide_to=168.0, attack_s=0.006, decay=2.8)
    _mix_tone(b, 178.0, 0.20, 0.46, 0.60, "saw", slide_to=112.0, attack_s=0.008, decay=2.4)
    _mix_tone(b, 120.0, 0.20, 0.46, 0.45, "square", slide_to=86.0, attack_s=0.010, decay=2.8)
    _save_wav("wrong.wav", b, 0.86)

    # 5. Level Complete fanfare (1.05s)
    b = [0.0] * int(1.05 * SR)
    notes = [(523.25, 0.0), (659.25, 0.10), (783.99, 0.20), (1046.50, 0.30)]
    for f, st in notes:
        _mix_tone(b, f, st, 0.55, 0.45, "harp", attack_s=0.006, decay=3.2)
    # Final triumphant chord
    for f in (523.25, 659.25, 783.99, 1046.50, 1318.51):
        _mix_tone(b, f, 0.42, 0.62, 0.30, "bell", attack_s=0.01, decay=2.6)
    _save_wav("level-complete.wav", b, 0.90)

    # 6. Reward / Treasure Chest / Achievement Unlocked sparkle fanfare (1.40s)
    b = [0.0] * int(1.40 * SR)
    arp = [523.25, 659.25, 783.99, 987.77, 1046.50, 1318.51, 1567.98]
    for i, f in enumerate(arp):
        _mix_tone(b, f, i * 0.075, 0.62, 0.42, "bell", attack_s=0.006, decay=3.0)
        _mix_tone(b, f * 0.5, i * 0.075, 0.45, 0.18, "triangle", attack_s=0.01, decay=3.2)
    # Golden shimmer tail
    for f in (1046.50, 1318.51, 1567.98, 2093.00):
        _mix_tone(b, f, 0.56, 0.82, 0.24, "sine", attack_s=0.015, decay=2.4)
    _save_wav("reward.wav", b, 0.92)

    # 7. Royal Rank-Up coronation chord fanfare (1.75s)
    b = [0.0] * int(1.75 * SR)
    for f in (293.66, 440.0, 587.33):
        _mix_tone(b, f, 0.0, 0.58, 0.34, "saw", attack_s=0.03, decay=2.2)
    for f in (369.99, 554.37, 739.99):
        _mix_tone(b, f, 0.34, 0.62, 0.36, "bell", attack_s=0.02, decay=2.2)
    for f in (440.0, 659.25, 880.0, 1174.66, 1318.51):
        _mix_tone(b, f, 0.68, 1.05, 0.34, "harp", attack_s=0.015, decay=2.0)
    _save_wav("rank-up.wav", b, 0.92)


if __name__ == "__main__":
    make_all()
