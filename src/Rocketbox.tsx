import React, {useEffect, useMemo, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';
import {clone as skClone} from 'three/examples/jsm/utils/SkeletonUtils.js';

// Tokoh hibrid: kerangka + gerakan Microsoft Rocketbox (MIT) dengan kepala/tangan/kaki polos (tanpa wajah), jubah dan sorban buatan sendiri yang ikut tulang.

const GIF = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const cache: Record<string, Promise<THREE.Group>> = {};
const muat = (url: string) => {
  if (!cache[url]) {
    cache[url] = new Promise((res, rej) => {
      const mgr = new THREE.LoadingManager();
      mgr.setURLModifier((u) => (/\.(tga|png|jpg)$/i.test(u) ? GIF : u));
      new FBXLoader(mgr).load(staticFile(url), res, undefined, rej);
    });
  }
  return cache[url];
};

export const useFbx = (url: string) => {
  const [obj, setObj] = useState<THREE.Group | null>(null);
  const [h] = useState(() => delayRender('fbx ' + url));
  useEffect(() => {
    muat(url).then(
      (o) => {
        setObj(o);
        setTimeout(() => continueRender(h), 1500);
      },
      (e) => {
        console.error(e);
        continueRender(h);
      },
    );
  }, [url, h]);
  return obj;
};

const KULIT = '#C99468';

const lathe = (profil: [number, number][], seg = 40) => new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), seg);

export type RBHasil = {inst: THREE.Object3D; bone: (n: string) => THREE.Bone; mixer: THREE.AnimationMixer; clips: Record<string, THREE.AnimationClip>};

