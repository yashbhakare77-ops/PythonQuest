"""
Python Quest — Pure Python Stereo 44.1 kHz Dark Trap / Esports Background Music Generator.
Zero external packages required (uses stdlib math, random, struct, wave, array).

Generates two seamless, studio-style stereo loops in app/public/sfx/:
  - arena-theme.wav  (140 BPM, 8 bars = 13.714s — deep sliding 808, trap clap, hi-hat rolls,
                      dark atmospheric bell/pluck melody, ping-pong delay & stereo reverb)
  - boss-theme.wav   (150 BPM, 8 bars = 12.800s — higher-octane boss-rush remix with faster
                      808 bounce, extra triplet hi-hat rolls, brass stabs & snare fill)
"""

import math
import random
import struct
import wave
from pathlib import Path

SR = 44100
OUT_DIR = Path(__file__).resolve().parent.parent / "app" / "public" / "sfx"


def _midi_to_hz(note: float) -> float:
    return 440.0 * (2.0 ** ((note - 69.0) / 12.0))


def _add_stereo(L: list[float], R: list[float], idx: int, val: float, pan: float = 0.0) -> None:
    """Equal-power pan: pan in [-1.0 (left), +1.0 (right)]."""
    if idx < 0 or idx >= len(L):
        return
    ang = (pan + 1.0) * 0.25 * math.pi
    L[idx] += val * math.cos(ang)
    R[idx] += val * math.sin(ang)


def _add_wrap(buf: list[float], idx: int, val: float) -> None:
    """Circular buffer add so tails wrap seamlessly across the loop boundary!"""
    n = len(buf)
    buf[idx % n] += val


def _mix_kick(L: list[float], R: list[float], sc: list[float], start_s: float, beat_s: float, amp: float = 0.92):
    n_start = int(start_s * SR)
    dur_s = 0.24
    n_len = int(dur_s * SR)
    phase = 0.0
    n_total = len(L)
    for i in range(n_len):
        t = i / SR
        # Hard punch sweep 158 Hz -> 43 Hz
        freq = 43.0 + 115.0 * math.exp(-t * 36.0)
        phase += freq / SR
        # Click transient in first 5 ms for speaker cut-through
        click = math.sin(2.0 * math.pi * 1600.0 * t) * math.exp(-t * 260.0) * 0.28
        body = math.sin(2.0 * math.pi * phase) * math.exp(-t * 14.5)
        sample = math.tanh((body + click) * 1.45) * amp
        idx = (n_start + i) % n_total
        L[idx] += sample
        R[idx] += sample
        # Sidechain ducking dip for the 808 sub
        duck = 1.0 - 0.72 * math.exp(-t * 16.0)
        if duck < sc[idx]:
            sc[idx] = duck


def _mix_808(L: list[float], R: list[float], sc: list[float], start_s: float, dur_s: float,
             midi_note: float, amp: float = 0.72, slide_to: float | None = None, slide_at: float = 0.6):
    n_start = int(start_s * SR)
    n_len = int(dur_s * SR)
    n_total = len(L)
    phase = 0.0
    f0 = _midi_to_hz(midi_note)
    f1 = _midi_to_hz(slide_to) if slide_to is not None else f0

    for i in range(n_len):
        t = i / SR
        frac = i / max(1, n_len - 1)
        if slide_to is not None and frac > slide_at:
            s_frac = (frac - slide_at) / max(1e-5, 1.0 - slide_at)
            freq = f0 * ((f1 / f0) ** (s_frac ** 0.85))
        else:
            # Tiny initial pitch thump
            freq = f0 * (1.0 + 0.55 * math.exp(-t * 58.0))
        phase += freq / SR

        # Smooth attack + thick sustained tail + gentle release
        attack = min(1.0, t / 0.006)
        env = attack * math.exp(-t * 1.75)
        if dur_s - t < 0.025:
            env *= max(0.0, (dur_s - t) / 0.025)

        # Warm harmonic saturation so 808 is audible even on laptop speakers!
        raw = math.sin(2.0 * math.pi * phase) + 0.24 * math.sin(4.0 * math.pi * phase) + 0.08 * math.sin(6.0 * math.pi * phase)
        sat = math.tanh(raw * 1.55) * 0.85

        idx = (n_start + i) % n_total
        val = sat * env * amp * sc[idx]
        L[idx] += val
        R[idx] += val


