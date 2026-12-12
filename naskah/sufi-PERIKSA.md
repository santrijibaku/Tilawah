# Daftar periksa ustadz: video Kata Sufi (Al-Hikam)

Semua 60 entri di `src/sufi.json` bertanda `perlu_diperiksa: true` dan `lisensi_terjemah: "belum jelas"`.

## Umum
1. **Penomoran.** "no. X" mengikuti nomor halaman/penerjemah di situs UGM (266 hikmah, terj. D.A. Pakih Sati, Lc., Penerbit Noktah 2017). Syarah lain bisa memakai nomor berbeda. Perlu diputuskan: pakai nomor ini atau nomor syarah yang lebih umum.
2. **Ketepatan terjemah.** Kalimat disalin apa adanya dari situs, tidak diubah. Mohon dicocokkan dengan matan Arab-nya. Contoh kehati-hatian: no. 1 tidak dipakai, karena terjemah situs ("kurangnya keinginan untuk melakukan kemaksiatan") tampak berbeda dari makna yang masyhur ("berkurangnya harapan ketika tergelincir").
3. **Kalimat yang bisa disalahpahami tanpa penjelasan** (video tanpa syarah), mohon dipertimbangkan khusus:
   - no. 97 "Maksiat yang melahirkan kehinaan ... lebih baik daripada ketaatan yang melahirkan rasa bangga ..."
   - no. 13 (uzlah), no. 63 (merdeka/budak), no. 89 (pemberian makhluk = larangan), no. 176 ("kesulitan adalah hari raya bagi para murid"), no. 229 (jabatan/dipecat).
4. **Lisensi.** Terjemah berasal dari buku terbitan Noktah (DIVA Press). Izin penerbit/penerjemah belum ada; kredit penerjemah sudah dicantumkan di video & caption.
5. **Abu al-Hasan asy-Syadzili.** Tidak ditambahkan: sumber tertulis berhalaman (mis. Lathaiful Minan) tidak bisa diakses dari sini. Tidak ada kalimat yang dinisbatkan kepada beliau.
6. **Logo.** Logo brand memuat gambar sosok; latar video sendiri non-figuratif.
7. **Kartu judul.** Judul pembuka (mis. "RENDAHKAN DIRI ANDA") adalah judul bab dari penerjemah di situs yang sama (kolom `judul_bab`), bukan buatan sendiri. No. 97 tidak punya judul di sumber, jadi videonya tanpa kartu judul.
8. **Bahan visual & suara.** Tekstur latar (tanah retak, pasir, kosmos, asap) dan backsound piano dibuat sendiri dengan kode (`scripts/buat_tekstur.py`, `scripts/buat_backsound.py`), tanpa bahan orang lain, sehingga aman dari klaim hak cipta. Font Courier Prime & Cinzel berlisensi OFL.

## Video uji: out/sufi-04.mp4 (Al-Hikam no. 12)
- Kalimat: "Tanamlah wujudmu di tanah kerendahan. Sesuatu yang tumbuh dengan tanpa ditanam maka hasilnya tidak akan sempurna."
- Sumber: https://luk.staff.ugm.ac.id/kmi/sufi/Hikam/012.html
- Tanpa suara narator (hanya tulisan, gaya mesin ketik). Backsound: piano gelap buatan sendiri (musik-renungan).
