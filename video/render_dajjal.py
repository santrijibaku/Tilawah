"""Video vertikal 1080x1920: kisah mukmin yang menghadapi Dajjal.

Pakai:  python3 render_dajjal.py config.json
Config: {"audio": "narasi.mp3" | null, "total": 60,
         "bounds": [["A", 0, 7], ["B", 7, 14], ...], "out": "out.mp4",
         "logo": "path/logo.jpg" (opsional), "only_frames": [30, 300] (opsional, simpan still)}
"""
import sys, os, json, math, subprocess
import numpy as np, cv2, cairocffi as cairo
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1080, 1920, 30
M = 1.12                      # oversize for slow zoom
W2, H2 = int(W * M), int(H * M)
F = os.path.join(HERE, 'fonts') + '/'
AR = F + 'amiri-arabic-700-normal.ttf'
INTER = F + 'inter-latin-600-normal.ttf'
LORA = F + 'lora-latin-600-normal.ttf'
DEFAULT_LOGO = os.path.join(HERE, '..', 'public', 'brand', 'logo-santri-langit-2.jpg')


def new_ctx():
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W2, H2)
    c = cairo.Context(s)
    c.translate((W2 - W) / 2, (H2 - H) / 2)
    return s, c


def to_bgr(s):
    s.flush()
    a = np.frombuffer(s.get_data(), np.uint8).reshape(H2, s.get_stride() // 4, 4)[:, :W2, :3]
    return a.copy()


def hexc(h, a=1.0):
    h = h.lstrip('#')
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)


def vgrad(c, stops, y0=-150, y1=H + 150):
    g = cairo.LinearGradient(0, y0, 0, y1)
    for o, col in stops:
        g.add_color_stop_rgba(o, *hexc(col))
    c.set_source(g)
    c.rectangle(-200, -200, W + 400, H + 400)
    c.fill()


def glow(c, x, y, r, col, a=0.6):
    g = cairo.RadialGradient(x, y, 0, x, y, r)
    r_, g_, b_, _ = hexc(col)
    g.add_color_stop_rgba(0, r_, g_, b_, a)
    g.add_color_stop_rgba(1, r_, g_, b_, 0)
    c.set_source(g)
    c.arc(x, y, r, 0, 2 * math.pi)
    c.fill()


def stars(c, n, ymax, seed=1):
    r = np.random.RandomState(seed)
    for _ in range(n):
        x, y = r.uniform(-100, W + 100), r.uniform(-100, ymax)
        c.set_source_rgba(1, 1, 0.9, r.uniform(0.25, 0.9))
        c.arc(x, y, r.uniform(1, 2.6), 0, 6.3)
        c.fill()


def man(c, cx, base, h, col='#070a14', rim='#ffcf8a', rim_a=0.55, staff=True):
    """Orang dari belakang, tanpa wajah."""
    c.new_path()
    c.move_to(cx - 0.12 * h, base - 0.80 * h)
    c.curve_to(cx - 0.16 * h, base - 0.55 * h, cx - 0.22 * h, base - 0.25 * h, cx - 0.21 * h, base)
    c.line_to(cx + 0.21 * h, base)
    c.curve_to(cx + 0.22 * h, base - 0.25 * h, cx + 0.16 * h, base - 0.55 * h, cx + 0.12 * h, base - 0.80 * h)
    c.curve_to(cx + 0.06 * h, base - 0.84 * h, cx - 0.06 * h, base - 0.84 * h, cx - 0.12 * h, base - 0.80 * h)
    c.close_path()
    c.set_source_rgba(*hexc(col))
    c.fill_preserve()
    c.set_source_rgba(*hexc(rim, rim_a))
    c.set_line_width(max(2, h * 0.006))
    c.stroke()
    # kepala + sorban (siluet)
    c.set_source_rgba(*hexc(col))
    c.arc(cx, base - 0.895 * h, 0.062 * h, 0, 6.3)
    c.fill()
    c.save()
    c.translate(cx, base - 0.945 * h)
    c.scale(1.0, 0.62)
    c.arc(0, 0, 0.088 * h, 0, 6.3)
    c.restore()
    c.set_source_rgba(*hexc(col))
    c.fill()
    c.set_source_rgba(*hexc(rim, rim_a * 0.8))
    c.set_line_width(max(1.5, h * 0.004))
    c.new_path()
    c.arc(cx, base - 0.93 * h, 0.075 * h, 3.5, 5.9)
    c.stroke()
    if staff:
        c.set_source_rgba(*hexc(col))
        c.set_line_width(max(3, h * 0.012))
        c.move_to(cx + 0.30 * h, base)
        c.line_to(cx + 0.28 * h, base - 0.92 * h)
        c.stroke()


