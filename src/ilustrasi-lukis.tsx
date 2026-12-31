import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, Loop, OffthreadVideo, random, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {FilterKedalaman, KameraKonteks} from './kamera';
import {ModeHalus, SAPU, SAPU_AWAL} from './transisi';
import infoMajelis from '../public/latar-ai/majelis/info.json';
import infoBerbalik from '../public/latar-ai/berbalik/info.json';
import infoShalat1 from '../public/latar-ai/shalat-1/info.json';
import infoShalat2 from '../public/latar-ai/shalat-2/info.json';
import infoShalat3 from '../public/latar-ai/shalat-3/info.json';
import infoBerdebat from '../public/latar-ai/berdebat/info.json';
import infoJalan from '../public/latar-ai/jalan-v2/info.json';
import infoJalanTua from '../public/latar-ai/jalan-tua/info.json';
import infoWarga from '../public/latar-ai/warga/info.json';
import infoIhramTawaf from '../public/latar-ai/ihram-tawaf/info.json';
import infoIhramSai from '../public/latar-ai/ihram-sai/info.json';
import infoBerbisik from '../public/latar-ai/berbisik/info.json';
import infoCelairJalan from '../public/latar-ai/celair-jalan/info.json';
import infoNajran from '../public/latar-ai/najran/info.json';
import infoUmar from '../public/latar-ai/sahabat/umar/info.json';
import infoKerja from '../public/latar-ai/kerja/info.json';
import infoRumah from '../public/latar-ai/rumah/info.json';
import infoIstri from '../public/latar-ai/istri/info.json';
import infoPingsan from '../public/latar-ai/pingsan/info.json';
import infoMakan from '../public/latar-ai/makan/info.json';
import infoGembira from '../public/latar-ai/gembira/info.json';

// Ilustrasi "lukis": latar lukisan AI + tokoh sprite lukisan yang dianimasikan per frame.
// Adab: Rasulullah ﷺ, para nabi dan Jibril hanya berupa cahaya. Sahabat yang disebut namanya hanya boleh
// tampil lewat lembar sprite KHUSUS miliknya (daftar & pengaman: src/data/sahabat.json, dicek scripts/susun_asbab.py);
// orang-orang biasa ditampilkan dengan wajah tertutup bayangan (sudah begitu dari gambarnya).
// Kunci latar diawali "lukis_" agar ilustrasi lama (2:144 dsb.) tidak berubah.

const klem = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// kontak: rentang x (piksel gambar) bagian tokoh yang menyentuh tanah (dihitung scripts/kontak.py)
type Info = {w: number; h: number; kepala: number; tumit?: number; kanan?: number; kontak?: number[][]; mendarat?: boolean};
// siklus: lembar jalan dari video (banyak frame); perGambar & maju menggantikan nilai bawaan Pejalan
type Lembar = {folder: string; info: Info[]; siklus?: {perGambar: number; maju: number}};

const MAJELIS: Lembar = {folder: 'majelis', info: infoMajelis};
const BERBALIK: Lembar = {folder: 'berbalik', info: infoBerbalik};
const S1: Lembar = {folder: 'shalat-1', info: infoShalat1};
const S2: Lembar = {folder: 'shalat-2', info: infoShalat2};
const S3: Lembar = {folder: 'shalat-3', info: infoShalat3};
// 0: ahli kitab berbicara (hadap kiri), 1: tokoh tua bersedekap (hadap kiri), 2: tokoh tua berbalik pergi,
// 3: lelaki Arab menjelaskan (hadap kanan), 4: lelaki Arab mendengarkan (hadap kanan)
const DEBAT: Lembar = {folder: 'berdebat', info: infoBerdebat};
// Siklus jalan 8 gambar, hadap kanan: lelaki Arab (baju putih) dan tokoh tua (jubah cokelat, kain kepala abu-abu)
// Siklus jalan 42 frame dari video (Kling, latar hijau dihapus): tangan berayun menyilang kaki.
// 24 fps asli -> 1,25 frame video per gambar; kaki yang menapak bergeser 13,1 px/gambar.
// Variasi warna pakaian untuk figuran yang memakai lembar sama (agar tidak tampak kembar)
const WARNA_PAKAIAN = [
  undefined,
  'sepia(0.55) hue-rotate(-12deg) saturate(1.3) brightness(0.78)', // jubah cokelat muda, selendang kemerahan
  'sepia(0.45) hue-rotate(28deg) saturate(0.85) brightness(0.82)', // jubah zaitun (bukan biru: biru khusus Yahudi)
];

// Warna pakaian tetap per kelompok, supaya tiap kelompok konsisten di semua adegan:
// - Yahudi Madinah: biru tua + selendang abu (lembar berdebat/0, apa adanya)
// - Nasrani Najran: merah marun gelap bersulam
// - Muslim/sahabat/warga Madinah: putih-krem & cokelat tanah, TIDAK biru
const WARNA_TETAP: Record<string, string> = {
  'berbisik/0': 'grayscale(0.6) sepia(0.8) saturate(1.4) brightness(0.88)', // warga berbisik: biru -> cokelat zaitun
  'berbisik/4': 'grayscale(0.6) sepia(0.8) saturate(1.4) brightness(0.88)', // warga berdiri: biru -> cokelat zaitun
  'najran/4': 'hue-rotate(-28deg) saturate(1.05) brightness(0.72)', // anggota Najran: oranye -> marun
};
// warna seragam per kelompok: Yahudi selalu biru (seperti cendekiawan Yahudi DEBAT 0), Najran merah/marun
const BIRU_YAHUDI = 'hue-rotate(185deg) saturate(0.75) brightness(0.78)';
const ASLI = 'saturate(1)'; // menolak WARNA_TETAP, pakai warna asli sprite
const MERAH_NAJRAN = 'sepia(0.35) hue-rotate(-38deg) saturate(2.4) brightness(0.72)';
const GELAP_NAJRAN = 'grayscale(0.5) brightness(0.5)';
const PUTIH_SAHABAT = 'grayscale(0.85) sepia(0.35) brightness(1.18)';
const warnaTetap = (g: Gambar) => WARNA_TETAP[`${g.l.folder}/${g.i}`];
const JALAN: Lembar = {folder: 'jalan-v2', info: infoJalan as Info[], siklus: {perGambar: 1.25, maju: 13.1}};
const JALAN_TUA: Lembar = {folder: 'jalan-tua', info: infoJalanTua};
// Uji gaya cel anime + cat air (26 Des 2026): siklus jalan 8 gambar, hadap kanan, lelaki bersorban
const CELAIR_JALAN: Lembar = {folder: 'celair-jalan', info: infoCelairJalan};
// Warga pasar: 0 bicara (hadap kanan), 1 mendengar (hadap kiri), 2 pedagang kurma, 3 pembawa kendi (hadap kiri), 4 tua bertongkat
const WARGA: Lembar = {folder: 'warga', info: infoWarga};
// jamaah berihram (2 kain putih tanpa jahitan, kepala terbuka): thawaf = bahu kanan terbuka (idhthiba'), sa'i = kedua bahu tertutup
const IHRAM_TAWAF: Lembar = {folder: 'ihram-tawaf', info: infoIhramTawaf};
const IHRAM_SAI: Lembar = {folder: 'ihram-sai', info: infoIhramSai};
// Berbisik: 0 berbisik (hadap kanan), 1 menutup mulut tertawa (hadap kiri), 2 tertawa tertahan (hadap kiri),
// 3 bersedekap (hadap kanan), 4 berdiri (hadap kanan)
const BISIK: Lembar = {folder: 'berbisik', info: infoBerbisik};
// Rombongan Nasrani Najran (semua menghadap kiri): 0 bicara, 1 bersedekap, 2 menunjuk, 3 tangan tertaut, 4 tangan di dada
const NAJRAN: Lembar = {folder: 'najran', info: infoNajran};
// Lembar khusus sahabat: HANYA untuk tokoh itu, HANYA di adegan yang terdaftar di src/data/sahabat.json
const UMAR: Lembar = {folder: 'sahabat/umar', info: infoUmar};
// 2:187 (tokoh umum, wajah tertutup bayangan; nama sahabat tidak disebut di ayat -> "seorang sahabat Anshar")
// Petani Anshar: 0 menarik tali timba (hadap kanan), 1 membawa ember (kanan), 2 mencangkul (kanan),
// 3 memikul keranjang kurma (kanan), 4 mengusap keringat (tiga perempat)
const KERJA: Lembar = {folder: 'kerja', info: infoKerja};
// Petani di rumah: 0 bertanya (hadap kiri), 1 duduk lelah, 2 terkantuk, 3 tertidur bersandar, 4 tertidur berbaring
const RUMAH: Lembar = {folder: 'rumah', info: infoRumah};
// Istri (busana longgar & khimar panjang, wajah tertutup bayangan): 0 menjawab (hadap kanan),
// 1 pergi membawa keranjang (hadap kiri), 2 kembali membawa mangkuk (hadap kanan), 3 berlutut menaruh mangkuk (kanan),
// 4 berdiri dari belakang
const ISTRI: Lembar = {folder: 'istri', info: infoIstri};
// 0 pusing, 1 roboh, 2 pingsan terbaring, 3 penolong berlari (hadap kiri), 4 penolong berlutut (hadap kiri)
const PINGSAN: Lembar = {folder: 'pingsan', info: infoPingsan};
// Duduk makan: 0 makan kurma, 1 minum, 2 berdoa, 3 petani memecah roti, 4 orang tua berbicara
const MAKAN: Lembar = {folder: 'makan', info: infoMakan};
// Gembira: 0 mengangkat tangan, 1 dua orang berpelukan, 2 petani tangan di dada, 3 orang tua tertawa, 4 pemuda berjalan memanggil (kanan)
const GEMBIRA: Lembar = {folder: 'gembira', info: infoGembira};

type Gambar = {l: Lembar; i: number};

/* ---------- Kamera: latar + isi bergerak pelan bersama ---------- */

// Latar lukis yang sudah dihidupkan jadi video (public/latar-gerak/<latar>.mp4): nama -> jumlah frame klip (30 fps)
const LATAR_GERAK: Record<string, number> = {'masjid-luar': 150};
const gayaLatar: React.CSSProperties = {position: 'absolute', left: -20, top: 0, width: 1120, height: 1920, objectFit: 'cover'};
// Klip diputar berulang; di tiap sambungan ujung klip dilebur ke awal klip supaya tidak ada lompatan
const LatarGerak: React.FC<{latar: string; frame: number}> = ({latar, frame}) => {
  const f = useCurrentFrame();
  const X = 20;
  const P = frame - X - 2;
  const src = staticFile(`latar-gerak/${latar}.mp4`);
  const k = f % P;
  const lebur = f >= P && k < X ? 1 - k / X : 0;
  return (
    <>
      <Loop durationInFrames={P}><OffthreadVideo src={src} muted style={gayaLatar} /></Loop>
      {lebur > 0 ? (
        <AbsoluteFill style={{opacity: lebur}}>
          <Loop durationInFrames={P}><Sequence durationInFrames={X}><OffthreadVideo src={src} muted startFrom={P} style={gayaLatar} /></Sequence></Loop>
        </AbsoluteFill>
      ) : null}
    </>
  );
};

// Kamera cerita: tiap titik [frame, zoom, x, y] = titik (x, y) gambar tampil di tengah layar dengan zoom itu
// (dorong ekstrem ke benda, tarik mundur, dsb.). Dibatasi supaya tepi gambar tidak pernah terlihat.
type TitikKamera = [number, number, number, number];
const transformJalur = (jalur: TitikKamera[], f: number) => {
  const fs = jalur.map((j) => j[0]);
  const ez = {...klem, easing: Easing.inOut(Easing.cubic)};
  const z = Math.max(1, interpolate(f, fs, jalur.map((j) => j[1]), ez));
  const x = Math.min(1080 - 540 / z, Math.max(540 / z, interpolate(f, fs, jalur.map((j) => j[2]), ez)));
  const y = Math.min(1920 - 960 / z, Math.max(960 / z, interpolate(f, fs, jalur.map((j) => j[3]), ez)));
  return `translate(${540 - x * z}px, ${960 - y * z}px) scale(${z})`;
};

