import React, {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RBHasil, bangunRB, useFbx} from './Rocketbox';
import {Lantai} from './Dunia3D';

const Orang: React.FC<{rb: RBHasil | null; f: number; klip: string; x: number; z?: number; rotY?: number}> = ({rb, f, klip, x, z = 0, rotY = 0}) => {
  if (!rb) return null;
  const c = rb.clips[klip];
  rb.mixer.stopAllAction();
  rb.mixer.clipAction(c).play();
  rb.mixer.setTime((f / 30) % c.duration);
  rb.inst.updateMatrixWorld(true);
  return <primitive object={rb.inst} position={[x, 0, z]} rotation={[0, rotY, 0]} scale={0.01} />;
};

const Cam: React.FC = () => {
  const {camera} = useThree();
  useLayoutEffect(() => {
    camera.position.set(0, 1.5, 5.2);
    camera.lookAt(0, 1.0, 0);
    const c = camera as THREE.PerspectiveCamera;
    c.fov = 32;
    c.near = 0.1;
    c.far = 300;
    c.updateProjectionMatrix();
  });
  return null;
};

export const UjiRocketbox: React.FC = () => {
  const f = useCurrentFrame();
  const model = useFbx('rocketbox/Male_Adult_01.fbx');
  const walk = useFbx('rocketbox/m_walk_neutral.fbx');
  const idle = useFbx('rocketbox/m_idle_breathe_01.fbx');
  const talk = useFbx('rocketbox/m_gestic_talk_neutral_01.fbx');
  const a = useMemo(() => (model && walk && idle && talk ? bangunRB(model, {walk, idle, talk}, {gamis: '#7A5C42', kain: '#EDE2CA', sorban: true, jenggot: true}) : null), [model, walk, idle, talk]);
  const b = useMemo(() => (model && walk && idle && talk ? bangunRB(model, {walk, idle, talk}, {gamis: '#3F7C7C', kain: '#EDE2CA', sorban: false, jenggot: false}) : null), [model, walk, idle, talk]);
  return (
    <AbsoluteFill style={{background: '#F3DEB8'}}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{position: [0, 1.4, 6], fov: 32}}>
        <Cam />
        <color attach="background" args={['#F3DEB8']} />
        <hemisphereLight args={['#CFE0F0', '#E2C595', 1.5]} />
        <directionalLight position={[4, 8, 5]} intensity={3} castShadow shadow-mapSize={[2048, 2048]} />
        <Lantai ukuran={60} />
        <Orang rb={a} f={f} klip="walk" x={-0.7} />
        <Orang rb={b} f={f} klip="idle" x={0.7} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
