import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import data from './air-nawawi.json';
import hadist from './hadist.json';
import {ARABIC_FONT, SERIF_FONT} from './fonts';
import {alfa} from './HadistShorts';
import {Kartu, Lebur, Pil, Tengah, useMasuk} from './SafinahPanjang';
import {LatarSyarah} from './LatarSyarah';

// "Satu Qullah, Dua Qullah": pembahasan air menurut Kasyifatus Saja (Syekh Nawawi al-Bantani).
// Isi & waktu: src/air-nawawi.json (disusun scripts/buat_air_nawawi.py). Kutipan syarah hanya tampil, tidak dibacakan.

const FPS = 30;
const s = (d: number) => Math.round(d * FPS);
export const DURASI_AIR_NAWAWI = s(data.durasi);

const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';
const SOROT = '#B5791C';
const TINTA = '#3B2A1A';
const AIR = '#4E9BB8';
const AIR_TERANG = '#8CCBDD';

export type Kata = [string, number, number];
type Adegan = {
  jenis: string; mulai: number; selesai: number; bagian?: number; judul?: string; hlm?: string; label?: string;
  kutip?: string | null; gambar?: string | null; arab?: Kata[]; pengantar?: Kata[]; teks?: Kata[] | Kata[][]; teks2?: Kata[];
  kalimat?: Kata[][]; daftar?: string[]; chip?: [string, string][]; isi?: Kata[][];
};
const adegan = data.adegan as unknown as Adegan[];
const jepit = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/* ---------- Teks yang mengikuti suara ---------- */

export const Ucap: React.FC<{kata: Kata[]; t: number; warna?: string; redup?: number}> = ({kata, t, warna = TINTA, redup = 0.3}) => (
  <>
    {kata.map((k, i) => (
      <span key={i} style={{color: alfa(warna, interpolate(t, [k[1] - 0.12, k[1] + 0.08], [redup, 1], jepit))}}>{k[0]}{' '}</span>
    ))}
  </>
);

export const Bacaan: React.FC<{kata: Kata[]; t: number}> = ({kata, t}) => (
  <>
    {kata.map((k, i) => {
      const sudah = t >= k[1] - 0.05;
      const akhir = i + 1 < kata.length ? kata[i + 1][1] - 0.05 : k[2];
      return <span key={i} style={{color: sudah && t < akhir ? SOROT : alfa(HIJAU, sudah ? 1 : 0.3)}}>{k[0]}{' '}</span>;
    })}
  </>
);

// waktu kata pertama yang diawali teks tertentu
const saat = (a: Adegan, awal: string, ke = 0) => ((a.teks as Kata[]).filter((k) => k[0].toLowerCase().startsWith(awal))[ke] ?? [0, 0])[1] as number;
export const muncul = (t: number, m: number) => Math.max(0, spring({frame: s(t - m + 0.15), fps: FPS, config: {damping: 18}}));

/* ---------- Gambar ---------- */

const Ukur: React.FC<{x1: number; y1: number; x2: number; y2: number; teks: string; tx: number; ty: number; o: number; jangkar?: 'start' | 'middle' | 'end'}> = ({x1, y1, x2, y2, teks, tx, ty, o, jangkar = 'middle'}) => (
  <g opacity={o}>
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={SOROT} strokeWidth={5} strokeLinecap="round" />
    <circle cx={x1} cy={y1} r={7} fill={SOROT} /><circle cx={x2} cy={y2} r={7} fill={SOROT} />
    <text x={tx} y={ty} textAnchor={jangkar} fontFamily={SERIF_FONT} fontWeight={700} fontSize={32} fill={TINTA}>{teks}</text>
  </g>
);