def smoke(c, cx, cy, w, h, seed=3, col='#05060c', n=16):
    r = np.random.RandomState(seed)
    for _ in range(n):
        x = cx + r.uniform(-w / 2, w / 2)
        y = cy + r.uniform(-h / 2, h / 2)
        rad = r.uniform(0.18, 0.38) * w
        g = cairo.RadialGradient(x, y, 0, x, y, rad)
        r_, g_, b_, _ = hexc(col)
        g.add_color_stop_rgba(0, r_, g_, b_, 0.9)
        g.add_color_stop_rgba(1, r_, g_, b_, 0)
        c.set_source(g)
        c.arc(x, y, rad, 0, 6.3)
        c.fill()


def ground(c, y, col='#0a0d18', col2='#141326'):
    c.set_source_rgba(*hexc(col2))
    c.move_to(-200, y + 30)
    c.curve_to(200, y - 40, 600, y + 60, W + 200, y - 10)
    c.line_to(W + 200, H + 200)
    c.line_to(-200, H + 200)
    c.close_path()
    c.fill()
    c.set_source_rgba(*hexc(col))
    c.move_to(-200, y + 120)
    c.curve_to(300, y + 60, 700, y + 160, W + 200, y + 90)
    c.line_to(W + 200, H + 200)
    c.line_to(-200, H + 200)
    c.close_path()
    c.fill()


def spear(c, x, base, h, col='#070a14'):
    c.set_source_rgba(*hexc(col))
    c.set_line_width(5)
    c.move_to(x, base)
    c.line_to(x, base - h)
    c.stroke()
    c.move_to(x - 9, base - h + 4)
    c.line_to(x, base - h - 34)
    c.line_to(x + 9, base - h + 4)
    c.close_path()
    c.fill()


# ---------------------------------------------------------------- adegan
def scene_A():
    s, c = new_ctx()
    vgrad(c, [(0, '#0a0f2c'), (0.35, '#2a2250'), (0.55, '#8a4a3a'), (0.62, '#e0904a'), (0.63, '#1a1224'), (1, '#05060c')])
    stars(c, 90, 800, 2)
    glow(c, W / 2, 1180, 700, '#ffae5a', 0.55)
    ground(c, 1190)
    smoke(c, W / 2, 1090, 900, 260, 5)
    glow(c, W / 2, 1120, 260, '#ff3b2a', 0.18)
    # jalan menuju cakrawala
    c.set_source_rgba(*hexc('#2b2236', 0.8))
    c.move_to(W / 2 - 18, 1170)
    c.line_to(W / 2 + 18, 1170)
    c.line_to(W / 2 + 330, H + 100)
    c.line_to(W / 2 - 330, H + 100)
    c.close_path()
    c.fill()
    man(c, W / 2, 1640, 640)
    return to_bgr(s)


def scene_B():
    s, c = new_ctx()
    vgrad(c, [(0, '#05070f'), (0.5, '#141a33'), (1, '#05060c')])
    stars(c, 60, 500, 4)
    # tembok + gerbang
    c.set_source_rgba(*hexc('#3b3328'))
    c.rectangle(-100, 560, W + 200, 900)
    c.fill()
    for row in range(14):
        y = 560 + row * 64
        c.set_source_rgba(0, 0, 0, 0.28)
        c.set_line_width(3)
        c.move_to(-100, y)
        c.line_to(W + 100, y)
        c.stroke()
        off = (row % 2) * 90
        for x in range(-100 + off, W + 100, 180):
            c.move_to(x, y)
            c.line_to(x, y + 64)
            c.stroke()
    # lengkung gerbang bercahaya
    cx = W / 2
    c.new_path()
    c.move_to(cx - 230, 1460)
    c.line_to(cx - 230, 930)
    c.curve_to(cx - 230, 690, cx + 230, 690, cx + 230, 930)
    c.line_to(cx + 230, 1460)
    c.close_path()
    g = cairo.LinearGradient(0, 700, 0, 1460)
    g.add_color_stop_rgba(0, *hexc('#3a0d0a'))
    g.add_color_stop_rgba(1, *hexc('#ff7a2a'))
    c.set_source(g)
    c.fill()
    glow(c, cx, 1250, 520, '#ff6a20', 0.35)
    # obor
    for tx in (150, W - 150):
        glow(c, tx, 800, 170, '#ffb347', 0.7)
        c.set_source_rgba(*hexc('#ffd27a'))
        c.arc(tx, 790, 18, 0, 6.3)
        c.fill()
    # penjaga (siluet, tombak)
    for gx, hh in ((330, 520), (750, 520)):
        spear(c, gx + 90, 1480, hh + 170)
        man(c, gx, 1480, hh, staff=False, rim_a=0.35)
    ground(c, 1450, '#0a0b12', '#12121c')
    man(c, W / 2, 1800, 560, rim_a=0.5)
    return to_bgr(s)


