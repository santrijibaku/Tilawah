import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Manusia} from './Dunia3D';
import {usePramuatPH} from './PolyHaven';

// Cek pahatan kepala dari dekat. Frame 0-3: depan, 3/4, samping, belakang. Prop `peci` untuk tokoh berpeci.
const Cam: React.FC<{pos: [number, number, number]; look: [number, number, number]}> = ({pos, look}) => {
  const {camera} = useThree();
  camera.position.set(...pos);
  camera.lookAt(...look);
  (camera as THREE.PerspectiveCamera).fov = 24;
  camera.updateProjectionMatrix();
  return null;
};
export const UjiKepala: React.FC<{peci?: boolean; wajah?: boolean}> = ({peci = false, wajah = false}) => {
  const phSiap = usePramuatPH();
  const f = useCurrentFrame();
  const sudut = [0, 0.75, 1.57, 3.14][f % 4];
  const h = 1.66;
  if (!phSiap) return <AbsoluteFill style={{background: '#1a100a'}} />;
  return (
    <AbsoluteFill style={{background: '#CFE0EA'}}>
      <ThreeCanvas width={1080} height={1920} shadows="soft">
        <Cam pos={[Math.sin(sudut) * 2.2, h + 0.05, Math.cos(sudut) * 2.2]} look={[0, h - 0.02, 0]} />
        <ambientLight intensity={0.45} />
        <hemisphereLight args={['#FFF3E0', '#8A6A4A', 0.6]} />
        <directionalLight position={[2.5, 4, 3]} intensity={2.4} castShadow />
        <Manusia x={0} z={0} rotY={0} f={0} gamis={peci ? '#3F7C7C' : '#7A5C42'} kain="#EDE2CA" sorban={!peci} jenggot={!peci || wajah} wajah={wajah} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
