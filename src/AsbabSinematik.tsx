import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, random, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {DaunDepan, Kamera, KameraKonteks, SinarMatahari} from './kamera';
import {FILTER_HALUS, GradasiHangat, kemajuanSapu, Sapu, SAPU_AWAL} from './transisi';
import shots089p3 from './data/sinematik/2-089-3.json';
import shots097p2 from './data/sinematik/2-097-2.json';
import shots097p3 from './data/sinematik/2-097-3.json';

// Gaya sinematik (uji coba): gambar/klip 3D tokoh tanpa wajah, kamera selalu bergerak,
// partikel cahaya. Teks, kartu dan badge tetap dari AsbabKisah (sama dengan video lama).

const FPS = 30;

type Shot = {
  src: string; mulai: number; selesai: number;
  gerak?: 'dorong' | 'tarik' | 'kiri' | 'kanan' | 'naik' | 'turun';
  titik?: string; kenangan?: boolean; efek?: ('debu' | 'kilau' | 'bintang' | 'api')[];
  videoMulai?: number; laju?: number;
};

const SHOTS: Record<string, Shot[]> = {
  '2-089-3': shots089p3.shots as Shot[],
  '2-097-2': shots097p2.shots as Shot[],
  '2-097-3': shots097p3.shots as Shot[],
};

/* ---------- Kamera ---------- */

const LEBUR = 9; // bingkai transisi antar-shot

const Kamera: React.FC<{shot: Shot; durasi: number}> = ({shot, durasi}) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [0, durasi], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});
  const g = shot.gerak ?? 'dorong';
  let s = 1.08, x = 0, y = 0, r = 0;
  if (g === 'dorong') { s = 1.04 + 0.2 * t; r = -0.6 + 1.2 * t; }
  if (g === 'tarik') { s = 1.26 - 0.2 * t; }
  if (g === 'kiri') { s = 1.16; x = 40 - 80 * t; r = 0.5 - t; }
  if (g === 'kanan') { s = 1.16; x = -40 + 80 * t; r = -0.5 + t; }
  if (g === 'naik') { s = 1.14; y = 50 - 100 * t; }
  if (g === 'turun') { s = 1.14; y = -50 + 100 * t; }
  // sedikit goyang tangan kamera
  x += 4 * Math.sin(f / 23); y += 3 * Math.sin(f / 31 + 1);
  // hentakan kecil saat shot masuk
  const masuk = interpolate(f, [0, LEBUR + 4], [1.07, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const isVideo = shot.src.endsWith('.mp4');
  const gaya: React.CSSProperties = {
    position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
    transform: `translate(${x}px, ${y}px) scale(${s * masuk}) rotate(${r}deg)`, transformOrigin: shot.titik ?? '50% 50%',
    filter: shot.kenangan ? 'sepia(0.55) saturate(0.8) contrast(1.05)' : undefined,
  };
  return isVideo ? (
    <OffthreadVideo src={staticFile(shot.src)} muted startFrom={Math.round((shot.videoMulai ?? 0) * FPS)} playbackRate={shot.laju ?? 1} style={gaya} />
  ) : (
    <Img src={staticFile(shot.src)} style={gaya} />
  );
};

/* ---------- Efek ---------- */

const Partikel: React.FC<{jenis: 'debu' | 'kilau' | 'bintang' | 'api'; durasi: number}> = ({jenis, durasi}) => {
  const f = useCurrentFrame();
  const n = jenis === 'bintang' ? 50 : jenis === 'kilau' ? 45 : 32;
  return (
    <AbsoluteFill style={{mixBlendMode: 'screen', pointerEvents: 'none'}}>
      {Array.from({length: n}).map((_, i) => {
        const rx = random(`${jenis}x${i}`), ry = random(`${jenis}y${i}`), rs = random(`${jenis}s${i}`);
        const kec = jenis === 'kilau' ? 2.2 + rs * 2 : jenis === 'api' ? -(1.5 + rs * 2) : 0.4 + rs * 0.8;
        let x = rx * 1080 + 30 * Math.sin(f / (25 + rs * 30) + i);
        let y = ((ry * 1920 + f * kec) % 2100 + 2100) % 2100 - 90;
        if (jenis === 'bintang') { y = ry * 900; x = rx * 1080; }
        const uk = jenis === 'bintang' ? 2 + rs * 3 : 3 + rs * 7;
        const kedip = jenis === 'bintang' ? 0.3 + 0.7 * Math.abs(Math.sin(f / (8 + rs * 14) + i)) : 0.5 + 0.5 * Math.sin(f / 9 + i);
        const warna = jenis === 'api' ? '#FFB45A' : jenis === 'bintang' ? '#FFFFFF' : '#FFE6A0';
        const muncul = interpolate(f, [0, 12, durasi - 6, durasi], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <div key={i} style={{
            position: 'absolute', left: x, top: y, width: uk, height: uk, borderRadius: '50%', background: warna,
            boxShadow: `0 0 ${uk * 3}px ${uk}px ${warna}AA`, opacity: kedip * muncul * (jenis === 'debu' ? 0.55 : 0.85),
          }} />
        );
      })}
    </AbsoluteFill>
  );
};

// Kilatan cahaya hangat yang menyapu layar (light leak)
const Bocor: React.FC<{durasi: number; kenangan?: boolean}> = ({durasi, kenangan}) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, durasi], [-300, 900]);
  return (
    <AbsoluteFill style={{mixBlendMode: 'screen', pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: x, top: -200, width: 700, height: 2400, transform: 'rotate(18deg)',
        background: 'radial-gradient(closest-side, rgba(255,190,110,0.22), rgba(255,160,80,0))'}} />
      {kenangan ? <div style={{position: 'absolute', inset: 0, background: `rgba(255,220,170,${0.05 + 0.04 * Math.sin(f * 1.7)})`}} /> : null}
    </AbsoluteFill>
  );
};