def scene_C():
    s, c = new_ctx()
    vgrad(c, [(0, '#05050a'), (0.5, '#120a14'), (1, '#05060c')])
    smoke(c, W / 2, 420, 1300, 700, 11, '#000000', 22)
    smoke(c, W / 2, 520, 1000, 400, 13, '#2a0606', 10)
    glow(c, W / 2, 520, 380, '#a01010', 0.22)
    # sinar harapan di belakang mukmin
    for i in range(7):
        ang = -math.pi / 2 + (i - 3) * 0.09
        c.save()
        c.translate(W / 2, 1480)
        c.rotate(ang + math.pi / 2)
        g = cairo.LinearGradient(0, 0, 0, -1500)
        g.add_color_stop_rgba(0, *hexc('#ffe9b0', 0.35))
        g.add_color_stop_rgba(1, *hexc('#ffe9b0', 0))
        c.set_source(g)
        c.move_to(0, 0)
        c.line_to(-45, -1500)
        c.line_to(45, -1500)
        c.close_path()
        c.fill()
        c.restore()
    glow(c, W / 2, 1300, 600, '#ffd98a', 0.45)
    ground(c, 1500)
    man(c, W / 2, 1800, 640, rim='#fff0c0', rim_a=0.8)
    return to_bgr(s)


def scene_D():
    s, c = new_ctx()
    vgrad(c, [(0, '#0a0a18'), (0.5, '#1a1230'), (1, '#05060c')])
    stars(c, 70, 700, 6)
    smoke(c, W / 2, 380, 1200, 500, 17, '#000000', 14)
    ground(c, 1450)
    man(c, W / 2, 1650, 700, rim='#ffe9b0', rim_a=0.6)
    # garis cahaya vertikal (tanpa gambar kekerasan; hanya simbol)
    g = cairo.LinearGradient(W / 2 - 40, 0, W / 2 + 40, 0)
    g.add_color_stop_rgba(0, *hexc('#fff3c8', 0))
    g.add_color_stop_rgba(0.5, *hexc('#fff3c8', 0.95))
    g.add_color_stop_rgba(1, *hexc('#fff3c8', 0))
    c.set_source(g)
    c.rectangle(W / 2 - 40, 560, 80, 1100)
    c.fill()
    glow(c, W / 2, 1100, 420, '#ffe7a0', 0.35)
    return to_bgr(s)


def scene_E():
    s, c = new_ctx()
    vgrad(c, [(0, '#05060f'), (0.45, '#0f1a38'), (1, '#05060c')])
    stars(c, 120, 1000, 8)
    for i in range(9):
        c.save()
        c.translate(W / 2, -60)
        c.rotate((i - 4) * 0.13)
        g = cairo.LinearGradient(0, 0, 0, 1700)
        g.add_color_stop_rgba(0, *hexc('#ffe49a', 0.45))
        g.add_color_stop_rgba(1, *hexc('#ffe49a', 0))
        c.set_source(g)
        c.move_to(0, 0)
        c.line_to(-70, 1700)
        c.line_to(70, 1700)
        c.close_path()
        c.fill()
        c.restore()
    glow(c, W / 2, 200, 700, '#ffd070', 0.5)
    ground(c, 1560)
    man(c, W / 2, 1820, 420, rim='#ffe9b0', rim_a=0.8)
    return to_bgr(s)


