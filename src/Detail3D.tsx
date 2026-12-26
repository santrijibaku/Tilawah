import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import * as THREE from 'three';

type V3 = [number, number, number];
const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const cache: Record<string, {map: THREE.CanvasTexture; bump: THREE.CanvasTexture}> = {};

// tekstur batu bata/lempung dengan relief (peta warna + peta tonjolan)
const buatBatu = (kunci: string, warna: string, ulang: [number, number], blok: [number, number], seed: number) => {
  if (cache[kunci]) return cache[kunci];
  const W = 512;
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = c.height = W;
    return c;
  };
  const cm = mk();
  const cb = mk();
  const m = cm.getContext('2d')!;
  const b = cb.getContext('2d')!;
  const r = rng(seed);
  const col = new THREE.Color(warna);
  const [bx, by] = blok;
  const bw = W / bx;
  const bh = W / by;
  m.fillStyle = '#A8916A';
  m.fillRect(0, 0, W, W);
  b.fillStyle = '#505050';
  b.fillRect(0, 0, W, W);
  for (let j = 0; j < by; j++) {
    const off = j % 2 ? bw / 2 : 0;
    for (let i = -1; i <= bx; i++) {
      const v = 0.93 + r() * 0.14;
      const x = i * bw + off + 2;
      const y = j * bh + 2;
      m.fillStyle = `rgb(${Math.round(col.r * 255 * v)},${Math.round(col.g * 255 * v)},${Math.round(col.b * 255 * v)})`;
      m.fillRect(x, y, bw - 4, bh - 4);
      const g = Math.round(170 + r() * 50);
      b.fillStyle = `rgb(${g},${g},${g})`;
      b.fillRect(x, y, bw - 4, bh - 4);
    }
  }
  for (let k = 0; k < 2600; k++) {
    const x = r() * W;
    const y = r() * W;
    const s = 1 + r() * 3;
    const light = r() > 0.5;
    m.fillStyle = light ? `rgba(255,240,205,${0.05 + r() * 0.07})` : `rgba(70,45,20,${0.06 + r() * 0.09})`;
    m.fillRect(x, y, s, s);
    b.fillStyle = light ? `rgba(255,255,255,${0.15 + r() * 0.2})` : `rgba(0,0,0,${0.15 + r() * 0.25})`;
    b.fillRect(x, y, s, s);
  }
  // goresan lapuk memanjang
  for (let k = 0; k < 40; k++) {
    m.strokeStyle = `rgba(80,55,28,${0.05 + r() * 0.08})`;
    m.lineWidth = 1 + r() * 2;
    m.beginPath();
    const x = r() * W;
    m.moveTo(x, r() * W);
    m.lineTo(x + (r() - 0.5) * 20, r() * W);
    m.stroke();
  }
  const mkT = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(ulang[0], ulang[1]);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return (cache[kunci] = {map: mkT(cm, true), bump: mkT(cb, false)});
};

export const Batu: React.FC<{warna: string; ulang?: [number, number]; blok?: [number, number]; seed?: number; bump?: number; rough?: number; kunci?: string}> = ({
  warna,
  ulang = [0.45, 0.45],
  blok = [4, 8],
  seed = 3,
  bump = 1.6,
  rough = 0.92,
  kunci,
}) => {
  const t = buatBatu(kunci ?? `${warna}-${ulang}-${blok}-${seed}`, warna, ulang, blok, seed);
  return <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={bump} roughness={rough} />;
};

// tekstur tenun kain (relief halus) untuk gamis
let tenun: THREE.CanvasTexture | null = null;
export const getTenun = () => {
  if (tenun) return tenun;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#808080';
  x.fillRect(0, 0, 128, 128);
  const r = rng(9);
  for (let i = 0; i < 128; i += 4) {
    x.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.1})`;
    x.fillRect(i, 0, 2, 128);
    x.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.1})`;
    x.fillRect(0, i, 128, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 10);
  tenun = t;
  return t;
};

const GOLD = '#C9A24A';

export const Tangga3D: React.FC<{p: V3; lebar: number; n?: number; warna?: string}> = ({p, lebar, n = 3, warna = '#D7BF92'}) => (
  <group position={p}>
    {Array.from({length: n}, (_, i) => (
      <mesh key={i} position={[0, 0.07 + i * 0.14, 0.32 * (n - i)]} castShadow receiveShadow>
        <boxGeometry args={[lebar, 0.14, 0.34]} />
        <Batu warna={warna} ulang={[lebar / 2, 0.3]} blok={[4, 2]} seed={5 + i} bump={1} />
      </mesh>
    ))}
  </group>
);

export const Bangku3D: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.5, 0.1, 0.5]} />
      <meshStandardMaterial color="#7A5330" roughness={0.8} />
    </mesh>
    {[-0.62, 0.62].map((x) => (
      <mesh key={x} position={[x, 0.2, 0]} castShadow>
        <boxGeometry args={[0.1, 0.4, 0.44]} />
        <meshStandardMaterial color="#5E3F24" roughness={0.85} />
      </mesh>
    ))}
  </group>
);

