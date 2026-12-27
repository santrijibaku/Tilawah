import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import hadist from './hadist.json';
import {ARABIC_FONT, SERIF_FONT} from './fonts';
import {alfa} from './HadistShorts';
import {Kartu, Lebur, Pil, Tengah, useMasuk} from './SafinahPanjang';
import {Bacaan, Kata, muncul, Ucap} from './AirNawawi';
import {LatarSyarah} from './LatarSyarah';

// Video panjang per bab: penjelasan Syekh Nawawi (Kasyifatus Saja).
// Isi & waktu: src/syarah/<id>.json (disusun scripts/buat_syarah.py). Kutipan syarah hanya tampil, tidak dibacakan.

const FPS = 30;
const s = (d: number) => Math.round(d * FPS);
const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';
const SOROT = '#B5791C';
const TINTA = '#3B2A1A';

type Daftar = {judul: string; nomor?: boolean | number; baris: [string, string, string][]};
type Adegan = {
  jenis: string; mulai: number; selesai: number; bagian?: number; judul?: string; hlm?: string; label?: string; kutip?: string;
  gambar?: string | null; arab?: Kata[]; pengantar?: Kata[]; teks?: Kata[] | Kata[][]; teks2?: Kata[]; kalimat?: Kata[][];
  daftar?: string[] | Daftar | null; isi?: Kata[][];
};
export type DataSyarah = {id: string; judul: string; hlm: string; durasi: number; adegan: Adegan[]};
type Isian = {a: Adegan; t: number; d: DataSyarah};

// "kata@1" = kemunculan kedua dari kata itu
const saat = (kata: Kata[], kunci: string) => {
  const [awal, ke] = kunci.split('@');
  return (kata.filter((k) => k[0].toLowerCase().startsWith(awal))[Number(ke ?? 0)] ?? kata[0])[1];
};

/* ---------- Gambar ---------- */

const RUKUN = ['Syahadat', 'Shalat', 'Zakat', 'Puasa', 'Haji'];
// Bangunan Islam dengan lima tiang; `aktif` = tiang yang disorot (undefined: semuanya)
export const Bangunan: React.FC<{lebar: number; aktif?: number; tumbuh?: boolean}> = ({lebar, aktif, tumbuh}) => {
  const f = useCurrentFrame();
  return (
    <svg viewBox="0 0 900 470" style={{width: lebar}}>
      <rect x={30} y={414} width={840} height={26} rx={6} fill="#C9A66B" /><rect x={8} y={438} width={884} height={26} rx={6} fill="#A9834B" />
      {RUKUN.map((r, i) => {
        const o = tumbuh ? muncul(f / FPS, 0.3 + i * 0.28) : 1;
        const x = 92 + i * 156;
        const nyala = aktif === undefined || aktif === i;
        return (
          <g key={r} opacity={nyala ? 1 : 0.38} transform={`translate(0 ${(1 - o) * 230}) `} style={{clipPath: `inset(0 0 0 0)`}}>
            <g opacity={o}>
              <rect x={x} y={172} width={92} height={242} fill={nyala ? '#F4E3BC' : '#D9C79E'} />
              {[22, 46, 70].map((g) => <line key={g} x1={x + g} x2={x + g} y1={190} y2={396} stroke="#CDB07A" strokeWidth={4} />)}
              <rect x={x - 12} y={156} width={116} height={20} rx={4} fill="#D9A63E" /><rect x={x - 12} y={398} width={116} height={18} rx={4} fill="#D9A63E" />
              <rect x={x - 27} y={262} width={146} height={56} rx={12} fill={HIJAU} />
              <text x={x + 46} y={301} textAnchor="middle" fontFamily={SERIF_FONT} fontWeight={700} fontSize={31} fill={KRIM}>{r}</text>
            </g>
          </g>
        );
      })}
      <path d="M 450 14 L 868 128 L 32 128 Z" fill="#D9A63E" /><rect x={32} y={126} width={836} height={30} fill="#C08A2C" />
      <text x={450} y={104} textAnchor="middle" fontFamily={SERIF_FONT} fontWeight={700} fontSize={48} fill={TINTA}>ISLAM</text>
    </svg>
  );
};

