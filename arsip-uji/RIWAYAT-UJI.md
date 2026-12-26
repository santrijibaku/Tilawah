# Riwayat uji gerak/animasi video (Remotion) — 26 Desember 2026

Cabang: `skill-remotion` (dibuat dari `claude/friendly-babbage-wfkiuz`). Cabang video yang sedang tayang TIDAK diubah.
Semua ini UJI COBA, belum dipakai di video yang tayang.

## 1. Skill terpasang (di .claude/skills/)
| Skill | Sumber | Commit | Isi |
|---|---|---|---|
| 7 skill resmi Remotion (best-practices, markup, captions, multimedia, render, studio, docs) | remotion-dev/skills v4.0.551 | 2e29497 | panduan resmi; markup memuat aturan teks Arab (dir=rtl, animasi per kata), light leaks, transisi |
| gsap-animation | notedit/happy-skills (MIT) | 8946b3a | GSAP + Remotion: timeline, DrawSVG, SplitText, easing |
Semua sudah dipindai: hanya markdown dan contoh kode. Skill Remotion lain (maps, saas, license, create, elements, interactivity, upgrade) sengaja tidak dipasang.
Catatan khusus: `.claude/skills/gsap-animation/rules/catatan-tilawah.md` (Arab: pecah per KATA, jangan per huruf).

## 2. Uji A — UjiHidup (`src/UjiHidup.tsx`, video `arsip-uji/uji-hidup.mp4`)
Adegan kartu "Sabda Rasulullah" (teks hadis Riyadus no. 5), 10 detik, 1080x1920.
Isi: latar gradasi yang bernapas, debu emas, kartu masuk dengan pegas lalu melayang halus, kata Arab satu per satu (blur ke tajam + pendar emas), terjemah per kata dengan sorot emas, dua sapuan cahaya (light leak).
Temuan: light leak terlalu kuat memutihkan kartu → opasitas diturunkan (0,28/0,22) dan hanya digambar saat bergerak; kartu masih agak memucat sebentar sekitar detik ke-1.
Perbandingan dengan video yang sudah tayang: `arsip-uji/banding-lama-vs-baru.mp4`.

## 3. Uji B — UjiGsap (`src/UjiGsap.tsx`, video `arsip-uji/uji-gsap.mp4`)
Adegan yang sama, geraknya diatur satu timeline GSAP: bingkai emas tipis digambar (DrawSVG), kata Arab per kata (stagger + pendar), garis emas, terjemah naik dari balik "topeng" (overflow hidden), kata sorot berubah emas.
Temuan: (1) memberi skala pada kata di dalam topeng terpotong → sorot hanya warna; (2) cara kerja: timeline GSAP dibuat berhenti lalu `seek(frame/fps)` tiap frame; (3) tidak memakai light leak supaya kartu tidak memutih.
Belum diuji: SplitText per kata otomatis, MorphSVG, bunyi/suara, video penuh 60 detik.


## 3b. Uji C — UjiKarakter (`src/UjiKarakter.tsx`, video `arsip-uji/uji-karakter.mp4`)
Potongan kisah Ma'n bin Yazid (Riyadus no. 5 / hadist 40), 15,34–28,30 detik (12,97 detik). Teks, urutan adegan, dan suara = yang sudah tayang (diambil dari `hadist.json` dan `narasi-lengkap.mp3`), tidak diubah.
Dipelajari dari video referensi pihak lain (hanya TEKNIK, bukan gambar): kamera bergerak berlapis (parallax), satu adegan satu makna, tekstur kertas, subtitle kapsul gelap dengan kata kunci emas, Arab besar.
Karakter baru "santri langit" (dirancang sendiri, tetap TANPA WAJAH sesuai arahan ustadz): badan bervolume dengan bayangan dan cahaya tepi, gamis + dalaman krem dengan garis emas (warna brand), sorban berlapis/peci, jenggot, lengan dua ruas dengan manset emas, tangan, sandal, bayangan di tanah, napas, ayun kain, berjalan (naik-turun + condong), berbalik badan, gestur menegur, menunduk.
Latar: masjid siang (kubah, menara, tanah berubin berperspektif, langit), rumah sore (jendela, berkas cahaya, lentera, permadani). Kamera dolly, parallax 5 lapis, debu cahaya, vinyet, tekstur kertas.
Temuan: daun palem latar depan menutupi kepala tokoh → dipindah ke sudut atas; tanda baca subtitle sempat terpisah dari kata → diperbaiki; sky agak hijau-pucat karena tekstur kertas → tekstur dikurangi.
Belum diuji: wajah (sengaja tidak), adegan sabda/kartu, lonjakan ke seluruh 60 detik, transisi antaradegan selain crossfade 9 frame.


