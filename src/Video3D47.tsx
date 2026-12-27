import React, {useMemo} from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Pendar} from './Detail3D';
import {Kambing3D, Kantong3D, Koin3D, Lentera3D} from './Objek3D';
import {Unta3D} from './Perkemahan3D';
import {usePramuatPH} from './PolyHaven';
import {HadistShorts} from './HadistShorts';
import {Manusia, Ruang3D, V3, ease, mix, mixV, sm} from './Dunia3D';
import {Kanvas, SapuL, STEP, angLerp, buatJalur, gerak, lw} from './Uji3D';
import {Padang} from './Video3D44';
import {Sabda} from './Video3D46';
import {PohonGurun3D} from './Pohon3D';
import {GuaDalam3D, GuaLuar3D, MULUT, PUSAT_GUA} from './Gua3D';
import type {Tutup} from './TokohKartun';

// VIDEO 47 VERSI 3D (Riyadus no. 12: tiga orang terkurung di gua, berdoa dengan amal yang ikhlas).
// Teks, kartu, dan suara diambil utuh dari HadistShorts (hadist.json, index 46). Yang diganti hanya latar.
// Adab: Nabi ﷺ = Rasul3D baku. Sepupu wanita TIDAK digambarkan: hanya tirai pintu. Tidak ada adegan maksiat;
// orang kedua hanya berdiri di depan tirai, meletakkan kantong emas, lalu pergi.
// Ibu dari orang pertama digambarkan berselimut tanpa wajah (tidur), bapak berjanggut putih.

export const DURASI_3D_47 = 3327; // 110.9 detik

type Kam = {a: V3; b: V3; la: V3; lb: V3; fov?: number};
const kamera = (k: Kam, f: number, lama: number): {pos: V3; look: V3; fov: number} => {
  const t = ease(sm(f, 0, lama));
  return {pos: mixV(k.a, k.b, t), look: mixV(k.la, k.lb, t), fov: k.fov ?? 34};
};
const hadap = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);

/* ---------- tiga tokoh ---------- */
type Org = {gamis: string; kain: string; dalam: string; tutup: Tutup; jenggot: boolean};
const ORANG: Org[] = [
  {gamis: '#7A5C42', kain: '#E8DCC4', dalam: '#EFE3C8', tutup: 'sorban', jenggot: true},
  {gamis: '#3F6A7C', kain: '#EFE8DA', dalam: '#F0EADF', tutup: 'ghutra', jenggot: true},
  {gamis: '#6B7A4A', kain: '#E4D7BC', dalam: '#EDE4D0', tutup: 'peci', jenggot: true},
];
const Orang: React.FC<{i: number; x: number; z: number; rot: number; f: number; duduk?: number; fase?: number; jalan?: number; tangan?: {kanan?: V3 | null; kiri?: V3 | null}; genggam?: {kanan?: number; kiri?: number}; putarTangan?: {kanan?: number; kiri?: number}; tunduk?: number; toleh?: number}> = ({i, ...p}) => {
  const o = ORANG[i];
  return <Manusia x={p.x} z={p.z} rotY={p.rot} f={p.f + i * 37} duduk={p.duduk} fase={p.fase} jalan={p.jalan} gamis={o.gamis} kain={o.kain} dalam={o.dalam} jenggot={o.jenggot} wajah tutup={o.tutup} tangan={p.tangan} genggam={p.genggam} putarTangan={p.putarTangan} tunduk={p.tunduk} toleh={p.toleh} />;
};
// tangan menengadah berdoa (duduk): kedua telapak di depan dada, menghadap ke atas
const ROLL_DOA = 1.35;
const doa = (x: number, z: number, rot: number, d: number, duduk = true) => {
  const y = duduk ? 0.0 : 0.55;
  const lutut = {kanan: lw(x, z, rot, [-0.14, 0.27 + y, 0.3]), kiri: lw(x, z, rot, [0.14, 0.27 + y, 0.3])};
  const angkat = {kanan: lw(x, z, rot, [-0.1, 0.9 + y, 0.33]), kiri: lw(x, z, rot, [0.1, 0.9 + y, 0.33])};
  return {
    tangan: {kanan: mixV(lutut.kanan, angkat.kanan, d), kiri: mixV(lutut.kiri, angkat.kiri, d)},
    putarTangan: {kanan: -ROLL_DOA * d, kiri: ROLL_DOA * d},
    genggam: {kanan: 0.25 * d, kiri: 0.25 * d},
  };
};