const Panggung: React.FC<{
  latar: string; durasi: number; redup?: boolean; children?: React.ReactNode;
  zoom?: [number, number]; geser?: [number, number]; titik?: string; gelapBawah?: number; jalur?: TitikKamera[];
}> = ({latar, durasi, redup, children, zoom = [1.0, 1.07], geser = [-14, 14], titik = '50% 62%', gelapBawah = 0.78, jalur}) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, Math.max(1, durasi)], zoom, {...klem, easing: Easing.inOut(Easing.quad)});
  const x = interpolate(f, [0, Math.max(1, durasi)], geser, klem);
  const kam = React.useContext(KameraKonteks);
  const idFilter = `kedalaman-${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#120d08'}}>
      <AbsoluteFill style={jalur ? {transform: transformJalur(jalur, f), transformOrigin: '0 0'} : {transform: `translateX(${x}px) scale(${z})`, transformOrigin: titik}}>
        {kam ? <FilterKedalaman id={idFilter} latar={latar} kam={kam} /> : null}
        <div style={{position: 'absolute', inset: 0, filter: kam ? `url(#${idFilter})` : undefined}}>
          {LATAR_GERAK[latar] ? <LatarGerak latar={latar} frame={LATAR_GERAK[latar]} /> : <Img src={staticFile(`latar-ai/${latar}.png`)} style={gayaLatar} />}
        </div>
        {children}
      </AbsoluteFill>
      {/* gelap di bawah agar teks kalimat terbaca */}
      <AbsoluteFill
        style={{background: `linear-gradient(180deg, rgba(14,10,6,0) 58%, rgba(14,10,6,${gelapBawah * 0.75}) 70%, rgba(14,10,6,${gelapBawah}) 100%)`}}
      />
      {redup ? <AbsoluteFill style={{backgroundColor: '#1A140F', opacity: 0.4}} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- Tokoh sprite ---------- */

type Jangkar = 'tumit' | 'tengah' | 'kepala';

const titikJangkar = (d: Info, jangkar: Jangkar) =>
  jangkar === 'kepala' ? d.kepala : jangkar === 'tumit' ? (d.tumit ?? 0) : ((d.tumit ?? 0) + (d.kanan ?? d.w)) / 2;

// Bayangan kontak: gelap pekat & sempit tepat di bawah telapak kaki, supaya tokoh terasa menapak tanah
const BayanganKontak: React.FC<{x0: number; x1: number; y: number; skala: number; opacity?: number}> = ({x0, x1, y, skala, opacity = 1}) => {
  const lebar = Math.abs(x1 - x0);
  const pad = lebar * 0.18 + 10 * skala;
  const tinggi = Math.max(9, 26 * skala);
  return (
    <div
      style={{
        position: 'absolute', left: Math.min(x0, x1) - pad, top: y - tinggi * 0.55, width: lebar + 2 * pad, height: tinggi, borderRadius: '50%', opacity,
        background: 'radial-gradient(ellipse at center, rgba(14,8,2,0.62) 0%, rgba(14,8,2,0.32) 45%, rgba(14,8,2,0) 72%)',
      }}
    />
  );
};

// Bagian tubuh yang digerakkan di dalam satu gambar (kepala mengangguk, tangan bergerak): elips bertopeng lembut
// (tepi memudar, bukan potongan keras) yang diputar pada titik sendi. Koordinat dalam piksel gambar asli.
export type Bagian = {cx: number; cy: number; rx: number; ry: number; px: number; py: number; sudut: number};
const topeng = (b: Bagian, k: number, balik: boolean) =>
  `radial-gradient(${b.rx * k}px ${b.ry * k}px at ${b.cx * k}px ${b.cy * k}px, ${balik ? 'transparent' : '#000'} 62%, ${balik ? '#000' : 'transparent'} 100%)`;

const Sprite: React.FC<{g: Gambar; x: number; y: number; skala: number; jangkar?: Jangkar; opacity?: number; cermin?: boolean; kontak?: boolean; bagian?: Bagian[]}> = ({
  g, x, y, skala, jangkar = 'tumit', opacity = 1, cermin, kontak = true, bagian,
}) => {
  const d = g.l.info[g.i];
  const halusS = React.useContext(ModeHalus);
  const fS = useCurrentFrame();
  const ax = titikJangkar(d, jangkar);
  const kiri = cermin ? x - (d.w - ax) * skala : x - ax * skala;
  const keLayar = (px: number) => (cermin ? kiri + (d.w - px) * skala : kiri + px * skala);
  return (
    <>
      {kontak
        ? (d.kontak ?? []).map(([a, b], k) => <BayanganKontak key={k} x0={keLayar(a)} x1={keLayar(b)} y={y} skala={skala} opacity={opacity} />)
        : null}
      {bagian && bagian.length ? (
        <div style={{position: 'absolute', left: kiri, top: y - d.h * skala, width: d.w * skala, height: d.h * skala, opacity,
          transform: cermin ? 'scaleX(-1)' : undefined,
          filter: `${halusS ? `url(#didih${Math.floor(fS / 2) % 3}) ` : ''}drop-shadow(0 4px 4px rgba(0,0,0,0.28))`}}>
          <Img src={staticFile(`latar-ai/${g.l.folder}/${g.i}.png`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%',
            maskImage: bagian.map((b) => topeng(b, skala, true)).join(', '), WebkitMaskImage: bagian.map((b) => topeng(b, skala, true)).join(', '),
            maskComposite: 'intersect', WebkitMaskComposite: 'source-in'}} />
          {bagian.map((b, k) => (
            <Img key={k} src={staticFile(`latar-ai/${g.l.folder}/${g.i}.png`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%',
              maskImage: topeng(b, skala, false), WebkitMaskImage: topeng(b, skala, false),
              transformOrigin: `${b.px * skala}px ${b.py * skala}px`, transform: `rotate(${b.sudut}deg)`}} />
          ))}
        </div>
      ) : (
      <Img
        src={staticFile(`latar-ai/${g.l.folder}/${g.i}.png`)}
        style={{
          position: 'absolute', left: kiri, top: y - d.h * skala, width: d.w * skala, height: d.h * skala, opacity,
          transform: cermin ? 'scaleX(-1)' : undefined,
          // mode halus: garis tokoh "mendidih" halus (ganti tiap 2 frame) agar terasa digambar tangan
          filter: `${halusS ? `url(#didih${Math.floor(fS / 2) % 3}) ` : ''}drop-shadow(0 4px 4px rgba(0,0,0,0.28))`,
        }}
      />
      )}
    </>
  );
};

// Bayangan lonjong di tanah
const BayanganTanah: React.FC<{x: number; y: number; lebar: number; opacity?: number}> = ({x, y, lebar, opacity = 0.45}) => (
  <div
    style={{
      position: 'absolute', left: x - lebar / 2, top: y - lebar * 0.06, width: lebar, height: lebar * 0.14, borderRadius: '50%',
      background: `radial-gradient(ellipse at center, rgba(20,12,4,${opacity}) 0%, rgba(20,12,4,0) 70%)`,
    }}
  />
);

// Urutan pose: tiap pose mulai di frame tertentu; pose baru memudar masuk di atas pose lama
// (pose lama tetap utuh di bawah sampai pose baru penuh, agar tidak "tembus pandang").
// Gerak "hidup" berporos di telapak kaki (kaki tetap di tanah): napas, goyang badan pelan,
// dan bila sedang berbicara, ayunan kecil yang lebih cepat.
const TokohUrutan: React.FC<{
  urutan: {g: Gambar; mulai: number}[]; x: number; y: number; skala: number; jangkar?: Jangkar; pudar?: number; tunda?: number;
  cermin?: boolean; goyang?: number; bicara?: boolean; hormatKe?: number; warna?: string; lembut?: boolean;
}> = ({urutan, x, y, skala, jangkar, pudar = 13, tunda = 0, cermin, goyang = 0.45, bicara, hormatKe, warna, lembut}) => {
  const f = useCurrentFrame() - tunda;
  let k = 0;
  for (let i = 0; i < urutan.length; i++) if (f >= urutan[i].mulai) k = i;
  const sekarang = urutan[k];
  // pergantian pose sebagai gerak: bentuk lama "melar/menyusut" ke bentuk baru (merunduk, turun, bangkit,
  // berbalik) dengan percepatan & perlambatan, sambil gambar baru muncul
  const p = k === 0 ? 1 : interpolate(f, [sekarang.mulai, sekarang.mulai + pudar], [0, 1], {...klem, easing: Easing.inOut(Easing.cubic)});
  const dLama = k > 0 ? urutan[k - 1].g.l.info[urutan[k - 1].g.i] : null;
  const dBaru = sekarang.g.l.info[sekarang.g.i];
  const rasio = (a: number, b: number) => Math.min(1.8, Math.max(0.55, a / b));
  // lembut: ganti gestur tangan saja (badan tetap) -> tanpa melar/menyusut, hanya lebur halus
  const rx = dLama && !lembut ? rasio(dLama.w, dBaru.w) : 1;
  const ry = dLama && !lembut ? rasio(dLama.h, dBaru.h) : 1;
  const sxBaru = rx + (1 - rx) * p, syBaru = ry + (1 - ry) * p;
  const sxLama = 1 + (1 / rx - 1) * p, syLama = 1 + (1 / ry - 1) * p;
  const opBaru = interpolate(p, lembut ? [0, 0.7] : [0, 0.55], [0, 1], klem);
  const opLama = interpolate(p, lembut ? [0.3, 1] : [0.35, 1], [1, 0], klem);
  const fase = x * 0.37;
  const napas = 1 + 0.008 * Math.sin((f + fase) / 13);
  let miring = (hormatKe !== undefined ? 0.4 : 1) * (goyang * Math.sin((f + fase) / 37) + 0.25 * goyang * Math.sin((f + fase) / 11));
  let angguk = 0;
  if (bicara) {
    // berbicara: kalimat demi kalimat (bergerak saat bicara, jeda sejenak), anggukan kecil pada tekanan kata
    const kalimat = 0.5 + 0.5 * Math.sin((f + fase) / 41);
    const aktif = interpolate(kalimat, [0.25, 0.5], [0, 1], klem);
    miring += aktif * (0.35 * Math.sin(f / 9) + 0.15 * Math.sin(f / 4.3));
    angguk = aktif * 0.006 * Math.max(0, Math.sin(f / 5.5));
  }
  if (hormatKe !== undefined) {
    // reaksi kepada Nabi ﷺ (cahaya): sesekali menunduk hormat ke arah cahaya, lalu tegak kembali
    const arah = hormatKe < x ? -1 : 1;
    const siklus = 210, t = ((f + fase * 3) % siklus + siklus) % siklus;
    const tunduk = t < 60 ? Math.sin((t / 60) * Math.PI) : 0;
    miring += arah * 2.2 * tunduk;
  }
  const geserBayang = hormatKe !== undefined ? (hormatKe < x ? 1 : -1) * 70 * skala : 60 * skala * (cermin ? -1 : 1);
  const lapis = (d: React.ReactNode, sx: number, sy: number) => (
    <div style={{position: 'absolute', inset: 0, transformOrigin: `${x}px ${y}px`, transform: `scale(${sx}, ${sy})`}}>{d}</div>
  );
  return (
    <div
      style={{
        position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: `${x}px ${y}px`,
        transform: `rotate(${miring}deg) scaleY(${napas - angguk})`,
      }}
    >
      <BayanganTanah x={x + geserBayang} y={y} lebar={420 * skala} />
      <div style={{position: 'absolute', inset: 0, filter: warna}}>
        {k > 0 && p < 1 ? (
          <div style={{position: 'absolute', inset: 0, filter: warna ? undefined : warnaTetap(urutan[k - 1].g)}}>
            {lapis(<Sprite g={urutan[k - 1].g} x={x} y={y} skala={skala} jangkar={jangkar} cermin={cermin} opacity={opLama} />, sxLama, syLama)}
          </div>
        ) : null}
        <div style={{position: 'absolute', inset: 0, filter: warna ? undefined : warnaTetap(sekarang.g)}}>
          {lapis(<Sprite g={sekarang.g} x={x} y={y} skala={skala} jangkar={jangkar} opacity={k === 0 ? 1 : opBaru} cermin={cermin} />, k === 0 ? 1 : sxBaru, k === 0 ? 1 : syBaru)}
        </div>
      </div>
    </div>
  );
};

// Kehadiran Rasulullah ﷺ TANPA sosok: cahaya setinggi orang (berdiri/duduk) yang menerpa tanah & orang
// di sekitarnya, kolam cahaya di tanah, jejak kaki di pasir menuju tempat beliau, butiran cahaya naik.
// Bentuknya hanya tiang cahaya lembut, bukan siluet manusia.
// bentuk: pose lain untuk siluet (mis. shalat, membawa batu); hadap: paksa arah hadap; lingkup: skala cahaya sekitar
const HadirNabi: React.FC<{x: number; tanah?: number; duduk?: boolean; kuat?: number; jejak?: 'kiri' | 'kanan'; sinar?: boolean; tinggiP?: number; lebarP?: number;
  bentuk?: {l: Lembar; i: number; t: number}; hadap?: 'kiri' | 'kanan'; lingkup?: number}> = ({
  x, tanah = 1215, duduk, kuat = 1, jejak, sinar = true, tinggiP, lebarP, bentuk, hadap, lingkup = 1,
}) => {
  const f = useCurrentFrame();
  // berdiri: tiang cahaya tinggi & ramping (setinggi orang dewasa di adegan); duduk: lebih rendah & lebar
  // tinggiP/lebarP: samakan dengan tinggi tokoh lain di adegan supaya terasa SOSOK bercahaya (bukan titik)
  // masukan pemilik + izin ustadz (27 Des 2026): SILUET TUBUH BERCAHAYA (tanpa wajah/detail) di dalam cahaya memanjang
  const tinggi = tinggiP ?? (duduk ? 460 : 700);
  const lebar = lebarP ?? (duduk ? 360 : 280);
  const intiP = false;
  const hadapKiri = hadap ? hadap === 'kiri' : x > 540; // menghadap ke arah para sahabat (di sisi tengah layar)
  // duduk: siluet menghadap depan (lembar ulama/2: duduk di bantal, tangan menerangkan) -> para sahabat duduk melingkar
  // di depan beliau, jadi arah hadap & jaraknya jelas. Lebih besar dari sahabat: berwibawa (masukan pemilik)
  const sil = bentuk ?? (duduk ? {l: MAKAN, i: 2, t: 310} : {l: BISIK, i: 4, t: 500}); // duduk bersila menghadap depan (pilihan pemilik)
  const dSil = sil.l.info[sil.i];
  const sS = sil.t / (dSil.h - (dSil.tumit ?? 0));
  const srcSil = staticFile(`latar-ai/${sil.l.folder}/${sil.i}.png`);
  const pusatY = tanah - tinggi * 0.55;
  const denyut = 0.92 + 0.08 * Math.sin(f / 17);
  const langkah = jejak ? Array.from({length: 8}).map((_, i) => {
    const arah = jejak === 'kiri' ? -1 : 1;
    const sk = 1 - i * 0.07;
    return {x: x + arah * (110 + i * 46) + (i % 2 === 0 ? -10 : 10), y: tanah + 30 - i * 20, s: sk, o: Math.max(0, 0.5 - i * 0.05)};
  }) : [];
  return (
    <>
      {langkah.map((l, i) => (
        <div key={i} style={{
          position: 'absolute', left: l.x - 20 * l.s, top: l.y - 8 * l.s, width: 40 * l.s, height: 16 * l.s, borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(52,32,14,0.9) 0%, rgba(52,32,14,0.45) 55%, rgba(52,32,14,0) 78%)', opacity: Math.min(1, l.o * 1.6),
        }} />
      ))}
      <Cahaya x={x} y={pusatY} r={540 * lingkup} warna="#FFD58A" kuat={0.85 * kuat} denyut={0.06} />
      {sinar ? <Sinar x={x} y={pusatY} r={560 * lingkup} warna="#FFE9B8" kuat={0.4 * kuat} /> : null}
      {/* terpaan cahaya di tanah & kaki orang-orang sekitar */}
      <div style={{
        position: 'absolute', left: x - 620 * lingkup, top: tanah - 210 * lingkup, width: 1240 * lingkup, height: 330 * lingkup, borderRadius: '50%', mixBlendMode: 'screen',
        background: 'radial-gradient(ellipse, rgba(255,214,140,0.42) 0%, rgba(255,214,140,0.16) 45%, rgba(255,214,140,0) 70%)', opacity: kuat * denyut,
      }} />
      {/* kolam cahaya di tanah */}
      <div style={{
        position: 'absolute', left: x - 230 * lingkup, top: tanah - 34 * lingkup, width: 460 * lingkup, height: 78 * lingkup, borderRadius: '50%', mixBlendMode: 'screen',
        background: 'radial-gradient(ellipse, rgba(255,244,214,0.95) 0%, rgba(255,224,160,0.5) 40%, rgba(255,214,140,0) 72%)', opacity: kuat * denyut,
      }} />
      {/* tiang cahaya setinggi orang: lembut, tanpa bentuk tubuh */}
      <div style={{
        position: 'absolute', left: x - lebar / 2, top: tanah - tinggi - 40, width: lebar, height: tinggi + 60, borderRadius: '50%', mixBlendMode: 'screen',
        background: duduk
          ? 'radial-gradient(ellipse 50% 50% at 50% 55%, rgba(255,252,236,0.98) 0%, rgba(255,240,200,0.7) 35%, rgba(255,226,160,0.2) 62%, rgba(255,214,140,0) 75%)'
          : 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255,252,236,0.98) 0%, rgba(255,242,206,0.8) 45%, rgba(255,226,160,0.25) 68%, rgba(255,214,140,0) 80%)',
        filter: 'blur(8px)', opacity: Math.min(1, 1.15 * kuat * denyut),
      }} />
      {intiP ? (
        // inti cahaya yang lebih padat: terasa ada sosok yang hadir, tetap tanpa garis/bentuk tubuh & wajah
        <div style={{
          position: 'absolute', left: x - lebar * 0.32, top: tanah - tinggi * 0.92, width: lebar * 0.64, height: tinggi * 0.92, borderRadius: '50% 50% 40% 40%', mixBlendMode: 'screen',
          background: 'radial-gradient(ellipse 50% 50% at 50% 55%, rgba(255,255,248,1) 0%, rgba(255,248,224,0.85) 50%, rgba(255,236,190,0) 100%)',
          filter: 'blur(14px)', opacity: Math.min(1, kuat * denyut),
        }} />
      ) : null}
      {/* siluet tubuh bercahaya: bentuk dari pose (topeng alfa), diisi cahaya putih-keemasan, tepi lembut, tanpa detail wajah */}
      <div style={{
        position: 'absolute', left: x - (dSil.w * sS) / 2, top: tanah - (dSil.h - (dSil.tumit ?? 0)) * sS, width: dSil.w * sS, height: dSil.h * sS,
        transform: hadapKiri ? 'scaleX(-1)' : undefined, opacity: Math.min(1, kuat * 1.05),
        filter: 'blur(2.5px) drop-shadow(0 0 14px rgba(255,236,180,0.95)) drop-shadow(0 0 34px rgba(255,214,140,0.8))',
      }}>
        <div style={{
          position: 'absolute', inset: 0,
          background: `linear-gradient(180deg, rgba(255,255,250,1) 0%, rgba(255,248,226,1) ${50 + 4 * Math.sin(f / 19)}%, rgba(255,230,170,0.95) 100%)`,
          WebkitMaskImage: `url(${srcSil})`, maskImage: `url(${srcSil})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%',
        }} />
      </div>
      <Butiran jumlah={14} warna="#FFF3D0" atas={tanah - tinggi - 80} bawah={tanah} naik ukuran={4} />
    </>
  );
};

// Sudut pandang Rasulullah ﷺ: kamera seolah dari tempat beliau, cahaya hangat buram di tepi depan layar
const CahayaDepan: React.FC<{sisi: 'kiri' | 'kanan'}> = ({sisi}) => {
  const f = useCurrentFrame();
  const x = sisi === 'kiri' ? -10 : 1090;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{
        position: 'absolute', left: x - 560, top: 1150 - 700, width: 1120, height: 1400, borderRadius: '50%', mixBlendMode: 'screen',
        background: 'radial-gradient(ellipse, rgba(255,246,220,0.95) 0%, rgba(255,222,150,0.55) 35%, rgba(255,214,140,0) 68%)',
        filter: 'blur(24px)', opacity: 0.9 + 0.08 * Math.sin(f / 19),
      }} />
    </AbsoluteFill>
  );
};

// Debu kecil yang mengepul saat telapak kaki mendarat
const Debu: React.FC<{x: number; y: number; umur: number; skala: number}> = ({x, y, umur, skala}) => {
  const t = umur / 16;
  if (t < 0 || t > 1) return null;
  return (
    <>
      {[-1.2, -0.5, 0.3, 1.0, 1.6].map((a, i) => {
        const r = (5 + 16 * t) * skala * (0.8 + 0.12 * i);
        return (
          <div
            key={i}
            style={{
              position: 'absolute', left: x + a * 22 * skala * (0.4 + t) - r, top: y - 6 * skala - 14 * t * skala * (1 + (i % 2)) - r, width: 2 * r, height: 2 * r,
              borderRadius: '50%', background: 'radial-gradient(circle, rgba(214,182,136,0.55) 0%, rgba(214,182,136,0) 70%)', opacity: 0.9 * (1 - t),
            }}
          />
        );
      })}
    </>
  );
};

// Tokoh berjalan dengan siklus N gambar (8 gambar lukis, atau puluhan frame dari video).
// Badan maju dengan kecepatan sepadan panjang langkah, jadi telapak kaki tidak terlihat meluncur;
// bayangan kontak & debu muncul di kaki yang menapak.
const Pejalan: React.FC<{
  l: Lembar; x0: number; y: number; skala: number; mulai?: number; arah?: 1 | -1; perGambar?: number; majuPerGambar?: number;
  opacity?: number; fase?: number; debu?: boolean; selesai?: number; warna?: string;
}> = ({l, x0, y, skala, mulai = 0, arah = 1, warna, perGambar: pgBawaan = 4, majuPerGambar: majuBawaan = 34, opacity: opasitas = 1, fase: faseBawaan = 0, debu = true, selesai}) => {
  const fNyata = useCurrentFrame() - mulai;
  const halus = React.useContext(ModeHalus);
  if (fNyata < 0) return null;
  const n = l.info.length;
  const video = !!l.siklus;
  const perGambar = l.siklus?.perGambar ?? pgBawaan;
  const majuPerGambar = l.siklus?.maju ?? majuBawaan;
  const fase = Math.round((faseBawaan * n) / 8); // fase dulu dalam satuan 1/8 siklus
  const modN = (k: number) => ((k % n) + n) % n;
  // berhenti: tokoh yang sama berhenti tepat pada pose kaki merapat, lalu diam bernapas
  const rapat = (d: Info) => (video ? (d.kanan ?? d.w) - (d.tumit ?? 0) : d.w);
  const berdiri = l.info.map((d, i) => [rapat(d), i]).sort((a, b) => a[0] - b[0]).slice(0, video ? 4 : 2).map((x) => x[1]);
  let henti = selesai;
  if (henti !== undefined) {
    for (let t = henti; t < henti + n * perGambar + 2; t++) {
      if (berdiri.includes(modN(Math.floor(t / perGambar) + fase))) { henti = t; break; }
    }
  }
  // mode halus (kit-3d): mulai melangkah dengan percepatan & berhenti dengan perlambatan; langkah kaki
  // mengikuti jarak tempuh (g), jadi kaki tidak meluncur. Posisi berhenti tetap sama dengan versi lama.
  const RAMP_A = halus ? 10 : 0, RAMP_B = halus ? 12 : 0;
  const stopNyata = henti !== undefined ? henti + RAMP_A / 2 + RAMP_B / 2 : undefined;
  const jarak = (t: number) => {
    if (!halus) return t;
    let g = t < RAMP_A ? (t * t) / (2 * RAMP_A) : t - RAMP_A / 2;
    if (henti !== undefined) {
      const t1 = henti + RAMP_A / 2 - RAMP_B / 2;
      if (t > t1) { const u = Math.min(t - t1, RAMP_B); g = t1 - RAMP_A / 2 + u - (u * u) / (2 * RAMP_B); }
    }
    return g;
  };
  const diam = stopNyata !== undefined && fNyata >= stopNyata;
  const f = diam ? (henti as number) : jarak(fNyata);
  const opacity = opasitas;
  const v = (majuPerGambar * skala) / perGambar;
  const langkahKe = Math.floor(f / perGambar) + fase;
  const idx = modN(langkahKe);
  const x = x0 + arah * v * f;
  const cermin = arah < 0;
  const fDiam = diam ? fNyata - (stopNyata as number) : 0;
  // lembar 8 gambar: di 2 frame terakhir tiap gambar, gambar berikutnya memudar masuk (in-between lembut),
  // dan badan sedikit berayun mengikuti langkah. Lembar video sudah halus, tidak perlu.
  const dalam = f - Math.floor(f / perGambar) * perGambar;
  const lebur = diam || video ? 0 : Math.max(0, (dalam - (perGambar - 3)) / 3);
  const idxBerikut = modN(idx + 1);
  const fasaLangkah = ((f / perGambar + fase) / (n / 2)) * Math.PI * 2;
  const ayun = diam || video ? 0 : 0.7 * Math.sin(fasaLangkah) * arah;
  // mode halus: ancang-ancang (condong ke belakang) sebelum melangkah, condong maju lalu tegak saat berhenti
  const condong = !halus ? 0
    : arah * (interpolate(fNyata, [0, 6, 12], [-1.4, -0.4, 0.5], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      * (stopNyata !== undefined && fNyata >= stopNyata ? 0 : 1)
      + (stopNyata !== undefined ? interpolate(fNyata - stopNyata, [0, 6, 14, 24], [0.5, 1.3, -0.3, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * (fNyata >= stopNyata ? 1 : 0) : 0));
  const goyang = (diam ? 0.5 * Math.sin(fDiam / 31) * Math.min(1, fDiam / 20) : ayun) + condong;
  const napas = diam ? 1 + 0.008 * Math.sin(fDiam / 13) : 1;
  // posisi kaki depan (yang baru mendarat), di koordinat layar
  const kakiDepan = (i: number, xKepala: number) => {
    const d = l.info[i];
    const kt = d.kontak ?? [];
    if (!kt.length) return xKepala;
    const [a, b] = kt[kt.length - 1];
    const tengah = (a + b) / 2 - d.kepala;
    return xKepala + arah * tengah * skala;
  };
  const mendarat = (i: number) => (video ? !!l.info[i].mendarat : i === 0 || i === 4);
  const debuAktif: {x: number; umur: number}[] = [];
  if (debu) {
    const jangkau = Math.ceil(16 / perGambar) + 1;
    for (let k = langkahKe; k >= langkahKe - jangkau; k--) {
      const i = modN(k);
      if (!mendarat(i)) continue;
      const fMulai = (k - fase) * perGambar;
      if (fMulai < 0) continue;
      debuAktif.push({x: kakiDepan(i, x0 + arah * v * fMulai), umur: f - fMulai});
    }
  }
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity}}>
      <BayanganTanah x={x} y={y} lebar={300 * skala} opacity={0.3} />
      {debuAktif.map((d, k) => <Debu key={k} x={d.x} y={y} umur={d.umur} skala={skala} />)}
      <div style={{position: 'absolute', inset: 0, transformOrigin: `${x}px ${y}px`, transform: `rotate(${goyang}deg) scaleY(${napas})`, filter: warna}}>
        <Sprite g={{l, i: idx}} x={x} y={y} skala={skala} jangkar="kepala" cermin={cermin} />
        {lebur > 0 ? <Sprite g={{l, i: idxBerikut}} x={x} y={y} skala={skala} jangkar="kepala" cermin={cermin} opacity={lebur} kontak={false} /> : null}
      </div>
    </div>
  );
};

/* ---------- Keramaian: tokoh-tokoh kecil di kejauhan (mengisi latar kosong) ---------- */
// Tiap lajur: orang berjalan berurutan dari xMasuk ke xKeluar, memudar di kedua ujung (masuk/keluar
// dari balik bangunan/bukit). Ukuran mengikuti jarak (lajur jauh lebih kecil). Semua dihitung dari frame.
type Lajur = {y: number; skala: number; arah: 1 | -1; xMasuk: number; xKeluar: number; jarak: number; geser?: number; acak?: number};
const Keramaian: React.FC<{lajur: Lajur[]; durasi: number; warna?: (string | undefined)[]; kunci: string; tepi?: number; l?: Lembar}> = ({
  lajur, durasi, warna = [PUTIH_SAHABAT], kunci, tepi = 70, l = JALAN,
}) => {
  // lembar 8 gambar: 4 frame per gambar, maju sebanding tinggi tokoh (lembar 'jalan' 712 px -> 34 px)
  const pg = l.siklus?.perGambar ?? 4;
  const maju = l.siklus?.maju ?? 34 * (l.info[0].h / 712);
  const f = useCurrentFrame();
  const halusK = React.useContext(ModeHalus);
  const orang: {y: number; el: React.ReactNode}[] = [];
  lajur.forEach((j, li) => {
    const v = (maju * j.skala) / pg;
    const lama = Math.abs(j.xKeluar - j.xMasuk) / v;
    const awal = -(j.geser ?? 0.5) * lama;
    for (let k = 0; awal + k * j.jarak < durasi; k++) {
      const r = random(`${kunci}-${li}-${k}`);
      // mode halus: jarak antarorang di lajur yang sama minimal setengah 'jarak' supaya badan tidak saling tembus
      const mulai = Math.round(awal + k * j.jarak + (r - 0.5) * j.jarak * (halusK ? 0.5 : 0.8));
      const dy = (random(`${kunci}-y-${li}-${k}`) - 0.5) * 2 * (j.acak ?? 5);
      const t = f - mulai;
      if (t < 0 || t > lama + 20) continue;
      const x = j.xMasuk + j.arah * v * t;
      const d = Math.min(Math.abs(x - j.xMasuk), Math.abs(j.xKeluar - x));
      const lewat = j.arah * (x - j.xKeluar) > 0;
      const op = lewat ? 0 : Math.min(1, d / tepi);
      if (op <= 0) continue;
      const sk = j.skala * (0.92 + 0.16 * r) * (1 + dy / 600);
      orang.push({y: j.y + dy, el: (
        <div key={`${li}-${k}`} style={{position: 'absolute', inset: 0, opacity: op}}>
          <Pejalan l={l} x0={j.xMasuk} y={j.y + dy} skala={sk} mulai={mulai} arah={j.arah} fase={Math.floor(r * 40)} debu={false} warna={warna[k % warna.length]} perGambar={pg} majuPerGambar={maju} />
        </div>
      )});
    }
  });
  // mode halus: yang kakinya lebih dekat ke kamera (y lebih besar) digambar paling depan -> tidak tampak saling tembus
  if (halusK) orang.sort((a, b) => a.y - b.y);
  return <>{orang.map((o) => o.el)}</>;
};

/* ---------- Cahaya ---------- */

const Cahaya: React.FC<{x: number; y: number; r: number; warna: string; kuat?: number; denyut?: number}> = ({x, y, r, warna, kuat = 1, denyut = 0.08}) => {
  const f = useCurrentFrame();
  const k = kuat * (1 - denyut + denyut * Math.sin(f / 11));
  return (
    <div
      style={{
        position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', opacity: k,
        background: `radial-gradient(circle, ${warna} 0%, ${warna}88 22%, ${warna}22 50%, ${warna}00 70%)`, mixBlendMode: 'screen',
      }}
    />
  );
};

// Sinar-sinar berputar pelan dari satu titik (dipakai untuk cahaya Nabi ﷺ, tanpa sosok)
const Sinar: React.FC<{x: number; y: number; r: number; warna: string; kuat?: number}> = ({x, y, r, warna, kuat = 0.5}) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', opacity: kuat, mixBlendMode: 'screen',
        background: `repeating-conic-gradient(from ${f * 0.25}deg, ${warna}00 0deg, ${warna}66 6deg, ${warna}00 14deg, ${warna}00 24deg)`,
        WebkitMaskImage: 'radial-gradient(circle, black 0%, rgba(0,0,0,.6) 30%, transparent 68%)',
        maskImage: 'radial-gradient(circle, black 0%, rgba(0,0,0,.6) 30%, transparent 68%)',
      }}
    />
  );
};

// Debu / butiran cahaya melayang
const Butiran: React.FC<{jumlah?: number; warna?: string; atas?: number; bawah?: number; naik?: boolean; ukuran?: number}> = ({
  jumlah = 26, warna = '#FFE2A8', atas = 300, bawah = 1250, naik = false, ukuran = 5,
}) => {
  return null; // gemerlap titik dihapus atas permintaan pemilik (27 Des 2026)

  const f = useCurrentFrame();
  return (
    <>
      {Array.from({length: jumlah}).map((_, i) => {
        const acak = (n: number) => ((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 + 1) % 1;
        const tinggi = bawah - atas;
        const kec = 0.4 + acak(1) * 0.9;
        const y = naik ? bawah - ((acak(2) * tinggi + f * kec * 1.6) % tinggi) : atas + ((acak(2) * tinggi + f * kec * 0.5) % tinggi);
        const x = acak(3) * 1080 + 30 * Math.sin(f / (40 + acak(4) * 30) + i);
        const u = ukuran * (0.5 + acak(5));
        const o = 0.35 + 0.5 * Math.abs(Math.sin(f / 25 + i));
        return (
          <div
            key={i}
            style={{
              position: 'absolute', left: x, top: y, width: u, height: u, borderRadius: '50%', opacity: o,
              background: warna, boxShadow: `0 0 ${u * 3}px ${warna}`,
            }}
          />
        );
      })}
    </>
  );
};

const Burung: React.FC<{y: number; dari?: number}> = ({y, dari = 0}) => {
  const f = useCurrentFrame();
  return (
    <>
      {[0, 1, 2].map((i) => {
        const x = -120 + ((f + dari) * 2.2 + i * 70) % 1400;
        const yy = y + i * 26 + 8 * Math.sin((f + i * 9) / 9);
        const kepak = 8 * Math.sin((f + i * 5) / 2.5);
        return (
          <svg key={i} style={{position: 'absolute', left: x, top: yy}} width={40} height={30} viewBox="-20 -15 40 30">
            <path d={`M-16 ${-kepak * 0.6} Q-8 ${-kepak} 0 2 Q8 ${-kepak} 16 ${-kepak * 0.6}`} stroke="#2a1d14" strokeWidth={2.6} fill="none" strokeLinecap="round" />
          </svg>
        );
      })}
    </>
  );
};

/* ---------- Adegan ---------- */

// Pembuka: Baitul Maqdis saat senja (tanpa tokoh)
const AdeganBaitulMaqdis: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="baitul-maqdis" durasi={durasi} redup={redup} zoom={[1.12, 1.0]} titik="40% 45%">
    <Cahaya x={170} y={580} r={420} warna="#FFC870" kuat={0.55} />
    <Burung y={420} dari={30} />
    <Butiran jumlah={18} atas={600} bawah={1300} />
  </Panggung>
);

// 2:142: Nabi ﷺ (siluet cahaya) mengimami shalat di masjid Madinah menghadap Baitul Maqdis; makmum dilihat dari belakang
const AdeganImamBaitul: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="masjid-dalam" durasi={durasi} redup={redup} zoom={[1.0, 1.06]} titik="50% 58%" geser={[0, 0]}>
    <HadirNabi x={540} tanah={1165} bentuk={{l: BERBALIK, i: 2, t: 268}} tinggiP={175} lebarP={60} kuat={0.75} sinar={false} lingkup={0.18} />
    {[300, 420, 540, 660, 780].map((x, i) => (
      <TokohUrutan key={i} urutan={[{g: {l: BERBALIK, i: 2}, mulai: 0}]} x={x} y={1262 + (i % 2) * 4} skala={[0.385, 0.37, 0.36, 0.39, 0.375][i]} cermin={i % 2 === 1} jangkar="tengah" goyang={0.12} warna={WARNA_JAMAAH[i]} />
    ))}
    <Butiran jumlah={18} atas={250} bawah={1150} />
  </Panggung>
);

// Satu shaf yang berbalik dari arah Baitul Maqdis (kiri) ke arah Ka'bah (kanan)
const AdeganPindahKiblat: React.FC<{durasi: number; redup?: boolean; diam?: boolean; rukuk?: boolean; pembawa?: 'datang' | 'ada'}> = ({durasi, redup, diam, rukuk, pembawa}) => {
  const f = useCurrentFrame();
  // diam: shaf tetap menghadap kiri (Baitul Maqdis), belum berbalik
  const mulai = diam ? 1e6 : Math.round(Math.min(durasi * 0.2, 45));
  const langkah = Math.max(4, Math.min(9, Math.floor((durasi * 0.6) / 5)));
  const urutan = [0, 1, 2, 3, 4].map((i) => ({g: {l: BERBALIK, i}, mulai: i === 0 ? 0 : mulai + (i - 1) * langkah}));
  const akhir = mulai + 4 * langkah;
  const kiri = interpolate(f, [mulai, akhir], [1, 0.15], klem);
  const kanan = interpolate(f, [mulai, akhir + 10], [0.15, 1], klem);
  const xs = pembawa ? [450, 640, 830] : [190, 420, 650, 880];
  // berputar sambil tetap rukuk: sosok rukuk menghadap kiri "memipih" lalu membuka menghadap kanan (Ka'bah)
  const putar = (i: number) => {
    if (!pembawa) {
      const t0 = mulai + i * 5;
      return {
        lama: interpolate(f, [t0, t0 + 9], [1, 0], {...klem, easing: Easing.in(Easing.quad)}),
        baru: interpolate(f, [t0 + 9, t0 + 19], [0, 1], {...klem, easing: Easing.out(Easing.quad)}),
        opL: 1, opB: 1, naik: 0,
      };
    }
    // alami: tiap orang mulai & berputar dengan tempo sendiri; badan menyempit (tampak dari depan), tidak memipih habis
    const tunda = [3, 11, 0, 7][i % 4], lama = [16, 13, 18, 15][i % 4];
    const t0 = mulai + tunda, tm = t0 + lama / 2, t1 = t0 + lama;
    const lebar = interpolate(f, [t0, tm, t1], [1, 0.38, 1], {...klem, easing: Easing.inOut(Easing.sin)});
    return {
      lama: f < tm ? lebar : 0.38, baru: f >= tm ? lebar : 0.38,
      opL: interpolate(f, [tm - 2, tm + 2], [1, 0], klem), opB: interpolate(f, [tm - 2, tm + 2], [0, 1], klem),
      naik: 6 * Math.sin(Math.PI * interpolate(f, [t0, t1], [0, 1], klem)),
    };
  };
  // pembawa: satu shaf berjajar bahu-membahu (dilihat dari samping, menjauh ke belakang), digambar dari yang terjauh
  const jajar = [{x: 640, y: 1082, s: 0.33}, {x: 640, y: 1128, s: 0.36}, {x: 640, y: 1176, s: 0.395}, {x: 640, y: 1228, s: 0.43}];
  const balut = (x: number, sx: number, isi: React.ReactNode, k: React.Key, y = 1212, op = 1, naik = 0) => (
    <div key={k} style={{position: 'absolute', inset: 0, transformOrigin: `${x}px ${y}px`, transform: `translateY(${-naik}px) scaleX(${Math.max(0.001, sx)})`, opacity: sx <= 0.001 ? 0 : op}}>{isi}</div>
  );
  return (
    <Panggung latar="masjid-dalam" durasi={durasi} redup={redup} zoom={[1.03, 1.08]}>
      <Cahaya x={-60} y={900} r={520} warna="#FFE7B0" kuat={0.75 * kiri} />
      <Cahaya x={1140} y={900} r={560} warna="#FFD98A" kuat={0.95 * kanan} />
      {pembawa ? (
        // sahabat pembawa kabar: masuk dari kiri lalu berhenti di sisi shaf (lelaki yang sama dengan adegan sebelumnya)
        <Pejalan l={JALAN} x0={-90} y={1215} skala={0.5} mulai={pembawa === 'datang' ? 12 : -600} selesai={58} fase={1} />
      ) : null}
      {pembawa
        ? jajar.map((p, i) => {
            const u = putar(3 - i);
            const sosok = (cermin: boolean) => <TokohUrutan urutan={[{g: {l: S1, i: 4}, mulai: 0}]} x={p.x} y={p.y} skala={p.s} jangkar="tengah" cermin={cermin} goyang={0.15} />;
            return diam ? (
              <React.Fragment key={i}>{sosok(true)}</React.Fragment>
            ) : (
              <React.Fragment key={i}>
                {balut(p.x, u.lama, sosok(true), 'a', p.y, u.opL, u.naik * p.s * 2)}
                {balut(p.x, u.baru, sosok(false), 'b', p.y, u.opB, u.naik * p.s * 2)}
              </React.Fragment>
            );
          })
        : xs.map((x, i) =>
        rukuk && !diam ? (
          <React.Fragment key={i}>
            {balut(x + 25, putar(i).lama, <TokohUrutan urutan={[{g: {l: S1, i: 4}, mulai: 0}]} x={x + 25} y={1212} skala={0.42} jangkar="tengah" cermin goyang={0.15} />, 'a')}
            {balut(x + 25, putar(i).baru, <TokohUrutan urutan={[{g: {l: S1, i: 4}, mulai: 0}]} x={x + 25} y={1212} skala={0.42} jangkar="tengah" goyang={0.15} />, 'b')}
          </React.Fragment>
        ) : rukuk ? (
          // jamaah sedang rukuk menghadap kiri (Baitul Maqdis)
          <TokohUrutan key={i} urutan={[{g: {l: S1, i: 4}, mulai: 0}]} x={x + 25} y={1212} skala={0.42} jangkar="tengah" cermin goyang={0.15} />
        ) : (
          <TokohUrutan key={i} urutan={urutan} x={x} y={1212} skala={0.48} jangkar="tengah" tunda={i * 2} pudar={Math.min(6, langkah)} />
        ),
      )}
      <Butiran jumlah={20} atas={250} bawah={1150} />
    </Panggung>
  );
};

// 2:142: satu shaf lurus berjajar bahu-membahu, dilihat dari belakang (menghadap Baitul Maqdis, ke dalam layar).
// putar: tiap jamaah berbalik sambil tetap rukuk: belakang -> samping -> depan (menghadap Ka'bah), tempo sendiri-sendiri.
const WARNA_JAMAAH = [undefined, 'grayscale(0.75) brightness(0.97)', 'sepia(0.55) saturate(1.3) brightness(0.78)', 'sepia(0.5) hue-rotate(30deg) saturate(0.7) brightness(0.86)', 'sepia(0.2) saturate(0.8) brightness(1.06)'];
const AdeganShafPutar: React.FC<{durasi: number; redup?: boolean; putar?: boolean; pembawa?: 'datang' | 'ada'}> = ({durasi, redup, putar, pembawa}) => {
  const f = useCurrentFrame();
  const mulai = Math.round(Math.min(durasi * 0.2, 45));
  const xs = [380, 505, 630, 755, 880];
  const tunda = [4, 12, 0, 9, 6], lama = [14, 11, 16, 13, 12], samping = [7, 4, 7, 4, 4], skala = [0.41, 0.4, 0.42, 0.4, 0.41];
  const selesai = mulai + 30;
  const jauh = putar ? interpolate(f, [mulai, selesai], [1, 0.2], klem) : 1;
  const dekat = putar ? interpolate(f, [mulai, selesai + 10], [0.15, 1], klem) : 0.15;
  return (
    <Panggung latar="masjid-dalam" durasi={durasi} redup={redup} zoom={[1.06, 1.06]} titik="50% 58%" geser={[0, 0]}>
      <Cahaya x={540} y={760} r={520} warna="#FFE7B0" kuat={0.7 * jauh} />
      <Cahaya x={540} y={1500} r={620} warna="#FFD98A" kuat={0.8 * dekat} />
      {pembawa ? (
        <Pejalan l={JALAN} x0={-90} y={1225} skala={0.5} mulai={pembawa === 'datang' ? 12 : -600} selesai={38} fase={1} />
      ) : null}
      {xs.map((x, i) => {
        const t0 = mulai + tunda[i], t1 = t0 + lama[i];
        const urutan = putar
          ? [{g: {l: S1, i: 5}, mulai: 0}, {g: {l: S1, i: samping[i]}, mulai: t0}, {g: {l: S1, i: 6}, mulai: t1}]
          : [{g: {l: S1, i: 5}, mulai: 0}];
        return <TokohUrutan key={i} urutan={urutan} x={x} y={1190 + (i % 2) * 6} skala={skala[i]} jangkar="tengah" goyang={0.12} pudar={Math.round(lama[i] * 0.6)} warna={WARNA_JAMAAH[(i + 2) % 5]} />;
      })}
      <Butiran jumlah={20} atas={250} bawah={1150} />
    </Panggung>
  );
};

// Pemakaman Baqi' saat senja; seorang lelaki duduk mendoakan (bukan sahabat yang disebut)
const AdeganMakam: React.FC<{durasi: number; redup?: boolean; cahaya?: boolean}> = ({durasi, redup, cahaya}) => {
  const f = useCurrentFrame();
  const naik = interpolate(f, [0, 40], [0, 1], klem);
  return (
    <Panggung latar="baqi" durasi={durasi} redup={redup} zoom={[1.0, 1.08]} titik="50% 55%">
      <Cahaya x={540} y={640} r={360} warna="#FFB45E" kuat={0.45} />
      <Burung y={330} />
      {cahaya ? (
        <>
          {[
            [215, 1010], [455, 1005], [700, 990], [880, 1050], [600, 1110],
          ].map(([x, y], i) => (
            <Cahaya key={i} x={x} y={y - 40 - ((f * 0.6 + i * 40) % 80)} r={110} warna="#FFF2C8" kuat={naik * (0.55 + 0.2 * Math.sin(f / 13 + i))} />
          ))}
          <Butiran jumlah={34} warna="#FFF4D6" atas={300} bawah={1150} naik ukuran={6} />
          <Cahaya x={540} y={120} r={600} warna="#FFF0C8" kuat={0.4 * naik} />
        </>
      ) : (
        <Butiran jumlah={14} atas={700} bawah={1250} />
      )}
      <TokohUrutan urutan={[{g: {l: S3, i: 4}, mulai: 0}]} x={230} y={1210} skala={0.48} />
    </Panggung>
  );
};

// Majelis: para sahabat duduk menghadap cahaya hangat (Rasulullah ﷺ hanya sebagai cahaya)
const AdeganMajelis: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const posisi: [number, number, number, number][] = [
    // [indeks gambar, x tumit, y tanah, skala]
    [0, 150, 1120, 0.37],
    [2, 430, 1128, 0.37],
    [3, 110, 1205, 0.44],
    [1, 400, 1212, 0.44],
  ];
  return (
    <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.0, 1.06]} geser={[10, -10]}>
      <HadirNabi x={745} tanah={1185} duduk />
      {posisi.map(([i, x, y, sk], k) => (
        <TokohUrutan key={k} urutan={[{g: {l: MAJELIS, i}, mulai: 0}]} x={x} y={y} skala={sk} goyang={0.7} tunda={k * 23} hormatKe={880} />
      ))}
      <Butiran jumlah={24} atas={600} bawah={1250} warna="#FFEBC0" />
    </Panggung>
  );
};

// Wahyu turun: berkas cahaya putih kebiruan dari langit ke atas kota Madinah di malam hari
const AdeganWahyu: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  const turun = interpolate(f, [5, 45], [0, 1], {...klem, easing: Easing.out(Easing.cubic)});
  return (
    <Panggung latar="madinah-malam" durasi={durasi} redup={redup} zoom={[1.0, 1.06]} titik="50% 30%">
      <div
        style={{
          position: 'absolute', left: 540 - 140, top: -40, width: 280, height: 1260 * turun, mixBlendMode: 'screen',
          background: 'linear-gradient(90deg, rgba(190,225,255,0) 0%, rgba(210,235,255,.55) 35%, rgba(255,255,255,.85) 50%, rgba(210,235,255,.55) 65%, rgba(190,225,255,0) 100%)',
          filter: 'blur(10px)', opacity: 0.85 + 0.15 * Math.sin(f / 9),
        }}
      />
      <Cahaya x={540} y={60} r={420} warna="#DDF0FF" kuat={turun} />
      <Cahaya x={540} y={1180} r={330 * turun + 1} warna="#E8F4FF" kuat={turun * 0.9} />
      <Butiran jumlah={30} warna="#E6F4FF" atas={0} bawah={1200} ukuran={5} />
    </Panggung>
  );
};

// Shaf shalat berjamaah: satu rangkaian gerakan shalat penuh, berulang bila adegan panjang
const URUTAN_SHALAT: Gambar[] = [
  {l: S1, i: 0}, {l: S1, i: 1}, {l: S1, i: 2}, {l: S1, i: 3}, {l: S1, i: 4}, {l: S2, i: 0},
  {l: S2, i: 1}, {l: S2, i: 2}, {l: S2, i: 4}, {l: S3, i: 1}, {l: S3, i: 2}, {l: S2, i: 3}, {l: S2, i: 4}, {l: S3, i: 1}, {l: S3, i: 2},
];
// lama tiap pose (frame); pose antara dibuat singkat agar terasa bergerak
const LAMA_SHALAT = [40, 26, 90, 8, 70, 50, 8, 8, 70, 8, 50, 8, 70, 8, 90];

const AdeganShaf: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const urutan: {g: Gambar; mulai: number}[] = [];
  let t = 0;
  while (t < durasi + 60) {
    URUTAN_SHALAT.forEach((g, i) => {
      urutan.push({g, mulai: t});
      t += LAMA_SHALAT[i];
    });
  }
  const xs = [85, 325, 565, 805];
  return (
    <Panggung latar="masjid-dalam" durasi={durasi} redup={redup} zoom={[1.0, 1.05]}>
      <Cahaya x={1140} y={900} r={520} warna="#FFD98A" kuat={0.8} />
      {xs.map((x, i) => (
        <TokohUrutan key={i} urutan={urutan} x={x} y={1212} skala={0.42} tunda={i * 2} pudar={5} />
      ))}
      <Butiran jumlah={20} atas={250} bawah={1100} />
    </Panggung>
  );
};

// Masjid: dua orang duduk berdoa setelah shalat
const AdeganMasjid: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="masjid-dalam" durasi={durasi} redup={redup} zoom={[1.06, 1.0]}>
    <Cahaya x={1140} y={900} r={520} warna="#FFD98A" kuat={0.8} />
    <TokohUrutan urutan={[{g: {l: S3, i: 3}, mulai: 0}]} x={180} y={1200} skala={0.47} />
    <TokohUrutan urutan={[{g: {l: S3, i: 4}, mulai: 0}]} x={540} y={1210} skala={0.47} />
    <Butiran jumlah={22} atas={250} bawah={1100} />
  </Panggung>
);

// Ka'bah di malam hari (tanpa tokoh)
const AdeganKabahMalam: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  return (
    <Panggung latar="kabah-malam" durasi={durasi} redup={redup} zoom={[1.0, 1.08]} titik="52% 52%">
      <Cahaya x={905} y={325} r={160} warna="#FFF6DC" kuat={0.6} />
      <Cahaya x={555} y={870} r={480} warna="#FFE6B0" kuat={0.28 + 0.06 * Math.sin(f / 20)} />
      <Butiran jumlah={20} warna="#FFF0CC" atas={500} bawah={1200} ukuran={4} />
    </Panggung>
  );
};


/* ---------- Adegan kisah QS Al-Baqarah 89 ---------- */

// Yatsrib sebelum Islam: kampung, kebun kurma dan benteng batu (tanpa tokoh)
const AdeganYatsrib: React.FC<{durasi: number; redup?: boolean; benteng?: boolean}> = ({durasi, redup, benteng}) => (
  <Panggung
    latar="yatsrib-benteng" durasi={durasi} redup={redup}
    zoom={benteng ? [1.0, 1.16] : [1.14, 1.0]} titik={benteng ? '62% 30%' : '50% 45%'} geser={benteng ? [0, 0] : [-14, 14]}
  >
    <Cahaya x={980} y={260} r={420} warna="#FFE2A8" kuat={0.5} />
    <Burung y={300} dari={benteng ? 200 : 0} />
    <Butiran jumlah={16} atas={700} bawah={1300} />
  </Panggung>
);

// "Akan datang seorang nabi": seorang ahli kitab berbicara kepada lelaki Arab (wajah tertutup bayangan)
const AdeganJanjiNabi: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  return (
    <Panggung latar="yatsrib-benteng" durasi={durasi} redup={redup} zoom={[1.04, 1.1]} titik="50% 60%">
      <Cahaya x={540} y={520} r={420} warna="#FFE7B8" kuat={0.35} />
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 4}, mulai: 0}]} x={300} y={1215} skala={0.5} jangkar="tengah" />
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 0}, mulai: 0}]} x={760} y={1215} skala={0.5} jangkar="tengah" bicara />
      <Butiran jumlah={14} atas={700} bawah={1250} />
    </Panggung>
  );
};

// Tokoh tua bersedekap (hadap kiri), lalu berbalik dan berjalan pergi ke kanan dengan langkah sungguhan
const TokohPergi: React.FC<{x: number; y: number; skala: number; balik: number}> = ({x, y, skala, balik}) => {
  const f = useCurrentFrame();
  const jalan = balik + 12;
  const pudar = interpolate(f, [jalan + 70, jalan + 130], [1, 0], klem);
  return (
    <>
      {f < jalan ? (
        <TokohUrutan
          urutan={[{g: {l: DEBAT, i: 1}, mulai: 0}, {g: {l: DEBAT, i: 2}, mulai: balik}]}
          x={x} y={y} skala={skala} jangkar="tengah" cermin={f >= balik} pudar={5}
        />
      ) : null}
      <Pejalan l={JALAN_TUA} x0={x + 8} y={y} skala={skala * 1.26} mulai={jalan} majuPerGambar={30} opacity={pudar} />
    </>
  );
};

// Menolak: lelaki Arab mengajak, tokoh tua bersedekap lalu berbalik pergi
const AdeganBerpaling: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  const balik = Math.round(Math.min(durasi * 0.45, 75));
  return (
    <Panggung latar="yatsrib-benteng" durasi={durasi} redup={redup} zoom={[1.06, 1.1]} titik="50% 60%">
      <Cahaya x={540} y={520} r={420} warna="#FFE7B8" kuat={0.3} />
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 3}, mulai: 0}]} x={300} y={1215} skala={0.5} jangkar="tengah" bicara={f < balik} />
      <TokohPergi x={760} y={1215} skala={0.5} balik={balik} />
      <Butiran jumlah={12} atas={700} bawah={1250} />
    </Panggung>
  );
};

// Ruang ilmu: gulungan kitab di atas rehal, cahaya jendela dan pelita
const AdeganRuangKitab: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  const kedip = 0.75 + 0.15 * Math.sin(f / 3.3) + 0.08 * Math.sin(f / 1.7);
  return (
    <Panggung latar="ruang-kitab" durasi={durasi} redup={redup} zoom={[1.0, 1.1]} titik="45% 58%">
      <Cahaya x={250} y={250} r={300} warna="#FFE6B0" kuat={0.55} />
      <Cahaya x={985} y={1120} r={150} warna="#FFC870" kuat={kedip} denyut={0} />
      <Butiran jumlah={28} atas={150} bawah={1100} ukuran={4} />
    </Panggung>
  );
};


/* ---------- Adegan kisah QS Al-Baqarah 97 ---------- */

// Sekelompok ahli kitab datang bertanya kepada Nabi ﷺ (Nabi ﷺ hanya cahaya hangat di kiri)
// 2:115: pasukan yang SAMA (pakaian krem, selendang cokelat) baru tiba dari perjalanan di pinggir Madinah,
// lalu bertanya kepada Nabi ﷺ di depan masjid. Tanpa shot sudut pandang (siluet beliau selalu terlihat).
const PASUKAN_TANYA = [
  {g: {l: DEBAT, i: 3}, x: 600, y: 1215, s: 0.47},
  {g: {l: DEBAT, i: 4}, x: 850, y: 1205, s: 0.45},
];
const AdeganPasukanTanya: React.FC<{durasi: number; redup?: boolean; diam?: boolean}> = ({durasi, redup, diam}) => {
  const f = useCurrentFrame();
  const tiba = diam ? 0 : Math.round(durasi * 0.38);
  if (f < tiba) {
    return (
      <Panggung latar="pinggir-madinah" durasi={tiba} redup={redup} zoom={[1.0, 1.05]} titik="40% 65%" geser={[0, 0]}>
        <Cahaya x={860} y={560} r={480} warna="#FFC978" kuat={0.35} />
        <TokohUrutan urutan={[{g: {l: WARGA, i: 0}, mulai: 0}]} x={500} y={1190} skala={0.4} jangkar="tengah" cermin goyang={0.6} />
        <TokohUrutan urutan={[{g: {l: DEBAT, i: 4}, mulai: 0}]} x={700} y={1215} skala={0.43} jangkar="tengah" cermin tunda={17} goyang={0.6} />
        <TokohUrutan urutan={[{g: {l: BERBALIK, i: 1}, mulai: 0}]} x={885} y={1235} skala={0.45} jangkar="tengah" tunda={31} goyang={0.6} />
        <Butiran jumlah={14} atas={650} bawah={1250} warna="#FFE0B0" />
      </Panggung>
    );
  }
  const g = f - tiba;
  const d = durasi - tiba;
  const turun = diam ? interpolate(g, [Math.round(d * 0.35), Math.round(d * 0.35) + 40], [0, 1], {...klem, easing: Easing.out(Easing.cubic)}) : 0;
  return (
    <Sequence from={tiba} layout="none">
      <Panggung latar="masjid-luar" durasi={d} redup={redup} zoom={diam ? [1.06, 1.1] : [1.0, 1.06]} titik="45% 62%" geser={[0, 0]}>
        {turun > 0 ? (
          <div style={{
            position: 'absolute', left: 320 - 130, top: -40, width: 260, height: (1215 + 40) * turun, mixBlendMode: 'screen',
            background: 'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(255,236,190,.45) 35%, rgba(255,250,232,.8) 50%, rgba(255,236,190,.45) 65%, rgba(0,0,0,0) 100%)',
            filter: 'blur(12px)', opacity: 0.85,
          }} />
        ) : null}
        <HadirNabi x={320} tanah={1215} jejak={diam ? undefined : 'kanan'} />
        {diam ? PASUKAN_TANYA.map((t, k) => (
          <Peran key={k} babak={[{g: {l: S1, i: 2}, dari: 0, x: t.x, y: t.y, s: t.s, cermin: true, bagian: (q: number) => kepalaTundukHormat(q - k * 9)}]} />
        )) : PASUKAN_TANYA.map((t, k) => (
          <TokohUrutan key={k} urutan={[{g: t.g, mulai: 0}]} x={t.x} y={t.y} skala={t.s} jangkar="tengah" cermin tunda={k * 19}
            bicara={!diam && k === 0} />
        ))}
        <Butiran jumlah={22} atas={600} bawah={1250} warna="#FFEBC0" />
      </Panggung>
    </Sequence>
  );
};

const AdeganTanyaNabi: React.FC<{durasi: number; redup?: boolean; sahabat?: boolean}> = ({durasi, redup, sahabat}) => {
  const f = useCurrentFrame();
  const potong = Math.round(durasi * 0.55);
  const pov = durasi > 120 && f >= potong;
  // bagian kedua: sudut pandang Nabi ﷺ — kamera dari tempat beliau, cahaya buram di tepi kiri depan
  return (
    <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={pov ? [1.42, 1.48] : [1.0, 1.06]} titik={pov ? '62% 64%' : '50% 62%'} geser={pov ? [0, 0] : [-10, 10]}>
      <HadirNabi x={320} tanah={1215} jejak="kanan" kuat={pov ? 0.55 : 1} />
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 0}, mulai: 0}]} x={600} y={1215} skala={0.47} jangkar="tengah" bicara warna={sahabat ? PUTIH_SAHABAT : undefined} />
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 1}, mulai: 0}]} x={850} y={1205} skala={0.45} jangkar="tengah" />
      <Butiran jumlah={22} atas={600} bawah={1250} warna="#FFEBC0" />
      {pov ? <CahayaDepan sisi="kiri" /> : null}
    </Panggung>
  );
};

// Menolak di hadapan Nabi ﷺ (cahaya): tokoh tua bersedekap lalu berbalik pergi
const AdeganBerpalingCahaya: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const balik = Math.round(Math.min(durasi * 0.4, 70));
  return (
    <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.04, 1.08]}>
      <HadirNabi x={320} tanah={1215} jejak="kanan" />
      <TokohPergi x={700} y={1210} skala={0.48} balik={balik} />
      <Butiran jumlah={16} atas={600} bawah={1250} warna="#FFEBC0" />
    </Panggung>
  );
};

// Rombongan datang menghadap Nabi ﷺ (cahaya di kiri): berjalan dari kanan, lalu berhenti dan bertanya
const AdeganDatang: React.FC<{durasi: number; redup?: boolean; tua?: boolean; warna?: string}> = ({durasi, redup, tua, warna}) => {
  const l = tua ? JALAN_TUA : JALAN;
  const maju = tua ? 30 : 38;
  const henti = Math.round(Math.min(tua ? 140 : 120, durasi * 0.55));
  const geserMasuk = durasi < 150 ? 120 : 0; // adegan pendek: tokoh mulai lebih dekat
  return (
    <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.0, 1.05]} geser={[8, -8]}>
      <HadirNabi x={320} tanah={1215} jejak="kanan" />
      <Pejalan l={l} x0={1180 - geserMasuk} arah={-1} y={1190} skala={0.4} majuPerGambar={maju} fase={3} mulai={10} selesai={henti - 10} warna={warna} />
      <Pejalan l={l} x0={1160 - geserMasuk} arah={-1} y={1225} skala={0.48} majuPerGambar={maju} fase={0} selesai={henti} warna={warna} />
      <Butiran jumlah={18} atas={600} bawah={1250} warna="#FFEBC0" />
    </Panggung>
  );
};

/* ---------- Adegan kisah QS Al-Baqarah 115 ---------- */

// Tokoh di malam gelap: diredupkan dan didinginkan warnanya
const Malam: React.FC<{children: React.ReactNode; kuat?: number}> = ({children, kuat = 0.5}) => (
  <div style={{position: 'absolute', inset: 0, filter: `brightness(${kuat}) saturate(0.55) hue-rotate(-8deg)`}}>{children}</div>
);

// Urutan shalat berulang (dipakai sekelompok orang)
const urutanShalat = (durasi: number, geser = 0) => {
  const urutan: {g: Gambar; mulai: number}[] = [];
  let t = -geser;
  while (t < durasi + 60) {
    URUTAN_SHALAT.forEach((g, i) => {
      urutan.push({g, mulai: Math.max(0, t)});
      t += LAMA_SHALAT[i];
    });
  }
  return urutan;
};

// Garis di pasir: alur gelap dengan tepi terang, digambar bertahap
const GarisPasir: React.FC<{x: number; y: number; panjang: number; arah: 1 | -1; dari: number; lama?: number; miring?: number; opacity?: number; terang?: boolean}> = ({
  x, y, panjang, arah, dari, lama = 40, miring = 0, opacity = 1, terang,
}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [dari, dari + lama], [0, 1], {...klem, easing: Easing.out(Easing.quad)});
  if (p <= 0) return null;
  const x2 = x + arah * panjang * p;
  const y2 = y + miring * panjang * p;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, opacity}}>
      <line x1={x} y1={y + 4} x2={x2} y2={y2 + 4} stroke={terang ? 'rgba(255,236,190,0.75)' : 'rgba(10,10,18,0.7)'} strokeWidth={6} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x2} y2={y2} stroke={terang ? 'rgba(85,45,15,0.9)' : 'rgba(190,195,215,0.75)'} strokeWidth={8} strokeLinecap="round" />
    </svg>
  );
};

// Api unggun kecil yang berkedip di kejauhan
const ApiUnggun: React.FC<{x: number; y: number}> = ({x, y}) => {
  const f = useCurrentFrame();
  const k = 0.55 + 0.2 * Math.sin(f / 3.1) + 0.12 * Math.sin(f / 1.7);
  return <Cahaya x={x} y={y} r={90} warna="#FF9A3C" kuat={k} denyut={0} />;
};

// Pasukan kecil berjalan di malam gelap
const AdeganPasukanMalam: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="gurun-malam" durasi={durasi} redup={redup} zoom={[1.0, 1.05]} geser={[-10, 10]}>
    <ApiUnggun x={60} y={1100} />
    <Malam>
      <Pejalan l={JALAN} x0={-40} y={1225} skala={0.46} majuPerGambar={38} fase={0} />
      <Pejalan l={JALAN} x0={-230} y={1205} skala={0.41} majuPerGambar={38} fase={3} />
      <Pejalan l={JALAN} x0={-400} y={1240} skala={0.48} majuPerGambar={38} fase={6} />
    </Malam>
  </Panggung>
);

// Malam gelap: berhenti, bingung mencari arah
const AdeganGurunMalam: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="gurun-malam" durasi={durasi} redup={redup} zoom={[1.06, 1.0]}>
    <ApiUnggun x={60} y={1100} />
    <Malam kuat={0.45}>
      {/* pakaian SAMA dengan pasukan yang berjalan & shalat (konsistensi tokoh) */}
      <TokohUrutan urutan={[{g: {l: WARGA, i: 0}, mulai: 0}]} x={300} y={1215} skala={0.46} jangkar="tengah" goyang={0.8} bicara />
      <TokohUrutan urutan={[{g: {l: BERBALIK, i: 1}, mulai: 0}]} x={560} y={1200} skala={0.43} jangkar="tengah" tunda={19} goyang={0.8} />
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 3}, mulai: 0}]} x={820} y={1220} skala={0.47} jangkar="tengah" cermin tunda={37} goyang={0.8} />
    </Malam>
    <Butiran jumlah={10} atas={900} bawah={1300} warna="#8FA3C8" />
  </Panggung>
);

// Dua kelompok shalat menghadap arah berlawanan (pembuka)
const AdeganShalatMalam: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const u = urutanShalat(durasi);
  return (
    <Panggung latar="gurun-malam" durasi={durasi} redup={redup} zoom={[1.0, 1.06]}>
      <ApiUnggun x={60} y={1100} />
      <Malam>
        <TokohUrutan urutan={u} x={140} y={1215} skala={0.4} cermin pudar={5} />
        <TokohUrutan urutan={u} x={340} y={1215} skala={0.4} cermin tunda={3} pudar={5} />
        <TokohUrutan urutan={u} x={740} y={1215} skala={0.4} tunda={11} pudar={5} />
        <TokohUrutan urutan={u} x={940} y={1215} skala={0.4} tunda={14} pudar={5} />
      </Malam>
    </Panggung>
  );
};

// Satu kelompok shalat ke satu arah, lalu garis ditarik di pasir
const AdeganShalatArah: React.FC<{durasi: number; redup?: boolean; arah: 1 | -1}> = ({durasi, redup, arah}) => {
  const u = urutanShalat(durasi);
  const kiri = arah < 0;
  const xs = kiri ? [600, 830] : [220, 450];
  const garis = Math.round(durasi * 0.55);
  return (
    <Panggung latar="gurun-malam" durasi={durasi} redup={redup} zoom={[1.02, 1.08]} geser={[0, 0]}>
      <ApiUnggun x={60} y={1100} />
      {/* garis kelompok sebelumnya (adegan selatan) */}
      {!kiri ? <GarisPasir x={520} y={1192} panjang={300} arah={-1} dari={0} lama={1} miring={0.01} opacity={0.6} /> : null}
      <Malam>
        {xs.map((x, i) => <TokohUrutan key={i} urutan={u} x={x} y={1205} skala={0.44} cermin={kiri} tunda={i * 3} pudar={5} />)}
      </Malam>
      <GarisPasir x={kiri ? 520 : 560} y={kiri ? 1192 : 1206} panjang={300} arah={arah} dari={garis} miring={kiri ? 0.02 : -0.02} />
    </Panggung>
  );
};

// Pagi hari: garis-garis terlihat, ternyata bukan ke arah kiblat
const AdeganGarisPagi: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  return (
    <Panggung latar="gurun-pagi" durasi={durasi} redup={redup} zoom={[1.08, 1.0]} titik="50% 70%">
      <GarisPasir x={520} y={1190} panjang={330} arah={-1} dari={0} lama={1} miring={0.01} terang />
      <GarisPasir x={560} y={1206} panjang={330} arah={1} dari={0} lama={1} miring={-0.01} terang />
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 4}, mulai: 0}]} x={215} y={1235} skala={0.44} jangkar="tengah" />
      <TokohUrutan urutan={[{g: {l: WARGA, i: 0}, mulai: 0}]} x={865} y={1235} skala={0.42} jangkar="tengah" cermin tunda={23} />
      <Butiran jumlah={14} atas={700} bawah={1300} warna="#FFE0B0" />
    </Panggung>
  );
};

/* ---------- Adegan kisah QS Al-Baqarah 113 ---------- */

// Rombongan Najran tiba di pinggiran Madinah, unta beristirahat di belakang
const AdeganNajranTiba: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  // rombongan Najran BERJALAN memasuki Madinah (dari kanan ke arah kota di kiri), lalu berhenti
  const henti = Math.round(Math.min(150, durasi * 0.7));
  return (
    <Panggung latar="pinggir-madinah" durasi={durasi} redup={redup} zoom={[1.0, 1.08]} titik="40% 65%" geser={[10, -10]}>
      <Cahaya x={860} y={560} r={480} warna="#FFC978" kuat={0.35} />
      <Pejalan l={JALAN_TUA} x0={1150} arah={-1} y={1150} skala={0.34} majuPerGambar={30} fase={5} mulai={4} selesai={henti - 6} warna={GELAP_NAJRAN} />
      <Pejalan l={JALAN_TUA} x0={1080} arah={-1} y={1185} skala={0.39} majuPerGambar={30} fase={2} selesai={henti - 3} warna="hue-rotate(-28deg) saturate(1.3) brightness(0.62)" />
      <Pejalan l={JALAN_TUA} x0={980} arah={-1} y={1230} skala={0.45} majuPerGambar={30} fase={0} selesai={henti} warna={MERAH_NAJRAN} />
      <Butiran jumlah={16} atas={650} bawah={1250} warna="#FFE0B0" />
    </Panggung>
  );
};

// Perdebatan di hadapan Nabi ﷺ (cahaya di tengah belakang): Yahudi di kiri, Najran di kanan
const AdeganDebatNajran: React.FC<{
  durasi: number; redup?: boolean; giliran: 'keduanya' | 'yahudi' | 'nasrani'; latar?: string; dekat?: boolean;
}> = ({durasi, redup, giliran, latar = 'masjid-luar', dekat}) => {
  const f = useCurrentFrame();
  const putaran = 54;
  const yahudiBicara = giliran === 'yahudi' || (giliran === 'keduanya' && Math.floor(f / putaran) % 2 === 0);
  const nasraniBicara = giliran === 'nasrani' || (giliran === 'keduanya' && !yahudiBicara);
  // langkah kecil: pembicara maju sedikit saat gilirannya, mundur saat mendengarkan
  const halus = (t: number) => Easing.inOut(Easing.cubic)(Math.min(1, Math.max(0, t)));
  const maju = (bicara: boolean) => {
    if (giliran !== 'keduanya') return bicara ? halus(f / 30) : 0;
    const t = (f % putaran) / 26;
    return Math.floor(f / putaran) === 0 && !bicara ? 0 : bicara ? halus(t) : 1 - halus(t);
  };
  // orang Najran (baju merah): berbicara (0) dengan sesekali menautkan tangan (3); saat mendengarkan sebaliknya
  const urutNajran: {g: Gambar; mulai: number}[] = [];
  if (giliran === 'keduanya') {
    for (let t = 0; t < durasi + putaran * 4; t += putaran * 4) {
      urutNajran.push({g: {l: NAJRAN, i: 3}, mulai: t});
      urutNajran.push({g: {l: NAJRAN, i: 0}, mulai: t + putaran * 2 + 6});
    }
  } else if (giliran === 'nasrani') {
    for (let t = 0; t < durasi + 120; t += 110) {
      urutNajran.push({g: {l: NAJRAN, i: 0}, mulai: t});
      urutNajran.push({g: {l: NAJRAN, i: 3}, mulai: t + 82});
    }
  } else {
    for (let t = 0; t < durasi + 140; t += 130) {
      urutNajran.push({g: {l: NAJRAN, i: 3}, mulai: t});
      urutNajran.push({g: {l: NAJRAN, i: 0}, mulai: t + 100}); // ingin menyela
    }
  }
  // pengamat kiri (baju biru) sesekali berbisik ke temannya
  const urutBisik: {g: Gambar; mulai: number}[] = [];
  for (let t = 0; t < durasi + 150; t += 140) {
    urutBisik.push({g: {l: BISIK, i: 4}, mulai: t});
    urutBisik.push({g: {l: BISIK, i: 0}, mulai: t + 70});
  }
  const xYahudi = 300 + 16 * maju(yahudiBicara);
  const xNasrani = 790 - 16 * maju(nasraniBicara);
  return (
    <Panggung
      latar={latar} durasi={durasi} redup={redup}
      // dekat: kamera mendekat ke tokoh yang sedang berbicara
      zoom={dekat ? [1.38, 1.46] : [1.02, 1.08]} geser={dekat ? [0, 0] : [-14, 14]}
      titik={dekat ? (giliran === 'yahudi' ? '24% 66%' : '76% 66%') : '50% 60%'}
    >
      <HadirNabi x={540} tanah={1105} duduk kuat={0.85} />
      {/* rombongan di belakang: dua orang Najran (satu memegang dada), dua pengamat berbisik */}
      <TokohUrutan urutan={[{g: {l: NAJRAN, i: 4}, mulai: 0}]} x={905} y={1180} skala={0.38} jangkar="tengah" tunda={41} goyang={0.6} />
      <TokohUrutan urutan={[{g: {l: BISIK, i: 3}, mulai: 0}]} x={185} y={1195} skala={0.41} jangkar="tengah" tunda={13} goyang={0.6} bicara={f % 140 > 75 && f % 140 < 125} />
      <TokohUrutan urutan={urutBisik} x={70} y={1205} skala={0.42} jangkar="tengah" tunda={5} pudar={22} lembut />
      <TokohUrutan urutan={[{g: {l: NAJRAN, i: 1}, mulai: 0}]} x={1000} y={1200} skala={0.42} jangkar="tengah" tunda={29} goyang={0.55} />
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 0}, mulai: 0}]} x={xYahudi} y={1240} skala={0.48} jangkar="tengah" cermin bicara={yahudiBicara} goyang={yahudiBicara ? 0.5 : 0.3} />
      <TokohUrutan urutan={urutNajran} x={xNasrani} y={1240} skala={0.48} jangkar="tengah" bicara={nasraniBicara} pudar={24} lembut goyang={nasraniBicara ? 0.5 : 0.3} />
      <Butiran jumlah={16} atas={600} bawah={1250} warna="#FFEBC0" />
    </Panggung>
  );
};

/* ---------- Adegan kisah QS Al-Baqarah 142 ---------- */

// Kabar dibawa: seorang lelaki (tanpa nama, wajah tertutup bayangan) berjalan menuju masjid
const AdeganKabarDibawa: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.0, 1.05]} geser={[-8, 8]}>
    <Cahaya x={980} y={760} r={420} warna="#FFE2A8" kuat={0.45} />
    <Pejalan l={JALAN} x0={-60} y={1215} skala={0.5} majuPerGambar={38} fase={1} />
    <Butiran jumlah={18} atas={600} bawah={1250} warna="#FFEBC0" />
  </Panggung>
);

/* ---------- Adegan kisah QS Al-Baqarah 104 ---------- */

// Pasar Madinah: dua warga bercakap, pedagang kurma, orang lalu-lalang berjalan
const AdeganPasar: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="pasar" durasi={durasi} redup={redup} zoom={[1.0, 1.07]} titik="50% 60%">
    <Cahaya x={80} y={80} r={520} warna="#FFE2A0" kuat={0.55} />
    <Pejalan l={JALAN} x0={-120} y={1095} skala={0.3} majuPerGambar={38} fase={2} />
    <Pejalan l={JALAN_TUA} x0={1180} y={1120} skala={0.36} arah={-1} majuPerGambar={30} fase={5} />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 2}, mulai: 0}]} x={930} y={1180} skala={0.4} jangkar="tengah" goyang={0.6} />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 0}, mulai: 0}]} x={330} y={1222} skala={0.47} jangkar="tengah" bicara />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 1}, mulai: 0}]} x={600} y={1222} skala={0.47} jangkar="tengah" goyang={0.7} />
    <Butiran jumlah={22} atas={500} bawah={1250} />
  </Panggung>
);

// Lorong redup: sebagian orang saat itu berbisik dan tertawa tertahan (wajar, tidak karikatur)
const AdeganLorong: React.FC<{durasi: number; redup?: boolean; yahudi?: boolean}> = ({durasi, redup, yahudi}) => {
  const tawa: {g: Gambar; mulai: number}[] = [];
  for (let t = 0, n = 0; t < durasi + 60; n++) {
    tawa.push({g: {l: BISIK, i: n % 2 === 0 ? 1 : 2}, mulai: t});
    t += n % 2 === 0 ? 34 : 22;
  }
  return (
    <Panggung latar="lorong" durasi={durasi} redup={redup} zoom={[1.03, 1.1]} titik="50% 60%" geser={[10, -10]}>
      <Cahaya x={760} y={180} r={380} warna="#FFD89A" kuat={0.4} />
      <TokohUrutan urutan={[{g: {l: BISIK, i: 3}, mulai: 0}]} x={190} y={1205} skala={0.45} jangkar="tengah" goyang={0.5} warna={yahudi ? BIRU_YAHUDI : undefined} />
      <TokohUrutan urutan={[{g: {l: BISIK, i: 0}, mulai: 0}]} x={460} y={1215} skala={0.47} jangkar="tengah" bicara warna={yahudi ? ASLI : undefined} />
      <TokohUrutan urutan={tawa} x={720} y={1215} skala={0.47} jangkar="tengah" pudar={5} goyang={0.8} warna={yahudi ? 'grayscale(1) sepia(0.7) hue-rotate(175deg) saturate(1.7) brightness(0.72)' : undefined} />
      <Butiran jumlah={14} atas={600} bawah={1250} ukuran={4} />
    </Panggung>
  );
};

/* ---------- Adegan kisah QS Al-Baqarah 125 ---------- */
// Tanpa tokoh: Umar (sahabat yang disebut namanya) tidak digambarkan; Nabi ﷺ, Nabi Ibrahim & Ismail hanya cahaya.

// Ka'bah siang menjelang sore, Maqam Ibrahim kecil di kiri depan berpendar
// tawaf: orang berpakaian putih berjalan di depan Ka'bah (berlawanan arah jarum jam, sisi depan = kiri ke kanan)
const LAJUR_TAWAF: Lajur[] = [
  {y: 1000, skala: 0.189, arah: 1, xMasuk: 290, xKeluar: 930, jarak: 78, geser: 0.1, acak: 16},
  {y: 1030, skala: 0.213, arah: 1, xMasuk: 255, xKeluar: 965, jarak: 92, geser: 0.55, acak: 18},
  {y: 1064, skala: 0.236, arah: 1, xMasuk: 220, xKeluar: 1000, jarak: 104, geser: 0.9, acak: 20},
];
const AdeganKabahSiang: React.FC<{durasi: number; redup?: boolean; tawaf?: boolean}> = ({durasi, redup, tawaf}) => {
  const f = useCurrentFrame();
  const halus = React.useContext(ModeHalus);
  return (
    <Panggung latar="kabah-siang" durasi={durasi} redup={redup} zoom={[1.0, 1.08]} titik="45% 48%" geser={[-10, 10]}>
      {tawaf && halus ? <Keramaian lajur={LAJUR_TAWAF} durasi={durasi} kunci="tawaf" l={IHRAM_TAWAF} warna={[undefined, 'brightness(0.93)', 'sepia(0.15) brightness(0.97)']} /> : null}
      <Cahaya x={110} y={450} r={300} warna="#FFE2A8" kuat={0.55} />
      <Cahaya x={272} y={900} r={150} warna="#FFE9B8" kuat={0.45 + 0.1 * Math.sin(f / 18)} />
      <Burung y={330} dari={20} />
      <Butiran jumlah={18} atas={600} bawah={1250} />
    </Panggung>
  );
};

// Close-up Maqam Ibrahim: batu dengan bekas telapak kaki, cahaya lembut dari atas
const AdeganMaqam: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  return (
    <Panggung latar="maqam-ibrahim" durasi={durasi} redup={redup} zoom={[1.0, 1.1]} titik="50% 50%" geser={[0, 0]}>
      <Cahaya x={540} y={830} r={330} warna="#FFE6B0" kuat={0.32 + 0.08 * Math.sin(f / 16)} />
      <Butiran jumlah={26} warna="#FFF0CC" atas={300} bawah={1200} ukuran={4} naik />
    </Panggung>
  );
};

// Setelah thawaf, Nabi ﷺ shalat dua rakaat di belakang Maqam Ibrahim: cahaya berdiri (tanpa sosok)
const AdeganMaqamNabi: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  // latar Ka'bah lebar: Maqam Ibrahim kecil di kiri (≈ x 272, y 900); cahaya beliau berdiri tepat di belakangnya
  return (
    <Panggung latar="kabah-siang" durasi={durasi} redup={redup} zoom={[1.54, 1.54]} titik="24% 50%" geser={[0, 0]}>
      {/* berdiri shalat di TANAH depan Maqam (Maqam di antara beliau & Ka'bah), bukan di atas alasnya; f dipakai Butiran lama */}
      {f < 0 ? null : <HadirNabi x={232} tanah={1072} bentuk={{l: S1, i: 2, t: 192}} hadap="kanan" tinggiP={210} lebarP={95} kuat={1.1} sinar={false} lingkup={0.45} />}
      <Butiran jumlah={16} warna="#FFF0CC" atas={600} bawah={1100} ukuran={3} naik />
    </Panggung>
  );
};

// Masa lampau: Ka'bah setengah dibangun, dua cahaya lembut (Nabi Ibrahim & Ismail, tidak digambarkan)
// Nabi Ibrahim & Ismail hanya cahaya (tanpa sosok). "tinggi": Ibrahim berdiri di atas batu (Maqam) di sisi dinding,
// Ismail di tanah mengangkatkan batu bangunan kepadanya (sebongkah batu naik berulang dari Ismail ke Ibrahim).
const TiangCahaya: React.FC<{x: number; tanah: number; tinggi: number; lebar: number}> = ({x, tanah, tinggi, lebar}) => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: x - lebar, top: tanah - tinggi * 1.1, width: lebar * 2, height: tinggi * 1.25, borderRadius: '50%',
      mixBlendMode: 'screen', filter: 'blur(14px)', opacity: 0.9 + 0.06 * Math.sin(f / 17),
      background: 'radial-gradient(ellipse 42% 50% at 50% 55%, rgba(255,253,242,1) 0%, rgba(255,238,185,0.95) 30%, rgba(255,214,140,0.35) 55%, rgba(255,214,140,0) 74%)'}} />
  );
};
const AdeganKabahTinggi: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  return (
    <Panggung latar="kabah-dibangun" durasi={durasi} redup={redup} zoom={[1.5, 1.5]} titik="66% 50%" geser={[0, 0]}>
      <HadirNabi x={763} tanah={968} bentuk={{l: WARGA, i: 0, t: 175}} hadap="kiri" tinggiP={190} lebarP={80} kuat={0.8} sinar={false} lingkup={0.3} />
      <HadirNabi x={655} tanah={1010} bentuk={{l: KERJA, i: 1, t: 165}} hadap="kanan" tinggiP={180} lebarP={80} kuat={0.8} sinar={false} lingkup={0.3} />

    </Panggung>
  );
};
const AdeganKabahDibangun: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="kabah-dibangun" durasi={durasi} redup={redup} zoom={[1.1, 1.0]} titik="50% 45%" geser={[12, -12]}>
    <Cahaya x={830} y={465} r={360} warna="#FFE2A8" kuat={0.55} />
    <Cahaya x={420} y={960} r={170} warna="#FFF3D6" kuat={0.55} denyut={0.12} />
    <Cahaya x={760} y={990} r={150} warna="#FFF3D6" kuat={0.5} denyut={0.12} />
    <Butiran jumlah={20} atas={600} bawah={1250} />
  </Panggung>
);

// Usulan Umar: riwayat tidak menyebut tempatnya; Al-Baqarah turun di Madinah, jadi latar masjid Madinah.
// Hanya cahaya Nabi ﷺ; Umar tidak digambarkan, usulannya tampil di teks saja.
const AdeganUsulMadinah: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.0, 1.07]} geser={[-10, 10]}>
    <HadirNabi x={320} tanah={1215} jejak="kanan" />
    <Butiran jumlah={22} atas={600} bawah={1250} warna="#FFEBC0" />
  </Panggung>
);

// Umar bin Khattab menyampaikan usulan dengan sopan di hadapan Nabi ﷺ (cahaya). Latar Madinah:
// riwayat tidak menyebut tempat, Al-Baqarah turun di Madinah. Pose: 0 berdiri, 1 bicara sopan, 2 hormat.
const AdeganUsulUmar: React.FC<{durasi: number; redup?: boolean; wahyu?: boolean}> = ({durasi, redup, wahyu}) => {
  const f = useCurrentFrame();
  const bicara = Math.round(durasi * 0.42);
  const turun = wahyu ? interpolate(f, [Math.round(durasi * 0.2), Math.round(durasi * 0.2) + 40], [0, 1], {...klem, easing: Easing.out(Easing.cubic)}) : 0;
  return (
    <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={wahyu ? [1.05, 1.1] : [1.0, 1.07]} geser={wahyu ? [0, 0] : [-10, 10]}>
      {wahyu ? (
        <div style={{position: 'absolute', left: 320 - 90, top: -200, width: 180, height: (1215 + 200) * turun, mixBlendMode: 'screen', filter: 'blur(10px)',
          background: 'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(255,236,190,.45) 35%, rgba(255,250,232,.8) 50%, rgba(255,236,190,.45) 65%, rgba(0,0,0,0) 100%)'}} />
      ) : null}
      <HadirNabi x={320} tanah={1215} jejak={wahyu ? undefined : 'kanan'} />
      <TokohUrutan
        urutan={wahyu ? [{g: {l: UMAR, i: 2}, mulai: 0}] : [{g: {l: UMAR, i: 2}, mulai: 0}, {g: {l: UMAR, i: 1}, mulai: bicara}]}
        x={680} y={1215} skala={0.5} jangkar="tengah" bicara={!wahyu} hormatKe={320}
      />
      <Butiran jumlah={22} atas={600} bawah={1250} warna="#FFEBC0" />
    </Panggung>
  );
};

/* ---------- Adegan kisah QS Al-Baqarah 135 ---------- */

// Seorang pemuka Yahudi (tanpa nama, wajah gelap, tanpa simbol agama) berbicara di hadapan Nabi ﷺ (cahaya)
// wahyu: di tempat yang sama, sinar turun kepada Nabi ﷺ (tanpa tokoh lain); jawab: Nabi ﷺ menjawab, pemuka itu diam mendengar
const AdeganAjakanYahudi: React.FC<{durasi: number; redup?: boolean; wahyu?: boolean; jawab?: boolean}> = ({durasi, redup, wahyu, jawab}) => {
  const f = useCurrentFrame();
  const pov = !wahyu && !jawab && durasi > 120 && f >= Math.round(durasi * 0.55);
  const turun = wahyu ? interpolate(f, [Math.round(durasi * 0.15), Math.round(durasi * 0.15) + 40], [0, 1], {...klem, easing: Easing.out(Easing.cubic)}) : 0;
  return (
    <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={pov ? [1.4, 1.46] : wahyu ? [1.04, 1.1] : [1.0, 1.07]} titik={pov ? '64% 64%' : '50% 62%'} geser={pov || wahyu ? [0, 0] : [-10, 10]}>
      {wahyu ? (
        <div style={{position: 'absolute', left: 320 - 90, top: -200, width: 180, height: (1215 + 200) * turun, mixBlendMode: 'screen', filter: 'blur(10px)',
          background: 'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(255,236,190,.45) 35%, rgba(255,250,232,.8) 50%, rgba(255,236,190,.45) 65%, rgba(0,0,0,0) 100%)'}} />
      ) : null}
      <HadirNabi x={320} tanah={1215} jejak={wahyu || jawab ? undefined : 'kanan'} kuat={pov ? 0.55 : 1} />
      <TokohUrutan
        urutan={jawab ? [{g: {l: DEBAT, i: 5}, mulai: 0}] : wahyu ? [{g: {l: DEBAT, i: 6}, mulai: 0}, {g: {l: DEBAT, i: 5}, mulai: Math.round(durasi * 0.15)}] : [{g: {l: DEBAT, i: 6}, mulai: 0}]}
        x={680} y={1225} skala={0.5} jangkar="tengah" bicara={!jawab && !wahyu} lembut pudar={26} />
      <Butiran jumlah={20} atas={600} bawah={1250} warna="#FFEBC0" />
      {pov ? <CahayaDepan sisi="kiri" /> : null}
    </Panggung>
  );
};

// Dari kalangan Nasrani ada yang berkata serupa (tanpa nama, wajah gelap, tanpa salib/simbol)
// Pembuka 2:135: masjid Madinah dari jauh, Nabi ﷺ (siluet) bersama orang-orang yang mengajak beliau
const AdeganAjakanLebar: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.0, 1.05]} titik="50% 60%" geser={[-8, 8]}>
    <HadirNabi x={330} tanah={1130} bentuk={{l: BISIK, i: 4, t: 290}} tinggiP={400} lebarP={175} lingkup={0.55} hadap="kanan" />
    <TokohUrutan urutan={[{g: {l: DEBAT, i: 6}, mulai: 0}]} x={540} y={1130} skala={0.28} jangkar="tengah" bicara />
    <TokohUrutan urutan={[{g: {l: NAJRAN, i: 0}, mulai: 0}]} x={690} y={1128} skala={0.28} jangkar="tengah" tunda={15} />
    <TokohUrutan urutan={[{g: {l: NAJRAN, i: 1}, mulai: 0}]} x={815} y={1120} skala={0.26} jangkar="tengah" tunda={31} />
  </Panggung>
);
const AdeganAjakanNasrani: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.07, 1.02]} geser={[10, -10]}>
    <HadirNabi x={320} tanah={1215} jejak="kanan" />
    <TokohUrutan urutan={[{g: {l: NAJRAN, i: 1}, mulai: 0}]} x={930} y={1200} skala={0.44} jangkar="tengah" tunda={23} />
    <TokohUrutan urutan={[{g: {l: NAJRAN, i: 0}, mulai: 0}]} x={640} y={1230} skala={0.5} jangkar="tengah" bicara />
    <Butiran jumlah={20} atas={600} bawah={1250} warna="#FFEBC0" />
  </Panggung>
);

// "Agama Ibrahim yang lurus": jalan lurus menuju matahari terbit, kamera maju pelan
const AdeganJalanLurus: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="jalan-lurus" durasi={durasi} redup={redup} zoom={[1.0, 1.14]} titik="50% 50%" geser={[0, 0]}>
    <Cahaya x={540} y={960} r={460} warna="#FFD58A" kuat={0.6} />
    <Sinar x={540} y={960} r={620} warna="#FFE9B8" kuat={0.35} />
    <Butiran jumlah={22} atas={700} bawah={1300} naik />
  </Panggung>
);

// Masa Nabi Ibrahim (tidak digambarkan): langit malam luas, satu kemah jauh dengan cahaya lampu
const AdeganLangitIbrahim: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  return (
    <Panggung latar="langit-ibrahim" durasi={durasi} redup={redup} zoom={[1.08, 1.0]} titik="50% 45%" geser={[8, -8]}>
      <Cahaya x={872} y={240} r={170} warna="#FFF6DC" kuat={0.5} />
      <Cahaya x={732} y={1170} r={150} warna="#FFD58A" kuat={0.55 + 0.1 * Math.sin(f / 14)} />
      <Butiran jumlah={30} warna="#FFFFFF" atas={80} bawah={900} ukuran={3} />
    </Panggung>
  );
};

/* ---------- Latar kampung Madinah: empat sudut pandang baru ---------- */

// Gang sempit di dalam kampung, cahaya pagi menyerong
// dua warga bercakap jauh di ujung gang (mode halus)
const WargaGang: React.FC = () =>
  React.useContext(ModeHalus) ? (
    <>
      <TokohUrutan urutan={[{g: {l: WARGA, i: 2}, mulai: 0}]} x={742} y={1112} skala={0.15} jangkar="tengah" bicara warna={WARNA_PAKAIAN[1]} />
      <TokohUrutan urutan={[{g: {l: WARGA, i: 1}, mulai: 0}]} x={806} y={1116} skala={0.155} jangkar="tengah" cermin tunda={23} goyang={0.6} />
    </>
  ) : null;
const AdeganKampungGang: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="kampung-gang" durasi={durasi} redup={redup} zoom={[1.0, 1.14]} titik="58% 48%">
    <WargaGang />
    <Cahaya x={913} y={562} r={460} warna="#FFE2A8" kuat={0.45} />
    <Sinar x={913} y={420} r={700} warna="#FFF0C8" kuat={0.22} />
    <Butiran jumlah={18} atas={600} bawah={1400} />
  </Panggung>
);

// Pemandangan oasis Madinah dari atas bukit batu hitam
const AdeganKampungBukit: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="kampung-bukit" durasi={durasi} redup={redup} zoom={[1.12, 1.0]} titik="50% 35%" geser={[-12, 12]}>
    <Cahaya x={709} y={300} r={520} warna="#FFD9A0" kuat={0.45} />
    <Burung y={380} />
    <Butiran jumlah={12} atas={500} bawah={1100} />
  </Panggung>
);

// Sumur batu & kebun kurma di tepi kampung, kabut pagi
const AdeganKampungSumur: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="kampung-sumur" durasi={durasi} redup={redup} zoom={[1.04, 1.12]} titik="40% 45%" geser={[10, -10]}>
    <Cahaya x={190} y={422} r={420} warna="#FFD58A" kuat={0.55} />
    <Sinar x={190} y={422} r={640} warna="#FFE9B8" kuat={0.25} />
    <Butiran jumlah={20} atas={500} bawah={1300} naik />
  </Panggung>
);

// Lapangan kecil kampung saat senja, lampu minyak menyala di pintu-pintu
const AdeganKampungSenja: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  const kedip = (k: number) => 0.5 + 0.12 * Math.sin(f / 11 + k);
  return (
    <Panggung latar="kampung-senja" durasi={durasi} redup={redup} zoom={[1.1, 1.0]} titik="50% 50%" geser={[-8, 8]}>
      <Cahaya x={826} y={197} r={150} warna="#FFF6DC" kuat={0.45} />
      <Cahaya x={126} y={956} r={130} warna="#FFC870" kuat={kedip(0)} />
      <Cahaya x={347} y={956} r={110} warna="#FFC870" kuat={kedip(1.7)} />
      <Cahaya x={668} y={984} r={110} warna="#FFC870" kuat={kedip(3.1)} />
      <Cahaya x={931} y={998} r={110} warna="#FFC870" kuat={kedip(4.4)} />
      <Butiran jumlah={26} warna="#FFFFFF" atas={60} bawah={600} ukuran={3} />
    </Panggung>
  );
};

// 2:89 P3: para sahabat Anshar bercerita di lapangan kampung saat senja (sosok umum, wajah gelap)
const AdeganAnsharSenja: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  const kedip = (k: number) => 0.5 + 0.12 * Math.sin(f / 11 + k);
  return (
    <Panggung latar="kampung-senja" durasi={durasi} redup={redup} zoom={[1.0, 1.06]} titik="50% 60%" geser={[8, -8]}>
      <Cahaya x={826} y={197} r={150} warna="#FFF6DC" kuat={0.45} />
      <Cahaya x={126} y={956} r={130} warna="#FFC870" kuat={kedip(0)} />
      <Cahaya x={668} y={984} r={110} warna="#FFC870" kuat={kedip(3.1)} />
      <Cahaya x={931} y={998} r={110} warna="#FFC870" kuat={kedip(4.4)} />
      <TokohUrutan urutan={[{g: {l: MAJELIS, i: 1}, mulai: 0}]} x={140} y={1245} skala={0.44} bicara />
      <TokohUrutan urutan={[{g: {l: MAJELIS, i: 3}, mulai: 0}]} x={820} y={1245} skala={0.44} goyang={0.7} tunda={20} cermin />
      <TokohUrutan urutan={[{g: {l: MAJELIS, i: 2}, mulai: 0}]} x={1000} y={1205} skala={0.38} goyang={0.7} tunda={40} cermin />
      <Butiran jumlah={22} warna="#FFFFFF" atas={60} bawah={600} ukuran={3} />
    </Panggung>
  );
};

// 2:104 P1: warga Anshar bercakap di dekat sumur & kebun kurma (bahasa sehari-hari)
const AdeganWargaSumur: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="kampung-sumur" durasi={durasi} redup={redup} zoom={[1.0, 1.07]} titik="50% 60%" geser={[-8, 8]}>
    <Cahaya x={190} y={422} r={420} warna="#FFD58A" kuat={0.5} />
    <Sinar x={190} y={422} r={640} warna="#FFE9B8" kuat={0.22} />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 0}, mulai: 0}]} x={560} y={1250} skala={0.47} jangkar="tengah" bicara />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 1}, mulai: 0}]} x={830} y={1250} skala={0.47} jangkar="tengah" goyang={0.7} />
    <Butiran jumlah={18} atas={500} bawah={1300} naik />
  </Panggung>
);

// 2:142 P2: sebagian orang saat itu berbisik mempertanyakan, di gang kampung
const AdeganBisikGang: React.FC<{durasi: number; redup?: boolean; yahudi?: boolean}> = ({durasi, redup, yahudi}) => {
  const tawa: {g: Gambar; mulai: number}[] = [];
  for (let t = 0, n = 0; t < durasi + 60; n++) {
    tawa.push({g: {l: BISIK, i: n % 2 === 0 ? 1 : 2}, mulai: t});
    t += n % 2 === 0 ? 34 : 22;
  }
  return (
    <Panggung latar="kampung-gang" durasi={durasi} redup={redup} zoom={[1.03, 1.1]} titik="50% 60%" geser={[10, -10]}>
      <Cahaya x={913} y={562} r={420} warna="#FFE2A8" kuat={0.35} />
      <TokohUrutan urutan={[{g: {l: BISIK, i: 3}, mulai: 0}]} x={250} y={1235} skala={0.45} jangkar="tengah" goyang={0.5} warna={yahudi ? BIRU_YAHUDI : undefined} />
      <TokohUrutan urutan={[{g: {l: BISIK, i: 0}, mulai: 0}]} x={500} y={1245} skala={0.47} jangkar="tengah" bicara warna={yahudi ? ASLI : undefined} />
      <TokohUrutan urutan={tawa} x={760} y={1245} skala={0.47} jangkar="tengah" pudar={5} goyang={0.8} warna={yahudi ? 'grayscale(1) sepia(0.7) hue-rotate(175deg) saturate(1.7) brightness(0.72)' : undefined} />
      <Butiran jumlah={14} atas={600} bawah={1250} ukuran={4} />
    </Panggung>
  );
};

/* ---------- Adegan kisah QS Al-Baqarah 158 ---------- */

// Bukit Shafa (kiri) & Marwah (kanan) dengan lembah di antaranya; redup = suasana "merasa berat"
// sa'i: orang berjalan bolak-balik di lembah antara dua bukit (hanya bila tidak 'berat')
const LAJUR_SAI: Lajur[] = [
  {y: 962, skala: 0.201, arah: 1, xMasuk: 170, xKeluar: 900, jarak: 120, geser: 0.3},
  {y: 1012, skala: 0.248, arah: -1, xMasuk: 960, xKeluar: 110, jarak: 140, geser: 0.7},
  {y: 1088, skala: 0.319, arah: 1, xMasuk: 60, xKeluar: 1020, jarak: 170, geser: 0.45},
];
const AdeganShafaMarwah: React.FC<{durasi: number; redup?: boolean; berat?: boolean}> = ({durasi, redup, berat}) => {
  const halus = React.useContext(ModeHalus);
  const isi = (
    <Panggung latar="shafa-marwah" durasi={durasi} redup={redup} zoom={berat ? [1.1, 1.04] : [1.0, 1.08]} titik="50% 50%" geser={berat ? [0, 0] : [-10, 10]}>
      {halus && !berat ? <Keramaian lajur={LAJUR_SAI} durasi={durasi} kunci="sai" l={IHRAM_SAI} warna={[undefined, 'brightness(0.93)', 'sepia(0.15) brightness(0.97)']} /> : null}
      {berat ? (
        // sebagian Anshar: datang lalu berhenti di tepi lembah, ragu untuk berjalan di antara kedua bukit
        <>
          <Pejalan l={IHRAM_SAI} x0={-80} y={1150} skala={0.85} mulai={8} selesai={70} fase={2} debu={false} />
          <Pejalan l={IHRAM_SAI} x0={1160} y={1165} skala={0.9} arah={-1} mulai={20} selesai={64} fase={5} debu={false} />
        </>
      ) : null}
      <Cahaya x={1060} y={560} r={420} warna="#FFD58A" kuat={berat ? 0.2 : 0.55} />
      <Butiran jumlah={berat ? 10 : 20} atas={650} bawah={1250} />
    </Panggung>
  );
  return berat ? <Malam kuat={0.62}>{isi}</Malam> : isi;
};

// Sa'i yang dicontohkan Rasulullah ﷺ: cahaya (bukan sosok) bergerak pelan dari Shafa ke Marwah
const AdeganSaiCahaya: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, Math.max(1, durasi)], [230, 850], {...klem, easing: Easing.inOut(Easing.quad)});
  const jejak: number[] = [];
  for (let jx = 250; jx < x - 40; jx += 26) jejak.push(jx);
  return (
    <Panggung latar="shafa-marwah" durasi={durasi} redup={redup} zoom={[1.04, 1.04]} geser={[0, 0]} titik="50% 50%">
      <Cahaya x={1060} y={560} r={420} warna="#FFD58A" kuat={0.4} />
      {jejak.map((jx, i) => (
        <div key={i} style={{
          position: 'absolute', left: jx - 7, top: 1052 + (i % 2 === 0 ? -4 : 4) - 3, width: 14, height: 6, borderRadius: '50%',
          background: 'rgba(60,38,18,0.55)', opacity: interpolate(x - jx, [40, 400], [0.7, 0.25], klem),
        }} />
      ))}
      <div style={{position: 'absolute', inset: 0, transformOrigin: `${x}px 1055px`, transform: 'scale(0.5)'}}>
        <HadirNabi x={x} tanah={1055} sinar={false} />
      </div>
      <Butiran jumlah={18} atas={650} bawah={1250} warna="#FFEBC0" />
    </Panggung>
  );
};

// Sebagian kaum Anshar (tanpa nama, wajah gelap) bertanya di majelis; Nabi ﷺ hanya cahaya
const AdeganMajelisTanya: React.FC<{durasi: number; redup?: boolean; wahyu?: boolean}> = ({durasi, redup, wahyu}) => {
  const f = useCurrentFrame();
  const pov = !wahyu && durasi > 120 && f >= Math.round(durasi * 0.55);
  const t0 = durasi * 0.72; // sinar turun saat "Maka turunlah ayat ini"; sebelumnya sahabat masih bertanya
  const turun = wahyu ? interpolate(f, [t0, t0 + 40], [0, 1], {...klem, easing: Easing.out(Easing.cubic)}) : 0;
  // majelis melingkar: Nabi ﷺ di tengah belakang menghadap depan; sahabat di kiri-kanan menghadap beliau,
  // dua sahabat di depan terlihat dari belakang (menghadap beliau). [i, x, y, skala, bicara, cermin]
  const posisi: [number, number, number, number, boolean, boolean][] = [
    [1, 175, 1175, 0.42, true, false],
    [0, 925, 1170, 0.4, false, true],
    [4, 330, 1300, 0.5, false, false],
    [4, 790, 1305, 0.5, false, true],
  ];
  return (
    <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={pov ? [1.45, 1.5] : [1.06, 1.0]} titik={pov ? '30% 64%' : '50% 62%'} geser={pov ? [0, 0] : [-10, 10]}>
      {wahyu ? (
        <div style={{position: 'absolute', left: 555 - 90, top: -200, width: 180, height: (1120 + 200) * turun, mixBlendMode: 'screen', filter: 'blur(10px)',
          background: 'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(255,236,190,.45) 35%, rgba(255,250,232,.8) 50%, rgba(255,236,190,.45) 65%, rgba(0,0,0,0) 100%)'}} />
      ) : null}
      <HadirNabi x={555} tanah={1115} duduk bentuk={{l: MAKAN, i: 2, t: 228}} tinggiP={330} lebarP={260} kuat={pov ? 0.8 : 1} />
      {posisi.map(([i, x, y, sk, b, c], k) => (
        <TokohUrutan key={k} urutan={[{g: {l: MAJELIS, i}, mulai: 0}]} x={x} y={y} skala={sk} goyang={wahyu && f > t0 ? 0.25 : 0.7} tunda={k * 23} bicara={b && !(wahyu && f > t0)} cermin={c} hormatKe={b || i === 4 ? undefined : 555} />
      ))}
      <Butiran jumlah={24} atas={600} bawah={1250} warna="#FFEBC0" />
      {pov ? <CahayaDepan sisi="kanan" /> : null}
    </Panggung>
  );
};

/* ---------- Ragam tempat: supaya peristiwa tidak selalu di masjid/kitab ---------- */

// Wahyu turun di berbagai tempat: sorot cahaya dari langit (tanpa sosok)
const AdeganWahyuDi: React.FC<{
  durasi: number; redup?: boolean; latar: string; x: number; tanah: number; malam?: boolean;
  zoom?: [number, number]; titik?: string; nabi?: boolean; berdiri?: boolean;
}> = ({durasi, redup, latar, x, tanah, malam, zoom = [1.0, 1.06], titik = '50% 40%', nabi, berdiri}) => {
  const f = useCurrentFrame();
  const turun = interpolate(f, [5, 45], [0, 1], {...klem, easing: Easing.out(Easing.cubic)});
  const inti = malam ? 'rgba(255,255,255,.85)' : 'rgba(255,250,232,.8)';
  const tepi = malam ? 'rgba(210,235,255,.5)' : 'rgba(255,236,190,.45)';
  const warna = malam ? '#DDF0FF' : '#FFF1CC';
  return (
    <Panggung latar={latar} durasi={durasi} redup={redup} zoom={zoom} titik={titik}>
      <div
        style={{
          position: 'absolute', left: x - 130, top: -40, width: 260, height: (tanah + 40) * turun, mixBlendMode: 'screen',
          background: `linear-gradient(90deg, rgba(0,0,0,0) 0%, ${tepi} 35%, ${inti} 50%, ${tepi} 65%, rgba(0,0,0,0) 100%)`,
          filter: 'blur(12px)', opacity: 0.8 + 0.15 * Math.sin(f / 9),
        }}
      />
      <Cahaya x={x} y={40} r={420} warna={warna} kuat={turun} />
      {nabi ? <HadirNabi x={x} tanah={tanah} duduk={!berdiri} {...(berdiri ? {} : {bentuk: {l: MAKAN, i: 2, t: 235}, tinggiP: 340, lebarP: 270})} kuat={0.9} /> : <Cahaya x={x} y={tanah} r={300 * turun + 1} warna={warna} kuat={turun * 0.85} />}
      <Butiran jumlah={26} warna={malam ? '#E6F4FF' : '#FFF4D8'} atas={0} bawah={tanah} ukuran={5} />
    </Panggung>
  );
};

// Pemandangan tenang tanpa tokoh (pembuka, bacaan ayat, penutup)
type Sorot = [number, number, number, string, number];
const AdeganPemandangan: React.FC<{
  durasi: number; redup?: boolean; latar: string; zoom: [number, number]; titik: string; geser?: [number, number];
  sorot?: Sorot[]; burung?: number; bintang?: boolean; pejalan?: boolean;
}> = ({durasi, redup, latar, zoom, titik, geser = [-10, 10], sorot = [], burung, bintang, pejalan}) => {
  const f = useCurrentFrame();
  return (
    <Panggung latar={latar} durasi={durasi} redup={redup} zoom={zoom} titik={titik} geser={geser}>
      {sorot.map(([x, y, r, w, k], i) => (
        <Cahaya key={i} x={x} y={y} r={r} warna={w} kuat={k + 0.06 * Math.sin(f / 17 + i)} />
      ))}
      {burung !== undefined ? <Burung y={burung} dari={10} /> : null}
      {pejalan ? <Pejalan l={JALAN} x0={-140} y={1215} skala={0.36} fase={4} /> : null}
      {bintang ? <Butiran jumlah={34} warna="#FFFFFF" atas={40} bawah={800} ukuran={3} /> : <Butiran jumlah={18} atas={600} bawah={1250} />}
    </Panggung>
  );
};

// Dua orang bertemu di gang dan bercakap santun, seorang lain berdiri jauh di ujung gang (pelajaran adab berbicara)
const AdeganSalamGang: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="kampung-gang" durasi={durasi} redup={redup} zoom={[1.0, 1.07]} titik="50% 62%" geser={[8, -8]}>
    <Cahaya x={900} y={160} r={460} warna="#FFE2A0" kuat={0.5} />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 2}, mulai: 0}]} x={505} y={1050} skala={0.2} jangkar="tengah" goyang={0.5} tunda={33} warna={WARNA_PAKAIAN[1]} />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 0}, mulai: 0}]} x={330} y={1225} skala={0.48} jangkar="tengah" bicara />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 1}, mulai: 0}]} x={680} y={1225} skala={0.48} jangkar="tengah" cermin tunda={17} goyang={0.6} />
    <Butiran jumlah={16} atas={600} bawah={1250} />
  </Panggung>
);

// Orang-orang berjalan menuju masjid, cahaya Nabi ﷺ duduk di serambi
const AdeganMenujuMasjid: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.04, 1.1]} titik="50% 55%" geser={[0, 0]}>
    <HadirNabi x={760} tanah={1010} duduk kuat={0.7} />
    <Pejalan l={JALAN} x0={-120} y={1230} skala={0.44} fase={0} />
    <Pejalan l={JALAN} x0={-300} y={1185} skala={0.38} fase={9} warna={WARNA_PAKAIAN[1]} />
    <Pejalan l={JALAN} x0={-470} y={1250} skala={0.47} fase={17} warna={WARNA_PAKAIAN[2]} />
    <Butiran jumlah={18} atas={600} bawah={1250} warna="#FFEBC0" />
  </Panggung>
);

// 2:187: kejadian disampaikan kepada Nabi ﷺ. Seorang sahabat duduk berbicara sambil menunduk di hadapan beliau;
// Nabi ﷺ = sosok cahaya setinggi orang duduk (tanpa bentuk tubuh/wajah), beberapa sahabat lain duduk mendengar.
// berdiri bersedekap (shalat-1/2), kepala pelan menunduk hormat lalu diam menunggu
const kepalaTundukHormat = (f: number): Bagian[] => [
  {cx: 112, cy: 72, rx: 118, ry: 125, px: 118, py: 165, sudut: 14 * interpolate(f, [10, 40], [0, 1], {...klem, easing: Easing.inOut(Easing.quad)}) + 0.6 * Math.sin(f / 23)},
];
const kepalaMenunduk = (f: number): Bagian[] => {
  const kalimat = 0.5 + 0.5 * Math.sin(f / 23);
  const aktif = interpolate(kalimat, [0.2, 0.5], [0, 1], klem);
  return [
    {cx: 275, cy: 95, rx: 130, ry: 140, px: 272, py: 215, sudut: 9 + aktif * 2 * Math.max(0, Math.sin(f / 7))},
    {cx: 445, cy: 315, rx: 110, ry: 90, px: 352, py: 360, sudut: aktif * (5 * Math.sin(f / 6.5) - 2)},
  ];
};
// wahyu: kabar disampaikan, lalu sinar wahyu turun di majelis yang sama (bukan di tempat lain)
const AdeganLaporNabi: React.FC<{durasi: number; redup?: boolean; wahyu?: boolean}> = ({durasi: d, redup, wahyu}) => {
  const f = useCurrentFrame();
  const t0 = d * 0.7;
  const turun = wahyu ? interpolate(f, [t0, t0 + 40], [0, 1], {...klem, easing: Easing.out(Easing.cubic)}) : 0;
  const diam = wahyu && f > t0;
  return (
    <Panggung latar="masjid-luar" durasi={d} redup={redup} zoom={[1.02, 1.06]} titik="50% 70%" geser={[0, 0]}>
      {wahyu ? (
        <div style={{position: 'absolute', left: 560 - 90, top: -200, width: 180, height: (1245 + 200) * turun, mixBlendMode: 'screen', filter: 'blur(10px)',
          background: 'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(255,236,190,.45) 35%, rgba(255,250,232,.8) 50%, rgba(255,236,190,.45) 65%, rgba(0,0,0,0) 100%)'}} />
      ) : null}
      <HadirNabi x={560} tanah={1240} duduk bentuk={{l: MAKAN, i: 2, t: 245}} tinggiP={350} lebarP={280} kuat={1.1} />
      <TokohUrutan urutan={[{g: {l: MAJELIS, i: 3}, mulai: 0}]} x={930} y={1290} skala={0.42} goyang={diam ? 0.25 : 0.6} tunda={30} cermin hormatKe={560} />
      <Peran babak={[{g: {l: MAJELIS, i: 1}, dari: 0, x: 210, y: 1335, s: 0.5, bicara: !diam, bagian: kepalaMenunduk}]} />
      <TokohUrutan urutan={[{g: {l: MAJELIS, i: 4}, mulai: 0}]} x={760} y={1420} skala={0.5} goyang={diam ? 0.2 : 0.5} tunda={50} cermin />
      <Butiran jumlah={14} atas={600} bawah={1250} warna="#FFEBC0" />
    </Panggung>
  );
};

// Halaman rumah yang teduh: dua-tiga orang duduk berbincang di bawah pohon
const AdeganHalamanDuduk: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Panggung latar="halaman-pohon" durasi={durasi} redup={redup} zoom={[1.0, 1.07]} titik="50% 62%" geser={[-8, 8]}>
    <Cahaya x={1000} y={160} r={460} warna="#FFE2A0" kuat={0.5} />
    <TokohUrutan urutan={[{g: {l: MAJELIS, i: 1}, mulai: 0}]} x={170} y={1245} skala={0.44} bicara />
    <TokohUrutan urutan={[{g: {l: MAJELIS, i: 3}, mulai: 0}]} x={760} y={1245} skala={0.44} goyang={0.7} tunda={20} cermin />
    <TokohUrutan urutan={[{g: {l: MAJELIS, i: 2}, mulai: 0}]} x={960} y={1200} skala={0.38} goyang={0.7} tunda={40} cermin />
    <Butiran jumlah={16} atas={500} bawah={1250} />
  </Panggung>
);

// Perkemahan musafir di malam gelap: api unggun, beberapa orang duduk diam
const AdeganKemahMalam: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  return (
    <Panggung latar="kemah-kafilah" durasi={durasi} redup={redup} zoom={[1.0, 1.08]} titik="50% 50%" geser={[0, 0]}>
      <Cahaya x={540} y={930} r={260} warna="#FFB060" kuat={0.55 + 0.12 * Math.sin(f / 4) + 0.06 * Math.sin(f / 1.9)} />
      <Malam kuat={0.5}>
        <TokohUrutan urutan={[{g: {l: WARGA, i: 0}, mulai: 0}]} x={250} y={1225} skala={0.44} jangkar="tengah" goyang={0.8} />
        <TokohUrutan urutan={[{g: {l: DEBAT, i: 4}, mulai: 0}]} x={800} y={1230} skala={0.44} jangkar="tengah" cermin tunda={19} goyang={0.8} />
      </Malam>
      <Butiran jumlah={14} atas={850} bawah={1250} warna="#FFB070" naik />
    </Panggung>
  );
};

/* ---------- 2:187: adegan bercerita dengan kamera sendiri (kunci 'lukis_k_*') ---------- */

// Posisi x tempat Pejalan berhenti (sama persis dengan logika berhenti di Pejalan), untuk menyambung ke pose diam
const xHentiPejalan = (l: Lembar, x0: number, skala: number, selesai: number, faseBawaan = 0) => {
  const n = l.info.length;
  const video = !!l.siklus;
  const perGambar = l.siklus?.perGambar ?? 4;
  const maju = l.siklus?.maju ?? 34;
  const fase = Math.round((faseBawaan * n) / 8);
  const modN = (k: number) => ((k % n) + n) % n;
  const rapat = (d: Info) => (video ? (d.kanan ?? d.w) - (d.tumit ?? 0) : d.w);
  const berdiri = l.info.map((d, i) => [rapat(d), i]).sort((a, b) => a[0] - b[0]).slice(0, video ? 4 : 2).map((x) => x[1]);
  let henti = selesai;
  for (let t = selesai; t < selesai + n * perGambar + 2; t++) {
    if (berdiri.includes(modN(Math.floor(t / perGambar) + fase))) { henti = t; break; }
  }
  return x0 + ((maju * skala) / perGambar) * henti;
};

// Satu tokoh yang berganti pose (lebur halus), bisa berpindah tempat sambil melangkah, bernapas, berbicara
type Babak = {
  g: Gambar; dari: number; x: number; y: number; s: number;
  ke?: [number, number, number]; // x, y, skala tujuan; bergerak dari 'dari' sampai 'sampai' (atau babak berikutnya)
  sampai?: number; cermin?: boolean; langkah?: boolean; bicara?: boolean; hilang?: number; jangkar?: Jangkar;
  bagian?: (f: number) => Bagian[]; // kepala/tangan yang digerakkan (topeng lembut)
  tidur?: boolean; // napas tidur: lebih dalam & lambat
};
const Peran: React.FC<{babak: Babak[]; pudar?: number; warna?: string}> = ({babak, pudar = 14, warna}) => {
  const f = useCurrentFrame();
  const halus = React.useContext(ModeHalus);
  const ez = {...klem, easing: Easing.inOut(Easing.quad)};
  return (
    <>
      {babak.map((b, i) => {
        const berikut = babak[i + 1]?.dari;
        if (f < b.dari) return null;
        if (berikut !== undefined && f > berikut + pudar) return null;
        const masuk = i === 0 && b.dari === 0 ? 1 : interpolate(f, [b.dari, b.dari + pudar], [0, 1], ez);
        const keluar = berikut === undefined ? 1 : interpolate(f, [berikut + pudar * 0.45, berikut + pudar], [1, 0], klem);
        const hilang = b.hilang === undefined ? 1 : interpolate(f, [b.hilang, b.hilang + pudar], [1, 0], klem);
        const op = Math.min(masuk, keluar, hilang);
        if (op <= 0) return null;
        const akhir = b.sampai ?? berikut ?? b.dari + 1;
        // mode halus: pose diam yang "berjalan" (meluncur) tampak melayang (masukan pemilik) -> tidak digeser;
        // tokoh langsung muncul memudar di tempat tujuan
        const tanpaLuncur = halus && b.langkah && !!b.ke;
        const p = b.ke ? (tanpaLuncur ? 1 : interpolate(f, [b.dari, akhir], [0, 1], {...klem, easing: Easing.inOut(Easing.sin)})) : 0;
        const x = b.ke ? b.x + (b.ke[0] - b.x) * p : b.x;
        const y = b.ke ? b.y + (b.ke[1] - b.y) * p : b.y;
        const s = b.ke ? b.s + (b.ke[2] - b.s) * p : b.s;
        const gerak = !!b.ke && f < akhir && !tanpaLuncur;
        const fasa = ((f - b.dari) * Math.PI) / 8;
        const lompat = gerak && b.langkah ? -Math.abs(Math.sin(fasa)) * (halus ? 4 : 10) * s : 0;
        let miring = gerak && b.langkah ? (halus ? 0.7 : 1.5) * Math.sin(fasa) : 0.4 * Math.sin((f + i * 17) / 37);
        if (b.bicara) miring += 0.5 * Math.sin(f / 9) * (0.5 + 0.5 * Math.sin(f / 41));
        const napas = b.tidur && halus ? 1 + 0.018 * Math.sin((f + i * 11) / 24) : 1 + 0.009 * Math.sin((f + i * 11) / 13);
        return (
          <div key={i} style={{position: 'absolute', inset: 0, opacity: op}}>
            <BayanganTanah x={x} y={y} lebar={360 * s} opacity={0.32} />
            <div style={{position: 'absolute', inset: 0, transformOrigin: `${x}px ${y}px`, transform: `translateY(${lompat}px) rotate(${miring}deg) scaleY(${napas})`, filter: warna ?? warnaTetap(b.g)}}>
              <Sprite g={b.g} x={x} y={y} skala={s} jangkar={b.jangkar ?? 'tengah'} cermin={b.cermin} kontak={!gerak} bagian={halus && b.bagian ? b.bagian(f) : undefined} />
            </div>
          </div>
        );
      })}
    </>
  );
};

// Uap tipis naik dari makanan hangat
const Uap: React.FC<{x: number; y: number; skala?: number; dari?: number}> = ({x, y, skala = 1, dari = 0}) => {
  const f = useCurrentFrame();
  const muncul = interpolate(f, [dari, dari + 20], [0, 1], klem);
  return (
    <>
      {[0, 1, 2, 3].map((i) => {
        const t = (((f + i * 17) % 68) + 68) % 68 / 68;
        return (
          <div
            key={i}
            style={{
              position: 'absolute', left: x - 18 * skala + Math.sin(t * 5 + i * 2) * 14 * skala, top: y - t * 130 * skala - 50 * skala,
              width: 36 * skala, height: 72 * skala, borderRadius: '50%', opacity: Math.sin(t * Math.PI) * 0.5 * muncul, filter: `blur(${8 * skala}px)`,
              background: 'radial-gradient(ellipse, rgba(255,250,240,0.9) 0%, rgba(255,250,240,0) 70%)',
            }}
          />
        );
      })}
    </>
  );
};

// Lampu minyak di rak kamar (latar kamar-malam), apinya bergoyang
const LampuKamar: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Cahaya x={820} y={362} r={330} warna="#FFB45A" kuat={0.55 + 0.1 * Math.sin(f / 4) + 0.06 * Math.sin(f / 1.7)} />
      <Cahaya x={820} y={362} r={90} warna="#FFE2A0" kuat={0.6 + 0.15 * Math.sin(f / 3)} />
    </>
  );
};

const Gelap: React.FC<{dari: number; sampai: number; ke: number}> = ({dari, sampai, ke}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{backgroundColor: '#05040a', opacity: interpolate(f, [dari, sampai], [0, ke], klem)}} />;
};

// Pembuka: orang yang tertidur di kamar gelap, kamera mundur dari mangkuk kosong ke dirinya
const AdeganTidurAwal: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => (
  <Panggung latar="kamar-malam" durasi={d} redup={redup} jalur={[[0, 2.1, 900, 1020], [d * 0.12, 2.1, 900, 1020], [d * 0.6, 1.0, 540, 960], [d, 1.14, 430, 1180]]}>
    <LampuKamar />
    <Peran babak={[{g: {l: RUMAH, i: 4}, dari: 0, x: 300, y: 1350, s: 0.72, cermin: true}]} />
  </Panggung>
);

// Bekerja seharian di kebun & sumur di bawah terik matahari
// Mencangkul (kerja/2.png): badan atas + cangkul terayun naik-turun pelan di pinggang (topeng lembut)
const cangkulAyun = (f: number): Bagian[] => [
  {cx: 330, cy: 300, rx: 300, ry: 330, px: 300, py: 420, sudut: -4 * Math.max(0, Math.sin(f / 9))},
];

const AdeganKerjaSumur: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => (
  <Panggung latar="kampung-sumur" durasi={d} redup={redup} jalur={[[0, 1.25, 430, 1000], [d, 1.02, 560, 990]]}>
    <Cahaya x={190} y={422} r={460} warna="#FFD58A" kuat={0.6} />
    <Sinar x={190} y={422} r={680} warna="#FFE9B8" kuat={0.28} />
    <Peran
      babak={[
        // pose tali (tidak tersambung ke kerekan) diganti (masukan pemilik): membawa ember dari sumur, lalu mencangkul
        {g: {l: KERJA, i: 1}, dari: 0, x: 600, y: 1190, s: 0.5},
        {g: {l: KERJA, i: 2}, dari: Math.round(d * 0.48), x: 790, y: 1235, s: 0.53, bagian: cangkulAyun},
      ]}
    />
    <Butiran jumlah={20} atas={500} bawah={1300} naik />
  </Panggung>
);

// WAYANG JALAN (buatan sendiri, 0 kredit): satu pose tokoh dipotong jadi badan + 2 kaki (scripts/potong_wayang.py),
// lalu digerakkan seperti melangkah: kaki yang menapak diam di tanah (tidak meluncur), kaki yang lain terangkat
// melengkung ke depan, badan naik-turun & bergoyang sedikit. Dipakai bila tokoh punya lembar pose tapi tidak punya siklus jalan.
const WayangJalan: React.FC<{folder: string; info: Info; x0: number; x1: number; y: number; s: number; dari: number; sampai: number; langkah?: number}> = ({
  folder, info, x0, x1, y, s, dari, sampai, langkah = 60,
}) => {
  const f = useCurrentFrame();
  const halusW = React.useContext(ModeHalus);
  if (f < dari) return null;
  const p = interpolate(f, [dari, sampai], [0, 1], {...klem, easing: Easing.inOut(Easing.sin)});
  const D = x1 - x0;
  const n = Math.max(1, Math.round(Math.abs(D) / (2 * langkah)));
  const L = Math.abs(D) / n; // panjang satu siklus (2 langkah), dibulatkan supaya berhenti dengan kaki rapat
  const g = Math.abs(D) * p;
  const x = x0 + D * p;
  const jalan = f < sampai;
  const kaki = (geserFase: number) => {
    const ph = (((g / L + geserFase) % 1) + 1) % 1;
    if (!jalan) return {dx: 0, dy: 0};
    if (ph < 0.5) return {dx: (L / 4 - ph * L) / s, dy: 0}; // menapak: bergerak mundur relatif badan = diam di tanah
    const u = (ph - 0.5) / 0.5; // mengayun ke depan sambil terangkat
    return {dx: (-L / 4 + (L / 2) * (0.5 - 0.5 * Math.cos(Math.PI * u))) / s, dy: -Math.sin(Math.PI * u) * 18};
  };
  const ka = kaki(0), kb = kaki(0.5);
  const fasa = (g / L) * Math.PI * 2;
  const naik = jalan ? -Math.abs(Math.cos(fasa)) * 5 : 0; // badan naik saat kaki melintas
  const goyang = jalan ? 1.1 * Math.sin(fasa) : 0;
  const kiri = x - info.kepala * s, atas = y - info.h * s;
  const didih = halusW ? `url(#didih${Math.floor(f / 2) % 3}) ` : '';
  const lapis = (nama: string, dx: number, dy: number) => (
    <Img src={staticFile(`latar-ai/${folder}/${nama}.png`)}
      style={{position: 'absolute', left: kiri + dx * s, top: atas + dy * s, width: info.w * s, height: info.h * s, filter: `${didih}drop-shadow(0 4px 4px rgba(0,0,0,0.28))`}} />
  );
  return (
    <>
      <BayanganTanah x={x} y={y} lebar={300 * s} opacity={0.3} />
      <div style={{position: 'absolute', inset: 0, transformOrigin: `${x}px ${y}px`, transform: `rotate(${goyang}deg)`}}>
        {lapis('kaki-kiri', ka.dx, ka.dy)}
        {lapis('kaki-kanan', kb.dx, kb.dy)}
        {lapis('badan', 0, naik)}
      </div>
    </>
  );
};

// Pulang saat berbuka: kamera mundur dari pintu yang terbuka, ia berjalan pulang & bertanya; istri muncul di pintu
const PULANG = {x0: -110, skala: 0.46, mulai: 0.06, selesai: 0.56};
// Suami (rumah/0.png 372x838) mengangkat kepala sedikit supaya pandangannya bertemu istri yang berdiri di tangga pintu.
const kepalaSuamiMenengadah = (dari: number) => (f: number): Bagian[] => [
  {cx: 215, cy: 55, rx: 125, ry: 135, px: 215, py: 155,
    sudut: interpolate(f, [dari + 6, dari + 26], [0, 12], {...klem, easing: Easing.inOut(Easing.sin)}) + 0.8 * Math.sin(f / 19)},
];

// Adegan periuk kosong: suami tetap memandang istri (kepala terangkat), lalu menunduk lelah setelah istri pergi.
// (Mode lama memakai pose menyeka keringat; diganti karena janggal.)
const kepalaSuamiPeriuk = (tunduk: number) => (f: number): Bagian[] => [
  {cx: 215, cy: 55, rx: 125, ry: 135, px: 215, py: 155,
    sudut: 12 - interpolate(f, [tunduk, tunduk + 30], [0, 20], {...klem, easing: Easing.inOut(Easing.sin)}) + 0.8 * Math.sin(f / 19)},
];

// Istri menjawab (lembar istri pose 0, tangan terangkat): tangan bergerak menyertai kalimat, kepala mengangguk pelan.
// Koordinat piksel gambar istri/0.png (386x874). Gerak per kalimat: aktif, lalu jeda.
const gerakIstriMenjawab = (f: number): Bagian[] => {
  const kalimat = 0.5 + 0.5 * Math.sin(f / 23);
  const aktif = interpolate(kalimat, [0.2, 0.5], [0, 1], klem);
  return [
    {cx: 330, cy: 160, rx: 95, ry: 145, px: 296, py: 262, sudut: aktif * (7 * Math.sin(f / 6.5) - 3) + 2 * Math.sin(f / 31)},
    {cx: 185, cy: 70, rx: 105, ry: 140, px: 185, py: 190, sudut: 5 + aktif * 2.5 * Math.max(0, Math.sin(f / 8)) + 1.0 * Math.sin(f / 27)},
  ];
};

const AdeganPulangRumah: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => {
  const f = useCurrentFrame();
  const halus = React.useContext(ModeHalus);
  const mulai = Math.round(d * PULANG.mulai), selesai = Math.round(d * PULANG.selesai) - mulai;
  const xh = xHentiPejalan(JALAN, PULANG.x0, PULANG.skala, selesai);
  const tiba = mulai + selesai + 4;
  // suami lebih dekat ke kamera daripada istri (di tangga pintu) -> harus tampak lebih tinggi (masukan pemilik)
  const sR = ((PULANG.skala * 797) / 838) * (React.useContext(ModeHalus) ? 1.3 : 1);
  return (
    <Panggung latar="depan-rumah" durasi={d} redup={redup} jalur={[[0, 2.4, 720, 880], [d * 0.1, 2.4, 720, 880], [d * 0.48, 1.0, 540, 980], [d, 1.08, 560, 1080]]}>
      <Cahaya x={720} y={900} r={280} warna="#FFC070" kuat={0.55 + 0.08 * Math.sin(f / 5)} />
      <Cahaya x={360} y={560} r={420} warna="#FFB070" kuat={0.4} />
      <Peran babak={[{g: {l: ISTRI, i: 0}, dari: Math.round(d * 0.66), x: 735, y: 1072, s: 0.42, cermin: true}]} />
      {/* Mode halus: tokoh yang SAMA (lembar kerja/rumah: baju pendek, ikat pinggang coklat) berjalan pulang sambil menyeka
          keringat, lalu berhenti & bertanya. Dulu memakai lembar jalan umum (jubah panjang + selendang) -> tampak berganti orang. */}
      {/* Mode halus: tokoh SUDAH tiba di depan pintu (pose asli lembar rumah, tanpa potongan) saat kamera mundur,
          lalu bertanya. Pose menyeka keringat/wayang tidak dipakai (masukan pemilik: janggal & potongan kasar). */}
      {halus ? (
        <Peran
          babak={[
            {g: {l: RUMAH, i: 0}, dari: mulai, x: xh, y: 1250, s: sR, cermin: true, jangkar: 'kepala', bagian: kepalaSuamiMenengadah(Math.round(d * 0.66))},
            {g: {l: RUMAH, i: 0}, dari: tiba, x: xh, y: 1250, s: sR, cermin: true, jangkar: 'kepala', bicara: true, bagian: kepalaSuamiMenengadah(Math.round(d * 0.66))},
          ]}
          pudar={14}
        />
      ) : (
        <>
          <div style={{position: 'absolute', inset: 0, opacity: interpolate(f, [tiba + 6, tiba + 14], [1, 0], klem)}}>
            <Pejalan l={JALAN} x0={PULANG.x0} y={1250} skala={PULANG.skala} mulai={mulai} selesai={selesai} warna={WARNA_PAKAIAN[1]} />
          </div>
          <Peran babak={[{g: {l: RUMAH, i: 0}, dari: tiba, x: xh, y: 1250, s: sR, cermin: true, jangkar: 'kepala', bicara: true}]} pudar={12} />
        </>
      )}
      <Butiran jumlah={14} atas={500} bawah={1250} warna="#FFD9A0" />
    </Panggung>
  );
};
/* ---------- 2:189: masuk rumah dari belakang / dari pintu ---------- */
// Pulang (haji) lalu berjalan MELEWATI pintu rumahnya, terus ke arah belakang rumah (keluar kanan)
const AdeganLewatBelakang: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => {
  const f = useCurrentFrame();
  return (
    <Panggung latar="depan-rumah" durasi={d} redup={redup} zoom={[1.0, 1.05]} titik="60% 60%" geser={[0, 0]}>
      <Cahaya x={720} y={900} r={260} warna="#FFC070" kuat={0.45 + 0.06 * Math.sin(f / 5)} />
      <Cahaya x={360} y={560} r={420} warna="#FFB070" kuat={0.4} />
      <Pejalan l={JALAN} x0={-40} y={1290} skala={0.6} mulai={0} warna={WARNA_PAKAIAN[1]} />
    </Panggung>
  );
};
// Lelaki Anshar pulang lalu masuk lewat pintu rumahnya (berhenti di depan pintu, lalu masuk = memudar)
const AdeganMasukPintu: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => {
  const f = useCurrentFrame();
  const mulai = Math.round(d * 0.05);
  let selesai = 10;
  while (selesai < 400 && xHentiPejalan(JALAN, 150, 0.6, selesai) < 730) selesai++;
  const tiba = mulai + selesai;
  return (
    <Panggung latar="depan-rumah" durasi={d} redup={redup} zoom={[1.0, 1.08]} titik="62% 58%" geser={[0, 0]}>
      <Cahaya x={720} y={900} r={280} warna="#FFC070" kuat={0.5 + 0.08 * Math.sin(f / 5)} />
      <Cahaya x={360} y={560} r={420} warna="#FFB070" kuat={0.4} />
      <div style={{position: 'absolute', inset: 0, opacity: interpolate(f, [tiba + 18, tiba + 34], [1, 0], klem)}}>
        <Pejalan l={JALAN} x0={150} y={1290} skala={0.6} mulai={mulai} selesai={selesai} warna={WARNA_PAKAIAN[1]} />
      </div>
    </Panggung>
  );
};
// Masuk dari arah belakang: berjalan di lorong belakang rumah-rumah, lalu masuk lewat celah di sisi kanan (memudar)
const AdeganLorongBelakang: React.FC<{durasi: number; redup?: boolean; warga?: boolean}> = ({durasi: d, redup, warga}) => {
  const f = useCurrentFrame();
  const x0 = warga ? 480 : 260;
  let selesai = 10;
  while (selesai < 400 && xHentiPejalan(JALAN, x0, 0.55, selesai) < 800) selesai++;
  return (
    <Panggung latar="lorong" durasi={d} redup={redup} zoom={[1.03, 1.08]} titik="60% 60%" geser={[0, 0]}>
      <Cahaya x={760} y={180} r={380} warna="#FFD89A" kuat={0.4} />
      <div style={{position: 'absolute', inset: 0, opacity: interpolate(f, [selesai + 14, selesai + 30], [1, 0], klem)}}>
        <Pejalan l={JALAN} x0={x0} y={1240} skala={0.55} mulai={0} selesai={selesai} warna={WARNA_PAKAIAN[1]} />
      </div>
      {/* warga melihat dan mengangguk: menganggap cara itu kebajikan */}
      {warga ? <TokohUrutan urutan={[{g: {l: BISIK, i: 3}, mulai: 0}]} x={110} y={1225} skala={0.47} jangkar="tengah" goyang={0.9} /> : null}
      {warga ? <TokohUrutan urutan={[{g: {l: BISIK, i: 0}, mulai: 0}]} x={260} y={1235} skala={0.48} jangkar="tengah" goyang={0.9} tunda={25} /> : null}
      <Butiran jumlah={14} atas={600} bawah={1250} ukuran={4} />
    </Panggung>
  );
};
// Beberapa orang di gang seakan mencela lelaki yang masuk lewat pintu (tanpa wajah)
const AdeganDicela: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => (
  <Panggung latar="kampung-gang" durasi={d} redup={redup} zoom={[1.0, 1.06]} titik="50% 62%" geser={[0, 0]}>
    <Cahaya x={540} y={300} r={460} warna="#FFE6B0" kuat={0.35} />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 0}, mulai: 0}]} x={200} y={1330} skala={0.5} goyang={0.6} bicara />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 2}, mulai: 0}]} x={370} y={1300} skala={0.46} goyang={0.5} tunda={20} />
    <TokohUrutan urutan={[{g: {l: WARGA, i: 1}, mulai: 0}]} x={520} y={1275} skala={0.43} goyang={0.5} tunda={40} bicara />
    {/* lelaki yang sama (baju & warna sama dengan adegan masuk pintu), berdiri menghadap orang-orang */}
    <Pejalan l={JALAN} x0={800} y={1335} skala={0.6} arah={-1} mulai={-600} selesai={1} warna={WARNA_PAKAIAN[1]} debu={false} />
  </Panggung>
);

