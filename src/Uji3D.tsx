import React, {useLayoutEffect} from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Akun, Subtitle, clamp, ez} from './UjiKarakter';
import {Halaman} from './UjiTenang3';
import {AirMancur3D, Kambing3D, Kantong3D, Lantai, Lentera3D, Manusia, Masjid3D, Palem3D, Ruang3D, Rumah3D, V3, ease, mix, mixV, sm} from './Dunia3D';

// UJI 3D — hadist 40 (teks dan suara lama). Tokoh 3D berkerangka, kamera sinematik yang tenang (tanpa zoom ekstrem), transisi balik halaman kitab.

const Cam: React.FC<{pos: V3; look: V3; fov: number}> = ({pos, look, fov}) => {
  const {camera} = useThree();
  useLayoutEffect(() => {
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

const angLerp = (a: number, b: number, t: number) => {
  const d = ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return a + d * t;
};
const lw = (x: number, z: number, rot: number, l: V3): V3 => [x + l[0] * Math.cos(rot) + l[2] * Math.sin(rot), l[1], z - l[0] * Math.sin(rot) + l[2] * Math.cos(rot)];

const buatJalur = (pts: [number, number][]) => {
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

const STEP = 0.52;
const PTUKAR: V3 = [-0.5, 1.12, 0.0];
const P2: V3 = [0.25, 1.12, 0.2];

const jY1 = buatJalur([[-3.1, -1.5], [-2.0, -0.7], [-0.9, -0.1]]);
const jY2 = buatJalur([[-0.9, -0.1], [-4.0, 0.9], [-8.1, 0.9]]);
const jM = buatJalur([[0.65, 0.05], [-2.0, 1.7], [-5.6, 1.4], [-8.1, 0.9]]);
const jM0 = buatJalur([[2.6, 0.3], [1.6, 0.15], [0.65, 0.05]]);
const jT1 = buatJalur([[-6, -6.5], [6, -6.2]]);
const jT2 = buatJalur([[7, -8.5], [-5, -8.2]]);

const DuniaLuar: React.FC<{tg: number; jamaah?: boolean; bayangLebar?: number}> = ({tg, jamaah = true, bayangLebar = 14}) => {
  const f = tg;
  // ---- Yazid (ayah)
  const dY1 = Math.min(jY1.len, tg * 0.047);
  const kedatangan = tg < 52;
  const dY2 = Math.max(0, (tg - 90) * 0.045);
  let yx: number, yz: number, yr: number, yJalan: number, yFase: number;
  if (tg < 90) {
    const p = jY1.at(dY1);
    yx = p.x;
    yz = p.z;
    yr = angLerp(p.rot, Math.PI / 2, ease(sm(tg, 38, 54)));
    yJalan = kedatangan ? 1 - ease(sm(tg, 44, 54)) : 0;
    yFase = (Math.PI * dY1) / STEP;
  } else {
    const p = jY2.at(dY2);
    yx = p.x;
    yz = p.z;
    yr = angLerp(Math.PI / 2, p.rot, ease(sm(tg, 82, 100)));
    yJalan = ease(sm(tg, 90, 98));
    yFase = (Math.PI * (jY1.len + dY2)) / STEP;
  }
  const yDalam = tg > 90 + jY2.len / 0.045 - 4;
  const ulurY = ez(tg, 50, 68, 0, 1, Easing.inOut(Easing.sin)) - ez(tg, 84, 98, 0, 1, Easing.inOut(Easing.sin));
  const restY = lw(yx, yz, yr, [-0.16, 0.86, 0.06]);
  const tanganY: V3 | null = ulurY > 0.01 ? mixV(restY, PTUKAR, ulurY) : null;

  // ---- laki-laki di masjid (L)
  const lx = -0.15, lz = 0;
  const lr = angLerp(-Math.PI / 2, Math.PI / 2, ease(sm(tg, 104, 130)));
  const ulurL1 = ez(tg, 58, 72, 0, 1, Easing.inOut(Easing.sin)) - ez(tg, 86, 98, 0, 1, Easing.inOut(Easing.sin));
  const pegang = ez(tg, 90, 104, 0, 1, Easing.inOut(Easing.sin)) - ez(tg, 134, 142, 0, 1, Easing.inOut(Easing.sin));
  const ulurL2 = ez(tg, 138, 152, 0, 1, Easing.inOut(Easing.sin)) - ez(tg, 168, 182, 0, 1, Easing.inOut(Easing.sin));
  const restL = lw(lx, lz, lr, [-0.16, 0.86, 0.06]);
  const holdL = lw(lx, lz, lr, [-0.12, 1.0, 0.26]);
  let tanganL: V3 | null = null;
  if (ulurL1 > 0.01) tanganL = mixV(restL, PTUKAR, ulurL1);
  else if (ulurL2 > 0.01) tanganL = mixV(holdL, P2, ulurL2);
  else if (pegang > 0.01) tanganL = mixV(restL, holdL, pegang);

  // ---- Ma'n (anak)
  const dM0 = Math.min(jM0.len, Math.max(0, (tg - 101) * 0.053));
  const datangM = tg >= 101 && dM0 < jM0.len - 0.01;
  const dM = Math.max(0, (tg - 178) * 0.066);
  let mx: number, mz: number, mr: number, mJalan: number, mFase: number;
  if (tg < 178) {
    const p = jM0.at(dM0);
    mx = p.x;
    mz = p.z;
    mr = angLerp(p.rot, -Math.PI / 2, ease(sm(dM0, jM0.len * 0.6, jM0.len)));
    mJalan = datangM ? 1 : 0;
    if (!datangM && tg >= 101) mJalan = 0;
    mFase = (Math.PI * dM0) / STEP;
    if (tg < 101) mJalan = 0;
  } else {
    const p = jM.at(dM);
    mx = p.x;
    mz = p.z;
    mr = angLerp(-Math.PI / 2, p.rot, ease(sm(tg, 168, 186)));
    mJalan = ease(sm(tg, 176, 186));
    mFase = (Math.PI * (jM0.len + dM)) / STEP;
  }
  const mDalam = tg > 178 + jM.len / 0.066 - 3;
  const mTampak = tg >= 100 && !mDalam;
  const ambilM = ez(tg, 148, 160, 0, 1, Easing.inOut(Easing.sin));
  const dekapM = ez(tg, 160, 176, 0, 1, Easing.inOut(Easing.sin));
  const restM = lw(mx, mz, mr, [0.16, 0.86, 0.06]);
  const dadaKiri = lw(mx, mz, mr, [0.1, 1.1, 0.27]);
  const dadaKanan = lw(mx, mz, mr, [-0.1, 1.1, 0.27]);
  let tKiriM: V3 | null = null;
  let tKananM: V3 | null = null;
  if (ambilM > 0.01 && dekapM < 0.01) tKiriM = mixV(restM, P2, ambilM);
  else if (dekapM >= 0.01) {
    tKiriM = mixV(P2, dadaKiri, dekapM);
    tKananM = mixV(lw(mx, mz, mr, [-0.16, 0.86, 0.06]), dadaKanan, dekapM);
  }
  if (tg >= 186) {
    tKiriM = dadaKiri;
    tKananM = dadaKanan;
  }

  // ---- kantong dinar
  let bag: V3;
  if (tg < 66) bag = mixV(restY, PTUKAR, 1);
  else if (tg < 90) {
    const t = ease(sm(tg, 66, 90));
    const a = PTUKAR;
    const b = tanganL ?? holdL;
    bag = [mix(a[0], b[0], t), mix(a[1], b[1], t) + Math.sin(t * Math.PI) * 0.12, mix(a[2], b[2], t)];
  } else if (tg < 138) bag = lw(lx, lz, lr, [-0.12, 1.0, 0.26]);
  else if (tg < 152) bag = tanganL ?? P2;
  else if (tg < 166) {
    const t = ease(sm(tg, 152, 166));
    bag = mixV(P2, lw(mx, mz, mr, [0.0, 1.08, 0.3]), t);
  } else bag = lw(mx, mz, mr, [0, 1.07, 0.31]);
  if (tg >= 66 && tg < 90) {
    const t = ease(sm(tg, 66, 90));
    const a = PTUKAR;
    const b = lw(lx, lz, lr, [-0.12, 1.0, 0.26]);
    bag = [mix(a[0], b[0], t), mix(a[1], b[1], t) + Math.sin(t * Math.PI) * 0.12, mix(a[2], b[2], t)];
  }
  const bagTampak = !(mDalam && tg > 200);

  // ---- latar bergerak
  const t1 = jT1.at(tg * 0.04);
  const t2 = jT2.at(tg * 0.038);
  const walkers = jamaah
    ? Array.from({length: 6}, (_, k) => {
        const jp = buatJalur([[-8 + k * 3, -3.2 - (k % 3) * 1.4], [2 + ((k % 3) - 1) * 0.9, -12.2]]);
        const d = Math.max(0, tg * (0.028 + (k % 3) * 0.004) - k * 0.4);
        return {k, p: jp.at(d), d, len: jp.len};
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
      <group position={[-9.5, 0, -1]}>
        <Rumah3D />
      </group>
      <Palem3D p={[-3.8, 0, -4.5]} f={f} seed={1} s={1.05} />
      <Palem3D p={[5.2, 0, -3.5]} f={f} seed={2} s={1.2} />
      <Palem3D p={[4.5, 0, 4.5]} f={f} seed={3} s={1.1} />
      <Palem3D p={[-4.5, 0, 5.2]} f={f} seed={4} s={0.95} />
      <Palem3D p={[10, 0, -9]} f={f} seed={5} s={1.2} />
      <Lentera3D p={[-2.6, 0, -2.6]} f={f} />
      <Lentera3D p={[3.4, 0, -5.2]} f={f} />
      <AirMancur3D p={[2.4, 0, -6.4]} f={f} />
      <Kambing3D p={[-5.6 + Math.sin(f / 55) * 0.4, 0, 2.6]} rotY={0.9} f={f} />
      <Kambing3D p={[-4.9, 0, 3.4 + Math.sin(f / 61) * 0.3]} rotY={-0.4} f={f} />
      <Kambing3D p={[-6.3, 0, 1.6]} rotY={2.2} f={f} />

      <Manusia x={t1.x} z={t1.z} rotY={t1.rot} f={f} fase={(Math.PI * tg * 0.04) / STEP} jalan={1} gamis="#7B6A52" jenggot />
      <Manusia x={t2.x} z={t2.z} rotY={t2.rot} f={f} fase={(Math.PI * tg * 0.038) / STEP} jalan={1} gamis="#6C7F7A" sorban={false} />
      {walkers.map((w) =>
        w.d < w.len - 0.3 ? (
          <Manusia key={w.k} x={w.p.x} z={w.p.z} rotY={w.p.rot} f={f + w.k * 9} fase={(Math.PI * w.d) / STEP} jalan={1} gamis={['#EFE6D2', '#D9CDB4', '#8FA6A0', '#C9B48A', '#EFE6D2', '#B7C5BE'][w.k]} kain={w.k % 2 ? '#EDE2CA' : '#E9DFC8'} sorban={w.k % 3 !== 0} />
        ) : null,
      )}

      {!yDalam && <Manusia x={yx} z={yz} rotY={yr} f={f} fase={yFase} jalan={yJalan} gamis="#7A5C42" tangan={{kanan: tanganY}} toleh={0} />}
      <Manusia x={lx} z={lz} rotY={lr} f={f} gamis="#8A7448" kain="#E4D7BC" jenggot tangan={{kanan: tanganL}} />
      {mTampak && <Manusia x={mx} z={mz} rotY={mr} f={f} fase={mFase} jalan={mJalan} gamis="#3F7C7C" kain="#D8CDB8" sorban={false} tangan={{kanan: tKananM, kiri: tKiriM}} tunduk={0.08 * dekapM} />}
      {bagTampak && !(tg >= 100 && tg < 101) && <Kantong3D p={bag} f={f} />}
    </>
  );
};

const Kanvas: React.FC<{children: React.ReactNode; pos: V3; look: V3; fov: number}> = ({children, pos, look, fov}) => (
  <ThreeCanvas width={1080} height={1920} shadows camera={{position: pos, fov, near: 0.1, far: 300}} gl={{antialias: true}}>
    <Cam pos={pos} look={look} fov={fov} />
    {children}
  </ThreeCanvas>
);

const Adegan1: React.FC = () => {
  const f = Math.min(useCurrentFrame(), 100);
  const t = ease(sm(f, 0, 100));
  return (
    <Kanvas pos={[mix(-1.8, -1.4, t), 1.55, mix(9.6, 9.0, t)]} look={[-0.5, 1.2, -0.1]} fov={32}>
      <DuniaLuar tg={f} bayangLebar={9} />
    </Kanvas>
  );
};

const Adegan2: React.FC<{offset: number}> = ({offset}) => {
  const tg = Math.max(101, useCurrentFrame() + offset);
  const t = ease(sm(tg, 101, 224));
  return (
    <Kanvas pos={[mix(-1.2, -0.7, t), 1.55, mix(9.2, 8.6, t)]} look={[mix(0.25, 0.05, t), 1.2, 0.0]} fov={32}>
      <DuniaLuar tg={tg} bayangLebar={9} />
    </Kanvas>
  );
};

const Burung: React.FC<{offset: number}> = ({offset}) => {
  const tg = useCurrentFrame() + offset;
  const t = ease(sm(tg, 218, 310));
  return (
    <Kanvas pos={[mix(7.5, 5.0, t), mix(20, 16.5, t), mix(18, 14.5, t)]} look={[mix(-1.5, -4.0, t), 0.4, mix(-3.5, -2.5, t)]} fov={36}>
      <DuniaLuar tg={tg} bayangLebar={20} />
    </Kanvas>
  );
};

const Interior: React.FC = () => {
  const g = useCurrentFrame();
  const t = ease(sm(g, 0, 108));
  const wc = ease(sm(g, 70, 108));
  const tegur = ez(g, 18, 34, 0, 1, Easing.inOut(Easing.sin)) - ez(g, 86, 102, 0, 1, Easing.inOut(Easing.sin));
  const goyang = Math.sin(g / 7) * 0.03 * tegur;
  const ayahX = -0.6, ayahZ = 0.15, ayahR = 1.25;
  const anakX = 0.6, anakZ = 0.25, anakR = -1.35;
  const restA = lw(ayahX, ayahZ, ayahR, [-0.16, 0.86, 0.06]);
  const tunjuk = lw(ayahX, ayahZ, ayahR, [-0.12, 1.3, 0.42]);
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
      <Manusia x={ayahX} z={ayahZ} rotY={ayahR} f={g} gamis="#7A5C42" jenggot tangan={{kanan: tA}} />
      <Manusia x={anakX} z={anakZ} rotY={anakR} f={g} gamis="#3F7C7C" kain="#D8CDB8" sorban={false} tangan={{kanan: dadaR, kiri: dadaK}} tunduk={0.05 + 0.18 * ez(g, 12, 40, 0, 1)} />
      <Kantong3D p={kantong} f={g} />
    </Kanvas>
  );
};

export const Uji3D: React.FC = () => {
  const frame = useCurrentFrame();
  const redup = interpolate(frame, [372, 389], [1, 0], clamp);
  return (
    <AbsoluteFill style={{background: '#1a100a'}}>
      <Audio src={staticFile('narasi/hadist-40-elevenlabs/narasi-lengkap.mp3')} trimBefore={460} trimAfter={460 + 389} />
      <Sequence from={281} durationInFrames={108} layout="none">
        <AbsoluteFill>
          <Interior />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={218} durationInFrames={90} layout="none">
        <Halaman a={66} b={88}>
          <AbsoluteFill>
            <Burung offset={218} />
          </AbsoluteFill>
        </Halaman>
      </Sequence>
      <Sequence from={90} durationInFrames={160} layout="none">
        <Halaman a={134} b={156}>
          <AbsoluteFill>
            <Adegan2 offset={90} />
          </AbsoluteFill>
        </Halaman>
      </Sequence>
      <Sequence from={0} durationInFrames={112} layout="none">
        <Halaman a={90} b={110}>
          <AbsoluteFill>
            <Adegan1 />
          </AbsoluteFill>
        </Halaman>
      </Sequence>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,8,0,0.4) 100%)'}} />
      <Akun />
      <Subtitle />
      <AbsoluteFill style={{background: '#1a100a', opacity: 1 - redup}} />
    </AbsoluteFill>
  );
};
