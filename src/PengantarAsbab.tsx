import React from 'react';
import {AbsoluteFill, Audio, CalculateMetadataFunction, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import naskah from './data/pengantar/naskah.json';
import waktu from '../public/narasi/pengantar-asbab/waktu.json';
import brand from './data/brand.json';
import {ARABIC_FONT, loadFonts, SERIF_FONT} from './fonts-kisah';
import {Langit, Partikel, W} from './ilustrasi';

loadFonts();

// Dua video pengantar seri Asbabun Nuzul (1: penulis, 2: kitab).
// Gaya mengikuti video Safinatun Najah: langit malam + pola bintang segi delapan,
// kepala (pil + logo) di y=396, kartu krem mulai y=480, teks narasi di y=1330,
// progress bar di y=1512. Semua teks di area aman y 384..1536.
// Naskah: src/data/pengantar/naskah.json, waktu: public/narasi/pengantar-asbab/waktu.json
// (scripts/waktu_pengantar.py). Visual non-figuratif: tidak ada gambar manusia.

const FPS = 30;
const s = (detik: number) => Math.round(detik * FPS);

const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const KARTU = '#F7F0E1';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';
const TUA = '#3B2A1A';
const MARUN = '#5B2C3E';

type Teks = {isi: string; kalimat: number; ucap_mulai: number; lama_ucap: number; mulai: number; selesai: number};
type Waktu = {durasi: number; kalimat: [number, number][]; teks: Teks[]};
type Naskah = {nomor: number; judul: string; rekaman: string; kalimat: string[]};

export type PengantarAsbabProps = {nomor: number};
export const pengantarAsbabDefaults: PengantarAsbabProps = {nomor: 1};

const ambilNaskah = (n: number) => ((naskah.video as Naskah[]).find((v) => v.nomor === n) ?? naskah.video[0]) as Naskah;
const ambilWaktu = (n: number) => ((waktu.video as unknown as Record<string, Waktu>)[String(n)] ?? (waktu.video as unknown as Record<string, Waktu>)['1']);

export const hitungDurasiPengantarAsbab: CalculateMetadataFunction<PengantarAsbabProps> = ({props}) => ({
  durationInFrames: s(ambilWaktu(props.nomor).durasi),
});

export const alfa = (hex: string, a: number) => {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`;
};

/* ---------- Latar: langit malam, pola bintang segi delapan, bukit pasir ---------- */

const Pola: React.FC = () => {
  const f = useCurrentFrame();
  const geser = (f * 0.25) % 180;
  const bintang8 = (cx: number, cy: number, r: number) => {
    const t = [] as string[];
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI / 8) * i - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.62;
      t.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
    }
    return t.join(' ');
  };
  const sel = [];
  for (let y = -180; y < 1920 + 180; y += 180) {
    for (let x = -90; x < W + 180; x += 180) {
      sel.push(<polygon key={`${x}-${y}`} points={bintang8(x + ((y / 180) % 2 ? 90 : 0), y + geser, 46)} fill="none" stroke={EMAS} strokeWidth={1.6} />);
    }
  }
  return <g opacity={0.07}>{sel}</g>;
};

const BukitPasir: React.FC = () => {
  const bukit = (dasar: number, amp: number, panjang: number, fase: number, warna: string) => {
    let d = `M 0 ${dasar}`;
    for (let x = 0; x <= W; x += 20) d += ` L ${x} ${(dasar - Math.sin(x / panjang + fase) * amp).toFixed(1)}`;
    return <path d={`${d} L ${W} 1920 L 0 1920 Z`} fill={warna} />;
  };
  return (
    <g>
      {bukit(1720, 26, 160, 0.4, '#1A2148')}
      {bukit(1770, 30, 210, 2.1, '#131A3A')}
      {bukit(1830, 22, 140, 4.0, '#0C1229')}
    </g>
  );
};

const Latar: React.FC = () => (
  <AbsoluteFill>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <Langit suasana="malam" />
      <Pola />
      <Partikel suasana="malam" />
      <BukitPasir />
    </svg>
  </AbsoluteFill>
);

/* ---------- Kepala, progress bar, teks narasi ---------- */

const Kepala: React.FC<{nomor: number}> = ({nomor}) => (
  <div style={{position: 'absolute', top: 396, left: 70, right: 70, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
    <div style={{background: MARUN, color: KRIM, borderRadius: 999, padding: '8px 22px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 24, letterSpacing: 2}}>
      PENGANTAR ASBABUN NUZUL · {nomor}/2
    </div>
    <div style={{display: 'flex', alignItems: 'center', gap: 10, fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 28, color: '#FFFFFF', textShadow: '0 2px 6px #000000AA'}}>
      <Img src={staticFile(brand.logo)} style={{width: 46, height: 46, borderRadius: 23, objectFit: 'cover', border: '2px solid #FFFFFFAA'}} />
      {brand.nama}
    </div>
  </div>
);

const ProgressBar: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: 1512, height: 6, background: '#ffffff22', borderRadius: 3}}>
      <div style={{width: `${Math.min(100, (f / s(durasi)) * 100)}%`, height: '100%', background: EMAS, borderRadius: 3}} />
    </div>
  );
};

type Potong = {teks: string; emas: boolean};
export const pecah = (isi: string) => {
  const kata: Potong[][] = [];
  let emas = false;
  for (const token of isi.split(/\s+/).filter(Boolean)) {
    const potong: Potong[] = [];
    for (const bagian of token.split(/(\*)/)) {
      if (bagian === '*') emas = !emas;
      else if (bagian) potong.push({teks: bagian, emas});
    }
    if (potong.length) kata.push(potong);
  }
  return kata;
};

const Kalimat: React.FC<{isi: string; durasi: number; lamaUcap: number; tunda: number}> = ({isi, durasi, lamaUcap, tunda}) => {
  const f = useCurrentFrame();
  const kata = pecah(isi);
  const lamaMuncul = s(lamaUcap) * 0.9;
  const keluar = interpolate(f, [durasi - 6, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 1330, left: 90, right: 90, textAlign: 'center', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 50, lineHeight: 1.3, opacity: keluar}}>
      {kata.map((k, i) => {
        const t = tunda + (i / Math.max(1, kata.length)) * lamaMuncul;
        const nyala = interpolate(f, [t, t + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <span
            key={i}
            style={{
              display: 'inline-block', position: 'relative', top: Math.round((1 - nyala) * 8), marginRight: '0.25em',
              textShadow: `0 3px 18px rgba(0,0,0,${(0.85 * (0.18 + 0.82 * nyala)).toFixed(3)}), 0 1px 3px rgba(0,0,0,0.8)`,
            }}
          >
            {k.map((p, j) => (
              <span key={j} style={{color: alfa(p.emas ? EMAS : KRIM, 0.18 + 0.82 * nyala), ...(/[\uFDFA]/.test(p.teks) ? {fontFamily: ARABIC_FONT, fontSize: '1.2em', lineHeight: 1} : {})}}>
                {p.teks}
              </span>
            ))}
          </span>
        );
      })}
    </div>
  );
};

/* ---------- Komponen kecil ---------- */

export const Muncul: React.FC<{pada: number; children: React.ReactNode; dari?: number; style?: React.CSSProperties}> = ({pada, children, dari = 40, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = spring({frame: f - pada, fps, config: {damping: 15}});
  return <div style={{opacity: m, transform: `translateY(${(1 - m) * dari}px)`, ...style}}>{children}</div>;
};

export const Kartu: React.FC<{label: string; children: React.ReactNode; top?: number}> = ({label, children, top = 500}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = spring({frame: f - 4, fps, config: {damping: 16}});
  return (
    <div
      style={{
        position: 'absolute', top, left: 80, right: 80, background: KARTU, borderRadius: 28, padding: '34px 44px 44px',
        boxShadow: '0 24px 60px #00000055', opacity: m, transform: `translateY(${(1 - m) * 60}px)`, textAlign: 'center',
      }}
    >
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: COKLAT, marginBottom: 18}}>{label}</div>
      {children}
    </div>
  );
};

export const Pil: React.FC<{isi: React.ReactNode; warna?: string; besar?: number}> = ({isi, warna = MARUN, besar = 36}) => (
  <div style={{display: 'inline-block', background: warna, color: KRIM, borderRadius: 999, padding: '12px 32px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: besar, boxShadow: '0 12px 30px #00000055'}}>
    {isi}
  </div>
);

export const Ceklis: React.FC<{isi: string; pada: number; ket?: string}> = ({isi, pada, ket}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = spring({frame: f - pada, fps, config: {damping: 14}});
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 22, background: '#F6E3B8', borderRadius: 16, padding: '16px 24px', marginTop: 16, opacity: m, transform: `translateX(${(1 - m) * -40}px)`, textAlign: 'left'}}>
      <div style={{width: 48, height: 48, borderRadius: 24, background: '#D9A63E', color: 'white', fontSize: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontFamily: 'sans-serif'}}>✓</div>
      <div>
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 42, color: '#4A3420'}}>{isi}</div>
        {ket && <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 28, color: COKLAT}}>{ket}</div>}
      </div>
    </div>
  );
};

export const Buku: React.FC<{judul: string; sub?: string; warna: string; lebar?: number; tinggi?: number; emas?: boolean; besar?: number}> = ({judul, sub, warna, lebar = 760, tinggi = 110, emas, besar = 48}) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        width: lebar, height: tinggi, margin: '14px auto 0', background: warna, borderRadius: 12, position: 'relative',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        boxShadow: emas ? `0 0 ${30 + 14 * Math.sin(f / 7)}px #F2C46DCC, 0 10px 24px #00000066` : '0 10px 24px #00000066',
        border: emas ? '4px solid #F2C46D' : '4px solid #00000022',
      }}
    >
      <div style={{position: 'absolute', left: 22, top: 12, bottom: 12, width: 10, background: EMAS, borderRadius: 4, opacity: 0.8}} />
      <div style={{position: 'absolute', right: 22, top: 12, bottom: 12, width: 10, background: EMAS, borderRadius: 4, opacity: 0.8}} />
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: besar, color: emas ? '#FFF3D0' : KRIM, lineHeight: 1.1}}>{judul}</div>
      {sub && <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 28, color: '#F2E3C0', marginTop: 4}}>{sub}</div>}
    </div>
  );
};

