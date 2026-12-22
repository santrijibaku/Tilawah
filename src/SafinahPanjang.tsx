import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import data from './panjang-safinah.json';
import hadist from './hadist.json';
import {ARABIC_FONT, loadFonts, SERIF_FONT} from './fonts';
import {alfa} from './HadistShorts';

loadFonts();

// Video panjang Safinah 16:9. Isi & waktu: src/panjang-safinah.json (disusun scripts/buat_panjang_safinah.py
// dari klip yang sudah ada). Gaya mengikuti SafinahShorts: langit malam, pola bintang, laut & perahu.

const FPS = 30;
const s = (d: number) => Math.round(d * FPS);
export const DURASI_SAFINAH_PANJANG = s(data.durasi);

const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';
const SOROT = '#B5791C';
const L = 1920;
const T = 1080;

type Waktu = [number, number];
type Adegan = {
  jenis: string; mulai: number; selesai: number; bagian?: number; dari?: number; no?: number; judul?: string; judul_arab?: string;
  bab?: string; ket?: string; daftar?: {judul: string; ket: string}[]; angka?: number | null; arab?: string; kata?: number[]; akhir_arab?: number;
  terjemah?: string; waktu?: Waktu; sel?: {isi: string; waktu: Waktu}[]; teks?: {isi: string; waktu: Waktu}[];
};
const adegan = data.adegan as unknown as Adegan[];

/* ---------- Latar ---------- */

const bintang8 = (cx: number, cy: number, r: number) =>
  Array.from({length: 16}, (_, i) => {
    const a = (Math.PI / 8) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.62;
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

export const Latar: React.FC = () => {
  const f = useCurrentFrame();
  const gelombang = (dasar: number, amp: number, fase: number, warna: string) => {
    let d = `M 0 ${dasar}`;
    for (let x = 0; x <= L; x += 30) d += ` L ${x} ${(dasar + Math.sin(x / 90 + f / 22 + fase) * amp).toFixed(1)}`;
    return <path d={`${d} L ${L} ${T} L 0 ${T} Z`} fill={warna} />;
  };
  const pola = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) pola.push(<polygon key={`${x}-${y}`} points={bintang8(x * 180 + (y % 2 ? 90 : 0), y * 180 - 180 + ((f * 0.25) % 360), 46)} />);
  return (
    <svg width={L} height={T} viewBox={`0 0 ${L} ${T}`} style={{position: 'absolute'}}>
      <defs>
        <linearGradient id="lp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#121733" /><stop offset="0.55" stopColor="#1E2347" /><stop offset="1" stopColor="#2A2A47" />
        </linearGradient>
      </defs>
      <rect width={L} height={T} fill="url(#lp)" />
      <g opacity={0.07} fill="none" stroke={EMAS} strokeWidth={1.6}>{pola}</g>
      {Array.from({length: 34}, (_, i) => (
        <circle key={i} cx={(i * 397) % L} cy={(i * 211) % 760} r={i % 3 === 0 ? 3 : 1.9} fill="#FFF3D0" opacity={0.4 + 0.3 * Math.sin(f / 18 + i)} />
      ))}
      <circle cx={1790} cy={190} r={44} fill="#F4E6B8" opacity={0.9} />
      <circle cx={1809} cy={177} r={42} fill="#171D3D" />
      {gelombang(955, 9, 0, '#16224A')}
      <g transform={`translate(${1660 - Math.sin(f / 60) * 40} ${938 + Math.sin(f / 18) * 5}) rotate(${Math.sin(f / 26) * 2.5}) scale(0.62)`}>
        <path d="M -120 0 L 120 0 L 88 44 L -92 44 Z" fill="#7A5A3A" />
        <path d="M -120 0 L 120 0 L 112 10 L -114 10 Z" fill="#9C7650" />
        <path d="M 0 -6 L 0 -230" stroke="#C9B38A" strokeWidth={6} />
        <path d="M 6 -222 L 6 -20 L 104 -20 Z" fill={KRIM} opacity={0.92} />
        <path d="M -6 -196 L -6 -24 L -88 -24 Z" fill="#E9DDC2" opacity={0.85} />
        <path d="M 0 -230 L 30 -244 L 0 -252 Z" fill={EMAS} />
      </g>
      {gelombang(982, 10, 1.7, '#0F1838')}
      {gelombang(1020, 8, 3.1, '#0B1129')}
    </svg>
  );
};

/* ---------- Bagian kecil ---------- */

export const useMasuk = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (tunda: number): React.CSSProperties => {
    const m = spring({frame: f - tunda, fps, config: {damping: 16}});
    return {opacity: m, transform: `translateY(${(1 - m) * 36}px)`};
  };
};

