import React from 'react';
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Easing,
  Img,
  Sequence,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import data from './sufi.json';
import {loadFonts, SERIF_FONT, TEXT_FONT} from './fonts';

loadFonts();

// ---------------------------------------------------------------------------
// Data & waktu
// ---------------------------------------------------------------------------
type Tema = 'senja-gurun' | 'laut-malam' | 'fajar' | 'bintang';
type Entri = {
  nomor: number;
  tokoh: string;
  kitab: string;
  nomor_hikmah: number;
  kalimat: string;
  penerjemah: string;
  tema: string;
  rekaman?: string;
  kata_waktu?: number[][];
};
const SEMUA = data.kalimat as Entri[];

export type KataSufiProps = {index: number};
export const kataSufiDefaults: KataSufiProps = {index: 3};

const FPS = 30;
const AWAL = 2.2; // detik layar sendiri sebelum suara mulai
const TAHAN = 3.6; // kalimat utuh + atribusi setelah kata terakhir
const PENUTUP = 3.8; // logo di akhir
const MIN = 20;
const MAKS = 35;

/** [mulai, selesai] tiap kata (detik dari awal suara). Tanpa rekaman: perkiraan baca pelan. */
const waktuKata = (e: Entri): number[][] => {
  const kata = e.kalimat.split(/\s+/);
  if (e.kata_waktu && e.kata_waktu.length === kata.length) return e.kata_waktu;
  const out: number[][] = [];
  let t = 0.1;
  for (const k of kata) {
    const lama = 0.22 + k.length * 0.055;
    out.push([t, t + lama]);
    t += lama + (/[.?!]$/.test(k) ? 1.2 : /[,;:]$/.test(k) ? 0.6 : 0.08);
  }
  return out;
};

const susun = (index: number) => {
  const e = SEMUA[Math.max(0, Math.min(SEMUA.length - 1, index))];
  const w = waktuKata(e);
  const akhirSuara = w[w.length - 1][1];
  let tahan = TAHAN;
  const kasar = AWAL + akhirSuara + tahan + PENUTUP;
  if (kasar < MIN) tahan += MIN - kasar;
  const total = Math.min(MAKS, AWAL + akhirSuara + tahan + PENUTUP);
  return {e, w, akhirSuara, mulaiPenutup: total - PENUTUP, total};
};

export const hitungDurasiSufi: CalculateMetadataFunction<KataSufiProps> = ({props}) => ({
  durationInFrames: Math.round(susun(props.index).total * FPS),
});

// ---------------------------------------------------------------------------
// Latar sinematik (SVG, tanpa sosok manusia)
// ---------------------------------------------------------------------------
const W = 1080;
const H = 1920;

type Palet = {
  langit: string[]; // atas -> cakrawala
  cakrawala: number; // y garis cakrawala
  benda: {x: number; y: number; r: number; warna: string; cahaya: string; sabit?: boolean; naik?: number};
  bintang: number;
  lapisan: string[]; // jauh -> dekat
  kabut: string;
  partikel: string;
  sinar: string | null;
};

