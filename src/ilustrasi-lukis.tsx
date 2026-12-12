import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import infoMajelis from '../public/latar-ai/majelis/info.json';
import infoBerbalik from '../public/latar-ai/berbalik/info.json';
import infoShalat1 from '../public/latar-ai/shalat-1/info.json';
import infoShalat2 from '../public/latar-ai/shalat-2/info.json';
import infoShalat3 from '../public/latar-ai/shalat-3/info.json';
import infoBerdebat from '../public/latar-ai/berdebat/info.json';

// Ilustrasi "lukis": latar lukisan AI + tokoh sprite lukisan yang dianimasikan per frame.
// Adab: Rasulullah ﷺ dan Jibril hanya berupa cahaya; sahabat yang disebut namanya tidak digambarkan;
// orang-orang biasa ditampilkan dengan wajah tertutup bayangan (sudah begitu dari gambarnya).
// Kunci latar diawali "lukis_" agar ilustrasi lama (2:144 dsb.) tidak berubah.

const klem = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type Info = {w: number; h: number; kepala: number; tumit: number; kanan: number};
type Lembar = {folder: string; info: Info[]};

const MAJELIS: Lembar = {folder: 'majelis', info: infoMajelis};
const BERBALIK: Lembar = {folder: 'berbalik', info: infoBerbalik};
const S1: Lembar = {folder: 'shalat-1', info: infoShalat1};
const S2: Lembar = {folder: 'shalat-2', info: infoShalat2};
const S3: Lembar = {folder: 'shalat-3', info: infoShalat3};
// 0: ahli kitab berbicara (hadap kiri), 1: tokoh tua bersedekap (hadap kiri), 2: tokoh tua berbalik pergi,
// 3: lelaki Arab menjelaskan (hadap kanan), 4: lelaki Arab mendengarkan (hadap kanan)
const DEBAT: Lembar = {folder: 'berdebat', info: infoBerdebat};

type Gambar = {l: Lembar; i: number};

/* ---------- Kamera: latar + isi bergerak pelan bersama ---------- */

const Panggung: React.FC<{
  latar: string; durasi: number; redup?: boolean; children?: React.ReactNode;
  zoom?: [number, number]; geser?: [number, number]; titik?: string; gelapBawah?: number;
}> = ({latar, durasi, redup, children, zoom = [1.0, 1.07], geser = [-14, 14], titik = '50% 62%', gelapBawah = 0.78}) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, Math.max(1, durasi)], zoom, {...klem, easing: Easing.inOut(Easing.quad)});
  const x = interpolate(f, [0, Math.max(1, durasi)], geser, klem);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#120d08'}}>
      <AbsoluteFill style={{transform: `translateX(${x}px) scale(${z})`, transformOrigin: titik}}>
        <Img src={staticFile(`latar-ai/${latar}.png`)} style={{position: 'absolute', left: -20, top: 0, width: 1120, height: 1920, objectFit: 'cover'}} />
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

const Sprite: React.FC<{g: Gambar; x: number; y: number; skala: number; jangkar?: 'tumit' | 'tengah'; opacity?: number; cermin?: boolean}> = ({
  g, x, y, skala, jangkar = 'tumit', opacity = 1, cermin,
}) => {
  const d = g.l.info[g.i];
  const ax = jangkar === 'tumit' ? d.tumit : (d.tumit + d.kanan) / 2;
  const kiri = cermin ? x - (d.w - ax) * skala : x - ax * skala;
  return (
    <Img
      src={staticFile(`latar-ai/${g.l.folder}/${g.i}.png`)}
      style={{
        position: 'absolute', left: kiri, top: y - d.h * skala, width: d.w * skala, height: d.h * skala, opacity,
        transform: cermin ? 'scaleX(-1)' : undefined,
        filter: 'drop-shadow(0 6px 6px rgba(0,0,0,0.35))',
      }}
    />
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
const TokohUrutan: React.FC<{
  urutan: {g: Gambar; mulai: number}[]; x: number; y: number; skala: number; jangkar?: 'tumit' | 'tengah'; pudar?: number; tunda?: number;
  cermin?: boolean;
}> = ({urutan, x, y, skala, jangkar, pudar = 7, tunda = 0, cermin}) => {
  const f = useCurrentFrame() - tunda;
  let k = 0;
  for (let i = 0; i < urutan.length; i++) if (f >= urutan[i].mulai) k = i;
  const sekarang = urutan[k];
  const masuk = k === 0 ? 1 : interpolate(f, [sekarang.mulai, sekarang.mulai + pudar], [0, 1], klem);
  const napas = 1 + 0.006 * Math.sin((f + x) / 14);
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: `${x}px ${y}px`, transform: `scaleY(${napas})`}}>
      <BayanganTanah x={x + 60 * skala * (cermin ? -1 : 1)} y={y} lebar={420 * skala} />
      {k > 0 && masuk < 1 ? <Sprite g={urutan[k - 1].g} x={x} y={y} skala={skala} jangkar={jangkar} cermin={cermin} /> : null}
      <Sprite g={sekarang.g} x={x} y={y} skala={skala} jangkar={jangkar} opacity={masuk} cermin={cermin} />
    </div>
  );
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

