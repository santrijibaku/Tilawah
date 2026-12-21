# Video vertikal: mukmin & Dajjal

Video 1080x1920, 30 fps. Semua gambar dibuat dengan kode (cairo), teks Arab memakai Amiri.

    pip install opencv-python-headless cairocffi pillow numpy   # Pillow harus punya libraqm untuk teks Arab
    python3 render_dajjal.py contoh_config.json

- `bounds`: daftar `[adegan, mulai, selesai]` dalam detik (adegan A–H, lihat `TEXTS`).
- `audio`: path narasi (opsional); video dipotong mengikuti yang lebih pendek.
- `logo`: default `../public/brand/logo-santri-langit-2.jpg`; kalau tidak ada, adegan H tanpa logo.
- `only_frames`: daftar nomor frame untuk disimpan sebagai `still_XXXX.jpg` (cek cepat tanpa render penuh).