/* ---------- Adegan bersama ---------- */

const Judul: React.FC<{bagian: number; judul: string; judulPada: number}> = ({bagian, judul, judulPada}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = (tunda: number) => spring({frame: f - tunda, fps, config: {damping: 15}});
  const naik = (tunda: number) => ({opacity: m(tunda), transform: `translateY(${(1 - m(tunda)) * 40}px)`});
  return (
    <div style={{position: 'absolute', top: 560, left: 80, right: 80, textAlign: 'center', color: KRIM}}>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 112, color: EMAS, direction: 'rtl', lineHeight: 1.3, ...naik(0)}}>أَسْبَابُ النُّزُولِ</div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 42, marginTop: 4, ...naik(6)}}>Asbabun Nuzul</div>
      <div style={{width: 260, height: 2, background: alfa(EMAS, 0.6), margin: '34px auto', ...naik(10)}} />
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: alfa(KRIM, 0.85), ...naik(14)}}>
        PENGANTAR SERI · BAGIAN {bagian}
      </div>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 92, lineHeight: 1.15, marginTop: 26, textShadow: '0 4px 24px #000000AA', ...naik(judulPada)}}>{judul}</div>
    </div>
  );
};

export const Penutup: React.FC<{kartu: React.ReactNode; followPada: number}> = ({kartu, followPada}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f - followPada, fps, config: {damping: 13}});
  const redup = interpolate(f, [followPada, followPada + 12], [1, 0.25], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      <AbsoluteFill style={{opacity: redup}}>{kartu}</AbsoluteFill>
      {f >= followPada && (
        <div
          style={{
            position: 'absolute', left: '50%', top: 560, width: 640, background: 'white', borderRadius: 34, padding: '46px 40px',
            textAlign: 'center', boxShadow: '0 30px 80px #00000080', transform: `translateX(-50%) scale(${pop})`,
          }}
        >
          <Img src={staticFile(brand.logo)} style={{width: 200, height: 200, borderRadius: 100, objectFit: 'cover', border: '8px solid #E4E8F4', display: 'block', margin: '0 auto'}} />
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 52, color: '#2A2A2A', marginTop: 22}}>{brand.akun}</div>
          <div style={{fontFamily: SERIF_FONT, fontSize: 28, color: '#8A8A8A', marginTop: 6}}>{brand.platform}</div>
          <div style={{display: 'inline-block', marginTop: 16, background: '#1E2A5A', color: 'white', borderRadius: 999, padding: '8px 34px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 32}}>
            follow
          </div>
        </div>
      )}
    </>
  );
};

