import React, {useLayoutEffect, useMemo} from 'react';
import {useHDRI, usePramuatPH} from './PolyHaven';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Manusia} from './Dunia3D';

// Foto pemeriksaan tokoh: frame 0-3 = sudut kamera berbeda (depan, 3/4, samping, belakang); props.dekat = close-up kepala
const Cam: React.FC<{pos: [number, number, number]; look: [number, number, number]; fov: number}> = ({pos, look, fov}) => {
  const {camera, scene, gl} = useThree();
  const hdr = useHDRI('goegap');
  const env = useMemo(() => (hdr ? new THREE.PMREMGenerator(gl).fromEquirectangular(hdr).texture : null), [gl, hdr]);
  useLayoutEffect(() => {
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    camera.position.set(...pos);
    camera.lookAt(...look);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
};
export const UjiTokoh: React.FC<{dekat?: boolean; jalan?: number; cx?: number}> = ({dekat = false, jalan = 0, cx = 0}) => {
  const phSiap = usePramuatPH();
  const f = useCurrentFrame();
  const sudut = [0, 0.8, 1.57, 3.14][f % 4];
  const r = dekat ? 1.3 : 4.2;
  const ty = dekat ? 1.6 : 0.95;
  const pos: [number, number, number] = [cx + Math.sin(sudut) * r, ty + 0.1, Math.cos(sudut) * r];
  if (!phSiap) return <AbsoluteFill style={{background: '#1a100a'}} />;
  return (
    <AbsoluteFill style={{background: '#CFE0EA'}}>
      <ThreeCanvas width={1080} height={1920} shadows="soft">
        <Cam pos={pos} look={[cx, ty, 0]} fov={dekat ? 30 : 32} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 6, 4]} intensity={2.2} castShadow />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial color="#D9C7A4" />
        </mesh>
        <Manusia x={-0.45} z={0} rotY={0} f={30} gamis="#7A5C42" jenggot fase={1.2} jalan={jalan} />
        <Manusia x={0.45} z={0} rotY={0} f={30} gamis="#3F7C7C" kain="#D8CDB8" sorban={false} fase={1.2} jalan={jalan} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
