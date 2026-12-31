import React from 'react';
import {AbsoluteFill, Audio, CalculateMetadataFunction, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import data from './safinah.json';
import hadist from './hadist.json';
import kalimatSampul from './safinah-sampul.json';
import {ARABIC_FONT, loadFonts, SERIF_FONT} from './fonts';
import {alfa, Kalimat, Kartu, Masuk} from './HadistShorts';
import {Langit, Partikel, W} from './ilustrasi';

loadFonts();

// Video Safinatun Najah: HANYA teks matan (Arab + terjemah), tanpa penjelasan tambahan.
// Naskah & waktu: src/safinah.json -> video[] (disusun oleh scripts/tambah_safinah.py)
// Area aman: semua teks di antara y=384 dan y=1536 (20% atas & bawah dikosongkan).

const FPS = 30;
const s = (detik: number) => Math.round(detik * FPS);

const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';
const SOROT = '#B5791C';
const brand = hadist.brand;

type Video = {
  id: string;
  nomor: number;
  bagian: number | null;
  jumlah_bagian?: number | null;
  nomor_poin_awal?: number;
  // pembahasan berupa satu kalimat (tanpa daftar): poin tampil tanpa nomor
  tanpa_nomor?: boolean;
  // poin Arab sudah memuat kata urutan (الأول، الثاني ...): angka Arab di kartu matan disembunyikan
  arab_tanpa_angka?: boolean;
  // video pengantar seri (penulis & kitab), bukan teks matan
  pengantar?: {ke: number; dari: number};
  label_matan?: string;
  label_daftar?: string;
  arab_di_daftar?: boolean;
  judul: string;
  judul_arab: string;
  bab: string;
  nama_bab: string;
  nomor_bab: number;
  arab: {fasal: string; pembuka: string; poin: string[]};
  terjemah: {pembuka: string; poin: string[]};
  durasi: number;
  rekaman: string;
  adegan: Record<'judul' | 'matan' | 'daftar' | 'penutup', [number, number]>;
  follow_mulai: number;
  bacaan_arab: {mulai: number; selesai: number; kata: number[]};
  waktu_pembuka: [number, number] | null;
  waktu_poin: [number, number][];
  teks: {mulai: number; selesai: number; isi: string; lama_ucap?: number}[];
};

export type SafinahProps = {id: string};
export const safinahDefaults: SafinahProps = {id: '01'};

const daftarVideo = (data as unknown as {video: Video[]}).video;
const ambil = (id: string): Video => daftarVideo.find((v) => v.id === id) ?? daftarVideo[0];

// Gambar sampul (thumbnail) tampil diam di 0,5 detik pertama; isi video bergeser 0,5 detik.
const SAMPUL = 15;

export const hitungDurasiSafinah: CalculateMetadataFunction<SafinahProps> = ({props}) => ({
  durationInFrames: SAMPUL + s(ambil(props.id).durasi),
});

const angkaArab = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

/* ---------- Latar: langit malam, pola bintang segi delapan, laut & perahu ---------- */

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

const Laut: React.FC = () => {
  const f = useCurrentFrame();
  const gelombang = (dasar: number, amp: number, fase: number, warna: string) => {
    let d = `M 0 ${dasar}`;
    for (let x = 0; x <= W; x += 30) d += ` L ${x} ${(dasar + Math.sin(x / 90 + f / 22 + fase) * amp).toFixed(1)}`;
    d += ` L ${W} 1920 L 0 1920 Z`;
    return <path d={d} fill={warna} />;
  };
  // perahu layar (safinah) berlayar pelan, tanpa awak
  const x = 760 - Math.sin(f / 60) * 30;
  const y = 1700 + Math.sin(f / 18) * 6;
  const miring = Math.sin(f / 26) * 2.5;
  return (
    <g>
      {gelombang(1720, 10, 0, '#16224A')}
      <g transform={`translate(${x} ${y}) rotate(${miring})`}>
        <path d="M -120 0 L 120 0 L 88 44 L -92 44 Z" fill="#7A5A3A" />
        <path d="M -120 0 L 120 0 L 112 10 L -114 10 Z" fill="#9C7650" />
        <path d="M 0 -6 L 0 -230" stroke="#C9B38A" strokeWidth={6} />
        <path d="M 6 -222 L 6 -20 L 104 -20 Z" fill={KRIM} opacity={0.92} />
        <path d="M -6 -196 L -6 -24 L -88 -24 Z" fill="#E9DDC2" opacity={0.85} />
        <path d="M 0 -230 L 30 -244 L 0 -252 Z" fill={EMAS} />
      </g>
      {gelombang(1752, 12, 1.7, '#0F1838')}
      {gelombang(1800, 9, 3.1, '#0B1129')}
    </g>
  );
};

const Latar: React.FC = () => (
  <AbsoluteFill>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <Langit suasana="malam" />
      <Pola />
      <Partikel suasana="malam" />
      <Laut />
    </svg>
  </AbsoluteFill>
);

/* ---------- Kepala: label pembahasan & merek (di dalam area aman) ---------- */

const Kepala: React.FC<{v: Video}> = ({v}) => {
  const bagian = v.bagian ? ` · BAGIAN ${v.bagian}/${v.jumlah_bagian}` : '';
  const label = v.pengantar ? `SAFINATUN NAJAH · PENGANTAR ${v.pengantar.ke}/${v.pengantar.dari}` : `SAFINATUN NAJAH · NO. ${v.nomor}${bagian}`;
  return (
    <div style={{position: 'absolute', top: 396, left: 70, right: 70, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
      <div
        style={{
          background: '#5B2C3E', color: KRIM, borderRadius: 999, padding: '8px 22px', fontFamily: SERIF_FONT, fontWeight: 700,
          fontSize: 24, letterSpacing: 2,
        }}
      >
        {label}
      </div>
      <div style={{display: 'flex', alignItems: 'center', gap: 10, fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 28, color: '#FFFFFF', textShadow: '0 2px 6px #000000AA'}}>
        <Img src={staticFile(brand.logo)} style={{width: 46, height: 46, borderRadius: 23, objectFit: 'cover', border: '2px solid #FFFFFFAA'}} />
        {brand.nama}
      </div>
    </div>
  );
};

const ProgressBar: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: 1512, height: 6, background: '#ffffff22', borderRadius: 3}}>
      <div style={{width: `${Math.min(100, (f / s(durasi)) * 100)}%`, height: '100%', background: EMAS, borderRadius: 3}} />
    </div>
  );
};