/* ---------- di dalam gua ---------- */
const DUDUK_GUA: {x: number; z: number}[] = [
  {x: -1.0, z: -5.2},
  {x: 1.0, z: -5.2},
  {x: 0, z: -6.35},
];
const Dalam: React.FC<{k: Kam; lama: number; mulai: number; geser: [number, number]; tGeser?: [number, number]; berdoa?: number; semua?: boolean; pagi?: boolean}> = ({k, lama, mulai, geser, tGeser = [20, 70], berdoa = -1, semua, pagi}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const gs = mix(geser[0], geser[1], ease(sm(f, tGeser[0], tGeser[1])));
  const pelita: V3 = [PUSAT_GUA[0], 0, PUSAT_GUA[2] + 0.5];
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov} blur={2}>
      <color attach="background" args={['#050302']} />
      <hemisphereLight args={['#3A2C22', '#120A06', 0.55]} />
      <GuaDalam3D geser={gs} f={g} pagi={pagi} />
      {DUDUK_GUA.map((d, i) => {
        const rot = hadap(d.x, d.z, pelita[0], pelita[2]);
        const dd = semua || berdoa === i ? ease(sm(f, 8, 30)) : 0;
        const pose = doa(d.x, d.z, rot, dd);
        return <Orang key={i} i={i} x={d.x} z={d.z} rot={rot} f={g} duduk={1} tangan={pose.tangan} putarTangan={pose.putarTangan} genggam={pose.genggam} tunduk={0.12 + 0.08 * dd} />;
      })}
    </Kanvas>
  );
};

/* ---------- di luar gua ---------- */
const MASUK = [
  buatJalur([[0.9, -0.5], [0.3, -2.0], [0.0, -3.6]]),
  buatJalur([[1.6, 0.0], [0.6, -1.8], [-0.2, -3.6]]),
  buatJalur([[2.2, 0.6], [1.0, -1.5], [0.2, -3.6]]),
];
const KELUAR = [
  buatJalur([[0.0, -3.4], [0.4, -0.8], [1.6, 2.6], [3.0, 6.5]]),
  buatJalur([[-0.4, -3.3], [-0.5, -0.6], [0.4, 3.0], [1.6, 7.0]]),
  buatJalur([[0.4, -3.3], [1.1, -0.9], [2.6, 2.4], [4.4, 6.0]]),
];
const Luar: React.FC<{k: Kam; lama: number; mulai: number; waktu: 'senja' | 'malam' | 'pagi'; geser: number; jatuh?: [number, number]; masuk?: boolean; keluar?: boolean; berdoa?: boolean}> = ({k, lama, mulai, waktu, geser, jatuh, masuk, keluar, berdoa}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const jt = jatuh ? sm(f, jatuh[0], jatuh[1]) : 1;
  const org = masuk || keluar
    ? [0, 1, 2].map((i) => {
        const J = masuk ? MASUK[i] : KELUAR[i];
        const m = gerak(g, i * (masuk ? 10 : 14) + (keluar ? 10 : 0), J.len, 0.032);
        const p = J.at(m.d);
        return {i, ...p, j: m.j, fase: (Math.PI * m.d) / STEP, ada: !(masuk && m.d > J.len - 0.25)};
      })
    : [];
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov} blur={k.fov && k.fov < 28 ? 1 : 2}>
      <Padang f={g} waktu={waktu} kemah={false}>
        <GuaLuar3D geser={geser} jatuh={jt} />
        <PohonGurun3D p={[-4.6, 0, 1.2]} f={g} jenis="akasia" seed={21} />
        <PohonGurun3D p={[5.2, 0, -0.6]} f={g} jenis="semak" seed={22} />
        <PohonGurun3D p={[-2.4, 0, 4.5]} f={g} jenis="semak" seed={23} />
        <PohonGurun3D p={[6.8, 0, 3.8]} f={g} jenis="bidara" seed={24} />
        {org.map((o) => (o.ada ? <Orang key={o.i} i={o.i} x={o.x} z={o.z} rot={o.rot} f={g} fase={o.fase} jalan={o.j} /> : null))}
        {berdoa && (() => {
          const x = 0.6, z = 1.2, rot = Math.PI + 0.1;
          const pose = doa(x, z, rot, ease(sm(f, 6, 26)), false);
          return <Orang i={0} x={x} z={z} rot={rot} f={g} tangan={pose.tangan} putarTangan={pose.putarTangan} genggam={pose.genggam} tunduk={0.15} />;
        })()}
      </Padang>
    </Kanvas>
  );
};