def scene_F():
    s, c = new_ctx()
    vgrad(c, [(0, '#0a0608'), (0.5, '#1c1010'), (1, '#05060c')])
    smoke(c, W / 2, 330, 1300, 500, 21, '#000000', 16)
    glow(c, W / 2, 330, 450, '#8a1a10', 0.25)
    ground(c, 1500)
    man(c, W / 2, 1760, 820, rim='#ffcf8a', rim_a=0.6, staff=False)
    # kalung tembaga bercahaya (di leher)
    ny = 1760 - 0.80 * 820
    glow(c, W / 2, ny, 190, '#ff8a3a', 0.8)
    g = cairo.LinearGradient(W / 2 - 110, ny, W / 2 + 110, ny)
    g.add_color_stop_rgba(0, *hexc('#8a4a1a'))
    g.add_color_stop_rgba(0.5, *hexc('#ffb36a'))
    g.add_color_stop_rgba(1, *hexc('#8a4a1a'))
    c.set_source(g)
    c.save()
    c.translate(W / 2, ny)
    c.scale(1, 0.38)
    c.new_path()
    c.arc(0, 0, 100, 0, 6.3)
    c.restore()                 # stroke di ruang asli agar tebal garis tidak ikut tergencet
    c.set_line_width(14)
    c.stroke()
    return to_bgr(s)


def scene_G():
    s, c = new_ctx()
    vgrad(c, [(0, '#0a2a2a'), (0.45, '#1f6a58'), (0.7, '#e6d28a'), (1, '#0a2a22')])
    glow(c, W / 2, 900, 900, '#fff3c0', 0.75)
    # gerbang cahaya
    cx = W / 2
    c.new_path()
    c.move_to(cx - 260, 1500)
    c.line_to(cx - 260, 920)
    c.curve_to(cx - 260, 640, cx + 260, 640, cx + 260, 920)
    c.line_to(cx + 260, 1500)
    c.close_path()
    g = cairo.LinearGradient(0, 640, 0, 1500)
    g.add_color_stop_rgba(0, *hexc('#ffffff'))
    g.add_color_stop_rgba(1, *hexc('#ffe9a0'))
    c.set_source(g)
    c.fill()
    # pohon kurma siluet
    for px, ph in ((150, 760), (W - 150, 820)):
        c.set_source_rgba(*hexc('#06201a'))
        c.set_line_width(22)
        c.move_to(px, 1540)
        c.curve_to(px + 10, 1540 - ph / 2, px - 10, 1540 - ph * 0.8, px, 1540 - ph)
        c.stroke()
        for k in range(9):
            a = -math.pi / 2 + (k - 4) * 0.36
            c.set_line_width(10)
            c.move_to(px, 1540 - ph)
            c.curve_to(px + math.cos(a) * 80, 1540 - ph + math.sin(a) * 40,
                       px + math.cos(a) * 170, 1540 - ph + math.sin(a) * 120 + 60,
                       px + math.cos(a) * 240, 1540 - ph + math.sin(a) * 200 + 150)
            c.stroke()
    ground(c, 1540, '#06201a', '#0a2c22')
    return to_bgr(s)