// Satu shaf yang berbalik dari arah Baitul Maqdis (kiri) ke arah Ka'bah (kanan)
const AdeganPindahKiblat: React.FC<{durasi: number; redup?: boolean; diam?: boolean}> = ({durasi, redup, diam}) => {
  const f = useCurrentFrame();
  // diam: shaf tetap menghadap kiri (Baitul Maqdis), belum berbalik
  const mulai = diam ? 1e6 : Math.round(Math.min(durasi * 0.2, 45));
  const langkah = Math.max(4, Math.min(9, Math.floor((durasi * 0.6) / 5)));
  const urutan = [0, 1, 2, 3, 4].map((i) => ({g: {l: BERBALIK, i}, mulai: i === 0 ? 0 : mulai + (i - 1) * langkah}));
  const akhir = mulai + 4 * langkah;
  const kiri = interpolate(f, [mulai, akhir], [1, 0.15], klem);
  const kanan = interpolate(f, [mulai, akhir + 10], [0.15, 1], klem);
  const xs = [190, 420, 650, 880];
  return (
    <Panggung latar="masjid-dalam" durasi={durasi} redup={redup} zoom={[1.03, 1.08]}>
      <Cahaya x={-60} y={900} r={520} warna="#FFE7B0" kuat={0.75 * kiri} />
      <Cahaya x={1140} y={900} r={560} warna="#FFD98A" kuat={0.95 * kanan} />
      {xs.map((x, i) => (
        <TokohUrutan key={i} urutan={urutan} x={x} y={1212} skala={0.48} jangkar="tengah" tunda={i * 2} pudar={Math.min(6, langkah)} />
      ))}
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
  const f = useCurrentFrame();
  const gerak = (i: number) => 3 * Math.sin((f + i * 17) / 16);
  const posisi: [number, number, number, number][] = [
    // [indeks gambar, x tumit, y tanah, skala]
    [0, 150, 1120, 0.37],
    [2, 430, 1128, 0.37],
    [3, 110, 1205, 0.44],
    [1, 400, 1212, 0.44],
  ];
  return (
    <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.0, 1.06]} geser={[10, -10]}>
      <Cahaya x={900} y={1000} r={520} warna="#FFD58A" kuat={0.9} denyut={0.06} />
      <Sinar x={900} y={1000} r={560} warna="#FFE9B8" kuat={0.55} />
      <Cahaya x={900} y={1000} r={170} warna="#FFFBEA" kuat={0.95} denyut={0.04} />
      {posisi.map(([i, x, y, sk], k) => (
        <div key={k} style={{position: 'absolute', left: 0, top: gerak(k), width: 1080, height: 1920}}>
          <TokohUrutan urutan={[{g: {l: MAJELIS, i}, mulai: 0}]} x={x} y={y} skala={sk} />
        </div>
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
  const f = useCurrentFrame();
  const bicara = 4 * Math.sin(f / 7);
  return (
    <Panggung latar="yatsrib-benteng" durasi={durasi} redup={redup} zoom={[1.04, 1.1]} titik="50% 60%">
      <Cahaya x={540} y={520} r={420} warna="#FFE7B8" kuat={0.35} />
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 4}, mulai: 0}]} x={300} y={1215} skala={0.5} jangkar="tengah" />
      <div style={{position: 'absolute', left: 0, top: bicara * 0.4, width: 1080, height: 1920}}>
        <TokohUrutan urutan={[{g: {l: DEBAT, i: 0}, mulai: 0}]} x={760} y={1215} skala={0.5} jangkar="tengah" />
      </div>
      <Butiran jumlah={14} atas={700} bawah={1250} />
    </Panggung>
  );
};

