import React, {useMemo} from 'react';
import {continueRender, delayRender} from 'remotion';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BatuPasir, Pendar, fbm, getTenun} from './Detail3D';
import {BahanPH} from './PolyHaven';

// Objek 3D versi realistis: bentuk halus (profil putar, sudut membulat), tekstur prosedural berlapis
// (noise, serat, anyaman, bulu) dengan peta tonjolan, bahan logam/kaca/air yang memantulkan lingkungan.

type V3 = [number, number, number];
const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

type Tex = {map: THREE.CanvasTexture; bump: THREE.CanvasTexture};
const cache: Record<string, Tex> = {};
const kanvas = (key: string, W: number, H: number, gambar: (m: CanvasRenderingContext2D, b: CanvasRenderingContext2D, r: () => number) => void, ulang: [number, number] = [1, 1], seed = 1): Tex => {
  if (cache[key]) return cache[key];
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  };
  const cm = mk();
  const cb = mk();
  const m = cm.getContext('2d')!;
  const b = cb.getContext('2d')!;
  b.fillStyle = '#808080';
  b.fillRect(0, 0, W, H);
  gambar(m, b, rng(seed));
  const t = (c: HTMLCanvasElement, srgb: boolean) => {
    const x = new THREE.CanvasTexture(c);
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.repeat.set(ulang[0], ulang[1]);
    x.anisotropy = 8;
    if (srgb) x.colorSpace = THREE.SRGBColorSpace;
    return x;
  };
  return (cache[key] = {map: t(cm, true), bump: t(cb, false)});
};
const rgbS = (c: THREE.Color, v: number, a = 1) => `rgba(${Math.round(Math.min(255, c.r * 255 * v))},${Math.round(Math.min(255, c.g * 255 * v))},${Math.round(Math.min(255, c.b * 255 * v))},${a})`;

// serat kayu memanjang ke arah x kanvas
const kayu = (warna: string, seed = 3, ulang: [number, number] = [1, 1]) =>
  kanvas(`kayu-${warna}-${seed}-${ulang}`, 1024, 256, (m, b, r) => {
    const c = new THREE.Color(warna);
    m.fillStyle = rgbS(c, 1);
    m.fillRect(0, 0, 1024, 256);
    fbm(m, 1024, 256, seed, 4, 0.18, 'rgb(255,225,180)', 'rgb(60,35,15)');
    for (let k = 0; k < 220; k++) {
      const y = r() * 256;
      const dark = r() > 0.4;
      m.strokeStyle = dark ? rgbS(c, 0.62, 0.18 + r() * 0.25) : rgbS(c, 1.25, 0.12 + r() * 0.15);
      m.lineWidth = 0.6 + r() * 2.2;
      m.beginPath();
      m.moveTo(0, y);
      const amp = 2 + r() * 5;
      for (let x = 0; x <= 1024; x += 32) m.lineTo(x, y + Math.sin(x / (60 + r() * 30) + k) * amp);
      m.stroke();
      b.strokeStyle = dark ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.2)';
      b.lineWidth = m.lineWidth;
      b.beginPath();
      b.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 32) b.lineTo(x, y + Math.sin(x / 70 + k) * amp);
      b.stroke();
    }
    // mata kayu
    for (let k = 0; k < 3; k++) {
      const x = r() * 1024;
      const y = r() * 256;
      for (let i = 6; i > 0; i--) {
        m.strokeStyle = rgbS(c, 0.5 + i * 0.05, 0.35);
        m.lineWidth = 1.5;
        m.beginPath();
        m.ellipse(x, y, i * 5, i * 2.2, 0, 0, Math.PI * 2);
        m.stroke();
      }
    }
  }, ulang, seed);