const xPulang = (d: number) => xHentiPejalan(JALAN, PULANG.x0, PULANG.skala, Math.round(d * PULANG.selesai) - Math.round(d * PULANG.mulai));

// "Tidak ada (makanan)": zoom ekstrem ke periuk & mangkuk kosong, lalu istri pergi mencarikan makanan
const AdeganPeriukKosong: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => {
  const a = Math.round(d * 0.4);
  const d2 = d - a;
  // suami lebih dekat ke kamera daripada istri (di tangga pintu) -> harus tampak lebih tinggi (masukan pemilik)
  const sR = ((PULANG.skala * 797) / 838) * (React.useContext(ModeHalus) ? 1.3 : 1);
  const xm = xPulang(183); // durasi adegan pulang (21,91-28,02 dtk)
  const halusP = React.useContext(ModeHalus);
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={a}>
        <Panggung latar="kamar-malam" durasi={a} redup={redup} jalur={[[0, 1.7, 860, 990], [a, 3.1, 900, 1030]]}>
          <LampuKamar />
          <Gelap dari={0} sampai={a} ke={0.18} />
        </Panggung>
      </Sequence>
      <Sequence from={a}>
        <Panggung latar="depan-rumah" durasi={d2} redup={redup} jalur={[[0, 1.16, 560, 1080], [d2, 1.0, 540, 1010]]}>
          <Cahaya x={720} y={900} r={280} warna="#FFC070" kuat={0.55} />
          <Cahaya x={360} y={560} r={420} warna="#FFB070" kuat={0.35} />
          <Peran
            babak={[
              // mode halus: istri tidak digambar berjalan pergi (masukan pemilik: tidak pas) - cukup memudar masuk ke dalam rumah
              ...(halusP
                ? [{g: {l: ISTRI, i: 0}, dari: 0, x: 735, y: 1072, s: 0.42, cermin: true, bicara: true, bagian: gerakIstriMenjawab, hilang: Math.round(d2 * 0.4)}]
                : [
                    {g: {l: ISTRI, i: 0}, dari: 0, x: 735, y: 1072, s: 0.42, cermin: true, bicara: true, bagian: gerakIstriMenjawab},
                    {g: {l: ISTRI, i: 1}, dari: Math.round(d2 * 0.34), x: 715, y: 1080, s: 0.42, ke: [-170, 1160, 0.47] as [number, number, number], sampai: d2 + 20, langkah: true},
                  ]),
            ]}
            pudar={halusP ? 22 : 14}
          />
          <Peran
            babak={[
              {g: {l: RUMAH, i: 0}, dari: 0, x: xm, y: 1250, s: sR, cermin: true, jangkar: 'kepala', bagian: kepalaSuamiPeriuk(Math.round(d2 * 0.4))},
            ]}
          />
        </Panggung>
      </Sequence>
    </AbsoluteFill>
  );
};