// Menolak: lelaki Arab mengajak, tokoh tua bersedekap lalu berbalik pergi
const AdeganBerpaling: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  const balik = Math.round(Math.min(durasi * 0.45, 75));
  const pergi = interpolate(f, [balik, balik + 120], [0, 170], klem);
  const pudar = interpolate(f, [balik + 60, balik + 140], [1, 0.25], klem);
  return (
    <Panggung latar="yatsrib-benteng" durasi={durasi} redup={redup} zoom={[1.06, 1.1]} titik="50% 60%">
      <Cahaya x={540} y={520} r={420} warna="#FFE7B8" kuat={0.3} />
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 3}, mulai: 0}]} x={300} y={1215} skala={0.5} jangkar="tengah" />
      <div style={{position: 'absolute', left: pergi, top: 0, width: 1080, height: 1920, opacity: pudar}}>
        <TokohUrutan
          urutan={[{g: {l: DEBAT, i: 1}, mulai: 0}, {g: {l: DEBAT, i: 2}, mulai: balik}]}
          x={760} y={1215} skala={0.5} jangkar="tengah" cermin={f >= balik}
        />
      </div>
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
const AdeganTanyaNabi: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  return (
    <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.0, 1.06]} geser={[-10, 10]}>
      <Cahaya x={180} y={1000} r={520} warna="#FFD58A" kuat={0.9} denyut={0.06} />
      <Sinar x={180} y={1000} r={560} warna="#FFE9B8" kuat={0.55} />
      <Cahaya x={180} y={1000} r={170} warna="#FFFBEA" kuat={0.95} denyut={0.04} />
      <div style={{position: 'absolute', left: 0, top: 1.5 * Math.sin(f / 9), width: 1080, height: 1920}}>
        <TokohUrutan urutan={[{g: {l: DEBAT, i: 0}, mulai: 0}]} x={600} y={1215} skala={0.47} jangkar="tengah" />
      </div>
      <TokohUrutan urutan={[{g: {l: DEBAT, i: 1}, mulai: 0}]} x={850} y={1205} skala={0.45} jangkar="tengah" />
      <Butiran jumlah={22} atas={600} bawah={1250} warna="#FFEBC0" />
    </Panggung>
  );
};

// Menolak di hadapan Nabi ﷺ (cahaya): tokoh tua bersedekap lalu berbalik pergi
const AdeganBerpalingCahaya: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  const balik = Math.round(Math.min(durasi * 0.4, 70));
  const pergi = interpolate(f, [balik, balik + 120], [0, 170], klem);
  const pudar = interpolate(f, [balik + 60, balik + 140], [1, 0.25], klem);
  return (
    <Panggung latar="masjid-luar" durasi={durasi} redup={redup} zoom={[1.04, 1.08]}>
      <Cahaya x={180} y={1000} r={520} warna="#FFD58A" kuat={0.85} denyut={0.06} />
      <Sinar x={180} y={1000} r={560} warna="#FFE9B8" kuat={0.5} />
      <Cahaya x={180} y={1000} r={170} warna="#FFFBEA" kuat={0.95} denyut={0.04} />
      <div style={{position: 'absolute', left: pergi, top: 0, width: 1080, height: 1920, opacity: pudar}}>
        <TokohUrutan
          urutan={[{g: {l: DEBAT, i: 1}, mulai: 0}, {g: {l: DEBAT, i: 2}, mulai: balik}]}
          x={700} y={1210} skala={0.48} jangkar="tengah" cermin={f >= balik}
        />
      </div>
      <Butiran jumlah={16} atas={600} bawah={1250} warna="#FFEBC0" />
    </Panggung>
  );
};

export const latarLukis = (latar: string | undefined, durasi: number, redup?: boolean): React.ReactNode | null => {
  switch (latar) {
    case 'lukis_baitul_maqdis':
      return <AdeganBaitulMaqdis durasi={durasi} redup={redup} />;
    case 'lukis_pindah_kiblat':
      return <AdeganPindahKiblat durasi={durasi} redup={redup} />;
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
    case 'lukis_berpaling_cahaya':
      return <AdeganBerpalingCahaya durasi={durasi} redup={redup} />;
    case 'lukis_shaf_kiri':
      return <AdeganPindahKiblat durasi={durasi} redup={redup} diam />;
    case 'lukis_kabah_malam':
      return <AdeganKabahMalam durasi={durasi} redup={redup} />;
    default:
      return null;
  }
};
