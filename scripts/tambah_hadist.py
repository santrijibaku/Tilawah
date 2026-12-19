"""Ubah naskah ringkas (naskah/hadist-N.json) menjadi entri video di src/hadist.json.

  python scripts/tambah_hadist.py naskah/hadist-6.json [naskah/hadist-7.json ...]

Waktu yang ditulis di sini hanya sementara (3 detik per kalimat). Setelah suara
ElevenLabs jadi, jalankan scripts/selaraskan.py lalu scripts/sisip_arab.py.
Juga menulis teks untuk ElevenLabs ke public/narasi/hadist-N-elevenlabs/prompt.txt
dan indeks sisip bacaan Arab ke public/narasi/bacaan-arab.json.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "hadist.json"
DATASET = Path("/home/user/ahmedbaset/hadith-json/db/by_chapter/other_books/riyad_assalihin")
PENUTUP = ["*Simpan* video ini,", "dan *bagikan* ke orang yang kamu sayang."]
DT = 3.0

def ucapan(isi):
    t = isi.replace("*", "").replace("ﷺ", "shallallahu 'alaihi wasallam")
    return re.sub(r"\s+", " ", t).strip()

def nomor_kitab(bab_file, id_dataset):
    """Nomor hadist di kitab Riyadus Shalihin (1-1896): jumlah hadist semua bab sebelumnya + nomor di bab ini.
    bab_file 0 = introduction.json (kitab no. 1-679, bab Ikhlas dst.)."""
    if bab_file == 0:
        return id_dataset
    tot = len(json.loads((DATASET / "introduction.json").read_text(encoding="utf-8"))["hadiths"])
    for k in range(1, bab_file):
        tot += len(json.loads((DATASET / f"{k}.json").read_text(encoding="utf-8"))["hadiths"])
    return tot + id_dataset

def buat(spec):
    nk = nomor_kitab(spec["bab_file"], spec["id_dataset"])
    nama = "introduction" if spec["bab_file"] == 0 else spec["bab_file"]
    d_bab = json.loads((DATASET / f"{nama}.json").read_text(encoding="utf-8"))
    asli = next(h for h in d_bab["hadiths"] if h["id"] == spec["id_dataset"])
    adegan, teks, label = [], [], []
    sisip = None
    blok = spec["adegan"] + [{"jenis": "penutup", "latar": spec["adegan"][-1].get("latar"), "kalimat": PENUTUP}]
    for a in blok:
        mulai = len(teks) * DT
        for j, k in enumerate(a["kalimat"]):
            if a.get("sisip") == j:
                sisip = len(teks)
            teks.append({"mulai": len(teks) * DT, "selesai": (len(teks) + 1) * DT, "isi": k})
        for l in a.get("label", []):
            i0 = int(mulai / DT) + l["k"]
            o = {"mulai": i0 * DT + 0.6, "selesai": (i0 + 1) * DT, "isi": l["isi"], "x": 540, "y": l.get("y", 1140)}
            for kunci in ("warna", "silang"):
                if kunci in l:
                    o[kunci] = l[kunci]
            label.append(o)
        ad = {"jenis": a["jenis"], "mulai": mulai, "selesai": len(teks) * DT}
        for kunci in ("latar", "latar_per_kalimat", "badge", "label_kartu", "suasana"):
            if kunci in a:
                ad[kunci] = a[kunci]
        if ad.get("badge", "").startswith("Riyadus Shalihin No."):
            ad["badge"] = f"Riyadus Shalihin No. {nk}"
        if a["jenis"] == "penutup":
            ad["follow_mulai"] = mulai + DT
        adegan.append(ad)
    assert sisip is not None, "tandai kalimat terjemah sabda pertama dengan 'sisip'"
    h = {
        "nomor": spec["nomor"],
        "id_dataset": spec["id_dataset"],
        "nomor_kitab": nk,
        "bab": f"{d_bab['chapter']['english']} ({d_bab['chapter']['arabic']})",
        "perawi": spec["perawi"],
        "perawi_en": asli["english"]["narrator"],
        "sumber": spec["sumber"],
        "arab": asli["arabic"].strip(),
        "terjemah_en": asli["english"]["text"].strip(),
        "terjemah_id": spec["terjemah_id"],
        "terjemah_id_perlu_diperiksa": True,
        "makna": spec["makna"],
        "kisah": spec.get("kisah", {
            "ada": False,
            "catatan": "Dalam riwayat ini tidak disebutkan kejadian khusus yang menjadi sebab hadist ini disabdakan. Jangan dikarang. Isi hanya jika ada sumber yang jelas (kitab syarah / asbabul wurud).",
        }),
        "sabda_arab": spec["sabda_arab"],
        "sabda_arti": spec["sabda_arti"],
        "sabda_sumber": spec.get("sabda_sumber", spec["sumber"]),
        "sabda_penutup": spec["sabda_penutup"],
        "pelajaran": spec["pelajaran"],
        "video": {"durasi": len(teks) * DT, "adegan": adegan, "teks": teks, "label": label},
        "naskah_perlu_diperiksa": True,
    }
    for kunci in ("bab_singkat", "sabda_label_perawi"):
        if kunci in spec:
            h[kunci] = spec[kunci]
    prompt = "[warmly] " + " [long pause] ".join(ucapan(t["isi"]) for t in teks)
    return h, sisip, prompt

def main():
    d = json.loads(DATA.read_text(encoding="utf-8"))
    ba_path = ROOT / "public/narasi/bacaan-arab.json"
    ba = json.loads(ba_path.read_text(encoding="utf-8"))
    for f in sys.argv[1:]:
        spec = json.loads(Path(f).read_text(encoding="utf-8"))
        h, sisip, prompt = buat(spec)
        d["hadist"] = [x for x in d["hadist"] if x["nomor"] != h["nomor"]] + [h]
        d["hadist"].sort(key=lambda x: x["nomor"])
        folder = ROOT / f"public/narasi/hadist-{h['nomor']}-elevenlabs"
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "prompt.txt").write_text(prompt, encoding="utf-8")
        ba["hadist"].setdefault(str(h["nomor"]), {})["sisip_sebelum"] = sisip
        print(f"Hadist {h['nomor']}: {len(h['video']['teks'])} kalimat, sisip Arab sebelum kalimat {sisip}, "
              f"{len(spec['sabda_arab'].split())} kata Arab, prompt {len(prompt)} huruf")
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
    ba_path.write_text(json.dumps(ba, ensure_ascii=False, indent=2), encoding="utf-8")

if __name__ == "__main__":
    main()