export const Guci3D: React.FC<{p: V3; s?: number; warna?: string}> = ({p, s = 1, warna = '#A8663C'}) => {
  const geo = useMemo(() => {
    const pts: [number, number][] = [[0.0, 0], [0.16, 0.0], [0.24, 0.1], [0.3, 0.3], [0.27, 0.5], [0.16, 0.62], [0.13, 0.7], [0.18, 0.74], [0.17, 0.76], [0, 0.76]];
    return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  }, []);
  return (
    <group position={p} scale={s}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={warna} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.34, 0]}>
        <torusGeometry args={[0.285, 0.012, 6, 32]} />
        <meshStandardMaterial color="#E9D7AA" roughness={0.6} />
      </mesh>
    </group>
  );
};

export const Keranjang3D: React.FC<{p: V3; isi?: boolean}> = ({p, isi = true}) => (
  <group position={p}>
    <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.32, 0.24, 0.34, 20, 1, true]} />
      <meshStandardMaterial color="#9C7A45" roughness={0.95} side={THREE.DoubleSide} />
    </mesh>
    {[0.08, 0.17, 0.26].map((y) => (
      <mesh key={y} position={[0, y, 0]}>
        <torusGeometry args={[0.28 + (0.17 - y) * -0.2, 0.012, 6, 28]} />
        <meshStandardMaterial color="#6D4F28" roughness={0.9} />
      </mesh>
    ))}
    {isi &&
      Array.from({length: 9}, (_, i) => (
        <mesh key={i} position={[Math.cos(i * 2.4) * 0.14, 0.33 + (i % 3) * 0.02, Math.sin(i * 2.4) * 0.14]} scale={[1, 0.7, 1]} castShadow>
          <sphereGeometry args={[0.07, 10, 8]} />
          <meshStandardMaterial color="#5A3319" roughness={0.6} />
        </mesh>
      ))}
  </group>
);

export const TembokRendah3D: React.FC<{p: V3; panjang: number; rotY?: number}> = ({p, panjang, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
      <boxGeometry args={[panjang, 0.6, 0.4]} />
      <Batu warna="#CDB58A" ulang={[panjang / 2, 0.5]} blok={[4, 3]} seed={21} bump={2.2} />
    </mesh>
    <mesh position={[0, 0.63, 0]} castShadow>
      <boxGeometry args={[panjang + 0.1, 0.08, 0.5]} />
      <meshStandardMaterial color="#E2CD9C" roughness={0.85} />
    </mesh>
  </group>
);

// jendela kisi kayu bersilang (mashrabiya sederhana)
export const Kisi3D: React.FC<{p: V3; w: number; h: number}> = ({p, w, h}) => {
  const n = Math.round(w / 0.12);
  const m = Math.round(h / 0.12);
  return (
    <group position={p}>
      {Array.from({length: n + 1}, (_, i) => (
        <mesh key={'v' + i} position={[-w / 2 + (i * w) / n, 0, 0]}>
          <boxGeometry args={[0.018, h, 0.03]} />
          <meshStandardMaterial color="#5B3B22" roughness={0.8} />
        </mesh>
      ))}
      {Array.from({length: m + 1}, (_, i) => (
        <mesh key={'h' + i} position={[0, -h / 2 + (i * h) / m, 0.02]}>
          <boxGeometry args={[w, 0.018, 0.03]} />
          <meshStandardMaterial color="#5B3B22" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

// tenda kain peneduh dengan lekuk
export const Tenda3D: React.FC<{p: V3; w: number; d: number; warna?: string; f: number}> = ({p, w, d, warna = '#B9473A', f}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, d, 24, 8);
    return g;
  }, [w, d]);
  useLayoutEffect(() => {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, Math.sin(x * 7) * 0.05 * (1 - (y / d + 0.5) * 0.3) + Math.sin(x * 2.1 + f / 40 + y) * 0.012 - (y / d + 0.5) * 0.2);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });
  return (
    <mesh geometry={geo} position={p} rotation={[-Math.PI / 2 + 0.22, 0, 0]} castShadow receiveShadow>
      <meshStandardMaterial color={warna} roughness={0.9} side={THREE.DoubleSide} bumpMap={getTenun()} bumpScale={1.2} />
    </mesh>
  );
};

// kerikil dan rumput kecil tersebar
export const Sebar: React.FC<{n: number; x: [number, number]; z: [number, number]; seed: number; jenis: 'batu' | 'rumput'}> = ({n, x, z, seed, jenis}) => {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const r = rng(seed);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const s = jenis === 'batu' ? 0.04 + r() * 0.1 : 0.06 + r() * 0.1;
      o.position.set(x[0] + r() * (x[1] - x[0]), jenis === 'batu' ? s * 0.4 : 0, z[0] + r() * (z[1] - z[0]));
      o.rotation.set(r() * 3, r() * 6, r() * 3);
      o.scale.set(s, jenis === 'batu' ? s * 0.7 : s * 1.2, s);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [n, x, z, seed, jenis]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} castShadow receiveShadow>
      {jenis === 'batu' ? <dodecahedronGeometry args={[1, 0]} /> : <coneGeometry args={[0.5, 1, 5]} />}
      <meshStandardMaterial color={jenis === 'batu' ? '#B39C74' : '#A9A064'} roughness={0.95} />
    </instancedMesh>
  );
};