// Kelelahan: duduk, terkantuk, lalu tertidur; kamar makin gelap
// TIMELAPSE malam (opsi, 0 kredit): waktu terasa berlalu cepat. Lampu berkedip cepat & makin redup (minyak habis),
// cahaya bulan kebiruan bergeser melintasi dinding & lantai. Dipakai di adegan menunggu -> tertidur.
const TimelapseMalam: React.FC<{durasi: number}> = ({durasi: d}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, d], [0, 1], klem);
  const kedip = 0.5 + 0.5 * Math.sin(f * 1.9) * Math.sin(f * 0.73);
  const redupLampu = 1 - 0.55 * p;
  const bx = interpolate(p, [0, 1], [-80, 760]);
  const by = interpolate(p, [0, 1], [520, 1180]);
  return (
    <>
      <Cahaya x={820} y={362} r={330 * (1 - 0.3 * p)} warna="#FFB45A" kuat={(0.25 + 0.2 * kedip) * redupLampu} />
      <AbsoluteFill style={{background: `rgba(8,10,30,${0.3 * p})`, mixBlendMode: 'multiply'}} />
      <AbsoluteFill style={{
        background: `radial-gradient(420px 260px at ${bx}px ${by}px, rgba(150,180,255,${0.16 + 0.12 * p}) 0%, rgba(150,180,255,0) 100%)`,
        mixBlendMode: 'screen', transform: 'skewX(-18deg)',
      }} />
    </>
  );
};