const IMAN = ['Allah', 'Malaikat', 'Kitab', 'Rasul', 'Hari akhir', 'Takdir'];
// Enam rukun iman mengelilingi pusat IMAN; `aktif` = yang disorot (undefined: semuanya)
export const Lingkar: React.FC<{lebar: number; aktif?: number; tumbuh?: boolean}> = ({lebar, aktif, tumbuh}) => {
  const f = useCurrentFrame();
  return (
    <svg viewBox="0 0 900 470" style={{width: lebar}}>
      {IMAN.map((r, i) => {
        const o = tumbuh ? muncul(f / FPS, 0.3 + i * 0.28) : 1;
        const sd = Math.PI * (1 - i / 5);
        const x = 450 + Math.cos(sd) * 355, y = 396 - Math.sin(sd) * 330;
        const nyala = aktif === undefined || aktif === i;
        const w = 40 + r.length * 17;
        return (
          <g key={r} opacity={(nyala ? 1 : 0.4) * o}>
            <line x1={450} y1={380} x2={x} y2={y} stroke="#D9A63E" strokeWidth={nyala ? 6 : 3} strokeDasharray={nyala ? undefined : '10 10'} />
            <rect x={x - w / 2} y={y - 34} width={w} height={68} rx={34} fill={nyala ? '#F4E3BC' : '#D9C79E'} stroke="#D9A63E" strokeWidth={5} />
            <text x={x} y={y + 11} textAnchor="middle" fontFamily={SERIF_FONT} fontWeight={700} fontSize={32} fill={TINTA}>{r}</text>
          </g>
        );
      })}
      <circle cx={450} cy={380} r={82} fill={HIJAU} stroke="#D9A63E" strokeWidth={8} />
      <text x={450} y={395} textAnchor="middle" fontFamily={SERIF_FONT} fontWeight={700} fontSize={44} fill={KRIM}>IMAN</text>
    </svg>
  );
};

const KEWAJIBAN = [['LAHIR', 'Bersuci', 'Shalat', 'Zakat', 'Puasa', 'Haji', 'Jihad'], ['BATIN', 'Tawakal', 'Tafwidh', 'Sabar', 'Ridha', 'Zuhud', 'Tobat']];
// Kalimat tauhid dengan dua belas kewajiban di bawahnya; `aktif` = judul bagian (undefined: semuanya)
export const Tauhid: React.FC<{lebar: number; aktif?: string; tumbuh?: boolean}> = ({lebar, aktif, tumbuh}) => {
  const f = useCurrentFrame();
  const o = tumbuh ? muncul(f / FPS, 0.1) : 1;
  return (
    <svg viewBox="0 0 1100 440" style={{width: lebar}}>
      <g opacity={o} transform={`translate(0 ${(1 - o) * -30})`}>
        <rect x={210} y={8} width={680} height={186} rx={36} fill={HIJAU} stroke="#D9A63E" strokeWidth={8} />
        <rect x={228} y={26} width={644} height={150} rx={24} fill="none" stroke={alfa(EMAS, 0.6)} strokeWidth={3} />
        <text x={550} y={132} textAnchor="middle" direction="rtl" fontFamily={ARABIC_FONT} fontWeight={700} fontSize={84} fill="#F8E3AE">لَا إِلٰهَ إِلَّا اللهُ</text>
      </g>
      {KEWAJIBAN.map(([baris, ...isi], b) => isi.map((r, i) => {
        const p = tumbuh ? muncul(f / FPS, 0.9 + (b * 6 + i) * 0.16) : 1;
        const nyala = !aktif || aktif.toLowerCase().includes(r.toLowerCase());
        const x = 94 + i * 182, y = 262 + b * 98;
        return (
          <g key={baris + r} opacity={(nyala ? 1 : 0.35) * p} transform={`translate(0 ${(1 - p) * 40})`}>
            <rect x={x - 84} y={y} width={168} height={72} rx={36} fill={nyala ? '#F4E3BC' : '#D9C79E'} stroke="#D9A63E" strokeWidth={nyala && aktif ? 8 : 4} />
            <text x={x} y={y + 47} textAnchor="middle" fontFamily={SERIF_FONT} fontWeight={700} fontSize={33} fill={TINTA}>{r}</text>
          </g>
        );
      }))}
    </svg>
  );
};

