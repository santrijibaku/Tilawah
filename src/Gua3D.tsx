import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BahanPH} from './PolyHaven';
import {BerkasCahaya, Pendar} from './Detail3D';
import type {V3} from './Dunia3D';

// Gua batu untuk kisah tiga orang yang terkurung (video 47).
// Luar: bukit batu dengan mulut gua menghadap +z di MULUT. Dalam: rongga batu (sisi dalam) dengan lubang ke arah mulut.
// Batu besar: geser 0 = menutup rapat, 1 = terguling ke samping (terbuka). Bergulir mengikuti jarak (tidak meluncur).

export const MULUT: V3 = [0, 0, -3.0];
export const R_MULUT = 0.95;
const R_BATU = 1.25;

const acak = (seed: number) => {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};
// derau halus 3D sederhana (jumlah gelombang) untuk merusak bentuk bola jadi batu
const derau = (x: number, y: number, z: number, k: number) =>
  Math.sin(x * 1.7 * k + 1.3) * Math.sin(y * 2.1 * k + 0.7) * Math.sin(z * 1.9 * k + 2.1) + 0.5 * Math.sin(x * 4.3 * k + z * 3.1 * k) * Math.sin(y * 3.7 * k + 1.1);

const batuGeo = (r: number, seed: number, kasar = 0.18, rinci = 5) => {
  const g = new THREE.IcosahedronGeometry(r, rinci);
  const p = g.attributes.position;
  const o = acak(seed)() * 10;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
    const n = v.clone().normalize();
    const d = 1 + kasar * derau(n.x + o, n.y, n.z - o, 1.2) + 0.05 * derau(n.x * 3, n.y * 3 + o, n.z * 3, 2.5);
    v.copy(n.multiplyScalar(r * d));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // normal halus: hitung di salinan yang titiknya digabung, lalu salin balik per posisi (uv tetap utuh)
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', p.clone());
  const mg = mergeVertices(m, 1e-4);
  mg.computeVertexNormals();
  const key = (x: number, y: number, z: number) => `${Math.round(x * 1e3)},${Math.round(y * 1e3)},${Math.round(z * 1e3)}`;
  const peta = new Map<string, number>();
  const mp = mg.attributes.position;
  for (let i = 0; i < mp.count; i++) peta.set(key(mp.getX(i), mp.getY(i), mp.getZ(i)), i);
  const mn = mg.attributes.normal;
  const nr = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const j = peta.get(key(p.getX(i), p.getY(i), p.getZ(i)));
    if (j !== undefined) nr.setXYZ(i, mn.getX(j), mn.getY(j), mn.getZ(j));
  }
  nr.needsUpdate = true;
  return g;
};

// posisi dan putaran batu penutup untuk nilai geser
export const letakBatu = (geser: number) => {
  const dx = geser * 2.35;
  return {p: [MULUT[0] + dx, R_BATU * 0.92, MULUT[2] + 0.25 + geser * 0.15] as V3, rotZ: -dx / R_BATU};
};

// jatuh 0..1: batu menggelinding turun dari lereng sampai menutup mulut (1 = sudah menutup)
export const BatuPenutup: React.FC<{geser: number; jatuh?: number}> = ({geser, jatuh = 1}) => {
  const geo = useMemo(() => batuGeo(R_BATU, 7, 0.12), []);
  const l0 = letakBatu(geser);
  const u = Math.min(1, Math.max(0, jatuh));
  const e = u * u; // makin cepat saat turun (gravitasi)
  const atas: V3 = [3.4, 3.6, -4.4];
  const pantul = u >= 1 ? 0 : Math.max(0, Math.sin(u * Math.PI * 3) * 0.12 * u);
  const l = u >= 1 ? l0 : {p: [atas[0] + (l0.p[0] - atas[0]) * e, atas[1] + (l0.p[1] - atas[1]) * e + pantul, atas[2] + (l0.p[2] - atas[2]) * e] as V3, rotZ: l0.rotZ + (1 - e) * 3.0};
  return (
    <mesh geometry={geo} position={l.p} rotation={[0.2, 0.4, l.rotZ]} scale={[1.1, 0.95, 0.85]} castShadow receiveShadow>
      <BahanPH nama="old_sandstone_02" ulang={[2, 2]} tint="#B89878" normal={1.4} />
    </mesh>
  );
};

