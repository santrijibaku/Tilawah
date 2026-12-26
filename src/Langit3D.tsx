import React, {useMemo} from 'react';
import * as THREE from 'three';

// Langit berisi: kubah gradasi, matahari/bulan dengan pendar, bintang dan Bima Sakti (malam), awan, burung.
// Semua gerak dihitung dari nomor frame, tanpa acak, supaya hasil render terbagi tetap sama.
export type WaktuLangit = 'senja' | 'malam' | 'pagi';
type V3 = [number, number, number];

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const WARNA: Record<WaktuLangit, {puncak: string; tengah: string; cakrawala: string; awan: string; awanOpa: number}> = {
  senja: {puncak: '#3E4F86', tengah: '#C9849A', cakrawala: '#F4B27A', awan: '#F6B89A', awanOpa: 0.85},
  malam: {puncak: '#050915', tengah: '#0D1428', cakrawala: '#1C2640', awan: '#2A3350', awanOpa: 0.5},
  pagi: {puncak: '#6FA3D8', tengah: '#A9CBEA', cakrawala: '#F1DDB8', awan: '#FFFFFF', awanOpa: 0.92},
};

const teksturKubah = (w: WaktuLangit) => {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 512;
  const g = c.getContext('2d')!;
  const W = WARNA[w];
  // v=0 di bawah kubah (sphere: atas kanvas = puncak)
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, W.puncak);
  gr.addColorStop(0.34, W.tengah);
  gr.addColorStop(0.5, W.cakrawala);
  gr.addColorStop(1, W.cakrawala);
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

let _awan: THREE.CanvasTexture | null = null;
const teksturAwan = () => {
  if (_awan) return _awan;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  const r = rng(7);
  // gumpalan lembut berlapis
  for (let i = 0; i < 26; i++) {
    const x = 40 + r() * 176;
    const y = 50 + r() * 40 - Math.abs(x - 128) * 0.12;
    const rad = 18 + r() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 128);
  }
  _awan = new THREE.CanvasTexture(c);
  _awan.colorSpace = THREE.SRGBColorSpace;
  return _awan;
};

let _pendar: THREE.CanvasTexture | null = null;
const teksturPendar = () => {
  if (_pendar) return _pendar;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  _pendar = new THREE.CanvasTexture(c);
  return _pendar;
};

// arah dari sudut (derajat): az 0 = -z, naik = elevasi
const arah = (az: number, el: number, r: number): V3 => {
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, -Math.cos(a) * Math.cos(e) * r];
};

const Bintang: React.FC<{f: number}> = ({f}) => {
  const {geo, geoTerang} = useMemo(() => {
    const r = rng(21);
    const p: number[] = [];
    const q: number[] = [];
    for (let i = 0; i < 2200; i++) {
      // sebagian berkumpul di pita Bima Sakti
      const pita = i < 600;
      const az = r() * 360;
      const el = pita ? 25 + 50 * Math.abs(Math.sin((az * Math.PI) / 180 * 0.5 + 0.6)) + (r() - 0.5) * 12 : 4 + Math.pow(r(), 1.6) * 82;
      const [x, y, z] = arah(az, el, 140);
      (i % 9 === 0 ? q : p).push(x, y, z);
    }
    const g1 = new THREE.BufferGeometry();
    g1.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
    return {geo: g1, geoTerang: g2};
  }, []);
  const kerlip = 0.85 + 0.15 * Math.sin(f / 9);
  return (
    <group>
      <points geometry={geo}>
        <pointsMaterial color="#DCE4FF" size={3.2} sizeAttenuation={false} transparent opacity={0.75} fog={false} depthWrite={false} />
      </points>
      <points geometry={geoTerang}>
        <pointsMaterial color="#FFFFFF" size={5} sizeAttenuation={false} transparent opacity={kerlip} fog={false} depthWrite={false} />
      </points>
      {/* kabut cahaya Bima Sakti */}
      {Array.from({length: 9}).map((_, i) => {
        const az = 20 + i * 18;
        const el = 25 + 50 * Math.abs(Math.sin((az * Math.PI) / 180 * 0.5 + 0.6));
        return (
          <sprite key={i} position={arah(az, el, 135)} scale={[38, 14, 1]}>
            <spriteMaterial map={teksturPendar()} color="#7E8CC0" transparent opacity={0.2} fog={false} depthWrite={false} rotation={0.6 + i * 0.05} />
          </sprite>
        );
      })}
    </group>
  );
};