export const bangunRB = (model: THREE.Group, klip: Record<string, THREE.Group>, o: {gamis: string; kain: string; sorban: boolean; jenggot: boolean}): RBHasil => {
  const inst = skClone(model) as THREE.Group;
  const bones: Record<string, THREE.Bone> = {};
  inst.traverse((c) => {
    if ((c as THREE.Bone).isBone) bones[c.name] = c as THREE.Bone;
  });
  const bone = (n: string) => bones[n];
  // 1) mesh asli: kepala polos berwarna kulit, hanya tangan dan kaki dari badan, tanpa pakaian asli / rambut / bulu mata
  const sm = inst.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh;
  const g = sm.geometry;
  const idx = g.index ? g.index.array : Uint32Array.from({length: g.attributes.position.count}, (_, i) => i);
  const groups = g.groups;
  const skinIdx = g.attributes.skinIndex as THREE.BufferAttribute;
  const skinW = g.attributes.skinWeight as THREE.BufferAttribute;
  const names = sm.skeleton.bones.map((b) => b.name);
  const dom = (v: number) => {
    let best = 0, bw = -1;
    for (let k = 0; k < 4; k++) {
      const w = skinW.getComponent(v, k);
      if (w > bw) {
        bw = w;
        best = skinIdx.getComponent(v, k);
      }
    }
    return names[best];
  };
  const keep: number[] = [];
  const kepala: number[] = [];
  groups.forEach((gr) => {
    for (let i = gr.start; i < gr.start + gr.count; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2];
      if (gr.materialIndex === 1) kepala.push(a, b, c);
      else if (gr.materialIndex === 0) {
        const nm = dom(a);
        if (/Hand|Finger|Toe|Foot/.test(nm) && /Hand|Finger|Toe|Foot/.test(dom(b))) keep.push(a, b, c);
      }
    }
  });
  const ng = g.clone();
  ng.setIndex([...keep, ...kepala]);
  ng.clearGroups();
  ng.addGroup(0, keep.length, 0);
  ng.addGroup(keep.length, kepala.length, 1);
  sm.geometry = ng;
  sm.material = [new THREE.MeshStandardMaterial({color: KULIT, roughness: 0.7}), new THREE.MeshStandardMaterial({color: KULIT, roughness: 0.7})];
  sm.castShadow = true;
  sm.frustumCulled = false;

  // 2) rangka pose bind untuk menyelaraskan sumbu tulang dengan dunia
  inst.updateMatrixWorld(true);
  const wq = (b: THREE.Object3D) => b.getWorldQuaternion(new THREE.Quaternion());
  const wp = (b: THREE.Object3D) => b.getWorldPosition(new THREE.Vector3());
  const lokalKe = (b: THREE.Object3D, m: THREE.Object3D, pos: THREE.Vector3) => {
    // pasang m sebagai anak b, sehingga di pose bind m berada di pos (dunia) dan tegak lurus dunia
    b.add(m);
    const inv = new THREE.Matrix4().copy(b.matrixWorld).invert();
    m.position.copy(pos.clone().applyMatrix4(inv));
    m.quaternion.copy(wq(b).invert());
    // skala dunia akibat skala fbx (cm) diabaikan: geometri dibuat dalam satuan cm
  };
  const matJubah = new THREE.MeshStandardMaterial({color: o.gamis, roughness: 0.88, side: THREE.DoubleSide});
  const matKain = new THREE.MeshStandardMaterial({color: o.kain, roughness: 0.9});
  const matEmas = new THREE.MeshStandardMaterial({color: '#C9A24A', roughness: 0.35, metalness: 0.5});

  const pel = bone('Bip01_Pelvis');
  const sp1 = bone('Bip01_Spine1');
  const pelW = wp(pel);

  // rok panjang: menempel di pelvis, ujung ke mata kaki
  const tinggiPel = pelW.y; // cm
  const rok = lathe(
    [
      [31, 4],
      [30, 18],
      [27, 40],
      [24, 62],
      [21, 88],
      [19.5, tinggiPel + 6],
    ].map(([r, y]) => [r, y - tinggiPel] as [number, number]),
    36,
  );
  const mRok = new THREE.Mesh(rok, matJubah);
  mRok.castShadow = true;
  lokalKe(pel, mRok, new THREE.Vector3(pelW.x, pelW.y, pelW.z));
  mRok.userData.rok = true;

  // badan atas: dari pinggang ke bahu, menempel di Spine1
  const sW = wp(sp1);
  const badan = lathe(
    [
      [19.5, -14],
      [18.5, 0],
      [19.5, 14],
      [21.5, 28],
      [22, 40],
      [14, 46],
      [7, 48],
    ],
    36,
  );
  const mBadan = new THREE.Mesh(badan, matJubah);
  mBadan.scale.set(1, 1, 0.78);
  mBadan.castShadow = true;
  lokalKe(sp1, mBadan, new THREE.Vector3(sW.x, sW.y - 2, sW.z));
  // sabuk
  const mSabuk = new THREE.Mesh(new THREE.TorusGeometry(19.2, 3, 10, 36), new THREE.MeshStandardMaterial({color: '#B88A4A', roughness: 0.6}));
  mSabuk.rotation.x = Math.PI / 2;
  mSabuk.scale.set(1, 0.8, 1);
  mBadan.add(mSabuk);
  mSabuk.position.set(0, -6, 0);

  // lengan: ruas silinder dari tulang ke anak tulangnya
  const ruas = (nama: string, anak: string, r1: number, r2: number) => {
    const b = bone(nama);
    const c = bone(anak);
    const a = wp(b);
    const z = wp(c);
    const len = a.distanceTo(z);
    const grp = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, 18), matJubah);
    cyl.castShadow = true;
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(r1, 14, 10), matJubah);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(r2, 14, 10), matJubah);
    s1.position.y = -len / 2;
    s2.position.y = len / 2;
    grp.add(cyl, s1, s2);
    const m = new THREE.Group();
    m.add(grp);
    b.add(m);
    const inv = new THREE.Matrix4().copy(b.matrixWorld).invert();
    const mid = a.clone().add(z).multiplyScalar(0.5).applyMatrix4(inv);
    m.position.copy(mid);
    const dirW = z.clone().sub(a).normalize();
    const qb = wq(b).invert();
    const dirL = dirW.clone().applyQuaternion(qb);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirL);
  };
  ruas('Bip01_L_UpperArm', 'Bip01_L_Forearm', 6.2, 5.6);
  ruas('Bip01_L_Forearm', 'Bip01_L_Hand', 5.6, 7.2);
  ruas('Bip01_R_UpperArm', 'Bip01_R_Forearm', 6.2, 5.6);
  ruas('Bip01_R_Forearm', 'Bip01_R_Hand', 5.6, 7.2);
  [bone('Bip01_L_Clavicle'), bone('Bip01_R_Clavicle')].forEach((cl) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(7.4, 14, 10), matJubah);
    const p = wp(bone(cl.name.replace('Clavicle', 'UpperArm')));
    lokalKe(cl, m, p);
  });
  // leher
  const head = bone('Bip01_Head');
  const hW = wp(head);
  const leher = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.8, 12, 16), new THREE.MeshStandardMaterial({color: '#B7825A', roughness: 0.75}));
  lokalKe(bone('Bip01_Neck'), leher, wp(bone('Bip01_Neck')).add(new THREE.Vector3(0, 4, 0)));
  // penutup kepala
  const pk = new THREE.Group();
  if (o.sorban) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), matKain);
    w.scale.set(12.8, 9.6, 13.8);
    w.castShadow = true;
    pk.add(w);
    for (let i = 0; i < 3; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(11.6 - i * 1.2, 2.4, 10, 32), i % 2 ? new THREE.MeshStandardMaterial({color: '#E4D8BC', roughness: 0.92}) : matKain);
      t.rotation.x = Math.PI / 2;
      t.position.y = -3.6 + i * 3.2;
      pk.add(t);
    }
    const ekor = new THREE.Mesh(new THREE.CapsuleGeometry(3.6, 24, 6, 12), matKain);
    ekor.position.set(-7, -14, -11);
    ekor.scale.set(1, 1, 0.45);
    pk.add(ekor);
  } else {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(10, 10.5, 7.5, 28), new THREE.MeshStandardMaterial({color: '#22222D', roughness: 0.85}));
    p.castShadow = true;
    pk.add(p);
    const t = new THREE.Mesh(new THREE.TorusGeometry(10.3, 0.6, 6, 28), matEmas);
    t.rotation.x = Math.PI / 2;
    t.position.y = -3.6;
    pk.add(t);
  }
  if (o.jenggot) {
    const j = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({color: '#2E221A', roughness: 0.95}));
    j.scale.set(7.4, 8.5, 7);
    j.position.set(0, -13, 3);
    pk.add(j);
  }
  // posisi pk relatif kepala: pusat kepala sedikit di atas tulang Head
  const hp = hW.clone().add(new THREE.Vector3(0, 9, 1));
  pk.position.y = 12; // naik dari pusat kepala ke ubun-ubun (dalam sumbu dunia pose bind)
  const holder = new THREE.Group();
  holder.add(pk);
  lokalKe(head, holder, hp.add(new THREE.Vector3(0, 6, 0)));

  const mixer = new THREE.AnimationMixer(inst);
  const clips: Record<string, THREE.AnimationClip> = {};
  Object.entries(klip).forEach(([k, grp]) => {
    const c = grp.animations[0].clone();
    // gerak di tempat: hapus translasi akar horizontal
    c.tracks = c.tracks.filter((t) => !(t.name.startsWith('Bip01.position')));
    clips[k] = c;
  });
  return {inst, bone, mixer, clips};
};
