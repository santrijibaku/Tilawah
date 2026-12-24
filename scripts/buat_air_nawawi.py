"""Susun video "Satu Qullah, Dua Qullah" (Safinah no. 8 menurut Kasyifatus Saja, Syekh Nawawi al-Bantani).

Naskah: bahan-safinah/naskah-air-syekh-nawawi.md. Narasi: public/narasi/air-nawawi/ (per segmen & per kata di waktu.json).
Matan Arab memakai rekaman lama safinah-08-1 & 08-2. Koreksi ustadz: rekam ulang bagian itu saja, perbarui waktu.json, jalankan lagi.
Hasil: src/air-nawawi.json + public/narasi/air-nawawi/gabungan.mp3
"""
import json, subprocess
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
N = ROOT / "public/narasi"
SEG = json.loads((N / "air-nawawi/waktu.json").read_text("utf-8"))["segmen"]
KLIP = {i: json.loads((N / f"safinah-{i}/waktu.json").read_text("utf-8")) for i in ("08-1", "08-2", "11-3", "12-4", "13-5")}
_wav, potongan, adegan, t = {}, [], [], 0.0

def wav(f):
    if f not in _wav:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(N / f), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
        x = np.frombuffer(r.stdout, np.float32).copy()
        _wav[f] = x * (0.09 / np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2)))
    return _wav[f]

def sunyi(x, d, kiri, kanan):
    """Titik paling sunyi di sekitar detik d."""
    d = min(d, len(x) / SR - 0.02)
    c = np.arange(max(0.0, d - kiri), max(d - kiri, min(len(x) / SR, d + kanan)) + 0.001, 0.005)
    e = [np.sqrt(np.mean(x[max(0, int((q - 0.012) * SR)):int((q + 0.012) * SR) + 1] ** 2)) for q in c]
    return float(min((q for q, v in zip(c, e) if v <= min(e) + 0.0015), key=lambda q: abs(q - d)))

def betulkan_awal():
    """Waktu mulai kata sesudah jeda kadang tercatat terlambat (awal kata terpotong): mundurkan sampai bunyinya benar-benar mulai."""
    for n, seg in SEG.items():
        x = wav(f"air-nawawi/{n}.mp3"); w = [k for q in seg for k in q]
        keras = lambda d: np.sqrt(np.mean(x[max(0, int((d - 0.01) * SR)):int((d + 0.01) * SR) + 1] ** 2)) > 0.007
        for i in range(1, len(w)):
            if w[i][1] - w[i - 1][2] <= 0.3: continue
            s = w[i][1]
            while s > w[i - 1][2] + 0.1 and keras(s): s -= 0.01
            if w[i][1] - s > 0.05: print(f"awal kata dibetulkan: {n} {w[i][0]} {w[i][1]:.2f} -> {s:.2f}"); w[i][1] = round(s, 3)
betulkan_awal()

def bunyi(f, kata, mulai, semua):
    """Bunyikan rentang kata; hasil: kata dengan waktu di garis waktu video."""
    x = wav(f); a, b = kata[0][1], kata[-1][2]
    i = next(n for n, k in enumerate(semua) if k is kata[0]); j = i + len(kata)
    kiri = semua[i - 1][2] if i else 0.0; kanan = semua[j][1] if j < len(semua) else len(x) / SR
    p = sunyi(x, a - min(0.05, (a - kiri) / 2), min(0.15, max(0.0, a - kiri)), 0.03)
    if i == 0: p = 0.0  # kata pertama rekaman: jangan potong awalnya
    q = sunyi(x, b + min(0.1, (kanan - b) / 2), 0.02, min(0.2, max(0.0, kanan - b)))
    y = x[int(p * SR):int(q * SR)].copy(); n = int(0.01 * SR)
    y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n)
    potongan.append((mulai + p - a, y))
    return [[k[0], round(k[1] - a + mulai, 3), round(k[2] - a + mulai, 3)] for k in kata]

def ucap(nama, s, mulai, a=0, b=None):
    semua = [k for q in SEG[nama] for k in q]
    return bunyi(f"air-nawawi/{nama}.mp3", SEG[nama][s][a:b], mulai, semua)

# Kata "dzira'" di rekaman pertama terdengar "zero"; bagian yang memuatnya diganti rekaman dzira-*.mp3 (ejaan "dzirak").
GANTI = {("bagian2", 1): (5, "dzira-persegi", 0), ("bagian2", 2): (7, "dzira-bulat", 3), ("bagian2", 3): (7, "dzira-segitiga", 7), ("bagian5", 3): (8, "dzira-ringkas", 0)}
def ucap_dzira(nama, s, mulai):
    n, baru, m = GANTI[nama, s]
    awal = ucap(nama, s, mulai, 0, n)
    lanjut = ucap(baru, 0, awal[-1][2] + 0.42, m)
    asli = [k[0] for k in SEG[nama][s]]
    assert [k[0].strip(",.:").lower() for k in awal + lanjut] == [k.strip(",.:").lower() for k in asli]
    return [[w, k[1], k[2]] for w, k in zip(asli, awal + lanjut)]

