import {CekTembus} from './CekTembus';
import {Sapu, Tangga3D, TembokRendah3D, Kisi3D, Sebar, PasirTerbang, BerkasCahaya} from './Detail3D';
import {AirMancur3D, Bangku3D, Guci3D, Kambing3D, Kantong3D, Keranjang3D, Lentera3D, Palem3D, Tenda3D} from './Objek3D';
import {useHDRI, usePramuatPH} from './PolyHaven';
import React, {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, DepthOfField, SMAA} from '@react-three/postprocessing';
import {getInputProps} from 'remotion';
// mode render: 'c' (bawaan) = penghalus tepi SMAA + kabur lensa setengah resolusi, ±37% lebih cepat, SSIM 0,99 vs 'a';
// 'a' = mutu lama (MSAA 4, kabur resolusi penuh). Pakai --props='{"mode":"a"}' bila perlu.
const MODE = ((getInputProps() as {mode?: string}).mode ?? 'c');
import * as THREE from 'three';
import {Akun, Subtitle, clamp, ez} from './UjiKarakter';
import {Lantai, Manusia, Masjid3D, Ruang3D, Rumah3D, V3, ease, isyaratKepala, mix, mixV, sm} from './Dunia3D';

// UJI 3D — hadist 40 (teks dan suara lama). Tokoh 3D berkerangka, kamera sinematik yang tenang (tanpa zoom ekstrem), transisi balik halaman kitab.

// goyang tangan halus: gabungan gelombang pelan (periode 2–6 detik), tanpa roll, beberapa milimeter saja
export const goyang = (f: number, kuat = 1): {p: V3; l: V3} => {
  const n = (a: number, b: number, c: number) => Math.sin(f / a + c) * 0.6 + Math.sin(f / b + c * 1.7) * 0.4;
  return {
    p: [n(53, 31, 0.3) * 0.012 * kuat, n(67, 41, 1.1) * 0.008 * kuat, n(71, 37, 2.3) * 0.006 * kuat],
    l: [n(47, 29, 3.1) * 0.01 * kuat, n(59, 33, 0.7) * 0.007 * kuat, 0],
  };
};

export const Cam: React.FC<{pos: V3; look: V3; fov: number; tangan?: number}> = ({pos: pos0, look: look0, fov, tangan = 1}) => {
  const {camera, scene, gl} = useThree();
  const g = goyang(useCurrentFrame(), tangan);
  const pos: V3 = [pos0[0] + g.p[0], pos0[1] + g.p[1], pos0[2] + g.p[2]];
  const look: V3 = [look0[0] + g.l[0], look0[1] + g.l[1], look0[2] + g.l[2]];
  // pencahayaan lingkungan (IBL): logam, kaca, dan air memantulkan sekitar
  const hdr = useHDRI('goegap');
  const env = useMemo(() => (hdr ? new THREE.PMREMGenerator(gl).fromEquirectangular(hdr).texture : null), [gl, hdr]);
  useLayoutEffect(() => {
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    camera.position.set(...pos);
    camera.lookAt(...look);
    const c = camera as THREE.PerspectiveCamera;
    c.fov = fov;
    c.near = 0.1;
    c.far = 300;
    c.updateProjectionMatrix();
  });
  return null;
};

export const angLerp = (a: number, b: number, t: number) => {
  const d = ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return a + d * t;
};
export const lw = (x: number, z: number, rot: number, l: V3): V3 => [x + l[0] * Math.cos(rot) + l[2] * Math.sin(rot), l[1], z - l[0] * Math.sin(rot) + l[2] * Math.cos(rot)];

export const buatJalur = (pts: [number, number][]) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const len = c.getLength();
  return {
    len,
    at: (d: number) => {
      const u = Math.min(1, Math.max(0, d / len));
      const p = c.getPointAt(u);
      const t = c.getTangentAt(Math.min(0.995, Math.max(0.005, u)));
      return {x: p.x, z: p.z, rot: Math.atan2(t.x, t.z)};
    },
  };
};

