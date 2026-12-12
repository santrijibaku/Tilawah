import React from 'react';
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Easing,
  Img,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import data from './sufi.json';
import {loadFonts, MONO_FONT, TITLE_FONT} from './fonts';

loadFonts();

// ---------------------------------------------------------------------------
// Data & waktu
// ---------------------------------------------------------------------------
type Entri = {
  nomor: number;
  tokoh: string;
  kitab: string;
  nomor_hikmah: number;
  judul_bab: string;
  kalimat: string;
  penerjemah: string;
  tema: string;
  musik: string;
};
const SEMUA = data.kalimat as Entri[];

export type KataSufiProps = {index: number};
export const kataSufiDefaults: KataSufiProps = {index: 3};

const FPS = 30;
const KETIK = 15; // huruf per detik (mesin ketik pelan)
const JUDUL = 3.6; // kartu judul
const PENUTUP = 3.6; // logo di akhir
const MIN = 20;
const MAKS = 35;

type Kartu = {teks: string; mulai: number; selesaiKetik: number; selesai: number};

/** Kalimat dipecah per kalimat (setelah . ? !) menjadi kartu-kartu seperti contoh. */
const susun = (index: number) => {
  const e = SEMUA[Math.max(0, Math.min(SEMUA.length - 1, index))];
  const potong = e.kalimat.match(/[^.?!]+[.?!]+["”’]?|[^.?!]+$/g)?.map((s) => s.trim()) ?? [e.kalimat];
  // gabungkan potongan yang terlalu pendek atau diawali huruf kecil/koma (mis. setelah "Allah Swt.,")
  const bagian: string[] = [];
  for (const p of potong) {
    const kataP = p.split(/\s+/).length;
    if (bagian.length && (kataP < 4 || bagian[bagian.length - 1].split(/\s+/).length < 4 || /^[a-z,;]/.test(p)))
      bagian[bagian.length - 1] += ' ' + p;
    else bagian.push(p);
  }
  const adaJudul = e.judul_bab.trim().length > 0;
  let t = adaJudul ? JUDUL : 1.2;
  const kartu: Kartu[] = bagian.map((teks, i) => {
    const mulai = t + 0.3;
    const selesaiKetik = mulai + teks.length / KETIK;
    const terakhir = i === bagian.length - 1;
    const baca = 1.6 + teks.length * 0.035 + (terakhir ? 1.6 : 0);
    const selesai = selesaiKetik + baca;
    t = selesai + 0.5;
    return {teks, mulai, selesaiKetik, selesai};
  });
  let total = kartu[kartu.length - 1].selesai + 0.7 + PENUTUP;
  if (total < MIN) {
    kartu[kartu.length - 1].selesai += MIN - total;
    total = MIN;
  }
  total = Math.min(MAKS, total);
  return {e, kartu, adaJudul, mulaiPenutup: total - PENUTUP, total};
};

export const hitungDurasiSufi: CalculateMetadataFunction<KataSufiProps> = ({props}) => ({
  durationInFrames: Math.round(susun(props.index).total * FPS),
});

const klamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// ---------------------------------------------------------------------------
// Latar: tekstur gelap + gerak kamera + asap + debu + butiran film
// ---------------------------------------------------------------------------
const Latar: React.FC<{tema: string; t: number; total: number; frame: number; terang: number}> = ({tema, t, total, frame, terang}) => {
  const zoom = interpolate(t, [0, total], [1.04, 1.2]);
  const gx = interpolate(t, [0, total], [-20, 25]);
  const gy = interpolate(t, [0, total], [30, -50]);
  // kedip cahaya pelan seperti film lama
  const kedip = 0.93 + 0.07 * (0.5 + 0.5 * Math.sin(t * 2.1)) + (random(`k${Math.floor(frame / 3)}`) - 0.5) * 0.05;

  const debu = Array.from({length: 55}, (_, i) => {
    const kec = 10 + random(`dv${i}`) * 30;
    const y = ((((random(`dy${i}`) * 2100 - t * kec) % 2100) + 2100) % 2100) - 90;
    const x = random(`dx${i}`) * 1080 + Math.sin(t * 0.4 + i) * 30;
    const besar = random(`ds${i}`);
    const r = 1.2 + besar * besar * 5;
    const kabur = besar > 0.75 ? 3 : 0.6;
    const o = (0.25 + 0.6 * random(`do${i}`)) * (0.55 + 0.45 * Math.sin(t * 1.1 + i * 1.7));
    return (
      <div
        key={i}
        style={{position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: '50%', background: '#f4efe6', opacity: o, filter: `blur(${kabur}px)`}}
      />
    );
  });

  return (
    <AbsoluteFill style={{overflow: 'hidden', opacity: terang}}>
      <AbsoluteFill style={{transform: `translate(${gx}px, ${gy}px) scale(${zoom})`, filter: `brightness(${kedip * (tema === 'kosmos' ? 1.6 : 1)}) contrast(1.08) saturate(${tema === 'kosmos' ? 0.9 : 0.6})`}}>
        <Img src={staticFile(`sufi/latar-${tema}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      {/* dua lapis asap bergerak berlawanan */}
      <AbsoluteFill style={{transform: `translate(${-120 + t * 9}px, ${t * -4}px) scale(1.35)`, opacity: 0.4, mixBlendMode: 'screen'}}>
        <Img src={staticFile('sufi/asap.png')} style={{width: '100%', height: '100%'}} />
      </AbsoluteFill>
      <AbsoluteFill style={{transform: `translate(${80 - t * 7}px, ${40 + t * 3}px) scale(1.6) rotate(180deg)`, opacity: 0.28, mixBlendMode: 'screen'}}>
        <Img src={staticFile('sufi/asap.png')} style={{width: '100%', height: '100%'}} />
      </AbsoluteFill>
      {tema === 'hujan' ? debu.slice(0, 15) : debu}
      <EfekTema tema={tema} t={t} />
    </AbsoluteFill>
  );
};

/** Efek gerak khas tiap tema. */
const EfekTema: React.FC<{tema: string; t: number}> = ({tema, t}) => {
  if (tema === 'hujan') {
    return (
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, mixBlendMode: 'screen'}}>
        {Array.from({length: 160}, (_, i) => {
          const kec = 1500 + random(`hv${i}`) * 900;
          const pj = 50 + random(`hl${i}`) * 90;
          const y = ((random(`hy${i}`) * 2200 + t * kec) % 2200) - 200;
          const x = random(`hx${i}`) * 1180 - 50 - y * 0.12;
          const o = 0.3 + random(`ho${i}`) * 0.4;
          return <line key={i} x1={x} y1={y} x2={x - pj * 0.12} y2={y + pj} stroke="#cfd8e6" strokeWidth={1.6 + random(`hw${i}`) * 1.8} opacity={o} />;
        })}
      </svg>
    );
  }
  if (tema === 'cahaya') {
    return (
      <AbsoluteFill style={{mixBlendMode: 'screen'}}>
        {Array.from({length: 6}, (_, i) => {
          const sudut = -26 + i * 10.5 + Math.sin(t * 0.25 + i * 1.3) * 3;
          const o = 0.3 + 0.12 * Math.sin(t * 0.6 + i * 2);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 540 - 70,
                top: -200,
                width: 160 + (i % 3) * 70,
                height: 2400,
                transformOrigin: '50% 0%',
                transform: `rotate(${sudut}deg)`,
                background: 'linear-gradient(180deg, rgba(255,236,200,0.9) 0%, rgba(255,230,190,0.25) 45%, rgba(255,230,190,0) 85%)',
                filter: 'blur(22px)',
                opacity: o,
              }}
            />
          );
        })}
      </AbsoluteFill>
    );
  }
  if (tema === 'abu') {
    // bara kecil yang naik dan berkelip
    return (
      <AbsoluteFill>
        {Array.from({length: 38}, (_, i) => {
          const kec = 50 + random(`bv${i}`) * 90;
          const y = 2000 - ((random(`by${i}`) * 2100 + t * kec) % 2100);
          const x = random(`bx${i}`) * 1080 + Math.sin(t * 1.3 + i) * 40;
          const r = 2.5 + random(`br${i}`) * 3.5;
          const o = (0.55 + 0.45 * random(`bo${i}`)) * (0.6 + 0.4 * Math.sin(t * 6 + i * 3));
          return (
            <div
              key={i}
              style={{position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: '50%', background: '#ffb35c', boxShadow: '0 0 16px 6px rgba(255,120,40,0.7)', opacity: o}}
            />
          );
        })}
      </AbsoluteFill>
    );
  }
  if (tema === 'pasir-gelap') {
    // butir pasir tertiup angin dari kiri ke kanan
    return (
      <AbsoluteFill>
        {Array.from({length: 70}, (_, i) => {
          const kec = 140 + random(`pv${i}`) * 260;
          const x = ((random(`px${i}`) * 1300 + t * kec) % 1300) - 110;
          const y = random(`py${i}`) * 1920 + Math.sin(t * 2 + i) * 14;
          const pj = 6 + random(`pl${i}`) * 26;
          return <div key={i} style={{position: 'absolute', left: x, top: y, width: pj, height: 2.2, background: '#e3d2b0', opacity: 0.3 + random(`po${i}`) * 0.4, filter: 'blur(0.6px)'}} />;
        })}
      </AbsoluteFill>
    );
  }
  if (tema === 'kosmos') {
    // bintang besar berkelip + bintang jatuh sekali
    const jatuh = interpolate(t, [7, 8.2], [0, 1], klamp);
    return (
      <AbsoluteFill>
        {Array.from({length: 26}, (_, i) => {
          const x = random(`sx${i}`) * 1080;
          const y = random(`sy${i}`) * 1920;
          const o = Math.max(0, Math.sin(t * (0.6 + random(`sk${i}`) * 1.4) + i * 2));
          const r = 2 + random(`sr${i}`) * 2.5;
          return <div key={i} style={{position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: '50%', background: '#fff', boxShadow: '0 0 12px 3px rgba(200,210,255,0.6)', opacity: o * 0.8}} />;
        })}
        {jatuh > 0 && jatuh < 1 && (
          <div
            style={{
              position: 'absolute',
              left: 880 - jatuh * 560,
              top: 260 + jatuh * 330,
              width: 180,
              height: 2,
              background: 'linear-gradient(90deg, #fff, rgba(255,255,255,0))',
              transform: 'rotate(-30deg)',
              opacity: Math.sin(jatuh * Math.PI),
            }}
          />
        )}
      </AbsoluteFill>
    );
  }
  return null;
};

const SUASANA: Record<string, [string, number]> = {
  'tanah-retak': ['angin', 0.45],
  'pasir-gelap': ['angin', 0.6],
  abu: ['angin', 0.3],
  hujan: ['hujan', 1.0],
};

const Grain: React.FC<{frame: number}> = ({frame}) => {
  const i = Math.floor(frame / 2) % 8;
  const gx = Math.floor(random(`gx${frame}`) * 40);
  const gy = Math.floor(random(`gy${frame}`) * 40);
  return (
    <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.32, transform: `translate(${-gx}px, ${-gy}px)`, width: 1120, height: 1960}}>
      <Img src={staticFile(`sufi/grain-${i}.png`)} style={{width: 1120, height: 1960, imageRendering: 'pixelated'}} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Teks
// ---------------------------------------------------------------------------
const Judul: React.FC<{teks: string; t: number}> = ({teks, t}) => {
  const masuk = interpolate(t, [0.3, 1.4], [0, 1], {...klamp, easing: Easing.out(Easing.cubic)});
  const keluar = interpolate(t, [JUDUL - 1.0, JUDUL - 0.2], [1, 0], klamp);
  const o = masuk * keluar;
  // getar halus pemisahan warna saat muncul/hilang
  const getar = (1 - o) * 6 + (random(`j${Math.floor(t * 12)}`) - 0.5) * 1.2;
  return (
    <div
      style={{
        position: 'absolute',
        left: 120,
        right: 120,
        top: 760,
        textAlign: 'center',
        fontFamily: TITLE_FONT,
        fontWeight: 500,
        fontSize: teks.length > 28 ? 46 : 56,
        lineHeight: 1.35,
        letterSpacing: 6,
        color: '#ece8e0',
        opacity: o,
        filter: `blur(${(1 - masuk) * 10 + (1 - keluar) * 6}px)`,
        textShadow: `${getar}px 0 rgba(255,60,60,0.35), ${-getar}px 0 rgba(60,200,255,0.3), 0 0 24px rgba(255,255,255,0.25)`,
      }}
    >
      {teks}
    </div>
  );
};

const KartuTeks: React.FC<{k: Kartu; t: number}> = ({k, t}) => {
  if (t < k.mulai - 0.1 || t > k.selesai + 0.8) return null;
  const maju = (t - k.mulai) * KETIK;
  const keluar = interpolate(t, [k.selesai, k.selesai + 0.7], [1, 0], klamp);
  const huruf = Array.from(k.teks);
  return (
    <div
      style={{
        position: 'absolute',
        left: 150,
        right: 150,
        top: 640,
        textAlign: 'center',
        fontFamily: MONO_FONT,
        fontSize: 44,
        lineHeight: 1.45,
        color: '#efebe3',
        opacity: keluar,
        filter: `blur(${(1 - keluar) * 4}px)`,
        textShadow: '0 0 14px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.9), 0 0 22px rgba(255,250,235,0.18)',
      }}
    >
      {huruf.map((c, i) => (
        <span key={i} style={{opacity: Math.max(0, Math.min(1, maju - i))}}>
          {c}
        </span>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Komposisi
// ---------------------------------------------------------------------------
export const KataSufi: React.FC<KataSufiProps> = ({index}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const {e, kartu, adaJudul, mulaiPenutup, total} = susun(index);
  const akhir = kartu[kartu.length - 1];

  // latar muncul setelah judul, redup lagi saat penutup
  const mulaiLatar = adaJudul ? JUDUL - 0.9 : 0;
  const terang =
    interpolate(t, [mulaiLatar, mulaiLatar + 1.6], [0, 1], klamp) * interpolate(t, [mulaiPenutup - 0.4, mulaiPenutup + 0.8], [1, 0.25], klamp);
  const atribusi =
    interpolate(t, [akhir.selesaiKetik + 0.4, akhir.selesaiKetik + 1.4], [0, 1], klamp) * interpolate(t, [akhir.selesai, akhir.selesai + 0.7], [1, 0], klamp);
  const logo = interpolate(t, [mulaiPenutup + 0.4, mulaiPenutup + 1.5], [0, 1], {...klamp, easing: Easing.out(Easing.cubic)});
  const gelap = Math.max(interpolate(t, [0, 0.6], [1, 0], klamp), interpolate(t, [total - 0.7, total], [0, 1], klamp));

  const volume = (f: number) => {
    const s = f / fps;
    return 0.85 * interpolate(s, [0, 1.5], [0, 1], klamp) * interpolate(s, [total - 2.5, total], [1, 0], klamp);
  };

  return (
    <AbsoluteFill style={{backgroundColor: '#050505'}}>
      <Latar tema={e.tema} t={t} total={total} frame={frame} terang={terang} />

      {/* vignette & bayangan supaya teks putih kontras */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 45%, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.55) 70%, rgba(0,0,0,0.92) 100%), radial-gradient(ellipse 70% 22% at 50% 40%, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 100%)',
        }}
      />

      {adaJudul && <Judul teks={e.judul_bab} t={t} />}
      {kartu.map((k, i) => (
        <KartuTeks key={i} k={k} t={t} />
      ))}

      {/* atribusi kecil di bawah kalimat terakhir */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1030, textAlign: 'center', fontFamily: MONO_FONT, opacity: atribusi, textShadow: '0 0 12px rgba(0,0,0,0.95)'}}>
        <div style={{fontSize: 30, color: '#e6dfd2', letterSpacing: 1}}>
          — Ibnu &lsquo;Athaillah, {e.kitab} no. {e.nomor_hikmah}
        </div>
        <div style={{fontSize: 24, color: 'rgba(230,223,210,0.7)', marginTop: 10}}>terj. {e.penerjemah}</div>
      </div>

      {/* logo di akhir */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 820, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, opacity: logo}}>
        <Img
          src={staticFile(data.brand.logo)}
          style={{width: 112, height: 112, borderRadius: 56, objectFit: 'cover', border: '2px solid rgba(255,255,255,0.6)', filter: 'saturate(0.85)'}}
        />
        <div style={{fontFamily: MONO_FONT, fontSize: 34, color: '#efebe3', letterSpacing: 1, textShadow: '0 0 12px rgba(0,0,0,0.9)'}}>{data.brand.nama}</div>
      </div>

      <Grain frame={frame} />
      <AbsoluteFill style={{backgroundColor: '#000', opacity: gelap}} />

      <Audio src={staticFile(`sufi/musik-${e.musik}.mp3`)} volume={volume} />
      {SUASANA[e.tema] && <Audio src={staticFile(`sufi/suasana-${SUASANA[e.tema][0]}.mp3`)} volume={(f) => volume(f) * SUASANA[e.tema][1]} />}
    </AbsoluteFill>
  );
};