const ShotLayar: React.FC<{shot: Shot; durasi: number}> = ({shot, durasi}) => {
  const f = useCurrentFrame();
  const op = interpolate(f, [0, LEBUR], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{opacity: op, overflow: 'hidden'}}>
      <Kamera shot={shot} durasi={durasi} />
      <Bocor durasi={durasi} kenangan={shot.kenangan} />
      {(shot.efek ?? []).map((e) => <Partikel key={e} jenis={e} durasi={durasi} />)}
      {/* vinyet sinematik */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};

/* ---------- Lapisan gambar sinematik (dipakai AsbabKisah sebagai pengganti latar) ---------- */

export const adaSinematik = (kisah: string, part: number) => !!SHOTS[`${kisah}-${part}`];

export const LapisanSinematik: React.FC<{kisah: string; part: number; durasi: number}> = ({kisah, part, durasi}) => {
  const shots = SHOTS[`${kisah}-${part}`];
  return (
    <AbsoluteFill style={{background: 'black'}}>
      {shots.map((s, i) => {
        const dari = Math.round(s.mulai * FPS);
        const sampai = Math.round((shots[i + 1]?.mulai ?? durasi) * FPS) + LEBUR;
        return (
          <Sequence key={i} from={dari} durationInFrames={sampai - dari}>
            <ShotLayar shot={s} durasi={sampai - dari} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------- Sentuhan sinematik untuk latar lukis (tanpa kredit) ---------- */

// Kisah yang latar lukisnya diberi gerak kamera, partikel, sapuan cahaya & vinyet.
const SENTUHAN = new Set<string>(['2-104', '2-113', '2-115', '2-125', '2-135', '2-142', '2-158', '2-187', '2-187-lama']);
export const pakaiSentuhan = (kisah: string) => SENTUHAN.has(kisah);

const efekLatar = (latar = ''): ('debu' | 'kilau' | 'bintang' | 'api')[] => {
  if (latar.startsWith('lukis3d:')) return /malam|bintang|itikaf|sahur/.test(latar) ? ['kilau', 'bintang'] : ['kilau', 'debu'];
  if (/malam|bintang|kemah/.test(latar)) return ['bintang', 'debu'];
  if (/wahyu|cahaya|nabi/.test(latar)) return ['kilau', 'debu'];
  return ['debu'];
};

// asap emas berpusar pelan (gaya video rujukan): pita cahaya kabur, campur 'screen'
const AsapEmas: React.FC<{durasi: number; kunci: string}> = ({durasi, kunci}) => {
  const f = useCurrentFrame();
  const masuk = interpolate(f, [0, 20, durasi - 12, durasi], [0, 1, 1, 0.6], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{mixBlendMode: 'screen', opacity: 0.55 * masuk, pointerEvents: 'none'}}>
      {[0, 1, 2, 3, 4].map((i) => {
        const r1 = random(`asap-${kunci}-${i}`), r2 = random(`asap2-${kunci}-${i}`);
        const cx = 120 + r1 * 840 + 90 * Math.sin(f / (70 + i * 13) + i);
        const cy = 250 + r2 * 1250 - f * (0.35 + 0.15 * r1);
        const rot = (r1 * 360 + f * (i % 2 ? 0.35 : -0.3)) % 360;
        const w = 520 + 300 * r2, h = 90 + 60 * r1;
        const nyala = 0.5 + 0.5 * Math.sin(f / (40 + 9 * i) + r2 * 6);
        return (
          <div key={i} style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, borderRadius: '50%',
            transform: `rotate(${rot}deg) skewX(${20 * Math.sin(f / 50 + i)}deg)`, filter: 'blur(28px)', opacity: 0.35 + 0.4 * nyala,
            background: 'radial-gradient(ellipse at 50% 50%, rgba(255,214,130,0.85) 0%, rgba(240,170,70,0.45) 45%, rgba(200,120,40,0) 75%)'}} />
        );
      })}
    </AbsoluteFill>
  );
};

// gerak kamera satu shot (ke) pada frame f; halus = aturan kit-3d (tanpa roll/tilt/hentakan, goyang tangan sangat kecil)
const kameraShot = (latar: string | undefined, sendiri: boolean, ke: number, panjang: number, f: number, halus: boolean) => {
  const fs = f - ke * panjang;
  const r = random(`gerak-${latar}-${ke}`);
  const t = interpolate(fs, [0, panjang], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});
  // gerak kamera sinematik: zoom in, zoom out, crane dari atas / dari bawah, geser diagonal, putar pelan
  let s = 1.06, x = 0, y = 0, rx = 0, rz = 0;
  const jenis = (Math.floor(r * 7) + ke * 3) % 7; // shot berurutan selalu beda gerak
  if (jenis === 0) s = 1.02 + 0.1 * t;                                     // zoom in (dorong)
  else if (jenis === 1) s = 1.14 - 0.11 * t;                               // zoom out (tarik)
  else if (jenis === 2) { s = 1.2; y = 100 - 140 * t; rx = 4 * (1 - t); }   // dari atas: kamera turun, sudut tinggi -> sejajar
  else if (jenis === 3) { s = 1.2; y = -90 + 130 * t; rx = -4 * (1 - t); }  // dari bawah: kamera naik, sudut rendah -> sejajar
  else if (jenis === 4) { s = 1.05 + 0.07 * t; x = -34 + 68 * t; y = 24 - 40 * t; } // dorong diagonal
  else if (jenis === 5) { s = 1.12 - 0.06 * t; x = 34 - 68 * t; }           // tarik sambil geser
  else { s = 1.1 + 0.05 * t; rz = -1.2 + 2.4 * t; }                        // putar pelan + dorong
  if (halus) { rx = 0; rz = 0; } // kit-3d: tanpa tilt & roll (bikin pusing); crane cukup naik/turun
  if (sendiri) { s = 1.0; x = 0; y = 0; rx = 0; rz = 0; }
  const g = halus ? 0.35 : 1; // goyang kamera tangan
  x += g * 4 * Math.sin(f / 23); y += g * 3 * Math.sin(f / 31 + 1);
  const masuk = halus ? 1 : interpolate(f, [0, LEBUR + 4], [1.05, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  // parallax 2.5D searah gerak kamera: bagian dekat & jauh bergeser berlawanan terhadap tokoh
  const u = 2 * t - 1;
  const px = sendiri ? 0.25 * Math.sin(f / 70) : jenis === 4 ? -u : jenis === 5 ? u : jenis === 6 ? 0.5 * u : 0.25 * Math.sin(f / 70);
  const py = sendiri ? 0.2 * Math.sin(f / 90) : jenis === 0 ? 0.8 * u : jenis === 1 ? -0.8 * u : jenis === 2 ? u : jenis === 3 ? -u : 0.3 * u;
  // fokus kamera: tiap shot mulai agak tajam lalu latar jauh pelan-pelan kabur (perhatian ke tokoh)
  const kabur = interpolate(fs, [0, Math.min(panjang * 0.5, 75)], [ke === 0 ? 0.3 : 1.2, 2.4], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const kam: Kamera = {px, py, kabur, ke};
  // bingkai tiap shot: lebar -> dekat tengah -> dekat kiri/kanan (sudut berbeda)
  const BINGKAI: [number, string][] = [[1, '50% 60%'], [1.2, '50% 62%'], [1.16, '32% 62%'], [1.08, '50% 58%'], [1.16, '68% 62%']];
  const [dekat, pusat] = sendiri ? [1, '50% 50%'] : BINGKAI[ke % BINGKAI.length];
  return {kam, dekat, pusat, gaya: `perspective(1800px) translate(${x}px, ${y}px) rotateX(${rx}deg) rotate(${rz}deg) scale(${s * masuk})`, fs};
};

export const SentuhanSinematik: React.FC<{latar?: string; durasi: number; halus?: boolean; children: React.ReactNode}> = ({latar, durasi, halus = false, children}) => {
  const f = useCurrentFrame();
  // adegan dipecah jadi beberapa shot (+-5 detik): tiap shot punya sudut & gerak kamera sendiri
  // adegan 'lukis_k_*' punya kamera cerita sendiri (zoom ke benda dsb.): satu shot, hanya goyang kamera tangan
  const sendiri = (latar ?? '').startsWith('lukis_k_');
  const nShot = sendiri ? 1 : Math.max(1, Math.round(durasi / 150));
  const panjang = durasi / nShot;
  const ke = Math.min(nShot - 1, Math.floor(f / panjang));
  const lapis = (k: number) => {
    const c = kameraShot(latar, sendiri, k, panjang, f, halus);
    return (
      <KameraKonteks.Provider value={c.kam}>
        <AbsoluteFill style={{transformOrigin: c.pusat, transform: `scale(${c.dekat})`}}>
          <AbsoluteFill style={{transform: c.gaya}}>{children}</AbsoluteFill>
        </AbsoluteFill>
      </KameraKonteks.Provider>
    );
  };
  const cur = kameraShot(latar, sendiri, ke, panjang, f, halus);
  // halus: pergantian shot di dalam adegan = sapuan cahaya emas (shot baru sudah ada di bawah)
  let isi: React.ReactNode;
  if (halus) {
    const kb = Math.min(nShot - 1, Math.floor((f + SAPU_AWAL) / panjang)); // shot yang sedang/akan masuk
    const batas = kb * panjang;
    const p = kb > 0 ? kemajuanSapu(f, batas) : 1;
    isi = p < 1 ? (
      <>
        {lapis(kb)}
        <Sapu p={p}>{lapis(kb - 1)}</Sapu>
      </>
    ) : lapis(kb);
  } else {
    isi = lapis(ke);
  }
  const kilat = !halus && ke > 0 ? interpolate(cur.fs, [0, 6], [0.14, 0], {extrapolateRight: 'clamp'}) : 0;
  const tigaD = (latar ?? '').startsWith('lukis3d:');
  const luar = !tigaD && /pasar|kampung|pinggir|kebun|oasis|sumur|gang|warga|debat|datang|jalan|madinah_pagi|najran|halaman/.test(latar ?? '');
  const malam = /malam|bintang|kemah|atap/.test(latar ?? '');
  const acak = random(`daun-${latar}`);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill style={{filter: halus ? FILTER_HALUS : undefined}}>{isi}</AbsoluteFill>
      {!malam && luar ? <SinarMatahari sisi={acak < 0.5 ? 'kiri' : 'kanan'} durasi={durasi} /> : null}
      {luar && acak > 0.3 ? <DaunDepan kam={cur.kam} sisi={acak < 0.65 ? 'kiri' : 'kanan'} durasi={durasi} /> : null}
      {kilat > 0 ? <AbsoluteFill style={{backgroundColor: '#FFF4DE', opacity: kilat}} /> : null}
      {tigaD ? <AsapEmas durasi={durasi} kunci={latar ?? ''} /> : null}
      <Bocor durasi={durasi} />
      {efekLatar(latar).map((e) => <Partikel key={e} jenis={e} durasi={durasi} />)}
      {halus ? <GradasiHangat /> : null}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)'}} />
    </AbsoluteFill>
  );
};
