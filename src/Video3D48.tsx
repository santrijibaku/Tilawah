import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {Pendar} from './Detail3D';
import {Rasul3D} from './Objek3D';
import {usePramuatPH} from './PolyHaven';
import {HadistShorts} from './HadistShorts';
import {Manusia, Ruang3D, V3, ease, mix, mixV, sm} from './Dunia3D';
import {Kanvas, SapuL, lw} from './Uji3D';
import {Udara, kamIso} from './Video3D45';
import {CahayaMasjid, MasjidDalam3D, SHAF_Z} from './MasjidDalam3D';

// VIDEO 48 VERSI 3D (Riyadus: Nabi ﷺ beristighfar lebih dari 70 kali sehari, dari Abu Hurairah).
// Teks, kartu, dan suara diambil utuh dari HadistShorts (hadist.json, index 47). Yang diganti hanya latar.
// Adab: Nabi ﷺ = Rasul3D baku (sosok cahaya + nama), tidak diberi gerak ibadah tertentu; istighfar digambarkan
// sebagai metafora: butir cahaya yang naik satu per satu. Tokoh biasa: duduk menengadahkan tangan.
// "Dosa tak terhitung" = bintik gelap kecil yang melayang, lalu lenyap saat beristighfar (metafora, bukan dalil baru).

export const DURASI_3D_48 = 1742; // 58.07 detik

type Kam = {a: V3; b: V3; la: V3; lb: V3; fov?: number};
const kamera = (k: Kam, f: number, lama: number): {pos: V3; look: V3; fov: number} => {
  const t = ease(sm(f, 0, lama));
  return {pos: mixV(k.a, k.b, t), look: mixV(k.la, k.lb, t), fov: k.fov ?? 34};
};

const TOKOH = {gamis: '#6F7F5A', kain: '#E8E0CC', dalam: '#EFE7D6'};
const JX = [-3.4, -2.4, -0.6, 0.6, 2.4, 3.4];
const WARNA = ['#D9CDB4', '#8FA6A0', '#C9B48A', '#EFE6D2', '#B7C5BE', '#A88F6E'];
const TUTUP = ['sorban', 'peci', 'ghutra'] as const;

// tangan: di lutut (0) .. menengadah di depan dada (1), untuk orang duduk
const tanganDoa = (x: number, z: number, rot: number, d: number) => {
  const lutut = {kanan: lw(x, z, rot, [-0.14, 0.27, 0.3]), kiri: lw(x, z, rot, [0.14, 0.27, 0.3])};
  const angkat = {kanan: lw(x, z, rot, [-0.13, 0.78, 0.36]), kiri: lw(x, z, rot, [0.13, 0.78, 0.36])};
  return {
    tangan: {kanan: mixV(lutut.kanan, angkat.kanan, d), kiri: mixV(lutut.kiri, angkat.kiri, d)},
    putarTangan: {kanan: -1.1 * d, kiri: 1.1 * d},
    genggam: {kanan: 0.25 * d, kiri: 0.25 * d},
  };
};

/* butir cahaya naik satu per satu (istighfar), berbiji acak tetap */
const ButirNaik: React.FC<{p0: V3; f: number; mulai: number; n: number; jeda: number; sebar?: number; tinggi?: number; umur?: number}> = ({p0, f, mulai, n, jeda, sebar = 0.3, tinggi = 2.2, umur = 120}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const u = (f - mulai - i * jeda) / umur;
      if (u <= 0 || u > 1) return null;
      const a = sm(u, 0, 0.1) * (1 - sm(u, 0.7, 1));
      const r = Math.sin(i * 12.9898 + 3.1) * 43758.5453;
      const fr = r - Math.floor(r);
      const ang = fr * Math.PI * 2;
      const rad = sebar * Math.sqrt(fr);
      const p: V3 = [p0[0] + Math.cos(ang) * rad + Math.sin(u * 5 + i) * 0.04, p0[1] + ease(u) * tinggi, p0[2] + Math.sin(ang) * rad];
      return (
        <group key={i}>
          <mesh position={p}>
            <sphereGeometry args={[0.03, 12, 10]} />
            <meshBasicMaterial color="#FFDC92" transparent opacity={a} toneMapped={false} />
          </mesh>
          <Pendar p={p} s={0.3} opa={0.55 * a} warna="#FFD98A" />
        </group>
      );
    })}
  </>
);

/* bintik gelap kecil melayang di sekitar tokoh; hapus 0..1 membuatnya lenyap satu per satu */
const Bintik: React.FC<{c: V3; f: number; n: number; hapus: number}> = ({c, f, n, hapus}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const r = Math.sin(i * 78.233 + 1.7) * 43758.5453;
      const fr = r - Math.floor(r);
      const lenyap = sm(hapus, fr * 0.85, fr * 0.85 + 0.15);
      if (lenyap >= 1) return null;
      const ang = fr * Math.PI * 2 + f / (140 + i * 3);
      const rad = 0.55 + 0.45 * ((i * 0.37) % 1);
      const p: V3 = [c[0] + Math.cos(ang) * rad, c[1] + 0.2 + ((i * 0.61) % 1) * 1.1 + Math.sin(f / 50 + i) * 0.05, c[2] + Math.sin(ang) * rad];
      return (
        <mesh key={i} position={p} scale={1 - lenyap}>
          <sphereGeometry args={[0.022, 10, 8]} />
          <meshBasicMaterial color="#231C18" transparent opacity={0.6 * (1 - lenyap)} depthWrite={false} />
        </mesh>
      );
    })}
  </>
);