/* ------------------------------------------------------------------ guci tanah liat */
const profil = (pts: [number, number][], n = 90) => {
  const cur = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  return cur.getPoints(n).map((p) => new THREE.Vector2(Math.max(0.0005, p.x), p.y));
};
const tanahLiat = (warna: string) =>
  kanvas(`liat-${warna}`, 512, 1024, (m, b, r) => {
    const c = new THREE.Color(warna);
    const g = m.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, rgbS(c, 1.12));
    g.addColorStop(0.55, rgbS(c, 1));
    g.addColorStop(0.92, rgbS(c, 0.78));
    g.addColorStop(1, rgbS(c, 0.62));
    m.fillStyle = g;
    m.fillRect(0, 0, 512, 1024);
    fbm(m, 512, 1024, 5, 5, 0.25, 'rgb(255,230,195)', 'rgb(80,40,15)');
    fbm(b, 512, 1024, 6, 5, 0.3, '#ffffff', '#000000');
    // cincin putaran roda tembikar
    for (let y = 0; y < 1024; y += 3 + r() * 5) {
      m.fillStyle = `rgba(${r() > 0.5 ? '255,235,205' : '70,35,12'},${0.04 + r() * 0.05})`;
      m.fillRect(0, y, 512, 1 + r() * 2);
      b.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.1 + r() * 0.12})`;
      b.fillRect(0, y, 512, 1.5);
    }
    // pita hias di bahu guci: dua garis + zig-zag (cat tanah gelap)
    const yb = 1024 * 0.36;
    m.fillStyle = 'rgba(55,28,12,0.75)';
    m.fillRect(0, yb, 512, 7);
    m.fillRect(0, yb + 46, 512, 5);
    m.strokeStyle = 'rgba(55,28,12,0.7)';
    m.lineWidth = 4;
    m.beginPath();
    for (let i = 0; i <= 16; i++) m.lineTo(i * 32, yb + (i % 2 ? 14 : 38));
    m.stroke();
    // noda debu dan aus
    for (let k = 0; k < 500; k++) {
      m.fillStyle = `rgba(230,210,170,${0.05 + r() * 0.08})`;
      m.fillRect(r() * 512, 1024 * (0.8 + r() * 0.2), 2 + r() * 6, 1 + r() * 3);
    }
  });
export const Guci3D: React.FC<{p: V3; s?: number; warna?: string; rotY?: number}> = ({p, s = 1, warna = '#A8663C', rotY = 0}) => {
  const geo = useMemo(
    () =>
      new THREE.LatheGeometry(
        profil([
          [0.0, 0.0],
          [0.13, 0.004],
          [0.2, 0.035],
          [0.27, 0.15],
          [0.3, 0.3],
          [0.27, 0.46],
          [0.18, 0.58],
          [0.12, 0.66],
          [0.115, 0.72],
          [0.15, 0.76],
          [0.162, 0.78],
          [0.148, 0.79],
          [0.118, 0.765],
          [0.105, 0.71],
        ]),
        56,
      ),
    [],
  );
  const t = tanahLiat(warna);
  return (
    <group position={p} scale={s} rotation={[0, rotY, 0]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={0.8} roughness={0.88} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.108, 24]} />
        <meshStandardMaterial color="#1E120A" roughness={1} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ bangku kayu */
export const Bangku3D: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => {
  const g = useMemo(
    () => ({
      papan: new RoundedBoxGeometry(1.5, 0.045, 0.15, 3, 0.012),
      kaki: new RoundedBoxGeometry(0.075, 0.4, 0.075, 3, 0.012),
      palang: new RoundedBoxGeometry(0.05, 0.05, 0.42, 2, 0.01),
      palang2: new RoundedBoxGeometry(1.3, 0.05, 0.05, 2, 0.01),
    }),
    [],
  );
  const t = kayu('#7A5330', 4);
  const t2 = kayu('#5E3F24', 9);
  void t;
  const bahan = <BahanPH nama="dark_wood" ulang={[1.5, 0.3]} tint="#B9A48C" />;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {[-0.165, 0, 0.165].map((z, i) => (
        <mesh key={z} geometry={g.papan} position={[0, 0.44 + (i === 1 ? 0.002 : 0), z]} rotation={[0, i * 0.004, 0]} castShadow receiveShadow>
          {bahan}
        </mesh>
      ))}
      {[[-0.62, -0.18], [-0.62, 0.18], [0.62, -0.18], [0.62, 0.18]].map(([x, z]) => (
        <mesh key={`${x}${z}`} geometry={g.kaki} position={[x, 0.2, z]} castShadow receiveShadow>
          <BahanPH nama="dark_wood" ulang={[0.3, 1]} tint="#98846E" />
        </mesh>
      ))}
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} geometry={g.palang} position={[x, 0.12, 0]} castShadow>
          <BahanPH nama="dark_wood" ulang={[0.3, 1]} tint="#98846E" />
        </mesh>
      ))}
      <mesh geometry={g.palang2} position={[0, 0.12, 0]} castShadow>
        <BahanPH nama="dark_wood" ulang={[0.3, 1]} tint="#98846E" />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ keranjang anyaman + kurma */
const anyaman = () =>
  kanvas('anyaman', 512, 256, (m, b, r) => {
    m.fillStyle = '#5E4422';
    m.fillRect(0, 0, 512, 256);
    b.fillStyle = '#202020';
    b.fillRect(0, 0, 512, 256);
    const kolom = 16;
    const baris = 16;
    const cw = 512 / kolom;
    const rh = 256 / baris;
    for (let j = 0; j < baris; j++)
      for (let i = 0; i < kolom; i++) {
        const atas = (i + j) % 2 === 0;
        const x = i * cw;
        const y = j * rh;
        const v = 0.9 + r() * 0.2;
        const g = m.createLinearGradient(0, y, 0, y + rh);
        const base = atas ? [176, 140, 84] : [150, 116, 66];
        const cc = (k: number) => `rgb(${Math.round(base[0] * v * k)},${Math.round(base[1] * v * k)},${Math.round(base[2] * v * k)})`;
        g.addColorStop(0, cc(0.7));
        g.addColorStop(0.5, cc(1.08));
        g.addColorStop(1, cc(0.7));
        m.fillStyle = g;
        m.fillRect(x + 1, y + 1, cw - 2, rh - 2);
        const gb = b.createLinearGradient(atas ? 0 : x, atas ? y : 0, atas ? 0 : x + cw, atas ? y + rh : 0);
        gb.addColorStop(0, '#404040');
        gb.addColorStop(0.5, atas ? '#F0F0F0' : '#B0B0B0');
        gb.addColorStop(1, '#404040');
        b.fillStyle = gb;
        b.fillRect(x + 1, y + 1, cw - 2, rh - 2);
        // serat daun
        for (let k = 0; k < 3; k++) {
          m.strokeStyle = 'rgba(80,55,25,0.25)';
          m.lineWidth = 0.8;
          m.beginPath();
          const yy = y + 3 + r() * (rh - 6);
          m.moveTo(x + 2, yy);
          m.lineTo(x + cw - 2, yy + (r() - 0.5) * 2);
          m.stroke();
        }
      }
  }, [6, 2]);
const kurmaTex = () =>
  kanvas('kurma', 256, 256, (m, b) => {
    m.fillStyle = '#5A2A12';
    m.fillRect(0, 0, 256, 256);
    fbm(m, 256, 256, 12, 5, 0.4, 'rgb(150,70,30)', 'rgb(30,12,5)');
    fbm(b, 256, 256, 13, 6, 0.6, '#ffffff', '#000000');
  });
export const Keranjang3D: React.FC<{p: V3; isi?: boolean}> = ({p, isi = true}) => {
  const geo = useMemo(
    () =>
      new THREE.LatheGeometry(
        profil([
          [0.0, 0.015],
          [0.18, 0.0],
          [0.26, 0.03],
          [0.3, 0.12],
          [0.325, 0.24],
          [0.335, 0.31],
        ]),
        48,
      ),
    [],
  );
  const kurma = useMemo(() => {
    const r = rng(7);
    const gs: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 34; i++) {
      const rr = 0.27 * Math.sqrt(r());
      const a = r() * Math.PI * 2;
      const g = new THREE.SphereGeometry(1, 12, 9);
      g.scale(0.022, 0.02, 0.04);
      g.rotateY(r() * Math.PI);
      g.rotateX((r() - 0.5) * 0.6);
      g.translate(Math.cos(a) * rr, 0.29 + 0.07 * (1 - (rr / 0.27) ** 2) + r() * 0.015, Math.sin(a) * rr);
      gs.push(g);
    }
    return mergeGeometries(gs)!;
  }, []);
  const t = anyaman();
  const tk = kurmaTex();
  return (
    <group position={p}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={1.6} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.312, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.335, 0.017, 10, 56]} />
        <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={1.2} color="#C9A46A" roughness={0.9} />
      </mesh>
      {isi && (
        <>
          <mesh position={[0, 0.285, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.32, 32]} />
            <meshStandardMaterial color="#3A1C0C" roughness={0.8} />
          </mesh>
          <mesh geometry={kurma} castShadow>
            <meshStandardMaterial map={tk.map} bumpMap={tk.bump} bumpScale={1.5} roughness={0.38} />
          </mesh>
        </>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ kantong dinar (kain) */
export const Kantong3D: React.FC<{p: V3; s?: number; f: number}> = ({p, s = 1, f}) => {
  const geo = useMemo(() => {
    const pts = profil([
      [0.0, -0.155],
      [0.055, -0.15],
      [0.085, -0.12],
      [0.092, -0.08],
      [0.078, -0.04],
      [0.042, -0.012],
      [0.024, 0.0],
      [0.03, 0.018],
      [0.05, 0.035],
      [0.044, 0.042],
    ]);
    const g = new THREE.LatheGeometry(pts, 48);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const a = Math.atan2(z, x);
      // lipatan kerut di leher kantong, makin halus ke bawah
      const k = Math.exp(-(((y + 0.0) / 0.035) ** 2)) * 0.22 + Math.max(0, (y + 0.06) / 0.06) * 0.06;
      const w = 1 + k * Math.sin(a * 11) + 0.02 * Math.sin(a * 3 + y * 40);
      pos.setX(i, x * w);
      pos.setZ(i, z * w);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group position={p} scale={s} rotation={[0, 0, Math.sin(f / 9) * 0.04]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color="#B39463" roughness={0.92} bumpMap={getTenun()} bumpScale={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.031, 0.006, 8, 32]} />
        <meshStandardMaterial color="#4A2C16" roughness={0.7} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[0.02 * k, -0.03, 0.022]} rotation={[0.2, 0, 0.25 * k]}>
          <capsuleGeometry args={[0.003, 0.05, 4, 6]} />
          <meshStandardMaterial color="#4A2C16" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ lentera besi + kaca */
export const Lentera3D: React.FC<{p: V3; f: number}> = ({p, f}) => {
  const besi = <meshStandardMaterial color="#2A2320" metalness={0.85} roughness={0.38} />;
  const kuningan = <meshStandardMaterial color="#B88A3E" metalness={0.9} roughness={0.3} />;
  const nyala = 1.6 + Math.sin(f / 6) * 0.2 + Math.sin(f / 2.3) * 0.08;
  return (
    <group position={p}>
      {/* alas batu */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 0.24, 0.3]} />
        <BatuPasir warna="#CDB085" baris={3} ulang={[0.3, 0.3]} seed={51} bump={1.4} />
      </mesh>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 2.0, 12]} />
        {besi}
      </mesh>
      {[0.5, 1.9].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <torusGeometry args={[0.045, 0.012, 8, 16]} />
          {kuningan}
        </mesh>
      ))}
      {/* lengan gantungan */}
      <mesh position={[0.16, 2.18, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 0.34, 8]} />
        {besi}
      </mesh>
      <group position={[0.3, 1.9, 0]} rotation={[0, 0, Math.sin(f / 23) * 0.03]}>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 0.1, 6]} />
          {besi}
        </mesh>
        {/* atap kubah */}
        <mesh position={[0, 0.14, 0]} castShadow>
          <coneGeometry args={[0.13, 0.12, 6]} />
          {kuningan}
        </mesh>
        <mesh position={[0, 0.215, 0]}>
          <sphereGeometry args={[0.02, 10, 8]} />
          {kuningan}
        </mesh>
        {/* rangka enam sisi */}
        {Array.from({length: 6}, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.1, -0.03, Math.sin(a) * 0.1]} castShadow>
              <boxGeometry args={[0.012, 0.3, 0.012]} />
              {besi}
            </mesh>
          );
        })}
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.112, 0.112, 0.02, 6]} />
          {besi}
        </mesh>
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[0.105, 0.08, 0.03, 6]} />
          {besi}
        </mesh>
        {/* kaca dan api */}
        <mesh position={[0, -0.03, 0]}>
          <cylinderGeometry args={[0.095, 0.095, 0.26, 6, 1, true]} />
          <meshStandardMaterial color="#FFE6B0" emissive="#FFB850" emissiveIntensity={0.35 * nyala} transparent opacity={0.55} roughness={0.1} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.06, 0]} scale={[1, 1.7, 1]}>
          <sphereGeometry args={[0.025, 10, 8]} />
          <meshStandardMaterial color="#FFF2C8" emissive="#FFC060" emissiveIntensity={2.4 * nyala} toneMapped={false} />
        </mesh>
        <pointLight position={[0, -0.05, 0]} color="#FFC766" intensity={4 * nyala} distance={4} decay={2} />
        <Pendar p={[0, -0.04, 0]} s={0.55} opa={0.4} />
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ kambing */
const bulu = (warna: string, belang: string, seed: number) =>
  kanvas(`bulu-${warna}-${belang}-${seed}`, 512, 512, (m, b, r) => {
    const c = new THREE.Color(warna);
    m.fillStyle = rgbS(c, 1);
    m.fillRect(0, 0, 512, 512);
    // belang lembut
    for (let k = 0; k < 3; k++) {
      const x = r() * 512;
      const y = r() * 512;
      const rr = 60 + r() * 120;
      const g = m.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, belang);
      g.addColorStop(0.7, belang);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      m.globalAlpha = 0.6;
      m.fillStyle = g;
      m.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      m.globalAlpha = 1;
    }
    fbm(m, 512, 512, seed, 4, 0.2, 'rgb(255,250,235)', 'rgb(60,45,30)');
    // helai bulu
    for (let k = 0; k < 14000; k++) {
      const x = r() * 512;
      const y = r() * 512;
      const L = 4 + r() * 9;
      const dark = r() > 0.5;
      m.strokeStyle = dark ? `rgba(40,28,18,${0.08 + r() * 0.12})` : `rgba(255,248,230,${0.08 + r() * 0.12})`;
      m.lineWidth = 0.8;
      m.beginPath();
      m.moveTo(x, y);
      m.lineTo(x + (r() - 0.5) * 3, y + L);
      m.stroke();
      b.strokeStyle = dark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.3)';
      b.lineWidth = 1;
      b.beginPath();
      b.moveTo(x, y);
      b.lineTo(x + (r() - 0.5) * 3, y + L);
      b.stroke();
    }
  }, [2, 2], seed);
let _badanK: THREE.LatheGeometry | null = null;
const badanKambing = () =>
  (_badanK ??= new THREE.LatheGeometry(
    profil([
      [0.0, -0.47],
      [0.1, -0.45],
      [0.17, -0.37],
      [0.2, -0.22],
      [0.205, -0.02],
      [0.2, 0.16],
      [0.18, 0.3],
      [0.13, 0.4],
      [0.0, 0.45],
    ]),
    32,
  ));
export const Kambing3D: React.FC<{p: V3; rotY: number; f: number; warna?: string; belang?: string; seed?: number}> = ({p, rotY, f, warna = '#E8DECB', belang = '#CDB89A', seed = 1}) => {
  const t = bulu(warna, belang, seed);
  const kulit = <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={1.2} roughness={1} />;
  const tanduk = useMemo(() => {
    const cur = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.06, -0.03), new THREE.Vector3(0, 0.09, -0.09), new THREE.Vector3(0, 0.07, -0.14)]);
    const g = new THREE.TubeGeometry(cur, 16, 0.011, 8, false);
    // meruncing ke ujung
    const pos = g.attributes.position;
    const pts = cur.getSpacedPoints(16);
    for (let i = 0; i < pos.count; i++) {
      const seg = Math.floor(i / 9);
      const u = seg / 16;
      const c0 = pts[Math.min(16, seg)];
      const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(c0).multiplyScalar(1 - u * 0.75).add(c0);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const makan = (Math.sin(f / 47 + seed) + 1) / 2; // 0 = tegak, 1 = merumput
  const leher = -0.9 + 1.5 * makan;
  const ekor = Math.sin(f / 5 + seed) * 0.25;
  const kaki = (x: number, z: number, belakang: boolean) => (
    <group position={[x, 0.42, z]}>
      <mesh position={[0, -0.09, 0]} rotation={[belakang ? -0.12 : 0.05, 0, 0]} castShadow>
        <capsuleGeometry args={[belakang ? 0.05 : 0.042, 0.12, 6, 10]} />
        {kulit}
      </mesh>
      <mesh position={[0, -0.27, belakang ? -0.025 : 0.005]} castShadow>
        <capsuleGeometry args={[0.022, 0.2, 4, 8]} />
        {kulit}
      </mesh>
      <mesh position={[0, -0.395, belakang ? -0.03 : 0.012]} castShadow>
        <cylinderGeometry args={[0.022, 0.028, 0.045, 10]} />
        <meshStandardMaterial color="#2B241F" roughness={0.6} />
      </mesh>
    </group>
  );
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* badan: profil putar (dada lebih dalam, pinggul membulat) */}
      <mesh geometry={badanKambing()} position={[0, 0.57, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.95, 1, 1.08]} castShadow receiveShadow>
        {kulit}
      </mesh>
      {kaki(-0.1, 0.27, false)}
      {kaki(0.1, 0.27, false)}
      {kaki(-0.1, -0.27, true)}
      {kaki(0.1, -0.27, true)}
      {/* ekor */}
      <mesh position={[0, 0.72, -0.43]} rotation={[-0.9, ekor, 0]} castShadow>
        <coneGeometry args={[0.03, 0.12, 8]} />
        {kulit}
      </mesh>
      {/* leher + kepala (berputar dari pangkal leher) */}
      <group position={[0, 0.66, 0.32]} rotation={[leher, Math.sin(f / 61) * 0.2, 0]}>
        <mesh position={[0, 0.0, 0.12]} rotation={[Math.PI / 2, 0, 0]} scale={[0.85, 1, 1]} castShadow>
          <capsuleGeometry args={[0.075, 0.18, 6, 12]} />
          {kulit}
        </mesh>
        <group position={[0, 0.02, 0.27]} rotation={[0.9, 0, 0]}>
          <mesh scale={[0.072, 0.075, 0.085]} castShadow>
            <sphereGeometry args={[1, 18, 14]} />
            {kulit}
          </mesh>
          {/* moncong */}
          <mesh position={[0, -0.025, 0.09]} rotation={[Math.PI / 2 + 0.15, 0, 0]} scale={[0.85, 1, 0.8]} castShadow>
            <capsuleGeometry args={[0.042, 0.08, 6, 12]} />
            {kulit}
          </mesh>
          <mesh position={[0, -0.04, 0.145]} scale={[0.036, 0.026, 0.02]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#3A2E2A" roughness={0.5} />
          </mesh>
          {/* jenggot */}
          <mesh position={[0, -0.1, 0.07]} rotation={[0.3, 0, 0]}>
            <coneGeometry args={[0.018, 0.07, 8]} />
            {kulit}
          </mesh>
          {/* telinga menjuntai */}
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.075, 0.01, -0.01]} rotation={[0.2, 0, k * 1.1]} scale={[0.02, 0.065, 0.035]} castShadow>
              <sphereGeometry args={[1, 12, 10]} />
              {kulit}
            </mesh>
          ))}
          {[-1, 1].map((k) => (
            <mesh key={'t' + k} geometry={tanduk} position={[k * 0.035, 0.06, -0.01]} rotation={[0, 0, -k * 0.25]} castShadow>
              <meshStandardMaterial color="#5C5248" roughness={0.55} bumpMap={t.bump} bumpScale={0.6} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ palem kurma */
const kulitPalem = () =>
  kanvas('kulit-palem', 512, 256, (m, b, r) => {
    m.fillStyle = '#6E5233';
    m.fillRect(0, 0, 512, 256);
    // pangkal pelepah bersisik (belah ketupat), sepanjang batang = sumbu x kanvas
    const sx = 32;
    const sy = 32;
    for (let i = -1; i < 512 / sx + 1; i++)
      for (let j = -1; j < 256 / sy + 1; j++) {
        const x = i * sx;
        const y = j * sy + (i % 2 ? sy / 2 : 0);
        const v = 0.85 + r() * 0.3;
        m.fillStyle = `rgb(${Math.round(120 * v)},${Math.round(92 * v)},${Math.round(60 * v)})`;
        m.beginPath();
        m.moveTo(x, y);
        m.lineTo(x + sx * 0.6, y - sy * 0.5);
        m.lineTo(x + sx * 1.1, y);
        m.lineTo(x + sx * 0.6, y + sy * 0.5);
        m.closePath();
        m.fill();
        m.strokeStyle = 'rgba(40,25,12,0.6)';
        m.lineWidth = 2;
        m.stroke();
        const g = b.createLinearGradient(x, 0, x + sx * 1.1, 0);
        g.addColorStop(0, '#303030');
        g.addColorStop(0.7, '#E0E0E0');
        g.addColorStop(1, '#202020');
        b.fillStyle = g;
        b.beginPath();
        b.moveTo(x, y);
        b.lineTo(x + sx * 0.6, y - sy * 0.5);
        b.lineTo(x + sx * 1.1, y);
        b.lineTo(x + sx * 0.6, y + sy * 0.5);
        b.closePath();
        b.fill();
      }
    fbm(m, 512, 256, 21, 4, 0.2, 'rgb(220,190,150)', 'rgb(40,25,10)');
  }, [10, 1]);
const buatPelepah = (seed: number) => {
  const r = rng(seed);
  const L = 2.7;
  const titik = (u: number) => new THREE.Vector3(0, 0.95 * u * L * 0.55 - 1.35 * u * u, u * L);
  const cur = new THREE.CatmullRomCurve3(Array.from({length: 9}, (_, i) => titik(i / 8)));
  const gs: THREE.BufferGeometry[] = [];
  gs.push(new THREE.TubeGeometry(cur, 24, 0.018, 5, false));
  const pos: number[] = [];
  const col: number[] = [];
  const N = 46;
  for (let i = 0; i < N; i++) {
    const u = 0.12 + (0.88 * i) / N;
    const p = cur.getPointAt(u);
    const tg = cur.getTangentAt(u);
    const len = (0.62 * Math.sin(Math.PI * Math.pow(u, 0.75)) + 0.1) * (0.9 + r() * 0.2);
    const w = 0.03 * (1 - u * 0.4);
    for (const side of [-1, 1]) {
      // arah anak daun: ke samping, naik (bentuk V), sedikit ke depan
      const dir = new THREE.Vector3(side, 0.55, 0.35).normalize();
      const up = new THREE.Vector3().crossVectors(dir, tg).normalize();
      const g = 0.5 + r() * 0.25;
      const cc = new THREE.Color().setHSL(0.25 + r() * 0.05, 0.55, 0.15 + r() * 0.07);
      const seg = 4;
      for (let s = 0; s < seg; s++) {
        const a = s / seg;
        const bb = (s + 1) / seg;
        const P = (t: number, o: number) => {
          const q = p.clone().add(dir.clone().multiplyScalar(len * t));
          q.y -= len * t * t * 0.35 * g; // menjuntai di ujung
          q.add(up.clone().multiplyScalar(o * w * (1 - t * 0.85)));
          return q;
        };
        const quad = [P(a, -1), P(bb, -1), P(bb, 1), P(a, 1)];
        const tri = [0, 1, 2, 0, 2, 3];
        for (const k of tri) {
          pos.push(quad[k].x, quad[k].y, quad[k].z);
          const tip = k === 1 || k === 2 ? bb : a;
          const c2 = cc.clone().lerp(new THREE.Color('#9C9A4A'), tip * 0.35 * (u > 0.8 ? 1 : 0.3));
          col.push(c2.r, c2.g, c2.b);
        }
      }
    }
  }
  const daun = new THREE.BufferGeometry();
  daun.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  daun.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  daun.computeVertexNormals();
  const tulang = gs[0];
  const c = new THREE.Color('#6B6A35');
  const tc: number[] = [];
  for (let i = 0; i < tulang.attributes.position.count; i++) tc.push(c.r, c.g, c.b);
  tulang.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3));
  tulang.deleteAttribute('uv');
  daun.deleteAttribute?.('uv');
  return mergeGeometries([tulang.toNonIndexed(), daun])!;
};
export const Palem3D: React.FC<{p: V3; s?: number; f: number; seed?: number}> = ({p, s = 1, f, seed = 1}) => {
  const data = useMemo(() => {
    const r = rng(seed * 7);
    const pts = [0, 1, 2, 3, 4].map((i) => new THREE.Vector3(Math.sin(i * 0.7 + seed) * 0.1 * i, i * 1.2, Math.cos(i * 0.5) * 0.07 * i));
    const cur = new THREE.CatmullRomCurve3(pts);
    const batang = new THREE.TubeGeometry(cur, 30, 0.17, 14, false);
    // meruncing sedikit ke atas, pangkal melebar
    const pos = batang.attributes.position;
    const sp = cur.getSpacedPoints(30);
    for (let i = 0; i < pos.count; i++) {
      const seg = Math.floor(i / 15);
      const u = seg / 30;
      const c0 = sp[Math.min(30, seg)];
      const k = 1.25 - u * 0.4 + Math.exp(-u * 18) * 0.35;
      const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(c0).multiplyScalar(k).add(c0);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    batang.computeVertexNormals();
    const pelepah = [buatPelepah(seed * 3 + 1), buatPelepah(seed * 3 + 2)];
    const atur = Array.from({length: 20}, (_, k) => {
      const tier = k < 7 ? 0 : k < 14 ? 1 : 2;
      return {
        yaw: (k / 20) * Math.PI * 2 * 3.1 + r() * 0.3,
        pitch: [-0.85, -0.25, 0.35][tier] + (r() - 0.5) * 0.2,
        s: [0.8, 1, 0.95][tier] * (0.9 + r() * 0.2),
        tua: tier === 2,
        g: k % 2,
      };
    });
    // tandan kurma
    const r2 = rng(seed * 13);
    const gs: THREE.BufferGeometry[] = [];
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2 + seed;
      for (let i = 0; i < 26; i++) {
        const g = new THREE.SphereGeometry(0.028, 8, 6);
        g.scale(1, 1.35, 1);
        const d = 0.18 + r2() * 0.18;
        g.translate(Math.cos(a) * d + (r2() - 0.5) * 0.12, -0.25 - r2() * 0.45, Math.sin(a) * d + (r2() - 0.5) * 0.12);
        gs.push(g);
      }
    }
    return {batang, top: cur.getPoint(1), pelepah, atur, kurma: mergeGeometries(gs)!};
  }, [seed]);
  const t = kulitPalem();
  return (
    <group position={p} scale={s}>
      <mesh geometry={data.batang} castShadow receiveShadow>
        <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={3} roughness={0.95} />
      </mesh>
      <group position={data.top}>
        <mesh position={[0, -0.05, 0]} scale={[1, 1.3, 1]} castShadow>
          <sphereGeometry args={[0.24, 14, 10]} />
          <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={3} roughness={0.95} />
        </mesh>
        <mesh geometry={data.kurma} castShadow>
          <meshStandardMaterial color="#B5652A" roughness={0.45} />
        </mesh>
        {data.atur.map((a, k) => (
          <group key={k} rotation={[0, a.yaw, 0]}>
            <group rotation={[a.pitch + Math.sin(f / 26 + k * 0.7 + seed) * 0.035, 0, Math.sin(f / 31 + k) * 0.03]} scale={a.s}>
              <mesh geometry={data.pelepah[a.g]} castShadow>
                <meshStandardMaterial vertexColors roughness={0.7} side={THREE.DoubleSide} color={a.tua ? '#C9B27A' : '#FFFFFF'} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ air mancur batu */
let _aliran: THREE.CanvasTexture | null = null;
const getAliran = () => {
  if (_aliran) return _aliran;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d')!;
  const r = rng(91);
  g.fillStyle = 'rgba(255,255,255,0.25)';
  g.fillRect(0, 0, 128, 256);
  for (let k = 0; k < 160; k++) {
    g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`;
    g.fillRect(r() * 128, r() * 256, 1 + r() * 2, 8 + r() * 30);
  }
  _aliran = new THREE.CanvasTexture(c);
  _aliran.wrapS = _aliran.wrapT = THREE.RepeatWrapping;
  _aliran.repeat.set(6, 1);
  return _aliran;
};
export const AirMancur3D: React.FC<{p: V3; f: number}> = ({p, f}) => {
  const g = useMemo(
    () => ({
      kolam: new THREE.LatheGeometry(
        profil([
          [0.0, 0.0],
          [1.36, 0.0],
          [1.44, 0.05],
          [1.4, 0.1],
          [1.37, 0.34],
          [1.46, 0.38],
          [1.46, 0.45],
          [1.33, 0.48],
          [1.22, 0.46],
          [1.2, 0.25],
          [0.0, 0.25],
        ]),
        64,
      ),
      tiang: new THREE.LatheGeometry(
        profil([
          [0.0, 0.25],
          [0.22, 0.25],
          [0.16, 0.35],
          [0.1, 0.55],
          [0.12, 0.75],
          [0.2, 0.82],
          [0.36, 0.86],
          [0.38, 0.9],
          [0.32, 0.92],
          [0.0, 0.88],
        ]),
        40,
      ),
    }),
    [],
  );
  const al = getAliran();
  al.offset.y = -(f / 30) * 1.2;
  return (
    <group position={p}>
      <mesh geometry={g.kolam} castShadow receiveShadow>
        <BatuPasir warna="#D2B587" baris={2} ulang={[6, 1]} seed={61} bump={1.4} />
      </mesh>
      <mesh geometry={g.tiang} castShadow receiveShadow>
        <BatuPasir warna="#D8BE90" baris={2} ulang={[3, 1]} seed={62} bump={1.2} />
      </mesh>
      {/* permukaan air: memantulkan lingkungan */}
      <mesh position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.23, 48]} />
        <meshPhysicalMaterial color="#3F7F8F" roughness={0.06} metalness={0.1} clearcoat={1} clearcoatRoughness={0.05} transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, 0.885, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.33, 32]} />
        <meshPhysicalMaterial color="#4A8C9A" roughness={0.05} clearcoat={1} />
      </mesh>
      {/* tirai air jatuh dari mangkuk */}
      <mesh position={[0, 0.66, 0]}>
        <cylinderGeometry args={[0.36, 0.44, 0.48, 40, 1, true]} />
        <meshStandardMaterial map={al} alphaMap={al} transparent opacity={0.55} color="#E8F6FA" roughness={0.2} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {[0, 1, 2].map((k) => {
        const u = (f / 40 + k / 3) % 1;
        return (
          <mesh key={k} position={[0, 0.405, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.46 + u * 0.7, 0.49 + u * 0.7, 48]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.45 * (1 - u)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ tenda kain bergaris + tiang */
const garis = (warna: string) =>
  kanvas(`garis-${warna}`, 512, 64, (m) => {
    for (let i = 0; i < 8; i++) {
      m.fillStyle = i % 2 ? '#EADCC0' : warna;
      m.fillRect(i * 64, 0, 64, 64);
    }
    fbm(m, 512, 64, 33, 3, 0.15, 'rgb(255,240,220)', 'rgb(60,30,20)');
  }, [2, 1]);
export const Tenda3D: React.FC<{p: V3; w: number; d: number; warna?: string; f: number}> = ({p, w, d, warna = '#A8392E', f}) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(w, d, 32, 10), [w, d]);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = y / d + 0.5;
    pos.setZ(i, -Math.sin(((x / w + 0.5) * Math.PI * 4) % Math.PI) * 0.06 * (1 - v) + Math.sin(x * 2.1 + f / 40 + y) * 0.012 - v * 0.2);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const t = garis(warna);
  const kayuT = kayu('#6B4A2A', 17);
  const depanZ = (d / 2) * Math.cos(0.22);
  const depanY = p[1] - (d / 2) * Math.sin(0.22);
  return (
    <group>
      <mesh geometry={geo} position={p} rotation={[-Math.PI / 2 + 0.22, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={t.map} roughness={0.9} side={THREE.DoubleSide} bumpMap={getTenun()} bumpScale={0.8} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[p[0] + (k * w) / 2 * 0.96, depanY / 2, p[2] + depanZ]} castShadow>
          <cylinderGeometry args={[0.035, 0.045, depanY, 10]} />
          <meshStandardMaterial map={kayuT.map} bumpMap={kayuT.bump} bumpScale={1} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

// Koin dinar emas: tersebar di permukaan + beberapa tumpukan. Satu InstancedMesh (ringan), logam memantulkan lingkungan.
let _koinGeo: THREE.BufferGeometry | null = null;
const koinGeo = () => {
  if (_koinGeo) return _koinGeo;
  // profil koin: tepi sedikit menebal, muka sedikit cekung (kesan cetakan tangan)
  const pts = [
    [0.0, 0.0016],
    [0.016, 0.0013],
    [0.0205, 0.0019],
    [0.0225, 0.0012],
    [0.0225, -0.0012],
    [0.0205, -0.0019],
    [0.016, -0.0013],
    [0.0, -0.0016],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 36);
  // koin tidak bulat sempurna
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getZ(i), pos.getX(i));
    const w = 1 + 0.035 * Math.sin(a * 2 + 0.7) + 0.02 * Math.sin(a * 5);
    pos.setX(i, pos.getX(i) * w);
    pos.setZ(i, pos.getZ(i) * w);
  }
  g.scale(0.55, 0.7, 0.55); // dinar sekitar 2,5 cm
  g.computeVertexNormals();
  return (_koinGeo = g);
};
let _koinBump: THREE.CanvasTexture | null = null;
const koinBump = () => {
  if (_koinBump) return _koinBump;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 128, 128);
  // cincin tulisan di tepi + titik-titik di tengah (tanpa huruf yang terbaca)
  g.strokeStyle = '#C8C8C8';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(64, 64, 50, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(64, 64, 30, 0, Math.PI * 2);
  g.stroke();
  const r = rng(77);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2;
    g.fillStyle = r() > 0.5 ? '#D8D8D8' : '#505050';
    g.fillRect(64 + Math.cos(a) * 40 - 2, 64 + Math.sin(a) * 40 - 3, 4, 6);
  }
  for (let i = 0; i < 9; i++) {
    g.fillStyle = '#D0D0D0';
    g.fillRect(48 + r() * 30, 50 + r() * 28, 3 + r() * 6, 2);
  }
  _koinBump = new THREE.CanvasTexture(c);
  return _koinBump;
};

export const Koin3D: React.FC<{p: V3; n?: number; sebar?: number; tumpuk?: number[]; seed?: number; s?: number; fisika?: number[][]}> = ({p, n = 40, sebar = 0.35, tumpuk = [7, 4, 10], seed = 1, s = 1, fisika}) => {
  const mats = useMemo(() => {
    const r = rng(seed * 97 + 5);
    const out: THREE.Matrix4[] = [];
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    // tumpukan
    tumpuk.forEach((jml, k) => {
      const a = (k / Math.max(1, tumpuk.length)) * Math.PI * 2 + 0.6;
      const cx = Math.cos(a) * sebar * 0.32;
      const cz = Math.sin(a) * sebar * 0.32;
      for (let i = 0; i < jml; i++) {
        e.set((r() - 0.5) * 0.05, r() * 6, (r() - 0.5) * 0.05);
        q.setFromEuler(e);
        out.push(new THREE.Matrix4().compose(new THREE.Vector3(cx + (r() - 0.5) * 0.004, 0.0014 + i * 0.0024, cz + (r() - 0.5) * 0.004), q, new THREE.Vector3(1, 1, 1)));
      }
    });
    // tersebar dari simulasi fisika (scripts/fisika_koin.mts): letak alami, tidak saling tembus
    if (fisika) {
      fisika.forEach(([x, y, z, qx, qy, qz, qw]) => out.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(qx, qy, qz, qw), new THREE.Vector3(1, 1, 1))));
      return out;
    }
    // tersebar: datar di lantai, sebagian bersandar miring pada koin lain
    for (let i = 0; i < n; i++) {
      const rr = Math.sqrt(r()) * sebar;
      const a = r() * Math.PI * 2;
      const miring = r() < 0.18 ? 0.25 + r() * 0.3 : (r() - 0.5) * 0.04;
      e.set(miring, r() * 6, (r() - 0.5) * 0.04);
      q.setFromEuler(e);
      out.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rr, 0.0013 + (miring > 0.2 ? 0.0035 : 0) + (r() < 0.2 ? 0.0024 : 0), Math.sin(a) * rr), q, new THREE.Vector3(1, 1, 1)));
    }
    return out;
  }, [n, sebar, tumpuk, seed, fisika]);
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    if (!ref.current) return;
    mats.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current.instanceMatrix.needsUpdate = true;
  }, [mats]);
  return (
    <group position={p} scale={s}>
      <instancedMesh ref={ref} args={[koinGeo(), undefined, mats.length]} castShadow receiveShadow>
        <meshStandardMaterial color="#E2B34C" metalness={1} roughness={0.32} bumpMap={koinBump()} bumpScale={1.5} envMapIntensity={1.6} />
      </instancedMesh>
    </group>
  );
};

