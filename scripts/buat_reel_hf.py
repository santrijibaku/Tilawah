#!/usr/bin/env python3
"""Reel serial 9:16 dengan HyperFrames (HTML + GSAP).
Isi & waktu kata dari src/reel/<id>.json (scripts/buat_reel_syarah.py).
Pakai: python3 scripts/buat_reel_hf.py [folder_gsap]  -> hyperframes/<id>/index.html + assets/
Render: npx hyperframes@0.10.74 render hyperframes/<id> -o reel-serial/<nama>.mp4"""
import html, json, math, random, re, shutil, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
GSAP = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "node_modules/gsap") / "dist/gsap.min.js"
E = html.escape
AR = "U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFC,U+200C-200F"

NAMA = {"rukun-islam": ["Syahadat", "Shalat", "Zakat", "Puasa Ramadhan", "Haji"],
        "rukun-iman": ["Iman kepada Allah", "Iman kepada malaikat", "Iman kepada kitab-kitab", "Iman kepada para rasul", "Iman kepada hari akhir", "Iman kepada takdir"], "pembuka": [],
        "kalimat-tauhid": ["Tawakal", "Tafwidh", "Sabar", "Ridha", "Zuhud", "Tobat"]}
TEKAN = {"rukun-islam": {"lima", "perkara.", "maksud"}, "rukun-iman": {"Allah,", "malaikat,", "kitab,", "rasul,", "akhir,", "takdir.", "yakini"}, "pembuka": {"Safinatun", "Najah,", "Kasyifatus", "Saja."}, "kalimat-tauhid": {"Laa", "ilaaha", "illallah.", "artinya,", "dituntut"}}

# ---------- Gambar panggung ----------
def bintang8(cx, cy, r, dalam=0.62):
    return " ".join(f"{cx + (r if i % 2 == 0 else r * dalam) * math.cos(math.pi / 8 * i - math.pi / 2):.1f},{cy + (r if i % 2 == 0 else r * dalam) * math.sin(math.pi / 8 * i - math.pi / 2):.1f}" for i in range(16))

def bangunan():
    o = ['<svg id="panggung" viewBox="0 0 900 470" width="900" height="470" style="overflow:visible">',
         '<g class="alas"><rect x="30" y="414" width="840" height="26" rx="6" fill="#C9A66B"/><rect x="8" y="438" width="884" height="26" rx="6" fill="#A9834B"/></g>']
    for i, r in enumerate(["Syahadat", "Shalat", "Zakat", "Puasa", "Haji"]):
        x = 92 + i * 156
        def tiang(a, b, c, d, e): return (f'<rect x="{x}" y="172" width="92" height="242" fill="{a}"/>' + "".join(f'<rect x="{x+g-2}" y="190" width="4" height="206" fill="{b}"/>' for g in (22, 46, 70)) +
            f'<rect x="{x-12}" y="156" width="116" height="20" rx="4" fill="{c}"/><rect x="{x-12}" y="398" width="116" height="18" rx="4" fill="{c}"/><rect x="{x-27}" y="260" width="146" height="60" rx="12" fill="{d}"/><text x="{x+46}" y="301" text-anchor="middle" font-size="33" fill="{e}">{r}</text>')
        o.append(f'<g class="tiang" id="t{i+1}"><ellipse class="sinar" id="s{i+1}" cx="{x+46}" cy="290" rx="130" ry="210" fill="url(#gSinar)" opacity="0"/>{tiang("#4B4F6E", "#3B3F5C", "#5A5670", "#2C3A4A", "#A7A9BD")}<g class="nyala" id="n{i+1}">{tiang("#F6E6C1", "#D2B57E", "#E2B04A", "#2F6B42", "#FFF8E8")}</g></g>')
    o.append('<g id="atap"><path d="M 450 14 L 868 128 L 32 128 Z" fill="#DDAA42"/><path d="M 450 14 L 868 128 L 450 128 Z" fill="#C8922F"/><rect x="32" y="126" width="836" height="30" fill="#B98228"/><text x="450" y="106" text-anchor="middle" font-size="50" fill="#3B2A1A">ISLAM</text></g></svg>')
    return "".join(o)

def rasi():
    o = ['<svg id="panggung" viewBox="0 0 900 470" width="900" height="470" style="overflow:visible">']; simpul = []
    for i, r in enumerate(["Allah", "Malaikat", "Kitab", "Rasul", "Hari akhir", "Takdir"]):
        sd = math.pi * (1 - i / 5); x = 450 + math.cos(sd) * 350; y = 372 - math.sin(sd) * 300
        L = math.hypot(x - 450, y - 372)
        o.append(f'<line x1="450" y1="372" x2="{x:.0f}" y2="{y:.0f}" stroke="#6A6F95" stroke-width="3" class="redupgaris" stroke-dasharray="4 12"/><line class="garis" id="g{i+1}" x1="450" y1="372" x2="{x:.0f}" y2="{y:.0f}" stroke="#F2C46D" stroke-width="6" stroke-linecap="round" stroke-dasharray="{L:.0f}" stroke-dashoffset="{L:.0f}" data-l="{L:.0f}"/>')
        simpul.append(f'<g class="tiang" id="t{i+1}"><circle class="sinar" id="s{i+1}" cx="{x:.0f}" cy="{y:.0f}" r="120" fill="url(#gSinar)" opacity="0"/><polygon points="{bintang8(x, y, 38)}" fill="#565B80"/><text x="{x:.0f}" y="{y+78:.0f}" text-anchor="middle" font-size="40" paint-order="stroke" stroke="#141B45" stroke-width="12" stroke-linejoin="round" fill="#A7A9BD">{r}</text><g class="nyala" id="n{i+1}"><polygon points="{bintang8(x, y, 44)}" fill="#F6D48A" stroke="#FFF3D0" stroke-width="3"/><text x="{x:.0f}" y="{y+78:.0f}" text-anchor="middle" font-size="40" paint-order="stroke" stroke="#141B45" stroke-width="12" stroke-linejoin="round" fill="#FFF3D0">{r}</text></g></g>')
    o += simpul
    o.append('<g id="atap"><circle cx="450" cy="372" r="150" fill="url(#gSinar)" opacity=".55"/><circle cx="450" cy="372" r="84" fill="#2F6B42" stroke="#E2B04A" stroke-width="8"/><text x="450" y="388" text-anchor="middle" font-size="46" fill="#FFF8E8">IMAN</text></g></svg>')
    return "".join(o)

def lentera():
    """Panggung Laa ilaaha illallah: papan kalimat tauhid, enam lentera kewajiban batin tergantung di bawahnya."""
    o = ['<svg id="panggung" viewBox="0 0 900 470" width="900" height="470" style="overflow:visible"><g class="alas"><rect x="14" y="214" width="872" height="16" rx="8" fill="#C9A66B"/></g>']
    for i, r in enumerate(NAMA["kalimat-tauhid"]):
        x = 80 + i * 148
        def lampu(logam, kaca, api, huruf): return (f'<path d="M {x} 230 V 272" stroke="{logam}" stroke-width="5"/><path d="M {x-26} 290 L {x-12} 270 H {x+12} L {x+26} 290 Z" fill="{logam}"/><path d="M {x-36} 290 H {x+36} L {x+28} 372 H {x-28} Z" fill="{kaca}" stroke="{logam}" stroke-width="5"/>'
            f'<path d="M {x} 306 C {x+16} 328 {x+15} 354 {x} 358 C {x-15} 354 {x-16} 328 {x} 306 Z" fill="{api}"/><rect x="{x-34}" y="372" width="68" height="12" rx="4" fill="{logam}"/><text x="{x}" y="430" text-anchor="middle" font-size="31" paint-order="stroke" stroke="#141B45" stroke-width="12" stroke-linejoin="round" fill="{huruf}">{r}</text>')
        o.append(f'<g class="tiang" id="t{i+1}"><circle class="sinar" id="s{i+1}" cx="{x}" cy="332" r="130" fill="url(#gSinar)" opacity="0"/>{lampu("#5A5670", "#30365C", "#4B4F6E", "#A7A9BD")}<g class="nyala" id="n{i+1}">{lampu("#E2B04A", "#FFE9B0", "#E8792B", "#FFF3D0")}</g></g>')
    o.append(f'<g id="atap"><rect x="120" y="6" width="660" height="196" rx="38" fill="#2F6B42" stroke="#E2B04A" stroke-width="8"/><rect x="138" y="24" width="624" height="160" rx="26" fill="none" stroke="#F2C46D" stroke-opacity=".6" stroke-width="3"/><polygon points="{bintang8(120, 104, 22)}" fill="#E2B04A"/><polygon points="{bintang8(780, 104, 22)}" fill="#E2B04A"/><text x="450" y="136" text-anchor="middle" direction="rtl" font-family="Amiri" font-size="92" fill="#F8E3AE">لَا إِلٰهَ إِلَّا اللهُ</text></g></svg>')
    return "".join(o)

