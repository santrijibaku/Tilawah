import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import hadist from './hadist.json';
import {ARABIC_FONT, SERIF_FONT} from './fonts';
import {alfa} from './HadistShorts';
import {Latar} from './SafinahShorts';
import {Kartu, Lebur, useMasuk} from './SafinahPanjang';
import {Bacaan, Kata, muncul, Ucap} from './AirNawawi';
import {Bangunan, Lingkar} from './SyarahPanjang';

// Reel serial 9:16: penjelasan Syekh Nawawi, dari teks & rekaman video panjang yang sudah di-ACC.
// Isi & waktu: src/reel/<id>.json (scripts/buat_reel_syarah.py). Area aman teks: y 384-1536.

const FPS = 30;
const s = (d: number) => Math.round(d * FPS);
const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';

type Adegan = {jenis: string; mulai: number; selesai: number; rukun: number; hlm?: string | null; kutip?: string | null; kalimat?: Kata[][]; arab?: Kata[]; teks?: Kata[] | Kata[][]};
export type DataReel = {id: string; judul: string; episode: number; lanjut: string; durasi: number; adegan: Adegan[]};

const NAMA: Record<string, string[]> = {
  'rukun-islam': ['Syahadat', 'Shalat', 'Zakat', 'Puasa Ramadhan', 'Haji'],
  'rukun-iman': ['Iman kepada Allah', 'Iman kepada malaikat', 'Iman kepada kitab-kitab', 'Iman kepada para rasul', 'Iman kepada hari akhir', 'Iman kepada takdir'],
};
const Gambar: React.FC<{id: string; lebar: number; aktif?: number; tumbuh?: boolean}> = ({id, ...x}) => (id === 'rukun-iman' ? <Lingkar {...x} /> : <Bangunan {...x} />);

const Kepala: React.FC<{d: DataReel}> = ({d}) => (
  <div style={{position: 'absolute', top: 384, left: 70, right: 70, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: SERIF_FONT}}>
    <div style={{background: '#5B2C3E', color: KRIM, borderRadius: 999, padding: '9px 24px', fontWeight: 700, fontSize: 25, letterSpacing: 2}}>SAFINATUN NAJAH · EPISODE {d.episode}</div>
    <div style={{display: 'flex', alignItems: 'center', gap: 10, fontStyle: 'italic', fontSize: 28, color: '#FFFFFF', textShadow: '0 2px 6px #000000AA'}}>
      <Img src={staticFile(hadist.brand.logo)} style={{width: 46, height: 46, borderRadius: 23, objectFit: 'cover', border: '2px solid #FFFFFFAA'}} />{hadist.brand.nama}
    </div>
  </div>
);

const Kotak: React.FC<{atas: number; children: React.ReactNode}> = ({atas, children}) => (
  <div style={{position: 'absolute', top: atas, bottom: 1920 - 1500, left: 70, right: 70, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: SERIF_FONT, color: KRIM}}>{children}</div>
);
const Label: React.FC<{children: React.ReactNode}> = ({children}) => <div style={{fontWeight: 700, fontSize: 25, letterSpacing: 3, color: COKLAT}}>{children}</div>;
type Isian = {a: Adegan; t: number; d: DataReel};

const Hook: React.FC<Isian> = ({a, t, d}) => {
  const n = Math.max(0, a.kalimat!.filter((k) => t >= k[0][1] - 0.15).length - 1);
  return (
    <Kotak atas={470}>
      <Gambar id={d.id} lebar={900} tumbuh />
      <div style={{fontWeight: 700, fontSize: 70, lineHeight: 1.28, marginTop: 50, height: 370}}><Ucap kata={a.kalimat![n]} t={t} warna={KRIM} redup={0.28} /></div>
    </Kotak>
  );
};

const Matan: React.FC<Isian> = ({a, t}) => {
  const m = useMasuk();
  const teks = a.teks as Kata[];
  const n = a.arab!.length;
  return (
    <Kartu style={{width: '100%', boxSizing: 'border-box', padding: '32px 44px 38px', ...m(0)}}>
      <Label>MATAN SAFINATUN NAJAH</Label>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: n > 8 ? 76 : n > 4 ? 84 : 108, lineHeight: 1.7, direction: 'rtl', textWrap: 'balance', marginTop: 20}}><Bacaan kata={a.arab!} t={t} /></div>
      <div style={{marginTop: 20, background: '#F6E3B8', borderRadius: 20, padding: '22px 30px', fontWeight: 700, fontSize: 46, lineHeight: 1.38, opacity: 0.3 + 0.7 * muncul(t, teks[0][1] - 0.3)}}><Ucap kata={teks} t={t} /></div>
    </Kartu>
  );
};

const Syarah: React.FC<Isian> = ({a, t}) => {
  const m = useMasuk();
  // teks panjang tampil per beberapa kalimat
  const kal: Kata[][] = [[]];
  (a.teks as Kata[]).forEach((k) => { kal[kal.length - 1].push(k); if (/[.?]$/.test(k[0])) kal.push([]); });
  const layar: Kata[][] = [];
  kal.filter((k) => k.length).forEach((k) => { const q = layar[layar.length - 1]; if (q && q.length + k.length <= 20) q.push(...k); else layar.push([...k]); });
  const kini = layar[Math.max(0, layar.filter((k) => t >= k[0][1] - 0.2).length - 1)];
  return (
    <Kartu style={{width: '100%', boxSizing: 'border-box', padding: '32px 44px 38px', ...m(0)}}>
      <Label>PENJELASAN SYEKH NAWAWI · HLM. {a.hlm}</Label>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: a.kutip!.length > 90 ? 40 : 48, lineHeight: 1.7, direction: 'rtl', textWrap: 'balance', color: HIJAU, marginTop: 6}}>{a.kutip}</div>
      <div style={{fontWeight: 700, fontSize: kini.length > 18 ? 45 : 50, lineHeight: 1.36, marginTop: 14, minHeight: layar.length > 1 ? 272 : undefined, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}><div><Ucap kata={kini} t={t} /></div></div>
    </Kartu>
  );
};