/* ---------- Video 1: Imam Al-Wahidi ---------- */

const KitabRujukan: React.FC<{karyaPada: number}> = ({karyaPada}) => (
  <Kartu label="KITAB RUJUKAN SERI INI">
    <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 84, color: HIJAU, direction: 'rtl', lineHeight: 1.4}}>أَسْبَابُ نُزُولِ الْقُرْآنِ</div>
    <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 52, color: TUA}}>Asbabun Nuzul</div>
    <Muncul pada={karyaPada} style={{marginTop: 26}}>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: COKLAT}}>karya</div>
      <Pil isi="Imam Al-Wahidi" warna={HIJAU} besar={48} />
    </Muncul>
  </Kartu>
);

const NamaLengkap: React.FC = () => {
  const f = useCurrentFrame();
  const sinar = 0.4 + 0.15 * Math.sin(f / 12);
  return (
    <>
      <div style={{position: 'absolute', left: 120, right: 120, top: 470, height: 440, borderRadius: 400, background: `radial-gradient(circle, rgba(246,217,139,${sinar}) 0%, rgba(246,217,139,0) 70%)`}} />
      <div style={{position: 'absolute', top: 520, left: 60, right: 60, textAlign: 'center'}}>
        <Muncul pada={2}>
          <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 130, color: EMAS, direction: 'rtl', textShadow: '0 6px 30px #000000AA'}}>الإمام الواحدي</div>
        </Muncul>
        <Muncul pada={12} style={{marginTop: 30}}>
          <div style={{display: 'inline-block', background: KARTU, borderRadius: 28, padding: '28px 44px', boxShadow: '0 20px 50px #00000066'}}>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: COKLAT}}>NAMA LENGKAP</div>
            <div style={{fontFamily: ARABIC_FONT, fontSize: 58, color: HIJAU, direction: 'rtl', marginTop: 6}}>أبو الحسن علي بن أحمد الواحدي</div>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 44, color: TUA, marginTop: 4}}>Abul Hasan Ali bin Ahmad</div>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 44, color: TUA}}>Al-Wahidi</div>
          </div>
        </Muncul>
      </div>
    </>
  );
};