def kitab():
    """Panggung pembuka: dua kitab berdampingan (matan dan syarahnya)."""
    o = ['<svg id="panggung" viewBox="0 0 900 470" width="900" height="470" style="overflow:visible">',
         '<g class="alas"><rect x="60" y="424" width="780" height="22" rx="8" fill="#C9A66B"/><rect x="36" y="444" width="828" height="22" rx="8" fill="#A9834B"/></g><g id="atap"></g>']
    for i, (x, w, tebal, j, warna, gelap) in enumerate([(130, 250, 22, ("Safinatun", "Najah"), "#2F6B42", "#1F4B2E"), (500, 270, 62, ("Kasyifatus", "Saja"), "#7A2F42", "#54202E")]):
        c = x + w / 2; y = 44
        def buku(kulit, sisi, emas, kertas, huruf):
            hias = (f'<g transform="translate({c} 312)"><path d="M 4 -56 C 30 -40 46 -16 48 4 L 4 4 Z M -4 -46 C -24 -30 -36 -12 -38 4 L -4 4 Z" fill="{emas}"/><path d="M -54 12 L 54 12 C 48 28 40 34 34 34 L -36 34 C -44 30 -50 22 -54 12 Z" fill="{emas}"/></g>' if i == 0 else
                    f'<g fill="none" stroke="{emas}" stroke-width="4"><polygon points="{bintang8(c, 305, 52, .76)}"/><polygon points="{bintang8(c, 305, 32, .66)}" fill="{emas}"/></g>')
            return (f'<path d="M {x+w} {y+8} l {tebal} 12 V 424 H {x+w} Z" fill="{kertas}"/>' + "".join(f'<path d="M {x+w+q} {y+12+q*12/tebal:.0f} V 420" stroke="{sisi}" stroke-opacity=".28" stroke-width="2"/>' for q in range(8, tebal, 8)) +
                    f'<rect x="{x}" y="{y}" width="{w}" height="380" rx="10" fill="{kulit}"/><rect x="{x}" y="{y}" width="26" height="380" rx="8" fill="{sisi}"/><rect x="{x+40}" y="{y+18}" width="{w-58}" height="344" rx="12" fill="none" stroke="{emas}" stroke-width="5"/><rect x="{x+50}" y="{y+28}" width="{w-78}" height="324" rx="8" fill="none" stroke="{emas}" stroke-width="2"/>'
                    f'<text x="{c+11}" y="{y+100}" text-anchor="middle" font-size="31" fill="{huruf}">{j[0]}</text><text x="{c+11}" y="{y+148}" text-anchor="middle" font-size="31" fill="{huruf}">{j[1]}</text><g transform="translate(11 0)">{hias}</g>')
        o.append(f'<g class="tiang" id="t{i+1}"><ellipse class="sinar" id="s{i+1}" cx="{c}" cy="230" rx="260" ry="290" fill="url(#gSinar)" opacity="0"/>{buku("#3E4364", "#30344F", "#7E8099", "#8B8DA3", "#B9BBCB")}<g class="nyala" id="n{i+1}">{buku(warna, gelap, "#E8BC5C", "#F3E3BD", "#FFF3D6")}</g></g>')
    return "".join(o) + "</svg>"

# ---------- Ikon 300x300 yang bergerak ----------
def sinarbulat(n, r1, r2, w=5, kelas="ray"):
    return f'<g class="{kelas}">' + "".join(f'<line x1="{150+r1*math.cos(a):.1f}" y1="{150+r1*math.sin(a):.1f}" x2="{150+(r2 if i%2 else r2-14)*math.cos(a):.1f}" y2="{150+(r2 if i%2 else r2-14)*math.sin(a):.1f}" stroke="#F2C46D" stroke-width="{w}" stroke-linecap="round"/>' for i in range(n) for a in [2 * math.pi * i / n]) + "</g>"
LENTERA = '<g class="ayun"><line x1="150" y1="{a}" x2="150" y2="{b}" stroke="#E2B04A" stroke-width="4"/><g transform="translate(150 {b})"><circle class="api" cx="0" cy="44" r="62" fill="url(#gSinar)"/><path d="M -20 12 L 20 12 L 30 26 L -30 26 Z" fill="#E2B04A"/><path d="M -28 26 L 28 26 L 22 70 L -22 70 Z" fill="#FFE9B0" stroke="#E2B04A" stroke-width="4"/><path class="api" d="M 0 34 C 10 46 9 60 0 62 C -9 60 -10 46 0 34 Z" fill="#E8792B"/><rect x="-28" y="70" width="56" height="9" rx="3" fill="#E2B04A"/><path d="M -8 12 A 8 8 0 0 1 8 12" fill="none" stroke="#E2B04A" stroke-width="4"/></g></g>'
IKON = {"pembuka": [],
 "rukun-islam": [
  sinarbulat(20, 98, 124) + '<g class="denyut"><path d="M150 220 C 84 172 76 132 96 110 C 114 92 140 98 150 122 C 160 98 186 92 204 110 C 224 132 216 172 150 220 Z" fill="#E2B04A"/><path d="M150 202 C 100 164 96 136 108 122 C 122 110 142 116 150 142 C 158 116 178 110 192 122 C 204 136 200 164 150 202 Z" fill="#FFF1C9"/></g>',
  '<path d="M 76 236 L 76 140 C 76 96 122 82 150 48 C 178 82 224 96 224 140 L 224 236 Z" fill="#203A5C" stroke="#E2B04A" stroke-width="7"/><path d="M 98 236 L 98 146 C 98 114 130 104 150 78 C 170 104 202 114 202 146 L 202 236 Z" fill="#17284A"/>' + LENTERA.format(a=78, b=108) + '<path d="M 104 236 L 196 236 L 214 262 L 86 262 Z" fill="#8E3B46" stroke="#E2B04A" stroke-width="4"/>',
  "".join(f'<g class="koin" ><circle cx="{x}" cy="150" r="19" fill="#F2C46D" stroke="#B98228" stroke-width="4"/><circle cx="{x}" cy="150" r="10" fill="none" stroke="#B98228" stroke-width="3"/></g>' for x in (126, 174, 150, 138)) + '<path d="M 62 178 L 238 178 C 234 232 196 250 150 250 C 104 250 66 232 62 178 Z" fill="#2F6B42" stroke="#E2B04A" stroke-width="6"/><path d="M 74 200 C 110 214 190 214 226 200" stroke="#E2B04A" stroke-width="4" fill="none"/>',
  '<circle cx="150" cy="150" r="112" fill="url(#gSinar)" opacity=".5"/><path class="denyut" d="M 176 48 A 104 104 0 1 0 252 176 A 82 82 0 1 1 176 48 Z" fill="#F6D48A"/><g transform="translate(26 0)">' + LENTERA.format(a=62, b=104) + "</g>",
  '<g class="belakang">' + "".join('<circle class="kb" cx="150" cy="196" r="7" fill="#FFF3D0"/>' for _ in range(5)) + '</g><path d="M 150 74 L 226 98 L 226 206 L 150 236 L 74 206 L 74 98 Z" fill="#14151C"/><path d="M 150 122 L 226 98 L 226 206 L 150 236 Z" fill="#1F212B"/><path d="M 150 122 L 74 98 L 150 74 L 226 98 Z" fill="#30323F"/><path d="M 74 122 L 150 147 L 226 122 L 226 140 L 150 166 L 74 140 Z" fill="#E2B04A"/><path d="M 176 226 L 176 178 L 202 169 L 202 215 Z" fill="#E2B04A"/><g class="depan">' + "".join('<circle class="kd" cx="150" cy="248" r="8" fill="#FFF3D0"/>' for _ in range(6)) + "</g>"],
 "rukun-iman": [
  sinarbulat(28, 112, 134, 4) + '<circle class="api" cx="150" cy="150" r="118" fill="url(#gSinar)"/><text class="denyut" x="150" y="182" text-anchor="middle" font-family="Amiri" font-size="104" fill="#F6D48A">الله</text>',
  sinarbulat(16, 52, 128, 7) + sinarbulat(16, 44, 86, 4, "ray2") + '<circle class="api" cx="150" cy="150" r="96" fill="url(#gSinar)"/><circle class="denyut" cx="150" cy="150" r="30" fill="#FFF8E0"/>',
  '<ellipse class="api" cx="150" cy="120" rx="104" ry="84" fill="url(#gSinar)"/><path d="M 150 126 C 122 104 84 104 56 114 L 56 204 C 84 194 122 196 150 216 C 178 196 216 194 244 204 L 244 114 C 216 104 178 104 150 126 Z" fill="#FFF6DF" stroke="#E2B04A" stroke-width="6"/><path d="M 150 126 L 150 216" stroke="#E2B04A" stroke-width="4"/>' + "".join(f'<path class="baris" d="M 74 {y} C 96 {y-7} 118 {y-4} 134 {y+7}" stroke="#8A6A3A" stroke-width="5" fill="none" stroke-linecap="round"/><path class="baris" d="M 166 {y+7} C 182 {y-4} 204 {y-7} 226 {y}" stroke="#8A6A3A" stroke-width="5" fill="none" stroke-linecap="round"/>' for y in (134, 154, 174)) + '<path d="M 92 222 L 208 258 M 208 222 L 92 258" stroke="#A9834B" stroke-width="12" stroke-linecap="round"/>',
  '<circle class="api" cx="150" cy="150" r="118" fill="url(#gSinar)"/><rect x="88" y="78" width="124" height="146" fill="#FFF1CF"/>' + "".join(f'<path class="baris" d="M 108 {y} L {x} {y}" stroke="#8A6A3A" stroke-width="6" stroke-linecap="round"/>' for y, x in ((112, 192), (136, 186), (160, 192), (184, 160))) + '<rect x="70" y="60" width="160" height="26" rx="13" fill="#E2B04A"/><rect x="70" y="216" width="160" height="26" rx="13" fill="#E2B04A"/>',
  '<g class="jam"><rect x="82" y="46" width="136" height="18" rx="8" fill="#E2B04A"/><rect x="82" y="236" width="136" height="18" rx="8" fill="#E2B04A"/><path d="M 98 64 L 202 64 C 202 112 164 132 158 150 C 164 168 202 188 202 236 L 98 236 C 98 188 136 168 142 150 C 136 132 98 112 98 64 Z" fill="#CFE3EE" fill-opacity=".22" stroke="#FFF3D0" stroke-width="5"/><g class="pasiratas"><path d="M 112 92 L 188 92 C 180 116 160 130 151 146 L 149 146 C 140 130 120 116 112 92 Z" fill="#F2C46D"/></g><rect class="alir" x="148" y="146" width="4" height="84" fill="#F2C46D"/><path class="pasirbawah" d="M 106 232 C 118 208 140 196 150 194 C 160 196 182 208 194 232 Z" fill="#F2C46D"/></g>',
  '<rect x="58" y="70" width="184" height="172" rx="14" fill="#FFF1CF" stroke="#E2B04A" stroke-width="7"/>' + "".join(f'<path class="tulis" d="M 84 {y} L {x} {y}" stroke="#2F6B42" stroke-width="8" stroke-linecap="round" stroke-dasharray="{x-84}" stroke-dashoffset="{x-84}"/>' for y, x in ((116, 214), (156, 214), (196, 170))) + '<g class="pena"><path d="M 0 0 L 12 -26 L 74 -104 L 92 -90 L 30 -12 Z" fill="#8E5A2B" stroke="#E2B04A" stroke-width="4"/><path d="M 0 0 L 12 -26 L 30 -12 Z" fill="#2B1B10"/></g>'],
}

