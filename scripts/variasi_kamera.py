"""Beri variasi gerak kamera per kalimat (akhiran @gaya pada nama latar) supaya video tidak monoton.
Pakai: python3 scripts/variasi_kamera.py 39 61   (rentang nomor video, inklusif)
- latar isometrik diorama: dekat/samping/rendah/dolly/geser/orbit
- latar isometrik kota (tempat, jarak, matahari): hanya 'putar' (memutar pelan, info tetap terlihat)
- latar 2D setinggi mata: dekat/samping/dolly/geser/rendah/orbit/mundur
Adegan penutup tidak diubah."""
import json, re, sys

SRC = open('src/adeganIso.tsx').read()
badan = SRC[SRC.index('const latarIsoDasar'):]
KOTA, PULAU, antre = set(), set(), []
for c in re.split(r"\n    case '", badan)[1:]:
    nama = c[:c.index("'")]
    antre.append(nama)
    isi = c[c.index("'") + 2:].strip()
    if not isi or isi.startswith("case") or (len(c.split('\n')) < 2 and 'return' not in c):
        continue
    for n in antre:
        (PULAU if 'pulau' in c else KOTA).add(n)
    antre = []

ISO = ['dolly', 'dekat', 'orbit', 'samping', 'geser', 'rendah', 'dekat', 'samping']
DUA = ['dekat', 'samping', 'dolly', 'geser', 'rendah', 'orbit', 'mundur', 'dekat']

def atur(adegan, nomor, teks=None):
    i = 0
    sebelum = None
    for a in adegan:
        if a.get('jenis') == 'penutup':
            continue
        # adegan panjang dengan satu latar: pecah per kalimat supaya sudut kamera berganti
        if not a.get('latar_per_kalimat') and a.get('latar'):
            if teks is not None:
                n = len([t for t in teks if t['mulai'] >= a['mulai'] - 0.15 and t['mulai'] < a['selesai'] - 0.01 and t.get('isi', '') != ''])
            else:
                n = len(a.get('kalimat', []))
            if n > 1:
                a['latar_per_kalimat'] = [a['latar']] * n
        kunci = 'latar_per_kalimat' if a.get('latar_per_kalimat') else 'latar'
        daftar = a[kunci] if kunci == 'latar_per_kalimat' else [a.get('latar')]
        baru = []
        for lt in daftar:
            if not lt:
                baru.append(lt); continue
            dasar = lt.split('@')[0]
            if dasar.startswith('iso_') and dasar in KOTA:
                g = 'putar' if (i + nomor) % 2 == 0 else None
            elif dasar.startswith('iso_'):
                g = ISO[(i + nomor) % len(ISO)]
            else:
                g = DUA[(i + nomor) % len(DUA)]
            if g and g == sebelum:
                i += 1
                g = (ISO if dasar.startswith('iso_') and dasar not in KOTA else DUA)[(i + nomor) % 8]
            i += 1
            sebelum = g
            baru.append(f'{dasar}@{g}' if g else dasar)
        if kunci == 'latar_per_kalimat':
            a[kunci] = baru
        else:
            a['latar'] = baru[0]

a, b = int(sys.argv[1]), int(sys.argv[2])
d = json.load(open('src/hadist.json'))
for h in d['hadist']:
    if a <= h['nomor'] <= b:
        atur(h['video']['adegan'], h['nomor'], h['video']['teks'])
        try:
            fn = f"naskah/hadist-{h['nomor']}.json"
            mentah = open(fn).read()
            ind = len(mentah.split('\n')[1]) - len(mentah.split('\n')[1].lstrip(' '))
            nk = json.loads(mentah)
            atur(nk['adegan'], h['nomor'])
            open(fn, 'w').write(json.dumps(nk, ensure_ascii=False, indent=ind) + ('\n' if mentah.endswith('\n') else ''))
        except FileNotFoundError:
            pass
        print(h['nomor'], [x.get('latar_per_kalimat') or x.get('latar') for x in h['video']['adegan']][:3])
json.dump(d, open('src/hadist.json', 'w'), ensure_ascii=False, indent=2)