def scene_H(logo_path):
    s, c = new_ctx()
    vgrad(c, [(0, '#070b1c'), (0.5, '#0e1a3a'), (1, '#05060c')])
    stars(c, 140, 1400, 12)
    glow(c, W / 2, 620, 520, '#ffd98a', 0.25)
    bgr = to_bgr(s)
    lg = cv2.imread(logo_path) if logo_path else None
    if lg is None:
        print(f'[peringatan] logo tidak ditemukan: {logo_path}', file=sys.stderr)
    else:
        d = 360
        lg = cv2.resize(lg, (d, d), interpolation=cv2.INTER_AREA)
        mask = np.zeros((d, d), np.uint8)
        cv2.circle(mask, (d // 2, d // 2), d // 2 - 2, 255, -1, cv2.LINE_AA)
        mask = cv2.GaussianBlur(mask, (3, 3), 0)
        ox, oy = (W2 - d) // 2, int(H2 / 2 - 620 + 40)
        roi = bgr[oy:oy + d, ox:ox + d].astype(np.float32)
        a = (mask.astype(np.float32) / 255)[..., None]
        bgr[oy:oy + d, ox:ox + d] = (lg * a + roi * (1 - a)).astype(np.uint8)
    return bgr


def load_image_bg(path):
    """Gambar ilustrasi (mis. img/A.png) diubah ke ukuran latar oversize, isi penuh (cover)."""
    im = cv2.imread(path)
    if im is None:
        return None
    h, w = im.shape[:2]
    k = max(W2 / w, H2 / h)
    im = cv2.resize(im, (int(math.ceil(w * k)), int(math.ceil(h * k))), interpolation=cv2.INTER_LANCZOS4)
    y0, x0 = (im.shape[0] - H2) // 2, (im.shape[1] - W2) // 2
    return im[y0:y0 + H2, x0:x0 + W2].copy()


class ClipBG:
    """Klip video animasi (mis. klip/A.mp4) sebagai latar adegan; diputar merentang sepanjang adegan."""

    def __init__(self, path, rng=(0.0, 1.0)):
        self.r0, self.r1 = rng
        self.cap = cv2.VideoCapture(path)
        self.n = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT))
        self.pos, self.frame = -1, None
        ok, fr = self.cap.read()
        if not ok or self.n <= 0:
            raise ValueError(path)
        self.pos, self.frame, self.prev = 0, fr, fr
        self.strength = None

    def _prep(self, fr):
        h, w = fr.shape[:2]
        k = max(W2 / w, H2 / h)
        fr = cv2.resize(fr, (int(math.ceil(w * k)), int(math.ceil(h * k))), interpolation=cv2.INTER_LINEAR)
        y0, x0 = (fr.shape[0] - H2) // 2, (fr.shape[1] - W2) // 2
        fr = fr[y0:y0 + H2, x0:x0 + W2]
        if self.strength is None:
            lum = float(cv2.cvtColor(fr[:1000], cv2.COLOR_BGR2GRAY).mean())
            self.strength = float(np.clip(0.45 + (lum - 60) / 180, 0.45, 0.85))
        return top_shade(fr, strength=self.strength)

    def at(self, t01):
        u = self.r0 + (self.r1 - self.r0) * min(1, max(0, t01))
        f = u * (self.n - 1)
        i = min(self.n - 1, int(math.floor(f)) + 1)   # baca sampai frame sesudahnya
        frac = f - (i - 1)
        if i < self.pos:
            self.cap.set(cv2.CAP_PROP_POS_FRAMES, max(0, i - 1))
            ok, fr = self.cap.read()
            self.frame, self.pos = fr, max(0, i - 1)
        while self.pos < i:
            ok, fr = self.cap.read()
            if not ok:
                break
            self.prev, self.frame, self.pos = self.frame, fr, self.pos + 1
        out = self.frame if frac >= 1 or self.prev is None else cv2.addWeighted(self.prev, 1 - frac, self.frame, frac, 0)
        return self._prep(out)


def scene_bg(bg, t01):
    return bg.at(t01) if isinstance(bg, ClipBG) else bg


# ---------------------------------------------------------------- teks
def wrap(draw, text, font, maxw, **kw):
    words, lines, cur = text.split(' '), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if not cur or draw.textlength(t, font=font, **kw) <= maxw:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def text_layer(items):
    """items: list of dict(kind, text, size, y, color). Hasil: RGBA layer 1080x1920."""
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d, ds = ImageDraw.Draw(img), ImageDraw.Draw(sh)
    sal = '\ufdfa'
    for it in items:
        path = {'ar': AR, 'id': INTER, 'serif': LORA}[it['kind']]
        font = ImageFont.truetype(path, it['size'])
        afont = ImageFont.truetype(AR, int(it['size'] * 1.15))
        y = it['y']
        if it['kind'] == 'ar':
            kw = dict(direction='rtl', language='ar')
            lines = wrap(d, it['text'], font, 900, **kw)
            lh = int(it['size'] * 1.55)
        else:
            kw = {}
            lines = wrap(d, it['text'], font, 920)
            lh = int(it['size'] * 1.38)
        for ln in lines:
            if sal in ln and it['kind'] != 'ar':
                # ﷺ tidak ada di Inter/Lora: gambar dengan Amiri
                parts = ln.split(sal)
                segs = []
                for k, p in enumerate(parts):
                    if p:
                        segs.append((p, font))
                    if k < len(parts) - 1:
                        segs.append((sal, afont))
                w = sum(d.textlength(t, font=f) for t, f in segs)
                x = (W - w) / 2
                for t, f in segs:
                    dy = -int(it['size'] * 0.12) if t == sal else 0
                    ds.text((x, y + 3 + dy), t, font=f, fill=(0, 0, 0, 255))
                    d.text((x, y + dy), t, font=f, fill=it['color'])
                    x += d.textlength(t, font=f)
            else:
                w = d.textlength(ln, font=font, **kw)
                x = (W - w) / 2
                ds.text((x, y + 3), ln, font=font, fill=(0, 0, 0, 255), **kw)
                d.text((x, y), ln, font=font, fill=it['color'], **kw)
            y += lh
    sh = sh.filter(ImageFilter.GaussianBlur(10))
    out = Image.alpha_composite(sh, sh)      # bayangan dua lapis agar lebih pekat
    out = Image.alpha_composite(out, img)
    return np.array(out)  # RGBA


