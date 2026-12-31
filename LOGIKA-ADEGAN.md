# Logika Adegan — Wajib untuk Semua Video

Kisah-kisah ini **cerita nyata**. Setiap adegan harus tergambar **logis dan masuk akal seperti kejadian sebenarnya**.
Dokumen ini berlaku bersama `ATURAN-TOKOH.md`. Diambil dari masukan pemilik (26 Des 2026, kisah 2:187).

## 1. Tokoh konsisten
- Satu tokoh = satu lembar tokoh (pakaian, ikat pinggang, sorban sama) dari awal sampai akhir.
- **Jangan** memakai lembar jalan umum atau lembar orang lain untuk tokoh yang sudah punya lembar sendiri,
  karena pakaiannya akan berganti seolah orang lain.
- Posisi tokoh harus nyambung antar-adegan. Contoh: tertidur bersandar di tempayan, lalu saat istri datang ia masih
  di tempayan itu, bukan tiba-tiba berbaring di tempat lain.
- Rombongan/pasukan: semua anggota memakai pakaian yang sama di SEMUA adegan & part (berjalan, berdiskusi, shalat,
  pagi, bertanya kepada Nabi ﷺ). Contoh 2:115: jubah krem + selendang & sorban cokelat = lembar jalan-v2, shalat-1/2/3,
  berbalik, warga/0, berdebat/3-4. Jangan diwarnai ulang (WARNA_PAKAIAN) dan jangan dicampur lembar berbisik/warga lain.
- Pindah tempat harus dijembatani narasi & gambar: "sepulang dari perjalanan" -> tampilkan dulu mereka tiba (pinggir
  Madinah), lalu di depan masjid. Nabi ﷺ ditanya lalu diam -> TEMPAT SAMA, wahyu turun di sana (bukan pindah ke hujrah).

## 2. Pose harus cocok dengan cerita
- Pose tidak boleh bertentangan dengan riwayat. Contoh: tidak memanggul kurma kalau di rumah tidak ada makanan.
- Pose tidak boleh menimbulkan salah tafsir. Contoh: menyeka keringat sambil menunduk tampak seperti menangis atau
  menutup muka, jadi jangan dipakai untuk "pulang lalu bertanya".
- Pakai pose secukupnya. Lebih baik 2 pose yang tepat daripada 3 pose yang janggal.

## 3. Berjalan dan berpindah
- Pose diam yang digeser tampak **melayang** (kaki tidak menapak). **Jangan dipakai.**
- Memotong kaki lalu digerakkan (wayang) tampak **kasar**. **Jangan dipakai.**
- Pilihan yang benar:
  - tokoh **sudah tiba** di tempat (pose asli);
  - tokoh **memudar** masuk atau keluar (misalnya masuk ke dalam rumah);
  - siklus jalan asli dari lembar jalan **milik tokoh itu sendiri**, kalau ada.

## 4. Percakapan
- Dua tokoh yang bercakap harus **berhadapan** dan **arah wajahnya bertemu**.
  - Yang lebih rendah menengadah, yang lebih tinggi (misalnya di tangga) menunduk ke arahnya.
- Yang berbicara **bergerak**: tangan, anggukan, badan.
  - Yang mendengar memberi **respons**: menatap, lalu menunduk sedih atau mengangguk.
- Jangan ada tangan yang menempel ke kusen atau benda tanpa alasan. Tempatkan tokoh di ruang yang lapang.

## 5. Proporsi dan kedalaman
- Tokoh yang **lebih dekat ke kamera tampak lebih besar**.
- Laki-laki dewasa umumnya tidak lebih pendek dari istrinya. Cek tinggi kedua tokoh di bingkai yang sama.
- Kaki menapak di lantai atau tanah yang sesuai, tidak di atas dinding atau perabot.

## 6. Hubungan dengan benda
- Pose bersandar harus **bersandar pada benda nyata** (dinding, tempayan, tiang).
- Pose duduk ada di lantai atau tikar, pose berlutut di dekat benda yang dipegang.
- Benda yang dibawa sesuai cerita (periuk berasap saat membawa makanan).

## 7. Keadaan tubuh dan waktu
- Mengantuk: kepala terkulai pelan, lalu tersentak.
  - Tertidur: napas pelan dan dalam, kepala terkulai ke bahu.
- Waktu berlalu lama boleh memakai **timelapse**: lampu meredup, cahaya bulan bergeser.

## 8. Cara memeriksa sebelum render penuh
1. Ambil gambar diam dari setiap adegan bertokoh dan periksa poin 1–7 satu per satu.
2. Perbesar wajah, kepala, kaki, dan sambungan gerak (cari bayangan ganda atau potongan kasar).
3. Lihat dua adegan yang bersambung berdampingan, untuk mengecek apakah tempat dan pose nyambung.
4. Kalau ragu, kirim gambar diam ke pemilik dulu. Jangan langsung render penuh.