/* ---------- di dalam masjid (fajar) ---------- */
const MIHRAB: V3 = [0, 0, -9.1];
const Masjid: React.FC<{k: Kam; lama: number; mulai: number; nabi?: boolean; shaf?: number[]; butir?: {n: number; jeda: number; mulai: number}; doaShaf?: boolean; tokoh?: {doa: number; butir?: number}}> = ({k, lama, mulai, nabi, shaf = [], butir, doaShaf, tokoh}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const angkat = ease(sm(f, 10, 40));
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <CahayaMasjid />
      <MasjidDalam3D f={g} />
      {nabi && <Rasul3D p={MIHRAB} f={g} kuat={0.95} />}
      {nabi && butir && <ButirNaik p0={[MIHRAB[0], 1.0, MIHRAB[2] + 0.2]} f={f} mulai={butir.mulai} n={butir.n} jeda={butir.jeda} sebar={0.55} tinggi={2.4} />}
      {shaf.map((r) =>
        JX.map((x, i) => {
          const z = SHAF_Z[r];
          const pose = tanganDoa(x, z, Math.PI, doaShaf ? angkat * (0.85 + 0.15 * ((i + r) % 2)) : 0);
          return <Manusia key={`${r}-${i}`} x={x} z={z} rotY={Math.PI} f={g + i * 17 + r * 40} duduk={1} gamis={WARNA[(i + r) % 6]} jenggot={i % 3 !== 1} wajah tutup={TUTUP[(i + r) % 3]} tangan={pose.tangan} putarTangan={pose.putarTangan} genggam={pose.genggam} tunduk={doaShaf ? 0.14 : 0.08} />;
        }),
      )}
      {tokoh && (() => {
        const x = 0, z = -6.6;
        const pose = tanganDoa(x, z, Math.PI, tokoh.doa * angkat);
        return (
          <>
            <Manusia x={x} z={z} rotY={Math.PI} f={g} duduk={1} gamis={TOKOH.gamis} kain={TOKOH.kain} dalam={TOKOH.dalam} jenggot wajah tutup="sorban" tangan={pose.tangan} putarTangan={pose.putarTangan} genggam={pose.genggam} tunduk={0.16} />
            {tokoh.butir && <ButirNaik p0={lw(x, z, Math.PI, [0, 1.4, 0.2])} f={f} mulai={30} n={tokoh.butir} jeda={1.7} sebar={0.35} />}
          </>
        );
      })()}
    </Kanvas>
  );
};

/* ---------- kamar malam: kita, dosa tak terhitung ---------- */
const Kamar: React.FC<{k: Kam; lama: number; mulai: number; doa?: boolean}> = ({k, lama, mulai, doa}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const x = 0, z = 0.45, rot = 0;
  const d = doa ? ease(sm(f, 6, 34)) : 0;
  const pose = tanganDoa(x, z, rot, d);
  const hapus = doa ? sm(f, 20, 80) : 0;
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <color attach="background" args={['#140D08']} />
      <hemisphereLight args={['#6A5440', '#2A1A10', 0.9]} />
      <directionalLight position={[2, 4, 6]} intensity={0.35} color="#8FA2C8" />
      <Ruang3D f={g} />
      <Manusia x={x} z={z} rotY={rot} f={g} duduk={1} gamis={TOKOH.gamis} kain={TOKOH.kain} dalam={TOKOH.dalam} jenggot wajah tutup="sorban" tangan={pose.tangan} putarTangan={pose.putarTangan} genggam={pose.genggam} tunduk={doa ? 0.14 : 0.22 + 0.03 * Math.sin(g / 50)} />
      <Bintik c={[x, 0.3, z]} f={g} n={46} hapus={hapus} />
      {doa && <ButirNaik p0={lw(x, z, rot, [0, 1.4, 0.2])} f={f} mulai={14} n={30} jeda={1.6} sebar={0.3} />}
    </Kanvas>
  );
};

