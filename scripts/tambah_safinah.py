"""Susun video Safinatun Najah dari naskah + suara ElevenLabs.

  python3 scripts/tambah_safinah.py naskah/safinah-01.json [naskah/safinah-02.json ...]

Butuh di public/narasi/safinah-<id>/:
  narasi.mp3  terjemah (Maulana), urutan kalimat: judul, pembuka, poin..., simpan, bagikan
  arab.mp3    bacaan matan Arab (Abu Hassan)
  waktu.json  timestamp per kalimat & per kata (lihat safinah-01)

Hasil:
  narasi-lengkap.mp3  judul -> bacaan Arab -> terjemah per poin -> penutup,
                      jeda antar kalimat dirapatkan bila video lebih dari MAKS detik
  src/safinah.json    entri "video" (waktu adegan, waktu kata Arab, waktu poin)
"""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "safinah.json"
SR = 44100
AWAL = 0.35          # diam sebelum kalimat pertama
JEDA = 0.6           # diam antar kalimat terjemah
JEDA_PENUTUP = 0.3   # antara "Simpan video ini," dan "dan bagikan ..."
ARAB_SEBELUM, ARAB_SESUDAH = 0.45, 0.7
EKOR = 1.8           # setelah kata terakhir (kartu profil tetap tampil)
PAD_A, PAD_B = 0.12, 0.18  # potongan suara sedikit melebar dari batas kata
MAKS = 70.0  # batas 1 menit 10 detik (permintaan pemilik akun)
# video pengantar (penulis & kitab): batas terpendek antara TikTok (10 menit) dan Instagram Reels (3 menit)
MAKS_PENGANTAR = 180.0
JEDA_PENGANTAR = 1.2


def durasi(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)]))

LANGKAH = 0.01      # resolusi peta sunyi (detik)
AMBANG_DB = -58.0   # di bawah ini dianggap sunyi (dBFS)


def peta_sunyi(f):
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(float) / 32768
    n = int(16000 * LANGKAH)
    m = len(x) // n
    rms = np.sqrt((x[: m * n].reshape(m, n) ** 2).mean(axis=1)) + 1e-9
    return list(20 * np.log10(rms) < AMBANG_DB)


def _idx(t, sunyi):
    return min(max(int(round(t / LANGKAH)), 0), len(sunyi) - 1)


def awal_suara(sunyi, t, cari=0.6):
    """Mundur dari t sampai ketemu sunyi: awal suara yang sebenarnya."""
    i, batas = _idx(t, sunyi), _idx(t - cari, sunyi)
    while i > batas and not sunyi[i - 1]:
        i -= 1
    return i * LANGKAH


def akhir_suara(sunyi, t, cari=0.6):
    i, batas = _idx(t, sunyi), _idx(t + cari, sunyi)
    while i < batas and not sunyi[i]:
        i += 1
    return i * LANGKAH


def potong_jeda(sunyi, selesai, mulai_berikut):
    """(akhir potongan ini, awal potongan berikut) di dalam jeda sunyi terpanjang di antara dua kalimat."""
    lo, hi = _idx(min(selesai, mulai_berikut) - 0.4, sunyi), _idx(max(selesai, mulai_berikut) + 0.4, sunyi)
    best, i = None, lo
    while i < hi:
        if sunyi[i]:
            j = i
            while j < hi and sunyi[j]:
                j += 1
            if best is None or j - i > best[1] - best[0]:
                best = (i, j)
            i = j
        else:
            i += 1
    if best is None or best[1] - best[0] < 4:  # tak ada jeda jelas: potong di tengah
        m = (selesai + mulai_berikut) / 2
        return m, m
    s0, s1 = best[0] * LANGKAH, best[1] * LANGKAH
    tengah = (s0 + s1) / 2
    return min(s0 + PAD_B, tengah), max(s1 - PAD_A, tengah)


