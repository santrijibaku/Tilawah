import React, {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {useHDRI, usePramuatPH} from './PolyHaven';
import {Lantai, Masjid3D, Rumah3D, Manusia} from './Dunia3D';
import {TembokRendah3D} from './Detail3D';
import {AirMancur3D, Bangku3D, Guci3D, Kambing3D, Kantong3D, Keranjang3D, Lentera3D, Palem3D, Tenda3D} from './Objek3D';

// Foto pemeriksaan objek: tiap frame = satu objek dari dekat
type Sh = {nama: string; el: (f: number) => React.ReactNode; cam: [number, number, number]; look: [number, number, number]; fov?: number};
const D: Sh[] = [
  {nama: 'palem', el: (f) => <Palem3D p={[0, 0, 0]} f={f} seed={2} s={1.1} />, cam: [0, 4.2, 10], look: [0, 3.8, 0], fov: 40},
  {nama: 'guci', el: () => (<><Guci3D p={[-0.3, 0, 0]} s={1.1} /><Guci3D p={[0.35, 0, 0.1]} s={0.8} warna="#8F5B38" /></>), cam: [0, 0.9, 2.6], look: [0, 0.4, 0]},
  {nama: 'keranjang', el: () => (<><Keranjang3D p={[-0.4, 0, 0]} /><Bangku3D p={[0.6, 0, -0.4]} rotY={0.3} /></>), cam: [0, 1.1, 2.8], look: [0, 0.35, 0]},
  {nama: 'kambing', el: (f) => (<><Kambing3D p={[-0.3, 0, 0]} rotY={1.2} f={f} /><Kambing3D p={[0.5, 0, -0.9]} rotY={-0.6} f={f + 40} seed={2} warna="#7A5A3E" belang="#2E241D" /></>), cam: [0, 1.0, 3.2], look: [0, 0.45, 0]},
  {nama: 'lentera', el: (f) => (<><Lentera3D p={[-0.9, 0, 0.6]} f={f} /><AirMancur3D p={[0.8, 0, -1.2]} f={f} /></>), cam: [0, 2.0, 5.2], look: [0, 1.0, 0]},
  {nama: 'kantong', el: (f) => <Kantong3D p={[0, 0.3, 0]} f={f} s={2} />, cam: [0, 0.45, 1.1], look: [0, 0.2, 0]},
  {nama: 'masjid', el: () => <Masjid3D />, cam: [2, 2.5, 9], look: [0, 2.5, 0]},
  {nama: 'rumah', el: () => (<><Rumah3D /><TembokRendah3D p={[8, 0, 0.5]} panjang={3} /></>), cam: [2.8, 1.6, 6.5], look: [2.8, 1.5, 0]},
  {nama: 'tenda', el: (f) => <Tenda3D p={[0, 2.5, 0]} w={4} d={2.4} f={f} />, cam: [0, 1.5, 7.5], look: [0, 1.5, 0]},
];
const Cam: React.FC<{pos: [number, number, number]; look: [number, number, number]; fov: number}> = ({pos, look, fov}) => {
  const {camera, scene, gl} = useThree();
  const hdr = useHDRI('goegap');
  const env = useMemo(() => (hdr ? new THREE.PMREMGenerator(gl).fromEquirectangular(hdr).texture : null), [gl, hdr]);
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.lookAt(...look);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
    scene.environment = env;
    scene.environmentIntensity = 0.45;
  });
  return null;
};
export const UjiObjek: React.FC = () => {
  const phSiap = usePramuatPH();
  const f = useCurrentFrame();
  const d = D[f % D.length];
  if (!phSiap) return <AbsoluteFill style={{background: '#1a100a'}} />;
  return (
    <AbsoluteFill style={{background: '#E9D8B8'}}>
      <ThreeCanvas width={1080} height={1920} shadows="soft">
        <Cam pos={d.cam} look={d.look} fov={d.fov ?? 34} />
        <color attach="background" args={['#E9D8B8']} />
        <hemisphereLight args={['#CFE0F0', '#E2C595', 1.5]} />
        <directionalLight position={[8, 11, 7]} intensity={3.1} color="#FFE0AE" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0004} />
        <Lantai ukuran={40} />
        {d.el(30)}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
export const JUMLAH_OBJEK = D.length;
void Manusia;
