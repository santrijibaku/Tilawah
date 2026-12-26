import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BahanPH} from './PolyHaven';
import {getTenun} from './Detail3D';
import {tinggiGurun} from './Terrain3D';

// Benda suasana gurun: kemah Badui, unta duduk, sumur, api unggun, pelana, jejak kaki.
// Semua gerak dihitung dari nomor frame (tanpa acak) supaya render terbagi tetap sama.
type V3 = [number, number, number];
const ss = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// letakkan benda di atas permukaan gurun
const diTanah = (p: V3): V3 => [p[0], p[1] + tinggiGurun(p[0], p[2]), p[2]];

/* ---------- kemah Badui: kain bulu kambing hitam yang melendut di antara tiang ---------- */
export const KemahBadui3D: React.FC<{p: V3; rotY?: number; w?: number; d?: number; f: number}> = ({p, rotY = 0, w = 4.2, d = 2.8, f}) => {
  const tiang: [number, number, number][] = useMemo(() => {
    const t: [number, number, number][] = [];
    for (const zz of [-d / 2, 0, d / 2]) for (const xx of [-w / 2, 0, w / 2]) t.push([xx, zz, zz === 0 ? 1.85 : 1.35]);
    return t;
  }, [w, d]);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w + 0.5, d + 0.5, 60, 40);
    g.rotateX(-Math.PI / 2);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), z = q.getZ(i);
      // tinggi bubungan di tengah, turun ke tepi, melendut di antara tiang
      const atap = 1.85 - 0.5 * Math.pow(Math.abs(z) / (d / 2), 1.4);
      const lendut = 0.09 * Math.pow(Math.sin((Math.PI * (x + w / 2)) / (w / 2)), 2) * (0.6 + 0.4 * Math.abs(z) / (d / 2));
      const tepi = ss(d / 2, d / 2 + 0.25, Math.abs(z)) * 0.35 + ss(w / 2, w / 2 + 0.25, Math.abs(x)) * 0.3;
      q.setY(i, atap - lendut - tepi + 0.006 * Math.sin(x * 7 + f * 0.05) * ss(d / 2 - 0.4, d / 2 + 0.25, Math.abs(z)));
    }
    g.computeVertexNormals();
    return g;
  }, [w, d, f]);
  // dinding belakang menggantung
  const dinding = useMemo(() => {
    const g = new THREE.PlaneGeometry(w + 0.4, 1.4, 50, 14);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), y = q.getY(i);
      const bawah = ss(0.7, -0.7, y);
      q.setZ(i, 0.05 * Math.sin(x * 5) * bawah + 0.04 * bawah + 0.01 * Math.sin(x * 9 + f * 0.04) * bawah);
    }
    g.computeVertexNormals();
    return g;
  }, [w, f]);
  return (
    <group position={diTanah(p)} rotation={[0, rotY, 0]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color="#2E2722" roughness={0.98} bumpMap={getTenun()} bumpScale={3} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={dinding} position={[0, 0.65, -d / 2 - 0.1]} castShadow>
        <meshStandardMaterial color="#3A2F27" roughness={0.98} bumpMap={getTenun()} bumpScale={3} side={THREE.DoubleSide} />
      </mesh>
      {tiang.map(([x, z, h], i) => (
        <mesh key={i} position={[x, h / 2, z]} castShadow>
          <cylinderGeometry args={[0.035, 0.045, h, 8]} />
          <meshStandardMaterial color="#6B4A2C" roughness={0.85} />
        </mesh>
      ))}
      {/* tali penahan ke pasak */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => {
          const a = new THREE.Vector3((sx * w) / 2, 1.3, (sz * d) / 2);
          const b = new THREE.Vector3(sx * (w / 2 + 0.9), 0.02, sz * (d / 2 + 0.9));
          const m = a.clone().add(b).multiplyScalar(0.5);
          const len = a.distanceTo(b);
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
          return (
            <group key={`${sx}${sz}`}>
              <mesh position={m} quaternion={q}>
                <cylinderGeometry args={[0.006, 0.006, len, 4]} />
                <meshStandardMaterial color="#B49A72" roughness={0.9} />
              </mesh>
              <mesh position={[b.x, 0.05, b.z]}>
                <cylinderGeometry args={[0.02, 0.012, 0.12, 6]} />
                <meshStandardMaterial color="#6B4A2C" />
              </mesh>
            </group>
          );
        }),
      )}
      {/* permadani di lantai kemah */}
      <mesh position={[0, 0.012, 0.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w * 0.7, d * 0.6]} />
        <meshStandardMaterial color="#8E2F25" roughness={0.95} bumpMap={getTenun()} bumpScale={2} />
      </mesh>
      <mesh position={[0, 0.014, 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.62, 4, 1, Math.PI / 4]} />
        <meshStandardMaterial color="#D9B26A" roughness={0.8} />
      </mesh>
    </group>
  );
};

