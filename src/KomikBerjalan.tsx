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