const Isi: React.FC<{isi: string; waktu: Waktu; t: number; warna?: string}> = ({isi, waktu: [a, b], t, warna = '#4A3420'}) => {
  const kata = isi.split(/\s+/);
  // bobot panjang kata supaya sorot mengikuti ucapan
  const total = kata.reduce((n, w) => n + w.length + 1, 0);
  let n = 0;
  return (
    <>
      {kata.map((w, i) => {
        const mulai = a + (n / total) * (b - a);
        n += w.length + 1;
        const o = interpolate(t, [mulai - 0.1, mulai + 0.12], [0.25, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return <span key={i} style={{color: alfa(warna, o)}}>{w}{' '}</span>;
      })}
    </>
  );
};

export const Pil: React.FC<{children: React.ReactNode; warna?: string}> = ({children, warna = '#5B2C3E'}) => (
  <div style={{background: warna, color: KRIM, borderRadius: 999, padding: '9px 28px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 27, letterSpacing: 2}}>{children}</div>
);

export const Kartu: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div style={{background: '#FBF5E6', borderRadius: 32, boxShadow: '0 24px 60px #00000055', ...style}}>{children}</div>
);

export const Tengah: React.FC<{children: React.ReactNode; atas?: number}> = ({children, atas = 110}) => (
  <div style={{position: 'absolute', left: 150, right: 150, top: atas, height: 940 - atas, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: KRIM, fontFamily: SERIF_FONT}}>{children}</div>
);

/* ---------- Adegan ---------- */

const Judul: React.FC<{a: Adegan}> = ({a}) => {
  const m = useMasuk();
  return (
    <Tengah atas={40}>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 84, color: EMAS, direction: 'rtl', lineHeight: 1.35, ...m(0)}}>سَفِينَةُ النَّجَاةِ</div>
      <div style={{fontWeight: 700, fontSize: 28, letterSpacing: 4, opacity: 0.85, ...m(4)}}>SAFINATUN NAJAH · {a.bab}</div>
      <div style={{fontWeight: 700, fontSize: 112, lineHeight: 1.15, marginTop: 14, ...m(8)}}>{a.judul}</div>
      <div style={{fontFamily: ARABIC_FONT, fontSize: 62, color: EMAS, direction: 'rtl', lineHeight: 1.5, ...m(12)}}>{a.judul_arab}</div>
      <div style={{display: 'flex', gap: 28, marginTop: 34}}>
        {a.daftar!.map((d, i) => (
          <Kartu key={i} style={{width: 480, padding: '24px 26px', textAlign: 'left', ...m(18 + i * 7)}}>
            <div style={{fontWeight: 700, fontSize: 23, letterSpacing: 2, color: SOROT}}>BAGIAN {i + 1}</div>
            <div style={{fontWeight: 700, fontSize: 34, lineHeight: 1.25, color: '#3B2A1A', marginTop: 6}}>{d.judul}</div>
            <div style={{fontSize: 25, color: COKLAT, marginTop: 6}}>{d.ket}</div>
          </Kartu>
        ))}
      </div>
    </Tengah>
  );
};

const Bagian: React.FC<{a: Adegan}> = ({a}) => {
  const m = useMasuk();
  return (
    <Tengah>
      <div style={{fontWeight: 700, fontSize: 46, letterSpacing: 8, color: EMAS, ...m(0)}}>BAGIAN {a.bagian}/{a.dari}</div>
      <div style={{width: 260, height: 2, background: alfa(EMAS, 0.6), margin: '26px 0', ...m(4)}} />
      <div style={{fontWeight: 700, fontSize: 96, lineHeight: 1.2, ...m(7)}}>{a.judul}</div>
      <div style={{fontSize: 38, opacity: 0.85, marginTop: 18, ...m(11)}}>{a.ket}</div>
    </Tengah>
  );
};

const Pembahasan: React.FC<{a: Adegan}> = ({a}) => {
  const m = useMasuk();
  return (
    <Tengah>
      <div style={{fontWeight: 700, fontSize: 34, letterSpacing: 5, color: EMAS, ...m(0)}}>PEMBAHASAN {a.no}</div>
      <div style={{fontWeight: 700, fontSize: 80, lineHeight: 1.2, marginTop: 20, ...m(5)}}>{a.judul}</div>
      <div style={{fontFamily: ARABIC_FONT, fontSize: 64, color: EMAS, direction: 'rtl', lineHeight: 1.6, marginTop: 14, ...m(9)}}>{a.judul_arab}</div>
    </Tengah>
  );
};

const Poin: React.FC<{a: Adegan}> = ({a}) => {
  const t = a.mulai + useCurrentFrame() / FPS;
  const m = useMasuk();
  const arab = a.arab!;
  const ter = a.terjemah!;
  const kata = arab.split(/\s+/);
  const uA = arab.length <= 45 ? 100 : arab.length <= 90 ? 82 : arab.length <= 140 ? 70 : 62;
  const uT = ter.length <= 60 ? 58 : ter.length <= 130 ? 50 : 44;
  const mulaiTer = a.waktu![0];
  const buka = spring({frame: s(t - mulaiTer + 0.4), fps: FPS, config: {damping: 16}});
  return (
    <Tengah>
      <Kartu style={{width: '100%', boxSizing: 'border-box', padding: '40px 64px 48px', ...m(0)}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: COKLAT, marginBottom: 14}}>
          {a.angka && <span style={{width: 56, height: 56, borderRadius: 28, background: '#D9A63E', color: 'white', fontSize: 32, letterSpacing: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center'}}>{a.angka}</span>}
          MATAN
        </div>
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: uA, lineHeight: 1.75, direction: 'rtl'}}>
          {kata.map((w, i) => {
            const sudah = t >= a.kata![i];
            const akhir = i + 1 < kata.length ? a.kata![i + 1] : a.akhir_arab!;
            return <span key={i} style={{color: sudah && t < akhir ? SOROT : alfa(HIJAU, sudah ? 1 : 0.3)}}>{w}{' '}</span>;
          })}
        </div>
        <div style={{marginTop: 26, background: '#F6E3B8', borderRadius: 20, padding: '26px 40px', fontWeight: 700, fontSize: uT, lineHeight: 1.4, opacity: 0.35 + 0.65 * Math.max(0, buka)}}>
          <Isi isi={ter} waktu={a.waktu!} t={t} />
        </div>
      </Kartu>
    </Tengah>
  );
};

const Ringkasan: React.FC<{a: Adegan}> = ({a}) => {
  const t = a.mulai + useCurrentFrame() / FPS;
  const m = useMasuk();
  const kolom = (nama: string, arab: string, [x, y]: {isi: string; waktu: Waktu}[], tunda: number) => {
    const aktif = t >= x.waktu[0] - 0.2 && t < y.waktu[1] + 0.4;
    return (
      <Kartu style={{flex: 1, padding: '34px 44px 42px', outline: aktif ? '5px solid #D9A63E' : 'none', ...m(tunda)}}>
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 66, color: HIJAU, direction: 'rtl', lineHeight: 1.5}}>{arab}</div>
        <div style={{fontWeight: 700, fontSize: 46, color: '#3B2A1A'}}>{nama}</div>
        {[x, y].map((q, i) => (
          <div key={i} style={{background: '#F6E3B8', borderRadius: 18, padding: '20px 28px', marginTop: 22, fontWeight: 700, fontSize: 38, lineHeight: 1.35, minHeight: i ? 206 : 52, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <div><Isi isi={q.isi} waktu={[q.waktu[0] + 0.9, q.waktu[1]]} t={t} /></div>
          </div>
        ))}
      </Kartu>
    );
  };
  return (
    <Tengah>
      <div style={{fontWeight: 700, fontSize: 40, letterSpacing: 8, color: EMAS, marginBottom: 26, ...m(0)}}>RINGKASAN</div>
      <div style={{display: 'flex', gap: 40, width: '100%'}}>
        {kolom('Air yang sedikit', 'الْقَلِيلُ', a.sel!.slice(0, 2), 5)}
        {kolom('Air yang banyak', 'الْكَثِيرُ', a.sel!.slice(2, 4), 10)}
      </div>
    </Tengah>
  );
};

const Penutup: React.FC<{a: Adegan}> = ({a}) => {
  const t = a.mulai + useCurrentFrame() / FPS;
  const m = useMasuk();
  return (
    <Tengah>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 104, color: EMAS, direction: 'rtl', lineHeight: 1.4, ...m(0)}}>سَفِينَةُ النَّجَاةِ</div>
      <div style={{fontWeight: 700, fontSize: 60, ...m(4)}}>{a.judul}</div>
      <div style={{fontWeight: 700, fontSize: 56, lineHeight: 1.45, marginTop: 40}}>
        {a.teks!.map((q, i) => <div key={i}><Isi isi={q.isi} waktu={q.waktu} t={t} warna={KRIM} /></div>)}
      </div>
      <div style={{fontSize: 28, opacity: 0.75, lineHeight: 1.5, marginTop: 40}}>
        Matan: Safinatun Najah, Syekh Salim bin Sumair al-Hadhrami<br />Terjemah: Abu Razin Al Batawi
      </div>
    </Tengah>
  );
};