// Menunggu sampai tertidur (lembar rumah 1-3), 0 kredit: kepala terkantuk-kantuk (terkulai pelan, tersentak bangun),
// lalu tenggelam pelan saat tertidur, lalu terkulai ke bahu saat bersandar. Koordinat piksel gambar asli.
const kepalaTerkantuk = (f: number): Bagian[] => {
  const t = ((f + 10) % 26) / 26;
  const turun = t < 0.82 ? Math.pow(t / 0.82, 1.6) : 1 - (t - 0.82) / 0.18; // terkulai pelan, tersentak cepat
  return [{cx: 210, cy: 70, rx: 135, ry: 140, px: 228, py: 158, sudut: -13 * turun}];
};
const kepalaTenggelam = (dari: number) => (f: number): Bagian[] => [
  {cx: 190, cy: 60, rx: 135, ry: 140, px: 215, py: 152, sudut: -interpolate(f, [dari, dari + 60], [0, 6], {...klem, easing: Easing.out(Easing.sin)}) - 1.2 * Math.sin(f / 24)},
];
const kepalaTerkulai = (dari: number) => (f: number): Bagian[] => [
  {cx: 545, cy: 60, rx: 125, ry: 135, px: 540, py: 152, sudut: interpolate(f, [dari, dari + 45], [0, 7], {...klem, easing: Easing.inOut(Easing.sin)}) + 1.2 * Math.sin(f / 24)},
];