const PALET: Record<Tema, Palet> = {
  'senja-gurun': {
    langit: ['#160d2e', '#4a2154', '#a3405a', '#e0774a', '#f8c37c'],
    cakrawala: 1300,
    benda: {x: 560, y: 1230, r: 150, warna: '#ffd9a0', cahaya: '#ff9a52'},
    bintang: 40,
    lapisan: ['#8a3f4a', '#5c2738', '#3a1828', '#1d0b16'],
    kabut: '#f3b48a',
    partikel: '#ffd8a8',
    sinar: '#ffcf8f',
  },
  'laut-malam': {
    langit: ['#01040f', '#06122b', '#0d2347', '#1d3a63', '#33557e'],
    cakrawala: 1220,
    benda: {x: 760, y: 470, r: 70, warna: '#f4f1e4', cahaya: '#9fc3ff'},
    bintang: 170,
    lapisan: [],
    kabut: '#7f9cc4',
    partikel: '#cfe2ff',
    sinar: null,
  },
  fajar: {
    langit: ['#0e1838', '#2c3a6e', '#7a6a9a', '#d79a8f', '#fbdcaa'],
    cakrawala: 1330,
    benda: {x: 420, y: 1330, r: 110, warna: '#fff3d6', cahaya: '#ffc685', naik: 110},
    bintang: 30,
    lapisan: ['#6d6a96', '#4b4b7c', '#30315d', '#1a1b3b'],
    kabut: '#f1d2c4',
    partikel: '#fff0d0',
    sinar: '#ffe2b0',
  },
  bintang: {
    langit: ['#010108', '#050a22', '#0c1438', '#18204e', '#2a2b5e'],
    cakrawala: 1420,
    benda: {x: 300, y: 430, r: 56, warna: '#fbf6e0', cahaya: '#c9d6ff', sabit: true},
    bintang: 320,
    lapisan: ['#1a1d42', '#10122d', '#07081a'],
    kabut: '#6f78b8',
    partikel: '#e6ecff',
    sinar: null,
  },
};

/** Garis bukit/gurun yang mulus dari jumlah gelombang sinus. */
const pathBukit = (seed: string, dasar: number, tinggi: number, geser: number, halus: boolean) => {
  const a1 = 0.6 + random(seed + 'a') * 0.8;
  const a2 = 1.3 + random(seed + 'b') * 1.6;
  const a3 = 3 + random(seed + 'c') * 3;
  const p1 = random(seed + 'p') * 6.28;
  const lebar = W * 2;
  let d = `M ${-W / 2} ${H}`;
  for (let x = -W / 2; x <= lebar; x += 20) {
    const u = (x + geser) / W;
    let y =
      Math.sin(u * Math.PI * a1 + p1) * 0.55 +
      Math.sin(u * Math.PI * a2 + p1 * 1.7) * 0.3 +
      (halus ? 0 : Math.sin(u * Math.PI * a3) * 0.15);
    y = dasar - (y * 0.5 + 0.5) * tinggi;
    d += ` L ${x} ${y.toFixed(1)}`;
  }
  return d + ` L ${lebar} ${H} Z`;
};