// Sosok cahaya (untuk Rasulullah ﷺ): hanya bentuk jubah dan sorban dari cahaya lembut, tembus pandang,
// TANPA wajah, tanpa warna kulit, tanpa rincian. Beberapa lapis cangkang aditif = kesan kabur bercahaya.
let _sosok: {jubah: THREE.BufferGeometry; kepala: THREE.BufferGeometry; sorban: THREE.BufferGeometry} | null = null;
const sosokGeo = () => {
  if (_sosok) return _sosok;
  const jubah = new THREE.LatheGeometry(
    [
      [0.0, 0.0],
      [0.3, 0.0],
      [0.3, 0.05],
      [0.25, 0.6],
      [0.2, 1.05],
      [0.21, 1.3],
      [0.17, 1.42],
      [0.06, 1.47],
      [0.0, 1.47],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    40,
  );
  const kepala = new THREE.SphereGeometry(0.1, 24, 16);
  kepala.scale(1, 1.18, 1.05);
  const sorban = new THREE.SphereGeometry(0.125, 24, 16);
  sorban.scale(1, 0.62, 1.05);
  return (_sosok = {jubah, kepala, sorban});
};

const LapisNur: React.FC<{geo: THREE.BufferGeometry; pos?: V3; opa: number}> = ({geo, pos = [0, 0, 0], opa}) => (
  <>
    {[1, 1.06, 1.14, 1.25].map((k, i) => (
      <mesh key={i} geometry={geo} position={pos} scale={k} renderOrder={10 + i}>
        <meshBasicMaterial color={i === 0 ? '#FFFBEF' : '#FFE9B5'} transparent opacity={opa * [0.5, 0.25, 0.14, 0.08][i]} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    ))}
  </>
);

export const SosokNur3D: React.FC<{p: V3; rotY?: number; f: number; kuat?: number; skala?: number}> = ({p, rotY = 0, f, kuat = 1, skala = 1}) => {
  const g = sosokGeo();
  const d = 1 + Math.sin(f / 14) * 0.02;
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={skala}>
      <LapisNur geo={g.jubah} opa={kuat} />
      <LapisNur geo={g.kepala} pos={[0, 1.58, 0]} opa={kuat} />
      <LapisNur geo={g.sorban} pos={[0, 1.68, -0.005]} opa={kuat} />
      <Pendar p={[0, 1.1, 0]} s={2.6 * d} opa={0.55 * kuat} warna="#FFF3D2" />
      <Pendar p={[0, 1.0, 0]} s={5.5 * d} opa={0.25 * kuat} warna="#FFE4A8" />
      <pointLight position={[0, 1.3, 0.4]} intensity={4 * kuat} distance={7} decay={1.6} color="#FFEBC4" />
    </group>
  );
};