// Mode halus (masukan pemilik): cukup 2 gambar - duduk terkantuk (rumah/2), lalu tertidur bersandar (rumah/3)
// pada tempayan besar di sudut kamar supaya sandarannya nyata. Kamera mendekat ke tempayan.
const AdeganTertidurHalus: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => {
  const ganti = Math.round(d * 0.45);
  return (
    <Panggung latar="kamar-malam" durasi={d} redup={redup} jalur={[[0, 1.05, 600, 960], [d, 1.3, 640, 980]]}>
      <TimelapseMalam durasi={d} />
      <Peran
        babak={[
          {g: {l: RUMAH, i: 2}, dari: 0, x: 600, y: 1075, s: 0.6, tidur: true, bagian: (f) => kepalaTerkantuk(f).map((b) => ({...b, cx: 190, cy: 60, px: 215, py: 152}))},
          {g: {l: RUMAH, i: 3}, dari: ganti, x: 492, y: 1078, s: 0.62, tidur: true, bagian: kepalaTerkulai(ganti)},
        ]}
        pudar={16}
      />
      <Gelap dari={d * 0.4} sampai={d} ke={0.22} />
    </Panggung>
  );
};

const AdeganTertidur: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) =>
  React.useContext(ModeHalus) ? <AdeganTertidurHalus durasi={d} redup={redup} /> : (
  <Panggung latar="kamar-malam" durasi={d} redup={redup} jalur={[[0, 1.0, 540, 1000], [d, 1.32, 500, 1170]]}>
    <LampuKamar />
    <Peran
      babak={[
        {g: {l: RUMAH, i: 1}, dari: 0, x: 600, y: 1345, s: 0.8, jangkar: 'kepala', bagian: kepalaTerkantuk},
        {g: {l: RUMAH, i: 2}, dari: Math.round(d * 0.28), x: 600, y: 1345, s: 0.8, jangkar: 'kepala', tidur: true, bagian: kepalaTenggelam(Math.round(d * 0.28))},
        {g: {l: RUMAH, i: 3}, dari: Math.round(d * 0.62), x: 640, y: 1350, s: 0.76, jangkar: 'kepala', tidur: true, bagian: kepalaTerkulai(Math.round(d * 0.62))},
      ]}
      pudar={10}
    />
    <Gelap dari={d * 0.4} sampai={d} ke={0.28} />
  </Panggung>
);