WHITE = (255, 255, 255, 255)
GOLD = (255, 214, 120, 255)
SOFT = (230, 230, 240, 255)

# Naskah mengikuti HR. Muslim no. 2938 (Abu Sa'id al-Khudri); lihat juga HR. Bukhari no. 1882 & 7132.
TEXTS = {
    'A': [dict(kind='id', text='Dajjal muncul. Seorang mukmin berjalan menuju ke arahnya.', size=58, y=230, color=WHITE)],
    'B': [dict(kind='id', text='Pasukan Dajjal mencegatnya: “Tidakkah engkau beriman kepada tuhan kami?”', size=44, y=210, color=SOFT),
          dict(kind='ar', text='مَا بِرَبِّنَا خَفَاءٌ', size=92, y=390, color=GOLD),
          dict(kind='id', text='“Tidak ada yang samar tentang Tuhan kami.”', size=52, y=580, color=WHITE)],
    'C': [dict(kind='id', text='Ia dibawa kepada Dajjal. Begitu melihatnya, ia berseru:', size=44, y=210, color=SOFT),
          dict(kind='id', text='“Wahai manusia, inilah Dajjal yang disebut Rasulullah ﷺ!”', size=56, y=360, color=WHITE)],
    'D': [dict(kind='id', text='Ia dipukuli, lalu ditanya: “Tidakkah engkau beriman kepadaku?”', size=46, y=210, color=SOFT),
          dict(kind='ar', text='أَنْتَ الْمَسِيحُ الْكَذَّابُ', size=88, y=400, color=GOLD),
          dict(kind='id', text='“Engkau al-Masih sang pendusta!”', size=54, y=590, color=WHITE)],
    'D2': [dict(kind='id', text='Ia dibelah dengan gergaji. Dajjal berjalan di antara kedua belahannya, lalu berkata, “Berdirilah!”', size=46, y=210, color=SOFT),
           dict(kind='serif', text='Ia pun berdiri tegak.', size=58, y=480, color=GOLD)],
    'E': [dict(kind='id', text='“Apakah engkau beriman kepadaku?”', size=46, y=200, color=SOFT),
          dict(kind='ar', text='مَا ازْدَدْتُ فِيكَ إِلَّا بَصِيرَةً', size=90, y=320, color=GOLD),
          dict(kind='id', text='“Aku justru semakin yakin bahwa engkaulah Dajjal.”', size=52, y=520, color=WHITE)],
    'F': [dict(kind='id', text='“Wahai manusia, setelahku ia tidak akan mampu berbuat begini kepada siapa pun.”', size=46, y=200, color=SOFT),
          dict(kind='id', text='Dajjal hendak menyembelihnya, tetapi antara leher hingga tulang selangkanya dijadikan tembaga.', size=50, y=420, color=WHITE),
          dict(kind='serif', text='Dajjal tak mampu.', size=54, y=700, color=GOLD)],
    'G': [dict(kind='id', text='Dajjal melemparkannya. Orang-orang mengira ia dilempar ke neraka,', size=50, y=220, color=WHITE),
          dict(kind='serif', text='padahal ia dilempar ke surga.', size=60, y=440, color=GOLD)],
    'G2': [dict(kind='id', text='Rasulullah ﷺ bersabda:', size=46, y=200, color=SOFT),
           dict(kind='ar', text='هَذَا أَعْظَمُ النَّاسِ شَهَادَةً عِنْدَ رَبِّ الْعَالَمِينَ', size=62, y=310, color=GOLD),
           dict(kind='id', text='“Inilah manusia yang paling agung kesaksiannya di sisi Rabb semesta alam.”', size=48, y=500, color=WHITE)],
    'H': [dict(kind='serif', text='Ringkasan pengajaran Kitab Fafirru Ilallah karya Syekh Mundzir Nadzir menurut ajaran guru kami.', size=50, y=1100, color=WHITE),
          dict(kind='id', text='Sumber kisah: HR. Muslim no. 2938', size=38, y=1400, color=SOFT),
          dict(kind='id', text='Santri Langit', size=40, y=1560, color=GOLD)],
}


