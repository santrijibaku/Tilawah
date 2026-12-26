import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Baju, Manusia} from './Dunia3D';
import {Kanvas} from './Uji3D';
import type {Tutup} from './TokohKartun';

// Cek variasi tokoh berwajah: frame 0-3 = 12 tokoh (wajah dekat), frame 4-5 = badan penuh dengan peran berbeda.
type T = {gamis: string; tutup: Tutup; baju?: Baju; luar?: string; tas?: boolean};
const DAFTAR: T[] = [
  {gamis: '#F2EEE6', tutup: 'syimagh', baju: 'polos'},
  {gamis: '#7A5C42', tutup: 'sorban'},
  {gamis: '#3F7C7C', tutup: 'peci'},
  {gamis: '#EFEBE2', tutup: 'ghutra', baju: 'bisht', luar: '#2A2420'},
  {gamis: '#8A7448', tutup: 'sorban'},
  {gamis: '#5B5F7A', tutup: 'tanpa'},
  {gamis: '#4F6E5C', tutup: 'peci'},
  {gamis: '#6B4E36', tutup: 'helm', baju: 'perang'},
  {gamis: '#6E5A44', tutup: 'sorban'},
  {gamis: '#9A6B4A', tutup: 'tanpa'},
  {gamis: '#2F4F5F', tutup: 'ghutra'},
  {gamis: '#7B6A52', tutup: 'peci'},
];
// peran: bangsawan (bisht), prajurit (zirah+helm), pedagang (polos+tas), pekerja (baju kerja+ikat kepala), ulama (gamis+sorban), pemuda (polos+syimagh)
const PERAN: T[] = [
  {gamis: '#EFEBE2', tutup: 'ghutra', baju: 'bisht', luar: '#2A2420'},
  {gamis: '#5E4A38', tutup: 'helm', baju: 'perang'},
  {gamis: '#E8E2D4', tutup: 'sorban', baju: 'polos', tas: true},
  {gamis: '#A89474', tutup: 'ikat', baju: 'kerja'},
  {gamis: '#3F6A7C', tutup: 'sorban', baju: 'gamis'},
  {gamis: '#F2EEE6', tutup: 'syimagh', baju: 'polos'},
];
export const UjiWajah: React.FC = () => {
  const f = useCurrentFrame();
  const tiga = f >= 4 ? PERAN.slice((f - 4) * 3, (f - 4) * 3 + 3) : DAFTAR.slice((f % 4) * 3, (f % 4) * 3 + 3);
  return (
    <AbsoluteFill style={{background: '#CFDDE8'}}>
      <Kanvas pos={f >= 4 ? [0, 1.15, 5.4] : [0, 1.88, 2.6]} look={f >= 4 ? [0, 1.0, 0] : [0, 1.75, 0]} fov={f >= 4 ? 30 : 22} blur={0}>
        <color attach="background" args={['#CFDDE8']} />
        <hemisphereLight args={['#FFFFFF', '#B0A090', 1.6]} />
        <directionalLight position={[2, 4, 5]} intensity={2.2} castShadow />
        {tiga.map((t, i) => (
          <Manusia key={i} x={(i - 1) * (f >= 4 ? 0.62 : 0.42)} z={-Math.abs(i - 1) * 0.3} rotY={-(i - 1) * 0.25} f={i * 50} gamis={t.gamis} baju={t.baju} luar={t.luar} tas={t.tas} wajah tutup={t.tutup} kain="#EDE2CA" />
        ))}
      </Kanvas>
    </AbsoluteFill>
  );
};
