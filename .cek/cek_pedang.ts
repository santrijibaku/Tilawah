import * as THREE from 'three';
import {poseDuel} from '../src/Video3D44';
// periksa tembus: titik terdekat dua sumbu bilah, lalu bandingkan jarak dengan tebal penampang kedua bilah ke arah itu
const R = 0.024; // jari-jari terbesar penampang (pangkal), paling aman
const bilah = (p: number[], d: number[]) => {
  const D = new THREE.Vector3(d[0], d[1], d[2]).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D);
  return {a: new THREE.Vector3(...p).addScaledVector(D, 0.085), D, ax: new THREE.Vector3(1, 0, 0).applyQuaternion(q), az: new THREE.Vector3(0, 0, 1).applyQuaternion(q)};
};
const tebal = (b: ReturnType<typeof bilah>, n: THREE.Vector3) => Math.max(R * Math.abs(b.ax.dot(n)), R * 0.18 * Math.abs(b.az.dot(n)));
let burukMin = 9, fb = -1;
for (let f = 0; f < 225; f++) {
  const P = poseDuel(f);
  const A = bilah(P.A.tangan, P.A.d), B = bilah(P.B.tangan, P.B.d);
  let best = 9, n = new THREE.Vector3();
  for (let i = 0; i <= 160; i++) for (let j = 0; j <= 160; j++) {
    const x = A.a.clone().addScaledVector(A.D, 0.8 * i / 160);
    const y = B.a.clone().addScaledVector(B.D, 0.8 * j / 160);
    const d = x.distanceTo(y);
    if (d < best) { best = d; n = y.sub(x).normalize(); }
  }
  const sela = best - tebal(A, n) - tebal(B, n); // < 0 berarti tembus
  if (sela < burukMin) { burukMin = sela; fb = f; }
  if (f % 15 === 0 || sela < 0.003) console.log(f, 'jarak', best.toFixed(4), 'sela', sela.toFixed(4));
}
console.log('SELA TERKECIL', burukMin.toFixed(4), 'frame', fb);
// ujung bilah tidak boleh masuk badan lawan (silinder jari-jari 0,3 di sekitar poros lawan, tinggi 0..1,95)
let dekat = 9, fd = -1;
for (let f = 0; f < 225; f++) {
  const P = poseDuel(f);
  for (const [s, lawanX] of [[P.A, P.xB], [P.B, P.xA]] as const) {
    for (let u = 0.085; u <= 0.885; u += 0.02) {
      const x = s.tangan[0] + s.d[0] * u, y = s.tangan[1] + s.d[1] * u, z = s.tangan[2] + s.d[2] * u;
      if (y > 1.95) continue;
      const r = Math.hypot(x - lawanX, z);
      if (r < dekat) { dekat = r; fd = f; }
    }
  }
}
console.log('BILAH KE POROS LAWAN TERDEKAT', dekat.toFixed(3), 'frame', fd);
