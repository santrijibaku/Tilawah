import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import data from './panjang-riyadus.json';
import hadist from './hadist.json';
import {ARABIC_FONT, loadFonts, SERIF_FONT} from './fonts';
import {alfa, Latar, pecah} from './HadistShorts';

loadFonts();

// Video panjang Riyadhus Shalihin 16:9. Isi & waktu: src/panjang-riyadus.json (scripts/buat_panjang_riyadus.py).
// Ilustrasi sama dengan video pendek (kanvas 1080x1920), diperbesar & dipotong menjadi 16:9.

const FPS = 30;
const s = (d: number) => Math.round(d * FPS);
export const DURASI_RIYADUS_PANJANG = s(data.durasi);
const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';
const SOROT = '#B5791C';

type Teks = {isi: string; arab: boolean; mulai: number; selesai: number; lama: number};
type Adegan = {
  jenis: string; mulai: number; selesai: number; latar: string[]; mulai_latar?: number[]; teks?: Teks[]; arab?: string; kata?: number[]; akhir_arab?: number;
  perawi?: string; sumber?: string; bab?: string; nomor?: number; mode?: string; isi?: string; label?: string; ke?: number; dari?: number; poin?: string[];
};
const adegan = data.adegan as unknown as Adegan[];
const nomorKitab = adegan.find((a) => a.jenis === 'judul')!.nomor;