/* ---------- unta duduk: bernapas, mengunyah, telinga dan ekor sesekali bergerak ---------- */
export const Unta3D: React.FC<{p: V3; rotY?: number; f: number; warna?: string; seed?: number}> = ({p, rotY = 0, f, warna = '#B98A58', seed = 0}) => {
  const g = f + seed * 37;
  const napas = 1 + 0.012 * Math.sin(g / 22);
  const kunyah = 0.012 * Math.max(0, Math.sin(g / 4)) * (Math.sin(g / 90) > 0 ? 1 : 0);
  const tolehan = 0.25 * Math.sin(g / 140 + seed);
  const ekor = 0.25 * Math.sin(g / 18) * ss(0.6, 1, Math.sin(g / 70 + seed));
  const bulu = <meshStandardMaterial color={warna} roughness={0.92} bumpMap={getTenun()} bumpScale={1.2} />;
  const gelap = <meshStandardMaterial color="#6E4E30" roughness={0.9} />;
  // leher: lengkung S dari dada ke kepala
  const leher = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.75, 0.55), new THREE.Vector3(0, 0.85, 0.85), new THREE.Vector3(0, 1.25, 1.0), new THREE.Vector3(0, 1.45, 1.02)]);
    return new THREE.TubeGeometry(c, 24, 0.11, 12, false);
  }, []);
  return (
    <group position={diTanah(p)} rotation={[0, rotY, 0]}>
      {/* badan berbaring */}
      <mesh position={[0, 0.5, 0]} scale={[0.5 * napas, 0.42 * napas, 0.85]} castShadow receiveShadow>
        <sphereGeometry args={[1, 28, 20]} />
        {bulu}
      </mesh>
      {/* punuk */}
      <mesh position={[0, 0.88, -0.05]} scale={[0.32, 0.3, 0.42]} castShadow>
        <sphereGeometry args={[1, 20, 14]} />
        {bulu}
      </mesh>
      {/* kaki terlipat di bawah badan */}
      {[-1, 1].map((s) =>
        [0.45, -0.45].map((zz) => (
          <mesh key={`${s}${zz}`} position={[s * 0.42, 0.12, zz]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.8]} castShadow>
            <capsuleGeometry args={[0.08, 0.38, 6, 10]} />
            {bulu}
          </mesh>
        )),
      )}
      <mesh geometry={leher} castShadow>
        {bulu}
      </mesh>
      {/* kepala */}
      <group position={[0, 1.47, 1.04]} rotation={[0, tolehan, 0]}>
        <mesh position={[0, 0, 0.1]} scale={[0.13, 0.13, 0.24]} castShadow>
          <sphereGeometry args={[1, 20, 14]} />
          {bulu}
        </mesh>
        <mesh position={[0, -0.04 - kunyah, 0.3]} scale={[0.1, 0.085, 0.11]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
          {bulu}
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.1, 0.05, 0.2]}>
              <sphereGeometry args={[0.022, 10, 8]} />
              <meshStandardMaterial color="#1A120C" roughness={0.3} />
            </mesh>
            <mesh position={[s * 0.09, 0.12, -0.02]} rotation={[0.3, 0, s * (0.5 + 0.08 * Math.sin(g / 30 + s))]}>
              <capsuleGeometry args={[0.02, 0.05, 4, 8]} />
              {gelap}
            </mesh>
          </group>
        ))}
      </group>
      {/* ekor */}
      <mesh position={[0, 0.62, -0.85]} rotation={[0.35, 0, ekor]}>
        <capsuleGeometry args={[0.025, 0.28, 4, 8]} />
        {gelap}
      </mesh>
      {/* pelana kain di punggung */}
      <mesh position={[0, 0.95, -0.05]} scale={[0.36, 0.12, 0.5]} castShadow>
        <sphereGeometry args={[1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#7E2A22" roughness={0.9} bumpMap={getTenun()} bumpScale={2} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.36, 0.78, -0.05]} rotation={[0, 0, s * 0.25]} castShadow>
          <boxGeometry args={[0.02, 0.32, 0.5]} />
          <meshStandardMaterial color="#8E3328" roughness={0.9} bumpMap={getTenun()} bumpScale={2} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- sumur batu dengan kerekan kayu dan ember ---------- */
export const Sumur3D: React.FC<{p: V3; f: number}> = ({p, f}) => {
  const ayun = 0.05 * Math.sin(f / 40);
  return (
    <group position={diTanah(p)}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.6, 0.65, 0.7, 24, 1, true]} />
        <BahanPH nama="old_sandstone_02" ulang={[4, 1]} tint="#E4D2B0" />
      </mesh>
      <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.6, 0.07, 10, 28]} />
        <BahanPH nama="old_sandstone_02" ulang={[6, 1]} tint="#D8C5A0" />
      </mesh>
      <mesh position={[0, 0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.56, 24]} />
        <meshStandardMaterial color="#0E0B08" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.62, 1.15, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 1.0, 8]} />
          <meshStandardMaterial color="#6B4A2C" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 1.6, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 1.4, 10]} />
        <meshStandardMaterial color="#5B3D22" roughness={0.8} />
      </mesh>
      <group position={[0, 1.6, 0]} rotation={[ayun, 0, ayun * 0.6]}>
        <mesh position={[0, -0.35, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 0.7, 4]} />
          <meshStandardMaterial color="#B49A72" />
        </mesh>
        <mesh position={[0, -0.78, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.09, 0.18, 14]} />
          <meshStandardMaterial color="#5E4128" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
};