def tag_layer():
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(INTER, 28)
    t = 'DRAFT UJI • belum diverifikasi ustadz'
    w = d.textlength(t, font=f)
    d.rounded_rectangle((W / 2 - w / 2 - 24, 70, W / 2 + w / 2 + 24, 126), 28, fill=(0, 0, 0, 150))
    d.text((W / 2 - w / 2, 80), t, font=f, fill=(255, 200, 120, 255))
    f2 = ImageFont.truetype(INTER, 26)
    d.ellipse((40, H - 92, 56, H - 76), fill=(230, 40, 40, 255))
    d.text((66, H - 100), 'ilustrasi', font=f2, fill=(255, 255, 255, 220))
    return np.array(img)


def top_shade(frame, h=1000, strength=None):
    """Gelapkan bagian atas gambar ilustrasi agar teks tetap terbaca (lebih pekat bila gambarnya terang)."""
    if strength is None:
        lum = float(cv2.cvtColor(frame[:h], cv2.COLOR_BGR2GRAY).mean())
        strength = float(np.clip(0.45 + (lum - 60) / 180, 0.45, 0.85))
    ramp = np.clip(1 - np.arange(h, dtype=np.float32) / h, 0, 1) ** 0.9 * strength
    out = frame.copy()
    out[:h] = (out[:h].astype(np.float32) * (1 - ramp)[:, None, None]).astype(np.uint8)
    return out


def blend_rgba(frame, layer, alpha):
    if alpha <= 0:
        return frame
    a = (layer[..., 3:4].astype(np.float32) / 255) * alpha
    rgb = layer[..., 2::-1].astype(np.float32)  # RGBA -> BGR
    return (frame.astype(np.float32) * (1 - a) + rgb * a).astype(np.uint8)


def camera(bg, t01, zoom=0.07, pan=0.0):
    """Ambil jendela WxH di tengah latar (oversize), menyempit perlahan (zoom-in) + geser."""
    z = 1 - zoom * t01
    vw, vh = int(round(W * z)), int(round(H * z))
    cx = W2 / 2 + pan * W * (t01 - 0.5)
    cy = H2 / 2
    x0 = int(np.clip(round(cx - vw / 2), 0, W2 - vw))
    y0 = int(np.clip(round(cy - vh / 2), 0, H2 - vh))
    crop = bg[y0:y0 + vh, x0:x0 + vw]
    return cv2.resize(crop, (W, H), interpolation=cv2.INTER_LINEAR)


def scene_pan(idx):
    return 0.04 * (1 if idx % 2 == 0 else -1)


TRANS = 1.2   # lama transisi antaradegan (detik)