/* ---------- orang pertama: susu untuk orang tua ---------- */
const Mangkuk: React.FC<{p: V3; isi?: boolean}> = ({p, isi = true}) => {
  const geo = useMemo(() => {
    const pts = [
      [0.0, 0.0],
      [0.045, 0.0],
      [0.06, 0.012],
      [0.075, 0.05],
      [0.08, 0.075],
      [0.074, 0.076],
      [0.068, 0.05],
      [0.052, 0.016],
      [0.0, 0.012],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 28);
  }, []);
  return (
    <group position={p}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#8C5A34" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {isi && (
        <mesh position={[0, 0.064, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.07, 24]} />
          <meshStandardMaterial color="#F6F1E6" roughness={0.35} />
        </mesh>
      )}
    </group>
  );
};
// orang tidur berselimut: tokoh dibaringkan, selimut menutup badan sampai dada
const Tidur: React.FC<{x: number; z: number; f: number; ibu?: boolean}> = ({x, z, f, ibu}) => {
  const napas = 1 + 0.025 * Math.sin(f / 22 + (ibu ? 1 : 0));
  return (
    <group position={[x, 0.16, z]}>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {ibu ? (
          <Manusia x={0} z={0} rotY={0} f={f} gamis="#2C2724" kain="#2C2724" dalam="#2C2724" tutup="syimagh" />
        ) : (
          <Manusia x={0} z={0} rotY={0} f={f} gamis="#C9BBA2" kain="#EDE5D6" jenggot wajah tutup="sorban" varian={{bulu: '#E8E4DC'}} />
        )}
      </group>
      {/* bantal */}
      <mesh position={[0, -0.05, -1.55]} scale={[1, 0.4, 0.6]} castShadow>
        <sphereGeometry args={[0.24, 16, 10]} />
        <meshStandardMaterial color="#D8C9AE" roughness={1} />
      </mesh>
      {/* selimut */}
      <mesh position={[0, 0.04, -0.5]} scale={[0.34, 0.17 * napas, 0.9]} castShadow receiveShadow>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={ibu ? '#6E4A3A' : '#7C6A4C'} roughness={1} />
      </mesh>
    </group>
  );
};
const ORTU = {bapak: {x: -0.48, z: 0.55}, ibu: {x: 0.48, z: 0.55}};
const Kamar: React.FC<{k: Kam; lama: number; mulai: number; mode: 'beri' | 'tidur' | 'fajar'}> = ({k, lama, mulai, mode}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const fajar = mode === 'fajar' ? ease(sm(f, 20, lama - 10)) : 0;
  const malam = mode !== 'beri';
  // anak berdiri memegang mangkuk dengan dua tangan
  const A = mode === 'beri' ? {x: 0.35, z: 1.45, rot: Math.PI + 0.35} : {x: -1.05, z: 1.6, rot: Math.PI - 0.55};
  const sodor = mode === 'beri' ? ease(sm(f, 20, 60)) : 0;
  const mk: V3 = mode === 'beri' ? mixV(lw(A.x, A.z, A.rot, [0, 1.02, 0.3]), [0.0, 0.78, 0.65], sodor) : lw(A.x, A.z, A.rot, [0, 1.02, 0.3]);
  const tKanan: V3 = [mk[0] - 0.07, mk[1] + 0.03, mk[2]];
  const tKiri: V3 = [mk[0] + 0.07, mk[1] + 0.03, mk[2]];
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <color attach="background" args={['#140D08']} />
      {malam ? (
        <>
          <hemisphereLight args={[fajar > 0 ? '#8C7A6A' : '#4A5068', '#1A120C', mix(0.55, 1.0, fajar)]} />
          <directionalLight position={[3, 4, 6]} intensity={mix(0.25, 1.4, fajar)} color={fajar > 0.5 ? '#FFD6A0' : '#8FA2C8'} />
        </>
      ) : (
        <>
          <hemisphereLight args={['#B8A080', '#4A3220', 1.3]} />
          <directionalLight position={[3, 5, 8]} intensity={0.9} color="#FFD9A0" />
        </>
      )}
      <Ruang3D f={g} />
      {mode === 'beri' ? (
        <>
          <Manusia x={-0.35} z={0.5} rotY={0.35} f={g} duduk={1} gamis="#C9BBA2" kain="#EDE5D6" jenggot wajah tutup="sorban" varian={{bulu: '#E8E4DC'}} tangan={{kanan: [-0.08, 0.8, 0.68], kiri: lw(-0.35, 0.5, 0.35, [0.14, 0.27, 0.3])}} genggam={{kanan: 0.3 * sodor}} tunduk={0.1} />
          <Manusia x={0.45} z={0.25} rotY={-0.3} f={g + 40} duduk={1} gamis="#2C2724" kain="#2C2724" dalam="#2C2724" tutup="syimagh" />
        </>
      ) : (
        <>
          <Tidur x={ORTU.bapak.x} z={ORTU.bapak.z} f={g} />
          <Tidur x={ORTU.ibu.x} z={ORTU.ibu.z} f={g + 30} ibu />
        </>
      )}
      <Orang i={0} x={A.x} z={A.z} rot={A.rot} f={g} tangan={{kanan: tKanan, kiri: tKiri}} genggam={{kanan: 0.45, kiri: 0.45}} putarTangan={{kanan: 0.9, kiri: -0.9}} tunduk={mode === 'beri' ? 0.12 : 0.22} />
      <Mangkuk p={[mk[0], mk[1] - 0.05, mk[2]]} />
      {mode === 'fajar' && <Pendar p={[1.6, 2.2, -2.3]} s={3 * fajar} opa={0.35 * fajar} warna="#FFD9A0" />}
    </Kanvas>
  );
};