def _mix_trap_clap_snare(L: list[float], R: list[float], rev_L: list[float], rev_R: list[float],
                         start_s: float, amp: float = 0.68, seed: int = 7):
    rng = random.Random(seed)
    n_start = int(start_s * SR)
    dur_s = 0.23
    n_len = int(dur_s * SR)
    n_total = len(L)

    # 3 micro-delayed clap bursts for wide modern trap snap
    bursts = [(0.000, -0.35), (0.009, 0.35), (0.017, 0.0)]
    hp_prev = 0.0
    x_prev = 0.0
    for i in range(n_len):
        t = i / SR
        idx = (n_start + i) % n_total

        # Crisp snare noise
        wn = rng.uniform(-1.0, 1.0)
        hp = 0.72 * (hp_prev + wn - x_prev)
        hp_prev, x_prev = hp, wn

        clap_env = 0.0
        for bt, _ in bursts:
            if t >= bt:
                clap_env += math.exp(-(t - bt) * 58.0) * 0.45
        tail_env = math.exp(-t * 21.0) * 0.65
        snap_L = hp * (tail_env + clap_env * (1.1 if t < 0.025 else 0.7)) * amp
        snap_R = hp * (tail_env + clap_env * (0.7 if t < 0.025 else 1.1)) * amp

        # Punchy woody snare body (195 Hz -> 140 Hz)
        body = math.sin(2.0 * math.pi * (140.0 + 75.0 * math.exp(-t * 42.0)) * t) * math.exp(-t * 24.0) * 0.42 * amp

        L[idx] += snap_L + body
        R[idx] += snap_R + body
        rev_L[idx] += (snap_L + body) * 0.22
        rev_R[idx] += (snap_R + body) * 0.22


def _mix_hihat(L: list[float], R: list[float], start_s: float, dur_s: float = 0.055,
               amp: float = 0.24, pan: float = 0.0, pitch_shift: float = 1.0, seed: int = 11):
    rng = random.Random(seed)
    n_start = int(start_s * SR)
    n_len = int(dur_s * SR)
    n_total = len(L)
    # Metallic inharmonic partials + bright filtered noise = crisp modern trap hat
    hp_prev = 0.0
    x_prev = 0.0
    decay = 7.5 / max(0.025, dur_s)
    for i in range(n_len):
        t = i / SR
        wn = rng.uniform(-1.0, 1.0)
        hp = 0.84 * (hp_prev + wn - x_prev)
        hp_prev, x_prev = hp, wn
        metal = (
            math.sin(2.0 * math.pi * 6120.0 * pitch_shift * t)
            + math.sin(2.0 * math.pi * 8340.0 * pitch_shift * t)
            + math.sin(2.0 * math.pi * 10280.0 * pitch_shift * t)
        ) * 0.14
        env = min(1.0, t / 0.0015) * math.exp(-t * decay)
        val = (hp * 0.88 + metal * 0.35) * env * amp
        idx = (n_start + i) % n_total
        ang = (pan + 1.0) * 0.25 * math.pi
        L[idx] += val * math.cos(ang)
        R[idx] += val * math.sin(ang)


def _mix_dark_bell(L: list[float], R: list[float], rev_L: list[float], rev_R: list[float],
                   start_s: float, dur_s: float, midi_note: float, amp: float = 0.24, pan: float = 0.0):
    """Cinematic dark bell/pluck lead with warm stereo chorus detuning."""
    n_start = int(start_s * SR)
    n_len = int(dur_s * SR)
    n_total = len(L)
    f = _midi_to_hz(midi_note)
    detune_L = f * 0.9965
    detune_R = f * 1.0035

    for i in range(n_len):
        t = i / SR
        idx = (n_start + i) % n_total
        att = min(1.0, t / 0.008)
        env = att * math.exp(-t * 3.8)
        over_env = att * math.exp(-t * 9.5)

        vL = (
            0.62 * math.sin(2.0 * math.pi * detune_L * t)
            + 0.26 * math.sin(4.0 * math.pi * detune_L * t) * over_env
            + 0.14 * math.sin(6.0 * math.pi * f * t) * over_env
        ) * env * amp
        vR = (
            0.62 * math.sin(2.0 * math.pi * detune_R * t)
            + 0.26 * math.sin(4.0 * math.pi * detune_R * t) * over_env
            + 0.14 * math.sin(6.0 * math.pi * f * t) * over_env
        ) * env * amp

        wL = 0.72 + 0.28 * (-pan)
        wR = 0.72 + 0.28 * pan
        L[idx] += vL * wL
        R[idx] += vR * wR
        rev_L[idx] += vL * 0.42
        rev_R[idx] += vR * 0.42


