"""Gabungkan bagian-bagian video Safinah yang terlalu pendek, TANPA membuat suara baru.

Suara (narasi.mp3, arab.mp3) dan waktu.json bagian baru disusun dari potongan suara
bagian lama, dipotong di tengah jeda antar kalimat (bukan di tengah kata).

  python3 scripts/gabung_safinah.py 19

Rencana per pembahasan ada di RENCANA: setiap bagian baru = daftar bagian lama.
  - lebih dari satu bagian lama: judul & pembuka dari bagian pertama, poin semua bagian,
    lalu penutup (simpan, bagikan) dari bagian pertama; Arab: matan bagian pertama +
    poin Arab bagian berikutnya.
  - nomor bagian berubah (mis. bagian lama 3 menjadi bagian 2): frasa "Bagian dua." di judul
    diambil dari rekaman bagian lama yang memang bernomor dua.
Syarat: kalimat pembuka (terjemah & Arab) semua bagian yang digabung sama persis.

Sumber dibaca dari git (HEAD) sehingga skrip ini aman diulang. Setelah itu jalankan
tambah_safinah.py untuk naskah baru, render, dan buat_caption_safinah.py.
"""
import json, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SR = 44100
JEDA_ARAB = 0.5  # detik sunyi di antara bacaan Arab bagian yang digabung

# pembahasan: [[bagian lama, ...] untuk bagian baru 1, [..] untuk bagian baru 2, ...]
RENCANA = {
    19: [["19-1"], ["19-2", "19-3"]],
    21: [["21-1"], ["21-2", "21-3"]],
    25: [["25-1", "25-2"], ["25-3"], ["25-4"]],
    34: [["34-1"], ["34-2", "34-3"], ["34-4"], ["34-5"]],
    47: [["47-1", "47-2"], ["47-3"]],
}


def git_file(path, dest):
    data = subprocess.run(["git", "show", f"HEAD:{path}"], cwd=ROOT, capture_output=True, check=True).stdout
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    return dest


def sumber(tmp, vid):
    """Salin naskah & suara bagian lama dari git ke folder sementara."""
    d = tmp / vid
    if not d.exists():
        for f in ("narasi.mp3", "arab.mp3", "waktu.json"):
            git_file(f"public/narasi/safinah-{vid}/{f}", d / f)
        git_file(f"naskah/safinah-{vid}.json", d / "naskah.json")
    return {"dir": d, "w": json.loads((d / "waktu.json").read_text(encoding="utf-8")),
            "n": json.loads((d / "naskah.json").read_text(encoding="utf-8"))}


def durasi(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)],
                                capture_output=True, text=True, check=True).stdout)


def susun_audio(potongan, hasil):
    """potongan: [(file, dari, sampai)] -> satu mp3 mono 44,1 kHz."""
    masuk, filt, label, idx = [], [], [], {}
    for f, a, b in potongan:
        if f != "diam" and f not in idx:
            idx[f] = len(idx)
            masuk += ["-i", str(f)]
    for j, (f, a, b) in enumerate(potongan):
        if f == "diam":
            filt.append(f"anullsrc=r={SR}:cl=mono,atrim=0:{b - a:.3f}[p{j}]")
            label.append(f"[p{j}]")
            continue
        filt.append(f"[{idx[f]}:a]atrim={a:.3f}:{b:.3f},asetpts=N/SR/TB,aresample={SR},aformat=channel_layouts=mono[p{j}]")
        label.append(f"[p{j}]")
    filt.append(f"{''.join(label)}concat=n={len(label)}:v=0:a=1[out]")
    subprocess.check_call(["ffmpeg", "-v", "error", "-y", *masuk, "-filter_complex", ";".join(filt),
                           "-map", "[out]", "-c:a", "libmp3lame", "-q:a", "2", str(hasil)])


_PETA = {}


def titik_sunyi(f, a, b):
    """Tengah bagian sunyi terpanjang di antara detik a..b (timestamp ElevenLabs bisa meleset)."""
    import numpy as np
    if f not in _PETA:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                             capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.int16).astype(float) / 32768
        n = len(x) // 160
        rms = np.sqrt((x[: n * 160].reshape(n, 160) ** 2).mean(axis=1))
        _PETA[f] = 20 * np.log10(rms + 1e-9) < -58.0
    sunyi = _PETA[f]
    i0, i1 = max(0, int(a * 100)), min(len(sunyi), int(b * 100) + 1)
    best, run, start = (0, None), 0, None
    for i in range(i0, i1):
        if sunyi[i]:
            if run == 0:
                start = i
            run += 1
            if run > best[0]:
                best = (run, start)
        else:
            run = 0
    if best[0] < 4:  # < 40 ms sunyi: pakai titik tengah timestamp
        return (a + b) / 2
    return (best[1] + best[0] / 2) / 100


