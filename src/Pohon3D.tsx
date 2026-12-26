import React, {useEffect, useMemo, useState} from 'react';
import {continueRender, delayRender} from 'remotion';
import * as THREE from 'three';
import {Tree} from '@dgreenheck/ez-tree';
import type {V3} from './Dunia3D';

// Pohon dan semak gurun dari ez-tree (github.com/dgreenheck/ez-tree, MIT): cabang fraktal + daun kartu ber-alpha.
// Angin dihitung dari nomor frame (tree.update) sehingga aman untuk render terbagi.
// jenis: 'akasia' = tajuk lebar mendatar (khas gurun), 'bidara' = pohon sidr rimbun sedang, 'semak' = perdu rendah.
export type JenisPohon = 'akasia' | 'bidara' | 'semak';

const RESEP: Record<JenisPohon, {preset: string; skala: number; ubah: (o: Tree["options"]) => void}> = {
  akasia: {
    preset: 'Ash Medium',
    skala: 0.095,
    ubah: (o) => {
      o.bark.tint = 0xe0cdb2;
      o.branch.levels = 3;
      o.branch.angle[1] = 62;
      o.branch.angle[2] = 48;
      o.branch.force.direction = {x: 0, y: 1, z: 0};
      o.branch.force.strength = -0.012; // cabang melebar mendatar, bukan menjulang
      o.branch.length[0] = 9;
      o.leaves.tint = 0xe2e0a0;
      o.leaves.size = 1.4;
      o.leaves.count = 9;
    },
  },
  bidara: {
    preset: 'Oak Small',
    skala: 0.1,
    ubah: (o) => {
      o.bark.tint = 0xe6d4ba;
      o.leaves.tint = 0xd6d898;
      o.leaves.size = 1.1;
    },
  },
  semak: {
    preset: 'Bush 1',
    skala: 0.065,
    ubah: (o) => {
      o.bark.tint = 0xdcc8aa;
      o.leaves.tint = 0xe4dca0;
    },
  },
};

const tunggu = new Set<string>();
export const PohonGurun3D: React.FC<{p: V3; f: number; jenis?: JenisPohon; seed?: number; s?: number; rotY?: number}> = ({p, f, jenis = 'akasia', seed = 1, s = 1, rotY = 0}) => {
  const r = RESEP[jenis];
  const tree = useMemo(() => {
    const t = new Tree();
    t.loadPreset(r.preset);
    t.options.seed = 1000 + seed * 977;
    r.ubah(t.options);
    t.generate();
    return t;
  }, [r, seed]);
  // tunggu tekstur kulit batang dan daun siap sebelum frame diambil
  const [h] = useState(() => {
    const k = `${jenis}-${seed}`;
    if (tunggu.has(k)) return null;
    tunggu.add(k);
    return delayRender(`pohon ${k}`);
  });
  useEffect(() => {
    if (h === null) return;
    const id = setTimeout(() => continueRender(h), 400);
    return () => clearTimeout(id);
  }, [h]);
  useEffect(() => () => {
    tree.traverse((o: THREE.Object3D) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
  }, [tree]);
  tree.update(f / 30);
  return <primitive object={tree} position={p} rotation={[0, rotY, 0]} scale={r.skala * s} />;
};