/* ---------- bukit dan mulut gua dari luar ---------- */
export const GuaLuar3D: React.FC<{geser: number; jatuh?: number}> = ({geser, jatuh = 1}) => {
  const bukit = useMemo(() => {
    const g = batuGeo(1, 3, 0.22);
    g.scale(6.5, 4.2, 5.2);
    return g;
  }, []);
  const tebing = useMemo(() => [batuGeo(1, 11, 0.25), batuGeo(1, 13, 0.25), batuGeo(1, 17, 0.25)], []);
  const kerikil = useMemo(() => {
    const r = acak(29);
    return Array.from({length: 26}).map(() => ({p: [(r() - 0.5) * 9, 0, MULUT[2] + 0.6 + r() * 4] as V3, s: 0.06 + r() * 0.22, k: Math.floor(r() * 3)}));
  }, []);
  return (
    <group>
      <mesh geometry={bukit} position={[0, 0.2, -7.6]} castShadow receiveShadow>
        <BahanPH nama="old_sandstone_02" ulang={[6, 4]} tint="#C7A47C" normal={1.5} />
      </mesh>
      {/* bongkah tebing di kiri-kanan mulut */}
      <mesh geometry={tebing[0]} position={[-2.6, 1.1, -3.6]} scale={[1.8, 1.9, 1.5]} castShadow receiveShadow>
        <BahanPH nama="old_sandstone_02" ulang={[2, 2]} tint="#BE9A72" normal={1.5} />
      </mesh>
      <mesh geometry={tebing[1]} position={[2.9, 1.0, -3.9]} scale={[2.0, 1.7, 1.5]} castShadow receiveShadow>
        <BahanPH nama="old_sandstone_02" ulang={[2, 2]} tint="#C3A077" normal={1.5} />
      </mesh>
      <mesh geometry={tebing[2]} position={[0.2, 2.6, -3.9]} scale={[2.2, 1.0, 1.2]} castShadow receiveShadow>
        <BahanPH nama="old_sandstone_02" ulang={[2, 1]} tint="#BB966E" normal={1.5} />
      </mesh>
      {/* lubang gelap mulut gua */}
      <mesh position={[MULUT[0], R_MULUT * 0.95, MULUT[2] - 0.35]}>
        <circleGeometry args={[R_MULUT * 1.05, 32]} />
        <meshBasicMaterial color="#0B0705" />
      </mesh>
      <mesh position={[MULUT[0], 0.4, MULUT[2] - 0.6]}>
        <boxGeometry args={[R_MULUT * 2.1, 0.8, 1.2]} />
        <meshBasicMaterial color="#0B0705" />
      </mesh>
      <BatuPenutup geser={geser} jatuh={jatuh} />
      {kerikil.map((k, i) => (
        <mesh key={i} geometry={tebing[k.k]} position={[k.p[0], k.s * 0.4, k.p[2]]} scale={k.s} castShadow receiveShadow>
          <meshStandardMaterial color="#A88A68" roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- di dalam gua ---------- */
// rongga: bola sisi dalam yang dipipihkan, terbuka ke arah +z (mulut). Lantai pasir. Pelita kecil di tengah.
export const PUSAT_GUA: V3 = [0, 0, -5.6];
export const GuaDalam3D: React.FC<{geser: number; f: number; pelita?: boolean; pagi?: boolean}> = ({geser, f, pelita = true, pagi}) => {
  const rongga = useMemo(() => {
    // sphere dengan lubang di depan: phi penuh, tetapi bagian depan (sudut kecil dari +z) dibuang lewat alpha di shader? cukup pakai SphereGeometry lalu buang segitiga yang menghadap mulut
    const g = batuGeo(1, 5, 0.12, 32);
    const p = g.attributes.position;
    const nn = g.attributes.normal;
    const uv = g.attributes.uv;
    const simpan: number[] = [];
    const sn: number[] = [];
    const su: number[] = [];
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
      const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
      const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      // buang segitiga di depan-bawah (arah mulut) supaya ada lubang
      const lubang = cz > 0.72 && Math.hypot(cx, cy + 0.15) < 0.42;
      if (lubang) continue;
      for (let k = 0; k < 3; k++) {
        simpan.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
        sn.push(nn.getX(i + k), nn.getY(i + k), nn.getZ(i + k));
        su.push(uv.getX(i + k), uv.getY(i + k));
      }
    }
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute(simpan, 3));
    h.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3));
    h.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
    h.scale(3.0, 2.3, 2.8);
    return h;
  }, []);
  const bibir = useMemo(() => {
    // cincin batu tak beraturan: torus yang permukaannya diberi derau
    const g = new THREE.TorusGeometry(1, 0.27, 18, 96);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(y, x);
      const c = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
      const d = new THREE.Vector3(x, y, z).sub(c);
      const k = 1 + 0.35 * derau(x * 2, y * 2, z * 3, 1.3) + 0.15 * Math.sin(a * 9);
      const v = c.add(d.multiplyScalar(k));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const l = letakBatu(geser);
  const nyala = 1 + 0.12 * Math.sin(f / 4.3) + 0.06 * Math.sin(f / 1.7);
  const celah = Math.min(1, geser * 1.4);
  return (
    <group>
      <mesh geometry={rongga} position={[PUSAT_GUA[0], 0.95, PUSAT_GUA[2]]} receiveShadow castShadow>
        <BahanPH nama="old_sandstone_02" ulang={[4, 3]} tint="#9C7C5C" normal={1.6} side={THREE.BackSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, PUSAT_GUA[2]]} receiveShadow>
        <circleGeometry args={[3.2, 40]} />
        <BahanPH nama="gravelly_sand" ulang={[4, 4]} tint="#B89C78" />
      </mesh>
      {/* bibir batu di tepi lubang: menutupi tepi rongga yang bergerigi */}
      <mesh geometry={bibir} position={[0, 0.6, -3.62]} scale={[1.3, 1.0, 1]} castShadow receiveShadow>
        <BahanPH nama="old_sandstone_02" ulang={[6, 1]} tint="#6E5640" normal={1.6} />
      </mesh>
      {/* batu dari dalam, menutupi lubang */}
      <BatuPenutup geser={geser} />
      {/* terang di luar: hanya tampak lewat celah */}
      <mesh position={[0, 1.5, MULUT[2] + 3]}>
        <planeGeometry args={[14, 8]} />
        <meshBasicMaterial color={pagi ? '#FFF2D6' : '#2A3550'} toneMapped={false} fog={false} side={THREE.DoubleSide} />
      </mesh>
      {celah > 0 && (
        <>
          <BerkasCahaya p={[l.p[0] - R_BATU - 0.1, 1.1, MULUT[2] - 1.2]} rot={[0.35, 0.25, 0]} w={0.5 + 1.6 * celah} h={3.4} opa={(pagi ? 0.22 : 0.1) * celah} />
          <pointLight position={[MULUT[0] - 0.4, 1.2, MULUT[2] - 0.6]} intensity={(pagi ? 6 : 1.5) * celah} distance={8} decay={1.6} color={pagi ? '#FFE6B8' : '#A8B8E0'} />
        </>
      )}
      {pelita && (
        <group position={[PUSAT_GUA[0], 0, PUSAT_GUA[2] + 0.5]}>
          <mesh position={[0, 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 0.08, 16]} />
            <meshStandardMaterial color="#7A4A2A" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.13 + 0.01 * Math.sin(f / 3), 0]} scale={[1, 1.6 * nyala, 1]}>
            <sphereGeometry args={[0.022, 10, 8]} />
            <meshBasicMaterial color="#FFD27A" toneMapped={false} />
          </mesh>
          <Pendar p={[0, 0.15, 0]} s={0.7 * nyala} opa={0.75} warna="#FFC56A" />
          <pointLight position={[0, 0.35, 0]} intensity={5.5 * nyala} distance={7} decay={1.7} color="#FFB45C" castShadow shadow-mapSize={[1024, 1024]} />
        </group>
      )}
    </group>
  );
};
