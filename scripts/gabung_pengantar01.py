"""Gabung pembuka baru + rekaman lama (mulai 'Nama lengkapnya'), pendekkan jeda panjang,
percepat sedikit bila perlu, lalu tulis narasi.mp3 & waktu.json baru."""
import json, subprocess
S = "/tmp/claude-0/s/599332682928/scratchpad/peng"
R = "/home/user/Tilawah/public/narasi/pengantar-01"
m = json.load(open(f"{S}/media.json"))
JEDA = 0.34
EKOR = 1.9    # detik setelah kata terakhir
TARGET = 999  # tempo normal (tidak dipercepat)

def kata(med):
    return [w for w in med["words"] if not w["text"].startswith("[")]
baru = kata(m["baru"]); lama = kata(m["lama"])
i0 = next(i for i, w in enumerate(lama) if w["text"] == "Nama")
# potongan sumber: (berkas, kata-kata) ; potong di tengah jeda
sumber = [(f"{S}/intro.mp3", baru), (f"{S}/narasi-lama.mp3", lama[i0:])]

segmen = []   # (berkas, dari, sampai)
peta = []     # per kata: (berkas_idx, start, end) -> waktu baru dihitung setelah segmen
for b, ws in sumber:
    awal = max(0.0, ws[0]["start"] - 0.12)
    mulai_seg = awal
    for a, c in zip(ws, ws[1:]):
        celah = c["start"] - a["end"]
        if celah > JEDA:
            potong_a = a["end"] + JEDA / 2
            potong_b = c["start"] - JEDA / 2
            segmen.append((b, mulai_seg, potong_a))
            mulai_seg = potong_b
    segmen.append((b, mulai_seg, ws[-1]["end"] + 0.15))

# waktu baru tiap kata
semua = []
t = 0.0
for b, ws in sumber:
    segs = [sg for sg in segmen if sg[0] == b]
    off = []
    for sg in segs:
        off.append((sg[1], sg[2], t)); t += sg[2] - sg[1]
    for w in ws:
        for d, s_, o in off:
            if d - 0.01 <= w["start"] <= s_ + 0.01:
                semua.append({"text": w["text"], "start": o + max(0, w["start"] - d), "end": o + min(s_, w["end"]) - d})
                break
        else:
            raise SystemExit(f"kata hilang {w}")
total = t
faktor = max(1.0, (total + EKOR) / TARGET)
print(f"panjang setelah jeda dipendekkan {total:.2f} dtk, faktor tempo {faktor:.3f}")

# render audio
inp, fil = [], []
berkas = [f"{S}/intro.mp3", f"{S}/narasi-lama.mp3"]
for k, b in enumerate(berkas):
    inp += ["-i", b]
for j, (b, d, s_) in enumerate(segmen):
    k = berkas.index(b)
    fil.append(f"[{k}:a]atrim={d:.3f}:{s_:.3f},asetpts=PTS-STARTPTS,aformat=sample_rates=44100:channel_layouts=mono[s{j}]")
fil.append("".join(f"[s{j}]" for j in range(len(segmen))) + f"concat=n={len(segmen)}:v=0:a=1,atempo={faktor:.4f}[out]")
subprocess.check_call(["ffmpeg", "-v", "error", "-y", *inp, "-filter_complex", ";".join(fil), "-map", "[out]", "-b:a", "160k", f"{R}/narasi.mp3"])
for w in semua:
    w["start"] /= faktor; w["end"] /= faktor
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{R}/narasi.mp3"]))

potongan = [
    ("Penasaran, siapa penulis kitab *Riyadhus Shalihin*,", 6),
    ("yang hadist-hadistnya sudah kita bahas di video-video sebelumnya?", 8),
    ("Beliau wafat di usia sekitar *44 tahun*,", 9),
    ("tidak pernah menikah,", 3),
    ("tapi kitab-kitabnya masih dibaca sampai hari ini.", 7),
    ("Beliau adalah Imam *an-Nawawi*.", 4),
    ("Nama lengkapnya *Abu Zakariya Yahya bin Syaraf*.", 7),
    ("Beliau lahir tahun *631 Hijriyah*", 9), ("di *Nawa*, sebuah desa dekat Damaskus.", 6),
    ("Sejak kecil beliau dikenal gemar belajar", 6), ("dan menghafal *Al-Qur'an*.", 3),
    ("Usia sekitar *18 tahun* beliau pindah ke *Damaskus*,", 9), ("menimba ilmu hadist dan fikih mazhab Syafi'i,", 7),
    ("dan dikisahkan belajar *belasan pelajaran* setiap hari.", 7), ("Beliau dikenal sangat *zuhud*, *sederhana*,", 5),
    ("dan *berani menasihati* para penguasa.", 5), ("Karyanya banyak: *Al-Arba'in*,", 3),
    ("syarah *Shahih Muslim*, *Al-Majmu'*, *Al-Adzkar*,", 5), ("dan yang akan kita bahas, *Riyadhus Shalihin*.", 7),
    ("Beliau wafat tahun *676 Hijriyah*.", 9), ("Di video berikutnya, kita lihat isi kitabnya.", 7),
]
assert sum(c for _, c in potongan) == len(semua), (sum(c for _, c in potongan), len(semua))
out, k = [], 0
for isi, c in potongan:
    ws = semua[k:k + c]; k += c
    out.append({"isi": isi, "ucap_mulai": round(ws[0]["start"], 2), "ucap_selesai": round(ws[-1]["end"], 2),
                "kata_mulai": [round(w["start"], 2) for w in ws], "kata": [w["text"] for w in ws]})
for o in out:
    o["mulai"] = max(0, round(o["ucap_mulai"] - 0.1, 2))
for i, o in enumerate(out):
    o["selesai"] = out[i + 1]["mulai"] if i + 1 < len(out) else round(semua[-1]["end"] + EKOR, 2)
    o["lama_ucap"] = round(o["ucap_selesai"] - o["ucap_mulai"], 2)
json.dump({"sumber": "ElevenLabs eleven_v4, suara 'Maulana - Calm & Friendly' (yrmrmhgh9V5mddyvgc1B)",
           "keterangan": "Pembuka (s.d. 'Imam an-Nawawi') rekaman baru; sisanya rekaman pertama. Jeda >0.34 dtk dipendekkan, tempo x%.3f." % faktor,
           "prompt_pembuka": m["baru"]["prompt"], "prompt_utama": m["lama"]["prompt"],
           "durasi_audio": round(dur, 2), "teks": out}, open(f"{R}/waktu.json", "w"), ensure_ascii=False, indent=1)
print(f"audio {dur:.2f} dtk, video {out[-1]['selesai']} dtk")