def arab(i, a, b, mulai):
    semua = KLIP[i]["arab"]["kata"]
    return bunyi(f"safinah-{i}/arab.mp3", semua[a:b], mulai, semua)

def rapi(kata):
    """'shallallahu 'alaihi wasallam' ditulis ﷺ di layar."""
    h, i = [], 0
    while i < len(kata):
        if kata[i][0].lower() == "shallallahu":
            h.append(["ﷺ" + (":" if kata[i + 2][0].endswith(":") else ""), kata[i][1], kata[i + 2][2]]); i += 3
        else: h.append(kata[i]); i += 1
    return h

def tambah(jenis, selesai, **isi):
    global t
    adegan.append({"jenis": jenis, "mulai": round(t, 3), "selesai": round(selesai, 3), **isi}); t = selesai

BAGIAN = ["Air sedikit dan air banyak", "Dua qullah itu seberapa?", "Kalau kejatuhan najis", "Berubah karena benda suci", "Air mengalir"]
def kartu(n):
    i = ["08-1", "08-2", "11-3", "12-4", "13-5"][n - 1]
    semua = [k for q in KLIP[i]["kalimat"] for k in q["kata"]]
    w = next(q for q in KLIP[i]["kalimat"] if q["id"] == "judul")["kata"][-2:]
    k = bunyi(f"safinah-{i}/narasi.mp3", w, t + 0.5, semua)
    tambah("bagian", k[-1][2] + 1.3, bagian=n, judul=BAGIAN[n - 1])

def syarah(n, nama, s, hlm, kutip=None, a=0, b=None, gambar=None, **x):
    """Penjelasan Syekh Nawawi: kutipan Arab tampil di layar (tidak dibacakan), penjelasannya dinarasikan."""
    k = ucap_dzira(nama, s, t + 0.8) if (nama, s) in GANTI else ucap(nama, s, t + 0.8, a, b)
    tambah("syarah", k[-1][2] + 1.1, bagian=n, hlm=hlm, kutip=kutip, teks=rapi(k), gambar=gambar, **x)

def matan(n, i, a, b, nama, s, c=0, d=None, **x):
    k = arab(i, a, b, t + 0.8); w = ucap(nama, s, k[-1][2] + 0.8, c, d)
    tambah("matan", w[-1][2] + 1.1, bagian=n, label="MATAN SAFINATUN NAJAH", arab=k, teks=w, **x)

# ---------- pembuka ----------
p = ucap("pembuka", 0, 0.25)
pisah = next(i for i, k in enumerate(p) if k[0] == "Mari")
kal, cur = [], []
for k in p[:pisah]:
    cur.append(k)
    if k[0][-1] in ".?": kal.append(cur); cur = []
