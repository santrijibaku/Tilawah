import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {latarLukis} from './ilustrasi-lukis';
import {ModeHalus} from './transisi';
import {loadFonts, SERIF_FONT} from './fonts-kisah';

loadFonts();

// KOMIK BERJALAN (motion comic): memakai ulang semua lukisan latar & lembar tokoh yang sudah dibuat
// (0 kredit baru). Satu "halaman" vertikal berisi 2-4 panel; panel muncul satu per satu mengikuti
// kalimat narasi, isi panel tetap hidup (tokoh berjalan, kamera pelan, parallax kedalaman).
// Aturan tokoh: ATURAN-TOKOH.md (Nabi & malaikat hanya cahaya; ucapan Nabi di kotak narasi, bukan balon).

const KERTAS = '#F3EAD7';
const TINTA = '#1E150D';
const KOTAK = '#FFF6DF';

export type Panel = {
  latar: string; // id latar lukis yang sudah ada (mis. 'lukis_shafa_marwah')
  x: number; y: number; w: number; h: number; // letak panel di halaman 1080x1920
  muncul: number; // frame panel muncul
  fokus?: [number, number]; // titik fokus di adegan (koordinat 1080x1920)
  zoom?: [number, number]; // kamera dalam panel: dari -> ke
  miring?: number; // panel sedikit miring (derajat), gaya komik
  narasi?: string; // kotak narasi (pojok kiri atas)
  balon?: {isi: string; x: number; y: number; ekor: 'kiri' | 'kanan'; muncul: number}; // x, y relatif ke panel
};

const Kotak: React.FC<{isi: string}> = ({isi}) => (
  <div style={{position: 'absolute', left: 18, top: 18, maxWidth: '78%', background: KOTAK, border: `4px solid ${TINTA}`,
    padding: '12px 18px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 34, lineHeight: 1.25, color: TINTA,
    boxShadow: `5px 5px 0 ${TINTA}`}}>{isi}</div>
);