/* ---------- orang kedua: tirai, kantong emas ditinggalkan ---------- */
const Tirai: React.FC<{f: number}> = ({f}) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1.0, 2.0, 20, 20), []);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const bawah = (1 - y) / 2;
    p.setZ(i, 0.025 * Math.sin(x * 18) + 0.02 * bawah * Math.sin(f / 30 + x * 3));
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={[0, 1.0, -1.0]} castShadow receiveShadow>
      <meshStandardMaterial color="#6A3A2C" roughness={1} side={THREE.DoubleSide} />
    </mesh>
  );
};
const DindingRumah: React.FC = () => (
  <group>
    {[
      [-1.75, 1.3, 2.5, 2.6],
      [1.75, 1.3, 2.5, 2.6],
      [0, 2.3, 1.0, 0.6],
    ].map(([x, y, w, h], i) => (
      <mesh key={i} position={[x, y, -1.05]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.3]} />
        <meshStandardMaterial color="#A88A66" roughness={1} />
      </mesh>
    ))}
  </group>
);
const PERGI2 = buatJalur([[0, 0.25], [0.8, 1.8], [2.6, 4.2]]);
const Tirai2: React.FC<{lama: number; mulai: number; k: Kam; pergi?: boolean}> = ({lama, mulai, k, pergi}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const taruh = pergi ? ease(sm(f, 10, 50)) : 0;
  const m = pergi ? gerak(f, 80, PERGI2.len, 0.03) : {d: 0, j: 0};
  const p = PERGI2.at(m.d);
  const rot = pergi ? angLerp(Math.PI, p.rot, ease(sm(f, 62, 88))) : Math.PI;
  const x = pergi && f > 62 ? p.x : 0;
  const z = pergi && f > 62 ? p.z : 0.25;
  const pegang = lw(0, 0.25, Math.PI, [-0.12, 1.0, 0.3]);
  const lantai: V3 = [0.12, 0.08, -0.25];
  const kantong: V3 = mixV(pegang, lantai, taruh);
  const tangan = taruh < 1 ? mixV(pegang, [lantai[0], 0.55, lantai[2] + 0.1], Math.sin(taruh * Math.PI) * 0.6 + taruh * 0.4) : null;
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <Padang f={g} waktu="malam" kemah={false}>
        <DindingRumah />
        <Tirai f={g} />
        <Lentera3D p={[1.2, 0, -0.6]} f={g} />
        <pointLight position={[1.0, 1.8, 0.8]} intensity={4} distance={7} decay={1.6} color="#FFC27A" />
        <Orang i={1} x={x} z={z} rot={rot} f={g} fase={(Math.PI * m.d) / STEP} jalan={m.j} tangan={{kanan: f < 62 ? tangan : null}} genggam={{kanan: 0.5 * (1 - taruh)}} tunduk={0.18} />
        <Kantong3D p={kantong} f={g} s={0.85} />
        {taruh > 0.95 && <Koin3D p={[lantai[0] + 0.12, 0.01, lantai[2] + 0.05]} n={7} sebar={0.12} tumpuk={[3, 2, 2]} s={0.8} seed={4} />}
      </Padang>
    </Kanvas>
  );
};