// Nama "محمد ﷺ" dalam kaligrafi emas di depan sosok cahaya (selalu menghadap kamera).
// Gambar ulang setelah font Amiri siap supaya huruf Arab tidak jatuh ke font cadangan.
export const NamaNur3D: React.FC<{p: V3; lebar?: number; atas?: string; bawah?: string}> = ({p, lebar = 0.5, atas = 'محمد', bawah = 'ﷺ'}) => {
  const teks = atas + bawah;
  const [siap, setSiap] = React.useState(() => typeof document !== 'undefined' && document.fonts.check('700 160px Amiri', teks));
  React.useEffect(() => {
    if (siap) return;
    const h = delayRender('font nama');
    document.fonts
      .load('700 160px Amiri', teks)
      .then(() => setSiap(true))
      .finally(() => continueRender(h));
  }, [siap, teks]);
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 640;
    const g = c.getContext('2d')!;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.direction = 'rtl';
    // dua baris: nama di atas, shalawat di bawah
    const baris: [string, number, number][] = [
      [atas, 200, 230],
      [bawah, 150, 470],
    ];
    const gr = g.createLinearGradient(0, 80, 0, 600);
    gr.addColorStop(0, '#FFE7A6');
    gr.addColorStop(0.5, '#E2B04A');
    gr.addColorStop(1, '#B07A22');
    baris.forEach(([t, uk, y]) => {
      g.font = `700 ${uk}px Amiri, serif`;
      g.shadowColor = 'rgba(255,215,130,0.95)';
      g.shadowBlur = 36;
      g.fillStyle = '#B9852A';
      g.fillText(t, 256, y);
      g.shadowBlur = 0;
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(90,55,10,0.55)';
      g.strokeText(t, 256, y);
      g.fillStyle = gr;
      g.fillText(t, 256, y);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siap, atas, bawah]);
  return (
    <sprite position={p} scale={[lebar, lebar * 1.25, 1]} renderOrder={30}>
      <spriteMaterial map={tex} transparent depthWrite={false} depthTest={false} toneMapped={false} />
    </sprite>
  );
};


// Sosok Rasulullah ﷺ (bentuk tetap untuk semua video): sosok cahaya sedikit lebih besar dari orang biasa
// supaya berwibawa, dengan nama محمد ﷺ di dada. Malaikat memakai SosokNur3D biasa tanpa nama.
export const SKALA_RASUL = 1.12;
export const Rasul3D: React.FC<{p: V3; rotY?: number; f: number; kuat?: number}> = ({p, rotY = 0, f, kuat = 1}) => (
  <>
    <SosokNur3D p={p} rotY={rotY} f={f} kuat={kuat} skala={SKALA_RASUL} />
    <NamaNur3D p={[p[0], p[1] + 1.2 * SKALA_RASUL, p[2]]} lebar={0.3 * SKALA_RASUL} />
  </>
);