// Fakir & miskin: kebutuhan 10 kotak, garis tengah = separuh
const Butuh: React.FC<{a: Adegan; t: number}> = ({a, t}) => {
  const k = a.teks as Kata[];
  const baris: [string, number, number, string][] = [['Fakir', 4, saat(k, 'empat'), 'kurang dari separuh'], ['Miskin', 5, saat(k, 'lima'), 'separuh'], ['Miskin', 9, saat(k, 'sembilan'), 'lebih, tapi belum cukup']];
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 34}}>
      <div style={{fontWeight: 700, fontSize: 28, letterSpacing: 2, color: COKLAT}}>KEBUTUHAN: 10</div>
      {baris.map(([n, isi, m, ket], i) => (
        <div key={i}>
          <div style={{display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 34, opacity: 0.35 + 0.65 * muncul(t, m)}}><span>{n}: {isi}</span><span style={{fontSize: 28, color: COKLAT}}>{ket}</span></div>
          <div style={{display: 'flex', gap: 8, marginTop: 10, position: 'relative'}}>
            {Array.from({length: 10}, (_, j) => (
              <div key={j} style={{flex: 1, height: 54, borderRadius: 10, border: `3px solid ${alfa(COKLAT, 0.55)}`, overflow: 'hidden'}}>
                <div style={{height: '100%', background: i ? '#D9A63E' : '#B9643C', opacity: j < isi ? Math.min(1, muncul(t, m + j * 0.06)) : 0}} />
              </div>
            ))}
            <div style={{position: 'absolute', left: '50%', top: -8, bottom: -8, width: 4, marginLeft: -2, background: HIJAU}} />
          </div>
        </div>
      ))}
    </div>
  );
};

const Barisan: React.FC<{x: Daftar; kata: Kata[]; t: number}> = ({x, kata, t}) => {
  const n0 = x.nomor === true ? 1 : x.nomor || 0;
  const rapat = x.baris.length > 5;
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: rapat ? 12 : 16}}>
      <Label>{x.judul}</Label>
      {x.baris.map(([a, b, awal], i) => {
        const m = saat(kata, awal);
        const o = muncul(t, m);
        const kini = t >= m - 0.15 && (i + 1 === x.baris.length || t < saat(kata, x.baris[i + 1][2]) - 0.15);
        return (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 20, background: kini ? '#F6DFA6' : '#F8EBCB', border: `3px solid ${kini ? '#D9A63E' : 'transparent'}`, borderRadius: 18, padding: rapat ? '9px 22px' : '14px 24px', opacity: 0.2 + 0.8 * Math.min(1, o)}}>
            {n0 > 0 && <span style={{width: 50, height: 50, borderRadius: 25, background: '#D9A63E', color: 'white', fontWeight: 700, fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>{n0 + i}</span>}
            <span style={{fontWeight: 700, fontSize: 36, flex: 1, whiteSpace: 'nowrap'}}>{a}</span>
            {b && <span style={{fontWeight: 700, fontSize: 32, color: HIJAU, textAlign: 'right'}}>{b}</span>}
          </div>
        );
      })}
    </div>
  );
};

/* ---------- Adegan ---------- */

const Label: React.FC<{children: React.ReactNode}> = ({children}) => <div style={{fontWeight: 700, fontSize: 26, letterSpacing: 3, color: COKLAT}}>{children}</div>;

const Hook: React.FC<Isian> = ({a, t, d}) => {
  const n = Math.max(0, a.kalimat!.filter((k) => t >= k[0][1] - 0.15).length - 1);
  return (
    <Tengah atas={90}>
      {d.id === 'kalimat-tauhid' ? <Tauhid lebar={1100} tumbuh /> : d.id === 'rukun-iman' ? <Lingkar lebar={900} tumbuh /> : <Bangunan lebar={900} tumbuh />}
      <div style={{fontWeight: 700, fontSize: 68, lineHeight: 1.3, marginTop: 44, height: 180, maxWidth: 1500}}><Ucap kata={a.kalimat![n]} t={t} warna={KRIM} redup={0.28} /></div>
    </Tengah>
  );
};