def zoom_center(fr, s):
    """Perbesar dari tengah dengan faktor s (>=1)."""
    if s <= 1.0001:
        return fr
    vw, vh = int(round(W / s)), int(round(H / s))
    x0, y0 = (W - vw) // 2, int((H - vh) * 0.55)
    return cv2.resize(fr[y0:y0 + vh, x0:x0 + vw], (W, H), interpolation=cv2.INTER_LINEAR)


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def render(t, total, bounds, bgs, tl, tag):
    idx = len(bounds) - 1
    for k, (sc, a, b) in enumerate(bounds):
        if t < b:
            idx = k
            break
    sc, a, b = bounds[idx]
    last = idx == len(bounds) - 1
    t01 = min(1, max(0, (t - a) / max(0.1, b - a)))
    fr = camera(scene_bg(bgs[sc], t01), t01, zoom=0.04 if isinstance(bgs[sc], ClipBG) else 0.06, pan=scene_pan(idx))
    # kedip cahaya halus
    fr = cv2.convertScaleAbs(fr, alpha=1.0 + 0.03 * math.sin(t * 2.2), beta=0)
    # transisi "maju ke depan": adegan lama terus diperbesar sambil memudar,
    # adegan baru masuk sedikit diperbesar lalu kembali normal; di awal video muncul dari hitam
    ts = t - a
    if ts < TRANS:
        p = ease(ts / TRANS)
        if idx > 0:
            pc = bounds[idx - 1][0]
            prev = camera(scene_bg(bgs[pc], 1.0), 1.0, zoom=0.04 if isinstance(bgs[pc], ClipBG) else 0.06, pan=scene_pan(idx - 1))
            prev = zoom_center(prev, 1 + 0.35 * p)
            fr = zoom_center(fr, 1.12 - 0.12 * p)
            fr = cv2.addWeighted(fr, p, prev, 1 - p, 0)
        else:
            fr = (fr.astype(np.float32) * min(1, ts / 0.6)).astype(np.uint8)
    # teks: muncul setelah 0.25 dtk, hilang 0.35 dtk sebelum ganti adegan
    ta = min(1, max(0, (ts - (TRANS * 0.7 if idx > 0 else 0.25)) / 0.45))
    if not last:
        ta *= min(1, max(0, (b - t) / 0.35))
    fr = blend_rgba(fr, tl[sc], ta)
    fr = blend_rgba(fr, tag, 1.0)
    if t > total - 0.8:
        fr = (fr.astype(np.float32) * max(0, (total - t) / 0.8)).astype(np.uint8)
    return fr


def main(cfg):
    audio = cfg.get('audio')
    bounds = cfg['bounds']          # [(scene, start, end)]
    total = cfg['total']
    out = cfg.get('out', 'out.mp4')
    logo = cfg.get('logo', DEFAULT_LOGO)
    bgs = {'A': scene_A(), 'B': scene_B(), 'C': scene_C(), 'D': scene_D(), 'D2': scene_D(),
           'E': scene_E(), 'F': scene_F(), 'G': scene_G(), 'G2': scene_G(), 'H': scene_H(logo)}
    # kalau ada img/<adegan>.png|jpg, pakai ilustrasi itu sebagai latar
    img_dir = cfg.get('img_dir', os.path.join(HERE, 'img'))
    for k in bgs:
        for ext in ('png', 'jpg', 'jpeg', 'webp'):
            im = load_image_bg(os.path.join(img_dir, f'{k}.{ext}'))
            if im is not None:
                bgs[k] = top_shade(im)
                break
    # adegan lanjutan tanpa gambar sendiri memakai gambar adegan induknya (G2 -> G)
    for k in list(bgs):
        base = k.rstrip('0123456789')
        if base != k and not any(os.path.exists(os.path.join(img_dir, f'{k}.{e}')) for e in ('png', 'jpg', 'jpeg', 'webp')) \
                and any(os.path.exists(os.path.join(img_dir, f'{base}.{e}')) for e in ('png', 'jpg', 'jpeg', 'webp')):
            bgs[k] = bgs[base]
    # kalau ada klip/<adegan>.mp4 (animasi), pakai klip itu sebagai latar adegan
    clip_dir = cfg.get('clip_dir', os.path.join(HERE, 'klip'))
    for k in list(bgs):
        cp = os.path.join(clip_dir, f'{k}.mp4')
        if os.path.exists(cp):
            bgs[k] = ClipBG(cp, tuple(cfg.get('clip_range', {}).get(k, (0.0, 1.0))))
    tl = {k: text_layer(v) for k, v in TEXTS.items()}
    tag = tag_layer()

    only = cfg.get('only_frames')
    if only:
        for fn in only:
            fr = render(fn / FPS, total, bounds, bgs, tl, tag)
            cv2.imwrite(f'still_{fn:04d}.jpg', fr)
        return

    n = int(total * FPS)
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24',
           '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-']
    if audio:
        cmd += ['-i', audio]
    cmd += ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', '-r', str(FPS)]
    if audio:
        cmd += ['-c:a', 'aac', '-b:a', '160k', '-shortest']
    cmd += ['-movflags', '+faststart', out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(render(i / FPS, total, bounds, bgs, tl, tag).tobytes())
    p.stdin.close()
    if p.wait() != 0:
        sys.exit('ffmpeg gagal')


if __name__ == '__main__':
    main(json.load(open(sys.argv[1])))
