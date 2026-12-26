# Efek suara sintetis (bukan musik): langkah di pasir/batu, koin, gemerisik kantong kain. Hasil WAV 48 kHz mono.
import numpy as np, wave, sys, os
SR = 48000
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)

def simpan(nama, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9
    with wave.open(os.path.join(out, nama), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())

def lowpass(x, fc):
    # satu kutub, dua kali (lembut)
    a = np.exp(-2 * np.pi * fc / SR)
    for _ in range(2):
        y = np.zeros_like(x); p = 0.0
        for i, v in enumerate(x):
            p = (1 - a) * v + a * p; y[i] = p
        x = y
    return x

def highpass(x, fc):
    return x - lowpass(x, fc)

# langkah: tumit (dentum rendah) + gesekan pasir (desis pendek), 4 variasi
for k in range(4):
    n = int(SR * 0.32)
    t = np.arange(n) / SR
    tumit = np.sin(2 * np.pi * (85 + 20 * k) * t) * np.exp(-t / 0.018) * 0.8
    desis = lowpass(rng.standard_normal(n), 2600 + 400 * k) * (np.exp(-t / 0.06)) 
    desis2 = highpass(lowpass(rng.standard_normal(n), 5000), 900) * np.exp(-np.maximum(0, t - 0.05) / 0.05) * (t > 0.04) * 0.5
    x = tumit + desis * 1.2 + desis2
    x *= np.minimum(1, t / 0.002)
    simpan(f'langkah-{k}.wav', x)

# koin: denting logam (frekuensi tak harmonis, cepat redam), 3 variasi + gemerincing (beberapa koin)
def denting(f0, n_s=0.5, seed=0):
    r = np.random.default_rng(seed)
    n = int(SR * n_s); t = np.arange(n) / SR
    x = np.zeros(n)
    for m, amp, dec in [(1, 1, 0.09), (1.47, 0.7, 0.07), (2.09, 0.55, 0.05), (2.76, 0.35, 0.04), (3.51, 0.25, 0.03)]:
        f = f0 * m * (1 + r.uniform(-0.01, 0.01))
        x += amp * np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / dec)
    x += highpass(rng.standard_normal(n), 3000) * np.exp(-t / 0.004) * 0.6
    return x
for k, f0 in enumerate([2650, 3100, 3500]):
    simpan(f'koin-{k}.wav', denting(f0, seed=k))
n = int(SR * 0.9); g = np.zeros(n)
for j in range(9):
    d = denting(2400 + rng.uniform(0, 1500), 0.5, seed=10 + j) * rng.uniform(0.3, 1)
    s = int(rng.uniform(0, 0.35) * SR); g[s:s + len(d)] += d[: n - s]
simpan('gemerincing.wav', g)

# kantong kain: gemerisik (derau pita tengah, bergelombang)
n = int(SR * 0.6); t = np.arange(n) / SR
x = highpass(lowpass(rng.standard_normal(n), 4500), 600)
env = (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t + 1) ** 2) * np.minimum(1, t / 0.04) * np.exp(-t / 0.25)
simpan('kantong.wav', x * env)
print('ok')