// Istri kembali membawa mangkuk makanan, menaruhnya di dekatnya; kamera mendorong ekstrem ke mangkuk berasap
const AdeganRugilah: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => {
  const halusR = React.useContext(ModeHalus);
  // mode halus: suami masih tertidur bersandar di tempayan (sama dengan adegan tertidur), istri berlutut di dekat kakinya
  const s = halusR ? 0.55 : 0.74, x = halusR ? 150 : 790, y = halusR ? 1112 : 1255;
  const bx = halusR ? x + 232 * s : x - 232 * s, by = y - 104 * s; // letak mangkuk pada pose berlutut
  const taruh = Math.round(d * 0.33);
  return (
    <Panggung latar="kamar-malam" durasi={d} redup={redup} jalur={[[0, 1.0, 540, 1000], [d * 0.5, 1.06, 600, 1100], [d * 0.82, 2.7, bx, by - 20], [d, 2.85, bx, by - 20]]}>
      <LampuKamar />
      {halusR ? (
        <Peran babak={[{g: {l: RUMAH, i: 3}, dari: 0, x: 492, y: 1078, s: 0.62, tidur: true, bagian: kepalaTerkulai(-60)}]} />
      ) : (
        <Peran babak={[{g: {l: RUMAH, i: 4}, dari: 0, x: 300, y: 1350, s: 0.72, cermin: true}]} />
      )}
      <Peran
        babak={[
          // mode halus: tidak digambar berjalan (masukan pemilik: tampak melayang) - istri memudar masuk, berdiri membawa
          // mangkuk di dekat suami, lalu berlutut menaruhnya
          ...(halusR
            ? [
                {g: {l: ISTRI, i: 2}, dari: Math.round(d * 0.08), x: x + 40, y, s},
                {g: {l: ISTRI, i: 3}, dari: taruh, x, y, s},
              ]
            : [
                {g: {l: ISTRI, i: 2}, dari: 0, x: 1260, y: 1250, s, ke: [x, y, s] as [number, number, number], sampai: taruh - 4, langkah: true, cermin: true},
                {g: {l: ISTRI, i: 3}, dari: taruh, x, y, s, cermin: true},
              ]),
        ]}
        pudar={halusR ? 22 : 16}
      />
      <Uap x={bx} y={by} skala={0.8} dari={taruh + 10} />
    </Panggung>
  );
};

// Tengah hari berikutnya: pusing, roboh, pingsan; seorang sahabat berlari menolong
const AdeganPingsan: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => {
  const f = useCurrentFrame();
  const t = (r: number) => Math.round(d * r);
  const pusing = interpolate(f, [0, t(0.2), t(0.48), t(0.6)], [0.4, 1, 1, 0], klem);
  return (
    <AbsoluteFill style={{filter: `blur(${(1.6 * pusing * (0.5 + 0.5 * Math.sin(f / 5))).toFixed(2)}px)`}}>
      <Panggung latar="kebun-kurma" durasi={d} redup={redup} jalur={[[0, 1.15, 500, 1020], [t(0.28), 1.2, 500, 1060], [t(0.52), 1.38, 500, 1160], [d, 1.12, 600, 1110]]}>
        <Cahaya x={700} y={120} r={560} warna="#FFF4C8" kuat={0.75 + 0.12 * Math.sin(f / 6)} />
        <Sinar x={700} y={120} r={760} warna="#FFF0C0" kuat={0.35} />
        <Peran
          babak={[
            {g: {l: PINGSAN, i: 0}, dari: 0, x: 470, y: 1285, s: 0.56},
            {g: {l: PINGSAN, i: 1}, dari: t(0.28), x: 500, y: 1288, s: 0.56},
            {g: {l: PINGSAN, i: 2}, dari: t(0.46), x: 470, y: 1292, s: 0.56},
          ]}
          pudar={10}
        />
        <Peran
          babak={[
            // satu penolong saja (dulu berganti pakaian: putih-hijau -> bergaris). Datang memudar, berlutut menolong.
            {g: {l: PINGSAN, i: 4}, dari: t(0.6), x: 800, y: 1285, s: 0.56},
          ]}
          pudar={10}
        />
      </Panggung>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 60% 5%, rgba(255,250,225,0.5) 0%, rgba(255,250,225,0) 55%)', opacity: 0.6 + 0.3 * pusing}} />
    </AbsoluteFill>
  );
};

// Berbuka bersama di halaman saat senja (sesudah ayat turun: boleh makan sepanjang malam)
const AdeganBuka: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => (
  <Panggung latar="depan-rumah" durasi={d} redup={redup} jalur={[[0, 1.0, 540, 1060], [d, 1.14, 540, 1160]]}>
    <Cahaya x={360} y={560} r={460} warna="#FFB070" kuat={0.45} />
    <Cahaya x={720} y={900} r={260} warna="#FFC070" kuat={0.5} />
    <div style={{position: 'absolute', left: 90, top: 1255, width: 900, height: 130, borderRadius: '50%', background: 'rgba(120,78,38,0.55)', filter: 'blur(3px)'}} />
    <Peran babak={[{g: {l: MAKAN, i: 2}, dari: 0, x: 545, y: 1262, s: 0.36}]} />
    <Peran babak={[{g: {l: MAKAN, i: 0}, dari: 0, x: 175, y: 1335, s: 0.42}]} />
    <Peran babak={[{g: {l: MAKAN, i: 3}, dari: 0, x: 405, y: 1345, s: 0.42}]} />
    <Peran babak={[{g: {l: MAKAN, i: 1}, dari: 0, x: 690, y: 1345, s: 0.42, cermin: true}]} />
    <Peran babak={[{g: {l: MAKAN, i: 4}, dari: 0, x: 915, y: 1335, s: 0.42, bicara: true}]} />
    <Butiran jumlah={12} atas={500} bawah={1250} warna="#FFD9A0" />
  </Panggung>
);

// Rasulullah ﷺ (siluet cahaya duduk) makan bersama para sahabat di halaman masjid
const AdeganMakanNabi: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => (
  <Panggung latar="masjid-luar" durasi={d} redup={redup} zoom={[1.02, 1.07]} titik="50% 68%" geser={[0, 0]}>
    <div style={{position: 'absolute', left: 120, top: 1268, width: 840, height: 120, borderRadius: '50%', background: 'rgba(120,78,38,0.5)', filter: 'blur(3px)'}} />
    <HadirNabi x={545} tanah={1240} duduk bentuk={{l: MAKAN, i: 2, t: 240}} tinggiP={340} lebarP={270} kuat={1.0} />
    <Peran babak={[{g: {l: MAKAN, i: 0}, dari: 0, x: 175, y: 1335, s: 0.42}]} />
    <Peran babak={[{g: {l: MAKAN, i: 3}, dari: 0, x: 395, y: 1350, s: 0.42}]} />
    <Peran babak={[{g: {l: MAKAN, i: 1}, dari: 0, x: 700, y: 1350, s: 0.42, cermin: true}]} />
    <Peran babak={[{g: {l: MAKAN, i: 4}, dari: 0, x: 915, y: 1335, s: 0.42, bicara: true}]} />
    <Butiran jumlah={12} atas={500} bawah={1250} warna="#FFEBC0" />
  </Panggung>
);

// Makan sahur di kamar, diterangi lampu minyak
const AdeganSahur: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => (
  <Panggung latar="kamar-malam" durasi={d} redup={redup} jalur={[[0, 1.12, 540, 1120], [d, 1.0, 540, 1000]]}>
    <LampuKamar />
    <Peran babak={[{g: {l: MAKAN, i: 3}, dari: 0, x: 360, y: 1345, s: 0.52}]} />
    <Peran babak={[{g: {l: MAKAN, i: 1}, dari: 0, x: 740, y: 1345, s: 0.52, cermin: true}]} />
    <Uap x={560} y={1290} skala={0.7} />
  </Panggung>
);

// Para sahabat sangat gembira dengan turunnya ayat
const AdeganGembira: React.FC<{durasi: number; redup?: boolean}> = ({durasi: d, redup}) => {
  const t = (r: number) => Math.round(d * r);
  return (
    <Panggung latar="kampung-sumur" durasi={d} redup={redup} jalur={[[0, 1.08, 540, 1060], [d, 1.0, 540, 1000]]}>
      <Cahaya x={190} y={422} r={460} warna="#FFD58A" kuat={0.55} />
      <Peran babak={[{g: {l: GEMBIRA, i: 0}, dari: t(0.1), x: 330, y: 1200, s: 0.37}]} />
      <Peran babak={[{g: {l: GEMBIRA, i: 4}, dari: 0, x: -150, y: 1205, s: 0.37, ke: [780, 1210, 0.37], sampai: t(0.75), langkah: true}]} />
      <Peran babak={[{g: {l: GEMBIRA, i: 1}, dari: t(0.05), x: 190, y: 1280, s: 0.45}]} />
      <Peran babak={[{g: {l: GEMBIRA, i: 2}, dari: 0, x: 520, y: 1285, s: 0.45}]} />
      <Peran babak={[{g: {l: GEMBIRA, i: 3}, dari: t(0.15), x: 850, y: 1278, s: 0.44, bicara: true}]} />
      <Butiran jumlah={18} atas={500} bawah={1300} naik />
    </Panggung>
  );
};

// Beberapa adegan bergiliran tiap shot kamera (+-5 dtk) dalam satu adegan panjang (mis. saat ayat dibacakan)
const Seri: React.FC<{daftar: string[]; durasi: number; redup?: boolean}> = ({daftar, durasi, redup}) => {
  const f = useCurrentFrame();
  const kam = React.useContext(KameraKonteks);
  const nShot = Math.max(1, Math.round(durasi / 150));
  const panjang = durasi / nShot;
  const ke = Math.min(nShot - 1, kam?.ke ?? Math.floor(f / panjang));
  const mulai = Math.round(ke * panjang);
  const lama = Math.round((ke + 1) * panjang) - mulai;
  // mode halus: shot berikutnya sudah ada sebelum sapuan cahaya, shot lama bertahan sampai tersapu
  const halus = React.useContext(ModeHalus);
  const awal = halus ? Math.min(mulai, SAPU_AWAL + 2) : 0;
  const sisa = halus ? SAPU + 2 : 0;
  return (
    <Sequence key={ke} from={mulai - awal} durationInFrames={lama + 1 + awal + sisa}>
      {latarLukis(daftar[ke % daftar.length], lama, redup)}
    </Sequence>
  );
};