def batas_kalimat(s, i):
    """Batas potong kalimat ke-i di narasi.mp3 sumber: tengah jeda dengan kalimat sebelum/sesudahnya."""
    kal = s["w"]["kalimat"]
    f = s["dir"] / "narasi.mp3"
    kiri = 0.0 if i == 0 else titik_sunyi(f, kal[i - 1]["selesai"] - 0.3, kal[i]["mulai"] + 0.1)
    kanan = durasi(f) if i + 1 == len(kal) else titik_sunyi(f, kal[i]["selesai"] - 0.3, kal[i + 1]["mulai"] + 0.1)
    return kiri, kanan


def potong_judul_di_bagian(s):
    """Detik tengah jeda sebelum kata "Bagian" di kalimat judul, dan indeks kata itu."""
    kata = s["w"]["kalimat"][0]["kata"]
    i = next(i for i, k in enumerate(kata) if k[0].lower().startswith("bagian"))
    return titik_sunyi(s["dir"] / "narasi.mp3", kata[i - 1][2] - 0.3, kata[i][1] + 0.1), i


def angka(n):
    return ["", "satu", "dua", "tiga", "empat", "lima", "enam"][n]


def buat_bagian(tmp, nomor, ke, jumlah, lama, sumber_nomor):
    """lama: id bagian lama yang digabung; sumber_nomor: id bagian lama yang judulnya berbunyi "Bagian <ke>"."""
    S = [sumber(tmp, v) for v in lama]
    A = S[0]
    for B in S[1:]:
        assert B["n"]["terjemah"]["pembuka"] == A["n"]["terjemah"]["pembuka"], f"pembuka terjemah {lama} berbeda"
        assert B["n"]["arab"]["pembuka"] == A["n"]["arab"]["pembuka"], f"pembuka Arab {lama} berbeda"
        assert B["n"]["arab"]["fasal"] == A["n"]["arab"]["fasal"]
    baru = f"{nomor}-{ke}" if jumlah > 1 else f"{nomor:02d}"
    if len(lama) == 1 and sumber_nomor == lama[0] == baru:
        # bagian tidak berubah: suara dipakai apa adanya, hanya jumlah bagian di naskah
        n = A["n"]
        n["jumlah_bagian"] = jumlah
        (ROOT / f"naskah/safinah-{baru}.json").write_text(json.dumps(n, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        for f in ("narasi.mp3", "arab.mp3", "waktu.json"):
            shutil.copy(A["dir"] / f, ROOT / f"public/narasi/safinah-{baru}/{f}")
        return baru
    keluar = ROOT / f"public/narasi/safinah-{baru}"
    keluar.mkdir(parents=True, exist_ok=True)

    # --- narasi: [judul (+frasa "Bagian N." dari sumber lain)] [pembuka] [poin A..] [poin B..] [simpan] [bagikan]
    potongan, kalimat, t = [], [], 0.0
    kalA = A["w"]["kalimat"]

    def ambil(s, i, kiri=None, kanan=None, kata_dari=0, kata_sampai=None, id_baru=None, gabung=None):
        nonlocal t
        k0, k1 = batas_kalimat(s, i)
        kiri = k0 if kiri is None else kiri
        kanan = k1 if kanan is None else kanan
        potongan.append((s["dir"] / "narasi.mp3", kiri, kanan))
        geser = t - kiri
        k = s["w"]["kalimat"][i]
        kata = [[x[0], round(x[1] + geser, 3), round(x[2] + geser, 3)] for x in k["kata"][kata_dari:kata_sampai]]
        if gabung:
            gabung["kata"] += kata
            gabung["selesai"] = kata[-1][2]
        else:
            kalimat.append({"id": id_baru or k["id"], "mulai": kata[0][1], "selesai": kata[-1][2], "kata": kata})
        t += kanan - kiri

    # judul
    if sumber_nomor == lama[0]:
        ambil(A, 0)
    else:
        X = sumber(tmp, sumber_nomor)
        pa, ia = potong_judul_di_bagian(A)
        px, ix = potong_judul_di_bagian(X)
        ambil(A, 0, kanan=pa, kata_sampai=ia)
        ambil(X, 0, kiri=px, kata_dari=ix, gabung=kalimat[-1])
        assert kalimat[0]["kata"][-1][0].lower().rstrip(".") == angka(ke), kalimat[0]["kata"][-2:]
    # pembuka + poin dari A
    ids = [k["id"] for k in kalA]
    for i, kid in enumerate(ids):
        if kid == "pembuka" or kid.startswith("poin"):
            ambil(A, i)
    n_poin = sum(1 for k in kalimat if k["id"].startswith("poin"))
    # poin dari bagian berikutnya
    for B in S[1:]:
        for i, k in enumerate(B["w"]["kalimat"]):
            if k["id"].startswith("poin"):
                n_poin += 1
                ambil(B, i, id_baru=f"poin{n_poin}")
    # penutup dari A
    for i, kid in enumerate(ids):
        if kid in ("simpan", "bagikan"):
            ambil(A, i)
    susun_audio(potongan, keluar / "narasi.mp3")

    # --- arab: matan A utuh + poin Arab bagian berikutnya
    pot_arab, kata_arab, t = [], [], 0.0
    lama_a = durasi(A["dir"] / "arab.mp3")
    pot_arab.append((A["dir"] / "arab.mp3", 0.0, lama_a))
    kata_arab += [list(x) for x in A["w"]["arab"]["kata"]]
    t = lama_a
    for B in S[1:]:
        # jeda antar poin Arab (rekaman lama berakhir tepat di kata terakhir)
        pot_arab.append(("diam", 0.0, JEDA_ARAB))
        t += JEDA_ARAB
        nb = len(B["n"]["arab"]["fasal"].split()) + len(B["n"]["arab"]["pembuka"].split())
        kb = B["w"]["arab"]["kata"]
        kiri = titik_sunyi(B["dir"] / "arab.mp3", kb[nb - 1][2] - 0.3, kb[nb][1] + 0.1)
        kanan = durasi(B["dir"] / "arab.mp3")
        pot_arab.append((B["dir"] / "arab.mp3", kiri, kanan))
        kata_arab += [[x[0], round(x[1] - kiri + t, 3), round(x[2] - kiri + t, 3)] for x in kb[nb:]]
        t += kanan - kiri
    susun_audio(pot_arab, keluar / "arab.mp3")

    w = {k: A["w"][k] for k in ("sumber_narasi", "sumber_arab")}
    w["keterangan"] = A["w"]["keterangan"] + f" Disusun dari potongan suara bagian lama {', '.join(lama)} (scripts/gabung_safinah.py)."
    w["kalimat"] = kalimat
    w["arab"] = {"selesai": kata_arab[-1][2], "kata": kata_arab}
    (keluar / "waktu.json").write_text(json.dumps(w, ensure_ascii=False, indent=1), encoding="utf-8")

    # --- naskah
    n = json.loads(json.dumps(A["n"]))
    n["id"] = baru
    n["bagian"] = ke if jumlah > 1 else None
    n["jumlah_bagian"] = jumlah if jumlah > 1 else None
    for B in S[1:]:
        n["arab"]["poin"] += B["n"]["arab"]["poin"]
        n["terjemah"]["poin"] += B["n"]["terjemah"]["poin"]
        n["catatan_naskah"] = n.get("catatan_naskah", []) + [c for c in B["n"].get("catatan_naskah", []) if c not in n.get("catatan_naskah", [])]
    n["digabung_dari"] = lama
    for k in ("prompt_narasi", "prompt_arab"):
        n.pop(k, None)
    (ROOT / f"naskah/safinah-{baru}.json").write_text(json.dumps(n, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return baru


def main():
    nomor_list = [int(x) for x in sys.argv[1:]] or list(RENCANA)
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        for nomor in nomor_list:
            rencana = RENCANA[nomor]
            lama_semua = [v for grup in rencana for v in grup]
            for v in lama_semua:
                sumber(tmp, v)  # salin semua sumber dulu sebelum ada yang ditimpa
            jumlah = len(rencana)
            baru_semua = []
            for ke, grup in enumerate(rencana, 1):
                # bagian lama yang judulnya sudah berbunyi "Bagian <ke>"
                sumber_nomor = next(v for v in lama_semua if int(v.split("-")[1]) == ke)
                baru_semua.append(buat_bagian(tmp, nomor, ke, jumlah, grup, sumber_nomor))
            # hapus bagian lama yang tidak dipakai lagi
            for v in lama_semua:
                if v not in baru_semua:
                    for p in (f"naskah/safinah-{v}.json", f"out/safinah-{v}.mp4",
                              f"caption/safinah/safinah-{v}.txt", f"caption/safinah/safinah-{v}-sampul.jpg"):
                        (ROOT / p).unlink(missing_ok=True)
                    shutil.rmtree(ROOT / f"public/narasi/safinah-{v}", ignore_errors=True)
                    data = ROOT / "src/safinah.json"
                    d = json.loads(data.read_text(encoding="utf-8"))
                    d["video"] = [x for x in d["video"] if x["id"] != v]
                    data.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"no. {nomor}: {lama_semua} -> {baru_semua}")


if __name__ == "__main__":
    main()