// Peta sederhana: Jazirah Arab di kiri bawah, Khurasan (Naisabur) di kanan atas
const Peta: React.FC<{garisPada: number; pusatPada: number}> = ({garisPada, pusatPada}) => {
  const f = useCurrentFrame();
  const MADINAH = {x: 150, y: 560};
  const NAISABUR = {x: 690, y: 190};
  const p = interpolate(f, [garisPada, garisPada + s(1.6)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const titik = (x: number, y: number, nama: string, sub: string, nyala: number, kanan: boolean) => (
    <g opacity={nyala}>
      <circle cx={x} cy={y} r={30 + 7 * Math.sin(f / 8)} fill={EMAS} opacity={0.3} />
      <circle cx={x} cy={y} r={16} fill={EMAS} stroke={MARUN} strokeWidth={6} />
      <text x={kanan ? x + 34 : x - 34} y={y + 2} textAnchor={kanan ? 'start' : 'end'} fontFamily="Lora" fontWeight={700} fontSize={46} fill={TUA}>{nama}</text>
      <text x={kanan ? x + 34 : x - 34} y={y + 42} textAnchor={kanan ? 'start' : 'end'} fontFamily="Lora" fontStyle="italic" fontSize={28} fill={COKLAT}>{sub}</text>
    </g>
  );
  // titik tengah lengkung
  const cx = 470;
  const cy = 470;
  const t = p;
  const bx = (1 - t) * (1 - t) * MADINAH.x + 2 * (1 - t) * t * cx + t * t * NAISABUR.x;
  const by = (1 - t) * (1 - t) * MADINAH.y + 2 * (1 - t) * t * cy + t * t * NAISABUR.y;
  const panjang = 820;
  return (
    <Kartu label="TEMPAT TINGGAL" top={480}>
      <svg width={760} height={580} viewBox="0 0 840 640" style={{display: 'block', margin: '0 auto', background: '#E9D9B6', borderRadius: 18}}>
        {/* laut di selatan & teluk */}
        <path d="M 0 640 L 0 600 C 120 610 260 560 360 500 C 420 460 440 400 520 380 C 560 370 600 400 640 440 C 700 500 780 520 840 520 L 840 640 Z" fill="#9EC6C9" />
        <path d="M 0 380 C 40 420 60 470 40 540 L 0 560 Z" fill="#9EC6C9" opacity={0.8} />
        {[[300, 260], [560, 240], [760, 330], [420, 140]].map(([x, y], i) => (
          <path key={i} d={`M ${x - 50} ${y} L ${x} ${y - 44} L ${x + 50} ${y} Z`} fill="#C9AE7E" />
        ))}
        <text x={250} y={430} textAnchor="middle" fontFamily="Lora" fontWeight={700} fontSize={30} letterSpacing={6} fill="#8A6A44">JAZIRAH ARAB</text>
        <text x={700} y={90} textAnchor="middle" fontFamily="Lora" fontWeight={700} fontSize={30} letterSpacing={6} fill="#8A6A44">KHURASAN</text>
        <path
          d={`M ${MADINAH.x} ${MADINAH.y} Q ${cx} ${cy} ${NAISABUR.x} ${NAISABUR.y}`}
          fill="none" stroke={MARUN} strokeWidth={6} strokeDasharray={`${panjang * p} ${panjang}`} strokeLinecap="round" opacity={0.7}
        />
        {p > 0 && p < 1 && <circle cx={bx} cy={by} r={9} fill={MARUN} />}
        {titik(MADINAH.x, MADINAH.y, 'Madinah', '', 0.55, true)}
        {titik(NAISABUR.x, NAISABUR.y, 'Naisabur', '', interpolate(p, [0.85, 1], [0.35, 1], {extrapolateLeft: 'clamp'}), false)}
        <text x={420} y={625} textAnchor="middle" fontFamily="Lora" fontStyle="italic" fontSize={22} fill="#5B7F86">ilustrasi peta, tidak berskala</text>
      </svg>
      <Muncul pada={pusatPada} style={{marginTop: 22}}>
        <Pil isi="salah satu pusat ilmu" warna={HIJAU} besar={38} />
      </Muncul>
    </Kartu>
  );
};

const Guru: React.FC<{namaPada: number}> = ({namaPada}) => (
  <Kartu label="BERGURU KEPADA BANYAK ULAMA">
    <div style={{display: 'flex', justifyContent: 'center', gap: 18, marginBottom: 10}}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Muncul key={i} pada={4 + i * 4} dari={20}>
          <div style={{width: 92, height: 120, borderRadius: 10, background: ['#3E5C7A', '#7A3E3E', '#4E6B3A', '#6B4E7A', '#8E5F3B'][i], boxShadow: '0 8px 18px #00000044', borderLeft: `8px solid ${EMAS}`}} />
        </Muncul>
      ))}
    </div>
    <Muncul pada={namaPada} style={{marginTop: 24}}>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 32, color: COKLAT}}>di antaranya ahli tafsir</div>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 70, color: HIJAU, direction: 'rtl'}}>أبو إسحاق الثعلبي</div>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 50, color: TUA}}>Abu Ishaq Ats-Tsa'labi</div>
    </Muncul>
  </Kartu>
);