// Ketiga wadah memakai skala sama: 1 dzira' = 150 satuan gambar.
const DZ = 150;
const Wadah: React.FC<{a: Adegan; t: number}> = ({a, t}) => {
  const isi = interpolate(t, [a.mulai + 0.6, a.mulai + 3], [0, 1], jepit);
  const f = useCurrentFrame();
  const riak = Math.sin(f / 14) * 2;
  const garis = {stroke: COKLAT, strokeWidth: 5, strokeLinejoin: 'round' as const};
  if (a.gambar === 'persegi' || a.gambar === 'cm') {
    const cm = a.gambar === 'cm';
    const r = 1.25 * DZ, k = 0.5 * r, x = 190, y = 190, b = y + r;
    const at = b - (r - 14) * isi + riak;
    const p = (cm ? [saat(a, 'enam'), saat(a, 'enam') + 0.25, saat(a, 'enam') + 0.5] : [saat(a, 'panjangnya'), saat(a, 'lebarnya'), saat(a, 'dalamnya')]).map((m) => muncul(t, m));
    return (
      <svg viewBox="0 0 620 560" style={{width: '100%'}}>
        <path d={`M ${x} ${b} L ${x + r} ${b} L ${x + r + k} ${b - k} L ${x + k} ${b - k} Z`} fill="#EADBB9" {...garis} />
        <path d={`M ${x} ${at} L ${x + k} ${at - k} L ${x + r + k} ${at - k} L ${x + r + k} ${b - k} L ${x + r} ${b} L ${x} ${b} Z`} fill={AIR} opacity={0.75} />
        <path d={`M ${x} ${at} L ${x + r} ${at} L ${x + r + k} ${at - k} L ${x + k} ${at - k} Z`} fill={AIR_TERANG} opacity={0.9} />
        <path d={`M ${x + k} ${b - k} L ${x + k} ${y - k}`} fill="none" {...garis} opacity={0.35} />
        <path d={`M ${x} ${y} L ${x + r} ${y} L ${x + r} ${b} L ${x} ${b} Z M ${x} ${y} L ${x + k} ${y - k} L ${x + r + k} ${y - k} L ${x + r} ${y} M ${x + r + k} ${y - k} L ${x + r + k} ${b - k} L ${x + r} ${b}`} fill="none" {...garis} />
        <Ukur x1={x} y1={b + 30} x2={x + r} y2={b + 30} teks={cm ? '± 60 cm' : "panjang 1¼ dzira'"} tx={x + r / 2} ty={b + 78} o={p[0]} />
        <Ukur x1={x + r + 24} y1={b + 14} x2={x + r + k + 24} y2={b - k + 14} teks={cm ? '± 60 cm' : 'lebar 1¼'} tx={x + r + k / 2 + 52} ty={b - k / 2 + 46} o={p[1]} jangkar="start" />
        <Ukur x1={x - 28} y1={y} x2={x - 28} y2={b} teks={cm ? '± 60 cm' : 'dalam 1¼'} tx={x - 46} ty={y + r / 2 + 10} o={p[2]} jangkar="end" />
        {cm && <text x={x + r / 2} y={b - 62} textAnchor="middle" fontFamily={SERIF_FONT} fontWeight={700} fontSize={31} fill="white" opacity={muncul(t, saat(a, 'dua'))}>± 216 liter</text>}
      </svg>
    );
  }
  if (a.gambar === 'bulat') {
    const w = DZ, h = 2.5 * DZ, x = 250, y = 70, b = y + h, ry = 24;
    const at = b - (h - 16) * isi + riak;
    const p = [saat(a, 'lebarnya'), saat(a, 'dalamnya')].map((m) => muncul(t, m));
    return (
      <svg viewBox="110 0 620 560" style={{width: '100%'}}>
        <path d={`M ${x} ${at} L ${x} ${b} A ${w / 2} ${ry} 0 0 0 ${x + w} ${b} L ${x + w} ${at} Z`} fill={AIR} opacity={0.75} />
        <ellipse cx={x + w / 2} cy={at} rx={w / 2} ry={ry} fill={AIR_TERANG} />
        <path d={`M ${x} ${y} L ${x} ${b} A ${w / 2} ${ry} 0 0 0 ${x + w} ${b} L ${x + w} ${y}`} fill="none" {...garis} />
        <ellipse cx={x + w / 2} cy={y} rx={w / 2} ry={ry} fill="none" {...garis} />
        <Ukur x1={x} y1={b + 46} x2={x + w} y2={b + 46} teks="lebar 1 dzira'" tx={x + w / 2} ty={b + 92} o={p[0]} />
        <Ukur x1={x + w + 30} y1={y} x2={x + w + 30} y2={b} teks="dalam 2½ dzira'" tx={x + w + 50} ty={y + h / 2 + 10} o={p[1]} jangkar="start" />
      </svg>
    );
  }
  // prisma segitiga sama sisi: sisi 1½, dalam 2 dzira'
  const r = 1.5 * DZ, h = 2 * DZ, x = 190, y = 130, b = y + h, tx = x + r / 2, ky = r * 0.42;
  const at = b - (h - 14) * isi + riak;
  const p = [saat(a, 'panjang'), saat(a, 'dalamnya')].map((m) => muncul(t, m));
  return (
    <svg viewBox="110 0 620 560" style={{width: '100%'}}>
      <path d={`M ${x} ${at} L ${tx} ${at - ky} L ${x + r} ${at} L ${x + r} ${b} L ${x} ${b} Z`} fill={AIR} opacity={0.75} />
      <path d={`M ${x} ${at} L ${tx} ${at - ky} L ${x + r} ${at} Z`} fill={AIR_TERANG} opacity={0.95} />
      <path d={`M ${x} ${b} L ${tx} ${b - ky} L ${x + r} ${b} M ${tx} ${b - ky} L ${tx} ${y - ky}`} fill="none" {...garis} opacity={0.3} />
      <path d={`M ${x} ${y} L ${tx} ${y - ky} L ${x + r} ${y} Z M ${x} ${y} L ${x} ${b} L ${x + r} ${b} L ${x + r} ${y}`} fill="none" {...garis} />
      <Ukur x1={x} y1={b + 30} x2={x + r} y2={b + 30} teks="tiap sisi 1½ dzira'" tx={tx} ty={b + 78} o={p[0]} />
      <Ukur x1={x + r + 30} y1={y} x2={x + r + 30} y2={b} teks="dalam 2 dzira'" tx={x + r + 50} ty={y + h / 2 + 10} o={p[1]} jangkar="start" />
    </svg>
  );
};

