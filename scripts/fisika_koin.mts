// Letak dinar di karpet dari simulasi fisika (Rapier): koin dijatuhkan dari mulut kantong, memantul, lalu diam.
// Hasil: posisi + putaran akhir tiap koin -> src/koin-fisika.json (dipakai Koin3D prop `fisika`). Pakai: npx tsx scripts/fisika_koin.ts
import RAPIER from '@dimforge/rapier3d-compat';
import {writeFileSync} from 'fs';

const SKALA = 10; // dunia diperbesar 10x supaya benda kecil (koin 2,5 cm) stabil di simulasi
const N = 110;
const R = 0.0124, T = 0.0013; // jari-jari dan setengah tebal koin (m)
const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

await RAPIER.init();
const dunia = new RAPIER.World({x: 0, y: -9.81 * SKALA, z: 0});
dunia.timestep = 1 / 240;
// karpet (lantai datar di y = 0, relatif pusat tumpukan)
dunia.createCollider(RAPIER.ColliderDesc.cuboid(5 * SKALA, 0.05 * SKALA, 5 * SKALA).setTranslation(0, -0.05 * SKALA, 0).setFriction(1.2));
// kantong (bulat) supaya koin tidak menembusnya: pusat relatif tumpukan
const kantong = {x: 0.37, y: 0.07, z: -0.25};
dunia.createCollider(RAPIER.ColliderDesc.ball(0.085 * SKALA).setTranslation(kantong.x * SKALA, kantong.y * SKALA, kantong.z * SKALA));
// tumpukan dinar yang sudah dihitung (sama dengan Koin3D tumpuk=[12,7,16,5,9], sebar=0.3): jadi penghalang tetap
[12, 7, 16, 5, 9].forEach((jml, k) => {
  const a = (k / 5) * Math.PI * 2 + 0.6;
  const h = jml * 0.0012 + 0.0012;
  dunia.createCollider(RAPIER.ColliderDesc.cylinder(h * SKALA, R * 1.05 * SKALA).setTranslation(Math.cos(a) * 0.096 * SKALA, h * SKALA, Math.sin(a) * 0.096 * SKALA).setFriction(0.6));
});
const r = rng(2024);
const koin: RAPIER.RigidBody[] = [];
for (let i = 0; i < N; i++) {
  // 3/4 koin dijatuhkan dari genggaman di atas karpet (menyebar di sekitar tumpukan), 1/4 tumpah dari mulut kantong
  const dariKantong = i % 4 === 3;
  const rr = Math.sqrt(r()) * 0.3, aa = r() * Math.PI * 2;
  const p0 = dariKantong
    ? {x: kantong.x - 0.06 + (r() - 0.5) * 0.03, y: 0.18 + i * 0.002, z: kantong.z + 0.05 + (r() - 0.5) * 0.03}
    : {x: Math.cos(aa) * rr, y: 0.06 + r() * 0.2 + i * 0.001, z: Math.sin(aa) * rr};
  const a = -2.55 + (r() - 0.5) * 2.0;
  const v = dariKantong ? 0.3 + r() * 0.35 : 0.05 + r() * 0.1;
  const b = dunia.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(p0.x * SKALA, p0.y * SKALA, p0.z * SKALA)
      .setLinvel(Math.cos(a) * v * SKALA, 0.05 * SKALA, -Math.sin(a) * v * SKALA)
      .setAngvel({x: (r() - 0.5) * 30, y: (r() - 0.5) * 10, z: (r() - 0.5) * 30})
      .setRotation((() => { const q = [r() - 0.5, r() - 0.5, r() - 0.5, 1]; const l = Math.hypot(...q); return {x: q[0] / l, y: q[1] / l, z: q[2] / l, w: q[3] / l}; })())
      .setLinearDamping(1.2)
      .setAngularDamping(4)
      .setCcdEnabled(true),
  );
  dunia.createCollider(RAPIER.ColliderDesc.cylinder(T * SKALA, R * SKALA).setFriction(0.6).setRestitution(0.25).setDensity(19), b);
  koin.push(b);
}
for (let s = 0; s < 240 * 6; s++) dunia.step();
// koin yang berdiri di tepinya (sumbu tegak koin mendatar) disenggol sampai rebah, seperti di dunia nyata
const tegak = (b: RAPIER.RigidBody) => {
  const q = b.rotation();
  const upY = 1 - 2 * (q.x * q.x + q.z * q.z); // komponen y dari sumbu koin
  return Math.abs(upY) < 0.5 && b.translation().y / SKALA > R * 0.6;
};
for (let ulang = 0; ulang < 8; ulang++) {
  const t = koin.filter(tegak);
  if (!t.length) break;
  t.forEach((b) => {
    b.wakeUp();
    b.applyTorqueImpulse({x: (r() - 0.5) * 2e-3, y: 0, z: (r() - 0.5) * 2e-3}, true);
    b.applyImpulse({x: (r() - 0.5) * 2e-3, y: 0, z: (r() - 0.5) * 2e-3}, true);
  });
  for (let s = 0; s < 240 * 3; s++) dunia.step();
}
// yang masih tegak: dijatuhkan ulang mendatar dari sedikit di atas tempatnya, biar fisika menyelesaikan tumpangannya
for (let ulang = 0; ulang < 4; ulang++) {
  const t = koin.filter(tegak);
  if (!t.length) break;
  t.forEach((b) => {
    const p = b.translation();
    const yaw = r() * Math.PI;
    const tilt = (r() - 0.5) * 0.3;
    b.setTranslation({x: p.x, y: (0.03 + r() * 0.02) * SKALA, z: p.z}, true);
    b.setRotation({x: Math.sin(tilt / 2), y: Math.sin(yaw / 2) * Math.cos(tilt / 2), z: 0, w: Math.cos(yaw / 2) * Math.cos(tilt / 2)}, true);
    b.setLinvel({x: 0, y: 0, z: 0}, true);
    b.setAngvel({x: 0, y: 0, z: 0}, true);
  });
  for (let s = 0; s < 240 * 3; s++) dunia.step();
}
console.log('masih tegak:', koin.filter(tegak).length);
const hasil = koin.map((b) => {
  const p = b.translation(), q = b.rotation();
  const k = (v: number) => +v.toFixed(5);
  return [k(p.x / SKALA), k(p.y / SKALA), k(p.z / SKALA), k(q.x), k(q.y), k(q.z), k(q.w)];
});
const diam = koin.filter((b) => b.isSleeping() || b.linvel().y ** 2 < 1e-4).length;
const tinggi = Math.max(...hasil.map((h) => h[1]));
writeFileSync('src/koin-fisika.json', JSON.stringify(hasil));
console.log(`koin ${N}, diam ${diam}, tertinggi ${tinggi.toFixed(3)} m, sebaran x ${Math.min(...hasil.map((h) => h[0])).toFixed(2)}..${Math.max(...hasil.map((h) => h[0])).toFixed(2)} z ${Math.min(...hasil.map((h) => h[2])).toFixed(2)}..${Math.max(...hasil.map((h) => h[2])).toFixed(2)}`);
