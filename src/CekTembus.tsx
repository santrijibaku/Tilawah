import {useFrame, useThree} from '@react-three/fiber';
import {getInputProps, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {MeshBVH} from 'three-mesh-bvh';

// Pemeriksa tembus otomatis (three-mesh-bvh). Aktif hanya bila props render berisi {"cekTembus": true}.
// Yang diperiksa:
//  1. kain penutup kepala (userData.cek = 'penutup') terhadap bagian badan tokoh yang sama di luar kepala
//  2. pedang (userData.cek = 'pedang') terhadap badan/baju tokoh mana pun, kecuali tangan
//  3. antar tokoh: bagian badan satu tokoh terhadap tokoh lain (jabat tangan sengaja: tangan diabaikan)
// Hasil dicetak ke log browser: "TEMBUS f=<frame> <a> >< <b> @x,y,z". Jalankan lewat scripts/cek_tembus.sh.

const AKTIF = (() => {
  try {
    return Boolean((getInputProps() as {cekTembus?: boolean}).cekTembus);
  } catch {
    return false;
  }
})();

const bvhCache = new WeakMap<THREE.BufferGeometry, MeshBVH>();
const bvhDari = (g: THREE.BufferGeometry) => {
  let b = bvhCache.get(g);
  if (!b) {
    b = new MeshBVH(g);
    bvhCache.set(g, b);
  }
  return b;
};

type Info = {mesh: THREE.Mesh; tokoh: string | null; bagian: string | null; cek: string | null; kotak: THREE.Box3};

// cari tokoh pemilik dan bagian tubuh (kepala/tangan) dengan naik ke induk
const kenali = (m: THREE.Object3D) => {
  let tokoh: string | null = null;
  let bagian: string | null = null;
  let cek: string | null = null;
  for (let o: THREE.Object3D | null = m; o; o = o.parent) {
    if (!cek && o.userData.cek) cek = o.userData.cek;
    if (!bagian && o.userData.bagian) bagian = o.userData.bagian;
    if (!tokoh && o.userData.tokoh) tokoh = o.userData.tokoh;
  }
  return {tokoh, bagian, cek};
};

const nama = (i: Info) => {
  const mat = i.mesh.material as THREE.MeshStandardMaterial;
  const warna = mat && mat.color ? '#' + mat.color.getHexString() : '';
  return `${i.tokoh ?? '-'}/${i.cek ?? i.bagian ?? 'badan'}/${i.mesh.name || i.mesh.geometry.type.replace('Geometry', '')}${warna}`;
};

const tembus = (a: Info, b: Info) => {
  if (!a.kotak.intersectsBox(b.kotak)) return false;
  const m = new THREE.Matrix4().copy(a.mesh.matrixWorld).invert().multiply(b.mesh.matrixWorld);
  return bvhDari(a.mesh.geometry).intersectsGeometry(b.mesh.geometry, m);
};

const Pemeriksa: React.FC = () => {
  const {scene} = useThree();
  const f = useCurrentFrame();
  useFrame(() => {
    scene.updateMatrixWorld(true);
    const semua: Info[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.visible || !m.geometry?.attributes?.position) return;
      // benda transparan (cahaya, kabut) dan benda tanpa tokoh/pedang tidak diperiksa
      const mat = m.material as THREE.Material;
      if (mat && (mat as THREE.Material).transparent) return;
      const k = kenali(m);
      if (!k.tokoh && k.cek !== 'pedang') return;
      semua.push({mesh: m, ...k, kotak: new THREE.Box3().setFromObject(m)});
    });
    const lapor = new Set<string>();
    const catat = (a: Info, b: Info) => {
      const p = new THREE.Vector3();
      a.kotak.clone().intersect(b.kotak).getCenter(p);
      const s = `TEMBUS f=${f} ${nama(a)} >< ${nama(b)} @${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
      if (!lapor.has(s)) {
        lapor.add(s);
        console.log(s);
      }
    };
    for (const a of semua) {
      if (a.cek === 'penutup') {
        for (const b of semua) if (b.tokoh === a.tokoh && b.bagian !== 'kepala' && b.cek !== 'penutup' && tembus(a, b)) catat(a, b);
      } else if (a.bagian === 'tangan' || a.bagian === 'lenganBawah') {
        // tangan/lengan bawah menembus badan sendiri (jubah, zirah, dada); sabuk dan lengan lain tidak dihitung
        for (const b of semua)
          if (b.tokoh === a.tokoh && !b.bagian && b.cek !== 'penutup' && !(b.mesh.geometry.type === 'TorusGeometry') && tembus(a, b)) catat(a, b);
      }
      if (a.cek === 'pedang') {
        for (const b of semua) if (b.tokoh && b.bagian !== 'tangan' && b.cek !== 'pedang' && tembus(a, b)) catat(a, b);
      }
    }
    for (let i = 0; i < semua.length; i++)
      for (let j = i + 1; j < semua.length; j++) {
        const a = semua[i];
        const b = semua[j];
        if (!a.tokoh || !b.tokoh || a.tokoh === b.tokoh) continue;
        if (a.bagian === 'tangan' || b.bagian === 'tangan') continue;
        if (tembus(a, b)) catat(a, b);
      }
    console.log(`CEK f=${f} benda=${semua.length} tembus=${lapor.size}`);
  });
  return null;
};

export const CekTembus: React.FC = () => (AKTIF ? <Pemeriksa /> : null);