## 3c. Uji D — UjiKedalaman (`src/UjiKedalaman.tsx`, video `arsip-uji/uji-kedalaman.mp4`)
Pemilik akun menilai Uji C masih datar (kedalaman dan perspektif belum diadaptasi). Benar: Uji C hanya parallax dan lantai berperspektif; tokoh sejajar satu bidang, tampak depan, kamera setinggi mata.
Perbaikan di Uji D, potongan sama (hadist 40, 15,34–28,30 s, teks dan suara lama):
- Proyeksi perspektif sungguhan: tiap tokoh punya jarak (z); ukuran dan posisi kaki dihitung dari jarak; kamera bergerak maju (dolly) dan menggeser, jadi parallax tokoh benar-benar berubah.
- Tokoh dilihat dari BELAKANG (Yazid besar di depan, over-the-shoulder), tokoh kecil di kejauhan, Ma'n berjalan dari jauh MENDEKAT kamera lalu berbalik dan berjalan MENJAUH (mengecil).
- Lantai: garis ubin menyatu di cakrawala, baris ubin bergerak mengikuti kamera; kabut tipis di latar jauh; rumah: permadani berperspektif, tokoh depan besar, tiang buram di tepi.
Temuan: bingkai awal Yazid terpotong saat kamera terlalu dekat → jarak kamera dikurangi. Keterbatasan: tokoh hanya punya pandangan depan dan belakang (belum samping/tiga perempat); belum ada close-up dan transisi bermakna selain pudar silang; jalan masih sederhana.


## 3d. Uji E — UjiSinema (`src/UjiSinema.tsx`, `src/TokohYaw.tsx`, video `arsip-uji/uji-sinema.mp4`)
Permintaan pemilik akun: tingkatkan sudut pandang tokoh, lalu close-up, transisi, dan gerak kamera (zoom, tilt naik/turun, kombinasi dengan pandangan burung). Potongan sama (hadist 40, 15,34–28,30 s), teks dan suara lama.
- Karakter `TokohYaw`: sudut pandang kontinu 0°–180° (depan, tiga perempat, samping, belakang). Lebar badan, jubah dalaman, jenggot, hidung profil, ekor sorban, dan langkah kaki berubah mengikuti sudut. Tokoh bisa berputar melalui profil.
- Close-up: zoom ke tangan saat serah-terima kantong (latar menjadi buram), dan zoom akhir ke Ma'n yang menunduk.
- Gerak kamera: dolly maju, zoom, tilt naik (dari lantai ke tokoh), tilt turun (dari jendela/balok ke tokoh) dengan sedikit roll, crane naik hingga pandangan burung.
- Pandangan burung: denah dari atas (masjid berkubah, rumah, palem, jalur emas bertitik), tokoh dilihat dari atas bergerak mengikuti jalur ke pintu rumah.
- Transisi: whip pan (geser cepat dengan blur searah), crane/tilt (bidang gambar miring ke belakang lalu pudar ke denah), dive-zoom (menyelam ke pintu rumah lalu pudar ke interior).
Temuan: ekor sorban di sudut tiga perempat sempat menutupi wajah (diperbaiki dengan posisi ekor menurut sudut); filter blur membuat render lebih lama (± 2 menit untuk 13 detik).
Keterbatasan: gerak tangan masih kaku (dua ruas), profil wajah masih sederhana, tokoh belum berjalan dengan kaki terlihat jelas, tilt memakai transformasi 2D (bukan 3D sungguhan), denah dari atas masih sederhana.