const PETA: Record<string, React.FC<{a: Adegan}>> = {judul: Judul, bagian: Bagian, pembahasan: Pembahasan, poin: Poin, ringkasan: Ringkasan, penutup: Penutup};

// lebur masuk & keluar tiap adegan
export const Lebur: React.FC<{lama: number; pertama: boolean; children: React.ReactNode}> = ({lama, pertama, children}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 8, lama - 8, lama], [pertama ? 1 : 0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

export const SafinahPanjang: React.FC = () => {
  const f = useCurrentFrame();
  const a = adegan.find((x) => f < s(x.selesai)) ?? adegan[adegan.length - 1];
  const label = a.jenis === 'poin' || a.jenis === 'pembahasan' ? `BAGIAN ${a.bagian}/3 · NO. ${a.no} · ${a.judul!.toUpperCase()}` : null;
  return (
    <AbsoluteFill style={{background: '#0B1029'}}>
      <Latar />
      {adegan.map((x, i) => {
        const Isian = PETA[x.jenis];
        const lama = s(x.selesai) - s(x.mulai);
        return (
          <Sequence key={i} from={s(x.mulai)} durationInFrames={lama}>
            <Lebur lama={lama} pertama={i === 0}><Isian a={x} /></Lebur>
          </Sequence>
        );
      })}
      {a.jenis !== 'judul' && (
        <div style={{position: 'absolute', top: 40, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <Pil>{label ?? 'SAFINATUN NAJAH'}</Pil>
          <Img src={staticFile(hadist.brand.logo)} style={{width: 64, height: 64, borderRadius: 32, objectFit: 'cover', border: '2px solid #FFFFFFAA'}} />
        </div>
      )}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, background: '#ffffff22'}}>
        <div style={{width: `${(f / DURASI_SAFINAH_PANJANG) * 100}%`, height: '100%', background: EMAS}} />
      </div>
      <Audio src={staticFile(data.rekaman)} />
    </AbsoluteFill>
  );
};