const SKALA = 1920 / 1080;
const ATAS = 830; // baris kanvas asli yang menjadi tepi atas layar 16:9
const Pemandangan: React.FC<{latar: string; durasi: number; gelap: number}> = ({latar, durasi, gelap}) => (
  <AbsoluteFill style={{overflow: 'hidden'}}>
    <div style={{position: 'absolute', width: 1080, height: 1920, transformOrigin: '0 0', left: -58, top: -32, transform: `scale(${SKALA * 1.06}) translateY(${-ATAS}px)`}}>
      <Latar latar={latar} durasi={durasi} />
    </div>
    <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(18,13,9,${gelap}) 0%, rgba(18,13,9,${gelap * 0.7}) 45%, rgba(18,13,9,${Math.min(0.85, gelap + 0.4)}) 100%)`}} />
  </AbsoluteFill>
);

const LatarAdegan: React.FC<{a: Adegan}> = ({a}) => {
  const gelap = a.jenis === 'pembuka' || a.jenis === 'ilustrasi' ? 0.12 : 0.45;
  const mulai = a.mulai_latar ?? [a.mulai];
  return (
    <>
      {a.latar.map((l, i) => {
        const x = s(mulai[i]) - s(a.mulai);
        const y = (i + 1 < mulai.length ? s(mulai[i + 1]) : s(a.selesai)) - s(a.mulai);
        return y > x ? <Sequence key={i} from={x} durationInFrames={y - x}><Pemandangan latar={l} durasi={y - x} gelap={gelap} /></Sequence> : null;
      })}
    </>
  );
};

const useMasuk = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (tunda: number): React.CSSProperties => {
    const m = spring({frame: f - tunda, fps, config: {damping: 16}});
    return {opacity: m, transform: `translateY(${(1 - m) * 32}px)`};
  };
};

const Kalimat: React.FC<{q: Teks; besar: number}> = ({q, besar}) => {
  const f = useCurrentFrame();
  const lama = s(q.selesai) - s(q.mulai);
  const kata = pecah(q.isi);
  const keluar = interpolate(f, [lama - 7, lama], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: besar, lineHeight: 1.35, textAlign: 'center', opacity: keluar}}>
      {kata.map((k, i) => {
        const w = (i / kata.length) * s(q.lama) * 0.92;
        const o = interpolate(f, [w, w + 6], [0.35, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <span key={i} style={{display: 'inline-block', marginRight: '0.25em', textShadow: `0 3px 18px rgba(0,0,0,${0.85 * o}), 0 1px 3px rgba(0,0,0,${0.9 * o})`}}>
            {k.map((p, j) => <span key={j} style={{color: alfa(p.emas ? EMAS : KRIM, o)}}>{p.teks}</span>)}
          </span>
        );
      })}
    </div>
  );
};

const Kartu: React.FC<{label?: string; children: React.ReactNode; style?: React.CSSProperties}> = ({label, children, style}) => (
  <div style={{background: '#FBF5E6', borderRadius: 32, boxShadow: '0 24px 60px #00000066', padding: '36px 64px 44px', textAlign: 'center', fontFamily: SERIF_FONT, ...style}}>
    {label && <div style={{fontWeight: 700, fontSize: 27, letterSpacing: 3, color: COKLAT, marginBottom: 14}}>{label}</div>}
    {children}
  </div>
);

const IsiAdegan: React.FC<{a: Adegan}> = ({a}) => {
  const f = useCurrentFrame();
  const t = a.mulai + f / FPS;
  const m = useMasuk();
  const lama = s(a.selesai) - s(a.mulai);
  const kalimat = (besar: number) => a.teks!.filter((q) => !q.arab).map((q, i) => (
    <Sequence key={i} from={s(q.mulai) - s(a.mulai)} durationInFrames={s(q.selesai) - s(q.mulai)} layout="none"><Kalimat q={q} besar={besar} /></Sequence>
  ));
  const tengah: React.CSSProperties = {position: 'absolute', left: 150, right: 150, top: 110, height: 860, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: KRIM, fontFamily: SERIF_FONT, textAlign: 'center'};

  switch (a.jenis) {
    case 'pembuka':
    case 'ilustrasi':
      return <div style={{...tengah, justifyContent: 'flex-end'}}>{kalimat(72)}</div>;
    case 'judul':
      return (
        <div style={tengah}>
          <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 96, color: EMAS, direction: 'rtl', lineHeight: 1.4, ...m(0)}}>رِيَاضُ الصَّالِحِينَ</div>
          <div style={{fontWeight: 700, fontSize: 88, marginTop: 6, textShadow: '0 4px 24px #000000AA', ...m(6)}}>Hadist No. {a.nomor}</div>
          <div style={{fontSize: 44, marginTop: 14, ...m(11)}}>{a.bab}</div>
          <div style={{fontSize: 36, marginTop: 34, lineHeight: 1.5, ...m(16)}}>{a.perawi}<br />{a.sumber}</div>
        </div>
      );
    case 'sabda': {
      const kata = a.arab!.split(/\s+/);
      return (
        <div style={{...tengah, justifyContent: 'space-between'}}>
          <Kartu label="SABDA RASULULLAH ﷺ" style={{width: '100%', boxSizing: 'border-box', ...m(0)}}>
            <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 72, lineHeight: 1.75, direction: 'rtl'}}>
              {kata.map((w, i) => {
                const sudah = t >= a.kata![i];
                const akhir = i + 1 < kata.length ? a.kata![i + 1] : a.akhir_arab!;
                return <span key={i} style={{color: sudah && t < akhir ? SOROT : alfa(HIJAU, sudah ? 1 : 0.35)}}>{w}{' '}</span>;
              })}
            </div>
          </Kartu>
          <div style={{height: 260, display: 'flex', alignItems: 'center'}}>{kalimat(62)}</div>
        </div>
      );
    }
    case 'lengkap': {
      const arab = a.mode === 'arab';
      return (
        <div style={tengah}>
          <Kartu label={`TEKS HADIST ${a.ke}/${a.dari} · ${a.label}${arab ? '' : ' · TERJEMAH'}`} style={{width: '100%', boxSizing: 'border-box', ...m(0)}}>
            <div style={arab
              ? {fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 70, lineHeight: 1.75, direction: 'rtl', color: HIJAU}
              : {fontWeight: 600, fontSize: 48, lineHeight: 1.5, color: '#3B2A1A'}}>{a.isi}</div>
            {/* batang waktu baca */}
            <div style={{height: 6, borderRadius: 3, background: '#E6D9BC', marginTop: 28}}>
              <div style={{height: '100%', borderRadius: 3, background: '#D9A63E', width: `${Math.min(100, (f / lama) * 100)}%`}} />
            </div>
          </Kartu>
        </div>
      );
    }
    case 'pelajaran': {
      const q = a.teks!.filter((x) => !x.arab);
      return (
        <div style={tengah}>
          <Kartu label="FAEDAH" style={{width: 1300, ...m(0)}}>
            {a.poin!.map((p, i) => {
              const o = spring({frame: s(t - q[i].mulai), fps: FPS, config: {damping: 14}});
              return (
                <div key={i} style={{display: 'flex', alignItems: 'center', gap: 28, background: '#F6E3B8', borderRadius: 20, padding: '24px 34px', marginTop: 20, opacity: Math.max(0, o), transform: `translateX(${(1 - o) * -40}px)`, textAlign: 'left'}}>
                  <div style={{width: 62, height: 62, borderRadius: 31, background: '#D9A63E', color: 'white', fontWeight: 700, fontSize: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>{i + 1}</div>
                  <div style={{fontWeight: 700, fontSize: 52, color: '#4A3420'}}>{p}</div>
                </div>
              );
            })}
          </Kartu>
        </div>
      );
    }
    case 'makna':
      return (
        <div style={tengah}>
          <Kartu label="RINGKASAN" style={{width: 1400, ...m(0)}}><div style={{fontWeight: 700, fontSize: 58, lineHeight: 1.45, color: '#3B2A1A'}}>{a.isi}</div></Kartu>
        </div>
      );
    default:
      return (
        <div style={{...tengah, justifyContent: 'space-evenly'}}>
          <div style={{height: 110}}>{kalimat(70)}</div>
          <Kartu label="SUMBER" style={{width: 1300, ...m(4)}}>
            <div style={{fontSize: 38, lineHeight: 1.55, color: '#3B2A1A'}}>
              Kitab Riyadhus Shalihin, Imam an-Nawawi, hadist no. {nomorKitab}<br />
              HR. Muslim dari Jabir bin 'Abdillah<br />
              HR. Al-Bukhari dari Anas bin Malik
            </div>
          </Kartu>
        </div>
      );
  }
};

const Lebur: React.FC<{lama: number; pertama: boolean; children: React.ReactNode}> = ({lama, pertama, children}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{opacity: interpolate(f, [0, 8, lama - 6, lama], [pertama ? 1 : 0, 1, 1, 0.15], {extrapolateRight: 'clamp'})}}>{children}</AbsoluteFill>;
};

export const RiyadusPanjang: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#1A140F'}}>
      {adegan.map((a, i) => {
        const lama = s(a.selesai) - s(a.mulai);
        return (
          <Sequence key={i} from={s(a.mulai)} durationInFrames={lama}>
            <Lebur lama={lama} pertama={i === 0}><LatarAdegan a={a} /><IsiAdegan a={a} /></Lebur>
          </Sequence>
        );
      })}
      <div style={{position: 'absolute', top: 40, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <div style={{background: '#5B2C3E', color: KRIM, borderRadius: 999, padding: '9px 28px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 27, letterSpacing: 2}}>RIYADHUS SHALIHIN · NO. {nomorKitab}</div>
        <Img src={staticFile(hadist.brand.logo)} style={{width: 64, height: 64, borderRadius: 32, objectFit: 'cover', border: '2px solid #FFFFFFAA'}} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, background: '#ffffff22'}}>
        <div style={{width: `${(f / DURASI_RIYADUS_PANJANG) * 100}%`, height: '100%', background: EMAS}} />
      </div>
      <Audio src={staticFile(data.rekaman)} />
    </AbsoluteFill>
  );
};
