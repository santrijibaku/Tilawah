"""Backsound gelap & tenang (piano pelan + pad + gema) yang disintesis sendiri.
Tidak memakai rekaman/musik orang lain, jadi aman dari klaim Content ID.

  python scripts/buat_backsound.py   -> public/sufi/musik-<nama>.mp3 (40 detik)
"""
import subprocess, wave
from pathlib import Path
import numpy as np
from scipy.signal import fftconvolve

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "sufi"
SR = 44100
DUR = 40.0


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def piano(f, lama, kuat, rng):
    """Nada piano sederhana: harmonik dengan peluruhan, sedikit inharmonik."""
    t = np.arange(int(lama * SR)) / SR
    x = np.zeros_like(t)
    for n in range(1, 9):
        fn = f * n * np.sqrt(1 + 0.0004 * n * n)
        amp = (1 / n ** 1.6) * (0.85 + 0.3 * rng.random())
        x += amp * np.sin(2 * np.pi * fn * t + rng.random() * 6.28) * np.exp(-t * (0.55 + n * 0.45))
    serang = np.clip(t / 0.008, 0, 1)
    return x * serang * kuat


def pad(frek, sr_len):
    t = np.arange(sr_len) / SR
    x = np.zeros_like(t)
    for i, f in enumerate(frek):
        for d in (-0.6, 0.6):
            x += np.sin(2 * np.pi * (f + d) * t + i) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.05 + i * 0.013) * t + i))
    return x / (len(frek) * 2)


def gema(x, detik=4.5, basah=0.45, seed=0):
    rng = np.random.default_rng(seed)
    n = int(detik * SR)
    t = np.arange(n) / SR
    ir = rng.normal(0, 1, n) * np.exp(-t * 6.9 / detik)
    # redam frekuensi tinggi pada ekor
    ir = np.convolve(ir, np.ones(12) / 12, mode="same")
    ir /= np.sqrt((ir ** 2).sum())
    y = fftconvolve(x, ir)[: len(x)]
    return x * (1 - basah) + y * basah * 3.0


def lagu(nama, akar, progresi, seed):
    rng = np.random.default_rng(seed)
    total = int(DUR * SR)
    mel = np.zeros(total + SR * 8)
    durasi_akor = 5.0
    t = 0.8
    i = 0
    while t < DUR - 3:
        akor = progresi[i % len(progresi)]
        nada = [akar + n for n in akor]
        # bas pelan di awal akor
        s = int(t * SR)
        b = piano(hz(nada[0] - 12), 6, 0.55, rng)
        mel[s : s + len(b)] += b
        # arpeggio jarang, sedikit acak
        langkah = [0.0, 1.25, 2.5, 3.6]
        urut = [1, 2, 3, 2] if i % 2 == 0 else [2, 3, 1, 4]
        for k, dt in enumerate(langkah):
            nn = nada[min(urut[k], len(nada) - 1)] + (12 if urut[k] == 4 else 0)
            if urut[k] == 4:
                nn = nada[1] + 12
            s = int((t + dt + rng.random() * 0.08) * SR)
            p = piano(hz(nn), 5, 0.32 + rng.random() * 0.1, rng)
            mel[s : s + len(p)] += p
        t += durasi_akor
        i += 1
    mel = mel[:total]
    bantal = pad([hz(akar - 12), hz(akar - 5), hz(akar)], total) * 0.22
    # desis angin lembut
    angin = np.convolve(rng.normal(0, 1, total), np.ones(400) / 400, mode="same")
    angin *= 0.25 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.04 * np.arange(total) / SR))
    x = gema(mel, 5.0, 0.55, seed) + gema(bantal, 3.0, 0.3, seed + 1) + angin
    x /= np.abs(x).max()
    x *= 0.7
    f_in, f_out = int(2.5 * SR), int(5 * SR)
    x[:f_in] *= np.linspace(0, 1, f_in)
    x[-f_out:] *= np.linspace(1, 0, f_out)
    # stereo lebar sederhana
    geser = int(0.012 * SR)
    st = np.stack([x, np.concatenate([np.zeros(geser), x[:-geser]])], 1)
    wav = OUT / f"musik-{nama}.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())
    mp3 = OUT / f"musik-{nama}.mp3"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", "loudnorm=I=-20:TP=-2",
                    "-ar", "44100", "-b:a", "160k", str(mp3)], check=True)
    wav.unlink()
    print(mp3.name)


if __name__ == "__main__":
    # akor relatif terhadap akar (semiton): minor, VI, III, VII
    lagu("renungan", 50, [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 9]], 1)   # D minor
    lagu("sunyi", 45, [[0, 3, 7, 12], [-2, 2, 5, 9], [-4, 0, 3, 7], [-5, -2, 2, 5]], 2)       # A minor
    lagu("rindu", 48, [[0, 3, 7, 10], [5, 8, 12, 15], [-4, 0, 3, 7], [-5, -1, 2, 7]], 3)      # C minor