IKON["kalimat-tauhid"] = [
  # tawakal: burung yang pergi mencari rezeki
  '<circle class="api" cx="150" cy="150" r="118" fill="url(#gSinar)"/><path d="M 60 226 C 110 210 190 210 240 226" stroke="#E2B04A" stroke-width="5" fill="none" stroke-linecap="round"/><g class="ayun"><path d="M 62 150 C 88 132 118 132 140 146 C 166 138 190 138 206 126 C 214 112 236 112 242 126 L 258 132 L 242 138 C 236 166 200 188 160 184 C 128 182 100 170 62 150 Z" fill="#FFF1CF" stroke="#E2B04A" stroke-width="4"/><circle cx="230" cy="126" r="4" fill="#3B2A1A"/><path class="denyut" d="M 136 150 C 128 112 104 84 74 72 C 82 112 100 146 136 164 C 156 170 176 164 186 150 C 168 152 150 152 136 150 Z" fill="#E2B04A"/></g>',
  # tafwidh: urusan diserahkan (cahaya di atas dua telapak)
  sinarbulat(16, 46, 78) + '<circle class="denyut" cx="150" cy="118" r="30" fill="#FFF1C9"/><g transform="translate(0 32)">' + '<path d="M 146 214 C 110 214 84 196 72 160 C 68 146 82 140 90 152 L 104 172 C 112 160 128 160 134 172 L 146 192 Z" fill="#F0D2A2" stroke="#E2B04A" stroke-width="4"/><path d="M 154 214 C 190 214 216 196 228 160 C 232 146 218 140 210 152 L 196 172 C 188 160 172 160 166 172 L 154 192 Z" fill="#F0D2A2" stroke="#E2B04A" stroke-width="4"/></g>',
  IKON["rukun-iman"][4],   # sabar: jam pasir
  IKON["rukun-islam"][0],  # ridha: hati
  # zuhud: harta di tangan kecil, yang di sisi Allah lebih dipercaya
  '<g transform="translate(0 -34)">' + sinarbulat(20, 62, 92) + f'<polygon class="denyut" points="{bintang8(150, 150, 50)}" fill="#F6D48A" stroke="#FFF3D0" stroke-width="3"/></g><g opacity=".75"><ellipse cx="150" cy="248" rx="30" ry="9" fill="#B98228"/><ellipse cx="150" cy="240" rx="30" ry="9" fill="#D9A63E"/><ellipse cx="150" cy="232" rx="30" ry="9" fill="#F2C46D" stroke="#B98228" stroke-width="3"/></g>',
  # tobat: kembali ke pintu-Nya
  '<circle class="api" cx="150" cy="160" r="122" fill="url(#gSinar)"/><path d="M 84 248 V 142 C 84 100 124 86 150 54 C 176 86 216 100 216 142 V 248 Z" fill="#FFF1C9" stroke="#E2B04A" stroke-width="7"/><path d="M 84 248 V 142 C 84 122 94 110 108 98 V 236 Z" fill="#7A4A26" stroke="#E2B04A" stroke-width="4"/><path d="M 216 248 V 142 C 216 122 206 110 192 98 V 236 Z" fill="#7A4A26" stroke="#E2B04A" stroke-width="4"/><path class="denyut" d="M 150 118 C 166 142 164 172 150 176 C 136 172 134 142 150 118 Z" fill="#F2C46D"/><path d="M 128 248 L 140 200 H 160 L 172 248 Z" fill="#E2B04A" opacity=".6"/>',
]

def kata(ws, kelas):
    return " ".join(f'<span class="k {kelas}" data-a="{w[1]:.3f}" data-z="{w[2]:.3f}">{E(w[0])}</span>' for w in ws)

def layar(teks):
    kal = [[]]
    for k in teks:
        kal[-1].append(k)
        if k[0][-1] in ".?": kal.append([])
    out = []
    for k in filter(None, kal):
        if out and len(out[-1]) + len(k) <= 20: out[-1] += k
        else: out.append(list(k))
    return out

def saat(ws, kunci):
    awal, _, ke = kunci.partition("@")
    return ([w for w in ws if w[0].lower().startswith(awal)] or ws)[int(ke or 0)][1]

def daftar(a):
    d, ws = a.get("daftar"), a["teks"]
    if d:
        n0 = 1 if d.get("nomor") is True else d.get("nomor") or 0; m = [saat(ws, b[2]) for b in d["baris"]] + [a["selesai"]]
        return f'<div class="dj">{E(d["judul"])}</div><div class="df{" dua" if len(d["baris"]) > 5 else ""}">' + "".join(f'<div class="br" data-a="{m[i]:.3f}" data-z="{m[i+1]:.3f}">' + (f"<em>{n0+i}</em>" if n0 else "") + f'<span>{E(b[0])}</span><small>{E(b[1])}</small></div>' for i, b in enumerate(d["baris"])) + "</div>"
    if a.get("gambar") == "butuh":
        o = '<div class="dj">KEBUTUHAN: 10</div><div class="df">'
        for n, isi, k, ket in (("Fakir", 4, "empat", "kurang dari separuh"), ("Miskin", 5, "lima", "separuh"), ("Miskin", 9, "sembilan", "lebih, belum cukup")):
            m = saat(ws, k); o += f'<div class="bt2" data-a="{m:.3f}"><div class="bk"><span>{n}: {isi}</span><small>{ket}</small></div><div class="sel">' + "".join(f'<i class="{"ya" if j < isi else ""}" style="--w:{"#B9643C" if n == "Fakir" else "#E2B04A"}"><b></b></i>' for j in range(10)) + "</div></div>"
        return o + "</div>"
    return ""
def kolom(a):
    return '<div class="kol">' + "".join(f'<div class="kl2 w{i+1}" data-a="{m:.3f}"><small>{E(s)}</small><b>{E(u)}</b><span>{E(v)}</span></div>' for i, (m, s, u, v) in enumerate(a["kolom"])) + "</div>" if a.get("kolom") else ""
penuh = lambda a: bool((a.get("pengantar") and len(a["arab"]) + len(a["teks"]) > 28) or a.get("daftar") or a.get("gambar") == "butuh")