## 3e. Uji F — UjiTenang (`src/UjiTenang.tsx`, video `arsip-uji/uji-tenang.mp4`)
Umpan balik pemilik akun atas Uji E: "Bikin pusing pergerakan kameranya" + minta gerak tubuh tokoh lebih rapi dan mulus.
Perubahan (potongan, teks, dan suara sama):
- Kamera: hanya satu gerak pelan per adegan. Dibuang: whip pan, tilt naik/turun, roll, kemiringan 3D saat crane, dive-zoom cepat. Zoom close-up hanya 1,5x (bukan 2,7x) dengan latar sedikit buram. Pergantian adegan = pudar lembut (lewat gelap singkat) dan pudar silang ke denah.
- Tubuh tokoh (`TokohYaw`): siklus langkah sinus (naik-turun halus 2x per langkah), pinggul goyang, badan sedikit condong saat berjalan dan saat menjangkau, bahu dan lengan mengayun berlawanan kaki, kaki terangkat saat melangkah, kepala menstabilkan diri (tidak ikut terguncang), napas dan goyang diam yang sangat halus, lengan naik-turun pelan mengikuti napas.
Aturan yang dipelajari: gerak kamera cukup satu jenis per adegan, lambat (lebih dari 1,5 detik), tanpa roll; transisi cepat/whip dihindari untuk penonton Shorts.
Catatan: UjiSinema (Uji E) tetap disimpan sebagai pembanding "terlalu banyak gerak".

## 4. Cara menjalankan ulang
- `npm ci` lalu `npx remotion studio` (komposisi `UjiHidup`, `UjiGsap`), atau render: `npx remotion render src/index.ts UjiGsap out/uji-gsap.mp4`.
- Di sandbox Claude: tambahkan `--browser-executable=/usr/bin/google-chrome` (unduhan Chrome Remotion diblokir). Render 10 detik ± 1 menit.
- Dependensi tambahan di cabang ini: `@remotion/effects@4.0.549` dan `gsap@3.15.1` (sudah di package.json).

## 5. Alat lain yang diteliti dan TIDAK dipasang (alasan)
- Everything Claude Code (ECC): kerangka komunitas; SEO-nya untuk situs web, bukan akun sosial.
- Skill Perplexity: butuh kunci API; saya sudah punya pencarian web.
- HyperFrames (HeyGen): HTML→video; tidak perlu pindah dari Remotion; boleh diuji berdampingan nanti.
- Firecrawl: pengambil data situs, nilai kecil untuk kita; tidak cocok untuk media sosial; kunci API dimasukkan sendiri oleh pemilik.
- Graphify: peta pengetahuan kode/dokumen; manfaat kecil, ubah pengaturan Claude Code.
- Composio: penghubung 1000+ aplikasi; kebutuhan sudah tertutup Windsor + Buffer + ElevenLabs.
- jcode: pengganti Claude Code di terminal; tidak relevan. "Hyperphy": tidak ditemukan skill dengan nama itu.
- Kandidat animasi lain (belum dipasang): LottieFiles motion-design, Motion Graphics Skill Pack (charlie947, 15 skill), GSAP resmi greensock/gsap-skills (untuk web).

## 5b. Aturan yang dipegang (instruksi pemilik akun, 26 Des 2026)
- Teks lama JANGAN diubah (Arab, terjemah, caption, sumber).
- Tiru TEKNIK video referensi, bukan bentuk gambarnya (orang/benda/logo/suara). Tokoh dan benda dirancang sendiri.
- Aturan tokoh ustadz tetap: Nabi dan malaikat tidak digambar sebagai figur; sahabat boleh dengan adab (di sini tanpa wajah).

## 6. Keputusan yang masih menunggu
- Pilih tampilan mana (A, B, atau video lama) untuk kartu sabda Riyadus; bila dipilih, terapkan lewat cabang kerja dan hanya dengan izin.
- Jangan pecah teks Arab per huruf.

## 3f. Uji F2 dan F3 — UjiTenang2 / UjiTenang3 (26 Des)
Umpan balik: zoom ekstrem masih bikin pusing; transisi tiru lampiran; bird's-eye kurang hidup; video **berkedip**; tokoh/objek/latar kurang detail ("hampir seperti 3D"); transisi harus menandakan dunia cerita berdasarkan kitab; bird's-eye jangan full atas.
- **F2 (`uji-tenang-2.mp4`)**: zoom 1,2x, transisi sobekan kertas + titik halftone, bird's-eye top-down hidup. Hasil: BERKEDIP.
- **Penyebab kedip**: tekstur kertas dibuat dengan filter SVG feTurbulence layar penuh yang kadang tidak ter-render -> kecerahan loncat 160<->195. **Solusi**: tekstur dibakar jadi PNG (`public/brand/kertas.png`, dibuat dengan numpy) dan dipasang lewat `<Img>` multiply. Uji kedip: rata-rata kecerahan per frame, tidak ada lonjakan balik.
- **F3 (`uji-tenang-3.mp4`, `src/UjiTenang3.tsx`, `src/TokohDetail.tsx`)**: tokoh detail (volume gradien silinder, lipatan jubah, sabuk dengan ujung, leher, telinga, sorban berlapis, sandal, tangan berjari, lengan berlengan lebar, manset emas; tetap tanpa wajah); latar: lantai kotak-kotak berperspektif; bird's-eye MIRING (60->47 derajat) dengan bangunan kotak berdinding, lengkung, jendela, kubah berbayang, menara, palem, kambing, jamaah berjalan, air mancur; transisi **balik halaman kitab** (adegan jadi halaman berbingkai emas lalu dibalik dari kanan ke kiri, menyingkap adegan berikut).
- **Pelajaran teknis**: (1) jangan pakai CSS 3D (perspective/rotateX) untuk tanah karena menimpa elemen lain; hitung proyeksi miring sendiri di SVG. (2) Render video yang memakai CSS 3D (balik halaman) harus `--concurrency=1 --image-format=png`; dengan concurrency 2 + JPEG, frame bagian balik halaman berpetak-petak (5x2).