const Timbangan: React.FC<{a: Adegan; t: number}> = ({a, t}) => {
  const baris: [string, string, string, number][] = [
    ['Baghdad', '500', 'rithl', saat(a, 'baghdad')],
    ['Makkah', '412', 'rithl + 13 5/7 dirham', saat(a, 'makkah')],
    ['Mesir', '446 3/7', 'rithl', saat(a, 'mesir')],
    ['Damaskus', '107 1/7', 'rithl', saat(a, 'damaskus')],
  ];
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
      <div style={{fontWeight: 700, fontSize: 30, letterSpacing: 3, color: COKLAT}}>DUA QULLAH =</div>
      {baris.map(([n, v, k, m], i) => {
        const o = muncul(t, m);
        const aktif = t >= m - 0.2 && (i === 3 || t < baris[i + 1][3] - 0.2);
        return (
          <div key={n} style={{display: 'flex', alignItems: 'baseline', background: aktif ? '#F2CF86' : '#F6E3B8', borderRadius: 18, padding: '16px 28px', opacity: 0.25 + 0.75 * o, textAlign: 'left'}}>
            <span style={{fontWeight: 700, fontSize: 36, color: TINTA, width: 200}}>{n}</span>
            <span style={{opacity: o, whiteSpace: 'nowrap'}}>
              <span style={{fontWeight: 700, fontSize: 50, color: HIJAU}}>{v}</span>
              <span style={{fontSize: 28, color: COKLAT, marginLeft: 12}}>{k}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
};

const Qullah: React.FC<{a: Adegan; t: number}> = ({a, t}) => {
  const satu = muncul(t, saat(a, 'satu'));
  const kendi = (x: number, o: number) => (
    <g transform={`translate(${x} 0)`} opacity={o}>
      <path d="M 38 40 L 102 40 L 96 78 C 150 108 158 214 112 262 L 28 262 C -18 214 -10 108 44 78 Z" fill="#B9703F" stroke={COKLAT} strokeWidth={5} strokeLinejoin="round" />
      <path d="M 6 150 Q 70 170 134 150" stroke="#E2B07E" strokeWidth={7} fill="none" />
      <ellipse cx={70} cy={40} rx={34} ry={9} fill={AIR_TERANG} stroke={COKLAT} strokeWidth={5} />
    </g>
  );
  const teks = (x: number, y: number, isi: string, u: number, w: string, o = 1) => <text x={x} y={y} textAnchor="middle" fontFamily={SERIF_FONT} fontWeight={700} fontSize={u} fill={w} opacity={o}>{isi}</text>;
  return (
    <svg viewBox="0 0 760 420" style={{width: '100%'}}>
      {kendi(60, 0.3 + 0.7 * satu)}
      <line x1={270} y1={40} x2={270} y2={390} stroke={alfa(COKLAT, 0.35)} strokeWidth={4} strokeDasharray="12 12" />
      {kendi(350, 1)}{kendi(545, 1)}
      {teks(130, 322, 'Satu qullah', 36, TINTA, 0.3 + 0.7 * satu)}{teks(130, 370, 'masih sedikit', 32, SOROT, satu)}
      {teks(517, 322, 'Dua qullah', 36, TINTA)}{teks(517, 370, 'batas air banyak', 32, HIJAU)}
    </svg>
  );
};

const Sungai: React.FC = () => {
  const f = useCurrentFrame();
  const x = ((f * 2.2) % 900) - 160;
  return (
    <svg viewBox="0 0 700 460" style={{width: '100%', borderRadius: 22}}>
      <rect width={700} height={460} fill="#A9BE7B" />
      <rect y={90} width={700} height={250} fill={AIR} />
      <rect x={x} y={90} width={150} height={250} fill="#C9EBF3" opacity={0.75} />
      {Array.from({length: 15}, (_, i) => {
        const gx = ((i * 137 + f * 2.2) % 800) - 60;
        return <path key={i} d={`M ${gx} ${118 + (i % 5) * 48} q 16 -10 32 0 t 32 0`} stroke="#E4F5F8" strokeWidth={4} fill="none" opacity={0.7} />;
      })}
      <path d="M 0 90 L 700 90 M 0 340 L 700 340" stroke="#8A6A43" strokeWidth={12} />
      <text x={350} y={56} textAnchor="middle" fontFamily={SERIF_FONT} fontWeight={700} fontSize={32} fill={TINTA}>tepi sungai</text>
      <text x={350} y={408} textAnchor="middle" fontFamily={SERIF_FONT} fontWeight={700} fontSize={32} fill={TINTA}>bagian terang = satu aliran</text>
    </svg>
  );
};

const Bak: React.FC = () => {
  const f = useCurrentFrame();
  const jatuh = interpolate(f, [22, 44], [-60, 196], {...jepit, easing: (q) => q * q});
  let atas = 'M 40 200';
  for (let x = 40; x <= 660; x += 20) atas += ` L ${x} ${200 + Math.sin(x / 40 + f / 9) * (f > 44 ? 7 * Math.exp(-(f - 44) / 60) + 2 : 2)}`;
  return (
    <svg viewBox="0 0 700 400" style={{width: 760}}>
      <path d={`${atas} L 660 370 L 40 370 Z`} fill={AIR} />
      <circle cx={350} cy={jatuh + (f > 44 ? Math.sin(f / 12) * 4 : 0)} r={15} fill="#4A3420" />
      {f > 44 && [0, 14].map((d) => <ellipse key={d} cx={350} cy={202} rx={Math.max(0, f - 44 - d) * 5} ry={Math.max(0, f - 44 - d) * 0.6} fill="none" stroke="#E4F5F8" strokeWidth={4} opacity={Math.max(0, 1 - (f - 44 - d) / 45)} />)}
      <path d="M 28 130 L 28 384 L 672 384 L 672 130" fill="none" stroke="#E9DDC2" strokeWidth={24} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
};

/* ---------- Adegan ---------- */

const Hook: React.FC<{a: Adegan; t: number}> = ({a, t}) => {
  // tampilkan kalimat yang sedang diucapkan
  const n = Math.max(0, a.kalimat!.filter((k) => t >= k[0][1] - 0.15).length - 1);
  return (
    <Tengah atas={90}>
      <Bak />
      <div style={{fontWeight: 700, fontSize: 68, lineHeight: 1.3, marginTop: 40, height: 270, maxWidth: 1450}}><Ucap kata={a.kalimat![n]} t={t} warna={KRIM} redup={0.28} /></div>
    </Tengah>
  );
};

const Judul: React.FC<{a: Adegan}> = ({a}) => {
  const m = useMasuk();
  return (
    <Tengah atas={60}>
      <div style={{fontWeight: 700, fontSize: 30, letterSpacing: 4, color: EMAS, ...m(0)}}>SAFINATUN NAJAH · BAB BERSUCI</div>
      <div style={{fontWeight: 700, fontSize: 108, lineHeight: 1.15, marginTop: 14, ...m(4)}}>Satu Qullah, Dua Qullah</div>
      <div style={{fontSize: 42, marginTop: 16, ...m(8)}}>Penjelasan Syekh Nawawi al-Bantani</div>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 60, color: EMAS, direction: 'rtl', lineHeight: 1.6, ...m(11)}}>كاشفة السجا شرح سفينة النجا</div>
      <div style={{display: 'flex', gap: 20, marginTop: 30}}>
        {a.daftar!.map((d, i) => (
          <Kartu key={i} style={{width: 304, boxSizing: 'border-box', padding: '22px 24px', textAlign: 'left', ...m(16 + i * 5)}}>
            <div style={{fontWeight: 700, fontSize: 22, letterSpacing: 2, color: SOROT}}>BAGIAN {i + 1}</div>
            <div style={{fontWeight: 700, fontSize: 31, lineHeight: 1.25, color: TINTA, marginTop: 6}}>{d}</div>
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
      <div style={{fontWeight: 700, fontSize: 46, letterSpacing: 8, color: EMAS, ...m(0)}}>BAGIAN {a.bagian}/5</div>
      <div style={{width: 260, height: 2, background: alfa(EMAS, 0.6), margin: '26px 0', ...m(4)}} />
      <div style={{fontWeight: 700, fontSize: 96, lineHeight: 1.2, ...m(7)}}>{a.judul}</div>
    </Tengah>
  );
};

const Label: React.FC<{children: React.ReactNode}> = ({children}) => <div style={{fontWeight: 700, fontSize: 26, letterSpacing: 3, color: COKLAT}}>{children}</div>;

const Matan: React.FC<{a: Adegan; t: number}> = ({a, t}) => {
  const m = useMasuk();
  const teks = a.teks as Kata[];
  const buka = 0.3 + 0.7 * muncul(t, teks[0][1] - 0.3);
  const panjang = teks.length > 26;
  return (
    <Tengah>
      <Kartu style={{width: '100%', boxSizing: 'border-box', padding: '40px 64px 46px', ...m(0)}}>
        <Label>{a.label}</Label>
        {a.pengantar && <div style={{fontWeight: 700, fontSize: 44, marginTop: 16}}><Ucap kata={a.pengantar} t={t} /></div>}
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: a.arab!.length > 10 ? 72 : 86, lineHeight: 1.75, direction: 'rtl', textWrap: 'balance', marginTop: 8}}><Bacaan kata={a.arab!} t={t} /></div>
        <div style={{marginTop: 22, background: '#F6E3B8', borderRadius: 20, padding: '24px 40px', fontWeight: 700, fontSize: panjang ? 42 : 50, lineHeight: 1.4, opacity: buka}}><Ucap kata={teks} t={t} /></div>
        {a.teks2 && <div style={{fontWeight: 700, fontSize: 42, lineHeight: 1.4, marginTop: 26}}><Ucap kata={a.teks2} t={t} /></div>}
        {a.gambar === 'sifat' && (
          <div style={{display: 'flex', gap: 26, justifyContent: 'center', marginTop: 28}}>
            {[['Rasa', 'rasanya'], ['Warna', 'warnanya'], ['Bau', 'baunya']].map(([n, k]) => {
              const o = muncul(t, saat(a, k));
              return <div key={n} style={{background: alfa(HIJAU, 0.18 + 0.82 * o), color: KRIM, borderRadius: 999, padding: '12px 54px', fontWeight: 700, fontSize: 40}}>{n}</div>;
            })}
          </div>
        )}
      </Kartu>
    </Tengah>
  );
};

const Syarah: React.FC<{a: Adegan; t: number}> = ({a, t}) => {
  const m = useMasuk();
  const teks = a.teks as Kata[];
  const g = a.gambar;
  const n = teks.length;
  const ukuran = g ? (n > 40 ? 35 : n > 25 ? 41 : 46) : n > 34 ? 46 : n > 24 ? 50 : 56;
  const isi = (
    <div style={{flex: 1, textAlign: g ? 'left' : 'center'}}>
      <Label>{a.label ?? `PENJELASAN SYEKH NAWAWI · HLM. ${a.hlm}`}</Label>
      {a.kutip && (
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: g ? 46 : a.kutip.length > 80 ? 52 : 60, lineHeight: 1.75, direction: 'rtl', textWrap: 'balance', textAlign: g ? 'right' : 'center', color: HIJAU, marginTop: 10}}>{a.kutip}</div>
      )}
      <div style={{fontWeight: 700, fontSize: ukuran, lineHeight: 1.42, marginTop: a.kutip ? 16 : 24}}><Ucap kata={teks} t={t} /></div>
      {a.chip && (
        <div style={{display: 'flex', gap: 26, justifyContent: 'center', marginTop: 28}}>
          {a.chip.map(([n, k]) => <div key={n} style={{background: alfa(HIJAU, 0.18 + 0.82 * Math.min(1, muncul(t, saat(a, k)))), color: KRIM, borderRadius: 999, padding: '12px 54px', fontWeight: 700, fontSize: 40}}>{n}</div>)}
        </div>
      )}
    </div>
  );
  return (
    <Tengah>
      <Kartu style={{width: '100%', boxSizing: 'border-box', padding: '42px 60px 48px', display: 'flex', alignItems: 'center', gap: 56, ...m(0)}}>
        {isi}
        {g && (
          <div style={{width: g === 'timbangan' ? 700 : 640, flexShrink: 0}}>
            {g === 'timbangan' ? <Timbangan a={a} t={t} /> : g === 'qullah' ? <Qullah a={a} t={t} /> : g === 'sungai' ? <Sungai /> : <Wadah a={a} t={t} />}
          </div>
        )}
      </Kartu>
    </Tengah>
  );
};

const Ringkasan: React.FC<{a: Adegan; t: number}> = ({a, t}) => {
  const m = useMasuk();
  return (
    <Tengah>
      <div style={{fontWeight: 700, fontSize: 38, letterSpacing: 8, color: EMAS, ...m(0)}}>RINGKASAN</div>
      <div style={{fontWeight: 700, fontSize: 58, margin: '10px 0 26px'}}><Ucap kata={a.pengantar!} t={t} warna={KRIM} /></div>
      {a.isi!.map((k, i) => {
        const o = muncul(t, k[0][1] - 0.6);
        return (
          <Kartu key={i} style={{width: '100%', boxSizing: 'border-box', padding: '28px 44px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 34, textAlign: 'left', opacity: o, transform: `translateY(${(1 - o) * 30}px)`}}>
            <span style={{width: 76, height: 76, borderRadius: 38, background: '#D9A63E', color: 'white', fontWeight: 700, fontSize: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>{i + 1}</span>
            <div style={{fontWeight: 700, fontSize: 44, lineHeight: 1.35}}><Ucap kata={k} t={t} /></div>
          </Kartu>
        );
      })}
    </Tengah>
  );
};

const Penutup: React.FC<{a: Adegan; t: number}> = ({a, t}) => {
  const m = useMasuk();
  return (
    <Tengah>
      <div style={{fontWeight: 700, fontSize: 66, lineHeight: 1.45}}>
        {(a.teks as Kata[][]).map((k, i) => <div key={i}><Ucap kata={k} t={t} warna={KRIM} /></div>)}
      </div>
      <div style={{width: 260, height: 2, background: alfa(EMAS, 0.6), margin: '44px 0 36px', ...m(4)}} />
      <div style={{fontWeight: 700, fontSize: 30, letterSpacing: 5, color: EMAS, ...m(6)}}>SUMBER</div>
      <div style={{fontSize: 36, lineHeight: 1.55, marginTop: 14, ...m(9)}}>
        Matan: Safinatun Najah, Syekh Salim bin Sumair al-Hadhrami<br />
        Syarah: Kasyifatus Saja, Syekh Muhammad Nawawi al-Bantani<br />
        cetakan 1298 H, hlm. 25–27 dan 31
      </div>
    </Tengah>
  );
};

const PETA: Record<string, React.FC<{a: Adegan; t: number}>> = {hook: Hook, judul: Judul, bagian: Bagian, matan: Matan, syarah: Syarah, ringkasan: Ringkasan, penutup: Penutup};

const Adeganku: React.FC<{a: Adegan}> = ({a}) => {
  const t = a.mulai + useCurrentFrame() / FPS;
  const Isian = PETA[a.jenis];
  return <Isian a={a} t={t} />;
};

export const AirNawawi: React.FC = () => {
  const f = useCurrentFrame();
  const a = adegan.find((x) => f < s(x.selesai)) ?? adegan[adegan.length - 1];
  const judul = adegan.find((x) => x.jenis === 'bagian' && x.bagian === a.bagian)?.judul;
  return (
    <AbsoluteFill style={{background: '#485D52'}}>
      <LatarSyarah total={DURASI_AIR_NAWAWI} />
      {adegan.map((x, i) => {
        const lama = s(x.selesai) - s(x.mulai);
        return <Sequence key={i} from={s(x.mulai)} durationInFrames={lama}><Lebur lama={lama} pertama={i === 0}><Adeganku a={x} /></Lebur></Sequence>;
      })}
      {a.jenis !== 'judul' && (
        <div style={{position: 'absolute', top: 40, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <Pil>{a.bagian && a.jenis !== 'bagian' ? `BAGIAN ${a.bagian}/5 · ${judul!.toUpperCase()}` : 'SAFINATUN NAJAH'}</Pil>
          <Img src={staticFile(hadist.brand.logo)} style={{width: 64, height: 64, borderRadius: 32, objectFit: 'cover', border: '2px solid #FFFFFFAA'}} />
        </div>
      )}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, background: '#ffffff22'}}>
        <div style={{width: `${(f / DURASI_AIR_NAWAWI) * 100}%`, height: '100%', background: EMAS}} />
      </div>
      <Audio src={staticFile('narasi/air-nawawi/gabungan.mp3')} />
    </AbsoluteFill>
  );
};