const Penutup: React.FC<Isian> = ({a, t, d}) => {
  const m = useMasuk();
  return (
    <Kotak atas={470}>
      <div style={{fontWeight: 700, fontSize: 68, lineHeight: 1.35}}>{(a.teks as Kata[][]).map((k, i) => <div key={i}><Ucap kata={k} t={t} warna={KRIM} /></div>)}</div>
      <div style={{marginTop: 54, border: `3px solid ${EMAS}`, borderRadius: 24, padding: '22px 44px', ...m(6)}}>
        <div style={{fontWeight: 700, fontSize: 26, letterSpacing: 3, color: EMAS}}>EPISODE BERIKUTNYA</div>
        <div style={{fontWeight: 700, fontSize: 48, marginTop: 6}}>{d.lanjut}</div>
      </div>
      <div style={{fontWeight: 700, fontSize: 26, letterSpacing: 5, color: EMAS, marginTop: 64, ...m(10)}}>SUMBER</div>
      <div style={{fontSize: 33, lineHeight: 1.5, marginTop: 10, ...m(12)}}>
        Safinatun Najah,<br />Syekh Salim bin Sumair al-Hadhrami<br />Kasyifatus Saja,<br />Syekh Muhammad Nawawi al-Bantani
      </div>
    </Kotak>
  );
};

const Adeganku: React.FC<{a: Adegan; d: DataReel}> = ({a, d}) => {
  const t = a.mulai + useCurrentFrame() / FPS;
  if (a.jenis === 'hook') return <Hook a={a} t={t} d={d} />;
  if (a.jenis === 'penutup') return <Penutup a={a} t={t} d={d} />;
  return <div style={{position: 'absolute', top: 890, left: 70, right: 70, textAlign: 'center', fontFamily: SERIF_FONT}}>{a.jenis === 'matan' ? <Matan a={a} t={t} d={d} /> : <Syarah a={a} t={t} d={d} />}</div>;
};

export const ReelSyarah: React.FC<{d: DataReel}> = ({d}) => {
  const f = useCurrentFrame();
  const a = d.adegan.find((x) => f < s(x.selesai)) ?? d.adegan[d.adegan.length - 1];
  const isi = a.jenis === 'matan' || a.jenis === 'syarah';
  return (
    <AbsoluteFill style={{background: '#0B1029'}}>
      <Latar />
      <Kepala d={d} />
      {isi && (
        <div style={{position: 'absolute', top: 468, left: 70, right: 70, textAlign: 'center', fontFamily: SERIF_FONT, color: KRIM}}>
          <Gambar id={d.id} lebar={620} aktif={a.rukun ? a.rukun - 1 : undefined} />
          <div style={{fontWeight: 700, fontSize: 46, marginTop: 6}}>{a.rukun ? <><span style={{color: EMAS}}>{a.rukun}.</span> {NAMA[d.id][a.rukun - 1]}</> : d.judul}</div>
        </div>
      )}
      {d.adegan.map((x, i) => {
        const lama = s(x.selesai) - s(x.mulai);
        return <Sequence key={i} from={s(x.mulai)} durationInFrames={lama}><Lebur lama={lama} pertama={i === 0}><Adeganku a={x} d={d} /></Lebur></Sequence>;
      })}
      <div style={{position: 'absolute', left: 90, right: 90, top: 1522, height: 6, background: '#ffffff22', borderRadius: 3}}>
        <div style={{width: `${(f / s(d.durasi)) * 100}%`, height: '100%', background: EMAS, borderRadius: 3}} />
      </div>
      <Audio src={staticFile(`narasi/reel-syarah/${d.id}.mp3`)} />
    </AbsoluteFill>
  );
};

// Sampul: judul di tengah, aman untuk potongan kotak profil Instagram
export const SampulReel: React.FC<{d: DataReel}> = ({d}) => (
  <AbsoluteFill style={{background: '#0B1029'}}>
    <Latar />
    <Kotak atas={420}>
      <div style={{background: '#5B2C3E', borderRadius: 999, padding: '12px 36px', fontWeight: 700, fontSize: 38, letterSpacing: 3}}>EPISODE {d.episode}</div>
      <div style={{fontWeight: 700, fontSize: 136, lineHeight: 1.08, margin: '34px 0 40px', textShadow: '0 4px 24px #000000AA'}}>{d.judul}</div>
      <Gambar id={d.id} lebar={820} />
      <div style={{fontWeight: 700, fontSize: 42, lineHeight: 1.35, marginTop: 40, color: EMAS}}>Penjelasan Syekh Nawawi al-Bantani</div>
      <div style={{fontSize: 36, marginTop: 6, color: alfa(KRIM, 0.9)}}>Safinatun Najah</div>
    </Kotak>
  </AbsoluteFill>
);