## 3g. Uji G — Uji3D (26 Des): tokoh dan dunia 3D sungguhan (three.js)
Umpan balik F3: zoom ekstrem hilangkan; bentuk manusia tidak seperti manusia; yang dimaksud detail = menyerupai manusia 3D dengan gerak dan bentuk mulus.
- Teknologi: `three` + `@react-three/fiber` + `@remotion/three` (render dengan `--gl=angle`, SwiftShader jalan di sandbox, ~1 detik/frame).
- `src/Dunia3D.tsx`: manusia berkerangka (proporsi ±7,5 kepala, bahu, leher, kepala, telinga, sorban berlapis/peci, jenggot; lengan 2 ruas dengan IK sehingga tangan mencapai target; tangan berjari; siklus langkah dari jarak tempuh; jubah kain yang bergoyang saat melangkah, sabuk, lis emas), masjid (fasad lengkung runcing hasil extrude, kubah, 2 menara), rumah, palem, lentera, kambing, air mancur, lantai ubin bertekstur, ruang dalam (rak kitab, karpet, lampu gantung, sinar jendela bayangan).
- `src/Uji3D.tsx`: koreografi berdasarkan waktu `tg`; kamera pelan: jarak 9 m, fov 32, gerak maks ±0,6 m; pandangan burung miring (±50°); transisi balik halaman kitab (Halaman). Tanpa tekstur kertas PNG (sering hilang saat render paralel).
- Pelajaran: render 3D + CSS 3D Halaman harus `--concurrency=1`; render paralel membuat frame berpetak dan tekstur `<Img>` kadang hilang (kedip). Bercak hitam di wajah = rambut yang menembus kepala dan bayangan sorban; diatasi dengan menghapus rambut dan mematikan bayangan sorban.
- Ide lanjutan: model siap pakai (Microsoft Rocketbox, MIT) berformat FBX + animasi; wajah harus dikosongkan (aturan ustadz).

## 3h. Uji H — Rocketbox (Microsoft, MIT) hibrida
- Cara: avatar Male_Adult_01 (kerangka Biped + animasi jalan/diam/gerak bicara) dimuat dengan FBXLoader; pakaian asli disembunyikan, gamis/sorban/peci dibuat sendiri dan ditempel ke tulang.
- Hasil: gerak jalan dan napas lebih alami daripada kerangka prosedural, TETAPI kepala Rocketbox berwajah (hidung, mata, bibir) → melanggar aturan tokoh tanpa wajah; gamis tempelan belum pas (celah badan-rok, lengan); butuh banyak penyesuaian per tokoh.
- Pelajaran teknis: `ThreeCanvas` memakai frameloop "demand" → objek yang dimuat async baru tampil di frame berikutnya (still tunggal kosong; video benar). Root FBX sudah berskala 0.01 → pakai scale 0.01 pada primitive. Tekstur TGA tidak terbaca FBXLoader.
- Kesimpulan sementara: tetap pakai `Manusia` prosedural (Dunia3D) untuk video; Rocketbox hanya dipertimbangkan jika wajah bisa dihaluskan polos dan pakaian dirapikan.
- Video: arsip-uji/uji-rocketbox.mp4