/* ---------- orang ketiga: upah, ternak berkembang ---------- */
const Sapi3D: React.FC<{p: V3; rot: number; f: number; warna?: string; seed?: number}> = ({p, rot, f, warna = '#8A5A3A', seed = 1}) => {
  const makan = (Math.sin(f / 53 + seed * 2) + 1) / 2;
  const ekor = Math.sin(f / 7 + seed) * 0.3;
  const kulit = <meshStandardMaterial color={warna} roughness={0.95} />;
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.95, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.32, 0.9, 8, 16]} />
        {kulit}
      </mesh>
      <mesh position={[0.05, 1.08, 0.15]} scale={[1, 0.6, 1.3]}>
        <sphereGeometry args={[0.2, 12, 10]} />
        <meshStandardMaterial color="#F0E8DC" roughness={1} />
      </mesh>
      {[-0.2, 0.2].map((x) =>
        [-0.42, 0.42].map((z) => (
          <group key={`${x}${z}`} position={[x, 0.55, z]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.055, 0.62, 10]} />
              {kulit}
            </mesh>
            <mesh position={[0, -0.53, 0]}>
              <cylinderGeometry args={[0.058, 0.064, 0.06, 10]} />
              <meshStandardMaterial color="#2A221C" roughness={0.6} />
            </mesh>
          </group>
        )),
      )}
      {/* leher dan kepala: menunduk merumput pelan */}
      <group position={[0, 1.05, 0.68]} rotation={[0.3 + 0.75 * makan, 0, 0]}>
        <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <capsuleGeometry args={[0.16, 0.25, 6, 12]} />
          {kulit}
        </mesh>
        <mesh position={[0, -0.05, 0.42]} scale={[0.85, 0.85, 1.25]} castShadow>
          <sphereGeometry args={[0.17, 14, 12]} />
          {kulit}
        </mesh>
        <mesh position={[0, -0.1, 0.6]} scale={[1, 0.8, 0.7]}>
          <sphereGeometry args={[0.11, 12, 10]} />
          <meshStandardMaterial color="#C99A84" roughness={0.7} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.13, 0.1, 0.36]} rotation={[0, 0, s * -1.0]}>
              <coneGeometry args={[0.025, 0.14, 8]} />
              <meshStandardMaterial color="#E6DCC6" roughness={0.6} />
            </mesh>
            <mesh position={[s * 0.19, 0.02, 0.33]} rotation={[0, 0, s * 1.2]} scale={[1, 0.5, 0.8]}>
              <sphereGeometry args={[0.07, 10, 8]} />
              {kulit}
            </mesh>
          </group>
        ))}
      </group>
      <mesh position={[0, 0.85, -0.78]} rotation={[0.25 + Math.abs(ekor) * 0.2, ekor, 0]}>
        <cylinderGeometry args={[0.02, 0.015, 0.6, 6]} />
        {kulit}
      </mesh>
    </group>
  );
};
const Ternak: React.FC<{k: Kam; lama: number; mulai: number; banyak?: boolean}> = ({k, lama, mulai, banyak}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  // pekerja: pergi tanpa upah (sedikit) / kembali, menerima semuanya (banyak)
  const J = banyak ? buatJalur([[5.5, 4.5], [3.2, 2.2], [1.6, 1.1]]) : buatJalur([[1.4, 0.8], [3.2, 2.6], [6.5, 5.5]]);
  const m = gerak(g, banyak ? 0 : 30, J.len, 0.03);
  const pk = J.at(m.d);
  const pkRot = banyak && m.d >= J.len - 0.05 ? angLerp(pk.rot, hadap(pk.x, pk.z, -1.5, -2.2), ease(sm(f, 100, 130))) : pk.rot;
  const tunjuk = banyak ? ease(sm(f, 110, 140)) : 0;
  const C = {x: 0.3, z: 0.4, rot: banyak ? hadap(0.3, 0.4, 1.6, 1.1) : hadap(0.3, 0.4, 3.2, 2.6)};
  const tanganC = tunjuk > 0 ? mixV(lw(C.x, C.z, C.rot, [-0.17, 0.86, 0.07]), lw(C.x, C.z, C.rot, [-0.35, 1.2, 0.35]), tunjuk) : null;
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <Padang f={g} waktu="pagi" kemah={!banyak}>
        <Orang i={2} x={C.x} z={C.z} rot={C.rot} f={g} tangan={{kanan: tanganC}} />
        <Manusia x={pk.x} z={pk.z} rotY={pkRot} f={g + 90} fase={(Math.PI * m.d) / STEP} jalan={m.j} gamis={banyak ? '#8C7E68' : '#9C8B6E'} baju="kerja" kain="#D9CDB6" jenggot={banyak} varian={banyak ? {bulu: '#9C968E'} : undefined} wajah tutup="ikat" />
        {!banyak && (
          <>
            <mesh position={[-0.6, 0.35, -0.2]} castShadow>
              <boxGeometry args={[0.55, 0.7, 0.45]} />
              <meshStandardMaterial color="#6B4A2E" roughness={0.9} />
            </mesh>
            <Kantong3D p={[-0.6, 0.86, -0.2]} f={g} s={1.1} />
          </>
        )}
        {banyak && (
          <>
            <Unta3D p={[-2.6, 0, -3.4]} rotY={0.6} f={g} />
            <Unta3D p={[-0.6, 0, -4.4]} rotY={-0.3} f={g} warna="#A87C4E" seed={2} />
            <Unta3D p={[1.6, 0, -3.8]} rotY={-1.1} f={g} warna="#C29766" seed={3} />
            <Sapi3D p={[-3.6, 0, -1.4]} rot={1.1} f={g} />
            <Sapi3D p={[-2.2, 0, -0.4]} rot={0.4} f={g + 60} warna="#6E4A34" seed={2} />
            <Sapi3D p={[2.8, 0, -1.8]} rot={-0.8} f={g + 20} warna="#B07A52" seed={3} />
            {[
              [-1.4, -1.6, 0.3],
              [-0.7, -2.2, -0.6],
              [0.2, -1.7, 1.1],
              [0.9, -2.5, -1.3],
              [-1.9, -2.6, 2.0],
              [1.7, -0.9, 0.7],
            ].map(([x, z, r], i) => (
              <Kambing3D key={i} p={[x, 0, z]} rotY={r} f={g + i * 21} seed={i + 1} warna={i % 3 === 1 ? '#3A3430' : i % 3 === 2 ? '#B89A78' : undefined} />
            ))}
          </>
        )}
        <PohonGurun3D p={[-4.8, 0, 2.5]} f={g} jenis="akasia" seed={31} />
        <PohonGurun3D p={[4.6, 0, -4.5]} f={g} jenis="bidara" seed={32} />
      </Padang>
    </Kanvas>
  );
};