/* ---------- Adegan 1: judul pembahasan ---------- */

const Judul: React.FC<{v: Video}> = ({v}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = (tunda: number) => spring({frame: f - tunda, fps, config: {damping: 15}});
  const naik = (tunda: number) => ({opacity: m(tunda), transform: `translateY(${(1 - m(tunda)) * 40}px)`});
  return (
    <div style={{position: 'absolute', top: 560, left: 80, right: 80, textAlign: 'center', color: KRIM}}>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 104, color: EMAS, direction: 'rtl', lineHeight: 1.3, ...naik(0)}}>
        سَفِينَةُ النَّجَاةِ
      </div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 40, marginTop: 4, ...naik(6)}}>Safinatun Najah</div>
      <div style={{width: 260, height: 2, background: alfa(EMAS, 0.6), margin: '34px auto', ...naik(10)}} />
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: alfa(KRIM, 0.85), ...naik(14)}}>
        {v.pengantar ? `PENGANTAR SERI · ${v.pengantar.ke}/${v.pengantar.dari}` : `BAB ${v.bab} · ${v.nama_bab.toUpperCase()} · PEMBAHASAN ${v.nomor_bab}`}
      </div>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: v.judul.length > 44 ? 64 : v.judul.length > 16 ? 80 : 96, lineHeight: 1.15, marginTop: 26, textShadow: '0 4px 24px #000000AA', ...naik(30)}}>
        {v.judul}
      </div>
      <div style={{fontFamily: ARABIC_FONT, fontSize: 68, color: EMAS, direction: 'rtl', marginTop: 18, ...naik(40)}}>{v.judul_arab}</div>
    </div>
  );
};

/* ---------- Adegan 2: matan Arab, tiap kata menyala saat dibaca ---------- */