const Keahlian: React.FC<{pada: number[]}> = ({pada}) => (
  <Kartu label="DIKENAL MENGUASAI" top={540}>
    <div style={{padding: '0 10px'}}>
      <Ceklis isi="Tafsir" ket="ilmu makna Al-Qur'an" pada={pada[0]} />
      <Ceklis isi="Bahasa Arab" ket="nahwu & makna kata" pada={pada[1]} />
      <Ceklis isi="Sastra" ket="syair & adab" pada={pada[2]} />
    </div>
  </Kartu>
);

const TigaTafsir: React.FC<{pada: number[]}> = ({pada}) => (
  <>
    <div style={{position: 'absolute', top: 500, left: 0, right: 0, textAlign: 'center'}}>
      <Muncul pada={2}>
        <Pil isi="Tiga kitab tafsir beliau" besar={40} />
      </Muncul>
    </div>
    <div style={{position: 'absolute', top: 620, left: 0, right: 0}}>
      <Muncul pada={pada[0]} dari={-80}>
        <Buku judul="Al-Basith" sub="yang luas" warna="#3E5C7A" lebar={880} tinggi={170} besar={58} />
      </Muncul>
      <Muncul pada={pada[1]} dari={-80}>
        <Buku judul="Al-Wasith" sub="yang sedang" warna="#7A3E3E" lebar={700} tinggi={140} besar={52} />
      </Muncul>
      <Muncul pada={pada[2]} dari={-80}>
        <Buku judul="Al-Wajiz" sub="yang ringkas" warna="#4E6B3A" lebar={520} tinggi={115} besar={46} />
      </Muncul>
    </div>
    <div style={{position: 'absolute', top: 1110, left: 120, right: 120, height: 30, background: '#6E4628', borderRadius: 8, boxShadow: '0 12px 24px #00000066'}} />
  </>
);

const KitabKhusus: React.FC<{judulPada: number}> = ({judulPada}) => {
  const f = useCurrentFrame();
  return (
    <>
      <div style={{position: 'absolute', top: 510, left: 0, right: 0, textAlign: 'center'}}>
        <Muncul pada={2}>
          <Pil isi="Kitab khusus: sebab turunnya ayat" warna={HIJAU} besar={38} />
        </Muncul>
      </div>
      <div style={{position: 'absolute', top: 650, left: 0, right: 0, textAlign: 'center'}}>
        <Muncul pada={judulPada} dari={60}>
          <div
            style={{
              width: 560, height: 560, margin: '0 auto', background: '#2F5D3A', borderRadius: 18, border: `6px solid ${EMAS}`, position: 'relative',
              boxShadow: `0 0 ${40 + 20 * Math.sin(f / 8)}px #F2C46DAA, 0 24px 50px #00000088`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <div style={{position: 'absolute', inset: 22, border: `2px solid ${alfa(EMAS, 0.7)}`, borderRadius: 10}} />
            <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 86, color: EMAS, direction: 'rtl', lineHeight: 1.3}}>أسباب النزول</div>
            <div style={{width: 200, height: 2, background: alfa(EMAS, 0.6), margin: '18px auto'}} />
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 50, color: KRIM}}>Asbabun Nuzul</div>
            <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 32, color: '#F2E3C0', marginTop: 10}}>Imam Al-Wahidi</div>
          </div>
        </Muncul>
      </div>
    </>
  );
};

const Wafat: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(interpolate(f, [s(0.8), s(2.2)], [400, 468], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <Kartu label="WAFAT" top={560}>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 150, color: HIJAU, lineHeight: 1}}>{n} H</div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: COKLAT, marginTop: 10}}>± 1076 Masehi</div>
      <div style={{height: 3, background: '#E2D3B4', margin: '26px 20px'}} />
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 52, color: TUA}}>di Naisabur</div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 30, color: COKLAT, marginTop: 6}}>rahimahullah</div>
    </Kartu>
  );
};

const KartuBerikutnya: React.FC<{judul: string}> = ({judul}) => (
  <Kartu label="VIDEO BERIKUTNYA">
    <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 90, color: HIJAU, direction: 'rtl'}}>أسباب النزول</div>
    <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 58, color: TUA, marginTop: 10}}>{judul}</div>
  </Kartu>
);

/* ---------- Video 2: kitab Asbabun Nuzul ---------- */

const Arti: React.FC<{artiPada: number}> = ({artiPada}) => (
  <Kartu label="ARTINYA">
    <div style={{display: 'flex', justifyContent: 'center', gap: 40, direction: 'rtl', paddingTop: 24}}>
      {[
        ['أَسْبَابُ', 'sebab-sebab'],
        ['النُّزُولِ', 'turunnya (ayat)'],
      ].map(([a, b], i) => (
        <div key={a}>
          <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 110, color: HIJAU, lineHeight: 1.4}}>{a}</div>
          <Muncul pada={artiPada + i * 10}>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 40, color: TUA, direction: 'ltr'}}>{b}</div>
          </Muncul>
        </div>
      ))}
    </div>
    <div style={{height: 3, background: '#E2D3B4', margin: '30px 20px'}} />
    <Muncul pada={artiPada + 24}>
      <Pil isi="sebab-sebab turunnya ayat" warna={HIJAU} besar={44} />
    </Muncul>
  </Kartu>
);