def buat(ID, nama=None):
    D = json.loads((ROOT / f"src/reel/{ID}.json").read_text("utf-8")); ASLI = ID; ID = D.get("sumber", ID); seri = "sumber" in D; T = D["durasi"]; A = D["adegan"]
    acak = random.Random(7)
    dir_ = ROOT / "hyperframes" / ASLI; aset = dir_ / "assets"; shutil.rmtree(aset, ignore_errors=True); (aset / "fonts").mkdir(parents=True)
    for f in ("amiri-arabic-400-normal", "amiri-arabic-700-normal", "amiri-latin-400-normal", "amiri-latin-700-normal", "lora-latin-400-normal", "lora-latin-700-normal", "lora-latin-400-italic"): shutil.copy(ROOT / f"public/fonts/{f}.woff2", aset / "fonts")
    shutil.copy(ROOT / "public/brand/logo-santri-langit-2.jpg", aset / "logo.jpg"); shutil.copy(ROOT / f"public/narasi/reel-syarah/{ASLI}.mp3", aset / "suara.mp3"); shutil.copy(GSAP, aset)
    # langit
    bint = "".join(f'<circle class="bt" cx="{acak.randint(20, 1060)}" cy="{acak.randint(20, 1380)}" r="{acak.choice([1.6, 2, 2.4, 3.4])}" fill="#FFF3D0" opacity="{acak.uniform(.25, .8):.2f}"/>' for _ in range(90))
    debu = "".join(f'<circle class="db" cx="{acak.randint(40, 1040)}" cy="{acak.randint(900, 1650)}" r="{acak.choice([2.5, 3.5, 4.5])}" fill="#F2C46D" opacity="0"/>' for _ in range(22))
    def ombak(id_, y, amp, lam, warna):
        n = math.ceil((1080 + 80) / lam) + 3
        d = f"M {-lam} {y}" + "".join(f" q {lam/4} {-amp} {lam/2} 0 q {lam/4} {amp} {lam/2} 0" for _ in range(n + 1)) + f" V 2300 H {-lam} Z"
        return f'<path id="{id_}" class="ombak" data-lam="{lam}" d="{d}" fill="{warna}"/>'
    kilau = "".join(f'<rect class="kl" x="{850 + acak.randint(-90, 60)}" y="{1728 + i * 20}" width="{acak.randint(50, 130)}" height="4" rx="2" fill="#F4E6B8" opacity=".25"/>' for i in range(8))
    adegan = []; judul = []; lalu = -1
    for i, a in enumerate(A):
        L = a["selesai"] - a["mulai"]; kls = f'id="a{i}" class="clip adegan" data-start="{a["mulai"]:.3f}" data-duration="{L:.3f}" data-track-index="1"'; pn = penuh(a)
        if a["jenis"] == "hook":
            isi = '<div class="hook">' + "".join(f'<div class="baris-hook" data-a="{k[0][1]:.3f}">' + " ".join(f'<span class="topeng"><span class="h{" emas" if w[0] in TEKAN[ID] else ""}" data-a="{w[1]:.3f}">{E(w[0])}</span></span>' for w in k) + "</div>" for k in a["kalimat"]) + "</div>"
        elif a["jenis"] == "bagian":
            isi = f'<div class="hook buka"><div class="bk1">BAGIAN {D["episode"]}{" · " + E(D["awalan"].strip().upper()) if D.get("awalan") else ""}</div><div class="bk2">{E(D["judul"])}</div></div>'
        elif a["jenis"] == "penutup":
            isi = '<div class="tutup"><div class="tt">' + "<br>".join(" ".join(f'<span class="topeng"><span class="h" data-a="{w[1]:.3f}">{E(w[0])}</span></span>' for w in k) for k in a["teks"]) + f'</div><div class="lanjut"><b>{E(D["bersambung"][0]) if seri else "EPISODE BERIKUTNYA"}</b><span>{E(D["bersambung"][1] if seri else D["lanjut"])}</span></div><div class="sumber"><b>SUMBER</b>Safinatun Najah, Syekh Salim bin Sumair al-Hadhrami<br>Kasyifatus Saja, Syekh Muhammad Nawawi al-Bantani</div></div>'
        else:
            matan = a["jenis"] == "matan"
            if matan:
                n = len(a["arab"]); fs = (50 if n > 18 else 60 if pn else 88) if a.get("pengantar") else 78 if n > 8 else 86 if n > 4 else 112
                dalam = f'<div class="label">{E(a.get("label") or "MATAN SAFINATUN NAJAH")}</div>' + (f'<div class="antar">{kata(a["pengantar"], "id")}</div>' if a.get("pengantar") else "") + f'<div class="arab" style="font-size:{fs}px">{kata(a["arab"], "ar")}</div><div class="arti"{' style="font-size:36px;margin-top:10px;padding:14px 24px"' if len(a["teks"]) > 30 else ' style="font-size:40px;margin-top:12px;padding:16px 24px"' if pn else ""}>{kata(a["teks"], "id")}</div>' + (f'<div class="antar rw">{kata(a["teks2"], "id")}</div>' if a.get("teks2") else "")
            else:
                ly = layar(a["teks"]); besar = 46 if max(map(len, ly)) > 18 else 50
                dalam = f'<div class="label">{E(a["label"]) if ID == "pembuka" else "PENJELASAN SYEKH NAWAWI · HLM. " + a["hlm"]}</div>' + (f'<div class="kutip" style="font-size:{40 if len(a["kutip"]) > 90 else 48}px">{E(a["kutip"])}</div>' if a["kutip"] else "") + f'<div class="tumpuk" style="font-size:{besar}px">' + "".join(f'<div class="ly" data-a="{l[0][1]:.3f}">{kata(l, "id")}</div>' for l in ly) + "</div>" + daftar(a) + kolom(a)
            sudut = "".join(f'<svg class="sudut u{q}" width="64" height="64" viewBox="0 0 64 64"><path d="M 6 58 L 6 26 L 16 16 L 26 6 L 58 6" fill="none" stroke="#D9A63E" stroke-width="4" stroke-linecap="round"/><polygon points="{bintang8(15, 15, 7)}" fill="#D9A63E"/></svg>' for q in range(4))
            isi = f'<div class="kartu{" penuh" if pn else ""}">{sudut}{dalam}</div>'
        adegan.append(f"<div {kls}>{isi}</div>")
        r = a["rukun"]
        if a["jenis"] in ("matan", "syarah") and r != lalu:
            z = next((b["mulai"] for b in A[i:] if b["rukun"] != r or b["jenis"] == "penutup"), T)
            teks = f'<i>{r}</i>{E(NAMA[ID][r-1])}' if r else E({"rukun-islam": "Lima Rukun Islam", "rukun-iman": "Enam Rukun Iman", "pembuka": "Safinatun Najah & Syarahnya", "kalimat-tauhid": "Makna Laa Ilaaha Illallah"}[ID] if seri else D["judul"])
            judul.append(f'<div id="j{r}" class="clip judul" data-start="{a["mulai"]:.3f}" data-duration="{z - a["mulai"]:.3f}" data-track-index="2"><div class="jt">{teks}</div></div>'); lalu = r
    bab = []
    for a in A:
        if a["rukun"] and (not bab or bab[-1][0] != a["rukun"]): bab.append([a["rukun"], a["mulai"]])
    pj = []
    for a in A:
        if penuh(a):
            if pj and abs(pj[-1][1] - a["mulai"]) < .01: pj[-1][1] = a["selesai"]
            else: pj.append([a["mulai"], a["selesai"]])
    ikon = "".join(f'<svg class="ikon" id="i{n+1}" viewBox="0 0 300 300" width="250" height="250">{x}</svg>' for n, x in enumerate(IKON[ID]))
    data = {"penuh": pj, "buka": A[0]["jenis"] == "bagian", "hadis": next((a["arab"][0][1] for a in A if a.get("pengantar")), 0), "T": T, "jenis": ID, "fokus": [f for a in A for f in a.get("fokus", [])], "bab": bab, "t1": A[1]["mulai"], "akhir": A[-1]["mulai"], "kini": [[a["mulai"], a["selesai"], a["jenis"]] for a in A]}
    H = f'''<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=1080, height=1920"><title>{E(D["judul"])}</title>
<script src="assets/gsap.min.js"></script><style>
@font-face{{font-family:Amiri;src:url(assets/fonts/amiri-arabic-400-normal.woff2);font-weight:400;unicode-range:{AR}}}@font-face{{font-family:Amiri;src:url(assets/fonts/amiri-arabic-700-normal.woff2);font-weight:700;unicode-range:{AR}}}@font-face{{font-family:Amiri;src:url(assets/fonts/amiri-latin-400-normal.woff2);font-weight:400;unicode-range:U+0000-00FF,U+2000-206F}}@font-face{{font-family:Amiri;src:url(assets/fonts/amiri-latin-700-normal.woff2);font-weight:700;unicode-range:U+0000-00FF,U+2000-206F}}
@font-face{{font-family:Lora;src:url(assets/fonts/lora-latin-400-normal.woff2);font-weight:400}}@font-face{{font-family:Lora;src:url(assets/fonts/lora-latin-700-normal.woff2);font-weight:700}}@font-face{{font-family:Lora;src:url(assets/fonts/lora-latin-400-italic.woff2);font-weight:400;font-style:italic}}
*{{box-sizing:border-box;margin:0}}body{{background:#0B1029}}
#root{{position:relative;width:1080px;height:1920px;overflow:hidden;background:linear-gradient(#0B1130,#1C2350 58%,#3A3266 88%);font-family:Lora;font-weight:700;color:#FBF3E2}}
#dunia,.adegan{{position:absolute;inset:0}}#dunia svg.penuh{{position:absolute;left:0;top:0}}
#kepala{{position:absolute;top:222px;left:70px;right:70px;display:flex;justify-content:space-between;align-items:center;z-index:5}}
#kepala .pil{{background:#5B2C3E;border-radius:99px;padding:9px 24px;font-size:25px;letter-spacing:2px}}#kepala .mrk{{display:flex;align-items:center;gap:10px;font:italic 400 28px Lora;color:#fff}}#kepala img{{width:46px;height:46px;border-radius:50%;border:2px solid #ffffffaa}}
#wadah{{position:absolute;left:90px;top:470px;width:900px;height:470px;z-index:2}}#panggung{{font-family:Lora;font-weight:700}}
#medali{{position:absolute;left:700px;top:480px;width:300px;height:300px;z-index:2;opacity:0}}#medali .cincin{{position:absolute;inset:0}}.ikon{{position:absolute;left:25px;top:25px;opacity:0}}
.judul{{position:absolute;top:800px;left:70px;right:70px;height:80px;overflow:hidden;text-align:center;font-size:50px;line-height:76px;z-index:3}}.judul i{{font-style:normal;display:inline-block;width:60px;height:60px;line-height:58px;border-radius:50%;background:#E2B04A;color:#2A1C0C;font-size:36px;margin-right:18px;vertical-align:4px}}
.adegan{{z-index:4;perspective:1600px}}
.kartu{{position:absolute;left:70px;right:70px;top:905px;background:#FCF5E4;color:#3B2A1A;border-radius:34px;padding:34px 48px 40px;text-align:center;box-shadow:0 22px 60px #05081c99;transform-origin:50% 100%}}
.sudut{{position:absolute}}.u0{{left:10px;top:10px}}.u1{{right:10px;top:10px;rotate:90deg}}.u2{{right:10px;bottom:10px;rotate:180deg}}.u3{{left:10px;bottom:10px;rotate:270deg}}
.label{{font-size:25px;letter-spacing:3px;color:#7A5A3A}}.arab,.kutip{{font-family:Amiri;direction:rtl;text-wrap:balance;line-height:1.7}}.arab{{margin-top:18px}}.kutip{{color:#2F5D3A;margin-top:6px}}
.arti{{margin-top:18px;background:#F6E3B8;border-radius:20px;padding:20px 28px;font-size:46px;line-height:1.36}}.tumpuk{{display:grid;margin-top:12px;line-height:1.35;align-items:center}}.ly{{grid-area:1/1}}
.k{{display:inline-block}}.ar{{color:#2F5D3A}}
.hook{{position:absolute;left:70px;right:70px;top:1010px;height:360px;text-align:center;font-size:76px;line-height:1.25}}.baris-hook{{position:absolute;inset:0}}.topeng{{display:inline-block;overflow:hidden;padding:0 3px 10px;margin-bottom:-10px;vertical-align:top}}.h{{display:inline-block}}.emas{{color:#F6CF7F}}
.buka .bk1{{font-size:38px;letter-spacing:10px;color:#F2C46D}}.buka .bk2{{font-size:136px;line-height:1.15}}
.antar{{font-size:42px;line-height:1.36;margin-top:10px}}.rw{{font-size:36px;margin-top:16px;color:#7A5A3A}}
.penuh{{top:565px;padding:30px 46px 34px}}.penuh .tumpuk{{min-height:180px;font-size:44px!important;margin-top:8px}}.dj{{font-size:26px;letter-spacing:3px;color:#7A5A3A;margin:14px 0 10px;text-align:left}}.df{{display:flex;flex-direction:column;gap:10px}}.df.dua{{display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(3,auto)}}
.br{{display:flex;align-items:center;gap:20px;background:#F8EBCB;border-radius:18px;padding:6px 22px;font-size:37px;text-align:left;box-shadow:inset 0 0 0 0 #D9A63E}}.br em{{font-style:normal;width:46px;height:46px;line-height:44px;border-radius:50%;background:#D9A63E;color:#fff;text-align:center;font-size:30px;flex-shrink:0}}.br span{{flex:1;white-space:nowrap}}.br small{{font-size:34px;color:#2F5D3A;text-align:right}}
.bt2{{margin-bottom:12px}}.bk{{display:flex;justify-content:space-between;align-items:baseline;font-size:42px}}.bk small{{font-size:32px;color:#7A5A3A}}.sel{{display:flex;gap:8px;margin-top:8px}}.sel i{{flex:1;height:46px;border:3px solid #B79A72;border-radius:11px;overflow:hidden}}.sel i:nth-child(5){{margin-right:14px}}.sel b{{display:block;height:100%;background:var(--w);transform-origin:0 100%}}.sel i:not(.ya) b{{display:none}}
.kol{{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:22px}}.kl2{{border-radius:22px;padding:18px 14px 22px;color:#FFF3D6}}.w1{{background:#2F6B42}}.w2{{background:#7A2F42}}.kl2 small{{display:block;font-size:28px;color:#F2D48C}}.kl2 b{{display:block;font-size:52px;line-height:1.3}}.kl2 span{{display:block;font-size:31px;font-weight:400;line-height:1.3}}
.tutup{{position:absolute;left:70px;right:70px;top:870px;text-align:center}}.tt{{font-size:64px;line-height:1.3}}.lanjut{{display:inline-block;margin-top:38px;border:3px solid #F2C46D;border-radius:24px;padding:18px 44px 22px;background:#0b103088}}.lanjut b,.sumber b{{display:block;font-size:25px;letter-spacing:4px;color:#F2C46D}}.lanjut span{{font-size:48px}}.sumber{{margin-top:26px;font-weight:400;font-size:30px;line-height:1.42}}
</style></head><body>
<div id="root" data-composition-id="{ASLI}" data-start="0" data-width="1080" data-height="1920" data-fps="30" data-duration="{T:.3f}">
<div id="dunia"><svg class="penuh" width="1080" height="1920" viewBox="0 0 1080 1920" style="overflow:visible"><defs>
<radialGradient id="gSinar"><stop offset="0" stop-color="#FFE7A8" stop-opacity=".85"/><stop offset=".45" stop-color="#F2C46D" stop-opacity=".3"/><stop offset="1" stop-color="#F2C46D" stop-opacity="0"/></radialGradient>
<radialGradient id="gBulan"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".5"/><stop offset="1" stop-color="#FFF6D8" stop-opacity="0"/></radialGradient>
<linearGradient id="gAwan" x1="0" x2="1"><stop offset="0" stop-color="#8B8FC4" stop-opacity="0"/><stop offset=".5" stop-color="#8B8FC4" stop-opacity=".22"/><stop offset="1" stop-color="#8B8FC4" stop-opacity="0"/></linearGradient>
<linearGradient id="gJatuh" x1="0" x2="1"><stop offset="0" stop-color="#FFF6D8" stop-opacity="0"/><stop offset="1" stop-color="#FFF6D8"/></linearGradient></defs>
<g id="bintang">{bint}</g>
<g id="mandala" opacity=".13" fill="none" stroke="#F2C46D" stroke-width="2.5"><polygon points="{bintang8(540, 705, 470, .8)}"/><polygon points="{bintang8(540, 705, 380, .72)}"/><circle cx="540" cy="705" r="500"/></g>
<g id="bulan"><circle cx="880" cy="230" r="170" fill="url(#gBulan)" id="hb"/><path d="M 893 170 A 62 62 0 1 0 938 256 A 50 50 0 1 1 893 170 Z" fill="#F8E9B9"/></g>
<g class="awan"><ellipse cx="260" cy="300" rx="330" ry="26" fill="url(#gAwan)"/><ellipse cx="420" cy="330" rx="260" ry="18" fill="url(#gAwan)"/></g><g class="awan"><ellipse cx="820" cy="1390" rx="420" ry="30" fill="url(#gAwan)"/><ellipse cx="200" cy="1560" rx="380" ry="24" fill="url(#gAwan)"/></g>
{"".join(f'<rect class="jatuh" x="0" y="0" width="190" height="4" rx="2" fill="url(#gJatuh)" opacity="0"/>' for _ in range(6))}
{ombak("o1", 1700, 22, 360, "#22305F")}{kilau}
<g id="kapal"><g id="goyang"><circle id="lampu" cx="70" cy="-40" r="90" fill="url(#gSinar)"/><path d="M 0 -6 L 0 -236" stroke="#C9B38A" stroke-width="6"/><path class="layar" d="M 6 -226 C 60 -170 104 -90 108 -22 L 6 -22 Z" fill="#FBF3E2"/><path class="layar" d="M -6 -200 C -50 -150 -86 -80 -90 -26 L -6 -26 Z" fill="#E6D8B8"/><path id="panji" d="M 0 -236 C 14 -250 26 -238 44 -248 L 44 -228 C 26 -218 14 -230 0 -216 Z" fill="#F2C46D"/><path d="M -124 0 L 126 0 C 116 30 98 46 84 48 L -88 48 C -104 40 -118 22 -124 0 Z" fill="#7A5A3A"/><path d="M -124 0 L 126 0 L 122 12 L -120 12 Z" fill="#A67F55"/><circle cx="70" cy="-34" r="9" fill="#FFE9B0"/><path d="M 70 -25 L 70 0" stroke="#C9B38A" stroke-width="4"/></g></g>
{ombak("o2", 1758, 26, 300, "#172350")}{ombak("o3", 1822, 24, 420, "#0E1738")}{debu}</svg></div>
<div id="kepala"><div class="pil">{E(D["kepala"]) if seri else "SAFINATUN NAJAH · EPISODE " + str(D["episode"])}</div><div class="mrk"><img src="assets/logo.jpg" alt="">santri_langit.id</div></div>
<div id="wadah">{ {"rukun-islam": bangunan, "rukun-iman": rasi, "pembuka": kitab, "kalimat-tauhid": lentera}[ID]() }</div>
<div id="medali"><svg class="cincin" viewBox="0 0 300 300"><circle cx="150" cy="150" r="146" fill="#131C44" fill-opacity=".85"/><circle id="lingkar" cx="150" cy="150" r="144" fill="none" stroke="#E2B04A" stroke-width="5" stroke-dasharray="905" transform="rotate(-90 150 150)"/></svg>{ikon}</div>
{"".join(judul)}
{"".join(adegan)}
<audio id="suara" src="assets/suara.mp3" data-start="0" data-duration="{T:.3f}" data-track-index="9" data-volume="1"></audio>
</div><script>const D={json.dumps(data)};
{GERAK}
window.__timelines=window.__timelines||{{}};window.__timelines[{json.dumps(ASLI)}]=tl;</script></body></html>'''
    if D.get("lebar"): H = lebar(H, A)
    (dir_ / "index.html").write_text(H, "utf-8"); (dir_ / "meta.json").write_text(json.dumps({"id": ASLI, "name": D["judul"]}))
    print(ASLI, T)

