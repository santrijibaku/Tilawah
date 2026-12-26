import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';

// Tekstur foto dan HDRI dari Poly Haven (CC0), disimpan di public/polyhaven.
// Dimuat sekali per tab; render ditahan (delayRender) sampai gambar siap supaya tidak ada frame kosong/berkedip.

type Set = {map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture};
const muat = new Map<string, Promise<THREE.Texture>>();
const siap = new Map<string, THREE.Texture>();
const loader = new THREE.TextureLoader();
const tex = (path: string, srgb: boolean) => {
  const k = path + srgb;
  if (!muat.has(k))
    muat.set(
      k,
      new Promise((res, rej) =>
        loader.load(
          staticFile(path),
          (t) => {
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.anisotropy = 8;
            if (srgb) t.colorSpace = THREE.SRGBColorSpace;
            siap.set(k, t);
            res(t);
          },
          undefined,
          rej,
        ),
      ),
    );
  return muat.get(k)!;
};
const salin = (t: THREE.Texture, ulang: [number, number]) => {
  const c = t.clone();
  c.repeat.set(ulang[0], ulang[1]);
  c.needsUpdate = true;
  return c;
};

const SEMUA = ['old_sandstone_02', 'sandstone_blocks_04', 'sandstone_blocks_08', 'sandstone_cracks', 'gravelly_sand', 'dark_wood', 'rough_linen', 'brown_leather'];
let _hdr: Promise<THREE.DataTexture> | null = null;
let _hdrSiap: THREE.DataTexture | null = null;
const muatHDR = () =>
  (_hdr ??= new Promise((res, rej) =>
    new RGBELoader().load(
      staticFile('polyhaven/goegap_1k.hdr'),
      (x) => {
        x.mapping = THREE.EquirectangularReflectionMapping;
        _hdrSiap = x;
        res(x);
      },
      undefined,
      rej,
    ),
  ));
// panggil di komponen paling atas (di luar ThreeCanvas): render ditahan sampai semua tekstur dan HDRI siap
export const usePramuatPH = (): boolean => {
  const [h] = useState(() => delayRender('pramuat polyhaven'));
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const semua: Promise<unknown>[] = [muatHDR()];
    SEMUA.forEach((n) => semua.push(tex(`polyhaven/${n}/diff.jpg`, true), tex(`polyhaven/${n}/nor.jpg`, false), tex(`polyhaven/${n}/rough.jpg`, false)));
    Promise.all(semua)
      .then(() => setOk(true))
      .catch(() => setOk(true));
  }, []);
  useEffect(() => {
    if (ok) continueRender(h);
  }, [ok, h]);
  return ok;
};

const salinan = new Map<string, Set>();
export const usePH = (nama: string, ulang: [number, number] = [1, 1], warna = true): Set | null => {
  const k = `${nama}|${ulang}|${warna}`;
  if (salinan.has(k)) return salinan.get(k)!;
  const d = siap.get(`polyhaven/${nama}/diff.jpgtrue`);
  const n = siap.get(`polyhaven/${nama}/nor.jpgfalse`);
  const r = siap.get(`polyhaven/${nama}/rough.jpgfalse`);
  if (!d || !n || !r) return null;
  const s: Set = {map: warna ? salin(d, ulang) : (null as unknown as THREE.Texture), normalMap: salin(n, ulang), roughnessMap: salin(r, ulang)};
  salinan.set(k, s);
  return s;
};

// bahan berbasis foto: warna, normal, kekasaran. `tint` mengalikan warna (untuk kain berwarna pakai warna=false).
export const BahanPH: React.FC<{
  nama: string;
  ulang?: [number, number];
  tint?: string;
  normal?: number;
  warna?: boolean;
  side?: THREE.Side;
  rough?: number;
  sheen?: number;
}> = ({nama, ulang = [1, 1], tint = '#FFFFFF', normal = 1, warna = true, side, rough = 1, sheen = 0}) => {
  const s = usePH(nama, ulang, warna);
  if (sheen > 0)
    return (
      <meshPhysicalMaterial
        key={s ? 'siap' : 'muat'}
        color={tint}
        map={s && warna ? s.map : null}
        normalMap={s?.normalMap ?? null}
        normalScale={new THREE.Vector2(normal, normal)}
        roughnessMap={s?.roughnessMap ?? null}
        roughness={rough}
        sheen={sheen}
        sheenRoughness={0.8}
        sheenColor={new THREE.Color(tint).lerp(new THREE.Color('#FFFFFF'), 0.15)}
        side={side}
      />
    );
  return (
    <meshStandardMaterial
      key={s ? 'siap' : 'muat'}
      color={tint}
      map={s && warna ? s.map : null}
      normalMap={s?.normalMap ?? null}
      normalScale={new THREE.Vector2(normal, normal)}
      roughnessMap={s?.roughnessMap ?? null}
      roughness={rough}
      side={side}
    />
  );
};

// HDRI gurun sebagai pencahayaan lingkungan (harus sudah dipramuat)
export const useHDRI = (_nama = 'goegap'): THREE.DataTexture | null => _hdrSiap;