const Balon: React.FC<{isi: string; x: number; y: number; ekor: 'kiri' | 'kanan'; f: number}> = ({isi, x, y, ekor, f}) => {
  const {fps} = useVideoConfig();
  const pop = spring({frame: f, fps, config: {damping: 12}});
  if (f < 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -100%) scale(${pop})`, transformOrigin: ekor === 'kiri' ? '20% 100%' : '80% 100%'}}>
      <div style={{background: 'white', border: `4px solid ${TINTA}`, borderRadius: '48% / 42%', padding: '22px 34px', maxWidth: 560,
        fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 34, lineHeight: 1.25, color: TINTA, textAlign: 'center'}}>{isi}</div>
      <svg width={60} height={46} style={{position: 'absolute', bottom: -40, [ekor === 'kiri' ? 'left' : 'right']: 70}}>
        <path d={ekor === 'kiri' ? 'M8 0 L 40 0 L 4 44 Z' : 'M20 0 L 52 0 L 56 44 Z'} fill="white" stroke={TINTA} strokeWidth={4} strokeLinejoin="round" />
        <rect x={6} y={-6} width={48} height={9} fill="white" />
      </svg>
    </div>
  );
};

const PanelKomik: React.FC<{p: Panel; durasi: number}> = ({p, durasi}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f - p.muncul;
  if (t < 0) return null;
  // panel masuk: membesar sedikit dari 0.94 + pudar, dengan pegas lembut
  const masuk = spring({frame: t, fps, config: {damping: 16, mass: 0.7}});
  const [z0, z1] = p.zoom ?? [1.0, 1.08];
  const lama = durasi - p.muncul;
  const z = interpolate(t, [0, lama], [z0, z1], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});
  const [fx, fy] = p.fokus ?? [540, 1000];
  // adegan 1080x1920 diskalakan supaya menutup panel, titik fokus di tengah panel
  const s = Math.max(p.w / 1080, p.h / 1920) * z;
  // adegan selalu menutup panel (tidak ada tepi kosong)
  const kiri = Math.min(0, Math.max(p.w - 1080 * s, p.w / 2 - fx * s));
  const atas = Math.min(0, Math.max(p.h - 1920 * s, p.h / 2 - fy * s));
  return (
    <div style={{position: 'absolute', left: p.x, top: p.y, width: p.w, height: p.h, opacity: Math.min(1, masuk * 1.4),
      transform: `rotate(${p.miring ?? 0}deg) scale(${0.94 + 0.06 * masuk})`}}>
      <div style={{position: 'absolute', inset: 0, overflow: 'hidden', border: `6px solid ${TINTA}`, background: '#120d08', boxShadow: `8px 8px 0 ${TINTA}55`}}>
        <div style={{position: 'absolute', left: kiri, top: atas, width: 1080, height: 1920, transformOrigin: '0 0', transform: `scale(${s})`}}>
          <Sequence from={p.muncul} layout="none">
            {latarLukis(p.latar, lama, false)}
          </Sequence>
        </div>
        {/* sedikit garis tinta & butir kertas agar lukisan menyatu dengan halaman komik */}
        <AbsoluteFill style={{boxShadow: 'inset 0 0 60px rgba(30,21,13,0.45)', mixBlendMode: 'multiply'}} />
        {p.narasi ? <Kotak isi={p.narasi} /> : null}
      </div>
      {p.balon ? <Balon {...p.balon} f={f - p.balon.muncul} /> : null}
    </div>
  );
};

export const HalamanKomik: React.FC<{panel: Panel[]; durasi: number}> = ({panel, durasi}) => (
  <AbsoluteFill style={{background: KERTAS}}>
    {/* tekstur kertas: bintik halus */}
    <AbsoluteFill style={{opacity: 0.35, backgroundImage: 'radial-gradient(rgba(120,90,50,0.25) 1px, transparent 1.4px)', backgroundSize: '7px 7px'}} />
    <ModeHalus.Provider value>
      {panel.map((p, i) => <PanelKomik key={i} p={p} durasi={durasi} />)}
    </ModeHalus.Provider>
  </AbsoluteFill>
);

// Contoh: potongan kisah 2:158 (riwayat Anas bin Malik, Shahih Bukhari) dalam satu halaman komik
const CONTOH: Panel[] = [
  {latar: 'lukis_shafa_marwah', x: 40, y: 150, w: 1000, h: 560, muncul: 0, fokus: [540, 1000], zoom: [1.0, 1.1],
    narasi: 'Di Makkah ada dua bukit kecil: Shafa dan Marwah.'},
  {latar: 'lukis_kampung_bukit', x: 40, y: 750, w: 480, h: 640, muncul: 75, fokus: [600, 900], zoom: [1.05, 1.15], miring: -1,
    narasi: 'Di Madinah, kaum Anshar merasa ragu.'},
  {latar: 'lukis_halaman_duduk', x: 560, y: 750, w: 480, h: 640, muncul: 150, fokus: [540, 1080], zoom: [1.1, 1.2], miring: 1,
    balon: {isi: 'Kami memandang keduanya perkara jahiliyah.', x: 200, y: 250, ekor: 'kanan', muncul: 175}},
  {latar: 'lukis_shafa_marwah_redup', x: 40, y: 1430, w: 1000, h: 380, muncul: 230, fokus: [540, 1050], zoom: [1.0, 1.06],
    narasi: 'Maka mereka menahan diri darinya.'},
];
export const DURASI_KOMIK_UJI = 330;
export const KomikUji: React.FC = () => <HalamanKomik panel={CONTOH} durasi={DURASI_KOMIK_UJI} />;

/* ================= Komik otomatis dari data kisah (dipakai AsbabKisah dengan props "komik") ================= */

type AdeganK = {jenis: string; mulai: number; selesai: number; latar?: string; badge?: string};
type TeksK = {mulai: number; selesai: number; isi: string};
export type TemaKomik = 'asbab' | 'sahabat';

// adegan yang dijadikan panel: adegan cerita bergambar lukis; kartu ayat/pelajaran/penutup tetap kartu lama
export const jadiPanel = (a: AdeganK) => (a.jenis === 'pembuka' || a.jenis === 'ilustrasi') && !!a.latar?.startsWith('lukis');

const TEMA: Record<TemaKomik, {kertas: string; kepala: string; judul: string; aksen: string}> = {
  asbab: {kertas: KERTAS, kepala: TINTA, judul: 'ASBABUN NUZUL · KOMIK', aksen: '#F2C46D'},
  sahabat: {kertas: '#E8EEE6', kepala: '#1F3A2C', judul: 'KISAH SAHABAT', aksen: '#E9C46A'},
};

// tata letak panel per halaman (area panel y 260..1480)
const LETAK: Record<number, [number, number, number, number][]> = {
  1: [[40, 260, 1000, 1220]],
  2: [[40, 260, 1000, 595], [40, 885, 1000, 595]],
  3: [[40, 260, 1000, 560], [40, 850, 480, 630], [560, 850, 480, 630]],
};

const isiTebal = (isi: string) =>
  isi.split(/(\*[^*]+\*)/).map((b, i) => (b.startsWith('*') ? <span key={i} style={{color: '#8A4B12'}}>{b.slice(1, -1)}</span> : <span key={i}>{b}</span>));

const PanelCerita: React.FC<{a: AdeganK; letak: [number, number, number, number]; i: number}> = ({a, letak: [x, y, w, h], i}) => {
  const f = useCurrentFrame(); // frame sejak halaman dimulai; panel muncul di a.mulai (lewat Sequence induk)
  const {fps} = useVideoConfig();
  const masuk = spring({frame: f, fps, config: {damping: 16, mass: 0.7}});
  const lama = Math.round((a.selesai - a.mulai) * fps);
  const z = interpolate(f, [0, lama + 90], [1.0, 1.1], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});
  const s = Math.max(w / 1080, h / 1920) * z;
  const fx = 540, fy = 1060;
  const kiri = Math.min(0, Math.max(w - 1080 * s, w / 2 - fx * s));
  const atas = Math.min(0, Math.max(h - 1920 * s, h / 2 - fy * s));
  const miring = h > w ? (i % 2 ? 0.8 : -0.8) : 0;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: Math.min(1, masuk * 1.4), transform: `rotate(${miring}deg) scale(${0.94 + 0.06 * masuk})`}}>
      <div style={{position: 'absolute', inset: 0, overflow: 'hidden', border: `6px solid ${TINTA}`, background: '#120d08', boxShadow: `8px 8px 0 ${TINTA}55`}}>
        <div style={{position: 'absolute', left: kiri, top: atas, width: 1080, height: 1920, transformOrigin: '0 0', transform: `scale(${s})`}}>
          {latarLukis(a.latar, lama, false)}
        </div>
        <AbsoluteFill style={{boxShadow: 'inset 0 0 60px rgba(30,21,13,0.45)'}} />
        {a.badge ? (
          <div style={{position: 'absolute', left: 14, top: 14, background: TINTA, color: KOTAK, fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 24, letterSpacing: 2, padding: '6px 14px'}}>{a.badge}</div>
        ) : null}
      </div>
    </div>
  );
};

export const LapisanKomik: React.FC<{adegan: AdeganK[]; teks: TeksK[]; tema: TemaKomik; subjudul?: string}> = ({adegan, teks, tema, subjudul}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const T = TEMA[tema];
  // kelompokkan adegan panel yang berurutan menjadi halaman (maks 3 panel per halaman)
  const halaman: AdeganK[][] = [];
  let kini: AdeganK[] = [];
  adegan.forEach((a) => {
    if (jadiPanel(a) && kini.length < 3) kini.push(a);
    else if (jadiPanel(a)) { halaman.push(kini); kini = [a]; }
    else { if (kini.length) halaman.push(kini); kini = []; }
  });
  if (kini.length) halaman.push(kini);
  const detik = f / fps;
  const aktif = halaman.find((h) => detik >= h[0].mulai && detik < h[h.length - 1].selesai);
  if (!aktif) return null;
  const awal = Math.round(aktif[0].mulai * fps);
  const akhir = Math.round(aktif[aktif.length - 1].selesai * fps);
  // kertas selalu penuh (tidak memudar) supaya pergantian halaman tidak berkedip gelap; panel masuk sendiri-sendiri
  const masuk = 1;
  const kal = teks.filter((t) => t.mulai <= detik + 0.05 && t.mulai >= aktif[0].mulai - 0.05).pop();
  const kalMulai = kal ? Math.round(kal.mulai * fps) : 0;
  const kalMasuk = interpolate(f, [kalMulai, kalMulai + 7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <Sequence from={awal} durationInFrames={akhir - awal} layout="none">
      <AbsoluteFill style={{background: T.kertas, opacity: masuk}}>
        <AbsoluteFill style={{opacity: 0.35, backgroundImage: 'radial-gradient(rgba(120,90,50,0.25) 1px, transparent 1.4px)', backgroundSize: '7px 7px'}} />
        {/* kepala halaman: judul seri (merek akun digambar AsbabKisah di atasnya) */}
        <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 240, background: T.kepala}} />
        <div style={{position: 'absolute', left: 48, top: 140, fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: T.aksen}}>{T.judul}</div>
        {subjudul ? <div style={{position: 'absolute', left: 48, top: 182, fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 30, color: KOTAK}}>{subjudul}</div> : null}
        {aktif.map((a, i) => (
          <Sequence key={i} from={Math.round(a.mulai * fps) - awal} layout="none">
            <PanelCerita a={a} letak={LETAK[aktif.length][i]} i={i} />
          </Sequence>
        ))}
        {/* kotak narasi: kalimat yang sedang dibaca narator (teks sama dengan naskah) */}
        {kal ? (
          <div style={{position: 'absolute', left: 40, top: 1520, width: 1000, minHeight: 230, boxSizing: 'border-box', background: KOTAK, border: `5px solid ${TINTA}`,
            boxShadow: `8px 8px 0 ${TINTA}`, padding: '26px 34px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 44, lineHeight: 1.3, color: TINTA,
            opacity: kalMasuk, transform: `translateY(${(1 - kalMasuk) * 12}px)`}}>
            {isiTebal(kal.isi)}
          </div>
        ) : null}
      </AbsoluteFill>
    </Sequence>
  );
};