const Peristiwa: React.FC<{tanyaPada: number; ayatPada: number}> = ({tanyaPada, ayatPada}) => {
  const kotak = (judul: string, ket: string, warna: string) => (
    <div style={{flex: 1, background: warna, borderRadius: 22, padding: '24px 16px', boxShadow: '0 14px 30px #00000055'}}>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 46, color: KRIM}}>{judul}</div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 28, color: '#F2E3C0'}}>{ket}</div>
    </div>
  );
  return (
    <div style={{position: 'absolute', top: 520, left: 80, right: 80, textAlign: 'center'}}>
      <Muncul pada={2}>
        <Pil isi={<>Di masa Nabi <span style={{fontFamily: ARABIC_FONT, fontSize: '1.2em', lineHeight: 1}}>ﷺ</span> terjadi…</>} besar={38} />
      </Muncul>
      <div style={{display: 'flex', gap: 24, marginTop: 40}}>
        <Muncul pada={6} style={{flex: 1, display: 'flex'}}>{kotak('Peristiwa', 'sebuah kejadian', '#7A3E3E')}</Muncul>
        <Muncul pada={tanyaPada} style={{flex: 1, display: 'flex'}}>{kotak('Pertanyaan', 'yang diajukan', '#3E5C7A')}</Muncul>
      </div>
      <Muncul pada={ayatPada}>
        <div style={{fontSize: 80, color: EMAS, lineHeight: 1.3}}>↓</div>
        <div style={{display: 'inline-block', background: KARTU, borderRadius: 26, padding: '22px 50px', border: `5px solid ${EMAS}`, boxShadow: '0 0 40px #F2C46D88, 0 16px 40px #00000066'}}>
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 56, color: HIJAU}}>Allah menurunkan ayat</div>
        </div>
      </Muncul>
    </div>
  );
};

const TidakSemua: React.FC<{banyakPada: number}> = ({banyakPada}) => {
  const f = useCurrentFrame();
  // 48 kotak kecil = ayat; hanya sebagian yang punya sebab turun (pola tetap, ilustrasi saja)
  const punya = new Set([3, 10, 17, 22, 30, 37, 44]);
  return (
    <Kartu label="TIDAK SEMUA AYAT PUNYA SEBAB TURUN">
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 12, padding: '0 10px'}}>
        {Array.from({length: 48}).map((_, i) => {
          const tampak = interpolate(f, [2 + i * 0.6, 8 + i * 0.6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          const ada = punya.has(i);
          const nyala = ada ? interpolate(f, [banyakPada - 30, banyakPada - 15], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
          return (
            <div
              key={i}
              style={{
                height: 54, borderRadius: 10, opacity: tampak,
                background: ada && nyala > 0 ? alfa('#D9A63E', 0.35 + 0.65 * nyala) : '#E6D8BC',
                boxShadow: ada && nyala > 0 ? `0 0 ${16 * nyala}px #F2C46D` : 'none',
              }}
            />
          );
        })}
      </div>
      <div style={{display: 'flex', justifyContent: 'center', gap: 34, marginTop: 26, fontFamily: SERIF_FONT, fontSize: 30, color: TUA}}>
        <span><span style={{display: 'inline-block', width: 26, height: 26, borderRadius: 6, background: '#D9A63E', verticalAlign: 'middle', marginRight: 10}} />ada sebab turun</span>
        <span><span style={{display: 'inline-block', width: 26, height: 26, borderRadius: 6, background: '#E6D8BC', verticalAlign: 'middle', marginRight: 10}} />tanpa peristiwa</span>
      </div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 24, color: COKLAT, marginTop: 12}}>(ilustrasi, bukan jumlah sebenarnya)</div>
    </Kartu>
  );
};

export const KUTIPAN = 'وَلَا يَحِلُّ الْقَوْلُ فِي أَسْبَابِ نُزُولِ الْكِتَابِ إِلَّا بِالرِّوَايَةِ وَالسَّمَاعِ مِمَّنْ شَاهَدُوا التَّنْزِيلَ';

const Kutipan: React.FC<{bacaMulai: number; bacaSelesai: number}> = ({bacaMulai, bacaSelesai}) => {
  const f = useCurrentFrame();
  const kata = KUTIPAN.split(' ');
  return (
    <Kartu label="DI MUQADDIMAH KITABNYA" top={520}>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 64, direction: 'rtl', lineHeight: 1.8}}>
        {kata.map((w, i) => {
          const t = bacaMulai + ((bacaSelesai - bacaMulai) * i) / kata.length;
          const sudah = f >= t;
          return (
            <span key={i} style={{color: sudah ? HIJAU : alfa(HIJAU, 0.3)}}>
              {w}{' '}
            </span>
          );
        })}
      </div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 30, color: COKLAT, marginTop: 14}}>— Imam Al-Wahidi, Asbab Nuzul al-Qur'an</div>
    </Kartu>
  );
};