## 9. Kehadiran Nabi ﷺ (masukan pemilik, 27 Des 2026)
- Jangan hanya setitik cahaya. Pakai **tiang cahaya besar dan memanjang** setinggi orang (berdiri atau duduk) dengan
  inti terang (komponen `HadirNabi`). **Tanpa kaligrafi nama** (pemilik: tidak perlu bila cahaya sudah memanjang).
- Sejak 27 Des 2026 (izin ustadz): di dalam cahaya ada **siluet tubuh bercahaya** (berdiri/duduk) yang **menghadap
  para sahabat**, tanpa wajah & detail (`ATURAN-TOKOH.md`).
- Cahaya harus **masuk bingkai** (jangan di tepi layar) dan tidak tertutup kartu atau teks.
- Sahabat yang berbicara kepada beliau duduk atau berdiri **menghadap cahaya**, sambil menunduk (adab).
- **Duduk (majelis):** beliau di tengah belakang, siluet duduk bersila menghadap depan (lembar makan/2, pilihan pemilik), para sahabat duduk melingkar
  di kiri-kanan menghadap beliau dan 1-2 sahabat di depan terlihat dari belakang. Jangan duduk sejajar dari samping
  (jarak janggal, arah pandang tak terlihat). Ukuran siluet sedikit lebih besar dari sahabat, jangan berlebihan.

## Efek cahaya
- Tidak ada sapuan/berkas cahaya emas yang berjalan melintasi layar (efek `Bocor` dihapus 27 Des 2026), juga tidak ada
  sapuan cahaya di pergantian adegan. Cahaya hanya yang masuk akal di dalam latar (matahari, lampu, cahaya Nabi ﷺ/wahyu).
- Tidak ada gemerlap titik kuning (Butiran, DebuCahaya, partikel debu/kilau) di adegan mana pun. Bintang malam boleh.
- Label adegan (badge kiri atas) berganti bersih: label lama hilang dulu, baru label baru muncul. Jangan dua tulisan bertumpuk.
- Saat Nabi ﷺ diam/menerima wahyu/akan bersabda: sahabat berdiri bersedekap dan MENUNDUK (kepalaTundukHormat), bukan
  berpaling atau membelakangi beliau, dan bukan membungkuk dalam seperti rukuk.
- Teks layar menyala kata demi kata MENGIKUTI waktu ucapan narator (scripts/waktu_kata.py, jalankan sesudah
  susun_asbab.py). Jangan dibagi rata, karena kata akan mendahului suara saat ada jeda (mis. "Sebagian berkata:").
- Sujud: telapak di samping kepala, telunjuk sejajar telinga, siku terangkat dari tanah (shalat-2/4, shalat-3/0).
- Tidak ada lapisan bintang/partikel yang diam di layar: saat kamera bergerak atau orang lewat, ia tidak ikut bergerak
  sehingga tidak logis. Bintang cukup dari lukisan latar (ikut bergerak bersama kamera).
- Cek rekaman narator: ElevenLabs kadang menyelipkan potongan kata berikutnya di jeda antar kalimat ("Se-", "Pa-",
  "Lalu," dobel). Periksa energi suara di setiap jeda (lihat waktu.json) dan bisukan potongan itu sebelum render.
- Narasi masa lalu (mis. pembangunan Ka'bah oleh Nabi Ibrahim) jangan ditampilkan di atas latar masa kini (Ka'bah
  berkiswah). Pakai latar zamannya; para nabi tetap hanya cahaya, diletakkan tepat di tempat yang dikisahkan (di atas batu).
- "Maka turunlah firman Allah" sesudah sahabat bertanya/mengusulkan: wahyu turun di tempat yang sama, sahabat menunduk.
- Bila tokoh/cahaya harus menempel pada benda di latar, kunci kamera (zoom tetap) agar efek kedalaman tidak menggesernya.
- Siluet bercahaya harus menapak tanah/benda yang benar (bukan di atas alas bangunan sehingga tampak melayang).
- Benda tambahan yang dibawa tokoh (batu dsb.) tidak perlu digambar terpisah; cukup bentuk siluet/pose (keputusan pemilik).
- Tokoh non-Muslim tidak memegang benda yang terbaca simbol kitab/agama (gulungan dsb.); pemuka Yahudi 2:135 memakai berdebat/5 (tangan terlipat).

## Sampul (mulai 2:189, untuk semua kisah baru)
- Setiap naskah wajib punya `sampul`: `{"judul": "...", "latar": "<adegan tokoh utama>", "frame": N}`.
- Sampul tampil 0,5 detik di depan video (juga jadi thumbnail): ASBABUN NUZUL, judul kisah, QS <surah> : <ayat>, PART n + sub (Kisahnya / Jawaban dari Allah / Pelajaran untuk kita), titik penanda part.
- Latar sampul = adegan yang menampilkan tokoh utama cerita; tokoh tetap sesuai ATURAN-TOKOH.
- Durasi narasi maksimal 54,5 detik (55 − 0,5 sampul); susun_asbab memeriksanya.
- File gambar sampul: `out/sampul/asbab-<kisah>-part-N.png` (frame 0).
