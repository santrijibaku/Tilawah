"""Susun waktu.json video pengantar Asbabun Nuzul dari rekaman ElevenLabs.

Batas kalimat diambil dari jeda hening (ffmpeg silencedetect): narasi dibuat
dengan [long pause] / [short pause] di antara kalimat. Jeda "dalam" (mis. setelah
titik dua) digabung kembali. Potongan teks layar (dipisah '|') dibagi waktunya
sebanding panjang huruf di dalam rentang ucapan kalimatnya.

Pakai: python3 scripts/waktu_pengantar.py
"""
import json, re, subprocess
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
NASKAH = json.loads((AKAR / 'src/data/pengantar/naskah.json').read_text())
DIR = AKAR / 'public/narasi/pengantar-asbab'


def hening(mp3):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(mp3), '-af', 'silencedetect=noise=-38dB:d=0.3', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    a = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]
    b = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(mp3)],
                               capture_output=True, text=True).stdout)
    return list(zip(a, b)), dur


hasil = {}
for v in NASKAH['video']:
    mp3 = DIR / v['rekaman'].split('/')[-1]
    jeda, dur = hening(mp3)
    jeda = [j for i, j in enumerate(jeda) if i not in v['jeda_dalam'] and j[1] < dur - 0.05]
    kal = v['kalimat']
    assert len(jeda) == len(kal) - 1, (v['nomor'], len(jeda), len(kal))
    awal = [0.08] + [j[1] for j in jeda]
    akhir = [j[0] for j in jeda] + [dur - 0.1]
    rentang = [[round(a, 3), round(b, 3)] for a, b in zip(awal, akhir)]
    teks = []
    for k, (isi, (a, b)) in enumerate(zip(kal, rentang)):
        potong = [p.strip() for p in isi.split('|')]
        n = [len(p.replace('*', '')) for p in potong]
        t = a
        for p, c in zip(potong, n):
            lama = (b - a) * c / sum(n)
            teks.append({'isi': p, 'kalimat': k, 'ucap_mulai': round(t, 3), 'lama_ucap': round(lama, 3)})
            t += lama
    # tampil dari awal ucapan sampai potongan berikutnya mulai (atau +0.6 dtk setelah selesai)
    for i, x in enumerate(teks):
        x['mulai'] = round(max(0, x['ucap_mulai'] - 0.12), 3)
        x['selesai'] = round(teks[i + 1]['ucap_mulai'] - 0.12 if i + 1 < len(teks) else dur + 0.6, 3)
    hasil[str(v['nomor'])] = {'durasi': round(dur + 0.8, 2), 'kalimat': rentang, 'teks': teks}

(DIR / 'waktu.json').write_text(json.dumps({
    'sumber': "ElevenLabs eleven_v4, suara 'Maulana - Calm & Friendly' (yrmrmhgh9V5mddyvgc1B)",
    'keterangan': 'kalimat = [mulai, selesai] ucapan tiap kalimat naskah (dari jeda hening). teks = potongan teks layar.',
    'video': hasil,
}, ensure_ascii=False, indent=1))
for k, v in hasil.items():
    print(k, v['durasi'], v['kalimat'])
