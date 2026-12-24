# Video vertikal: mukmin & Dajjal

Video 1080x1920, 30 fps. Semua gambar dibuat dengan kode (cairo), teks Arab memakai Amiri.

    pip install opencv-python-headless cairocffi pillow numpy   # Pillow harus punya libraqm untuk teks Arab
    python3 render_dajjal.py contoh_config.json

- `bounds`: daftar `[adegan, mulai, selesai]` dalam detik (adegan A–H, lihat `TEXTS`).
- `audio`: path narasi (opsional); video dipotong mengikuti yang lebih pendek.
- `logo`: default `../public/brand/logo-santri-langit-2.jpg`; kalau tidak ada, adegan H tanpa logo.
- `only_frames`: daftar nomor frame untuk disimpan sebagai `still_XXXX.jpg` (cek cepat tanpa render penuh).

## Latar ilustrasi

Kalau ada `img/<adegan>.png` (atau .jpg/.webp), file itu dipakai sebagai latar adegan
tersebut, menggantikan gambar buatan kode. Gambar 9:16 paling pas. Ubah folder dengan `"img_dir"` di config.
Aturan gambar: wajah orang tidak boleh terlihat (dari belakang/siluet). Simbol seperti setan atau Dajjal
boleh tampil sebagai bayangan.

## Versi ilustrasi (`config_ilustrasi.json`)

10 adegan, 77 detik, naskah mengikuti HR. Muslim no. 2938. Gambar di `img/` dibuat dengan ElevenLabs
(gpt-image-2.5). D2 dan G2 adalah adegan lanjutan; G2 memakai gambar G.

    python3 render_dajjal.py config_ilustrasi.json

## Klip animasi (`klip/`)

Kalau ada `klip/<adegan>.mp4`, klip itu dipakai sebagai latar adegan (diputar merentang sepanjang adegan),
menggantikan gambar diam. `klip/A.mp4` dibuat dengan ElevenLabs LTX-2 Fast dari `img/A.png` (6 detik, ±1.450 kredit).
