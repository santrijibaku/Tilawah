#!/usr/bin/env python3
"""Caption semua medsos untuk reel serial. Bagian INSTAGRAM / FACEBOOK di CAPTION.txt tiap folder adalah sumbernya -> CAPTION-<folder>-semua-medsos.txt"""
import re
from pathlib import Path
R = Path(__file__).resolve().parent.parent / "reel-serial"
for d, nama in (("pembuka", "PEMBUKA SERI"), ("rukun-islam", "RUKUN ISLAM (5 bagian)"), ("rukun-iman", "RUKUN IMAN (7 bagian)"), ("kalimat-tauhid", "LAA ILAAHA ILLALLAH (7 bagian)")):
    s = (R / d / "CAPTION.txt").read_text("utf-8"); out = [f"CAPTION {nama} UNTUK SEMUA MEDSOS\nSalin bagian di bawah nama platformnya. Tayangkan berurutan."]
    for b in re.split(r"\n(?=BAGIAN \d/\d: )", "\n" + s):
        if "===== INSTAGRAM" not in b: continue
        kepala = b.strip().split("\n")[0]; video = re.search(r"Video: (\S+) \| Sampul: (\S+)", b)
        ig = b.split("===== INSTAGRAM / FACEBOOK =====\n")[1].split("===== TIKTOK")[0].strip(); P = ig.split("\n\n")
        kait = P[0]; tag = P[-1].split(); sumber = P[-2]; simpan = P[-3]; isi = "\n\n".join(P[1:-3]); lanjut = simpan.split("\n")[1]
        baris = isi.split("\n"); m = re.match(r"BAGIAN (\d)/(\d): (.+) \(", kepala)
        if m:
            bab = {"rukun-islam": "Rukun Islam", "rukun-iman": "Rukun Iman", "kalimat-tauhid": "Laa ilaaha illallah"}[d]; pos = f"{bab} bagian {m[1]} dari {m[2]}: {m[3]}"
        else: pos = "Pembuka seri penjelasan Safinatun Najah"
        poin = [x for x in baris if re.match(r"•|\d\.", x)]; polos = kait.replace(" 📖", "")
        sp = "Sumber: Kasyifatus Saja, Syekh Nawawi al-Bantani, " + re.search(r"(mukadimah )?hlm\. [\d\-, ]+(?:dan hlm\. [\d\-]+)?", sumber)[0].rstrip(", ") + "."
        th = f"{kait}\n\n"
        for x in poin:
            if len(th + x + "\n\n" + lanjut + "\n\n" + sp + " Suara: AI.") <= 485: th += x + "\n"
            else: break
        th += f"\n{lanjut}\n\n{sp} Suara: AI."
        x_ = f"{polos}\n\n{pos}.\n\n{lanjut}\n\n{tag[0]} {tag[2]}"
        if len(x_) > 270: x_ = f"{polos}\n\n{lanjut}\n\n{tag[0]} {tag[2]}"
        tt = f"{kait}\n\n{pos}. {lanjut}\n\n{sp} Suara: AI.\n\n" + " ".join(t for t in tag if t != "#santrilangit") + ("" if "#kitabkuning" in tag else " #kitabkuning")
        wa = f"*{polos}*\n\n{pos}. {lanjut}\n\nSemoga bermanfaat 🤍"
        assert len(th) <= 500 and len(x_) <= 280 and len(ig) <= 2200 and len(tag) <= 5, (kepala, len(th), len(x_), len(tag))
        out.append("#" * 44 + f"\n{kepala}\nVideo: {video[1]} | Sampul: {video[2]}\n" + "#" * 44 + f"\n\n===== INSTAGRAM =====\n{ig}\n\n===== FACEBOOK =====\n{chr(10).join(ig.split(chr(10))[:-1]).strip()}\n\n{' '.join(tag[:3])}\n\n===== TIKTOK =====\n{tt}\n\n===== THREADS =====\n{th}\n\n===== X (TWITTER) =====\n{x_}\n\n===== STATUS WHATSAPP =====\n{wa}")
        print(kepala, "threads", len(th), "x", len(x_))
    # YouTube memakai video panjang 16:9 (satu video per bab), bukan reel
    y = R.parent / "video-panjang" / {"pembuka": "00-pembuka.txt", "rukun-islam": "01-rukun-islam.txt", "rukun-iman": "02-rukun-iman.txt", "kalimat-tauhid": "03-laa-ilaaha-illallah.txt"}[d]
    out.insert(1, "#" * 44 + "\nYOUTUBE (video panjang)\n" + "#" * 44 + "\n\n" + (f"Video: {y.stem}.mp4\n\n" + y.read_text("utf-8").strip() if y.exists() else "Menyusul: versi YouTube sedang disiapkan."))
    (R / d / f"CAPTION-{d}-semua-medsos.txt").write_text("\n\n\n".join(out) + "\n", "utf-8")