def _mix_brass_stab(L: list[float], R: list[float], rev_L: list[float], rev_R: list[float],
                    start_s: float, dur_s: float, chord_midi: list[float], amp: float = 0.16):
    """Dark wide synth-brass stab for heroic esports impact."""
    n_start = int(start_s * SR)
    n_len = int(dur_s * SR)
    n_total = len(L)
    lp_L = 0.0
    lp_R = 0.0
    freqs = [_midi_to_hz(m) for m in chord_midi]

    for i in range(n_len):
        t = i / SR
        idx = (n_start + i) % n_total
        att = min(1.0, t / 0.025)
        env = att * math.exp(-t * 2.1)
        if dur_s - t < 0.06:
            env *= max(0.0, (dur_s - t) / 0.06)

        sL = 0.0
        sR = 0.0
        for f in freqs:
            pL = (f * 0.995 * t) % 1.0
            pR = (f * 1.005 * t) % 1.0
            sL += (2.0 * pL - 1.0)
            sR += (2.0 * pR - 1.0)
        sL /= len(freqs)
        sR /= len(freqs)

        # Sweeping lowpass filter for rich cinematic brass bite
        alpha = 0.06 + 0.22 * math.exp(-t * 4.5)
        lp_L += alpha * (sL - lp_L)
        lp_R += alpha * (sR - lp_R)

        vL = lp_L * env * amp
        vR = lp_R * env * amp
        L[idx] += vL
        R[idx] += vR
        rev_L[idx] += vL * 0.35
        rev_R[idx] += vR * 0.35


def _mix_atmosphere_pad(L: list[float], R: list[float], start_s: float, dur_s: float,
                        chord_midi: list[float], amp: float = 0.11):
    """Lush wide dark minor pad filling the stereo background smoothly."""
    n_start = int(start_s * SR)
    n_len = int(dur_s * SR)
    n_total = len(L)
    freqs = [_midi_to_hz(m) for m in chord_midi]
    for i in range(n_len):
        t = i / SR
        idx = (n_start + i) % n_total
        frac = i / max(1, n_len - 1)
        env = math.sin(math.pi * frac) ** 0.55
        sL = 0.0
        sR = 0.0
        for k, f in enumerate(freqs):
            det = 0.996 if k % 2 == 0 else 1.004
            sL += math.sin(2.0 * math.pi * f * det * t) + 0.25 * math.sin(4.0 * math.pi * f * t)
            sR += math.sin(2.0 * math.pi * f * (2.0 - det) * t) + 0.25 * math.sin(4.0 * math.pi * f * t)
        sL /= len(freqs)
        sR /= len(freqs)
        L[idx] += sL * env * amp
        R[idx] += sR * env * amp


def _apply_ping_pong_delay(bus_L: list[float], bus_R: list[float], delay_s: float, feedback: float = 0.38):
    """Stereo dotted-8th ping-pong echo wrapped seamlessly around the loop."""
    n = len(bus_L)
    d = max(1, int(delay_s * SR))
    out_L = [0.0] * n
    out_R = [0.0] * n
    for pass_num in range(1, 5):
        gain = feedback ** pass_num
        shift = d * pass_num
        for i in range(n):
            j = (i + shift) % n
            if pass_num % 2 == 1:
                out_R[j] += bus_L[i] * gain
                out_L[j] += bus_R[i] * gain
            else:
                out_L[j] += bus_L[i] * gain
                out_R[j] += bus_R[i] * gain
    for i in range(n):
        bus_L[i] += out_L[i] * 0.55
        bus_R[i] += out_R[i] * 0.55


def _apply_simple_stereo_reverb(L: list[float], R: list[float], rev_L: list[float], rev_R: list[float], wet: float = 0.45):
    """Lightweight circular-wrapped multi-tap stereo plate reverb (zero external libs)."""
    n = len(L)
    taps_L = [(int(0.031 * SR), 0.42), (int(0.073 * SR), 0.31), (int(0.127 * SR), 0.24),
              (int(0.193 * SR), 0.18), (int(0.281 * SR), 0.13), (int(0.389 * SR), 0.09)]
    taps_R = [(int(0.037 * SR), 0.42), (int(0.083 * SR), 0.31), (int(0.139 * SR), 0.24),
              (int(0.211 * SR), 0.18), (int(0.307 * SR), 0.13), (int(0.419 * SR), 0.09)]

    lp_L = 0.0
    lp_R = 0.0
    for i in range(n):
        acc_L = 0.0
        for d, g in taps_L:
            acc_L += rev_L[(i - d) % n] * g
        acc_R = 0.0
        for d, g in taps_R:
            acc_R += rev_R[(i - d) % n] * g
        # Warm damping lowpass
        lp_L += 0.28 * (acc_L - lp_L)
        lp_R += 0.28 * (acc_R - lp_R)
        L[i] += lp_L * wet
        R[i] += lp_R * wet


