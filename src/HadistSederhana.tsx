import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame} from 'remotion';
import data from './hadist.json';
import {ARABIC_FONT, loadFonts, TEXT_FONT} from './fonts';

loadFonts();

// Durasi tiap bagian (30 fps). Total 900 frame = 30 detik.
const FPS = 30;
const SCENES = {
  judul: 3 * FPS, // 0–3 dtk
  arab: 9 * FPS, // 3–12 dtk
  terjemah: 8 * FPS, // 12–20 dtk
  makna: 6 * FPS, // 20–26 dtk
  penutup: 4 * FPS, // 26–30 dtk
};
export const TOTAL_FRAMES_SEDERHANA = Object.values(SCENES).reduce((a, b) => a + b, 0);

export type HadistProps = {index: number};
// index = urutan hadist di src/hadist.json (0 = hadist pertama)
export const hadistSchemaDefaults: HadistProps = {index: 0};

const GOLD = '#E8C56B';
const CREAM = '#FBF6EA';

// Fade masuk & keluar untuk tiap adegan
const useFade = (duration: number) => {
  const f = useCurrentFrame();
  const fadeIn = interpolate(f, [0, 15], [0, 1], {extrapolateRight: 'clamp'});
  const fadeOut = interpolate(f, [duration - 12, duration], [1, 0], {extrapolateLeft: 'clamp'});
  const rise = interpolate(f, [0, 20], [40, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return {opacity: Math.min(fadeIn, fadeOut), transform: `translateY(${rise}px)`};
};

const Label: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div
    style={{
      fontFamily: TEXT_FONT,
      fontWeight: 600,
      fontSize: 34,
      letterSpacing: 6,
      textTransform: 'uppercase',
      color: GOLD,
      marginBottom: 48,
    }}
  >
    {children}
  </div>
);

const Scene: React.FC<{duration: number; children: React.ReactNode}> = ({duration, children}) => {
  const style = useFade(duration);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: '0 90px', textAlign: 'center'}}>
      <div style={{...style, width: '100%'}}>{children}</div>
    </AbsoluteFill>
  );
};

// Ukuran huruf menyesuaikan panjang teks supaya tetap muat
const fitSize = (text: string, base: number, min: number, perChar: number, threshold: number) =>
  Math.max(min, Math.round(base - Math.max(0, text.length - threshold) * perChar));

const Background: React.FC = () => {
  const f = useCurrentFrame();
  const angle = interpolate(f, [0, TOTAL_FRAMES_SEDERHANA], [160, 200]);
  return (
    <AbsoluteFill style={{background: `linear-gradient(${angle}deg, #0B3D2E 0%, #072A20 55%, #041A14 100%)`}}>
      {/* bingkai tipis */}
      <AbsoluteFill style={{margin: 40, border: `2px solid ${GOLD}55`, borderRadius: 36}} />
      <AbsoluteFill style={{margin: 56, border: `1px solid ${GOLD}22`, borderRadius: 28}} />
    </AbsoluteFill>
  );
};

const ProgressBar: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 90, right: 90, bottom: 110, height: 6, background: '#ffffff22', borderRadius: 3}}>
      <div style={{width: `${(f / TOTAL_FRAMES_SEDERHANA) * 100}%`, height: '100%', background: GOLD, borderRadius: 3}} />
    </div>
  );
};

export const HadistSederhana: React.FC<HadistProps> = ({index}) => {
  const h = data.hadist[index] ?? data.hadist[0];
  let from = 0;
  const at = (d: number) => {
    const start = from;
    from += d;
    return start;
  };

  return (
    <AbsoluteFill style={{color: CREAM}}>
      <Background />

      <Sequence from={at(SCENES.judul)} durationInFrames={SCENES.judul}>
        <Scene duration={SCENES.judul}>
          <div style={{fontFamily: ARABIC_FONT, fontSize: 120, color: GOLD, direction: 'rtl', marginBottom: 30}}>
            حديث
          </div>
          <div style={{fontFamily: TEXT_FONT, fontWeight: 800, fontSize: 96, lineHeight: 1.1}}>Hadist Hari Ini</div>
          <div style={{fontFamily: TEXT_FONT, fontSize: 44, marginTop: 36, opacity: 0.85}}>
            Bab Adab · Hadist No. {h.nomor}
          </div>
        </Scene>
      </Sequence>

      <Sequence from={at(SCENES.arab)} durationInFrames={SCENES.arab}>
        <Scene duration={SCENES.arab}>
          <Label>Teks Arab</Label>
          <div
            style={{
              fontFamily: ARABIC_FONT,
              direction: 'rtl',
              fontSize: fitSize(h.arab, 78, 54, 0.22, 120),
              lineHeight: 1.9,
            }}
          >
            {h.arab}
          </div>
        </Scene>
      </Sequence>

      <Sequence from={at(SCENES.terjemah)} durationInFrames={SCENES.terjemah}>
        <Scene duration={SCENES.terjemah}>
          <Label>Terjemah</Label>
          <div
            style={{
              fontFamily: TEXT_FONT,
              fontSize: fitSize(h.terjemah_id, 60, 44, 0.12, 150),
              lineHeight: 1.45,
            }}
          >
            {h.terjemah_id}
          </div>
        </Scene>
      </Sequence>

      <Sequence from={at(SCENES.makna)} durationInFrames={SCENES.makna}>
        <Scene duration={SCENES.makna}>
          <Label>Makna Singkat</Label>
          <div
            style={{
              fontFamily: TEXT_FONT,
              fontWeight: 600,
              fontSize: 62,
              lineHeight: 1.4,
              background: '#ffffff10',
              border: `2px solid ${GOLD}66`,
              borderRadius: 32,
              padding: '56px 48px',
            }}
          >
            {h.makna}
          </div>
        </Scene>
      </Sequence>

      <Sequence from={at(SCENES.penutup)} durationInFrames={SCENES.penutup}>
        <Scene duration={SCENES.penutup + 12 /* tidak fade-out di akhir */}>
          <div style={{fontFamily: ARABIC_FONT, fontSize: 110, color: GOLD, direction: 'rtl'}}>رياض الصالحين</div>
          <div style={{fontFamily: TEXT_FONT, fontWeight: 800, fontSize: 80, marginTop: 10}}>Riyadus Shalihin</div>
          <div style={{width: 160, height: 3, background: GOLD, margin: '50px auto'}} />
          <div style={{fontFamily: TEXT_FONT, fontSize: 40, opacity: 0.8}}>Diriwayatkan oleh</div>
          <div style={{fontFamily: TEXT_FONT, fontWeight: 600, fontSize: 54, marginTop: 14}}>{h.perawi}</div>
          <div style={{fontFamily: TEXT_FONT, fontSize: 38, marginTop: 18, opacity: 0.75}}>{h.sumber}</div>
        </Scene>
      </Sequence>

      <ProgressBar />
    </AbsoluteFill>
  );
};
