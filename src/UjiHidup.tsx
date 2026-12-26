import React from 'react';
import {AbsoluteFill, Easing, Solid, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {lightLeak} from '@remotion/effects/light-leak';
import {ARABIC_FONT, SERIF_FONT, loadFonts} from './fonts';

loadFonts();

// UJI COBA (bukan untuk tayang): adegan kartu "Sabda Rasulullah" dengan gerak lebih hidup.
// Teks sama dengan video Riyadus no. 5 yang sudah tayang. Hanya untuk membandingkan gerak.

const EMAS = '#F2C46D';
const KARTU = '#F7F0E1';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';

const ARAB = 'لَكَ مَا نَوَيْتَ يَا يَزِيدُ، وَلَكَ مَا أَخَذْتَ يَا مَعْنُ';
const ARTI = ['Bagimu', 'apa', 'yang', 'kamu', 'niatkan,', 'wahai', 'Yazid.', 'Dan', 'bagimu', 'apa', 'yang', 'kamu', 'ambil,', 'wahai', "Ma'n."];
const SOROT = new Set(['niatkan,', 'Yazid.', 'ambil,', "Ma'n."]);

const kata = ARAB.split(' ');

// Partikel cahaya halus yang naik pelan (deterministik: hanya bergantung pada frame)
const Debu: React.FC = () => {
  const frame = useCurrentFrame();
  const {height} = useVideoConfig();
  const titik = React.useMemo(
    () => Array.from({length: 26}, (_, i) => ({
      x: ((i * 397) % 1000) / 1000,
      y0: ((i * 613) % 1000) / 1000,
      r: 3 + ((i * 7) % 6),
      v: 0.25 + ((i * 11) % 10) / 25,
      f: (i % 5) * 20,
    })),
    [],
  );
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {titik.map((t, i) => {
        const y = (((t.y0 * height - frame * t.v * 2.2) % height) + height) % height;
        const kedip = 0.25 + 0.35 * Math.sin((frame + t.f) / 18);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${t.x * 100}%`,
              top: y,
              width: t.r,
              height: t.r,
              borderRadius: '50%',
              background: EMAS,
              opacity: Math.max(0, kedip) * 0.7,
              filter: 'blur(1px)',
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const UjiHidup: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();

  // Latar: gradasi coklat hangat yang bernapas pelan
  const napas = interpolate(Math.sin(frame / 45), [-1, 1], [0, 1]);

  // Kartu masuk dengan pegas tanpa pantulan, lalu melayang halus
  const masuk = spring({frame: frame - 12, fps, config: {damping: 200}, durationInFrames: 34});
  const kartuY = interpolate(masuk, [0, 1], [260, 0]) + Math.sin(frame / 38) * 6;
  const kartuMiring = interpolate(masuk, [0, 1], [-3, 0]) + Math.sin(frame / 60) * 0.25;
  const kartuSkala = interpolate(masuk, [0, 1], [0.92, 1]);

  // Lencana
  const lencana = spring({frame: frame - 4, fps, config: {damping: 200}});

  // Teks Arab: kata muncul satu per satu dari kanan ke kiri (dir=rtl)
  const MULAI_ARAB = 40;
  const JEDA = 11;
  const bacaan = kata.map((_, i) => MULAI_ARAB + i * JEDA);
  const selesaiArab = bacaan[bacaan.length - 1] + 20;

  // Terjemah: kata per kata setelah Arab selesai
  const MULAI_ARTI = selesaiArab + 14;
  const JEDA_ARTI = 5;

  // Cahaya menyapu saat kartu muncul dan saat terjemah mulai
  const sapuan1 = interpolate(frame, [8, 58], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const sapuan2 = interpolate(frame, [MULAI_ARTI - 6, MULAI_ARTI + 44], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  // Penutup lembut di akhir
  const redup = interpolate(frame, [270, 299], [1, 0.0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{background: `linear-gradient(${170 + napas * 14}deg, #3a2a1d 0%, #231710 60%, #1a100a 100%)`}}>
      <Debu />

      {/* Lencana */}
      <div
        style={{
          position: 'absolute', left: 60, top: 110,
          padding: '14px 30px', borderRadius: 999, background: '#1a1a22', color: '#fff',
          fontFamily: SERIF_FONT, fontSize: 34, fontWeight: 700, letterSpacing: 1,
          opacity: lencana, translate: `0px ${interpolate(lencana, [0, 1], [-30, 0])}px`,
        }}
      >
        HR. Bukhari
      </div>

      {/* Kartu sabda */}
      <div
        style={{
          position: 'absolute', left: 60, right: 60, top: 330, minHeight: 640,
          borderRadius: 36, background: KARTU,
          boxShadow: `0 ${30 + Math.sin(frame / 38) * 4}px 80px rgba(0,0,0,0.55)`,
          opacity: interpolate(masuk, [0, 0.4], [0, 1], {extrapolateRight: 'clamp'}),
          translate: `0px ${kartuY}px`, rotate: `${kartuMiring}deg`, scale: kartuSkala,
          padding: '56px 48px 44px',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
        }}
      >
        <div style={{fontFamily: SERIF_FONT, fontSize: 30, fontWeight: 700, letterSpacing: 4, color: COKLAT, opacity: interpolate(frame, [26, 44], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          SABDA RASULULLAH ﷺ
        </div>

        <div
          dir="rtl"
          lang="ar"
          style={{
            marginTop: 40, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px 22px',
            fontFamily: ARABIC_FONT, fontSize: 92, lineHeight: 1.55, fontWeight: 700,
          }}
        >
          {kata.map((k, i) => {
            const p = spring({frame: frame - bacaan[i], fps, config: {damping: 200}, durationInFrames: 22});
            const aktif = interpolate(frame, [bacaan[i], bacaan[i] + 6, bacaan[i] + JEDA + 10, bacaan[i] + JEDA + 22], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  opacity: p,
                  filter: `blur(${interpolate(p, [0, 1], [10, 0])}px)`,
                  translate: `0px ${interpolate(p, [0, 1], [34, 0])}px`,
                  scale: interpolate(p, [0, 1], [0.9, 1]),
                  color: HIJAU,
                  textShadow: `0 0 ${34 * aktif}px rgba(242,196,109,${0.9 * aktif}), 0 0 ${10 * aktif}px rgba(242,196,109,${0.8 * aktif})`,
                }}
              >
                {k}
              </span>
            );
          })}
        </div>

        <div style={{width: interpolate(frame, [selesaiArab - 8, selesaiArab + 18], [0, 420], {easing: Easing.bezier(0.22, 1, 0.36, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), height: 3, background: EMAS, borderRadius: 3, marginTop: 34}} />
        <div style={{marginTop: 22, fontFamily: SERIF_FONT, fontSize: 28, color: COKLAT, opacity: interpolate(frame, [selesaiArab, selesaiArab + 16], [0, 0.85], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          HR. Bukhari · sabda Rasulullah ﷺ
        </div>
      </div>

      {/* Terjemah kata per kata */}
      <div
        style={{
          position: 'absolute', left: 90, right: 90, top: 1240,
          display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 16px',
          fontFamily: SERIF_FONT, fontSize: 58, fontWeight: 700, lineHeight: 1.35, color: '#FBF3E2',
          textShadow: '0 4px 18px rgba(0,0,0,0.6)',
        }}
      >
        {ARTI.map((k, i) => {
          const p = spring({frame: frame - (MULAI_ARTI + i * JEDA_ARTI), fps, config: {damping: 200}, durationInFrames: 16});
          const emas = SOROT.has(k);
          return (
            <span key={i} style={{display: 'inline-block', opacity: p, translate: `0px ${interpolate(p, [0, 1], [22, 0])}px`, color: emas ? EMAS : '#FBF3E2'}}>
              {k}
            </span>
          );
        })}
      </div>

      {/* Cahaya menyapu (halus; hanya digambar saat bergerak, supaya tidak menutupi teks) */}
      {sapuan1 > 0.02 && sapuan1 < 0.98 ? (
        <Solid
          width={width}
          height={height}
          style={{position: 'absolute', inset: 0, opacity: 0.28, mixBlendMode: 'screen'}}
          effects={[lightLeak({seed: 3, hueShift: 20, progress: sapuan1})]}
        />
      ) : null}
      {sapuan2 > 0.02 && sapuan2 < 0.98 ? (
        <Solid
          width={width}
          height={height}
          style={{position: 'absolute', inset: 0, opacity: 0.22, mixBlendMode: 'screen'}}
          effects={[lightLeak({seed: 7, hueShift: 35, progress: sapuan2})]}
        />
      ) : null}

      {/* Penutup */}
      <AbsoluteFill style={{background: '#1a100a', opacity: 1 - redup}} />
    </AbsoluteFill>
  );
};
