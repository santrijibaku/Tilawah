import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BahanPH} from './PolyHaven';

// Terrain gurun: tanah bergelombang dengan riak pasir dan bukit pasir (punggung tajam, sisi landai dan curam).
// Area tengah (tempat tokoh berdiri) dibuat rata supaya kaki tidak melayang atau tenggelam.

// derau halus yang tetap (tanpa acak) supaya tiap render sama persis
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const derau = (x: number, y: number) => {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, y: number) => derau(x, y) * 0.55 + derau(x * 2.1, y * 2.1) * 0.28 + derau(x * 4.3, y * 4.3) * 0.17;
const ss = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// tinggi tanah di (x, z): riak kecil di mana-mana, gelombang besar hanya di luar area tengah
export const tinggiGurun = (x: number, z: number, rataX = 7, rataZ = 6) => {
  const r = Math.hypot(x / rataX, z / rataZ);
  const luar = ss(1, 2.2, r);
  const lengkung = 0.8 * derau(x * 0.15, z * 0.15);
  const riak = 0.012 * Math.sin(x * 4.2 + z * 1.3 + lengkung * 6) * (0.4 + 0.6 * luar);
  const gelombang = luar * (1.1 * (fbm(x * 0.06 + 3, z * 0.06) - 0.35) + 0.25 * fbm(x * 0.2, z * 0.2));
  return riak + Math.max(-0.2, gelombang);
};

export const TanahGurun: React.FC<{ukuran?: number; warna?: string; rataX?: number; rataZ?: number}> = ({ukuran = 120, warna = '#E7C995', rataX = 7, rataZ = 6}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(ukuran, ukuran, 260, 260);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, tinggiGurun(p.getX(i), p.getZ(i), rataX, rataZ));
    g.computeVertexNormals();
    return g;
  }, [ukuran, rataX, rataZ]);
  return (
    <mesh geometry={geo} receiveShadow>
      <BahanPH nama="gravelly_sand" ulang={[ukuran / 2.5, ukuran / 2.5]} tint={warna} normal={1.2} />
    </mesh>
  );
};

// bukit pasir: punggung memanjang, sisi angin landai, sisi balik curam
export const BukitPasir: React.FC<{p: [number, number, number]; lebar: number; tinggi: number; rot?: number; warna?: string}> = ({p, lebar, tinggi, rot = 0, warna = '#E2BE85'}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(lebar * 2.4, lebar * 1.6, 120, 80);
    g.rotateX(-Math.PI / 2);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), z = q.getZ(i);
      const rx = lebar, rz = z > 0 ? lebar * 0.55 : lebar * 0.22;
      // punggung melengkung seperti bulan sabit
      const zz = z + 0.18 * lebar * Math.pow(x / lebar, 2);
      const d = Math.hypot(x / rx, (zz > 0 ? zz / rz : zz / (lebar * 0.22)));
      let h = tinggi * Math.pow(Math.max(0, 1 - d), 1.25);
      h += 0.03 * tinggi * Math.sin(x * 3 + z * 1.2) * ss(0, 0.5, h / tinggi);
      q.setY(i, h - 0.05);
    }
    g.computeVertexNormals();
    return g;
  }, [lebar, tinggi]);
  return (
    <mesh geometry={geo} position={p} rotation={[0, rot, 0]} receiveShadow castShadow>
      <BahanPH nama="gravelly_sand" ulang={[lebar, lebar * 0.7]} tint={warna} normal={0.8} />
    </mesh>
  );
};