export const SapuL: React.FC<{a: number; b: number; children: React.ReactNode}> = ({a, b, children}) => <Sapu a={a} b={b} f={useCurrentFrame()}>{children}</Sapu>;

export const STEP = 0.52;
const PTUKAR: V3 = [-0.5, 1.12, 0.0];
const P2: V3 = [0.25, 1.12, 0.2];

export const jY1 = buatJalur([[-2.6, -1.2], [-1.7, -0.6], [-0.9, -0.1]]);
export const jY2 = buatJalur([[-0.9, -0.1], [-2.5, 0.8], [-5.2, 0.9]]);
export const jM = buatJalur([[0.65, 0.05], [-1.8, 1.7], [-3.8, 1.5], [-5.2, 0.9]]);
export const jM0 = buatJalur([[2.8, 0.3], [1.7, 0.15], [0.65, 0.05]]);
// jamaah latar menuju masjid: lewat lajur kosong (antara tiang tenda dan kolam, atau di kanan kolam), lalu celah tembok rendah
export const JAMAAH = [
  {jalur: buatJalur([[-8, -3.6], [-3.0, -6.0], [0.5, -6.2], [0.55, -9.6], [1.2, -12.2]]), v: 0.032, tunda: 0},
  {jalur: buatJalur([[-5, -5.6], [-1.6, -5.8], [0.55, -6.4], [0.6, -9.6], [1.5, -12.2]]), v: 0.032, tunda: 60},
  {jalur: buatJalur([[-2, -2.6], [0.4, -4.0], [0.55, -6.4], [0.6, -9.6], [1.8, -12.2]]), v: 0.03, tunda: 150},
  {jalur: buatJalur([[2.8, -1.4], [3.0, -3.0], [3.9, -4.4], [4.45, -6.4], [4.4, -9.6], [3.0, -12.2]]), v: 0.032, tunda: 0},
  {jalur: buatJalur([[7, -6.0], [5.2, -6.6], [4.5, -7.6], [4.45, -9.6], [2.7, -12.2]]), v: 0.03, tunda: 150},
];
export const jT1 = buatJalur([[-6, -6.5], [-2.5, -6.1], [0.5, -6.6], [0.6, -9.6], [2.2, -12.4]]);
export const jT2 = buatJalur([[7, -8.5], [-5, -8.2]]);

