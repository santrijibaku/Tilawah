"""Buat teks (prompt) ElevenLabs dari naskah Safinatun Najah, supaya teks Arab
yang dibaca sama persis (kata per kata) dengan teks di layar.

  python3 scripts/prompt_safinah.py naskah/safinah-04.json [...]

Menulis "prompt_narasi" & "prompt_arab" ke dalam naskah dan mencetaknya.
Urutan kalimat narasi: judul, pembuka (jika ada), poin..., simpan, bagikan,
dipisah tag [long pause] (dipakai scripts/waktu_elevenlabs.py untuk memecah kalimat).
"""
import json, re, sys
from pathlib import Path

SATUAN = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"]


def angka(n):
    if n < 10:
        return SATUAN[n]
    if n == 10:
        return "sepuluh"
    if n == 11:
        return "sebelas"
    if n < 20:
        return f"{SATUAN[n - 10]} belas"
    puluh = "sepuluh" if n // 10 == 1 else f"{SATUAN[n // 10]} puluh"
    return puluh + (f" {SATUAN[n % 10]}" if n % 10 else "")


def urutan(n):
    return "pertama" if n == 1 else "ke" + angka(n)


def ucapan(t):
    t = t.replace("ﷻ", "subhanahu wa ta'ala").replace("ﷺ", "shallallahu 'alaihi wasallam")
    t = t.replace("“", "").replace("”", "").replace("*", "")
    return re.sub(r"\s+", " ", t).strip()


def buat(spec):
    judul = spec.get("judul_ucap", spec["judul"])
    kal = [f"Safinatun Najah. [short pause] Pembahasan {urutan(spec['nomor'])}: {judul}."]
    if spec.get("bagian"):
        kal[0] += f" [short pause] Bagian {angka(spec['bagian'])}."
    if spec["terjemah"]["pembuka"].strip():
        kal.append(ucapan(spec["terjemah"]["pembuka"]))
    awal = spec.get("nomor_poin_awal", 1)
    for i, p in enumerate(spec["terjemah"].get("ucapan_poin") or spec["terjemah"]["poin"]):
        isi = ucapan(p)
        kal.append(isi if spec.get("tanpa_nomor") or spec["terjemah"].get("ucapan_poin") else f"{angka(awal + i).capitalize()}. {isi}")
    kal += ["Simpan video ini,", "dan bagikan ke orang yang kamu sayang."]
    narasi = "[warmly] " + " [long pause] ".join(kal)

    bagian_arab = [spec["arab"]["fasal"]] + ([spec["arab"]["pembuka"]] if spec["arab"]["pembuka"] else []) + spec["arab"]["poin"]
    arab = " ".join(b if re.search(r"[.:،]$", b) else b + "." for b in bagian_arab)
    arab = arab.replace("إِلٰهَ", "إِلَهَ")
    n_layar = sum(len(b.split()) for b in bagian_arab)
    assert len(arab.split()) == n_layar
    return narasi, arab


if __name__ == "__main__":
    for f in sys.argv[1:]:
        p = Path(f)
        spec = json.loads(p.read_text(encoding="utf-8"))
        spec["prompt_narasi"], spec["prompt_arab"] = buat(spec)
        p.write_text(json.dumps(spec, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"== {spec['id']}\n{spec['prompt_narasi']}\n{spec['prompt_arab']}\n")