const Matan: React.FC<{v: Video; mulaiAdegan: number}> = ({v, mulaiAdegan}) => {
  const f = useCurrentFrame();
  const t = mulaiAdegan + f / FPS;
  const {kata, selesai} = v.bacaan_arab;
  const baris = [v.arab.fasal, v.arab.pembuka, ...v.arab.poin].map((b) => b.split(/\s+/).filter(Boolean));
  const pendek = v.tanpa_nomor && baris.map((b) => b.join(' ')).join(' ').length <= 120;
  let k = 0;
  const panjang = baris.map((b) => b.join(' ')).join(' ').length;
  const ukuran = pendek ? 66 : panjang <= 180 ? 54 : panjang <= 260 ? 46 : panjang <= 340 ? 40 : 36;
  const rata = v.tanpa_nomor ? 'center' : 'right';
  const tampilKata = (w: string) => {
    const i = k++;
    const mulai = kata[i];
    const akhir = i + 1 < kata.length ? kata[i + 1] : selesai;
    const sudah = t >= mulai;
    const sedang = sudah && t < akhir;
    return (
      <span key={i} style={{color: sedang ? SOROT : alfa(HIJAU, sudah ? 1 : 0.3)}}>
        {w}{' '}
      </span>
    );
  };
  return (
    <Kartu label={v.label_matan ?? 'MATAN'} top={480}>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, direction: 'rtl', lineHeight: 1.75, fontSize: ukuran}}>
        <div style={{textAlign: 'center', fontSize: ukuran * 1.1}}>{baris[0].map(tampilKata)}</div>
        {baris[1].length > 0 && <div style={{textAlign: rata}}>{baris[1].map(tampilKata)}</div>}
        {baris.slice(2).map((b, j) => (
          <div key={j} style={{textAlign: rata, display: 'flex', gap: 14, justifyContent: v.tanpa_nomor ? 'center' : 'flex-start'}}>
            {!v.tanpa_nomor && !v.arab_tanpa_angka && <span style={{color: alfa(COKLAT, 0.8), flexShrink: 0}}>{angkaArab((v.nomor_poin_awal ?? 1) + j)}.</span>}
            <span>{b.map(tampilKata)}</span>
          </div>
        ))}
      </div>
    </Kartu>
  );
};

/* ---------- Adegan 3: terjemah, poin muncul bertahap mengikuti narator ---------- */

const KataMuncul: React.FC<{isi: string; mulai: number; lama: number; t: number}> = ({isi, mulai, lama, t}) => {
  const kata = isi.split(/\s+/).filter(Boolean);
  return (
    <>
      {kata.map((w, i) => {
        const ti = mulai + (i / kata.length) * lama * 0.92;
        const nyala = interpolate(t, [ti, ti + 0.2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const simbol = /[\uFDFA\uFDFB]/.test(w);
        return (
          <span key={i} style={{color: alfa('#4A3420', 0.22 + 0.78 * nyala), ...(simbol ? {fontFamily: ARABIC_FONT, fontSize: '1.25em', lineHeight: 1} : {})}}>
            {w}{' '}
          </span>
        );
      })}
    </>
  );
};

const Daftar: React.FC<{v: Video; mulaiAdegan: number}> = ({v, mulaiAdegan}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = mulaiAdegan + f / FPS;
  const n = v.terjemah.poin.length;
  const panjang = v.terjemah.poin.join(' ').length;
  const pendek = v.tanpa_nomor && panjang <= 120;
  const ukuran = pendek ? 46 : panjang <= 200 ? 36 : panjang <= 320 ? 32 : panjang <= 420 ? 29 : 27;
  const ukuranArab = pendek ? 56 : ukuran - 2;
  // kartu pengantar: tanpa baris Arab, huruf lebih besar (kecuali poinnya panjang, agar tetap di area aman)
  const ukuranTeks = v.arab_di_daftar === false ? (panjang > 450 ? 29 : ukuran + 8) : ukuran;
  return (
    <Kartu label={v.label_daftar ?? 'TERJEMAH MATAN'} top={480}>
      {v.waktu_pembuka && (
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: v.terjemah.pembuka.length > 60 ? 36 : 44, color: '#3B2A1A', textAlign: 'left'}}>
          <KataMuncul isi={v.terjemah.pembuka} mulai={v.waktu_pembuka[0]} lama={v.waktu_pembuka[1] - v.waktu_pembuka[0]} t={t} />
        </div>
      )}
      {v.terjemah.poin.map((p, i) => {
        const [mulai, selesai] = v.waktu_poin[i];
        const muncul = s(mulai - mulaiAdegan) - 4;
        const m = spring({frame: f - muncul, fps, config: {damping: 14}});
        const tampak = 0.28 + 0.72 * m;
        const aktif = t >= mulai - 0.15 && t < (i + 1 < n ? v.waktu_poin[i + 1][0] - 0.15 : selesai + 0.6);
        return (
          <div
            key={i}
            style={{
              display: 'flex', gap: 20, alignItems: 'flex-start', marginTop: 12, padding: '12px 20px', borderRadius: 16,
              background: aktif ? '#F6E3B8' : '#EFE5CF', opacity: tampak, transform: `translateX(${(1 - m) * -24}px)`, textAlign: 'left',
              boxShadow: aktif ? '0 0 0 3px #D9A63E' : 'none',
            }}
          >
            {!v.tanpa_nomor && <div
              style={{
                width: 50, height: 50, borderRadius: 25, background: aktif ? '#D9A63E' : '#B89A6A', color: 'white', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 28, marginTop: 4,
              }}
            >
              {(v.nomor_poin_awal ?? 1) + i}
            </div>}
            <div style={{flex: 1}}>
              {v.arab_di_daftar !== false && (
                <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: ukuranArab, color: HIJAU, direction: 'rtl', textAlign: 'right', lineHeight: 1.5}}>
                  <span style={{opacity: m}}>{v.arab.poin[i]}</span>
                </div>
              )}
              <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: ukuranTeks, lineHeight: 1.3}}>
                <KataMuncul isi={p} mulai={mulai} lama={selesai - mulai} t={t} />
              </div>
            </div>
          </div>
        );
      })}
    </Kartu>
  );
};