const Awan: React.FC<{f: number; w: WaktuLangit}> = ({f, w}) => {
  const W = WARNA[w];
  const daftar = useMemo(() => {
    const r = rng(w === 'malam' ? 5 : 3);
    return Array.from({length: 14}).map(() => ({az: r() * 360, el: 6 + r() * 22, s: 18 + r() * 26, v: 0.004 + r() * 0.006}));
  }, [w]);
  return (
    <group>
      {daftar.map((a, i) => (
        <sprite key={i} position={arah(a.az + f * a.v, a.el, 125)} scale={[a.s * 2.2, a.s * 0.75, 1]}>
          <spriteMaterial map={teksturAwan()} color={W.awan} transparent opacity={W.awanOpa} fog={false} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
};

// burung: sayap mengepak lalu melayang, kawanan bergerak pelan melintasi langit
const Burung: React.FC<{f: number; pusat: V3; arahX: number}> = ({f, pusat, arahX}) => {
  const anggota = useMemo(() => {
    const r = rng(9);
    return Array.from({length: 7}).map((_, i) => ({dx: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.6 + r() * 0.4, dz: Math.ceil(i / 2) * 1.2, dy: r() * 0.8, ph: r() * 6}));
  }, []);
  return (
    <group position={[pusat[0] + arahX * f * 0.03, pusat[1], pusat[2]]} rotation={[0, arahX > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} scale={2.2}>
      {anggota.map((b, i) => {
        const kepak = Math.sin(f * 0.45 + b.ph) * (Math.sin(f / 40 + b.ph) > -0.3 ? 0.7 : 0.1);
        return (
          <group key={i} position={[b.dx, b.dy + 0.15 * Math.sin(f / 25 + b.ph), b.dz]}>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.32, 0, 0]} rotation={[0, 0, s * kepak]}>
                <boxGeometry args={[0.65, 0.04, 0.16]} />
                <meshBasicMaterial color="#2A2420" fog={false} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

export const Langit3D: React.FC<{f: number; waktu: WaktuLangit; matahari?: [number, number]}> = ({f, waktu, matahari = [-42, 7]}) => {
  const tex = useMemo(() => teksturKubah(waktu), [waktu]);
  return (
    <group>
      <mesh renderOrder={-10}>
        <sphereGeometry args={[150, 32, 24]} />
        <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} depthWrite={false} />
      </mesh>
      {waktu === 'malam' && <Bintang f={f} />}
      <Awan f={f} w={waktu} />
      {waktu === 'senja' && (
        <group>
          <sprite position={arah(matahari[0], matahari[1], 120)} scale={[14, 14, 1]}>
            <spriteMaterial map={teksturPendar()} color="#FFE2A8" fog={false} depthWrite={false} toneMapped={false} />
          </sprite>
          <sprite position={arah(matahari[0], matahari[1], 119)} scale={[60, 60, 1]}>
            <spriteMaterial map={teksturPendar()} color="#FF9C5A" transparent opacity={0.45} fog={false} depthWrite={false} />
          </sprite>
        </group>
      )}
      {waktu !== 'malam' && (
        <>
          <Burung f={f} pusat={[-30, 22, -60]} arahX={1} />
          <Burung f={f + 300} pusat={[35, 28, -45]} arahX={-1} />
        </>
      )}
    </group>
  );
};