## 3i. Uji 3D v2 — gerak dihaluskan dan disesuaikan cerita
- Perbaikan: langkah kaki mengikuti jarak dengan percepatan/perlambatan (tidak meluncur); kantong selalu dipegang tangan yang membawanya (Yazid → laki-laki di masjid → Ma'n → dibawa ke dada); kepala menoleh mendahului badan; sedikit menunduk saat menyerahkan/menerima; Ma'n datang dari luar layar; rumah didekatkan agar Ma'n sempat tiba sebelum adegan dalam rumah; kambing digeser dari jalur.
- Video: arsip-uji/uji-3d-v2.mp4. Teks, narasi, kamera tidak diubah.

## 3j. Uji 3D v3 — detail objek + transisi sapuan cahaya (belajar dari 2 video referensi)
- Teknik dipelajari: (1) detail ditambah bertahap pada adegan yang sama (tanah datar → relief → batu → bangunan), (2) tekstur relief (normal/bump/roughness) membuat benda low-poly terlihat nyata, (3) transisi berupa garis cahaya tipis yang menyapu layar, cepat dan bersih, (4) kedalaman lewat debu/atmosfer. Ilustrasi/objek referensi TIDAK ditiru.
- Diterapkan: `src/Detail3D.tsx` — tekstur batu + peta relief (masjid, rumah, menara), tenun kain pada gamis, bayangan lembut di kaki, tangga, tembok rendah, bangku, guci, keranjang kurma, tenda kain, kerikil/rumput kecil, debu melayang, berkas cahaya; transisi `Sapu` (garis emas 14 frame) menggantikan balik-halaman yang dinilai terlalu berlebihan.
- Video: arsip-uji/uji-3d-v3.mp4. Lonjakan terang di frame 228 & 291–292 = sapuan cahaya/pembuka adegan, bukan kedip.

## 3k. Uji 3D v4 — model tokoh diperbaiki + teknik dari 5 video referensi (cabang `riyadus-3d`)
Umpan balik pemilik: "peci mengambang dll". Diperiksa dengan foto dekat 4 sudut (komposisi `UjiTokoh`).
- Tokoh (`Manusia`): peci dulu melayang ±1 cm di atas kepala → kini duduk membungkus kepala (bawah tepat di atas telinga, sedikit miring ke belakang, tepi emas di bawah). Kepala dibuat dari profil putar (mulus, dagu menyempit) sehingga lipatan rahang hilang. Rambut pendek di belakang/samping (kepala tidak botak). Telinga lebih kecil. Bola bahu diturunkan dan dipipihkan (tidak menonjol). Sorban turun ke dahi. Tekstur kain lebih halus.
- Teknik baru: batu pasir potong (blok tak sama panjang, lapisan endapan, nat, tepi gompal, pori, noise berlapis + peta tonjolan) untuk rumah dan masjid; noise pada lantai (pasir tertiup, bagian aus); jendela kisi rapat (mashrabiya); daun pintu kayu berukir bintang delapan, terbuka menempel dinding; bayangan lembut (PCF soft); pendar lampu (sprite aditif, pengganti bloom yang ringan); color grading ringan (saturasi/kontras + gradasi hangat).
- Render dengan `scripts/render_bagi.sh` 4 proses: 389 frame = 113 detik. Lonjakan kecerahan hanya di frame sapuan cahaya (95–105, 228–236, 293–299), sama dengan v3.
- Video: arsip-uji/uji-3d-v4.mp4. Teks dan narasi tidak diubah.

## 3l. Uji 3D v5 — objek realis, tekstur foto Poly Haven, kain tokoh (cabang `riyadus-3d`)
Umpan balik pemilik: "Perbaiki dulu objek-objeknya. Bikin karakter realis seperti contoh tanpa menghilangkan ciri khas santri langit." Lalu: "Pelajari skill dari video itu" (5 alat membangun dunia 3D).
- Alat dari video: Poly Haven dipakai (tekstur dan HDRI CC0, gratis). Hunyuan3D-2, UniRig, dan MapAnything butuh GPU sehingga tidak bisa jalan di sini. mcp-for-blender tidak diperlukan.
- Objek baru (`src/Objek3D.tsx`): pohon kurma (batang bersisik, pelepah berdaun, tandan kurma), guci tanah liat, keranjang anyaman berisi kurma, bangku kayu, kantong kain berikat, lentera besi gantung (api + pendar), kambing (bulu, tanduk, menunduk makan, tanpa mata), kolam air mancur batu, tenda kain bergaris.
- Tekstur foto (`public/polyhaven`, CC0): batu pasir untuk masjid, rumah, dan lantai; kayu untuk bangku; linen untuk gamis. HDRI gurun `goegap` dipakai sebagai cahaya pantul. Semua tekstur dimuat dulu sebelum render dimulai agar tidak ada frame kosong.
- Tokoh: lipatan kain jatuh di jubah (makin dalam ke keliman), keliman bergelombang, lis emas ikut bentuk jubah (tidak melayang), tekstur linen + kilau kain, rambut/jenggot bertekstur helai, lilitan sorban bertekstur, peci sedikit lebih rendah. Ciri santri langit tetap: tanpa wajah, sorban/peci, lis emas, warna gamis.
- Render 4 proses: 389 frame. Lonjakan kecerahan hanya di frame sapuan cahaya (95–105, 230–238, 293–298).
- Video: arsip-uji/uji-3d-v5.mp4; foto periksa: tokoh-v5.png, objek-v5.png. Teks dan narasi tidak diubah.

## 3m. Video 40 penuh versi 3D (cabang `riyadus-3d`)
Pemilik: "Lanjut buat 40 penuh"; "hook di depan, baru tokoh 3D sebagai pengantar sebentar, lanjut cerita"; "untuk Rasul jangan cuma sinar saja, mungkin agak ada bentuk supaya dikenal"; "tambahkan nama Muhammad Arab", kecil, di tengah tubuh cahaya, atas-bawah.
- Komposisi `Hadist3D40` (`src/Video3D40.tsx`): teks, kartu sabda, label, dan suara diambil utuh dari `HadistShorts` (mode `tanpaLatar`). Yang diganti hanya latar 3D di bawahnya. Teks diberi kotak gelap lembut agar terbaca; isinya tidak berubah.
- Bidikan mengikuti kalimat:
  - hook: dinar di karpet, dekat lalu dari samping;
  - Yazid memegang kantong dinar;
  - kisah di masjid (sama dengan v5);
  - sabda: Yazid dan Ma'n berjalan lalu berdiri menunduk di depan masjid, menghadap **sosok cahaya Rasulullah ﷺ** (bentuk jubah dan sorban dari cahaya, tanpa wajah) dengan kaligrafi **محمد** di atas dan **ﷺ** di bawah, kecil di tengah tubuh cahaya;
  - pelajaran dan penutup: dinar dari tiga sudut.
  Semua pergantian memakai sapuan cahaya.
- Koin dinar baru (`Koin3D`), sosok cahaya (`SosokNur3D`), kaligrafi nama (`NamaNur3D`).
- Render 4 proses: 1826 frame dalam 16 menit 25 detik. Lonjakan kecerahan hanya di frame sapuan.
- Disambung dengan `scripts/gabung_hook.sh`: hook (0–9 detik), tokoh pengantar `pembuka-3d.mp4` (5,4 detik), lalu cerita. Hasil: `out/hadist-40-3d.mp4` (66 detik). Versi tanpa pengantar: `out/hadist-40-3d-kisah.mp4`.
- Sosok cahaya Rasulullah ﷺ PERLU DIPERIKSA USTADZ sebelum tayang.

## 3n. Uji 3D v6 — belajar dari video "5 hal yang saya ubah" (cabang `riyadus-3d`)
Video referensi (Blender × Claude, kafe): (1) gerak dari rumus → rekaman gerak asli (Mixamo), (2) kamera diam → seperti lensa asli (latar kabur + goyang tangan), (3) warna polos → tekstur dan cahaya Poly Haven, (4) tokoh menembus kursi → ada batas, (5) suara pas momennya (langkah, cangkir, laci kasir, uang). Gambarnya tidak ditiru.
- (2) Lensa: `DepthOfField` (@react-three/postprocessing) di `Kanvas`. Fokus pada titik yang dilihat kamera, latar dan depan yang jauh jadi kabur. Goyang tangan halus (`goyang()`): gelombang pelan 2–6 detik, beberapa milimeter, tanpa roll.
- (3) Poly Haven sudah dipakai sejak v5.
- (4) Cek tabrakan: `src/Tabrakan.ts` + `npx tsx scripts/cek_tabrakan.ts`. Ditemukan jamaah latar menembus kolam, lentera, guci, tiang tenda, tembok rendah, dan palem. Jalur diperbaiki: lewat lajur kosong dan celah tembok. Hasil: aman, termasuk antar tokoh.
- (5) Suara (bukan musik): langkah kaki tepat saat kaki menapak (dihitung dari jarak tempuh per langkah 0,52 m), gemerisik kantong dan gemerincing koin saat serah terima. Suara dibuat sintetis (`scripts/buat_sfx.py`, bebas lisensi), pelan di bawah narasi.
- (1) Mixamo butuh akun Adobe pemilik. Belum dipakai.
- Render 4 proses: 389 frame dalam 8 menit 41 detik (±2x lebih lama karena efek lensa). Lonjakan kecerahan hanya di frame sapuan.
- Video: arsip-uji/uji-3d-v6.mp4.

## 3o. Uji 3D v7 — gerak dari rekaman Mixamo, suara langkah dihapus (cabang `riyadus-3d`)
Pemilik: "Suara langkah mengganggu, hilangkan saja. Gerak bisa ambil dari stok gratis Mixamo."
- Suara langkah dihapus. Gemerisik kantong dan gemerincing koin saat serah terima tetap ada.
- Stok Mixamo butuh login akun Adobe, jadi tidak diunduh langsung. Rekaman gerak Mixamo yang ikut di contoh resmi three.js (`Xbot.glb`: walk, idle, agree, headShake) diambil kurvanya dengan `scripts/ambil_mocap.py` → `src/gerak-mocap.json`.
- `Manusia` kini memakai rekaman itu:
  - jalan: naik-turun dan putar pinggul, ayun tangan, gerak kaki (diskalakan supaya satu langkah = 0,52 m, kaki tidak meluncur), goyang kepala;
  - berdiri: pindah berat badan, tangan, dan kepala dari klip diam.
  Bentuk tokoh tidak berubah. Fungsi `isyaratKepala('angguk' | 'geleng', t)` untuk isyarat.
- Adegan rumah: ayah menggeleng pelan saat berkata "bukan kamu yang aku maksud".
- Lensa, goyang tangan, dan cek tabrakan sama dengan v6. Render 389 frame: 7 menit 56 detik. Lonjakan kecerahan hanya di frame sapuan.
- Video: arsip-uji/uji-3d-v7.mp4.

## 3p. Uji 3D v8 — kepala tokoh dipahat (cabang `riyadus-3d`)
Pemilik: "Bisa perbaiki bentuk 3D tokoh, lebih detail muka dll." Pilihan pemilik: pahatan TANPA mata dan mulut (tetap sesuai adab tokoh tanpa wajah).
- Kepala baru (`pahat()` di Dunia3D): bentuk telur, dahi dan alis, ceruk dangkal di bawah alis, batang dan ujung hidung, tulang pipi, garis rahang, dagu. Warna kulit tidak rata: pipi dan hidung sedikit kemerahan. Bahan kulit memakai sheen.
- Rambut dan jenggot mengikuti bentuk kepala: rambut sampai tengkuk dan berhenti di atas telinga; jenggot dari cambang ke rahang dan dagu. Tepinya halus. Telinga dibuat berlekuk, leher sedikit lebih besar.
- Komposisi cek kepala dari dekat: `UjiKepala` (depan, 3/4, samping, belakang; prop `peci`). Hasilnya: arsip-uji/kepala-v8.png.
- Render 389 frame tanpa kedip (lonjakan hanya di frame sapuan). Video: arsip-uji/uji-3d-v8.mp4.
- Pemilik: "Suara koin hilangkan." Gemerincing koin dihapus. Yang tersisa hanya gemerisik kantong saat serah terima. File suara koin dan langkah yang tidak dipakai lagi dihapus dari public/sfx.
- Pemilik: suara kantong juga dihilangkan. Sekarang tidak ada efek suara sama sekali, hanya narasi. `src/Suara3D.tsx` disimpan untuk keperluan nanti.

## 3q. Video 40 penuh versi 3D, pembaruan v8 (cabang `riyadus-3d`)
Pemilik: "Untuk saat ini oke. Render."
- Semua perbaikan v6–v8 diterapkan: efek lensa, goyang tangan, jalur tanpa tabrakan, gerak rekaman Mixamo, kepala dipahat. Tidak ada efek suara (hanya narasi). Teks tidak berubah.
- Ditemukan 1 frame cacat (frame 346): lantai kayu tembus ke atas karpet, karena kedalaman pada efek lensa kurang teliti. Diperbaiki dengan menurunkan lantai kayu 2 cm di bawah karpet. Render ulang penuh 1826 frame (±34 menit). Lonjakan kecerahan hanya di frame sapuan.
- Disambung lagi dengan `scripts/gabung_hook.sh`. Hasil: `out/hadist-40-3d.mp4` (66,2 detik: hook 9,0 + pengantar 5,4 + cerita) dan `out/hadist-40-3d-kisah.mp4` (60,9 detik).
- Sosok cahaya Rasulullah ﷺ tetap PERLU DIPERIKSA USTADZ sebelum tayang.
- Pemilik: "Koin ada yang hilang dalam video." Koin di karpet hanya 1 mm di atas karpet, jadi efek lensa membuat sebagian koin tenggelam. Diperbaiki: karpet diturunkan ke 2 mm, lantai kayu di -2 cm, koin di meja dinaikkan 6 mm. Render ulang penuh. Koin lengkap di semua bidikan; lonjakan kecerahan hanya di frame sapuan. Aturan: beri jarak minimal ±1 cm antara benda tipis dan permukaan di bawahnya bila memakai efek lensa.

## 3r. Uji 3D v9: tokoh tidak kaku, lukis berlapis, render lebih cepat, fisika dan pencari jalan (cabang `riyadus-3d`)
Pemilik: pelajari video "17.780 bentuk, 7.000 helai rambut"; "masih terlalu kaku" (gerak, jubah, bentuk badan, kepala); cari skill di GitHub; sekalian skill render cepat; pelajari video "20 repo GitHub gratis".
- **Lukis berlapis** (dari video 17.780 bentuk): kulit kepala dari ribuan sapuan airbrush lembut (belang halus, rona tipis, bayangan rahang, pori-pori) + tonjolan pori. Rambut 3.500 helai dan jenggot 4.500 helai dibuat satu per satu, meruncing dan melengkung. TIDAK ada bayangan di daerah mata (percobaan pertama tampak seperti mata/alis, jadi dihapus).
- **Tidak kaku** (aturan dari skill GitHub `WinkLore/cartoon-shorts-kit`, MIT: kepala bergerak 40–50% dari badan, miring 3–6°, tangan tidak lurus seperti tiang):
  - tiap tokoh punya irama sendiri;
  - berat badan pindah kiri-kanan dan badan atas miring berlawanan;
  - napas mengangkat bahu;
  - kepala menoleh, menunduk, dan memiring pelan;
  - tangan sedikit ke depan dengan siku menekuk;
  - keliman jubah tertinggal saat badan bergeser;
  - lengan baju dari kain berkerut (bukan pipa);
  - ada pundak dari leher ke bahu;
  - pipi lebih bulat dan muka kurang datar.
- **Render cepat** (cara dari skill GitHub `mhdibrahimcn/fast-video-render`, MIT: ukur dulu, perbaikan murah dulu, cek mutu dengan SSIM). Mesin ini 4 CPU tanpa GPU. Mode bawaan baru: penghalus tepi SMAA + kabur lensa setengah resolusi.
  - Per frame: 8,2 → 5,2 detik (−37%). SSIM 0,99 dibanding mode lama.
  - Bayangan lunak vs biasa: tidak berbeda waktunya.
  - Uji v9 (389 frame): 6 menit 1 detik (v8: 7 menit 56 detik). Mode lama masih ada: `--props='{"mode":"a"}'`.
- **Dari video "20 repo"**, yang belum kita punya dan bisa jalan tanpa GPU:
  - **Rapier** (fisika, Apache-2.0): `scripts/fisika_koin.mts`. Dinar dijatuhkan dari genggaman dan dari mulut kantong, memantul, lalu diam. Koin yang berdiri di tepinya dijatuhkan ulang. Hasil di `src/koin-fisika.json` (prop `fisika` di `Koin3D`), dipakai di video 40.
  - **Recast** (pencari jalan, MIT): `scripts/cari_jalur.mts x1 z1 x2 z2 [lapang]` mencari jalan memutari benda dengan jarak aman 0,3 m.
  - Lainnya (TRELLIS, ComfyUI, ACE-Step, Blender, Unity, Godot) butuh GPU atau program lain, atau tidak sesuai (musik perlu izin ustadz; suara sudah memakai ElevenLabs).
- Koin karpet di video 40 kini 5 mm di atas karpet (sebelumnya melayang ±1 cm setelah karpet diturunkan).
- Kedip v9: hanya di frame sapuan dan frame 213 (tokoh latar lewat di belakang Ma'n, wajar).
