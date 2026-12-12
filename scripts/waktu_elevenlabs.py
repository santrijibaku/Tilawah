"""Buat public/narasi/safinah-<id>/waktu.json dari timestamp kata ElevenLabs.

  python3 scripts/waktu_elevenlabs.py 02 kata-narasi.json kata-arab.json

kata-*.txt = pasangan "mulai selesai" per token prompt_narasi/prompt_arab di naskah,
atau kata-*.json = daftar "words" dari hasil creative_get_flow_run_status
([{"text": ..., "start": ..., "end": ...}, ...]).
Narasi dipecah per kalimat pada tag "[long pause]"; urutan kalimat:
judul, pembuka, poin1..poinN, simpan, bagikan. Tag [..] lainnya dibuang.
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

vid, f_narasi, f_arab = sys.argv[1:4]
spec = json.loads((ROOT / f"naskah/safinah-{vid}.json").read_text(encoding="utf-8"))


def baca(f, prompt):
    """JSON daftar kata, atau .txt berisi angka 'mulai selesai' per token prompt (dipisah spasi)."""
    if f.endswith(".txt"):
        angka = [float(x) for x in Path(f).read_text().split()]
        token = prompt.split()
        assert len(angka) == 2 * len(token), f"{f}: {len(angka) // 2} pasang waktu vs {len(token)} token prompt"
        return [[t, angka[2 * i], angka[2 * i + 1]] for i, t in enumerate(token)]
    return json.loads(Path(f).read_text(encoding="utf-8"))


narasi = baca(f_narasi, spec.get("prompt_narasi", ""))
arab = baca(f_arab, spec.get("prompt_arab", ""))
n = len(spec["terjemah"]["poin"])
ids = ["judul"] + (["pembuka"] if spec["terjemah"]["pembuka"].strip() else []) + [f"poin{i + 1}" for i in range(n)] + ["simpan", "bagikan"]

kelompok, cur, lewati = [], [], False
for w in narasi:
    if isinstance(w, list):  # format ringkas [teks, mulai, selesai]
        w = {"text": w[0], "start": w[1], "end": w[2]}
    t = w["text"]
    if t == "[long":
        kelompok.append(cur)
        cur, lewati = [], True
        continue
    if t.startswith("["):
        lewati = not t.endswith("]")
        continue
    if lewati:  # potongan kedua tag, mis. "pause]"
        lewati = not t.endswith("]")
        continue
    cur.append([t, w["start"], w["end"]])
kelompok.append(cur)
kelompok = [k for k in kelompok if k]
assert len(kelompok) == len(ids), f"{len(kelompok)} kalimat vs {len(ids)} yang diharapkan"

arab = [w if isinstance(w, dict) else {"text": w[0], "start": w[1], "end": w[2]} for w in arab]
ak = [[w["text"], w["start"], w["end"]] for w in arab if not w["text"].startswith("[")]
folder = ROOT / f"public/narasi/safinah-{vid}"
d = {
    "sumber_narasi": "ElevenLabs eleven_v4, suara 'Maulana - Calm & Friendly' (yrmrmhgh9V5mddyvgc1B)",
    "sumber_arab": "ElevenLabs eleven_v4, suara 'Abu Hassan - Calm Classical Arabic' (SHXfKgpWwouxyIJc3chp). PERLU DIDENGAR & DIPERIKSA pelafalannya.",
    "keterangan": "Detik dari timestamp kata ElevenLabs. 'kalimat' untuk narasi.mp3 (tag [pause] dibuang), 'arab' untuk arab.mp3. Waktu relatif terhadap awal file masing-masing.",
    "kalimat": [{"id": i, "mulai": k[0][1], "selesai": k[-1][2], "kata": k} for i, k in zip(ids, kelompok)],
    "arab": {"selesai": ak[-1][2], "kata": ak},
}
(folder / "waktu.json").write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"waktu.json: {len(kelompok)} kalimat, {len(ak)} kata Arab")
