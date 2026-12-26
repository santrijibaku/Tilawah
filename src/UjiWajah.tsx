import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Manusia} from './Dunia3D';
import {Kanvas} from './Uji3D';
import type {Tutup} from './TokohKartun';

// Cek variasi tokoh berwajah: tiap frame tiga tokoh berdampingan (frame 0-3 = 12 tokoh berbeda).
const DAFTAR: {gamis: string; tutup: Tutup}[] = [
  {gamis: '#F2EEE6', tutup: 'syimagh'},
  {gamis: '#7A5C42', tutup: 'sorban'},
  {gamis: '#3F7C7C', tutup: 'peci'},
  {gamis: '#3F6A7C', tutup: 'syimagh'},
  {gamis: '#8A7448', tutup: 'sorban'},
  {gamis: '#5B5F7A', tutup: 'tanpa'},
  {gamis: '#4F6E5C', tutup: 'peci'},
  {gamis: '#6B4E36', tutup: 'syimagh'},
  {gamis: '#6E5A44', tutup: 'sorban'},
  {gamis: '#9A6B4A', tutup: 'tanpa'},
  {gamis: '#2F4F5F', tutup: 'syimagh'},
  {gamis: '#7B6A52', tutup: 'peci'},
];
export const UjiWajah: React.FC = () => {
  const f = useCurrentFrame();
  const tiga = DAFTAR.slice((f % 4) * 3, (f % 4) * 3 + 3);
  return (
    <AbsoluteFill style={{background: '#CFDDE8'}}>
      <Kanvas pos={[0, 1.85, 2.6]} look={[0, 1.72, 0]} fov={22} blur={0}>
        <color attach="background" args={['#CFDDE8']} />
        <hemisphereLight args={['#FFFFFF', '#B0A090', 1.6]} />
        <directionalLight position={[2, 4, 5]} intensity={2.2} castShadow />
        {tiga.map((t, i) => (
          <Manusia key={i} x={(i - 1) * 0.42} z={-Math.abs(i - 1) * 0.3} rotY={-(i - 1) * 0.25} f={i * 50} gamis={t.gamis} wajah tutup={t.tutup} kain="#EDE2CA" />
        ))}
      </Kanvas>
    </AbsoluteFill>
  );
};