def buat(spec, jeda=None):
    if jeda is None:  # pengantar: jeda lebih lega, poinnya panjang untuk dibaca
        jeda = JEDA_PENGANTAR if spec.get("pengantar") else JEDA
    vid = spec["id"]
    folder = ROOT / f"public/narasi/safinah-{vid}"
    w = json.loads((folder / "waktu.json").read_text(encoding="utf-8"))
    kal = {k["id"]: k for k in w["kalimat"]}
    n_poin = len(spec["terjemah"]["poin"])
    ada_pembuka = bool(spec["terjemah"]["pembuka"].strip())
    urut = ["judul"] + (["pembuka"] if ada_pembuka else []) + [f"poin{i + 1}" for i in range(n_poin)] + ["simpan", "bagikan"]
    assert [k["id"] for k in w["kalimat"]] == urut, f"urutan kalimat waktu.json harus {urut}"
    lama_narasi = durasi(folder / "narasi.mp3")
    lama_arab = durasi(folder / "arab.mp3")

    # susun potongan: (sumber, dari, sampai) atau ("diam", lama)
    potong, t, waktu = [("diam", AWAL)], AWAL, {}
    sunyi = peta_sunyi(folder / "narasi.mp3")
    for i, nama in enumerate(urut):
        k = kal[nama]
        # batas potongan dicari dari suara aslinya (bagian sunyi), bukan hanya dari timestamp:
        # timestamp ElevenLabs kadang meleset beberapa ratus milidetik sehingga awal/akhir kata terpotong
        if i == 0:
            a = max(0.0, awal_suara(sunyi, k["mulai"]) - PAD_A)
        else:
            a = batas[1]
        if i + 1 < len(urut):
            batas = potong_jeda(sunyi, k["selesai"], kal[urut[i + 1]]["mulai"])
            b = batas[0]
        else:
            b = min(lama_narasi, akhir_suara(sunyi, k["selesai"]) + PAD_B)
        potong.append(("narasi", a, b))
        geser = t - a  # waktu narasi -> waktu video
        waktu[nama] = {"mulai": round(k["mulai"] + geser, 2),
                       "selesai": round(k["selesai"] + geser, 2),
                       "kata": [round(x[1] + geser, 2) for x in k["kata"]],
                       "potong": round(t, 2)}  # awal potongan suara di video
        t += b - a
        if nama == "judul":
            potong.append(("diam", ARAB_SEBELUM))
            t += ARAB_SEBELUM
            arab_mulai = t
            potong.append(("arab", 0.0, lama_arab))
            t += lama_arab
            potong.append(("diam", ARAB_SESUDAH))
            t += ARAB_SESUDAH
        elif nama == "simpan":
            potong.append(("diam", JEDA_PENUTUP))
            t += JEDA_PENUTUP
        elif nama != "bagikan":
            potong.append(("diam", jeda))
            t += jeda
    total = round(waktu["bagikan"]["selesai"] + EKOR, 2)
    maks = MAKS_PENGANTAR if spec.get("pengantar") else MAKS
    if total > maks and jeda > 0.3:
        return buat(spec, 0.3)  # rapatkan jeda antar kalimat sebelum menyerah
    assert total <= maks, f"video {vid}: {total} dtk, lebih dari {maks}. Pecah jadi beberapa bagian."

    # gabungkan dengan ffmpeg
    masuk, filt, label = ["-i", str(folder / "narasi.mp3"), "-i", str(folder / "arab.mp3")], [], []
    for j, p in enumerate(potong):
        if p[0] == "diam":
            filt.append(f"anullsrc=r={SR}:cl=mono,atrim=0:{p[1]:.3f}[p{j}]")
        else:
            src = 0 if p[0] == "narasi" else 1
            vol = ",volume=1.15" if src == 1 else ""
            filt.append(f"[{src}:a]atrim={p[1]:.3f}:{p[2]:.3f},asetpts=N/SR/TB,aresample={SR},aformat=channel_layouts=mono{vol}[p{j}]")
        label.append(f"[p{j}]")
    filt.append(f"{''.join(label)}concat=n={len(label)}:v=0:a=1[out]")
    hasil = folder / "narasi-lengkap.mp3"
    subprocess.check_call(["ffmpeg", "-v", "error", "-y", *masuk, "-filter_complex", ";".join(filt),
                           "-map", "[out]", "-c:a", "libmp3lame", "-q:a", "2", str(hasil)])

    arab_kata = [round(arab_mulai + x[1], 2) for x in w["arab"]["kata"]]
    akhir_judul = waktu["pembuka" if ada_pembuka else "poin1"]["mulai"]
    # kartu penutup muncul bersamaan dengan suara "Simpan", walau timestamp kata meleset
    mulai_penutup = round(min(waktu["simpan"]["mulai"] - 0.15, waktu["simpan"]["potong"] + PAD_A - 0.05), 2)
    v = {
        **{k: spec[k] for k in ("id", "nomor", "bagian", "judul", "judul_arab", "arab", "terjemah")},
        "jumlah_bagian": spec.get("jumlah_bagian"),
        "nomor_poin_awal": spec.get("nomor_poin_awal", 1),
        "tanpa_nomor": spec.get("tanpa_nomor", False),
        "arab_tanpa_angka": spec.get("arab_tanpa_angka", False),
        "durasi": total,
        "rekaman": f"narasi/safinah-{vid}/narasi-lengkap.mp3",
        "adegan": {
            "judul": [0.0, round(arab_mulai - 0.25, 2)],
            "matan": [round(arab_mulai - 0.25, 2), round(akhir_judul - 0.1, 2)],
            "daftar": [round(akhir_judul - 0.1, 2), mulai_penutup],
            "penutup": [mulai_penutup, total],
        },
        "follow_mulai": round(waktu["bagikan"]["mulai"] - 0.1, 2),
        "bacaan_arab": {"mulai": round(arab_mulai, 2), "selesai": round(arab_mulai + w["arab"]["selesai"], 2), "kata": arab_kata},
        "waktu_pembuka": [waktu["pembuka"]["mulai"], waktu["pembuka"]["selesai"]] if ada_pembuka else None,
        "waktu_poin": [[waktu[f"poin{i + 1}"]["mulai"], waktu[f"poin{i + 1}"]["selesai"]] for i in range(n_poin)],
        "teks": [
            {"mulai": mulai_penutup, "selesai": round(waktu["bagikan"]["mulai"] - 0.1, 2),
             "isi": "*Simpan* video ini,", "lama_ucap": round(waktu["simpan"]["selesai"] - waktu["simpan"]["mulai"], 2)},
            {"mulai": round(waktu["bagikan"]["mulai"] - 0.1, 2), "selesai": total,
             "isi": "dan *bagikan* ke orang yang kamu sayang.", "lama_ucap": round(waktu["bagikan"]["selesai"] - waktu["bagikan"]["mulai"], 2)},
        ],
        "suara": {"narasi": w["sumber_narasi"], "arab": w["sumber_arab"]},
        "catatan_naskah": spec.get("catatan_naskah", []),
    }
    # Naskah yang sudah dinyatakan OK ("sudah_diperiksa": true) tidak diberi tanda periksa lagi.
    if not spec.get("sudah_diperiksa"):
        v["terjemah_perlu_diperiksa"] = True
        v["naskah_perlu_diperiksa"] = spec.get("naskah_perlu_diperiksa", True)
        v["perlu_diperiksa"] = spec.get("perlu_diperiksa", False)
    if spec.get("catatan_periksa"):
        v["catatan_periksa"] = spec["catatan_periksa"]
    # video pengantar seri (bukan teks matan): label kartu & tampilan khusus
    for k in ("pengantar", "label_matan", "label_daftar", "arab_di_daftar"):
        if k in spec:
            v[k] = spec[k]
    n_kata = sum(len(x.split()) for x in [spec["arab"]["fasal"], spec["arab"]["pembuka"], *spec["arab"]["poin"]])
    assert n_kata == len(arab_kata), f"{n_kata} kata Arab di naskah vs {len(arab_kata)} timestamp"
    return v


def main():
    d = json.loads(DATA.read_text(encoding="utf-8"))
    d.setdefault("video", [])
    for f in sys.argv[1:]:
        spec = json.loads(Path(f).read_text(encoding="utf-8"))
        v = buat(spec)
        p = next((x for x in d["pembahasan"] if x["nomor"] == v["nomor"]), None)
        if p is None:  # video pengantar (nomor 0): tidak terikat pembahasan
            assert v.get("pengantar"), f"pembahasan no. {v['nomor']} tidak ada"
            v["bab"], v["nama_bab"], v["nomor_bab"] = "", "Pengantar", 0
        else:
            v["bab"], v["nama_bab"], v["nomor_bab"] = p["bab"], p["nama_bab"], p["nomor_bab"]
        if p and p.get("perlu_diperiksa") and not spec.get("sudah_diperiksa"):
            v["perlu_diperiksa"] = True
            v.setdefault("catatan_periksa", p["catatan_periksa"])
        d["video"] = [x for x in d["video"] if x["id"] != v["id"]] + [v]
        d["video"].sort(key=lambda x: (x["nomor"], x["bagian"] or 0, x["id"]))
        print(f"safinah-{v['id']}: {v['durasi']} dtk, adegan {v['adegan']}")
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
