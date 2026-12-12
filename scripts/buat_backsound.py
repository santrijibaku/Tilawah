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


def suasana(nama, jenis, seed):
    """Suara alam sintesis: angin (desir naik-turun) atau hujan (rintik + desis)."""
    rng = np.random.default_rng(seed)
    n = int(DUR * SR)
    t = np.arange(n) / SR
    putih = rng.normal(0, 1, n)
    if jenis == "angin":
        x = np.zeros(n)
        for lebar, kec in ((900, 0.05), (250, 0.09), (80, 0.13)):
            pita = np.convolve(putih, np.ones(lebar) / lebar, mode="same")
            x += pita * (0.4 + 0.6 * (0.5 + 0.5 * np.sin(2 * np.pi * kec * t + lebar))) * np.sqrt(lebar)
    else:
        desis = np.convolve(putih, np.ones(6) / 6, mode="same") - np.convolve(putih, np.ones(60) / 60, mode="same")
        x = desis * 0.6
        tetes = np.zeros(n)
        idx = rng.integers(0, n - 2000, 9000)
        for i in idx:
            k = rng.random()
            panjang = 300 + int(k * 900)
            tetes[i : i + panjang] += rng.normal(0, 1, panjang) * np.exp(-np.arange(panjang) / (60 + k * 200)) * (0.3 + k)
        x += np.convolve(tetes, np.ones(3) / 3, mode="same") * 0.5
    x /= np.abs(x).max()
    x *= 0.6
    f = int(3 * SR)
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    geser = int(0.02 * SR)
    st = np.stack([x, np.concatenate([np.zeros(geser), x[:-geser]])], 1)
    simpan(st, f"suasana-{nama}", -26)


def simpan(st, nama, lufs):
    wav = OUT / f"{nama}.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes())
    mp3 = OUT / f"{nama}.mp3"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", f"loudnorm=I={lufs}:TP=-2",
                    "-ar", "44100", "-b:a", "160k", str(mp3)], check=True)
    wav.unlink()
    print(mp3.name)


def lagu(nama, akar, progresi, seed, durasi_akor=5.0, bas=0.55, terang=1.0):
    rng = np.random.default_rng(seed)
    total = int(DUR * SR)
    mel = np.zeros(total + SR * 8)
    t = 0.8
    i = 0
    while t < DUR - 3:
        akor = progresi[i % len(progresi)]
        nada = [akar + n for n in akor]
        # bas pelan di awal akor
        s = int(t * SR)
        b = piano(hz(nada[0] - 12), 6, bas, rng)
        mel[s : s + len(b)] += b
        # arpeggio jarang, sedikit acak
        langkah = [0.0, 1.25, 2.5, 3.6]
        urut = [1, 2, 3, 2] if i % 2 == 0 else [2, 3, 1, 4]
        for k, dt in enumerate(langkah):
            nn = nada[min(urut[k], len(nada) - 1)] + (12 if urut[k] == 4 else 0)
            if urut[k] == 4:
                nn = nada[1] + 12
            s = int((t + dt + rng.random() * 0.08) * SR)
            p = piano(hz(nn), 5, (0.32 + rng.random() * 0.1) * terang, rng)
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
    simpan(st, f"musik-{nama}", -20)


if __name__ == "__main__":
    # akor relatif terhadap akar (semiton): minor, VI, III, VII
    lagu("renungan", 50, [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 9]], 1)   # D minor
    lagu("sunyi", 45, [[0, 3, 7, 12], [-2, 2, 5, 9], [-4, 0, 3, 7], [-5, -2, 2, 5]], 2)       # A minor
    lagu("rindu", 48, [[0, 3, 7, 10], [5, 8, 12, 15], [-4, 0, 3, 7], [-5, -1, 2, 7]], 3)      # C minor
    # harap: mayor lembut (F mayor: I - V/vi - vi - IV), lebih terang
    lagu("harap", 53, [[0, 4, 7, 11], [-5, -1, 2, 7], [-3, 0, 4, 7], [-7, -3, 0, 4]], 4, 5.0, 0.45, 1.1)
    # peringatan: rendah & berat (B minor, akor turun, tempo lambat)
    lagu("peringatan", 47, [[0, 3, 7, 12], [-1, 3, 6, 11], [-4, 0, 3, 8], [-5, -2, 2, 7]], 5, 6.0, 0.8, 0.8)
    suasana("angin", "angin", 6)
    suasana("hujan", "hujan", 7)
