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

/* ------------------------------------------------------------------ tambahan: batu pasir, pintu ukir, pendar */

// noise nilai (value noise) berlapis: kotak acak kecil diperbesar halus, beberapa oktaf
export const fbm = (ctx: CanvasRenderingContext2D, W: number, H: number, seed: number, oktaf: number, kuat: number, terang: string, gelap: string) => {
  const r = rng(seed);
  for (let o = 0; o < oktaf; o++) {
    const n = 4 << o;
    const c = document.createElement('canvas');
    c.width = n;
    c.height = n;
    const g = c.getContext('2d')!;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const v = r();
        g.fillStyle = v > 0.5 ? terang : gelap;
        g.globalAlpha = Math.abs(v - 0.5) * 2;
        g.fillRect(i, j, 1, 1);
      }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = kuat / (o + 1);
    ctx.drawImage(c, 0, 0, W, H);
    ctx.restore();
  }
};

const cachePasir: Record<string, {map: THREE.CanvasTexture; bump: THREE.CanvasTexture}> = {};
// batu pasir potong (ashlar): blok tak sama panjang, lapisan endapan, nat pasir, tepi gompal, pori
const buatPasir = (kunci: string, warna: string, ulang: [number, number], baris: number, seed: number) => {
  if (cachePasir[kunci]) return cachePasir[kunci];
  const W = 1024;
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
  const rgb = (v: number, dr = 0, dg = 0, db = 0) => `rgb(${Math.round(Math.min(255, col.r * 255 * v + dr))},${Math.round(Math.min(255, col.g * 255 * v + dg))},${Math.round(Math.min(255, col.b * 255 * v + db))})`;
  // nat (mortar) pasir lebih terang
  m.fillStyle = rgb(1.12, 10, 8, 4);
  m.fillRect(0, 0, W, W);
  b.fillStyle = '#3A3A3A';
  b.fillRect(0, 0, W, W);
  const bh = W / baris;
  const nat = 5;
  for (let j = 0; j < baris; j++) {
    let x = -r() * 120;
    while (x < W) {
      const bw = bh * (1.4 + r() * 1.6);
      const v = 0.9 + r() * 0.18;
      const y = j * bh + nat / 2;
      const w = bw - nat;
      const h = bh - nat;
      // badan blok + gradasi lembut (sudut sedikit gelap = AO kecil)
      const gr = m.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, rgb(v * 1.04));
      gr.addColorStop(0.5, rgb(v));
      gr.addColorStop(1, rgb(v * 0.9));
      m.fillStyle = gr;
      m.fillRect(x, y, w, h);
      // lapisan endapan mendatar
      for (let k = 0; k < 7; k++) {
        const yy = y + r() * h;
        m.fillStyle = `rgba(${r() > 0.5 ? '255,235,200' : '120,80,40'},${0.05 + r() * 0.07})`;
        m.fillRect(x, yy, w, 1 + r() * 4);
      }
      const gb = Math.round(175 + r() * 40);
      b.fillStyle = `rgb(${gb},${gb},${gb})`;
      b.fillRect(x, y, w, h);
      // tepi membulat (bevel) di peta tonjolan
      b.strokeStyle = 'rgba(0,0,0,0.35)';
      b.lineWidth = 6;
      b.strokeRect(x + 3, y + 3, w - 6, h - 6);
      // gompal kecil tak beraturan di tepi
      for (let k = 0; k < 3; k++) {
        const ex = x + r() * w;
        const atas = r() > 0.5;
        const ey = atas ? y + 1 : y + h - 1;
        const n = 5 + Math.floor(r() * 3);
        const s0 = 2 + r() * 5;
        m.fillStyle = rgb(0.88);
        b.fillStyle = 'rgba(60,60,60,0.8)';
        for (const ctx of [m, b]) {
          ctx.beginPath();
          for (let q = 0; q < n; q++) {
            const a = (q / n) * Math.PI * 2;
            const rr = s0 * (0.5 + r() * 0.8);
            ctx.lineTo(ex + Math.cos(a) * rr * 1.6, ey + Math.sin(a) * rr * 0.6);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
      x += bw;
    }
  }
  // noise berlapis (warna dan tonjolan) agar permukaan tidak rata
  fbm(m, W, W, seed + 1, 5, 0.22, 'rgb(255,238,205)', 'rgb(110,75,40)');
  fbm(b, W, W, seed + 1, 5, 0.35, '#FFFFFF', '#000000');
  // pori-pori kecil
  for (let k = 0; k < 9000; k++) {
    const x = r() * W;
    const y = r() * W;
    const s = 0.8 + r() * 1.8;
    m.fillStyle = `rgba(80,50,25,${0.06 + r() * 0.1})`;
    m.fillRect(x, y, s, s);
    b.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.25})`;
    b.fillRect(x, y, s, s);
  }
  const mkT = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(ulang[0], ulang[1]);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return (cachePasir[kunci] = {map: mkT(cm, true), bump: mkT(cb, false)});
};

export const BatuPasir: React.FC<{warna?: string; ulang?: [number, number]; baris?: number; seed?: number; bump?: number}> = ({warna = '#C9A271', ulang = [1, 1], baris = 9, seed = 31, bump = 2.2}) => {
  const t = buatPasir(`${warna}-${ulang}-${baris}-${seed}`, warna, ulang, baris, seed);
  return <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={bump} roughness={0.93} />;
};

// kayu berukir: panel bingkai + pola bintang delapan bergaris (geometris), dengan peta tonjolan
let _ukir: {map: THREE.CanvasTexture; bump: THREE.CanvasTexture} | null = null;
const getUkir = () => {
  if (_ukir) return _ukir;
  const W = 512;
  const H = 1536;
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
  const r = rng(77);
  m.fillStyle = '#6B4325';
  m.fillRect(0, 0, W, H);
  // serat kayu memanjang
  for (let k = 0; k < 260; k++) {
    const x = r() * W;
    m.strokeStyle = `rgba(${r() > 0.5 ? '150,100,60' : '45,25,12'},${0.12 + r() * 0.18})`;
    m.lineWidth = 1 + r() * 3;
    m.beginPath();
    m.moveTo(x, 0);
    m.bezierCurveTo(x + (r() - 0.5) * 30, H / 3, x + (r() - 0.5) * 30, (2 * H) / 3, x + (r() - 0.5) * 20, H);
    m.stroke();
  }
  b.fillStyle = '#B4B4B4';
  b.fillRect(0, 0, W, H);
  const panel = (x: number, y: number, w: number, h: number) => {
    // bingkai panel menjorok
    b.fillStyle = '#5A5A5A';
    b.fillRect(x, y, w, h);
    b.fillStyle = '#9A9A9A';
    b.fillRect(x + 14, y + 14, w - 28, h - 28);
    m.strokeStyle = 'rgba(30,15,5,0.55)';
    m.lineWidth = 6;
    m.strokeRect(x + 3, y + 3, w - 6, h - 6);
    m.strokeStyle = 'rgba(200,150,90,0.25)';
    m.lineWidth = 2;
    m.strokeRect(x + 14, y + 14, w - 28, h - 28);
    // bintang delapan di tengah panel + belah ketupat kecil
    const cx = x + w / 2;
    const cy = y + h / 2;
    const R = Math.min(w, h) * 0.34;
    const bintang = (ctx: CanvasRenderingContext2D, rr: number) => {
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8 - Math.PI / 2;
        const q = i % 2 ? rr * 0.62 : rr;
        const px = cx + Math.cos(a) * q;
        const py = cy + Math.sin(a) * q;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.closePath();
    };
    bintang(b, R);
    b.fillStyle = '#E6E6E6';
    b.fill();
    bintang(b, R * 0.55);
    b.fillStyle = '#7A7A7A';
    b.fill();
    bintang(m, R);
    m.strokeStyle = 'rgba(25,12,4,0.7)';
    m.lineWidth = 4;
    m.stroke();
    m.fillStyle = 'rgba(160,110,60,0.25)';
    m.fill();
    bintang(m, R * 0.55);
    m.strokeStyle = 'rgba(25,12,4,0.6)';
    m.lineWidth = 3;
    m.stroke();
  };
  const pw = W - 60;
  const ph = (H - 120) / 3;
  for (let i = 0; i < 3; i++) panel(30, 30 + i * (ph + 30), pw, ph);
  // paku kuningan di tepi
  for (let i = 0; i < 14; i++) {
    const y = 40 + (i * (H - 80)) / 13;
    [12, W - 12].forEach((x) => {
      m.fillStyle = '#C9A24A';
      m.beginPath();
      m.arc(x, y, 5, 0, Math.PI * 2);
      m.fill();
      b.fillStyle = '#FFFFFF';
      b.beginPath();
      b.arc(x, y, 5, 0, Math.PI * 2);
      b.fill();
    });
  }
  const mkT = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return (_ukir = {map: mkT(cm, true), bump: mkT(cb, false)});
};

// daun pintu berukir; engsel di titik p, daun memanjang ke arah +x lokal lalu diputar `buka`
export const DaunPintu3D: React.FC<{p: V3; w: number; h: number; buka: number}> = ({p, w, h, buka}) => {
  const t = getUkir();
  return (
    <group position={p} rotation={[0, buka, 0]}>
      <mesh position={[w / 2, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.06]} />
        <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={3} roughness={0.75} />
      </mesh>
      <mesh position={[w * 0.82, h * 0.48, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.045, 0.008, 8, 20]} />
        <meshStandardMaterial color="#C9A24A" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
};

// jendela kisi (mashrabiya): kisi miring rapat + bingkai kayu
export const KisiRapat3D: React.FC<{p: V3; w: number; h: number; jarak?: number}> = ({p, w, h, jarak = 0.075}) => {
  const n = Math.ceil((w + h) / jarak);
  const L = Math.hypot(w, h) * 1.05;
  const bar = (i: number, arah: number) => {
    // garis miring 45 derajat dipotong oleh kotak (pakai clipping sederhana: panjang dibatasi)
    const s = -w / 2 - h / 2 + i * jarak;
    const x0 = Math.max(-w / 2, s + h / 2 - h);
    return {key: `${arah}-${i}`, s, x0};
  };
  void bar;
  const segs: {x: number; y: number; len: number; rot: number}[] = [];
  for (let i = 0; i <= n; i++) {
    for (const arah of [1, -1]) {
      // garis y = arah*(x - c); potong dengan kotak [-w/2,w/2]x[-h/2,h/2]
      const c = -w / 2 - h / 2 + i * jarak;
      const pts: [number, number][] = [];
      const add = (x: number, y: number) => {
        if (x >= -w / 2 - 1e-6 && x <= w / 2 + 1e-6 && y >= -h / 2 - 1e-6 && y <= h / 2 + 1e-6) pts.push([x, y]);
      };
      add(-w / 2, arah * (-w / 2 - c));
      add(w / 2, arah * (w / 2 - c));
      add(c + arah * (-h / 2), -h / 2);
      add(c + arah * (h / 2), h / 2);
      if (pts.length < 2) continue;
      pts.sort((a, b) => a[0] - b[0]);
      const [a, b] = [pts[0], pts[pts.length - 1]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.02) continue;
      segs.push({x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, len, rot: Math.atan2(b[1] - a[1], b[0] - a[0])});
    }
  }
  void L;
  return (
    <group position={p}>
      {segs.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, i % 2 ? 0.012 : 0]} rotation={[0, 0, s.rot]}>
          <boxGeometry args={[s.len, 0.016, 0.022]} />
          <meshStandardMaterial color="#5B3B22" roughness={0.8} />
        </mesh>
      ))}
      {[
        [0, h / 2, w + 0.06, 0.05],
        [0, -h / 2, w + 0.06, 0.05],
      ].map(([x, y, ww, hh], i) => (
        <mesh key={'b' + i} position={[x, y, 0.01]}>
          <boxGeometry args={[ww, hh, 0.05]} />
          <meshStandardMaterial color="#4E321C" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

// pendar cahaya (pengganti bloom yang ringan): sprite bulat aditif
let _pendar: THREE.CanvasTexture | null = null;
const getPendar = () => {
  if (_pendar) return _pendar;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,240,200,1)');
  gr.addColorStop(0.15, 'rgba(255,214,140,0.65)');
  gr.addColorStop(0.45, 'rgba(255,180,90,0.18)');
  gr.addColorStop(1, 'rgba(255,160,60,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  _pendar = new THREE.CanvasTexture(c);
  _pendar.colorSpace = THREE.SRGBColorSpace;
  return _pendar;
};
export const Pendar: React.FC<{p: V3; s: number; opa?: number; warna?: string}> = ({p, s, opa = 0.8, warna = '#FFFFFF'}) => (
  <sprite position={p} scale={[s, s, 1]}>
    <spriteMaterial map={getPendar()} color={warna} transparent opacity={opa} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
  </sprite>
);

// helai rambut/jenggot: garis halus memanjang (peta warna + tonjolan)
let _rambut: {map: THREE.CanvasTexture; bump: THREE.CanvasTexture} | null = null;
export const getRambut = () => {
  if (_rambut) return _rambut;
  const W = 256;
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = c.height = W;
    return c;
  };
  const cm = mk();
  const cb = mk();
  const m = cm.getContext('2d')!;
  const b = cb.getContext('2d')!;
  const r = rng(303);
  m.fillStyle = '#8A8A8A';
  m.fillRect(0, 0, W, W);
  b.fillStyle = '#707070';
  b.fillRect(0, 0, W, W);
  for (let k = 0; k < 2600; k++) {
    const x = r() * W;
    const y = r() * W;
    const L = 10 + r() * 30;
    const v = Math.round(90 + r() * 140);
    m.strokeStyle = `rgba(${v},${v},${v},0.5)`;
    b.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)';
    for (const c of [m, b]) {
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + (r() - 0.5) * 6, y + L / 2, x + (r() - 0.5) * 4, y + L);
      c.stroke();
    }
  }
  const t = (c: HTMLCanvasElement, srgb: boolean) => {
    const x = new THREE.CanvasTexture(c);
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.repeat.set(3, 3);
    if (srgb) x.colorSpace = THREE.SRGBColorSpace;
    return x;
  };
  return (_rambut = {map: t(cm, true), bump: t(cb, false)});
};

// lilitan kain sorban: lipatan miring berulang
let _lilit: THREE.CanvasTexture | null = null;
export const getLilit = () => {
  if (_lilit) return _lilit;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  const r = rng(404);
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 512, 128);
  for (let i = -10; i < 40; i++) {
    const x = i * 18 + r() * 6;
    const gr = g.createLinearGradient(x, 0, x + 18, 0);
    gr.addColorStop(0, '#3A3A3A');
    gr.addColorStop(0.55, '#E8E8E8');
    gr.addColorStop(1, '#3A3A3A');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 18, 0);
    g.lineTo(x + 18 + 40, 128);
    g.lineTo(x + 40, 128);
    g.closePath();
    g.fill();
  }
  _lilit = new THREE.CanvasTexture(c);
  _lilit.wrapS = _lilit.wrapT = THREE.RepeatWrapping;
  _lilit.repeat.set(2, 1);
  return _lilit;
};

// Pasir terbang: butiran halus berwarna pasir, rendah dekat tanah, tertiup ke samping (pengganti "debu" bulat yang mirip salju)
export const PasirTerbang: React.FC<{f: number; pusat: V3; sebar: V3; n?: number; warna?: string; angin?: number}> = ({f, pusat, sebar, n = 160, warna = '#D9B98A', angin = 0.05}) => {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const dasar = useMemo(() => {
    const r = rng(91);
    return Array.from({length: n}, () => ({x: r(), y: Math.pow(r(), 2.2), z: r(), v: 0.6 + r() * 0.8, ph: r() * 6.28, s: 0.5 + r()}));
  }, [n]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    dasar.forEach((d, i) => {
      const x = (((d.x + (f * angin * d.v) / sebar[0]) % 1) + 1) % 1;
      // hembusan: naik turun kecil, sesekali meloncat dari permukaan
      const loncat = Math.max(0, Math.sin(f * 0.09 * d.v + d.ph)) * 0.08;
      o.position.set(pusat[0] + (x - 0.5) * sebar[0], pusat[1] + d.y * sebar[1] + loncat, pusat[2] + (d.z - 0.5) * sebar[2] + Math.sin(f * 0.02 + d.ph) * 0.15);
      o.rotation.set(0, 0, 0.12 * Math.sin(f * 0.07 + d.ph));
      o.scale.set(0.035 * d.s * (0.6 + 0.8 * d.v), 0.0035 * d.s, 0.0035 * d.s);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={warna} transparent opacity={0.4} depthWrite={false} />
    </instancedMesh>
  );
};

// Bara api: percikan kecil jingga naik dari api, meliuk, lalu padam
export const BaraApi: React.FC<{f: number; p: V3; n?: number}> = ({f, p, n = 28}) => {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const dasar = useMemo(() => {
    const r = rng(55);
    return Array.from({length: n}, () => ({t0: r(), v: 0.7 + r() * 0.6, ph: r() * 6.28, rx: (r() - 0.5) * 0.25, rz: (r() - 0.5) * 0.25}));
  }, [n]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    dasar.forEach((d, i) => {
      const t = (d.t0 + (f / 70) * d.v) % 1;
      o.position.set(p[0] + d.rx + Math.sin(t * 9 + d.ph) * 0.08 * t, p[1] + 0.2 + t * 1.6, p[2] + d.rz + Math.cos(t * 7 + d.ph) * 0.08 * t);
      o.scale.setScalar(0.012 * (1 - t) + 0.002);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#FFA04A" transparent opacity={0.9} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
};