/* ---------- api unggun: kayu bakar, lidah api berkedip lembut, cahaya hangat ---------- */
export const ApiUnggun3D: React.FC<{p: V3; f: number; kuat?: number}> = ({p, f, kuat = 1}) => {
  const lidah = [0, 1, 2, 3, 4];
  const terang = (1.3 + 0.12 * Math.sin(f / 3.1) + 0.08 * Math.sin(f / 1.7 + 1)) * kuat;
  return (
    <group position={diTanah(p)}>
      {/* lingkar batu */}
      {Array.from({length: 9}).map((_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.32, 0.05, Math.sin(a) * 0.32]} scale={[1, 0.7, 0.85]} castShadow>
            <dodecahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial color="#5E5850" roughness={0.95} />
          </mesh>
        );
      })}
      {[0, 1.1, 2.2].map((a, i) => (
        <mesh key={i} position={[0, 0.08, 0]} rotation={[0.35, a, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.035, 0.5, 7]} />
          <meshStandardMaterial color="#3B2414" roughness={0.9} emissive="#401000" emissiveIntensity={0.4} />
        </mesh>
      ))}
      {lidah.map((i) => {
        const h = 0.28 + 0.07 * Math.sin(f / 2.3 + i * 1.7);
        const a = (i / lidah.length) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.06, 0.1 + h / 2, Math.sin(a) * 0.06]} rotation={[0.08 * Math.sin(f / 5 + i), 0, 0.08 * Math.cos(f / 4 + i)]}>
            <coneGeometry args={[0.07, h, 10]} />
            <meshBasicMaterial color={i % 2 ? '#FFB347' : '#FF7A1F'} transparent opacity={0.85} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.2, 0]}>
        <coneGeometry args={[0.035, 0.22, 8]} />
        <meshBasicMaterial color="#FFF2B0" transparent opacity={0.9} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0.5, 0]} color="#FF9A4A" intensity={terang * 6} distance={7} decay={2} />
    </group>
  );
};

/* ---------- pelana dan karung yang diletakkan di pasir ---------- */
export const Pelana3D: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={diTanah(p)} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.16, 0]} scale={[0.4, 0.16, 0.28]} castShadow>
      <sphereGeometry args={[1, 18, 12]} />
      <meshStandardMaterial color="#7E2A22" roughness={0.9} bumpMap={getTenun()} bumpScale={2} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.32, 0.3, 0]} rotation={[0, 0, s * 0.2]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.42, 8]} />
        <meshStandardMaterial color="#6B4A2C" roughness={0.8} />
      </mesh>
    ))}
    <mesh position={[0.7, 0.17, 0.25]} scale={[0.22, 0.19, 0.2]} castShadow>
      <sphereGeometry args={[1, 16, 12]} />
      <meshStandardMaterial color="#C8B08A" roughness={0.95} bumpMap={getTenun()} bumpScale={3} />
    </mesh>
  </group>
);

/* ---------- jejak kaki di pasir: cekungan kecil berpasangan sepanjang lintasan ---------- */
export const JejakKaki: React.FC<{dari: [number, number]; ke: [number, number]; n?: number}> = ({dari, ke, n = 14}) => {
  const arah = Math.atan2(ke[0] - dari[0], ke[1] - dari[1]);
  return (
    <group>
      {Array.from({length: n}).map((_, i) => {
        const t = i / (n - 1);
        const x = dari[0] + (ke[0] - dari[0]) * t;
        const z = dari[1] + (ke[1] - dari[1]) * t;
        const s = i % 2 ? 1 : -1;
        const ox = Math.cos(arah) * 0.1 * s;
        const oz = -Math.sin(arah) * 0.1 * s;
        return (
          <mesh key={i} position={[x + ox, tinggiGurun(x + ox, z + oz) + 0.004, z + oz]} rotation={[-Math.PI / 2, 0, -arah]} scale={[0.055, 0.12, 1]} receiveShadow>
            <circleGeometry args={[1, 14]} />
            <meshStandardMaterial color="#9C7E55" roughness={1} transparent opacity={0.45} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};