// debu / serbuk cahaya melayang pelan
export const Debu: React.FC<{f: number; pusat: V3; sebar: V3; n?: number; warna?: string}> = ({f, pusat, sebar, n = 90, warna = '#FFE9B8'}) => {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const dasar = useMemo(() => {
    const r = rng(77);
    return Array.from({length: n}, () => ({x: r(), y: r(), z: r(), fx: 0.004 + r() * 0.01, ph: r() * 6.28, s: 0.012 + r() * 0.02}));
  }, [n]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    dasar.forEach((d, i) => {
      o.position.set(
        pusat[0] + (d.x - 0.5) * sebar[0] + Math.sin(f * d.fx + d.ph) * 0.6,
        pusat[1] + ((d.y + f * 0.0007 * (1 + d.fx * 40)) % 1) * sebar[1],
        pusat[2] + (d.z - 0.5) * sebar[2] + Math.cos(f * d.fx * 0.8 + d.ph) * 0.4,
      );
      o.scale.setScalar(d.s * (0.7 + 0.3 * Math.sin(f * 0.05 + d.ph)));
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color={warna} transparent opacity={0.55} depthWrite={false} />
    </instancedMesh>
  );
};

// berkas cahaya matahari miring
let tBerkas: THREE.CanvasTexture | null = null;
const getBerkas = () => {
  if (tBerkas) return tBerkas;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0, 'rgba(255,236,190,0)');
  g.addColorStop(0.5, 'rgba(255,236,190,0.9)');
  g.addColorStop(1, 'rgba(255,236,190,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 256);
  x.globalCompositeOperation = 'destination-in';
  const h = x.createLinearGradient(0, 0, 0, 256);
  h.addColorStop(0, 'rgba(0,0,0,1)');
  h.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = h;
  x.fillRect(0, 0, 64, 256);
  tBerkas = new THREE.CanvasTexture(c);
  return tBerkas;
};
export const BerkasCahaya: React.FC<{p: V3; rot: V3; w: number; h: number; opa?: number}> = ({p, rot, w, h, opa = 0.18}) => (
  <mesh position={p} rotation={rot} frustumCulled={false}>
    <planeGeometry args={[w, h]} />
    <meshBasicMaterial map={getBerkas()} transparent opacity={opa} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
  </mesh>
);

// bayangan lembut di bawah kaki
let tBayang: THREE.CanvasTexture | null = null;
export const BayangKontak: React.FC<{r?: number}> = ({r = 0.5}) => {
  if (!tBayang) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(40,22,8,0.55)');
    g.addColorStop(1, 'rgba(40,22,8,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    tBayang = new THREE.CanvasTexture(c);
  }
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} renderOrder={1}>
      <planeGeometry args={[r * 2, r * 2]} />
      <meshBasicMaterial map={tBayang} transparent depthWrite={false} />
    </mesh>
  );
};

// transisi: garis cahaya emas menyapu layar, halus dan cepat
export const Sapu: React.FC<{a: number; b: number; f: number; children: React.ReactNode}> = ({a, b, f, children}) => {
  if (f >= b) return null;
  const p = f <= a ? 0 : (f - a) / (b - a);
  const e = p * p * (3 - 2 * p);
  const X = e * 100;
  return (
    <>
      <AbsoluteFill style={{clipPath: p > 0 ? `inset(0 0 0 ${X}%)` : undefined}}>{children}</AbsoluteFill>
      {p > 0 && (
        <>
          <div style={{position: 'absolute', top: 0, bottom: 0, left: `${X}%`, width: 170, background: 'linear-gradient(90deg, rgba(255,226,150,0.5), rgba(255,226,150,0))', opacity: interpolate(p, [0, 0.2, 0.8, 1], [0, 1, 1, 0])}} />
          <div style={{position: 'absolute', top: 0, bottom: 0, left: `${X}%`, width: 5, transform: 'translateX(-50%)', background: 'linear-gradient(#FFF4D2,#F6D98F,#FFF4D2)', boxShadow: '0 0 28px 8px rgba(255,220,140,0.7)', opacity: interpolate(p, [0, 0.15, 0.85, 1], [0, 1, 1, 0])}} />
        </>
      )}
    </>
  );
};
