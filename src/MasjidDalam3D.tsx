import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BahanPH} from './PolyHaven';
import {BerkasCahaya} from './Detail3D';
import type {V3} from './Dunia3D';

// Masjid sederhana zaman awal: tiang batang kurma, atap pelepah kurma (cahaya menembus celahnya),
// dinding bata lumpur, lantai pasir berkerikil dengan tikar anyaman. Tanpa hiasan.
// Kiblat di arah -z (dinding depan di z = -10). Tokoh yang menghadap kiblat: rotY = PI.

const rng = (seed: number) => {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};

let _pelepah: THREE.CanvasTexture | null = null;
// atap pelepah: helai daun rapat dengan celah kecil acak (tembus cahaya lewat alphaTest)
const getPelepah = () => {
  if (_pelepah) return _pelepah;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d')!;
  x.fillStyle = '#6E5434';
  x.fillRect(0, 0, 512, 512);
  const r = rng(11);
  for (let i = 0; i < 900; i++) {
    const y0 = r() * 512;
    const x0 = r() * 512;
    const L = 40 + r() * 90;
    const a = (r() - 0.5) * 0.5;
    x.strokeStyle = `rgb(${90 + r() * 50},${66 + r() * 36},${38 + r() * 22})`;
    x.lineWidth = 3 + r() * 4;
    x.beginPath();
    x.moveTo(x0, y0);
    x.lineTo(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L);
    x.stroke();
  }
  // celah: lubang hitam di alpha (digambar di kanal warna lalu dipakai sebagai alphaMap)
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  _pelepah = t;
  return t;
};
let _celah: THREE.CanvasTexture | null = null;
const getCelah = () => {
  if (_celah) return _celah;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#FFFFFF';
  x.fillRect(0, 0, 256, 256);
  const r = rng(23);
  x.fillStyle = '#000000';
  for (let i = 0; i < 55; i++) {
    const w = 3 + r() * 9;
    const h = 2 + r() * 4;
    x.save();
    x.translate(r() * 256, r() * 256);
    x.rotate((r() - 0.5) * 0.6);
    x.fillRect(-w / 2, -h / 2, w, h);
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  _celah = t;
  return t;
};
let _tikar: THREE.CanvasTexture | null = null;
const getTikar = () => {
  if (_tikar) return _tikar;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#B99A62';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 8)
    for (let j = 0; j < 256; j += 8) {
      const v = ((i / 8 + j / 8) % 2) * 18;
      x.fillStyle = `rgb(${170 + v},${140 + v},${88 + v * 0.6})`;
      if ((i / 8) % 2) x.fillRect(i, j, 8, 7);
      else x.fillRect(i, j, 7, 8);
    }
  x.strokeStyle = 'rgba(90,60,30,0.6)';
  x.lineWidth = 6;
  x.strokeRect(3, 3, 250, 250);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  _tikar = t;
  return t;
};
let _batang: THREE.CanvasTexture | null = null;
// batang kurma: sisik pangkal pelepah bersusun
const getBatang = () => {
  if (_batang) return _batang;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#7A5E40';
  x.fillRect(0, 0, 128, 256);
  for (let j = 0; j < 256; j += 16)
    for (let i = -16; i < 128; i += 22) {
      const o = (j / 16) % 2 ? 11 : 0;
      const g = x.createLinearGradient(0, j, 0, j + 16);
      g.addColorStop(0, '#94714B');
      g.addColorStop(1, '#4E3926');
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(i + o, j + 16);
      x.lineTo(i + o + 11, j);
      x.lineTo(i + o + 22, j + 16);
      x.closePath();
      x.fill();
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 6);
  t.colorSpace = THREE.SRGBColorSpace;
  _batang = t;
  return t;
};

export const TIANG_X = [-4.2, -1.4, 1.4, 4.2];
export const TIANG_Z = [-7.6, -4.8, -2.0];
const TINGGI = 3.3;

const Tiang: React.FC<{p: V3; seed: number}> = ({p, seed}) => {
  const r = rng(seed)();
  return (
    <group position={p} rotation={[0, r * 6, (r - 0.5) * 0.02]}>
      <mesh position={[0, TINGGI / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.15, 0.18, TINGGI, 16]} />
        <meshStandardMaterial map={getBatang()} bumpMap={getBatang()} bumpScale={2} roughness={0.95} />
      </mesh>
    </group>
  );
};

export const SHAF_Z = [-8.85, -6.3, -3.5];
export const MasjidDalam3D: React.FC<{f: number}> = ({f}) => {
  const balok = useMemo(() => TIANG_Z, []);
  const pel = useMemo(() => {
    const t = getPelepah().clone();
    t.repeat.set(5, 4);
    t.needsUpdate = true;
    return t;
  }, []);
  const cel = useMemo(() => {
    const t = getCelah().clone();
    t.repeat.set(6, 5);
    t.needsUpdate = true;
    return t;
  }, []);
  const tk = useMemo(() => {
    const t = getTikar().clone();
    t.repeat.set(9, 1);
    t.needsUpdate = true;
    return t;
  }, []);
  void f;
  return (
    <group>
      {/* lantai pasir */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <BahanPH nama="gravelly_sand" ulang={[14, 14]} tint="#E9D2A8" />
      </mesh>
      {/* tikar anyaman per shaf */}
      {SHAF_Z.map((z, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, z]} receiveShadow>
          <planeGeometry args={[9.4, 1.0]} />
          <meshStandardMaterial map={tk} roughness={1} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
      {/* dinding kiblat dan samping: bata lumpur */}
      <mesh position={[0, TINGGI / 2 + 0.1, -10]} receiveShadow castShadow>
        <boxGeometry args={[13, TINGGI + 0.2, 0.5]} />
        <BahanPH nama="sandstone_blocks_08" ulang={[6, 2]} tint="#C49A6A" />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 6.5, TINGGI / 2 + 0.1, -7.3]} receiveShadow castShadow>
            <boxGeometry args={[0.5, TINGGI + 0.2, 5.9]} />
            <BahanPH nama="sandstone_blocks_08" ulang={[3, 2]} tint="#C49A6A" />
          </mesh>
          {/* pintu samping (celah) lalu dinding lagi */}
          <mesh position={[s * 6.5, TINGGI / 2 + 0.1, -1.6]} receiveShadow castShadow>
            <boxGeometry args={[0.5, TINGGI + 0.2, 3.6]} />
            <BahanPH nama="sandstone_blocks_08" ulang={[2, 2]} tint="#C49A6A" />
          </mesh>
          <mesh position={[s * 6.5, TINGGI - 0.15, -3.75]} castShadow>
            <boxGeometry args={[0.52, 0.5, 1.4]} />
            <BahanPH nama="sandstone_blocks_08" ulang={[1, 1]} tint="#B88E60" />
          </mesh>
          {/* tembok halaman yang lebih rendah */}
          <mesh position={[s * 6.5, 0.9, 4.2]} receiveShadow castShadow>
            <boxGeometry args={[0.45, 1.8, 8]} />
            <BahanPH nama="sandstone_blocks_08" ulang={[4, 1]} tint="#CDA474" />
          </mesh>
        </group>
      ))}
      {/* tiang batang kurma */}
      {TIANG_Z.map((z, j) => TIANG_X.map((x, i) => <Tiang key={`${i}-${j}`} p={[x, 0, z]} seed={i * 7 + j * 13 + 1} />))}
      {/* balok melintang di atas tiang */}
      {balok.map((z) => (
        <mesh key={z} position={[0, TINGGI + 0.06, z]} castShadow>
          <boxGeometry args={[13, 0.16, 0.18]} />
          <BahanPH nama="dark_wood" ulang={[6, 1]} tint="#8A6A48" />
        </mesh>
      ))}
      {/* reng memanjang */}
      {Array.from({length: 14}).map((_, i) => (
        <mesh key={i} position={[-6.2 + i * 0.95, TINGGI + 0.17, -5.6]} castShadow>
          <boxGeometry args={[0.07, 0.06, 9.2]} />
          <meshStandardMaterial color="#6B4E32" roughness={1} />
        </mesh>
      ))}
      {/* atap pelepah: menutup sampai z = -1, halaman terbuka di depannya */}
      <mesh position={[0, TINGGI + 0.24, -5.5]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[13.4, 9.4]} />
        <meshStandardMaterial map={pel} alphaMap={cel} alphaTest={0.5} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* tepi atap: ujung pelepah menjuntai */}
      {Array.from({length: 40}).map((_, i) => {
        const r = rng(i + 3);
        return (
          <mesh key={i} position={[-6.6 + i * 0.34, TINGGI + 0.12 - r() * 0.12, -0.82]} rotation={[0.9 + r() * 0.4, 0, (r() - 0.5) * 0.5]} castShadow>
            <boxGeometry args={[0.05, 0.36, 0.012]} />
            <meshStandardMaterial color="#6E5434" roughness={1} />
          </mesh>
        );
      })}
      {/* berkas cahaya dari celah atap (debu di udara) */}
      <BerkasCahaya p={[-2.6, 1.7, -6.2]} rot={[0, 0.4, 0.42]} w={0.9} h={4.2} opa={0.11} />
      <BerkasCahaya p={[1.8, 1.7, -4.2]} rot={[0, 0.4, 0.42]} w={0.7} h={4.2} opa={0.09} />
      <BerkasCahaya p={[3.6, 1.7, -7.8]} rot={[0, 0.4, 0.42]} w={0.8} h={4.2} opa={0.08} />
      {/* kendi dan rak sandal sederhana di dekat pintu */}
      <mesh position={[5.7, 0.2, -3.0]} castShadow>
        <sphereGeometry args={[0.2, 16, 12]} />
        <meshStandardMaterial color="#A8663C" roughness={0.8} />
      </mesh>
    </group>
  );
};

// cahaya dalam masjid: siang hangat menembus atap, pantulan lembut dari lantai pasir
export const CahayaMasjid: React.FC<{lebar?: number}> = ({lebar = 9}) => (
  <>
    <color attach="background" args={['#F2DDB4']} />
    <fog attach="fog" args={['#E8CFA0', 14, 40]} />
    <hemisphereLight args={['#F4E2C2', '#B08A5A', 1.05]} />
    <directionalLight
      position={[4, 9, 3]}
      intensity={3.0}
      color="#FFE2B0"
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-lebar}
      shadow-camera-right={lebar}
      shadow-camera-top={lebar}
      shadow-camera-bottom={-lebar}
      shadow-camera-near={1}
      shadow-camera-far={30}
      shadow-bias={-0.0005}
    />
    <pointLight position={[0, 1.6, -2]} intensity={1.2} distance={9} decay={1.5} color="#FFD9A6" />
  </>
);