// gerak berjalan dengan percepatan dan perlambatan: langkah kaki mengikuti jarak, sehingga kaki tidak meluncur
export const gerak = (t: number, t0: number, len: number, v: number, R = 10) => {
  const T = len / v + R;
  const u = t - t0;
  if (u <= 0) return {d: 0, j: 0, T};
  if (u >= T) return {d: len, j: 0, T};
  if (u < R) return {d: (0.5 * v * u * u) / R, j: u / R, T};
  if (u > T - R) {
    const w = T - u;
    return {d: len - (0.5 * v * w * w) / R, j: w / R, T};
  }
  return {d: v * (u - R / 2), j: 1, T};
};
const angDiff = (a: number, b: number) => ((((a - b + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
const hd = (x: number, z: number, r: number, tx: number, tz: number) => Math.max(-1.1, Math.min(1.1, angDiff(Math.atan2(tx - x, tz - z), r)));
export const eS = (tg: number, a: number, b: number) => ease(sm(tg, a, b));

export const DuniaLuar: React.FC<{tg: number; jamaah?: boolean; bayangLebar?: number; kisah?: boolean; lapang?: boolean; palem?: boolean; children?: React.ReactNode}> = ({tg, jamaah = true, bayangLebar = 14, kisah = true, lapang = false, palem = true, children}) => {
  const f = tg;
  // ---- Yazid (ayah): datang, menyerahkan kantong, pulang
  const gA = gerak(tg, -12, jY1.len, 0.047);
  const gB = gerak(tg, 98, jY2.len, 0.045);
  const rotPergiY = jY2.at(0).rot;
  let yx: number, yz: number, yr: number, yJalan: number, yFase: number;
  if (tg < 98) {
    const p = jY1.at(gA.d);
    yx = p.x;
    yz = p.z;
    yr = tg < 82 ? angLerp(p.rot, Math.PI / 2, eS(tg, 28, 44)) : angLerp(Math.PI / 2, rotPergiY, eS(tg, 82, 108));
    yJalan = gA.j;
    yFase = (Math.PI * gA.d) / STEP;
  } else {
    const p = jY2.at(gB.d);
    yx = p.x;
    yz = p.z;
    yr = tg < 108 ? angLerp(Math.PI / 2, rotPergiY, eS(tg, 82, 108)) : p.rot;
    yJalan = gB.j;
    yFase = (Math.PI * (jY1.len + gB.d)) / STEP;
  }
  const yDalam = tg > 98 + gB.T - 3;
  const restY = lw(yx, yz, yr, [-0.16, 0.86, 0.06]);
  let tanganY: V3 | null = null;
  if (tg >= 50 && tg < 68) tanganY = mixV(restY, PTUKAR, eS(tg, 50, 68));
  else if (tg >= 68 && tg < 78) tanganY = PTUKAR;
  else if (tg >= 78 && tg < 94) tanganY = mixV(PTUKAR, restY, eS(tg, 78, 94));
  const kepalaY = tg < 76 ? 0 : Math.max(-1, Math.min(1, angDiff(rotPergiY, yr) * eS(tg, 76, 96)));
  const tundukY = 0.06 * (eS(tg, 48, 64) - eS(tg, 80, 94));

  // ---- laki-laki di masjid (L): menerima titipan lalu menyerahkan kepada Ma'n
  const lx = -0.15, lz = 0;
  const lr = angLerp(-Math.PI / 2, Math.PI / 2, eS(tg, 112, 152));
  const restL = lw(lx, lz, lr, [-0.16, 0.86, 0.06]);
  const holdL = lw(lx, lz, lr, [-0.12, 1.0, 0.26]);
  let tanganL: V3 | null = null;
  if (tg >= 58 && tg < 72) tanganL = mixV(restL, PTUKAR, eS(tg, 58, 72));
  else if (tg >= 72 && tg < 92) {
    const t = eS(tg, 72, 92);
    tanganL = [mix(PTUKAR[0], holdL[0], t), mix(PTUKAR[1], holdL[1], t) + Math.sin(t * Math.PI) * 0.05, mix(PTUKAR[2], holdL[2], t)];
  } else if (tg >= 92 && tg < 144) tanganL = holdL;
  else if (tg >= 144 && tg < 158) tanganL = mixV(holdL, P2, eS(tg, 144, 158));
  else if (tg >= 158 && tg < 172) tanganL = P2;
  else if (tg >= 172 && tg < 186) tanganL = mixV(P2, restL, eS(tg, 172, 186));

  // ---- Ma'n (anak): datang, menerima kantong, membawanya pulang
  const gC = gerak(tg, 96, jM0.len, 0.05);
  const gD = gerak(tg, 190, jM.len, 0.06);
  const rotPergiM = jM.at(0).rot;
  let mx: number, mz: number, mr: number, mJalan: number, mFase: number;
  if (tg < 190) {
    const p = jM0.at(gC.d);
    mx = p.x;
    mz = p.z;
    mr = tg < 180 ? angLerp(p.rot, -Math.PI / 2, ease(sm(gC.d, jM0.len * 0.7, jM0.len))) : angLerp(-Math.PI / 2, rotPergiM, eS(tg, 180, 200));
    mJalan = gC.j;
    mFase = (Math.PI * gC.d) / STEP;
  } else {
    const p = jM.at(gD.d);
    mx = p.x;
    mz = p.z;
    mr = tg < 200 ? angLerp(-Math.PI / 2, rotPergiM, eS(tg, 180, 200)) : p.rot;
    mJalan = gD.j;
    mFase = (Math.PI * (jM0.len + gD.d)) / STEP;
  }
  const mDalam = tg > 190 + gD.T - 3;
  const mTampak = tg >= 94 && !mDalam;
  const restM = lw(mx, mz, mr, [0.16, 0.86, 0.06]);
  const restMk = lw(mx, mz, mr, [-0.16, 0.86, 0.06]);
  const dadaKiri = lw(mx, mz, mr, [0.1, 1.1, 0.27]);
  const dadaKanan = lw(mx, mz, mr, [-0.1, 1.1, 0.27]);
  const dadaTengah = lw(mx, mz, mr, [0, 1.07, 0.31]);
  let tKiriM: V3 | null = null;
  let tKananM: V3 | null = null;
  if (tg >= 156 && tg < 168) tKiriM = mixV(restM, P2, eS(tg, 156, 168));
  else if (tg >= 168 && tg < 184) {
    const e = eS(tg, 168, 184);
    tKiriM = mixV(P2, dadaKiri, e);
    tKananM = mixV(restMk, dadaKanan, e);
  } else if (tg >= 184) {
    tKiriM = dadaKiri;
    tKananM = dadaKanan;
  }
  const tundukM = 0.1 * (eS(tg, 166, 184) - eS(tg, 196, 214));

  // ---- kantong dinar mengikuti tangan yang memegangnya
  let bag: V3;
  if (tg < 72) bag = tanganY ?? restY;
  else if (tg < 168) bag = tanganL ?? holdL;
  else if (tg < 184) bag = mixV(P2, dadaTengah, eS(tg, 168, 184));
  else bag = dadaTengah;
  const bagTampak = !(mDalam && tg > 200);

  // arah pandang L: Yazid, lalu Ma'n
  const kepalaL = mix(hd(lx, lz, lr, yx, yz), hd(lx, lz, lr, mx, mz), eS(tg, 112, 134));
  const tundukL = 0.05 * (eS(tg, 56, 70) - eS(tg, 86, 100));

  // ---- latar bergerak
  const t1 = jT1.at(tg * 0.04);
  const t2 = jT2.at(tg * 0.038);
  const walkers = jamaah
    ? JAMAAH.map((j, k) => {
        const d = Math.max(0, (tg - j.tunda) * j.v);
        return {k, p: j.jalur.at(d), d, len: j.jalur.len};
      })
    : [];

  return (
    <>
      <color attach="background" args={['#F3DEB8']} />
      <fog attach="fog" args={['#F3DEB8', 28, 90]} />
      <hemisphereLight args={['#CFE0F0', '#E2C595', 1.5]} />
      <directionalLight
        position={[8, 11, 7]}
        intensity={3.1}
        color="#FFE0AE"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-bayangLebar}
        shadow-camera-right={bayangLebar}
        shadow-camera-top={bayangLebar}
        shadow-camera-bottom={-bayangLebar}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
      />
      <Lantai ukuran={120} />
      <group position={[-6, 0, -13]}>
        <Masjid3D />
      </group>
      <group position={[-6.7, 0, -1]}>
        <Rumah3D />
      </group>
      {/* palem bisa disembunyikan untuk gambar isometris dari atas (daunnya menutupi jalan) */}
      {palem && <>
      <Palem3D p={[-3.8, 0, -4.5]} f={f} seed={1} s={1.05} />
      <Palem3D p={[5.2, 0, -3.5]} f={f} seed={2} s={1.2} />
      <Palem3D p={[4.5, 0, 4.5]} f={f} seed={3} s={1.1} />
      <Palem3D p={[-4.5, 0, 5.2]} f={f} seed={4} s={0.95} />
      <Palem3D p={[10, 0, -9]} f={f} seed={5} s={1.2} />
      </>}
      <Lentera3D p={[-2.6, 0, -2.6]} f={f} />
      <Lentera3D p={[3.4, 0, -5.2]} f={f} />
      {!lapang && <AirMancur3D p={[2.4, 0, -6.4]} f={f} />}
      <Kambing3D p={[-5.6 + Math.sin(f / 55) * 0.4, 0, 4.4]} rotY={0.9} f={f} seed={1} />
      <Kambing3D p={[-3.9, 0, 5.2 + Math.sin(f / 61) * 0.3]} rotY={-0.4} f={f} seed={2} warna="#7A5A3E" belang="#2E241D" />
      <Kambing3D p={[-6.9, 0, 3.6]} rotY={2.2} f={f} seed={3} warna="#3A302A" belang="#EDE3D0" />
      <Tangga3D p={[-6, 0, -12.1]} lebar={2.6} n={3} />
      <TembokRendah3D p={[-3.2, 0, -9.6]} panjang={5} />
      <TembokRendah3D p={[7.4, 0, -9.6]} panjang={4} />
      <Bangku3D p={[-2.3, 0, -3.6]} rotY={0.2} />
      <Bangku3D p={[4.2, 0, -2.4]} rotY={-0.5} />
      <Guci3D p={[-1.2, 0, -4.2]} s={1.1} />
      <Guci3D p={[-0.8, 0, -4.4]} s={0.8} warna="#8F5B38" />
      {!lapang && <Guci3D p={[3.0, 0, -7.4]} s={1.2} warna="#B27A48" />}
      <Keranjang3D p={[-3.5, 0, -2.2]} />
      {!lapang && <Keranjang3D p={[2.0, 0, -4.4]} />}
      <Tenda3D p={[-2.0, 2.5, -8.8]} w={4} d={2.4} f={f} />
      <Sebar n={60} x={[-12, 10]} z={[-9, 6]} seed={5} jenis="batu" />
      <Sebar n={45} x={[-12, 10]} z={[-9, 6]} seed={8} jenis="rumput" />
      <PasirTerbang f={f} pusat={[-1, 0, -1]} sebar={[14, 0.5, 10]} />
      <BerkasCahaya p={[3, 4, -2]} rot={[0.1, -0.5, 0.45]} w={3} h={9} opa={0.14} />
      <BerkasCahaya p={[-2, 4, -4]} rot={[0.1, -0.5, 0.45]} w={2.2} h={9} opa={0.1} />

      {kisah && <>
      {tg * 0.04 < jT1.len - 0.3 && <Manusia x={t1.x} z={t1.z} rotY={t1.rot} f={f} fase={(Math.PI * tg * 0.04) / STEP} jalan={1} gamis="#7B6A52" jenggot />}
      <Manusia x={t2.x} z={t2.z} rotY={t2.rot} f={f} fase={(Math.PI * tg * 0.038) / STEP} jalan={1} gamis="#6C7F7A" sorban={false} />
      {walkers.map((w) =>
        w.d < w.len - 0.3 ? (
          <Manusia key={w.k} x={w.p.x} z={w.p.z} rotY={w.p.rot} f={f + w.k * 9} fase={(Math.PI * w.d) / STEP} jalan={1} gamis={['#EFE6D2', '#D9CDB4', '#8FA6A0', '#C9B48A', '#EFE6D2', '#B7C5BE'][w.k]} kain={w.k % 2 ? '#EDE2CA' : '#E9DFC8'} sorban={w.k % 3 !== 0} />
        ) : null,
      )}

      {!yDalam && <Manusia x={yx} z={yz} rotY={yr} f={f} fase={yFase} jalan={yJalan} gamis="#7A5C42" jenggot tangan={{kanan: tanganY}} toleh={kepalaY} tunduk={tundukY} />}
      <Manusia x={lx} z={lz} rotY={lr} f={f} gamis="#8A7448" kain="#E4D7BC" jenggot tangan={{kanan: tanganL}} toleh={kepalaL} tunduk={tundukL} />
      {mTampak && <Manusia x={mx} z={mz} rotY={mr} f={f} fase={mFase} jalan={mJalan} gamis="#3F7C7C" kain="#D8CDB8" sorban={false} tangan={{kanan: tKananM, kiri: tKiriM}} tunduk={tundukM} />}
      {bagTampak && !(tg >= 100 && tg < 101) && <Kantong3D p={bag} f={f} />}
      </>}
      {children}
    </>
  );
};

// lensa: latar dan depan yang jauh dari titik fokus jadi kabur (seperti kamera asli). Fokus bawaan = titik yang dilihat kamera.
export const Kanvas: React.FC<{children: React.ReactNode; pos: V3; look: V3; fov: number; fokus?: number; blur?: number; tangan?: number}> = ({children, pos, look, fov, fokus, blur = 3, tangan = 1}) => {
  const jarak = fokus ?? Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]);
  return (
    <ThreeCanvas width={1080} height={1920} shadows="soft" camera={{position: pos, fov, near: 0.1, far: 300}} gl={{antialias: MODE === 'a'}}>
      <Cam pos={pos} look={look} fov={fov} tangan={tangan} />
      {children}
      <CekTembus />
      {blur > 0 && (
        <EffectComposer multisampling={MODE === 'a' ? 4 : 0}>
          <DepthOfField worldFocusDistance={jarak} worldFocusRange={Math.max(1.2, jarak * 0.35)} bokehScale={blur} resolutionScale={MODE === 'a' ? 1 : 0.5} />
          {MODE === 'a' ? <></> : <SMAA />}
        </EffectComposer>
      )}
    </ThreeCanvas>
  );
};

export const Adegan1: React.FC = () => {
  const f = Math.min(useCurrentFrame(), 100);
  const t = ease(sm(f, 0, 100));
  return (
    <Kanvas pos={[mix(-1.8, -1.4, t), 1.55, mix(9.6, 9.0, t)]} look={[-0.5, 1.2, -0.1]} fov={32}>
      <DuniaLuar tg={f} bayangLebar={9} />
    </Kanvas>
  );
};

export const Adegan2: React.FC<{offset: number}> = ({offset}) => {
  const tg = Math.max(101, useCurrentFrame() + offset);
  const t = ease(sm(tg, 101, 224));
  return (
    <Kanvas pos={[mix(-1.2, -0.7, t), 1.55, mix(9.2, 8.6, t)]} look={[mix(0.25, 0.05, t), 1.2, 0.0]} fov={32}>
      <DuniaLuar tg={tg} bayangLebar={9} />
    </Kanvas>
  );
};

export const Burung: React.FC<{offset: number}> = ({offset}) => {
  const tg = useCurrentFrame() + offset;
  const t = ease(sm(tg, 218, 310));
  return (
    <Kanvas pos={[mix(7.5, 5.0, t), mix(20, 16.5, t), mix(18, 14.5, t)]} look={[mix(-1.5, -4.0, t), 0.4, mix(-3.5, -2.5, t)]} fov={36}>
      <DuniaLuar tg={tg} bayangLebar={20} />
    </Kanvas>
  );
};

export const Interior: React.FC = () => {
  const g = useCurrentFrame();
  const t = ease(sm(g, 0, 108));
  const wc = ease(sm(g, 70, 108));
  const tegur = ez(g, 18, 34, 0, 1, Easing.inOut(Easing.sin)) - ez(g, 86, 102, 0, 1, Easing.inOut(Easing.sin));
  const goyang = Math.sin(g / 7) * 0.03 * tegur;
  const ayahX = -0.6, ayahZ = 0.15, ayahR = 1.25;
  const anakX = 0.6, anakZ = 0.25, anakR = -1.35;
  const restA = lw(ayahX, ayahZ, ayahR, [-0.16, 0.86, 0.06]);
  const tunjuk = lw(ayahX, ayahZ, ayahR, [-0.12, 1.3, 0.42]);
  // "bukan kamu yang aku maksud": menggeleng pelan (rekaman gerak kepala)
  const geleng = isyaratKepala('geleng', g - 44);
  const tA: V3 | null = tegur > 0.01 ? mixV(restA, [tunjuk[0], tunjuk[1] + goyang, tunjuk[2]], tegur) : null;
  const dadaK = lw(anakX, anakZ, anakR, [0.1, 1.1, 0.27]);
  const dadaR = lw(anakX, anakZ, anakR, [-0.1, 1.1, 0.27]);
  const kantong = lw(anakX, anakZ, anakR, [0, 1.07, 0.31]);
  return (
    <Kanvas pos={[mix(1.9, 1.6, t), 1.6, mix(8.4, mix(8.0, 7.4, wc), t)]} look={[mix(0.0, 0.05, wc), 1.25, 0]} fov={32}>
      <color attach="background" args={['#1D130C']} />
      <hemisphereLight args={['#9A8268', '#4A3220', 1.3]} />
      <directionalLight position={[3, 5, 8]} intensity={0.9} color="#FFD9A0" />
      <Ruang3D f={g} />
      <PasirTerbang f={g} pusat={[0, 0, 0]} sebar={[6, 0.5, 4]} n={90} />
      <BerkasCahaya p={[2.2, 2.2, -1.5]} rot={[0, 0.3, 0.6]} w={1.6} h={5} opa={0.16} />
      <Guci3D p={[-2.1, 0, -0.6]} s={1.3} />
      <Keranjang3D p={[2.4, 0, -0.4]} isi={false} />
      <Manusia x={ayahX} z={ayahZ} rotY={ayahR} f={g} gamis="#7A5C42" jenggot tangan={{kanan: tA}} toleh={geleng.toleh * 0.8} tunduk={geleng.tunduk * 0.8} />
      <Manusia x={anakX} z={anakZ} rotY={anakR} f={g} gamis="#3F7C7C" kain="#D8CDB8" sorban={false} tangan={{kanan: dadaR, kiri: dadaK}} tunduk={0.05 + 0.18 * ez(g, 12, 40, 0, 1)} />
      <Kantong3D p={kantong} f={g} />
    </Kanvas>
  );
};

// suara pas momennya untuk adegan luar (frame = tg)
export const jarakYazid = (tg: number): number | null => {
  const gA = gerak(tg, -12, jY1.len, 0.047);
  const gB = gerak(tg, 98, jY2.len, 0.045);
  if (tg > 98 + gB.T - 3) return null;
  return tg < 98 ? gA.d : jY1.len + gB.d;
};
export const jarakMan = (tg: number): number | null => {
  if (tg < 94) return null;
  const gC = gerak(tg, 96, jM0.len, 0.05);
  const gD = gerak(tg, 190, jM.len, 0.06);
  if (tg > 190 + gD.T - 3) return null;
  return tg < 190 ? gC.d : jM0.len + gD.d;
};

export const Uji3D: React.FC = () => {
  const phSiap = usePramuatPH();
  const frame = useCurrentFrame();
  const redup = interpolate(frame, [372, 389], [1, 0], clamp);
  if (!phSiap) return <AbsoluteFill style={{background: '#1a100a'}} />;
  return (
    <AbsoluteFill style={{background: '#1a100a'}}>
      <AbsoluteFill style={{filter: 'saturate(1.06) contrast(1.05)'}}>
      <Audio src={staticFile('narasi/hadist-40-elevenlabs/narasi-lengkap.mp3')} trimBefore={460} trimAfter={460 + 389} />
      <Sequence from={281} durationInFrames={108} layout="none">
        <AbsoluteFill>
          <Interior />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={218} durationInFrames={90} layout="none">
        <SapuL a={70} b={84}>
          <AbsoluteFill>
            <Burung offset={218} />
          </AbsoluteFill>
        </SapuL>
      </Sequence>
      <Sequence from={90} durationInFrames={160} layout="none">
        <SapuL a={136} b={150}>
          <AbsoluteFill>
            <Adegan2 offset={90} />
          </AbsoluteFill>
        </SapuL>
      </Sequence>
      <Sequence from={0} durationInFrames={112} layout="none">
        <SapuL a={94} b={108}>
          <AbsoluteFill>
            <Adegan1 />
          </AbsoluteFill>
        </SapuL>
      </Sequence>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,214,150,0.10) 0%, rgba(255,255,255,0) 45%, rgba(40,20,0,0.10) 100%)', mixBlendMode: 'soft-light'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,8,0,0.4) 100%)'}} />
      <Akun />
      <Subtitle />
      <AbsoluteFill style={{background: '#1a100a', opacity: 1 - redup}} />
    </AbsoluteFill>
  );
};
