import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import gsap from 'gsap';
import {DrawSVGPlugin} from 'gsap/DrawSVGPlugin';
import {ARABIC_FONT, SERIF_FONT, loadFonts} from './fonts';

gsap.registerPlugin(DrawSVGPlugin);
loadFonts();

// UJI COBA (bukan untuk tayang): adegan yang sama dengan UjiHidup, tetapi geraknya
// diatur satu timeline GSAP (bingkai emas digambar, kata Arab per kata, terjemah muncul dari "topeng").
// Teks Arab dipecah PER KATA, bukan per huruf, supaya sambungan huruf tidak rusak.

const EMAS = '#F2C46D';
const KARTU = '#F7F0E1';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';

const ARAB = 'لَكَ مَا نَوَيْتَ يَا يَزِيدُ، وَلَكَ مَا أَخَذْتَ يَا مَعْنُ';
const ARTI = ['Bagimu', 'apa', 'yang', 'kamu', 'niatkan,', 'wahai', 'Yazid.', 'Dan', 'bagimu', 'apa', 'yang', 'kamu', 'ambil,', 'wahai', "Ma'n."];
const SOROT = new Set(['niatkan,', 'Yazid.', 'ambil,', "Ma'n."]);
const kata = ARAB.split(' ');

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
              position: 'absolute', left: `${t.x * 100}%`, top: y, width: t.r, height: t.r,
              borderRadius: '50%', background: EMAS, opacity: Math.max(0, kedip) * 0.7, filter: 'blur(1px)',
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const UjiGsap: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const akar = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  // Bangun timeline sekali (dalam keadaan berhenti)
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({paused: true, defaults: {ease: 'power3.out'}});

      tl.from('.lencana', {y: -30, opacity: 0, duration: 0.5}, 0.13);
      tl.from('.kartu', {y: 260, rotate: -3, scale: 0.92, opacity: 0, duration: 1.1, ease: 'power4.out'}, 0.4);
      tl.from('.judul', {opacity: 0, duration: 0.6}, 0.87);

      // Bingkai emas digambar mengelilingi kartu
      tl.from('.bingkai', {drawSVG: '0%', duration: 1.6, ease: 'power2.inOut'}, 0.9);

      // Kata Arab satu per satu (kanan ke kiri), lalu berpendar sebentar
      tl.from('.ar', {
        y: 34, opacity: 0, scale: 0.9, filter: 'blur(10px)', duration: 0.7, stagger: 0.367,
      }, 1.33);
      tl.fromTo('.ar',
        {textShadow: '0 0 0px rgba(242,196,109,0)'},
        {textShadow: '0 0 30px rgba(242,196,109,0.9)', duration: 0.25, stagger: 0.367, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false},
        1.4,
      );

      // Garis emas + nomor hadis
      tl.from('.garis', {scaleX: 0, duration: 0.8, transformOrigin: '50% 50%', ease: 'power3.inOut'}, 6.1);
      tl.from('.sumber', {opacity: 0, duration: 0.5}, 6.5);

      // Terjemah: tiap kata naik dari balik "topeng", kata sorot berkilau emas
      tl.from('.arti-isi', {yPercent: 110, duration: 0.55, stagger: 0.1667, ease: 'power3.out'}, 6.5);
      tl.to('.sorot', {color: EMAS, duration: 0.4, stagger: 0.25, ease: 'sine.inOut'}, 8.2);

      tlRef.current = tl;
    }, akar);
    return () => {
      ctx.revert();
      tlRef.current = null;
    };
  }, []);

  // Setiap frame: geser timeline ke detik yang tepat
  useLayoutEffect(() => {
    tlRef.current?.seek(frame / fps, false);
  }, [frame, fps]);

  const napas = interpolate(Math.sin(frame / 45), [-1, 1], [0, 1]);
  const redup = interpolate(frame, [270, 299], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const melayang = Math.sin(frame / 38) * 6;

  return (
    <AbsoluteFill ref={akar} style={{background: `linear-gradient(${170 + napas * 14}deg, #3a2a1d 0%, #231710 60%, #1a100a 100%)`}}>
      <Debu />

      <div
        className="lencana"
        style={{
          position: 'absolute', left: 60, top: 110, padding: '14px 30px', borderRadius: 999,
          background: '#1a1a22', color: '#fff', fontFamily: SERIF_FONT, fontSize: 34, fontWeight: 700, letterSpacing: 1,
        }}
      >
        HR. Bukhari
      </div>

      <div
        className="kartu"
        style={{
          position: 'absolute', left: 60, right: 60, top: 330 + melayang, minHeight: 640, borderRadius: 36,
          background: KARTU, boxShadow: '0 30px 80px rgba(0,0,0,0.55)', padding: '56px 48px 44px',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
        }}
      >
        {/* Bingkai emas tipis di dalam kartu (digambar GSAP) */}
        <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}} viewBox="0 0 960 700" preserveAspectRatio="none">
          <rect className="bingkai" x="16" y="16" width="928" height="668" rx="26" fill="none" stroke={EMAS} strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </svg>

        <div className="judul" style={{fontFamily: SERIF_FONT, fontSize: 30, fontWeight: 700, letterSpacing: 4, color: COKLAT}}>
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
          {kata.map((k, i) => (
            <span key={i} className="ar" style={{display: 'inline-block', color: HIJAU}}>
              {k}
            </span>
          ))}
        </div>

        <div className="garis" style={{width: 420, height: 3, background: EMAS, borderRadius: 3, marginTop: 34}} />
        <div className="sumber" style={{marginTop: 22, fontFamily: SERIF_FONT, fontSize: 28, color: COKLAT, opacity: 0.85}}>
          HR. Bukhari · sabda Rasulullah ﷺ
        </div>
      </div>

      <div
        style={{
          position: 'absolute', left: 90, right: 90, top: 1240, display: 'flex', flexWrap: 'wrap',
          justifyContent: 'center', gap: '6px 16px', fontFamily: SERIF_FONT, fontSize: 58, fontWeight: 700,
          lineHeight: 1.35, color: '#FBF3E2', textShadow: '0 4px 18px rgba(0,0,0,0.6)',
        }}
      >
        {ARTI.map((k, i) => (
          <span key={i} style={{display: 'inline-block', overflow: 'hidden', paddingBottom: 8}}>
            <span className={`arti-isi${SOROT.has(k) ? ' sorot' : ''}`} style={{display: 'inline-block'}}>
              {k}
            </span>
          </span>
        ))}
      </div>

      <AbsoluteFill style={{background: '#1a100a', opacity: 1 - redup}} />
    </AbsoluteFill>
  );
};