/* ---------- susunan gambar (frame video kisah; teks dari hadist.json) ---------- */
type Shot = {dari: number; sampai: number; isi: (lama: number) => React.ReactNode};
const KAM_DALAM: Kam = {a: [0.0, 1.5, -3.95], b: [0.0, 1.42, -4.15], la: [0, 0.7, -5.8], lb: [0, 0.68, -5.8], fov: 48};
const KAM_MULUT: Kam = {a: [2.0, 2.35, -7.2], b: [1.85, 2.3, -7.0], la: [-0.2, 0.75, -3.5], lb: [-0.2, 0.75, -3.5], fov: 54};
const SHOT: Shot[] = [
  // 0–5,5: tiga orang terkurung, batu menutup pintu
  {dari: 0, sampai: 164, isi: (l) => <Dalam lama={l} mulai={0} geser={[0, 0]} k={KAM_MULUT} />},
  // 5,5–9,7: satu-satunya jalan keluar: amal yang ikhlas
  {dari: 164, sampai: 290, isi: (l) => <Dalam lama={l} mulai={160} geser={[0, 0]} semua k={KAM_DALAM} />},
  // 9,7–17,5: sabda Nabi ﷺ
  {dari: 290, sampai: 525, isi: (l) => <Sabda lama={l} />},
  // 17,5–22,9: masuk gua untuk bermalam, batu besar jatuh
  {dari: 525, sampai: 688, isi: (l) => <Luar lama={l} mulai={0} waktu="senja" geser={0} jatuh={[132, 176]} masuk k={{a: [5.2, 1.9, 4.6], b: [4.8, 2.0, 4.2], la: [0.6, 1.2, -2.2], lb: [0.4, 1.4, -2.8], fov: 40}} />},
  // 22,9–28,3: berdoa dengan amal saleh
  {dari: 688, sampai: 849, isi: (l) => <Dalam lama={l} mulai={300} geser={[0, 0]} k={{a: [0.95, 1.9, -4.0], b: [0.85, 1.85, -4.12], la: [-0.25, 0.55, -5.95], lb: [-0.25, 0.55, -5.95], fov: 50}} />},
  // 28,3–33,4: orang pertama mendahulukan orang tua minum susu
  {dari: 849, sampai: 1003, isi: (l) => <Kamar lama={l} mulai={0} mode="beri" k={{a: [2.8, 1.45, 1.05], b: [2.6, 1.43, 0.95], la: [-0.2, 0.85, 0.95], lb: [-0.2, 0.85, 0.95], fov: 44}} />},
  // 33,4–37,9: pulang terlambat, keduanya sudah tidur
  {dari: 1003, sampai: 1138, isi: (l) => <Kamar lama={l} mulai={200} mode="tidur" k={{a: [1.6, 2.0, 3.2], b: [1.4, 1.9, 2.9], la: [0, 0.4, 0.2], lb: [-0.2, 0.5, 0.4]}} />},
  // 37,9–43,4: berdiri memegang susu sampai fajar
  {dari: 1138, sampai: 1302, isi: (l) => <Kamar lama={l} mulai={400} mode="fajar" k={{a: [1.0, 1.6, -1.0], b: [0.85, 1.55, -0.8], la: [-0.95, 1.0, 1.45], lb: [-0.95, 1.0, 1.45], fov: 40}} />},
  // 43,4–51,2: bacaan Arab — gua dari luar, malam
  {dari: 1302, sampai: 1535, isi: (l) => <Luar lama={l} mulai={300} waktu="malam" geser={0} k={{a: [7, 4, 9], b: [6, 3.6, 8], la: [0, 1.6, -4], lb: [0, 1.6, -4], fov: 32}} />},
  // 51,2–57,2: "Ya Allah, jika aku melakukannya karena mengharap ridha-Mu..."
  {dari: 1535, sampai: 1715, isi: (l) => <Dalam lama={l} mulai={500} geser={[0, 0]} berdoa={0} k={{a: [0.0, 1.3, -4.0], b: [-0.12, 1.27, -4.12], la: [-1.0, 0.75, -5.25], lb: [-1.0, 0.77, -5.25], fov: 47}} />},
  // 57,2–61,7: batu bergeser sedikit
  {dari: 1715, sampai: 1852, isi: (l) => <Dalam lama={l} mulai={700} geser={[0, 0.25]} tGeser={[15, 75]} k={KAM_MULUT} />},
  // 61,7–66,8: orang kedua di depan tirai
  {dari: 1852, sampai: 2003, isi: (l) => <Tirai2 lama={l} mulai={0} k={{a: [1.9, 1.5, 1.95], b: [1.7, 1.48, 1.75], la: [-0.1, 1.1, -0.3], lb: [-0.1, 1.1, -0.3], fov: 42}} />},
  // 66,8–73,3: "bertakwalah kepada Allah" — ia pergi, meninggalkan emasnya
  {dari: 2003, sampai: 2199, isi: (l) => <Tirai2 lama={l} mulai={150} pergi k={{a: [3.6, 1.6, 0.3], b: [3.8, 1.6, 0.9], la: [0.6, 1.0, 0.3], lb: [1.5, 1.0, 2.2], fov: 40}} />},
  // 73,3–77,6: ia berdoa; batu bergeser lagi
  {dari: 2199, sampai: 2329, isi: (l) => <Dalam lama={l} mulai={900} geser={[0.25, 0.55]} tGeser={[40, 110]} berdoa={1} k={{a: [-0.1, 1.3, -4.0], b: [0.0, 1.28, -4.12], la: [1.0, 0.75, -5.25], lb: [1.0, 0.77, -5.25], fov: 47}} />},
  // 77,6–81,8: orang ketiga, pekerja pergi tanpa upah
  {dari: 2329, sampai: 2453, isi: (l) => <Ternak lama={l} mulai={0} k={{a: [-2.6, 1.6, 4.2], b: [-2.2, 1.6, 4.0], la: [1.6, 1.0, 1.4], lb: [2.2, 1.0, 1.8]}} />},
  // 81,8–90,3: upah berkembang jadi unta, sapi, kambing; semuanya diberikan
  {dari: 2453, sampai: 2710, isi: (l) => <Ternak lama={l} mulai={0} banyak k={{a: [6.2, 3.0, 6.0], b: [5.4, 2.6, 5.2], la: [-0.4, 0.8, -1.6], lb: [-0.2, 0.8, -1.4]}} />},
  // 90,3–95,3: batu terbuka, mereka keluar
  {dari: 2710, sampai: 2860, isi: (l) => <Dalam lama={l} mulai={1100} geser={[0.55, 1]} tGeser={[10, 80]} pagi semua k={KAM_MULUT} />},
  // 95,3–98,6: amal yang ikhlas bisa menjadi jalan keluar
  {dari: 2860, sampai: 2958, isi: (l) => <Luar lama={l} mulai={0} waktu="pagi" geser={1} keluar k={{a: [3.2, 1.5, 4.6], b: [3.0, 1.55, 4.2], la: [0.2, 1.2, -1.5], lb: [0.6, 1.2, 0.2]}} />},
  // 98,6–102,8: berbakti, menjaga diri, menunaikan amanah
  {dari: 2958, sampai: 3084, isi: (l) => <Luar lama={l} mulai={98} waktu="pagi" geser={1} keluar k={{a: [-2.8, 1.6, 6.5], b: [-2.4, 1.6, 6.0], la: [1.4, 1.2, 2.4], lb: [1.8, 1.2, 3.0]}} />},
  // 102,8–105,2: berdoalah dengan amal saleh kita
  {dari: 3084, sampai: 3156, isi: (l) => <Luar lama={l} mulai={400} waktu="pagi" geser={1} berdoa k={{a: [1.6, 1.4, -0.8], b: [1.5, 1.4, -0.6], la: [0.6, 1.25, 1.2], lb: [0.6, 1.25, 1.2]}} />},
  // 105,2–110,9: penutup — gua terbuka dari udara
  {dari: 3156, sampai: DURASI_3D_47, isi: (l) => <Luar lama={l} mulai={500} waktu="pagi" geser={1} k={{a: [6, 5, 8], b: [11, 9, 14], la: [0, 1.5, -4], lb: [0, 1.5, -4]}} />},
];

