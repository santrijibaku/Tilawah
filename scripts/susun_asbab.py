"""Susun timeline video "AsbabNuzulKisah" (gaya video hadist Riyadus Shalihin).

  python3 scripts/susun_asbab.py 2-143      # satu kisah
  python3 scripts/susun_asbab.py            # semua kisah di src/data/naskah/

Membaca:
  src/data/naskah/<kisah>.json                    naskah (kalimat, adegan, arti, pelajaran, teks Arab)
  public/<bacaan.folder>/waktu.json               waktu ucapan tiap kalimat narator (ElevenLabs)
  public/<bacaan.waktu_kata>                      waktu tiap kata bacaan Alafasy
Menulis:
  public/<bacaan.folder>/part-N.mp3               narasi + potongan bacaan ayat disisipkan
  src/data/kisah/<kisah>.json                     timeline siap render
  src/data/kisah/index.ts                         daftar semua kisah (dipakai src/AsbabKisah.tsx)
"""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
NASKAH = ROOT / "src/data/naskah"
KISAH = ROOT / "src/data/kisah"
JEDA_AWAL, JEDA_AKHIR = 0.35, 0.6
MAKS = 55.0

def durasi(f):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)])
    return float(out)

def susun(nama):
    n = json.loads((NASKAH / f"{nama}.json").read_text(encoding="utf-8"))
    folder = PUB / n["bacaan"]["folder"]
    waktu = json.loads((folder / "waktu.json").read_text(encoding="utf-8"))
    if n["bacaan"].get("mode") == "terjemah":
        # Tanpa murattal: jumlah kata dihitung dari teks Arab (tanda waqaf menempel ke kata sebelumnya)
        kata, audio_ayat, lama_ayat = None, None, 0.0
        jumlah_kata = 0
        for t in n["arab"].split():
            if not all("\u06d6" <= c <= "\u06ed" for c in t) or jumlah_kata == 0:
                jumlah_kata += 1
    else:
        kata = json.loads((PUB / n["bacaan"]["waktu_kata"]).read_text(encoding="utf-8"))
        audio_ayat = PUB / n["bacaan"]["audio"]
        lama_ayat = durasi(audio_ayat)
        jumlah_kata = len(kata["kata"])
    hasil_part = []

    for p in n["part"]:
        nama_file = Path(p["narasi"]).name
        seg = [list(x) for x in waktu[nama_file]]
        assert len(seg) == len(p["kalimat"]), f"{nama} part {p['nomor']}: jumlah kalimat != jumlah ucapan"
        rekaman = p["narasi"]
        bacaan = None

        if "sisip_bacaan_setelah" in p and n["bacaan"].get("mode") == "terjemah":
            # Mode terjemah: yang disisipkan suara narator membacakan terjemah makna ayat (bukan murattal)
            k = p["sisip_bacaan_setelah"]
            dari, sampai = p.get("bacaan_kata", [0, jumlah_kata - 1])
            berkas = PUB / n["bacaan"]["folder"] / f"part-{p['nomor']}-terjemah.mp3"
            seg_t = waktu[berkas.name]
            lama_t = durasi(berkas)
            potong = round((seg[k][1] + seg[k + 1][0]) / 2, 3)
            sisip = round(JEDA_AWAL + lama_t + JEDA_AKHIR, 3)
            keluar = folder / f"part-{p['nomor']}.mp3"
            subprocess.check_call([
                "ffmpeg", "-v", "error", "-y", "-i", str(PUB / p["narasi"]), "-i", str(berkas),
                "-filter_complex",
                f"[0:a]atrim=0:{potong},asetpts=N/SR/TB,aresample=44100,aformat=channel_layouts=stereo[a1];"
                f"anullsrc=r=44100:cl=stereo,atrim=0:{JEDA_AWAL}[s1];"
                f"[1:a]aresample=44100,aformat=channel_layouts=stereo[ar];"
                f"anullsrc=r=44100:cl=stereo,atrim=0:{JEDA_AKHIR}[s2];"
                f"[0:a]atrim=start={potong},asetpts=N/SR/TB,aresample=44100,aformat=channel_layouts=stereo[a2];"
                f"[a1][s1][ar][s2][a2]concat=n=5:v=0:a=1[out]",
                "-map", "[out]", "-c:a", "libmp3lame", "-q:a", "2", str(keluar),
            ])
            rekaman = str(keluar.relative_to(PUB))
            for s in seg[k + 1:]:
                s[0] += sisip
                s[1] += sisip
            m = potong + JEDA_AWAL
            arti = [a for a in n["arti"] if dari <= a["kata"] <= sampai]
            assert len(seg_t) == len(arti) + 1, f"{nama} part {p['nomor']}: ucapan terjemah != 1 + jumlah arti"
            # Kata Arab menyala mengikuti potongan terjemah yang sedang dibaca (dibagi rata)
            t_kata = []
            for j, a in enumerate(arti):
                ujung = arti[j + 1]["kata"] if j + 1 < len(arti) else sampai + 1
                t0, t1 = seg_t[j + 1]
                jumlah = ujung - a["kata"]
                t_kata += [round(m + t0 + (t1 - t0) * q / jumlah, 2) for q in range(jumlah)]
            bacaan = {
                "mulai": round(m + seg_t[1][0] - 0.05, 2),
                "selesai": round(m + seg_t[-1][1], 2),
                "kata": t_kata,
                "dari_kata": dari,
                "sampai_kata": sampai,
                "adegan_mulai": potong,
                "terjemah": [[round(m + a, 2), round(m + b, 2)] for a, b in seg_t],
            }

        elif "sisip_bacaan_setelah" in p:
            k = p["sisip_bacaan_setelah"]
            dari, sampai = p.get("bacaan_kata", [0, jumlah_kata - 1])
            # Potong bacaan Alafasy sesuai rentang kata (di tengah jeda antar kata)
            a0 = 0.0 if dari == 0 else max(0.0, kata["kata"][dari] - 0.25)
            a1 = lama_ayat if sampai == jumlah_kata - 1 else kata["kata"][sampai + 1] - 0.25
            lama_potong = round(a1 - a0, 3)
            potong = round((seg[k][1] + seg[k + 1][0]) / 2, 3)
            sisip = round(JEDA_AWAL + lama_potong + JEDA_AKHIR, 3)
            keluar = folder / f"part-{p['nomor']}.mp3"
            subprocess.check_call([
                "ffmpeg", "-v", "error", "-y", "-i", str(PUB / p["narasi"]), "-i", str(audio_ayat),
                "-filter_complex",
                f"[0:a]atrim=0:{potong},asetpts=N/SR/TB,aresample=44100,aformat=channel_layouts=stereo[a1];"
                f"anullsrc=r=44100:cl=stereo,atrim=0:{JEDA_AWAL}[s1];"
                f"[1:a]atrim={a0}:{a1},asetpts=N/SR/TB,aresample=44100,aformat=channel_layouts=stereo,"
                f"afade=t=in:d=0.08,afade=t=out:st={max(0, lama_potong - 0.35)}:d=0.35[ar];"
                f"anullsrc=r=44100:cl=stereo,atrim=0:{JEDA_AKHIR}[s2];"
                f"[0:a]atrim=start={potong},asetpts=N/SR/TB,aresample=44100,aformat=channel_layouts=stereo[a2];"
                f"[a1][s1][ar][s2][a2]concat=n=5:v=0:a=1[out]",
                "-map", "[out]", "-c:a", "libmp3lame", "-q:a", "2", str(keluar),
            ])
            rekaman = str(keluar.relative_to(PUB))
            for s in seg[k + 1:]:
                s[0] += sisip
                s[1] += sisip
            m = potong + JEDA_AWAL
            akhir_kata = kata["selesai"] if sampai == jumlah_kata - 1 else kata["kata"][sampai + 1] - 0.3
            bacaan = {
                "mulai": round(m, 2),
                "selesai": round(m + akhir_kata - a0, 2),
                "kata": [round(m + t - a0, 2) for t in kata["kata"][dari:sampai + 1]],
                "dari_kata": dari,
                "sampai_kata": sampai,
                "adegan_mulai": potong,
            }

        dur = round(seg[-1][1] + p["ekor"], 2)
        maks = MAKS - (0.5 if "sampul" in n and not n.get("sampul_boleh_lewat") else 0)  # sampul 0,5 detik di depan
        assert dur <= maks, f"{nama} part {p['nomor']}: {dur} detik (+ sampul), lebih dari {MAKS}"

        # Waktu kalimat narator
        mulai = [0.0] + [round(s[0] - 0.15, 2) for s in seg[1:]]
        teks = []
        for i, isi in enumerate(p["kalimat"]):
            selesai = mulai[i + 1] if i + 1 < len(mulai) else dur
            teks.append({"mulai": mulai[i], "selesai": selesai, "isi": isi, "lama_ucap": round(seg[i][1] - seg[i][0], 2)})

        # Arti ayat muncul mengikuti bacaan (tanpa suara narator)
        if bacaan and "terjemah" in bacaan:
            k = p["sisip_bacaan_setelah"]
            teks[k]["selesai"] = bacaan["adegan_mulai"]
            arti = [a for a in n["arti"] if bacaan["dari_kata"] <= a["kata"] <= bacaan["sampai_kata"]]
            isi = [n["bacaan"].get("pembuka_terjemah", "Allah berfirman, yang maknanya:")] + [a["isi"] for a in arti]
            tt = bacaan["terjemah"]
            for j, (a0, a1) in enumerate(tt):
                ak = round(tt[j + 1][0] - 0.1, 2) if j + 1 < len(tt) else round(a1 + JEDA_AKHIR, 2)
                teks.append({"mulai": round(a0 - 0.1, 2), "selesai": ak, "isi": isi[j], "lama_ucap": round(a1 - a0, 2)})
            teks.sort(key=lambda t: t["mulai"])
        elif bacaan:
            k = p["sisip_bacaan_setelah"]
            teks[k]["selesai"] = bacaan["adegan_mulai"]
            arti = [a for a in n["arti"] if bacaan["dari_kata"] <= a["kata"] <= bacaan["sampai_kata"]]
            t_kata = lambda i: bacaan["kata"][i - bacaan["dari_kata"]]
            for j, a in enumerate(arti):
                am = round(t_kata(a["kata"]) - 0.1, 2)
                ak = round(t_kata(arti[j + 1]["kata"]) - 0.1, 2) if j + 1 < len(arti) else round(bacaan["selesai"] + 0.4, 2)
                teks.append({"mulai": am, "selesai": ak, "isi": a["isi"], "lama_ucap": round(min(3.0, (ak - am) * 0.6), 2)})
            teks.sort(key=lambda t: t["mulai"])

        def awal(dari):
            if dari == "bacaan":
                return bacaan["adegan_mulai"]
            return 0.0 if dari == 0 else mulai[dari]

        adegan = []
        for i, a in enumerate(p["adegan"]):
            b = {k: v for k, v in a.items() if k not in ("dari", "follow_dari", "ceklis_dari")}
            b["mulai"] = awal(a["dari"])
            b["selesai"] = awal(p["adegan"][i + 1]["dari"]) if i + 1 < len(p["adegan"]) else dur
            if "ceklis_dari" in a:
                b["ceklis_mulai"] = [mulai[k] for k in a["ceklis_dari"]]
            if "follow_dari" in a:
                b["follow_mulai"] = mulai[a["follow_dari"]]
            adegan.append(b)

        hasil_part.append({"nomor": p["nomor"], "durasi": dur, "rekaman": rekaman, "bacaan": bacaan, "adegan": adegan, "teks": teks})
        print(f"{nama} part {p['nomor']}: {dur} detik")

    keluaran = {k: v for k, v in n.items() if k not in ("part", "bacaan")}
    keluaran["mode_bacaan"] = n["bacaan"].get("mode", "murattal")
    if "keterangan_bacaan" in n["bacaan"]:
        keluaran["keterangan_bacaan"] = n["bacaan"]["keterangan_bacaan"]
    keluaran["part"] = hasil_part
    KISAH.mkdir(parents=True, exist_ok=True)
    (KISAH / f"{nama}.json").write_text(json.dumps(keluaran, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

def tulis_indeks():
    nama = sorted(p.stem for p in KISAH.glob("*.json"))
    var = lambda s: "k" + s.replace("-", "_")
    baris = ["// Dibuat otomatis oleh scripts/susun_asbab.py. Jangan diubah manual.", ""]
    baris += [f"import {var(s)} from './{s}.json';" for s in nama]
    baris += ["", "export const KISAH = {"] + [f"  '{s}': {var(s)}," for s in nama] + ["};", ""]
    (KISAH / "index.ts").write_text("\n".join(baris), encoding="utf-8")

def cek_sahabat():
    """Pengaman: lembar sprite sahabat hanya untuk sahabat itu, di adegan yang terdaftar."""
    import re
    reg = json.loads((ROOT / "src/data/sahabat.json").read_text(encoding="utf-8"))
    tsx = (ROOT / "src/ilustrasi-lukis.tsx").read_text(encoding="utf-8")
    blok = re.split(r"\n(?=const |export )", tsx)
    galat = []
    folder_sahabat = {v["folder"]: k for k, v in reg.items() if not k.startswith("_")}
    for kunci, d in reg.items():
        if kunci.startswith("_"):
            continue
        konst = d["konstanta"]
        for b in blok:
            m = re.match(r"const (\w+)", b)
            nama_blok = m.group(1) if m else ""
            if nama_blok == konst:
                if f"'{d['folder']}'" not in b:
                    galat.append(f"{konst} harus memakai folder {d['folder']}")
                continue
            if re.search(rf"\b{konst}\b", b) and nama_blok not in d["adegan"] and not b.startswith("export {"):
                galat.append(f"{konst} ({d['nama']}) dipakai di {nama_blok or 'blok lain'}, bukan adegan terdaftar")
    for m in re.finditer(r"const (\w+): Lembar = \{folder: '([^']+)'", tsx):
        if m.group(2).startswith("sahabat/") and folder_sahabat.get(m.group(2)) is None:
            galat.append(f"folder {m.group(2)} belum terdaftar di src/data/sahabat.json")
        k = folder_sahabat.get(m.group(2))
        if k and m.group(1) != reg[k]["konstanta"]:
            galat.append(f"folder {m.group(2)} hanya boleh lewat konstanta {reg[k]['konstanta']}")
    latar_ke = {lt: k for k, d in reg.items() if not k.startswith("_") for lt in d["adegan"].values()}
    for f in NASKAH.glob("*.json"):
        n = json.loads(f.read_text(encoding="utf-8"))
        boleh = set(n.get("tokoh_sahabat", []))
        for p in n["part"]:
            for a in p["adegan"]:
                k = latar_ke.get(a.get("latar"))
                if k and k not in boleh:
                    galat.append(f"{f.stem}: latar {a['latar']} menampilkan {reg[k]['nama']}, tapi naskah tidak mencantumkan '{k}' di tokoh_sahabat")
    if galat:
        sys.exit("PENGAMAN SAHABAT GAGAL:\n- " + "\n- ".join(galat))

if __name__ == "__main__":
    cek_sahabat()
    daftar = sys.argv[1:] or sorted(p.stem for p in NASKAH.glob("*.json"))
    for nama in daftar:
        susun(nama)
    tulis_indeks()
    print("Tersimpan: src/data/kisah/")