const IsiKitab: React.FC<{sanadPada: number; suratPada: number}> = ({sanadPada, suratPada}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const surat = ['Al-Fatihah', 'Al-Baqarah', "Ali 'Imran", 'An-Nisa', '…', 'An-Nas'];
  return (
    <Kartu label="ISI KITAB">
      <Ceklis isi="Riwayat-riwayat" ket="kisah sebab turunnya ayat" pada={4} />
      <Ceklis isi="Lengkap dengan sanad" ket="rantai para perawi" pada={sanadPada} />
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: COKLAT, marginTop: 30, opacity: interpolate(f, [suratPada, suratPada + 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
        URUTAN SURAT DALAM MUSHAF
      </div>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 12}}>
        {surat.map((x, i) => {
          const m = spring({frame: f - suratPada - 4 - i * 5, fps, config: {damping: 12}});
          return (
            <div key={x} style={{padding: '10px 22px', borderRadius: 999, background: x === '…' ? 'transparent' : HIJAU, color: x === '…' ? COKLAT : KRIM, fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 32, opacity: Math.min(1, m), transform: `scale(${0.6 + 0.4 * m})`}}>
              {x}
            </div>
          );
        })}
      </div>
    </Kartu>
  );
};

const Terkenal: React.FC<{rujukPada: number}> = ({rujukPada}) => (
  <>
    <div style={{position: 'absolute', top: 510, left: 0, right: 0, textAlign: 'center'}}>
      <Muncul pada={2}>
        <Pil isi="Paling terkenal di bidangnya" besar={40} />
      </Muncul>
    </div>
    <div style={{position: 'absolute', top: 620, left: 0, right: 0}}>
      <Muncul pada={6} dari={-60}>
        <Buku judul="Asbabun Nuzul" sub="Imam Al-Wahidi" warna={HIJAU} lebar={860} tinggi={170} besar={58} emas />
      </Muncul>
    </div>
    <div style={{position: 'absolute', top: 860, left: 0, right: 0, textAlign: 'center'}}>
      <Muncul pada={rujukPada}>
        <div style={{fontSize: 70, color: EMAS, lineHeight: 1.2}}>↓</div>
        <div style={{display: 'inline-block', background: KARTU, borderRadius: 24, padding: '20px 40px', boxShadow: '0 16px 40px #00000055'}}>
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 44, color: TUA}}>banyak dirujuk ulama sesudahnya</div>
        </div>
      </Muncul>
    </div>
  </>
);

const Dicocokkan: React.FC<{shahihPada: number}> = ({shahihPada}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cap = spring({frame: f - shahihPada - 20, fps, config: {damping: 10}});
  return (
    <>
      <div style={{position: 'absolute', top: 510, left: 0, right: 0, textAlign: 'center'}}>
        <Muncul pada={2}>
          <Pil isi="Tidak semua riwayatnya shahih" besar={38} />
        </Muncul>
      </div>
      <div style={{position: 'absolute', top: 640, left: 0, right: 0}}>
        <Muncul pada={6}>
          <Buku judul="Asbabun Nuzul" sub="Imam Al-Wahidi" warna={HIJAU} lebar={760} tinggi={150} besar={52} />
        </Muncul>
        <Muncul pada={shahihPada}>
          <div style={{textAlign: 'center', fontSize: 60, color: EMAS, lineHeight: 1.3}}>⇅</div>
          <Buku judul="Shahih Asbabun Nuzul" sub="dicocokkan dulu" warna="#3E5C7A" lebar={760} tinggi={150} besar={48} emas />
        </Muncul>
      </div>
      {f >= shahihPada + 20 && (
        <div
          style={{
            position: 'absolute', top: 1000, left: 600, transform: `rotate(-12deg) scale(${cap})`, border: `6px solid ${EMAS}`, color: EMAS,
            borderRadius: 16, padding: '6px 24px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 40, letterSpacing: 3, background: '#0E1430CC',
          }}
        >
          ✓ DICEK
        </div>
      )}
    </>
  );
};

const Kemenag: React.FC = () => (
  <Kartu label="TERJEMAHAN AYAT" top={560}>
    <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 70, color: HIJAU, direction: 'rtl', lineHeight: 1.5}}>قَالَ اللهُ تَعَالَى</div>
    <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: COKLAT}}>"Allah berfirman, yang artinya…"</div>
    <div style={{height: 3, background: '#E2D3B4', margin: '26px 20px'}} />
    <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 54, color: TUA}}>Terjemahan Kemenag RI</div>
  </Kartu>
);

const KartuSeri: React.FC = () => (
  <Kartu label="SERI ASBABUN NUZUL">
    <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 90, color: HIJAU, direction: 'rtl'}}>أسباب النزول</div>
    <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 52, color: TUA, marginTop: 10}}>Satu kisah, setiap hari</div>
  </Kartu>
);

/* ---------- Komposisi ---------- */

type Alat = {k: (i: number) => [number, number]; kata: (i: number, potongan: string) => number};
type Babak = {dari: number; isi: (a: Alat) => React.ReactNode};