const AWAL = 8;
const SAPU = 9; // sapuan emas dipercepat (dulu 14)
const Lapis: React.FC<{dari: number; sampai: number; akhir: boolean; children: React.ReactNode}> = ({dari, sampai, akhir, children}) => {
  const mulai = Math.max(0, dari - AWAL);
  const g = 4;
  const lama = sampai - mulai + (akhir ? 0 : SAPU - g);
  const isi = <AbsoluteFill>{children}</AbsoluteFill>;
  return (
    <Sequence from={mulai} durationInFrames={lama} layout="none">
      {akhir ? isi : <SapuL a={sampai - mulai - g} b={sampai - mulai - g + SAPU}>{isi}</SapuL>}
    </Sequence>
  );
};

export const Latar3D47: React.FC = () => (
  <AbsoluteFill style={{background: '#100a06'}}>
    <AbsoluteFill style={{filter: 'saturate(1.05) contrast(1.04)'}}>
      {[...SHOT].reverse().map((s, i) => {
        const mulai = Math.max(0, s.dari - AWAL);
        return (
          <Lapis key={s.dari} dari={s.dari} sampai={s.sampai} akhir={i === 0}>
            {s.isi(s.sampai - mulai)}
          </Lapis>
        );
      })}
    </AbsoluteFill>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,5,0,0.4) 100%)'}} />
  </AbsoluteFill>
);

export const Hadist3D47: React.FC = () => {
  const siap = usePramuatPH();
  if (!siap) return <AbsoluteFill style={{background: '#100a06'}} />;
  return (
    <AbsoluteFill>
      <Latar3D47 />
      <HadistShorts index={46} tanpaLatar />
    </AbsoluteFill>
  );
};

void MULUT;