tambah("hook", p[pisah][1] - 0.12, kalimat=kal)
tambah("judul", p[-1][2] + 1.4, daftar=BAGIAN)
# ---------- 1 ----------
kartu(1)
matan(1, "08-1", 1, 11, "bagian1", 0, 0, 24)
syarah(1, "bagian1", 0, "25", a=24, gambar="qullah")
syarah(1, "bagian1", 1, "25", "بأن نقص منهما أكثر من رطلين")
syarah(1, "bagian1", 2, "25", "من محض الماء يقينا ولو مستعملا")
# ---------- 2 ----------
kartu(2)
syarah(2, "bagian2", 0, "25", "وقدرهما بالوزن خمسمائة رطل بالبغدادي", gambar="timbangan")
syarah(2, "bagian2", 1, "25", "في المربع ذراع وربع طولا وعرضا وعمقا بذراع الآدمي وهو شبران تقريبا", gambar="persegi")
syarah(2, "ukuran-cm", 0, "", gambar="cm", label="TAMBAHAN · UKURAN SEKARANG")
syarah(2, "bagian2", 2, "25", "وفي المدور ... بذراع اليد ذراعا عرضا وذراعين ونصفا عمقا", gambar="bulat")
syarah(2, "bagian2", 3, "25", "وفي المثلث ... ذراع ونصف طولا وعرضا وذراعان عمقا بذراع الآدمي", gambar="segitiga")
# ---------- 3 ----------
kartu(3)
matan(3, "08-2", 1, 9, "bagian3a", 0)
buka = ucap("bagian3a", 1, t + 0.7)
semua = SEG["hadis-arab"][0]; ar = bunyi("air-nawawi/hadis-arab.mp3", semua, buka[-1][2] + 0.6, semua)
w1 = ucap("bagian3a", 2, ar[-1][2] + 0.7); w1[0][0] = "“" + w1[0][0]; w1[-1][0] += "”"
w2 = ucap("bagian3a", 3, w1[-1][2] + 0.6)
w2 = [[("“najis.”" if i == 3 else k[0]), k[1], k[2]] for i, k in enumerate(w2)]
tambah("matan", w2[-1][2] + 1.2, bagian=3, label="SABDA NABI ﷺ · DIKUTIP DI HLM. 25", arab=ar, pengantar=rapi(buka), teks=w1, teks2=w2)
syarah(3, "bangkai", 0, "25", "وخرج بالنجاسة المنجسة النجس المعفو عنه كميتة لا دم لها سائل", chip=[["Nyamuk", "nyamuk"], ["Lalat", "lalat"], ["Semut", "semut"], ["Kutu", "kutu"]])
syarah(3, "bagian3a", 4, "25", "ونجس لا يدركه طرف معتدل ... كما إذا عف الذباب على نجس رطب ثم وقع في ماء قليل", a=12)
syarah(3, "bagian3a", 5, "26", "أن العفو منوط بما يشق الاحتراز عنه غالبا")
matan(3, "08-2", 9, 21, "bagian3b", 0, gambar="sifat")
syarah(3, "bagian3b", 1, "26", "ولا فرق في التغير بالنجس بين الكثير واليسير")
syarah(3, "bagian3b", 2, "26", "ما لو تغير بريح النجاسة التي على الشط لقربها منه فإنه لا ينجس لعدم الاتصال")
# ---------- 4 ----------
kartu(4)
syarah(4, "bagian4", 0, "26", "تغيرا يمنع إطلاق اسم الماء عليه فهو غير مطهر ولو كان الماء قلتين")
syarah(4, "bagian4", 1, "27", "التغير اليسير ... والتغير بالمجاور ... كدهن وعود")
syarah(4, "bagian4", 2, "27", "التغير بالتراب وملح ماء طرحا فيه ... وبمكثه ... فإن الماء في هذا مطهر")
syarah(4, "bagian4", 3, "31", "فلا يصح الوضوء والغسل بمستعمل ومتغير تغيرا كثيرا")
syarah(4, "bagian4", 4, "27", "وكذا لو تغير بانضمام ماء مستعمل إليه فبلغ به قلتين فيصير مطهرا")
# ---------- 5 ----------
kartu(5)
syarah(5, "bagian5", 0, "27", "الماء الجاري كالراكد فيما مر لكن العبرة في الجاري بالجرية نفسها لا مجموع الماء")
syarah(5, "bagian5", 1, "27", "وهي الدفعة التي بين حافتي النهر في العرض", gambar="sungai")
# ---------- ringkasan & penutup ----------
a = ucap("bagian5", 2, t + 0.8); isi = []; s = a[-1][2] + 0.5
for n in (3, 4, 5):
    w = ucap_dzira("bagian5", n, s) if n == 3 else ucap("bagian5", n, s); w[1][0] = w[1][0].capitalize(); isi.append(w[1:]); s = w[-1][2] + 0.8
tambah("ringkasan", s + 1.2, pengantar=a, isi=isi)
semua = [k for q in KLIP["08-2"]["kalimat"] for k in q["kata"]]
q = {x["id"]: x["kata"] for x in KLIP["08-2"]["kalimat"]}
a = bunyi("safinah-08-2/narasi.mp3", q["simpan"], t + 0.8, semua); b = bunyi("safinah-08-2/narasi.mp3", q["bagikan"], a[-1][2] + 0.35, semua)
tambah("penutup", b[-1][2] + 4.5, teks=[a, b])

F = round(t * 30); durasi = F / 30; adegan[-1]["selesai"] = durasi
mix = np.zeros(int(durasi * SR) + SR, np.float32); akhir = 0
for m, x in potongan:
    j = int(m * SR); lebih = max(0, akhir - j)
    # ekor potongan boleh bertumpuk hanya bila keduanya sunyi
    assert lebih < 200 or max(np.abs(mix[j:akhir]).max(), np.abs(x[:lebih]).max()) < 0.03, ("tumpang tindih", m, lebih / SR)
    mix[j:j + len(x)] += x; akhir = j + len(x)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-t", str(durasi), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                "-ar", str(SR), "-b:a", "160k", str(N / "air-nawawi/gabungan.mp3")], input=mix.tobytes(), check=True)
(ROOT / "src/air-nawawi.json").write_text(json.dumps({"durasi": durasi, "adegan": adegan}, ensure_ascii=False, indent=0), "utf-8")
print("durasi", durasi, "frame", F)
for a in adegan: print(f"{int(a['mulai']//60)}:{a['mulai']%60:04.1f} {a['selesai']-a['mulai']:5.1f}s {a['jenis']:9s}", a.get("judul", ""), a.get("gambar") or "", " ".join(k[0] for k in a["teks"])[:70] if a["jenis"] in ("syarah", "matan") else "")
tepi = [(round(m, 1), round(float(np.sqrt(np.mean(x[480:1000] ** 2))) / 0.09, 2), round(float(np.sqrt(np.mean(x[-1000:-480] ** 2))) / 0.09, 2)) for m, x in potongan]
print("tepi potongan yang masih berbunyi:", [q for q in tepi if max(q[1:]) > 0.35])