/* ---------- Adegan 4: penutup, kredit & kartu profil ---------- */

const Penutup: React.FC<{v: Video; mulaiAdegan: number}> = ({v, mulaiAdegan}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const followMulai = s(v.follow_mulai - mulaiAdegan);
  const pop = spring({frame: f - followMulai, fps, config: {damping: 13}});
  const redup = interpolate(f, [followMulai, followMulai + 12], [1, 0.25], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      <AbsoluteFill style={{opacity: redup}}>
        <Kartu label={v.pengantar ? 'SAFINATUN NAJAH · PENGANTAR SERI' : `SAFINATUN NAJAH · NO. ${v.nomor}`} top={480}>
          <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 80, color: HIJAU, direction: 'rtl'}}>سَفِينَةُ النَّجَاةِ</div>
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 44, color: '#3B2A1A', marginTop: 4}}>{v.judul}</div>
          <div style={{fontFamily: SERIF_FONT, fontSize: 29, color: COKLAT, marginTop: 22, lineHeight: 1.45}}>
            {v.pengantar ? 'Kitab' : 'Sumber'}: Safinatun Najah, Syekh Salim bin Sumair <span style={{whiteSpace: 'nowrap'}}>al-Hadhrami.</span>
            <br />
            Terjemah{v.pengantar ? ' matan di seri ini' : ''}: Abu Razin Al Batawi (Maktabah Ar Razin)
          </div>
        </Kartu>
      </AbsoluteFill>
      {f >= followMulai && (
        <div
          style={{
            position: 'absolute', left: '50%', top: 560, width: 640, background: 'white', borderRadius: 34,
            padding: '46px 40px', textAlign: 'center', boxShadow: '0 30px 80px #00000080',
            transform: `translateX(-50%) scale(${pop})`,
          }}
        >
          <Img
            src={staticFile(brand.logo)}
            style={{width: 200, height: 200, borderRadius: 100, objectFit: 'cover', border: '8px solid #E4E8F4', display: 'block', margin: '0 auto'}}
          />
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 52, color: '#2A2A2A', marginTop: 22}}>{brand.akun}</div>
          <div
            style={{
              display: 'inline-block', marginTop: 16, background: '#1E2A5A', color: 'white', borderRadius: 999,
              padding: '8px 34px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 32,
            }}
          >
            follow
          </div>
        </div>
      )}
    </>
  );
};

/* ---------- Sampul (thumbnail): 0,5 detik pertama, juga dipakai sebagai sampul postingan ---------- */