/* ---------- susunan gambar (frame video kisah; teks dari hadist.json) ---------- */
type Shot = {dari: number; sampai: number; isi: (lama: number) => React.ReactNode};
const KAM_RASUL: Kam = {a: [1.3, 1.6, -2.6], b: [1.0, 1.5, -3.6], la: [0, 1.1, -9], lb: [0, 1.12, -9]};
const SHOT: Shot[] = [
  // 0–4,4: manusia paling mulia pun beristighfar — sosok cahaya Nabi ﷺ, butir cahaya naik
  {dari: 0, sampai: 131, isi: (l) => <Masjid lama={l} mulai={0} nabi butir={{n: 14, jeda: 7, mulai: 8}} k={KAM_RASUL} />},
  // 4,4–7,3: berapa kali dalam sehari? — masjid dari atas (isometris), kamera naik pelan
  {dari: 131, sampai: 218, isi: (l) => <Udara lama={l} mulai={440} jejak={false} k={kamIso([0.8, 1.4, -9.5], [1.2, 1.9, -11.8], 30, 38, true)} />},
  // 7,3–13,7: Abu Hurairah meriwayatkan — jamaah duduk di depan Nabi ﷺ
  {dari: 218, sampai: 412, isi: (l) => <Masjid lama={l} mulai={100} nabi shaf={[1, 2]} k={{a: [1.2, 2.3, 0.4], b: [0.9, 2.1, -0.8], la: [0, 1.3, -9], lb: [0, 1.3, -9]}} />},
  // 13,7–22: bacaan Arab — berjalan ke masjid saat fajar, kamera isometris turun ke belakang tokoh
  {dari: 412, sampai: 660, isi: (l) => <Udara lama={l} mulai={0} turun jejak={false} k={kamIso([0.9, 0.3, 7.6], [0.6, 0.3, 0.6], 24, 25)} />},
  // 22–26,8: "aku beristighfar dan bertaubat" — butir cahaya naik satu per satu
  {dari: 660, sampai: 804, isi: (l) => <Masjid lama={l} mulai={300} nabi butir={{n: 20, jeda: 6, mulai: 4}} k={{a: [1.2, 1.35, -5.4], b: [0.9, 1.32, -6.1], la: [0, 1.2, -9], lb: [0, 1.25, -9]}} />},
  // 26,8–30,6: lebih dari tujuh puluh kali — lebih dari 70 butir
  {dari: 804, sampai: 919, isi: (l) => <Masjid lama={l} mulai={450} nabi butir={{n: 74, jeda: 1.2, mulai: 2}} k={{a: [-1.0, 1.3, -5.6], b: [-0.8, 1.45, -6.0], la: [0, 1.6, -9], lb: [0, 1.75, -9]}} />},
  // 30,6–36: manusia paling bertakwa — jamaah dan Nabi ﷺ, kamera naik pelan dari belakang shaf
  {dari: 919, sampai: 1080, isi: (l) => <Masjid lama={l} mulai={600} nabi shaf={[1, 2]} k={{a: [0, 2.4, -0.4], b: [0, 3.3, -1.0], la: [0, 1.0, -9], lb: [0, 0.9, -9]}} />},
  // 36–40,7: lalu kita, dosanya tak terhitung — kamar malam, bintik gelap
  {dari: 1080, sampai: 1222, isi: (l) => <Kamar lama={l} mulai={0} k={{a: [0.9, 1.5, 4.6], b: [0.7, 1.45, 4.1], la: [0, 1.15, 0.45], lb: [0, 1.15, 0.45]}} />},
  // 40,7–43,4: biasakan istighfar — tangan menengadah, bintik lenyap, cahaya naik
  {dari: 1222, sampai: 1303, isi: (l) => <Kamar lama={l} mulai={150} doa k={{a: [-0.9, 1.5, 4.5], b: [-0.7, 1.45, 4.1], la: [0, 1.15, 0.45], lb: [0, 1.15, 0.45]}} />},
  // 43,4–46,8: taubat bukan hanya untuk pendosa besar — jamaah beragam menengadahkan tangan
  {dari: 1303, sampai: 1404, isi: (l) => <Masjid lama={l} mulai={800} shaf={[1, 2]} doaShaf k={{a: [-0.4, 2.3, -8.7], b: [0.4, 2.2, -8.6], la: [0, 1.2, -4.6], lb: [0, 1.2, -4.6], fov: 46}} />},
  // 46,8–52,4: contohlah Nabi ﷺ — tokoh di masjid, lebih dari 70 butir
  {dari: 1404, sampai: 1572, isi: (l) => <Masjid lama={l} mulai={900} tokoh={{doa: 1, butir: 74}} k={{a: [1.0, 1.4, -8.9], b: [0.7, 1.35, -8.9], la: [0, 1.3, -6.6], lb: [0, 1.3, -6.6], fov: 52}} />},
  // 52,4–akhir: penutup — kamera naik dari belakang tokoh ke atas masjid
  {dari: 1572, sampai: DURASI_3D_48, isi: (l) => <Masjid lama={l} mulai={700} nabi shaf={[1, 2]} butir={{n: 40, jeda: 3, mulai: 4}} k={{a: [0, 3.0, -0.8], b: [0, 4.2, 0.2], la: [0, 1.0, -9], lb: [0, 0.9, -9]}} />},
];

const AWAL = 8;
const SAPU = 9;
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

export const Latar3D48: React.FC = () => (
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

export const Hadist3D48: React.FC = () => {
  const siap = usePramuatPH();
  if (!siap) return <AbsoluteFill style={{background: '#100a06'}} />;
  return (
    <AbsoluteFill>
      <Latar3D48 />
      <HadistShorts index={47} tanpaLatar />
    </AbsoluteFill>
  );
};