const Latar: React.FC<{tema: Tema; t: number; total: number}> = ({tema, t, total}) => {
  const p = PALET[tema];
  const id = tema;
  const hz = p.cakrawala;
  const naik = p.benda.naik ? interpolate(t, [0, total], [0, p.benda.naik], {extrapolateRight: 'clamp'}) : 0;
  const by = p.benda.y - naik;

  // bintang berkelip
  const bintang = Array.from({length: p.bintang}, (_, i) => {
    const x = random(`${id}-sx${i}`) * W;
    const y = Math.pow(random(`${id}-sy${i}`), 1.4) * (hz - 120);
    const r = 0.8 + Math.pow(random(`${id}-sr${i}`), 3) * 2.6;
    const kelip = 0.55 + 0.45 * Math.sin(t * (0.8 + random(`${id}-sk${i}`) * 2.2) + i);
    const redup = tema === 'senja-gurun' || tema === 'fajar' ? Math.max(0, 1 - y / (hz * 0.45)) : 1;
    return <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={kelip * redup * 0.9} />;
  });

  // partikel cahaya melayang naik
  const partikel = Array.from({length: 46}, (_, i) => {
    const kec = 18 + random(`${id}-pv${i}`) * 40;
    const y0 = random(`${id}-py${i}`) * H;
    const y = ((((y0 - t * kec) % H) + H) % H);
    const x = random(`${id}-px${i}`) * W + Math.sin(t * 0.5 + i) * 22;
    const r = 1.5 + random(`${id}-pr${i}`) * 3.5;
    const o = (0.25 + 0.5 * random(`${id}-po${i}`)) * (0.6 + 0.4 * Math.sin(t * 1.3 + i * 2));
    return <circle key={i} cx={x} cy={y} r={r} fill={`url(#${id}-titik)`} opacity={o} />;
  });

  // awan / kabut: elips lembut yang bergeser pelan
  const kabut = Array.from({length: 7}, (_, i) => {
    const lebar = 700 + random(`${id}-kw${i}`) * 700;
    const tinggiK = 90 + random(`${id}-kh${i}`) * 120;
    const kec = 6 + random(`${id}-kv${i}`) * 14;
    const x = ((random(`${id}-kx${i}`) * (W + lebar) + t * kec) % (W + lebar)) - lebar / 2;
    const y = i < 3 ? 260 + i * 260 + random(`${id}-ky${i}`) * 120 : hz - 160 + (i - 3) * 110;
    const o = i < 3 ? 0.12 : 0.22;
    return <ellipse key={i} cx={x} cy={y} rx={lebar / 2} ry={tinggiK / 2} fill={`url(#${id}-kabut)`} opacity={o} />;
  });

  // sinar (god rays) dari benda langit
  const sinar = p.sinar
    ? Array.from({length: 9}, (_, i) => {
        const sudut = -90 + (i - 4) * 14 + Math.sin(t * 0.15 + i) * 3;
        const o = 0.05 + 0.05 * Math.sin(t * 0.4 + i * 1.3);
        return (
          <polygon
            key={i}
            points={`0,0 -60,-1500 60,-1500`}
            transform={`translate(${p.benda.x} ${by}) rotate(${sudut + 90})`}
            fill={`url(#${id}-sinar)`}
            opacity={o}
          />
        );
      })
    : null;

  const lapisan = p.lapisan.map((warna, i) => {
    const n = p.lapisan.length;
    const kedalaman = (i + 1) / n; // makin dekat makin cepat
    const dasar = hz + 40 + i * ((H - hz) / (n + 0.4));
    const tinggi = tema === 'bintang' ? 380 - i * 70 : 230 - i * 25;
    const geser = t * 14 * kedalaman;
    return <path key={i} d={pathBukit(`${id}-b${i}`, dasar, tinggi, geser, tema === 'senja-gurun')} fill={warna} />;
  });

  // laut: ombak dan pantulan bulan
  const laut =
    tema === 'laut-malam' ? (
      <g>
        <rect x={0} y={hz} width={W} height={H - hz} fill={`url(#${id}-laut)`} />
        {Array.from({length: 26}, (_, i) => {
          const y = hz + 8 + Math.pow(i / 26, 1.6) * (H - hz);
          const pantul = Array.from({length: 3}, (_, k) => {
            const lebar = (40 + i * 9) * (0.6 + 0.4 * Math.sin(t * 1.7 + i + k * 2));
            const x = p.benda.x + Math.sin(t * 0.9 + i * 0.7 + k * 1.9) * (20 + i * 4) - lebar / 2;
            return <rect key={k} x={x} y={y} width={lebar} height={2 + i * 0.25} rx={2} fill="#e9eefc" opacity={0.5 - i * 0.015} />;
          });
          const ombak = Array.from({length: 6}, (_, k) => {
            const x = ((random(`${id}-ow${i}-${k}`) * W + t * (8 + i)) % (W + 200)) - 100;
            return <rect key={'o' + k} x={x} y={y + 6} width={60 + i * 6} height={1.5 + i * 0.12} rx={1} fill="#8fb0e0" opacity={0.12} />;
          });
          return (
            <g key={i}>
              {pantul}
              {ombak}
            </g>
          );
        })}
      </g>
    ) : null;

  // galaksi samar untuk tema bintang + bintang jatuh
  const galaksi =
    tema === 'bintang' ? (
      <g>
        <ellipse cx={540} cy={700} rx={1100} ry={210} fill={`url(#${id}-galaksi)`} transform={`rotate(-32 540 700)`} opacity={0.55} />
        {(() => {
          const t0 = 6.5;
          const k = interpolate(t, [t0, t0 + 1.1], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          if (k <= 0 || k >= 1) return null;
          const x = 900 - k * 520;
          const y = 220 + k * 300;
          return <line x1={x} y1={y} x2={x + 140} y2={y - 80} stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={Math.sin(k * Math.PI)} />;
        })()}
      </g>
    ) : null;

  const benda = (
    <g>
      <circle cx={p.benda.x} cy={by} r={p.benda.r * 4.2} fill={`url(#${id}-halo)`} />
      <circle cx={p.benda.x} cy={by} r={p.benda.r} fill={p.benda.warna} mask={p.benda.sabit ? `url(#${id}-sabit)` : undefined} />
    </g>
  );

  const stops = p.langit.map((c, i) => <stop key={i} offset={(i / (p.langit.length - 1)) * (hz / H)} stopColor={c} />);

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id={`${id}-langit`} x1="0" y1="0" x2="0" y2="1">
          {stops}
          <stop offset={1} stopColor={p.langit[p.langit.length - 1]} />
        </linearGradient>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0" stopColor={p.benda.cahaya} stopOpacity={0.55} />
          <stop offset="0.35" stopColor={p.benda.cahaya} stopOpacity={0.18} />
          <stop offset="1" stopColor={p.benda.cahaya} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-titik`}>
          <stop offset="0" stopColor={p.partikel} stopOpacity={1} />
          <stop offset="1" stopColor={p.partikel} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-kabut`}>
          <stop offset="0" stopColor={p.kabut} stopOpacity={1} />
          <stop offset="1" stopColor={p.kabut} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-galaksi`}>
          <stop offset="0" stopColor="#b9b4ff" stopOpacity={0.35} />
          <stop offset="0.5" stopColor="#6f6fc4" stopOpacity={0.12} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-sinar`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={p.sinar ?? '#fff'} stopOpacity={1} />
          <stop offset="1" stopColor={p.sinar ?? '#fff'} stopOpacity={0} />
        </linearGradient>
        <mask id={`${id}-sabit`}>
          <rect width={W} height={H} fill="#fff" />
          <circle cx={p.benda.x + p.benda.r * 0.42} cy={by - p.benda.r * 0.2} r={p.benda.r * 0.92} fill="#000" />
        </mask>
        <linearGradient id={`${id}-laut`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#163056" />
          <stop offset="0.4" stopColor="#081831" />
          <stop offset="1" stopColor="#020713" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-langit)`} />
      {galaksi}
      {bintang}
      {sinar}
      {benda}
      {kabut.slice(0, 3)}
      {laut}
      {lapisan}
      {kabut.slice(3)}
      {partikel}
    </svg>
  );
};

// ---------------------------------------------------------------------------
// Teks: kata demi kata
// ---------------------------------------------------------------------------
const Kalimat: React.FC<{e: Entri; w: number[][]; t: number; keluar: number}> = ({e, w, t, keluar}) => {
  const kata = e.kalimat.split(/\s+/);
  const n = kata.length;
  const ukuran = n <= 10 ? 74 : n <= 16 ? 66 : n <= 21 ? 60 : 56;
  // pecah per kalimat (setelah titik) supaya ada jeda visual antarbaris
  const grup: number[][] = [[]];
  kata.forEach((k, i) => {
    grup[grup.length - 1].push(i);
    if (/[.?!]$/.test(k) && i < n - 1 && n > 8) grup.push([]);
  });
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: ukuran * 0.55, opacity: keluar}}>
      {grup.map((g, gi) => (
        <div key={gi} style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: ukuran * 0.28, rowGap: ukuran * 0.18}}>
          {g.map((i) => {
            const mulai = AWAL + w[i][0] - 0.12;
            const k = interpolate(t, [mulai, mulai + 0.7], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            return (
              <span
                key={i}
                style={{
                  fontFamily: SERIF_FONT,
                  fontWeight: 600,
                  fontSize: ukuran,
                  lineHeight: 1.25,
                  color: '#fffaf0',
                  opacity: k,
                  filter: `blur(${(1 - k) * 8}px)`,
                  transform: `translateY(${(1 - k) * 18}px)`,
                  textShadow: '0 2px 18px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.6)',
                }}
              >
                {kata[i]}
              </span>
            );
          })}
        </div>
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
  const {e, w, akhirSuara, mulaiPenutup, total} = susun(index);
  const tema = (e.tema in PALET ? e.tema : 'bintang') as Tema;

  const zoom = interpolate(t, [0, total], [1.0, 1.12]);
  const angkat = interpolate(t, [0, total], [0, -40]);
  const masuk = interpolate(t, [0, 1.6], [1, 0], {extrapolateRight: 'clamp'});
  const keluarTeks = interpolate(t, [mulaiPenutup - 0.3, mulaiPenutup + 0.8], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const atribusi = interpolate(t, [AWAL + akhirSuara + 0.4, AWAL + akhirSuara + 1.6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const logo = interpolate(t, [mulaiPenutup + 1.0, mulaiPenutup + 2.0], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const gelapAkhir = interpolate(t, [total - 0.8, total], [0, 1], {extrapolateLeft: 'clamp'});

  const ambient = (f: number) => {
    const s = f / fps;
    const naik = interpolate(s, [0, 2.5], [0, 1], {extrapolateRight: 'clamp'});
    const turun = interpolate(s, [total - 2.5, total], [1, 0], {extrapolateLeft: 'clamp'});
    const bicara = s > AWAL - 0.3 && s < AWAL + akhirSuara + 0.6 ? 0.6 : 1;
    return 0.55 * naik * turun * bicara;
  };

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${zoom}) translateY(${angkat}px)`, transformOrigin: '50% 60%'}}>
        <Latar tema={tema} t={t} total={total} />
      </AbsoluteFill>

      {/* bayangan lembut di tengah supaya teks kontras */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 75% 32% at 50% 47%, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.18) 60%, rgba(0,0,0,0) 100%), linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 80%, rgba(0,0,0,0.45) 100%)',
        }}
      />

      {/* area aman: 20% atas & bawah kosong (y 384..1536) */}
      <div
        style={{
          position: 'absolute',
          left: 90,
          right: 90,
          top: 384,
          bottom: 384,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 56,
        }}
      >
        <Kalimat e={e} w={w} t={t} keluar={keluarTeks} />
        <div style={{opacity: atribusi * keluarTeks, transform: `translateY(${(1 - atribusi) * 12}px)`}}>
          <div style={{width: 90, height: 2, background: 'rgba(255,236,200,0.7)', margin: '0 auto 22px'}} />
          <div style={{fontFamily: TEXT_FONT, fontWeight: 600, fontSize: 32, letterSpacing: 1, color: '#ffeccb', textShadow: '0 2px 10px rgba(0,0,0,0.8)'}}>
            Ibnu &lsquo;Athaillah, {e.kitab} no. {e.nomor_hikmah}
          </div>
          <div style={{fontFamily: TEXT_FONT, fontWeight: 400, fontSize: 24, marginTop: 10, color: 'rgba(255,240,215,0.78)', textShadow: '0 2px 10px rgba(0,0,0,0.8)'}}>
            terj. {e.penerjemah}
          </div>
        </div>
      </div>

      {/* logo di akhir */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 860,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 22,
          opacity: logo,
          transform: `translateY(${(1 - logo) * 16}px)`,
        }}
      >
        <Img src={staticFile(data.brand.logo)} style={{width: 120, height: 120, borderRadius: 60, objectFit: 'cover', border: '3px solid rgba(255,255,255,0.75)', boxShadow: '0 0 40px rgba(255,230,190,0.35)'}} />
        <div style={{fontFamily: TEXT_FONT, fontWeight: 600, fontSize: 36, color: '#fff7ea', letterSpacing: 1, textShadow: '0 2px 12px rgba(0,0,0,0.8)'}}>
          {data.brand.nama}
        </div>
      </div>

      <AbsoluteFill style={{backgroundColor: '#000', opacity: Math.max(masuk, gelapAkhir)}} />

      <Audio src={staticFile(`sufi/ambient-${tema}.mp3`)} volume={ambient} />
      {e.rekaman && (
        <Sequence from={Math.round(AWAL * fps)}>
          <Audio src={staticFile(e.rekaman)} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