const RAGAM: Record<string, (d: number, r?: boolean) => React.ReactNode> = {
  lukis_k_tidur_awal: (d, r) => <AdeganTidurAwal durasi={d} redup={r} />,
  lukis_k_kerja_sumur: (d, r) => <AdeganKerjaSumur durasi={d} redup={r} />,
  lukis_k_pulang_rumah: (d, r) => <AdeganPulangRumah durasi={d} redup={r} />,
  lukis_k_periuk_kosong: (d, r) => <AdeganPeriukKosong durasi={d} redup={r} />,
  lukis_k_tertidur: (d, r) => <AdeganTertidur durasi={d} redup={r} />,
  lukis_k_rugilah: (d, r) => <AdeganRugilah durasi={d} redup={r} />,
  lukis_k_pingsan_kebun: (d, r) => <AdeganPingsan durasi={d} redup={r} />,
  lukis_k_buka: (d, r) => <AdeganBuka durasi={d} redup={r} />,
  lukis_k_makan_nabi: (d, r) => <AdeganMakanNabi durasi={d} redup={r} />,
  lukis_k_lewat_belakang: (d, r) => <AdeganLewatBelakang durasi={d} redup={r} />,
  lukis_k_masuk_pintu: (d, r) => <AdeganMasukPintu durasi={d} redup={r} />,
  lukis_k_dicela: (d, r) => <AdeganDicela durasi={d} redup={r} />,
  lukis_k_lorong_belakang: (d, r) => <AdeganLorongBelakang durasi={d} redup={r} />,
  lukis_k_lorong_warga: (d, r) => <AdeganLorongBelakang durasi={d} redup={r} warga />,
  lukis_k_rombongan_ihram: (d, r) => (
    <Panggung latar="jalan-kafilah" durasi={d} redup={r} zoom={[1.0, 1.06]} titik="50% 60%" geser={[0, 0]}>
      <Cahaya x={1000} y={130} r={460} warna="#FFE2A0" kuat={0.5} />
      <Pejalan l={IHRAM_SAI} x0={60} y={1120} skala={0.72} mulai={0} fase={0} />
      <Pejalan l={IHRAM_SAI} x0={-140} y={1150} skala={0.78} mulai={6} fase={3} />
      <Pejalan l={IHRAM_SAI} x0={-340} y={1180} skala={0.84} mulai={12} fase={5} />
    </Panggung>
  ),
  lukis_k_sahur: (d, r) => <AdeganSahur durasi={d} redup={r} />,
  lukis_k_gembira: (d, r) => <AdeganGembira durasi={d} redup={r} />,
  lukis_wahyu_gurun: (d, r) => <AdeganWahyuDi durasi={d} redup={r} latar="gurun-malam" x={620} tanah={1080} malam titik="50% 55%" />,
  lukis_wahyu_fajar: (d, r) => <AdeganWahyuDi durasi={d} redup={r} latar="madinah-pagi" x={600} tanah={900} zoom={[1.08, 1.0]} />,
  lukis_wahyu_bukit: (d, r) => <AdeganWahyuDi durasi={d} redup={r} latar="kampung-bukit" x={640} tanah={760} zoom={[1.0, 1.08]} titik="55% 40%" />,
  lukis_wahyu_pinggir: (d, r) => <AdeganWahyuDi durasi={d} redup={r} latar="pinggir-madinah" x={420} tanah={760} zoom={[1.06, 1.0]} titik="35% 40%" />,
  lukis_wahyu_masjid: (d, r) => <AdeganWahyuDi durasi={d} redup={r} latar="masjid-luar" x={540} tanah={1180} zoom={[1.0, 1.06]} titik="50% 60%" nabi />,
  lukis_madinah_malam: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="madinah-malam" zoom={[1.1, 1.0]} titik="50% 60%" bintang
      sorot={[[420, 1150, 200, '#FFC870', 0.45], [820, 1180, 160, '#FFC870', 0.4]]} />
  ),
  lukis_madinah_pagi: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="madinah-pagi" zoom={[1.0, 1.1]} titik="30% 45%" burung={260}
      sorot={[[150, 640, 460, '#FFE2A0', 0.55]]} />
  ),
  lukis_gurun_pagi: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="gurun-pagi" zoom={[1.0, 1.08]} titik="60% 40%" burung={300}
      sorot={[[860, 600, 420, '#FFD58A', 0.55]]} />
  ),
  lukis_pinggir_madinah: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="pinggir-madinah" zoom={[1.08, 1.0]} titik="50% 55%" pejalan
      sorot={[[980, 360, 420, '#FFE2A0', 0.5]]} />
  ),
  lukis_bintang_gurun: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="madinah-malam" zoom={[1.0, 1.12]} titik="60% 20%" geser={[0, 0]} bintang
      sorot={[[760, 300, 380, '#DDE8FF', 0.3]]} />
  ),
  lukis_wahyu_hujrah: (d, r) => <AdeganWahyuDi durasi={d} redup={r} latar="hujrah-malam" x={330} tanah={1190} malam nabi zoom={[1.0, 1.06]} titik="30% 60%" />,
  lukis_wahyu_atap: (d, r) => <AdeganWahyuDi durasi={d} redup={r} latar="atap-malam" x={560} tanah={1260} malam nabi berdiri zoom={[1.06, 1.0]} titik="50% 45%" />,
  lukis_atap_bintang: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="atap-malam" zoom={[1.0, 1.1]} titik="55% 25%" geser={[0, 0]} bintang
      sorot={[[880, 180, 160, '#FFF6DC', 0.4]]} />
  ),
  lukis_oasis_fajar: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="oasis-fajar" zoom={[1.0, 1.08]} titik="60% 35%" burung={330}
      sorot={[[740, 480, 380, '#FFD0A0', 0.55]]} />
  ),
  lukis_lembah_makkah: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="lembah-makkah" zoom={[1.08, 1.0]} titik="45% 45%" burung={380}
      sorot={[[60, 460, 460, '#FFE2A0', 0.55]]} />
  ),
  lukis_jalan_kafilah: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="jalan-kafilah" zoom={[1.0, 1.08]} titik="55% 50%" pejalan
      sorot={[[1000, 130, 460, '#FFE2A0', 0.55]]} />
  ),
  lukis_kebun_kurma: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="kebun-kurma" zoom={[1.08, 1.0]} titik="50% 55%" pejalan
      sorot={[[700, 120, 420, '#FFF0C0', 0.45]]} />
  ),
  lukis_halaman_pohon: (d, r) => (
    <AdeganPemandangan durasi={d} redup={r} latar="halaman-pohon" zoom={[1.0, 1.08]} titik="50% 50%"
      sorot={[[1000, 160, 460, '#FFE2A0', 0.5]]} />
  ),
  lukis_halaman_duduk: (d, r) => <AdeganHalamanDuduk durasi={d} redup={r} />,
  lukis_kemah_malam: (d, r) => <AdeganKemahMalam durasi={d} redup={r} />,
  lukis_salam_gang: (d, r) => <AdeganSalamGang durasi={d} redup={r} />,
  lukis_menuju_masjid: (d, r) => <AdeganMenujuMasjid durasi={d} redup={r} />,
  lukis_k_lapor_nabi: (d, r) => <AdeganLaporNabi durasi={d} redup={r} />,
  lukis_k_lapor_wahyu: (d, r) => <AdeganLaporNabi durasi={d} redup={r} wahyu />,
};

// Gaya lukis-3D: daftar gambar AI ('lukis3d:a,b,c'); tiap shot kamera (+-5 dtk) ganti gambar berikutnya
// gaya gambar: '3d' (render 3D asli) atau 'lukis' (versi lukisan halus dari gambar yang sama, awalan 3dl-)
export const GayaKonteks = React.createContext<string>('3d');
const Lukis3D: React.FC<{daftar: string[]; durasi: number; redup?: boolean}> = ({daftar, durasi, redup}) => {
  const kam = React.useContext(KameraKonteks);
  const awalan = React.useContext(GayaKonteks) === 'lukis' ? '3dl' : '3d';
  const i = (kam?.ke ?? 0) % daftar.length;
  return <Panggung key={i} latar={`${awalan}-${daftar[i]}`} durasi={durasi} redup={redup} zoom={[1, 1]} geser={[0, 0]} gelapBawah={0.7} />;
};

export const latarLukis = (latar: string | undefined, durasi: number, redup?: boolean): React.ReactNode | null => {
  // gambar latar lama apa adanya (tanpa tokoh): 'lukis_img:<nama file latar-ai>'
  if (latar?.startsWith('lukis_img:')) return <Panggung latar={latar.slice(10)} durasi={durasi} redup={redup} />;
  if (latar?.startsWith('lukis_seri:')) return <Seri daftar={latar.slice(11).split(',')} durasi={durasi} redup={redup} />;
  if (latar?.startsWith('lukis3d:')) return <Lukis3D daftar={latar.slice(8).split(',')} durasi={durasi} redup={redup} />;
  switch (latar) {
    case 'lukis_imam_baitul':
      return <AdeganImamBaitul durasi={durasi} redup={redup} />;
    case 'lukis_wahyu_siang':
      return <AdeganWahyuDi durasi={durasi} redup={redup} latar="masjid-luar" x={540} tanah={1215} nabi berdiri zoom={[1.0, 1.05]} titik="50% 55%" />;
    case 'lukis_baitul_maqdis':
      return <AdeganBaitulMaqdis durasi={durasi} redup={redup} />;
    case 'lukis_pindah_kiblat':
      return <AdeganPindahKiblat durasi={durasi} redup={redup} />;
    case 'lukis_k_pindah_kiblat_rukuk':
      return <AdeganShafPutar durasi={durasi} redup={redup} putar pembawa="ada" />;
    case 'lukis_k_shaf_rukuk_kabar':
      return <AdeganShafPutar durasi={durasi} redup={redup} pembawa="datang" />;
    case 'lukis_makam':
      return <AdeganMakam durasi={durasi} redup={redup} />;
    case 'lukis_makam_cahaya':
      return <AdeganMakam durasi={durasi} redup={redup} cahaya />;
    case 'lukis_majelis':
      return <AdeganMajelis durasi={durasi} redup={redup} />;
    case 'lukis_wahyu_turun':
      return <AdeganWahyu durasi={durasi} redup={redup} />;
    case 'lukis_masjid_shaf':
      return <AdeganShaf durasi={durasi} redup={redup} />;
    case 'lukis_masjid':
      return <AdeganMasjid durasi={durasi} redup={redup} />;
    case 'lukis_yatsrib':
      return <AdeganYatsrib durasi={durasi} redup={redup} />;
    case 'lukis_yatsrib_benteng':
      return <AdeganYatsrib durasi={durasi} redup={redup} benteng />;
    case 'lukis_janji_nabi':
      return <AdeganJanjiNabi durasi={durasi} redup={redup} />;
    case 'lukis_berpaling':
      return <AdeganBerpaling durasi={durasi} redup={redup} />;
    case 'lukis_ruang_kitab':
      return <AdeganRuangKitab durasi={durasi} redup={redup} />;
    case 'lukis_tanya_nabi':
      return <AdeganTanyaNabi durasi={durasi} redup={redup} />;
    case 'lukis_tanya_nabi_sahabat':
      return <AdeganPasukanTanya durasi={durasi} redup={redup} />;
    case 'lukis_nabi_diam':
      return <AdeganPasukanTanya durasi={durasi} redup={redup} diam />;
    case 'lukis_berpaling_cahaya':
      return <AdeganBerpalingCahaya durasi={durasi} redup={redup} />;
    case 'lukis_shaf_kiri':
      return <AdeganPindahKiblat durasi={durasi} redup={redup} diam />;
    case 'lukis_shaf_rukuk':
      return <AdeganPindahKiblat durasi={durasi} redup={redup} diam rukuk />;
    case 'lukis_datang':
      return <AdeganDatang durasi={durasi} redup={redup} />;
    case 'lukis_datang_tua':
      return <AdeganDatang durasi={durasi} redup={redup} tua />;
    case 'lukis_datang_yahudi':
      return <AdeganDatang durasi={durasi} redup={redup} tua warna={BIRU_YAHUDI} />;
    case 'lukis_pasukan_malam':
      return <AdeganPasukanMalam durasi={durasi} redup={redup} />;
    case 'lukis_gurun_malam':
      return <AdeganGurunMalam durasi={durasi} redup={redup} />;
    case 'lukis_shalat_malam':
      return <AdeganShalatMalam durasi={durasi} redup={redup} />;
    case 'lukis_shalat_utara':
      return <AdeganShalatArah durasi={durasi} redup={redup} arah={-1} />;
    case 'lukis_shalat_selatan':
      return <AdeganShalatArah durasi={durasi} redup={redup} arah={1} />;
    case 'lukis_garis_pagi':
      return <AdeganGarisPagi durasi={durasi} redup={redup} />;
    case 'lukis_najran_tiba':
      return <AdeganNajranTiba durasi={durasi} redup={redup} />;
    case 'lukis_debat_najran':
      return <AdeganDebatNajran durasi={durasi} redup={redup} giliran="keduanya" />;
    case 'lukis_debat_yahudi':
      return <AdeganDebatNajran durasi={durasi} redup={redup} giliran="yahudi" />;
    case 'lukis_debat_nasrani':
      return <AdeganDebatNajran durasi={durasi} redup={redup} giliran="nasrani" />;
    case 'lukis_debat_pohon':
      return <AdeganDebatNajran durasi={durasi} redup={redup} giliran="keduanya" latar="halaman-pohon" />;
    case 'lukis_debat_yahudi_dekat':
      return <AdeganDebatNajran durasi={durasi} redup={redup} giliran="yahudi" latar="halaman-pohon" dekat />;
    case 'lukis_debat_nasrani_dekat':
      return <AdeganDebatNajran durasi={durasi} redup={redup} giliran="nasrani" latar="halaman-pohon" dekat />;
    case 'lukis_kabar_dibawa':
      return <AdeganKabarDibawa durasi={durasi} redup={redup} />;
    case 'lukis_pasar':
      return <AdeganPasar durasi={durasi} redup={redup} />;
    case 'lukis_lorong':
      return <AdeganLorong durasi={durasi} redup={redup} />;
    case 'lukis_lorong_yahudi':
      return <AdeganLorong durasi={durasi} redup={redup} yahudi />;
    case 'lukis_kabah_malam':
      return <AdeganKabahMalam durasi={durasi} redup={redup} />;
    case 'lukis_kabah_siang':
      return <AdeganKabahSiang durasi={durasi} redup={redup} />;
    case 'lukis_kabah_tawaf':
      return <AdeganKabahSiang durasi={durasi} redup={redup} tawaf />;
    case 'lukis_maqam':
      return <AdeganMaqam durasi={durasi} redup={redup} />;
    case 'lukis_kabah_dibangun':
      return <AdeganKabahDibangun durasi={durasi} redup={redup} />;
    case 'lukis_ajakan_yahudi':
      return <AdeganAjakanYahudi durasi={durasi} redup={redup} />;
    case 'lukis_ajakan_nasrani':
      return <AdeganAjakanNasrani durasi={durasi} redup={redup} />;
    case 'lukis_ajakan_lebar':
      return <AdeganAjakanLebar durasi={durasi} redup={redup} />;
    case 'lukis_ajakan_wahyu':
      return <AdeganAjakanYahudi durasi={durasi} redup={redup} wahyu />;
    case 'lukis_ajakan_jawab':
      return <AdeganAjakanYahudi durasi={durasi} redup={redup} jawab />;
    case 'lukis_jalan_lurus':
      return <AdeganJalanLurus durasi={durasi} redup={redup} />;
    case 'lukis_langit_ibrahim':
      return <AdeganLangitIbrahim durasi={durasi} redup={redup} />;
    case 'lukis_shafa_marwah':
      return <AdeganShafaMarwah durasi={durasi} redup={redup} />;
    case 'lukis_shafa_marwah_redup':
      return <AdeganShafaMarwah durasi={durasi} redup={redup} berat />;
    case 'lukis_sai_cahaya':
      return <AdeganSaiCahaya durasi={durasi} redup={redup} />;
    case 'lukis_majelis_tanya':
      return <AdeganMajelisTanya durasi={durasi} redup={redup} />;
    case 'lukis_majelis_wahyu':
      return <AdeganMajelisTanya durasi={durasi} redup={redup} wahyu />;
    case 'lukis_usul_umar':
      return <AdeganUsulUmar durasi={durasi} redup={redup} />;
    case 'lukis_usul_umar_wahyu':
      return <AdeganUsulUmar durasi={durasi} redup={redup} wahyu />;
    case 'lukis_kabah_tinggi':
      return <AdeganKabahTinggi durasi={durasi} redup={redup} />;
    case 'lukis_maqam_nabi':
      return <AdeganMaqamNabi durasi={durasi} redup={redup} />;
    case 'lukis_kampung_gang':
      return <AdeganKampungGang durasi={durasi} redup={redup} />;
    case 'lukis_kampung_bukit':
      return <AdeganKampungBukit durasi={durasi} redup={redup} />;
    case 'lukis_kampung_sumur':
      return <AdeganKampungSumur durasi={durasi} redup={redup} />;
    case 'lukis_kampung_senja':
      return <AdeganKampungSenja durasi={durasi} redup={redup} />;
    case 'lukis_anshar_senja':
      return <AdeganAnsharSenja durasi={durasi} redup={redup} />;
    case 'lukis_warga_sumur':
      return <AdeganWargaSumur durasi={durasi} redup={redup} />;
    case 'lukis_bisik_gang':
      return <AdeganBisikGang durasi={durasi} redup={redup} />;
    case 'lukis_bisik_gang_yahudi':
      return <AdeganBisikGang durasi={durasi} redup={redup} yahudi />;
    case 'lukis_usul_madinah':
      return <AdeganUsulMadinah durasi={durasi} redup={redup} />;
    default:
      return latar && RAGAM[latar] ? RAGAM[latar](durasi, redup) : null;
  }
};

// Dipakai juga oleh video pengantar (src/PengantarLukis.tsx)
export {Panggung, TokohUrutan, Cahaya, Sinar, Butiran, Malam, Sprite, MAJELIS};
export type {Lembar, Gambar, Info};


// UJI GERAK gaya cel anime + cat air: latar uji (16:9, dipotong tegak) + satu tokoh berjalan lalu berhenti.
// Teknik kartun alami (dari skill hand-drawn-cartoon & cartoon-shorts-kit, 0 kredit):
// - garis "mendidih": 3 filter getar halus bergantian tiap 2 frame (12 fps), kuat di tokoh, sangat lemah di latar
// - antisipasi -> gerak -> mantap: condong ke belakang sebelum melangkah, condong maju sedikit saat berhenti lalu tenang
// - dunia hidup: burung melintas, debu cahaya melayang, napas saat diam (dari Pejalan)
export const DidihDef: React.FC = () => (
  <svg width={0} height={0} style={{position: 'absolute'}}>
    {[2, 9, 17].map((seed, k) => (
      <React.Fragment key={k}>
        <filter id={`didih${k}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={1} seed={seed} />
          <feDisplacementMap in="SourceGraphic" scale={1.3} />
        </filter>
        <filter id={`didihL${k}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={1} seed={seed + 3} />
          <feDisplacementMap in="SourceGraphic" scale={1.6} />
        </filter>
      </React.Fragment>
    ))}
  </svg>
);

const BurungKartun: React.FC<{f: number; mulai: number; y: number; skala: number; cepat: number}> = ({f, mulai, y, skala, cepat}) => {
  const t = f - mulai;
  if (t < 0) return null;
  const x = 1150 - t * cepat;
  if (x < -80) return null;
  const kepak = Math.sin(t * 0.55) * 9;
  return (
    <svg style={{position: 'absolute', left: x, top: y + Math.sin(t / 17) * 12, overflow: 'visible'}} width={1} height={1}>
      <path d={`M ${-22 * skala} ${kepak * skala} Q ${-10 * skala} ${-6 * skala} 0 0 Q ${10 * skala} ${-6 * skala} ${22 * skala} ${kepak * skala}`}
        fill="none" stroke="#4a3526" strokeWidth={3.2 * skala} strokeLinecap="round" />
    </svg>
  );
};

const DebuCahaya: React.FC<{f: number; redup?: boolean}> = ({f, redup}) => (
  // titik debu cahaya dihapus (27 Des 2026)
  <>{null}</>
);
const _DebuLama: React.FC<{f: number; redup?: boolean}> = ({f, redup}) => (
  <>
    {Array.from({length: 7}, (_, k) => {
      const x0 = random(`dc-x${k}`) * 1080, y0 = 700 + random(`dc-y${k}`) * 1000;
      const x = x0 + Math.sin((f + k * 40) / 47) * 30 + f * 0.25;
      const y = y0 - f * (0.15 + random(`dc-v${k}`) * 0.25);
      const a = (0.15 + 0.22 * Math.sin((f + k * 23) / 29) ** 2) * (redup ? 0.45 : 1);
      const r = 1.5 + random(`dc-r${k}`) * 2;
      return <div key={k} style={{position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: '50%', background: '#fff3cf', opacity: a, filter: 'blur(1px)'}} />;
    })}
  </>
);

export const UjiGerakCelair: React.FC = () => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, 240], [1.0, 1.06]);
  const didih = Math.floor(f / 2) % 3; // ganti tiap 2 frame
  // antisipasi (f 0-12): condong ke belakang lalu melangkah; mantap (f 178-205): condong maju sedikit lalu tegak
  const condong = interpolate(f, [0, 8, 14], [0, -1.6, 0.6], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
    + (f > 14 && f < 178 ? 0.6 : 0)
    + interpolate(f, [178, 186, 196, 206], [0.6, 1.4, -0.3, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * (f >= 178 ? 1 : 0);
  // perkiraan letak kaki tokoh untuk titik putar condong
  const xKaki = -60 + 6.2 * Math.max(0, Math.min(f, 186) - 8);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <DidihDef />
      <ModeHalus.Provider value>
        <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: '50% 80%'}}>
          <AbsoluteFill style={{filter: `url(#didihL${didih})`}}>
            <Img src={staticFile('latar-ai/uji-celair-kampung-gang.png')} style={{position: 'absolute', left: (1080 - 3413) / 2 + 60, top: 0, width: 3413, height: 1920}} />
          </AbsoluteFill>
          <BurungKartun f={f} mulai={20} y={330} skala={1} cepat={5.5} />
          <BurungKartun f={f} mulai={34} y={290} skala={0.8} cepat={5.1} />
          <BurungKartun f={f} mulai={120} y={420} skala={0.7} cepat={4.6} />
          <Pejalan l={CELAIR_JALAN} x0={-60} y={1690} skala={1.55} mulai={12} majuPerGambar={16} perGambar={4} selesai={170} />
          <DebuCahaya f={f} />
        </AbsoluteFill>
      </ModeHalus.Provider>
    </AbsoluteFill>
  );
};


// Dunia ikut hidup di gaya lukis lama (mode halus, 0 kredit): debu cahaya selalu; burung hanya di adegan luar siang/senja.
const ADA_LANGIT = /kampung|kabah|gurun|shafa|marwah|jalan|bukit|halaman|kebun|kafilah|baqi|madinah|lembah|pasar|ladang|uhud|badar/;
export const HidupLatar: React.FC<{latar?: string; redup?: boolean}> = ({latar, redup}) => {
  const f = useCurrentFrame();
  const id = latar ?? '';
  const malam = /malam|redup|gelap|fajar|wahyu|hujrah|dalam|rumah|ruang|masjid_dalam/.test(id);
  const burung = !malam && ADA_LANGIT.test(id);
  const geser = Math.floor(random(`burung-${id}`) * 60);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {burung ? (
        <>
          <BurungKartun f={f} mulai={30 + geser} y={260 + geser * 2} skala={0.9} cepat={5.2} />
          <BurungKartun f={f} mulai={42 + geser} y={225 + geser * 2} skala={0.7} cepat={4.9} />
        </>
      ) : null}
      <DebuCahaya f={f} redup={redup || malam} />
    </AbsoluteFill>
  );
};