const Sampul: React.FC<{v: Video}> = ({v}) => {
  const kail = (kalimatSampul as Record<string, string>)[v.id] ?? '';
  const n0 = v.nomor_poin_awal ?? 1;
  const n1 = n0 + v.terjemah.poin.length - 1;
  const poin = v.bagian && !v.tanpa_nomor ? (n0 === n1 ? `Poin ${n0}` : `Poin ${n0}–${n1}`) : '';
  const label = v.pengantar
    ? `PENGANTAR ${v.pengantar.ke}/${v.pengantar.dari}`
    : `NO. ${v.nomor}${v.bagian ? ` · BAGIAN ${v.bagian}/${v.jumlah_bagian}` : ''}`;
  const ukuranJudul = v.judul.length > 44 ? 66 : v.judul.length > 28 ? 78 : v.judul.length > 16 ? 92 : 108;
  return (
    <AbsoluteFill>
      {/* nama kitab & nomor */}
      <div style={{position: 'absolute', top: 420, left: 0, right: 0, textAlign: 'center'}}>
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 96, color: EMAS, direction: 'rtl', lineHeight: 1.25, textShadow: '0 4px 18px #00000099'}}>
          سَفِينَةُ النَّجَاةِ
        </div>
        <div style={{display: 'inline-block', marginTop: 34, background: '#5B2C3E', color: KRIM, borderRadius: 999, padding: '10px 30px',
          fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30, letterSpacing: 3, border: `2px solid ${alfa(EMAS, 0.7)}`}}>
          SAFINATUN NAJAH · {label}
        </div>
      </div>
      <div style={{position: 'absolute', top: 720, left: 70, right: 70}}>
      {/* kartu isi pembahasan */}
      <div style={{background: '#F6EEDD', borderRadius: 34, padding: '40px 46px 46px',
        textAlign: 'center', boxShadow: '0 30px 70px #00000070', border: `3px solid ${alfa(EMAS, 0.85)}`}}>
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 28, letterSpacing: 4, color: COKLAT}}>
          {v.pengantar ? 'PENGANTAR SERI' : `BAB ${v.bab} · ${v.nama_bab.toUpperCase()}`}
        </div>
        <div style={{width: 140, height: 3, background: alfa(SOROT, 0.6), margin: '20px auto 22px'}} />
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: ukuranJudul, lineHeight: 1.1, color: '#2B1E12'}}>{v.judul}</div>
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 70, color: HIJAU, direction: 'rtl', lineHeight: 1.4, marginTop: 14}}>{v.judul_arab}</div>
        {kail && (
          <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 40, lineHeight: 1.3, color: COKLAT, marginTop: 22}}>{kail}</div>
        )}
        {poin && (
          <div style={{display: 'inline-block', marginTop: 24, background: HIJAU, color: KRIM, borderRadius: 999, padding: '8px 28px',
            fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30}}>
            {poin}
          </div>
        )}
      </div>
      {/* merek */}
      <div style={{marginTop: 40, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14,
        fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: '#FFFFFF', textShadow: '0 2px 8px #000000CC'}}>
        <Img src={staticFile(brand.logo)} style={{width: 58, height: 58, borderRadius: 29, objectFit: 'cover', border: '2px solid #FFFFFFAA'}} />
        {brand.nama} · teks matan & terjemah
      </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Komposisi utama ---------- */

export const SafinahShorts: React.FC<SafinahProps> = ({id}) => {
  const v = ambil(id);
  const adegan = (nama: keyof Video['adegan'], isi: (mulai: number) => React.ReactNode) => {
    const [a, b] = v.adegan[nama];
    return (
      <Sequence key={nama} from={s(a)} durationInFrames={s(b - a)}>
        <Masuk>{isi(a)}</Masuk>
      </Sequence>
    );
  };
  return (
    <AbsoluteFill style={{background: '#0B1029'}}>
      <Latar />
      <Sequence durationInFrames={SAMPUL}>
        <Sampul v={v} />
      </Sequence>
      <Sequence from={SAMPUL}>
      {adegan('judul', () => <Judul v={v} />)}
      {adegan('matan', (m) => <Matan v={v} mulaiAdegan={m} />)}
      {adegan('daftar', (m) => <Daftar v={v} mulaiAdegan={m} />)}
      {adegan('penutup', (m) => <Penutup v={v} mulaiAdegan={m} />)}
      {v.teks.map((t, i) => (
        <Sequence key={`t${i}`} from={s(t.mulai)} durationInFrames={s(t.selesai - t.mulai)}>
          <Kalimat isi={t.isi} durasi={s(t.selesai - t.mulai)} lamaUcap={t.lama_ucap} top={1330} />
        </Sequence>
      ))}
      <Kepala v={v} />
      <ProgressBar durasi={v.durasi} />
      <Audio src={staticFile(v.rekaman)} />
      </Sequence>
    </AbsoluteFill>
  );
};