const Judul: React.FC<Isian> = ({a, d}) => {
  const m = useMasuk();
  return (
    <Tengah atas={60}>
      <div style={{fontWeight: 700, fontSize: 30, letterSpacing: 4, color: EMAS, ...m(0)}}>SAFINATUN NAJAH</div>
      <div style={{fontWeight: 700, fontSize: 112, lineHeight: 1.15, marginTop: 14, ...m(4)}}>{d.judul}</div>
      <div style={{fontSize: 42, marginTop: 16, ...m(8)}}>Penjelasan Syekh Nawawi al-Bantani</div>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 60, color: EMAS, direction: 'rtl', lineHeight: 1.6, ...m(11)}}>كاشفة السجا شرح سفينة النجا</div>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${(a.daftar as string[]).length > 6 ? 4 : 3}, 1fr)`, gap: 20, marginTop: 26, width: 1380}}>
        {(a.daftar as string[]).map((x, i) => (
          <Kartu key={i} style={{boxSizing: 'border-box', padding: '18px 28px', textAlign: 'left', ...m(16 + i * 4)}}>
            <div style={{fontWeight: 700, fontSize: 22, letterSpacing: 2, color: SOROT}}>BAGIAN {i + 1}</div>
            <div style={{fontWeight: 700, fontSize: 36, lineHeight: 1.25, color: TINTA, marginTop: 4}}>{x}</div>
          </Kartu>
        ))}
      </div>
    </Tengah>
  );
};

const jumlahBagian = (d: DataSyarah) => d.adegan.filter((x) => x.jenis === 'bagian').length;

const Bagian: React.FC<Isian> = ({a, d}) => {
  const m = useMasuk();
  const tiang = RUKUN.findIndex((r) => a.judul!.startsWith(r));
  const iman = d.id === 'rukun-iman' ? a.bagian! - 2 : -1;
  return (
    <Tengah>
      <div style={{fontWeight: 700, fontSize: 46, letterSpacing: 8, color: EMAS, ...m(0)}}>BAGIAN {a.bagian}/{jumlahBagian(d)}</div>
      <div style={{width: 260, height: 2, background: alfa(EMAS, 0.6), margin: '22px 0', ...m(4)}} />
      <div style={{fontWeight: 700, fontSize: 96, lineHeight: 1.2, ...m(7)}}>{a.judul}</div>
      {tiang >= 0 && <div style={{marginTop: 40, ...m(10)}}><Bangunan lebar={720} aktif={tiang} /></div>}
      {d.id === 'kalimat-tauhid' && a.bagian! > 3 && <div style={{marginTop: 40, ...m(10)}}><Tauhid lebar={960} aktif={a.judul} /></div>}
      {iman >= 0 && <div style={{marginTop: 34, ...m(10)}}><Lingkar lebar={780} aktif={iman} /></div>}
    </Tengah>
  );
};

const Matan: React.FC<Isian> = ({a, t}) => {
  const m = useMasuk();
  const teks = a.teks as Kata[];
  const buka = 0.3 + 0.7 * muncul(t, teks[0][1] - 0.3);
  const n = a.arab!.length;
  const padat = n > 13; // hadis panjang
  const besar = padat ? 38 : a.pengantar && teks.length > 16 ? 44 : 50;
  return (
    <Tengah>
      <Kartu style={{width: '100%', boxSizing: 'border-box', padding: n > 10 && a.pengantar ? '28px 60px 32px' : '40px 64px 46px', ...m(0)}}>
        <Label>{a.label}</Label>
        {a.pengantar && <div style={{fontWeight: 700, fontSize: padat ? 38 : 44, lineHeight: 1.4, marginTop: padat ? 8 : 16}}><Ucap kata={a.pengantar} t={t} /></div>}
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: padat ? 56 : n > 10 ? 72 : n > 6 ? 86 : 104, lineHeight: 1.75, direction: 'rtl', textWrap: 'balance', marginTop: 8}}><Bacaan kata={a.arab!} t={t} /></div>
        <div style={{marginTop: padat ? 14 : 22, background: '#F6E3B8', borderRadius: 20, padding: padat ? '16px 36px' : '24px 40px', fontWeight: 700, fontSize: besar, lineHeight: 1.4, opacity: buka}}><Ucap kata={teks} t={t} /></div>
        {a.teks2 && <div style={{fontWeight: 700, fontSize: padat ? 34 : 42, lineHeight: 1.4, marginTop: padat ? 14 : 26}}><Ucap kata={a.teks2} t={t} /></div>}
      </Kartu>
    </Tengah>
  );
};

const Syarah: React.FC<Isian> = ({a, t}) => {
  const m = useMasuk();
  const teks = a.teks as Kata[];
  const daftar = a.daftar as Daftar | null;
  const g = Boolean(a.gambar || daftar);
  const n = teks.length;
  // teks panjang di samping daftar: tampilkan per kalimat yang sedang diucapkan
  const kal: Kata[][] = [[]];
  teks.forEach((k) => { kal[kal.length - 1].push(k); if (/[.?]$/.test(k[0])) kal.push([]); });
  const kalimat = kal.filter((k) => k.length);
  const layar: Kata[][] = [];
  if (g && n > 34) kalimat.forEach((k) => { const q = layar[layar.length - 1]; if (q && q.length + k.length <= 24) q.push(...k); else layar.push([...k]); });
  else layar.push(teks);
  const kini = layar[Math.max(0, layar.filter((k) => t >= k[0][1] - 0.25).length - 1)];
  const kecil = !g && a.kutip!.length > 80;
  const ukuran = g ? (n > 25 ? 44 : 48) : n > 34 ? 46 : n > 24 ? 50 : 56;
  return (
    <Tengah>
      <Kartu style={{width: '100%', boxSizing: 'border-box', padding: '42px 60px 48px', display: 'flex', alignItems: 'center', gap: 56, ...m(0)}}>
        <div style={{flex: 1, textAlign: g ? 'left' : 'center'}}>
          <Label>PENJELASAN SYEKH NAWAWI · HLM. {a.hlm}</Label>
          <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: g ? (a.kutip!.length > 90 ? 38 : 46) : kecil ? 52 : 60, lineHeight: 1.75, direction: 'rtl', textWrap: 'balance', textAlign: g ? 'right' : 'center', color: HIJAU, marginTop: 10}}>{a.kutip}</div>
          <div style={{fontWeight: 700, fontSize: ukuran, lineHeight: 1.42, marginTop: 16, minHeight: layar.length > 1 ? 380 : undefined}}><Ucap kata={kini} t={t} /></div>
        </div>
        {g && (
          <div style={{width: 700, flexShrink: 0, color: TINTA, textAlign: 'left'}}>
            {daftar ? <Barisan x={daftar} kata={teks} t={t} /> : a.gambar === 'tiang' ? <Bangunan lebar={700} /> : <Butuh a={a} t={t} />}
          </div>
        )}
      </Kartu>
    </Tengah>
  );
};

const Ringkasan: React.FC<Isian> = ({a, t}) => {
  const m = useMasuk();
  const rapat = a.isi!.length > 5;
  return (
    <Tengah atas={90}>
      <div style={{fontWeight: 700, fontSize: 56, marginBottom: 24, ...m(0)}}><Ucap kata={a.pengantar!} t={t} warna={KRIM} /></div>
      {a.isi!.map((k, i) => {
        const o = muncul(t, k[0][1] - 0.4);
        return (
          <Kartu key={i} style={{width: '100%', boxSizing: 'border-box', padding: rapat ? '12px 40px' : '18px 40px', marginBottom: rapat ? 14 : 18, display: 'flex', alignItems: 'center', gap: 34, textAlign: 'left', opacity: o, transform: `translateY(${(1 - o) * 30}px)`}}>
            <span style={{width: 70, height: 70, borderRadius: 35, background: '#D9A63E', color: 'white', fontWeight: 700, fontSize: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>{i + 1}</span>
            <div style={{fontWeight: 700, fontSize: 44, lineHeight: 1.35}}><Ucap kata={k} t={t} /></div>
          </Kartu>
        );
      })}
    </Tengah>
  );
};

const Penutup: React.FC<Isian> = ({a, t, d}) => {
  const m = useMasuk();
  return (
    <Tengah>
      <div style={{fontWeight: 700, fontSize: 66, lineHeight: 1.45}}>{(a.teks as Kata[][]).map((k, i) => <div key={i}><Ucap kata={k} t={t} warna={KRIM} /></div>)}</div>
      <div style={{width: 260, height: 2, background: alfa(EMAS, 0.6), margin: '44px 0 36px', ...m(4)}} />
      <div style={{fontWeight: 700, fontSize: 30, letterSpacing: 5, color: EMAS, ...m(6)}}>SUMBER</div>
      <div style={{fontSize: 36, lineHeight: 1.55, marginTop: 14, ...m(9)}}>
        Matan: Safinatun Najah, Syekh Salim bin Sumair al-Hadhrami<br />
        Syarah: Kasyifatus Saja, Syekh Muhammad Nawawi al-Bantani<br />
        cetakan 1298 H, hlm. {d.hlm}
      </div>
    </Tengah>
  );
};

const PETA: Record<string, React.FC<Isian>> = {hook: Hook, judul: Judul, bagian: Bagian, matan: Matan, syarah: Syarah, ringkasan: Ringkasan, penutup: Penutup};

const Adeganku: React.FC<{a: Adegan; d: DataSyarah}> = ({a, d}) => {
  const t = a.mulai + useCurrentFrame() / FPS;
  const Isi = PETA[a.jenis];
  return <Isi a={a} t={t} d={d} />;
};

export const SyarahPanjang: React.FC<{d: DataSyarah}> = ({d}) => {
  const f = useCurrentFrame();
  const a = d.adegan.find((x) => f < s(x.selesai)) ?? d.adegan[d.adegan.length - 1];
  const judul = d.adegan.find((x) => x.jenis === 'bagian' && x.bagian === a.bagian)?.judul;
  return (
    <AbsoluteFill style={{background: '#485D52'}}>
      <LatarSyarah total={s(d.durasi)} />
      {d.adegan.map((x, i) => {
        const lama = s(x.selesai) - s(x.mulai);
        return <Sequence key={i} from={s(x.mulai)} durationInFrames={lama}><Lebur lama={lama} pertama={i === 0}><Adeganku a={x} d={d} /></Lebur></Sequence>;
      })}
      {a.jenis !== 'judul' && (
        <div style={{position: 'absolute', top: 40, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <Pil>{a.bagian && a.jenis !== 'bagian' ? `BAGIAN ${a.bagian}/${jumlahBagian(d)} · ${judul!.toUpperCase()}` : 'SAFINATUN NAJAH'}</Pil>
          <Img src={staticFile(hadist.brand.logo)} style={{width: 64, height: 64, borderRadius: 32, objectFit: 'cover', border: '2px solid #FFFFFFAA'}} />
        </div>
      )}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, background: '#ffffff22'}}>
        <div style={{width: `${(f / s(d.durasi)) * 100}%`, height: '100%', background: EMAS}} />
      </div>
      <Audio src={staticFile(`narasi/syarah-${d.id}/gabungan.mp3`)} />
    </AbsoluteFill>
  );
};

/* ---------- Sampul YouTube (1920x1080, dirender --scale=0.6667 = 1280x720) ---------- */

const SAMPUL: Record<string, [string, string]> = {
  'rukun-islam': ['Apa maksud', 'Rukun Islam?'], 'rukun-iman': ['Apa yang wajib diyakini?', 'Rukun Iman'], 'kalimat-tauhid': ['Makna', 'Laa ilaaha illallah'],
  'dua-qullah': ['Seberapa banyak', 'Dua Qullah?'],
};
// Sampul Dua Qullah: dua tempayan berisi air
const Tempayan: React.FC<{lebar: number}> = ({lebar}) => (
  <svg viewBox="0 0 900 400" style={{width: lebar}}>
    {[250, 650].map((x) => (
      <g key={x} transform={`translate(${x} 0)`}>
        <path d="M -78 58 C -170 110 -178 270 -92 372 H 92 C 178 270 170 110 78 58 Z" fill="#B5714A" />
        <path d="M 40 58 C 120 120 130 270 56 372 H 92 C 178 270 170 110 78 58 Z" fill="#9A5B39" />
        <path d="M -142 180 Q 0 222 142 180 M -146 206 Q 0 248 146 206" fill="none" stroke="#F2C46D" strokeWidth={7} />
        <ellipse cx={0} cy={50} rx={98} ry={26} fill="#C98458" /><ellipse cx={0} cy={48} rx={78} ry={17} fill="#8CCBDC" />
      </g>
    ))}
  </svg>
);
export const SampulSyarah: React.FC<{id: string}> = ({id}) => (
  <AbsoluteFill style={{background: '#485D52'}}>
    <LatarSyarah total={0} />
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', color: KRIM, fontFamily: SERIF_FONT, fontWeight: 700, textAlign: 'center', paddingBottom: 90}}>
      {id === 'rukun-islam' ? <Bangunan lebar={940} /> : id === 'rukun-iman' ? <Lingkar lebar={940} /> : id === 'dua-qullah' ? <Tempayan lebar={960} /> : <Tauhid lebar={1240} />}
      <div style={{fontSize: 74, lineHeight: 1.2, marginTop: 26, textShadow: '0 6px 30px #000a'}}>{SAMPUL[id][0]}</div>
      <div style={{fontSize: id === 'kalimat-tauhid' ? 142 : 168, lineHeight: 1.1, color: '#F8D27E', textShadow: '0 6px 30px #000a', whiteSpace: 'nowrap'}}>{SAMPUL[id][1]}</div>
      <div style={{fontSize: 48, marginTop: 14}}>Penjelasan Syekh Nawawi al-Bantani</div>
    </AbsoluteFill>
  </AbsoluteFill>
);