def lebar(H, A):
    """Ubah tata letak 9:16 menjadi 16:9 (YouTube): panggung di kiri, kartu di kanan, laut di bawah."""
    def g(a, b, n=1):
        nonlocal H
        assert H.count(a) >= 1, a; H = H.replace(a, b)
    g("width=1080, height=1920", "width=1920, height=1080"); g('data-width="1080" data-height="1920"', 'data-width="1920" data-height="1080"')
    g("width:1080px;height:1920px;overflow:hidden", "width:1920px;height:1080px;overflow:hidden")
    g('<svg class="penuh" width="1080" height="1920" viewBox="0 0 1080 1920"', '<svg class="penuh" width="1920" height="1080" viewBox="0 0 1920 1080"')
    r = random.Random(5)
    H = re.sub(r'<g id="bintang">.*?</g>', '<g id="bintang">' + "".join(f'<circle class="bt" cx="{r.randint(20, 1900)}" cy="{r.randint(16, 800)}" r="{r.choice([1.6, 2, 2.4, 3.2])}" fill="#FFF3D0" opacity="{r.uniform(.25, .8):.2f}"/>' for _ in range(110)) + "</g>", H, flags=re.S)
    H = re.sub(r'<g id="mandala".*?</g>', f'<g id="mandala" opacity=".12" fill="none" stroke="#F2C46D" stroke-width="2.5"><polygon points="{bintang8(500, 450, 420, .8)}"/><polygon points="{bintang8(500, 450, 340, .72)}"/><circle cx="500" cy="450" r="446"/></g>', H, flags=re.S)
    H = H.replace('"540 705"', '"500 450"')
    g('hidup("#bulan",{y:-160},{y:-148},9)', 'hidup("#bulan",{x:40,y:-70},{x:40,y:-58},9)')
    H = re.sub(r'<ellipse cx="820" cy="1390".*?/>', '<ellipse cx="1500" cy="560" rx="460" ry="28" fill="url(#gAwan)"/>', H); H = re.sub(r'<ellipse cx="200" cy="1560".*?/>', '<ellipse cx="300" cy="800" rx="420" ry="22" fill="url(#gAwan)"/>', H)
    def ombak(m):
        lam, y, amp = int(m[2]), int(m[3]), int(m[4]); n = math.ceil(2000 / lam) + 4
        return f'{m[1]}data-lam="{lam}" d="M {-lam} {y - 790}' + "".join(f" q {lam/4} {-amp} {lam/2} 0 q {lam/4} {amp} {lam/2} 0" for _ in range(n)) + f" V 1500 H {-lam} Z\""
    H = re.sub(r'(<path id="o\d" class="ombak" )data-lam="(\d+)" d="M -\d+ (\d+) q [\d.]+ -(\d+)[^"]*"', ombak, H)
    H = re.sub(r'(<rect class="kl" x=")(\d+)(" y=")(\d+)', lambda m: m[1] + str(int(m[2]) + 800) + m[3] + str(int(m[4]) - 790), H)
    H = re.sub(r'(<circle class="db" cx=")(\d+)(" cy=")(\d+)', lambda m: m[1] + str(int(m[2]) * 16 // 9) + m[3] + str(int(m[4]) - 700), H)
    g('"#kapal",{x:170,y:1728},{x:850,', '"#kapal",{x:180,y:930,scale:.55,svgOrigin:"0 0"},{x:1700,scale:.55,svgOrigin:"0 0",')
    # panggung kiri
    g('tl.to("#wadah",{scale:.68,y:-66,duration:.95,ease:"power3.inOut"},D.t1-.25);', 'tl.to("#wadah",{scale:.94,duration:.95,ease:"power3.inOut"},D.t1-.25);')
    g('tl.to("#wadah",{x:0,y:-50,scale:.78,duration:1.1,ease:"power3.inOut"},p-.3);', 'tl.to("#wadah",{scale:1.03,duration:1.1,ease:"power3.inOut"},p-.3);')
    g("D.penuh.forEach(", "[].forEach(")
    # judul per adegan, di bawah kitab
    J = []
    for a in A:
        if a.get("judul") and J and J[-1][2] == a["judul"]: J[-1][1] = a["selesai"]
        elif a.get("judul"): J.append([a["mulai"], a["selesai"], a["judul"]])
    H = re.sub(r'<div id="j0" class="clip judul".*?</div></div>', "".join(f'<div id="j{i}" class="clip judul" data-start="{m:.3f}" data-duration="{z - m:.3f}" data-track-index="2"><div class="jt">{E(s)}</div></div>' for i, (m, z, s) in enumerate(J)), H, flags=re.S)
    g("</style>", """#kepala{top:44px}#wadah{left:50px;top:200px}.judul{left:50px;right:auto;width:900px;top:712px;font-size:48px}
.kartu,.penuh:not(svg){left:990px;right:70px;top:120px;bottom:200px;height:fit-content;margin:auto 0;padding:32px 46px 38px}.hook{left:990px;right:70px;top:290px;height:460px;font-size:74px;text-align:left}
.tutup{left:990px;right:70px;top:200px}.tumpuk{font-size:42px!important}.penuh .tumpuk{min-height:120px}.df.dua{grid-template-rows:repeat(3,auto)}.df.dua:has(.br:nth-child(7)){grid-template-rows:repeat(4,auto)}.br{font-size:34px}.br small{font-size:28px;font-weight:400;color:#7A5A3A}
.sumber{font-size:28px}</style>""")
    return H

GERAK = r'''
const T=D.T, tl=gsap.timeline({paused:true,defaults:{ease:"sine.inOut"}}), q=s=>gsap.utils.toArray(s), rnd=(()=>{let s=11;return()=>(s=(s*16807)%2147483647)/2147483647})();
const hidup=(t,dari,ke,lama,mulai=0,ease="sine.inOut")=>tl.fromTo(t,dari,{...ke,duration:lama,ease,repeat:Math.ceil((T-mulai)/lama),yoyo:true},mulai);
const putar=(t,dari,ke,lama,mulai=0)=>tl.fromTo(t,dari,{...ke,duration:lama,ease:"none",repeat:Math.ceil((T-mulai)/lama)},mulai);
// dunia: langit, laut, kapal
hidup("#dunia",{scale:1.02,x:-6,y:0},{scale:1.07,x:8,y:-10,transformOrigin:"50% 60%"},17);
q(".bt").forEach((b,i)=>{if(i%2)hidup(b,{opacity:.15},{opacity:.95},1.4+rnd()*2.4)});
tl.fromTo("#mandala",{rotation:0,svgOrigin:"540 705"},{rotation:T*1.6,svgOrigin:"540 705",duration:T,ease:"none"},0);
hidup("#bulan",{y:-160},{y:-148},9);hidup("#hb",{scale:.92,transformOrigin:"50% 50%"},{scale:1.12},3.6);
q(".awan").forEach((a,i)=>tl.fromTo(a,{x:i?120:-160},{x:i?-260:240,duration:T,ease:"none"},0));
[["#o1",15],["#o2",9],["#o3",7]].forEach(([o,l],i)=>{const lam=+document.querySelector(o).dataset.lam;putar(o,{x:0},{x:-lam},l);hidup(o,{y:0},{y:i%2?12:-10},3.1+i*.7)});
q(".kl").forEach(k=>hidup(k,{opacity:.05,scaleX:.5,transformOrigin:"50% 50%"},{opacity:.4,scaleX:1.15},1+rnd()*1.3));
tl.fromTo("#kapal",{x:170,y:1728},{x:850,duration:T,ease:"none"},0);
hidup("#goyang",{rotation:-3.2,y:-5,svgOrigin:"0 20"},{rotation:3.4,y:7,svgOrigin:"0 20"},2.3);
hidup(".layar",{scaleX:.93,svgOrigin:"0 0"},{scaleX:1.05,svgOrigin:"0 0"},1.9);hidup("#panji",{skewY:-9,scaleX:.88,svgOrigin:"0 -232"},{skewY:9,scaleX:1.1,svgOrigin:"0 -232"},.55);hidup("#lampu",{opacity:.55},{opacity:1},.8);
q(".db").forEach(d=>{const l=6+rnd()*5,m=rnd()*6,n=Math.ceil((T-m)/l);tl.fromTo(d,{y:0},{y:-520-rnd()*300,duration:l,ease:"none",repeat:n},m);hidup(d,{x:-18},{x:22},1.7+rnd());tl.fromTo(d,{opacity:0},{keyframes:[{opacity:.75,duration:l*.3},{opacity:.4,duration:l*.4},{opacity:0,duration:l*.3}],repeat:n},m)});
q(".jatuh").forEach((j,i)=>{const m=3+i*(T-6)/6+rnd()*3,x=80+rnd()*420,y=60+rnd()*220;tl.fromTo(j,{x,y,rotation:24,opacity:0},{x:x+520,y:y+232,duration:.95,ease:"power1.in"},m).to(j,{opacity:.95,duration:.25},m).to(j,{opacity:0,duration:.35},m+.6)});
// panggung: pembuka
const N=q(".tiang").length, iman=D.jenis==="rukun-iman", id=i=>"#n"+(i+1);
if(iman){tl.fromTo("#atap",{scale:.7,opacity:1,svgOrigin:"450 372"},{scale:1,opacity:1,duration:.9,ease:"back.out(1.6)"},0);
 q(".tiang").forEach((t,i)=>{const m=.05+i*.28;tl.fromTo(t,{scale:0,opacity:0,transformOrigin:"50% 40%"},{scale:1,opacity:1,duration:.8,ease:"back.out(1.9)"},m);tl.to("#g"+(i+1),{strokeDashoffset:0,duration:.6,ease:"power2.out"},m-.1);hidup("#n"+(i+1)+" polygon",{rotation:-5,transformOrigin:"50% 50%"},{rotation:6},2+i*.23)});
 hidup("#atap circle:first-child",{scale:.85,transformOrigin:"50% 50%"},{scale:1.2},2.4)}
else{tl.fromTo(".alas",{y:26,opacity:1},{y:0,opacity:1,duration:.6,ease:"power3.out"},0);
 q(".tiang").forEach((t,i)=>tl.fromTo(t,{y:190,opacity:0},{y:0,opacity:1,duration:.85,ease:"back.out(1.25)"},.02+i*.24));
 tl.fromTo("#atap",{y:-36,opacity:1},{y:-28,opacity:1,duration:1.3,ease:"sine.out"},0).to("#atap",{y:0,duration:.55,ease:"bounce.out"},1.75)}
if(!D.buka)tl.to("#wadah",{scale:1.03,duration:D.t1-2.6,transformOrigin:"50% 50%",ease:"sine.inOut"},2.4);
// kecil ke atas
tl.to("#wadah",{scale:.68,y:-66,duration:.95,ease:"power3.inOut"},D.t1-.25);
if(D.buka){const r=D.bab.length?D.bab[0][0]:0,m=iman?1.9:1.15;if(r)for(let i=0;i<N;i++)if(i!==r-1){tl.to(id(i),{opacity:i<r-1?.62:0,duration:.6},m);if(iman)tl.to("#g"+(i+1),{opacity:i<r-1?.62:.05,duration:.6},m)}
 if(r)tl.to("#s"+r,{opacity:1,duration:.6},m);tl.to("#t"+r,{y:-22,duration:.3,ease:"power2.out"},m).to("#t"+r,{y:0,duration:.6,ease:"bounce.out"},m+.3);
 tl.fromTo(".bk1",{opacity:0,y:30,letterSpacing:"26px"},{opacity:1,y:0,letterSpacing:"10px",duration:.8,ease:"power3.out"},.1);tl.fromTo(".bk2",{opacity:0,y:70,scale:.86},{opacity:1,y:0,scale:1,duration:.8,ease:"back.out(1.7)"},.95);tl.to(".buka",{y:-50,opacity:0,duration:.3,ease:"power2.in"},D.t1-.32)}
const redup=(i,o,m)=>{tl.to(id(i),{opacity:o,duration:.6},m);if(iman)tl.to("#g"+(i+1),{opacity:Math.max(o,.05),duration:.6},m)};
// bab pertama langsung dibuka kartu penuh: medali menunggu kartu itu selesai
const tunda=m=>D.penuh.find(p=>Math.abs(p[0]-m)<1&&p[1]<D.akhir-.6);
D.bab.forEach(([r,m0],b)=>{const m=b||!D.buka?m0:D.t1;
 if(!b){tl.to("#wadah",{scale:.6,x:-172,y:-76,duration:.9,ease:"power3.inOut"},m-.3);for(let i=0;i<N;i++)if(i!==r-1&&!D.buka)redup(i,0,m-.2);
  const p=tunda(m);tl.fromTo("#medali",{opacity:0,scale:.3,rotation:-40},{opacity:1,scale:1,rotation:0,duration:.95,ease:"back.out(1.5)"},p?p[1]-.1:m-.05)}
 else{redup(r-2,.62,m-.2);redup(r-1,1,m);tl.to("#s"+(r-1),{opacity:0,duration:.5},m-.2);
  tl.to("#medali",{rotationY:90,duration:.24,ease:"power2.in"},m-.24).set("#medali",{rotationY:-90},m).to("#medali",{rotationY:0,duration:.6,ease:"back.out(1.6)"},m+.001);
  tl.set("#i"+(r-1),{opacity:0},m)}
 tl.set("#i"+r,{opacity:1},m);
 tl.fromTo("#lingkar",{strokeDashoffset:905},{strokeDashoffset:0,duration:1.5,ease:"power2.out",immediateRender:false},m);
 tl.to("#s"+r,{opacity:.9,duration:.7},m);
 tl.to("#t"+r,{y:iman?-10:-16,duration:.28,ease:"power2.out"},m+.02).to("#t"+r,{y:0,duration:.6,ease:"bounce.out"},m+.3);
 tl.fromTo("#i"+r,{scale:.8},{scale:1,duration:.8,ease:"back.out(2)",immediateRender:false},m);
});
hidup("#medali svg.cincin",{scale:1},{scale:1.025},2.2);
// adegan daftar: panggung menyingkir, judul naik, kartu penuh
D.penuh.forEach(pp=>{const [m,z]=pp;tl.to("#wadah,#medali",{opacity:0,duration:.35,ease:"power2.in"},m-.3).to(z>D.akhir-.6||!D.bab.length||tunda(D.buka?D.t1:D.bab[0][1])===pp?"#wadah":"#wadah,#medali",{opacity:1,duration:.5},z-.1);
 q(".judul").forEach(j=>{const a=+j.dataset.start,b=a+ +j.dataset.duration;if(a<z&&b>m)tl.to(j,{y:-322,duration:.6,ease:"power3.inOut"},m-.3).to(j,{y:0,duration:.6,ease:"power3.inOut"},z-.35)})});
q(".br").forEach(b=>{const a=+b.dataset.a,z=+b.dataset.z;tl.fromTo(b,{opacity:.25,x:-26,scale:.985},{opacity:1,x:0,scale:1,backgroundColor:"#F6DB98",boxShadow:"inset 0 0 0 4px #D9A63E",duration:.45,ease:"back.out(1.7)"},a-.12);tl.to(b,{backgroundColor:"#F8EBCB",boxShadow:"inset 0 0 0 0px #D9A63E",duration:.4},z-.15)});
q(".bt2").forEach(b=>{const a=+b.dataset.a;tl.fromTo(b,{opacity:.4},{opacity:1,duration:.4},a-.1);tl.fromTo(b.querySelectorAll(".ya b"),{scaleY:0},{scaleY:1,duration:.4,ease:"back.out(1.6)",stagger:.07},a-.05)});
if(D.jenis==="rukun-islam"&&D.hadis){tl.to(".tiang",{y:120,opacity:0,duration:.35,stagger:.04,ease:"power2.in"},D.hadis-2.2).to(".tiang",{y:0,opacity:1,duration:.7,stagger:.36,ease:"back.out(1.3)"},D.hadis);tl.to("#atap",{y:-30,duration:.5},D.hadis-2.1).to("#atap",{y:0,duration:.5,ease:"bounce.out"},D.hadis+2.1)}
// pembuka: kitab yang sedang dibahas menyala, yang lain meredup; kolom perbandingan muncul
D.fokus.forEach(([m,r])=>{for(let i=0;i<N;i++){const y=!r||i===r-1;tl.to(id(i),{opacity:y?1:.3,duration:.5},m-.15);tl.to("#s"+(i+1),{opacity:y?.85:0,duration:.6},m-.15);if(y)tl.to("#t"+(i+1),{y:-16,duration:.28,ease:"power2.out"},m-.05).to("#t"+(i+1),{y:0,duration:.6,ease:"bounce.out"},m+.23)}});
q(".kl2").forEach(k=>tl.fromTo(k,{opacity:0,y:40,scale:.92},{opacity:1,y:0,scale:1,duration:.6,ease:"back.out(1.7)"},+k.dataset.a-.05));
// ikon bergerak
q(".ray").forEach(r=>tl.fromTo(r,{rotation:0,svgOrigin:"150 150"},{rotation:T*7,svgOrigin:"150 150",duration:T,ease:"none"},0));q(".ray2").forEach(r=>tl.fromTo(r,{rotation:0,svgOrigin:"150 150"},{rotation:-T*10,svgOrigin:"150 150",duration:T,ease:"none"},0));
hidup(".denyut",{scale:.95,transformOrigin:"50% 50%"},{scale:1.05},.95);hidup(".api",{scale:.93,opacity:.75,transformOrigin:"50% 60%"},{scale:1.08,opacity:1},.62);hidup(".ayun",{rotation:-7,svgOrigin:"150 70"},{rotation:7,svgOrigin:"150 70"},1.5);
q(".koin").forEach((k,i)=>{const l=1.8;tl.fromTo(k,{y:-130},{y:52,duration:l,ease:"power1.in",repeat:Math.ceil(T/l)},i*.45);tl.fromTo(k,{opacity:0},{keyframes:[{opacity:1,duration:.3},{opacity:1,duration:1.5}],repeat:Math.ceil(T/l)},i*.45)});
q(".kd").forEach((k,i)=>{const l=4.2,m=i*l/6;tl.fromTo(k,{x:-118,opacity:0},{x:118,duration:l,ease:"none",repeat:Math.ceil(T/l)},m);tl.fromTo(k,{y:-30,opacity:0},{keyframes:[{y:8,opacity:1,duration:l/2,ease:"sine.out"},{y:-30,opacity:0,duration:l/2,ease:"sine.in"}],repeat:Math.ceil(T/l)},m)});
q(".kb").forEach((k,i)=>{const l=4.2,m=i*l/5;tl.fromTo(k,{x:118,opacity:0},{x:-118,duration:l,ease:"none",repeat:Math.ceil(T/l)},m);tl.fromTo(k,{opacity:0},{keyframes:[{opacity:.8,duration:l/2},{opacity:0,duration:l/2}],repeat:Math.ceil(T/l)},m)});
const babDari=el=>{const n=+el.closest(".ikon").id.slice(1);return (D.bab.find(b=>b[0]===n)||[0,0])[1]};
q(".baris").forEach((b,i)=>{const L=b.getTotalLength();tl.fromTo(b,{strokeDasharray:L,strokeDashoffset:L},{strokeDashoffset:0,duration:.7,ease:"power1.out"},babDari(b)+.5+(i%6)*.28)});
q(".tulis").forEach((b,i)=>{const m=babDari(b)+.6+i*1.25,L=+b.getAttribute("stroke-dasharray"),y=[116,156,196][i];tl.to(b,{strokeDashoffset:0,duration:1.05},m);tl.fromTo(".pena",{x:84,y},{x:84+L,y,duration:1.05,immediateRender:i===0},m);if(i<2)tl.to(".pena",{x:84,y:[156,196][i],duration:.2},m+1.05)});
q(".jam").forEach(j=>{const m=babDari(j),z=(D.bab.find(b=>b[1]>m)||[0,D.akhir])[1];tl.fromTo(".pasiratas",{scaleY:1,svgOrigin:"150 146"},{scaleY:.2,svgOrigin:"150 146",duration:z-m,ease:"none"},m);tl.fromTo(".pasirbawah",{scaleY:.15,svgOrigin:"150 232"},{scaleY:1.15,svgOrigin:"150 232",duration:z-m,ease:"none"},m);hidup(".alir",{opacity:.6},{opacity:1},.2)});
// judul rukun
q(".judul").forEach(j=>{const m=+j.dataset.start,z=m+ +j.dataset.duration,t=j.firstElementChild;tl.fromTo(t,{y:74,opacity:0},{y:0,opacity:1,duration:.65,ease:"power3.out"},m+.05);tl.to(t,{y:-74,opacity:0,duration:.3,ease:"power2.in"},z-.32)});
// kartu & kata
q(".kartu").forEach(k=>{const a=k.parentElement,m=+a.dataset.start,z=m+ +a.dataset.duration;
 tl.fromTo(k,{y:120,opacity:0,scale:.95,rotationX:-10},{y:0,opacity:1,scale:1,rotationX:0,duration:.8,ease:"expo.out"},m+.02);
 tl.fromTo(k.querySelectorAll(".sudut path"),{strokeDasharray:110,strokeDashoffset:110},{strokeDashoffset:0,duration:.9,ease:"power2.out"},m+.35);tl.fromTo(k.querySelectorAll(".sudut polygon"),{scale:0,transformOrigin:"50% 50%"},{scale:1,duration:.6,ease:"back.out(3)"},m+.6);
 const kt=k.querySelector(".kutip");if(kt)tl.fromTo(kt,{clipPath:"inset(-10% 0% -10% 100%)"},{clipPath:"inset(-10% 0% -10% 0%)",duration:1.5,ease:"power1.inOut"},m+.2);
 const at=k.querySelector(".arti");if(at){const w=+at.querySelector(".k").dataset.a;tl.fromTo(at,{opacity:.35,scale:.97},{opacity:1,scale:1,duration:.5,ease:"back.out(1.8)"},w-.3)}
 tl.to(k,{y:-70,opacity:0,scale:.97,duration:.34,ease:"power2.in"},z-.35);
 const ly=[...k.querySelectorAll(".ly")];ly.forEach((l,i)=>{if(i){const w=+l.dataset.a;tl.to(ly[i-1],{y:-26,opacity:0,duration:.26,ease:"power2.in"},w-.42);tl.fromTo(l,{y:30,opacity:0},{y:0,opacity:1,duration:.4,ease:"power3.out"},w-.16)}})});
q(".id").forEach(w=>tl.fromTo(w,{opacity:.2,y:5},{opacity:1,y:0,duration:.32,ease:"power2.out"},+w.dataset.a-.1));
q(".ar").forEach(w=>{const a=+w.dataset.a,z=+w.dataset.z;tl.fromTo(w,{opacity:.22,scale:1},{opacity:1,scale:1.06,color:"#C07F12",duration:.3,ease:"power2.out"},a-.1);tl.to(w,{scale:1,color:"#2F5D3A",duration:.45},Math.max(z-.05,a+.25))});
// kalimat besar: tiap kata naik saat diucapkan
q(".h").forEach(w=>tl.fromTo(w,{yPercent:110,opacity:0},{yPercent:0,opacity:1,duration:.5,ease:"power4.out"},+w.dataset.a-.12));
const bh=q(".baris-hook");bh.forEach((b,i)=>{const z=i+1<bh.length?+bh[i+1].dataset.a-.3:D.t1-.32;tl.to(b,{y:-40,opacity:0,duration:.28,ease:"power2.in"},z)});
// penutup: semuanya menyala
const p=D.akhir;tl.to("#medali",{opacity:0,scale:.4,duration:.45,ease:"power2.in"},p-.35);tl.to("#wadah",{x:0,y:-50,scale:.78,duration:1.1,ease:"power3.inOut"},p-.3);
for(let i=0;i<N;i++){redup(i,1,p+.3+i*.13);tl.to("#s"+(i+1),{opacity:.45,duration:.6},p+.3+i*.13)}
tl.fromTo(".lanjut",{opacity:0,y:50,scale:.94},{opacity:1,y:0,scale:1,duration:.8,ease:"back.out(1.6)"},p+1.6);hidup(".lanjut",{boxShadow:"0 0 0px #F2C46D00"},{boxShadow:"0 0 34px #F2C46D88"},1.1);
tl.fromTo(".sumber",{opacity:0,y:30},{opacity:1,y:0,duration:.8,ease:"power2.out"},p+2.1);
'''
for f in sorted((ROOT / "src/reel").glob("*.json")):
    if len(sys.argv) < 3 or f.stem in sys.argv[2:]: buat(f.stem)