const BABAK: Record<number, Babak[]> = {
  1: [
    {dari: 0, isi: (a) => <Judul bagian={1} judul="Siapa Penulisnya?" judulPada={a.kata(1, 'siapa')} />},
    {dari: 2, isi: (a) => <KitabRujukan karyaPada={a.kata(2, 'karya')} />},
    {dari: 3, isi: () => <NamaLengkap />},
    {dari: 4, isi: (a) => <Peta garisPada={6} pusatPada={a.kata(4, 'salah satu')} />},
    {dari: 5, isi: (a) => <Guru namaPada={a.kata(5, 'di antaranya')} />},
    {dari: 6, isi: (a) => <Keahlian pada={[a.kata(6, 'tafsir'), a.kata(6, 'bahasa'), a.kata(6, 'sastra')]} />},
    {dari: 7, isi: (a) => <TigaTafsir pada={[a.kata(7, 'Al-Basith'), a.kata(7, 'Al-Wasith'), a.kata(7, 'Al-Wajiz')]} />},
    {dari: 8, isi: (a) => <KitabKhusus judulPada={a.kata(8, 'Asbabun') - 6} />},
    {dari: 9, isi: () => <Wafat />},
    {dari: 10, isi: (a) => <Penutup kartu={<KartuBerikutnya judul="Mengenal Kitabnya" />} followPada={a.kata(11, 'Simpan')} />},
  ],
  2: [
    {dari: 0, isi: (a) => <Judul bagian={2} judul="Mengenal Kitabnya" judulPada={a.kata(1, 'mengenal')} />},
    {dari: 2, isi: (a) => <Arti artiPada={a.kata(2, 'sebab-sebab')} />},
    {dari: 3, isi: (a) => <Peristiwa tanyaPada={a.kata(3, 'pertanyaan')} ayatPada={a.kata(3, 'lalu')} />},
    {dari: 4, isi: (a) => <TidakSemua banyakPada={a.kata(4, 'Banyak')} />},
    {dari: 5, isi: (a) => <Kutipan bacaMulai={a.kata(6, 'Tidak')} bacaSelesai={a.kata(6, 'turunnya wahyu')} />},
    {dari: 7, isi: (a) => <IsiKitab sanadPada={a.kata(7, 'lengkap')} suratPada={a.kata(7, 'disusun')} />},
    {dari: 8, isi: (a) => <Terkenal rujukPada={a.kata(8, 'dan banyak')} />},
    {dari: 9, isi: (a) => <Dicocokkan shahihPada={a.kata(10, 'kami cocokkan')} />},
    {dari: 11, isi: () => <Kemenag />},
    {dari: 12, isi: (a) => <Penutup kartu={<KartuSeri />} followPada={a.kata(12, 'Simpan')} />},
  ],
};

const polos = (x: string) => x.replace(/[|*]/g, '').replace(/\s+/g, ' ');

export const PengantarAsbab: React.FC<PengantarAsbabProps> = ({nomor}) => {
  const n = ambilNaskah(nomor);
  const w = ambilWaktu(nomor);
  const babak = BABAK[nomor] ?? BABAK[1];
  // detik ucapan sebuah potongan kata di kalimat i (sebanding posisi huruf)
  const detikKata = (i: number, potongan: string) => {
    const teks = polos(n.kalimat[i]);
    const idx = Math.max(0, teks.toLowerCase().indexOf(potongan.toLowerCase()));
    const [a, b] = w.kalimat[i];
    return a + ((b - a) * idx) / teks.length;
  };
  const awal = (b: Babak) => Math.max(0, w.kalimat[b.dari][0] - 0.25);
  return (
    <AbsoluteFill style={{background: '#0B1029'}}>
      <Latar />
      {babak.map((b, i) => {
        const mulai = awal(b);
        const selesai = i + 1 < babak.length ? awal(babak[i + 1]) : w.durasi;
        const alat: Alat = {k: (j) => w.kalimat[j], kata: (j, p) => s(detikKata(j, p) - mulai)};
        return (
          <Sequence key={`b${i}`} from={s(mulai)} durationInFrames={s(selesai) - s(mulai)}>
            <Masuk durasi={s(selesai) - s(mulai)} akhir={i + 1 === babak.length}>{b.isi(alat)}</Masuk>
          </Sequence>
        );
      })}
      {w.teks.map((t, i) => (
        <Sequence key={`t${i}`} from={s(t.mulai)} durationInFrames={s(t.selesai) - s(t.mulai)}>
          <Kalimat isi={t.isi} durasi={s(t.selesai) - s(t.mulai)} lamaUcap={t.lama_ucap} tunda={s(t.ucap_mulai - t.mulai)} />
        </Sequence>
      ))}
      <Kepala nomor={nomor} />
      <ProgressBar durasi={w.durasi} />
      <Audio src={staticFile(n.rekaman)} />
    </AbsoluteFill>
  );
};

const Masuk: React.FC<{children: React.ReactNode; durasi: number; akhir: boolean}> = ({children, durasi, akhir}) => {
  const f = useCurrentFrame();
  const o = Math.min(
    interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'}),
    akhir ? 1 : interpolate(f, [durasi - 8, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
  );
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};