def _write_stereo_wav(name: str, L: list[float], R: list[float], target_peak: float = 0.90):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    peak = 0.0
    for i in range(len(L)):
        a = abs(L[i])
        b = abs(R[i])
        if a > peak:
            peak = a
        if b > peak:
            peak = b
    scale = (target_peak / peak) if peak > 1e-6 else 1.0

    # Gentle master bus glue saturation + 16-bit stereo PCM
    frames = bytearray(len(L) * 4)
    pos = 0
    for i in range(len(L)):
        sL = math.tanh(L[i] * scale * 1.18) / math.tanh(1.18)
        sR = math.tanh(R[i] * scale * 1.18) / math.tanh(1.18)
        iL = max(-32767, min(32767, int(sL * target_peak * 32767)))
        iR = max(-32767, min(32767, int(sR * target_peak * 32767)))
        struct.pack_into("<hh", frames, pos, iL, iR)
        pos += 4

    path = OUT_DIR / name
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(bytes(frames))
    print(f"Generated {path.name:18s} | stereo 44.1 kHz | {len(L)/SR:.2f}s | {path.stat().st_size:,} bytes")


def build_track(name: str, bpm: float, boss: bool = False):
    bars = 8
    beat_s = 60.0 / bpm
    bar_s = beat_s * 4.0
    total_s = bar_s * bars
    n = int(total_s * SR)

    L = [0.0] * n
    R = [0.0] * n
    rev_L = [0.0] * n
    rev_R = [0.0] * n
    sc = [1.0] * n  # sidechain curve

    # Dark minor heroic trap progression (C minor: Cm -> Ab -> Fm -> G)
    # Deep chest-thumping 808 roots (MIDI 36=C2, 32=Ab1, 41=F2->29=F1, 31=G1)
    prog = [
        {"bass": 36, "slide": None, "chord": [48, 51, 55, 60], "pad": [60, 63, 67]},
        {"bass": 36, "slide": 39,   "chord": [48, 51, 55, 62], "pad": [60, 63, 67]},
        {"bass": 32, "slide": None, "chord": [44, 48, 51, 56], "pad": [56, 60, 63]},
        {"bass": 32, "slide": 34,   "chord": [44, 48, 51, 58], "pad": [56, 60, 63]},
        {"bass": 29, "slide": None, "chord": [41, 44, 48, 53], "pad": [53, 56, 60]},
        {"bass": 29, "slide": 32,   "chord": [41, 44, 48, 55], "pad": [53, 56, 60]},
        {"bass": 31, "slide": None, "chord": [43, 47, 50, 55], "pad": [55, 59, 62]},
        {"bass": 31, "slide": 36,   "chord": [43, 47, 50, 59], "pad": [55, 59, 62]},
    ]

    # Atmospheric cinematic melody motifs (inspired by modern dark trap esports anthems)
    melody_a = [(0.0, 72, 0.55), (0.75, 75, 0.40), (1.5, 74, 0.50), (2.5, 70, 0.48), (3.25, 72, 0.45)]
    melody_b = [(0.0, 68, 0.55), (0.75, 72, 0.40), (1.5, 75, 0.52), (2.5, 74, 0.45), (3.5, 72, 0.42)]
    melody_c = [(0.0, 77, 0.52), (0.75, 75, 0.40), (1.5, 72, 0.50), (2.5, 74, 0.45), (3.25, 75, 0.42)]
    melody_d = [(0.0, 79, 0.58), (0.75, 77, 0.40), (1.5, 75, 74/74 * 0.48), (2.25, 74, 0.42), (3.0, 71, 0.45), (3.5, 74, 0.40)]
    melodies = [melody_a, melody_a, melody_b, melody_b, melody_c, melody_c, melody_d, melody_d]

    for b in range(bars):
        b_start = b * bar_s
        ch = prog[b]

        # 1. Punchy trap kick pattern (syncopated bounce!)
        kick_beats = [0.0, 1.5, 2.5] if not boss else [0.0, 0.75, 1.5, 2.5, 3.25]
        if b % 2 == 1:
            kick_beats.append(3.5)
        for kb in kick_beats:
            _mix_kick(L, R, sc, b_start + kb * beat_s, beat_s, amp=0.90 if boss else 0.86)

        # 2. Half-time trap snare/clap hitting HARD on beat 2.0 (classic 140 BPM feel!)
        _mix_trap_clap_snare(L, R, rev_L, rev_R, b_start + 2.0 * beat_s, amp=0.68, seed=100 + b)
        if b == 3 or b == 7:
            # Energetic snare turnaround fill
            for off, va in [(3.25, 0.34), (3.5, 0.42), (3.75, 0.52)]:
                _mix_trap_clap_snare(L, R, rev_L, rev_R, b_start + off * beat_s, amp=va, seed=200 + b)
        if boss:
            _mix_trap_clap_snare(L, R, rev_L, rev_R, b_start + 0.0 if b == 0 else b_start + 3.75 * beat_s, amp=0.22, seed=300 + b)

        # 3. Crisp trap hi-hats + fast 32nd/triplet rolls panned left/right!
        step_8 = 0.0
        for s in range(8):
            st = b_start + s * 0.5 * beat_s
            vel = 0.23 if s % 2 == 0 else 0.16
            _mix_hihat(L, R, st, dur_s=0.055 if s != 7 else 0.11, amp=vel, pan=-0.22 if s % 2 == 0 else 0.22, pitch_shift=1.0, seed=400 + b * 10 + s)

        # Signature trap hi-hat rolls!
        roll_specs = [(1.25, 4, 0.5, -0.55, 0.55), (3.0, 6 if boss else 4, 0.5, 0.6, -0.6)]
        if boss or b % 2 == 1:
            roll_specs.append((2.25, 4, 0.5, -0.6, 0.6))
        for r_beat, r_cnt, r_span, p0, p1 in roll_specs:
            for j in range(r_cnt):
                frac = j / max(1, r_cnt - 1)
                rt = b_start + (r_beat + frac * r_span) * beat_s
                pan = p0 + (p1 - p0) * frac
                pitch = 0.94 + 0.20 * frac
                vel = 0.12 + 0.11 * (1.0 - abs(frac - 0.5) * 1.4)
                _mix_hihat(L, R, rt, dur_s=0.036, amp=vel, pan=pan, pitch_shift=pitch, seed=700 + b * 50 + j)

        # 4. Wide lush atmosphere pad & dark brass downbeat stab
        _mix_atmosphere_pad(L, R, b_start, bar_s, ch["pad"], amp=0.105)
        if b % 2 == 0 or boss:
            _mix_brass_stab(L, R, rev_L, rev_R, b_start, beat_s * (1.8 if boss else 2.2), ch["chord"], amp=0.175 if boss else 0.145)

        # 5. Cinematic bell/pluck lead melody
        for mb, mn, md in melodies[b]:
            pan = -0.28 if int(mb * 2) % 2 == 0 else 0.28
            _mix_dark_bell(L, R, rev_L, rev_R, b_start + mb * beat_s, md * beat_s * 1.5, mn, amp=0.23, pan=pan)
            if boss:
                # Add fiery octave shimmer in boss rush!
                _mix_dark_bell(L, R, rev_L, rev_R, b_start + mb * beat_s, md * beat_s * 1.1, mn + 12, amp=0.085, pan=-pan)

    # 6. Deep sliding 808 sub-bass (mixed AFTER kick so sidechain curve sc[] works accurately!)
    for b in range(bars):
        b_start = b * bar_s
        ch = prog[b]
        _mix_808(L, R, sc, b_start + 0.0 * beat_s, beat_s * 1.48, ch["bass"], amp=0.72)
        _mix_808(L, R, sc, b_start + 1.5 * beat_s, beat_s * 0.98, ch["bass"] + (12 if boss and b % 2 == 1 else 0), amp=0.58)
        _mix_808(L, R, sc, b_start + 2.5 * beat_s, beat_s * 1.48, ch["bass"], amp=0.68, slide_to=ch["slide"], slide_at=0.45)

    # 7. Stereo ping-pong dotted-8th delay on the melodic reverb bus + lush plate reverb!
    _apply_ping_pong_delay(rev_L, rev_R, delay_s=beat_s * 0.75, feedback=0.40)
    _apply_simple_stereo_reverb(L, R, rev_L, rev_R, wet=0.44)

    _write_stereo_wav(name, L, R, target_peak=0.90)


def main():
    build_track("arena-theme.wav", bpm=140.0, boss=False)
    build_track("boss-theme.wav", bpm=150.0, boss=True)


if __name__ == "__main__":
    main()
