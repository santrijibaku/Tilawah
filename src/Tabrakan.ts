// Cek tabrakan sederhana: tokoh (lingkaran) berjalan di jalur tidak boleh menembus benda (lingkaran atau garis tembok).
// Dipakai saat menyusun adegan: jalankan `npx tsx scripts/cek_tabrakan.ts` dan perbaiki jalur yang dilaporkan.
export type Rintangan = {nama: string; x: number; z: number; r: number} | {nama: string; x1: number; z1: number; x2: number; z2: number; tebal: number};
export type TitikJalur = (t: number) => {x: number; z: number} | null; // null = tokoh tidak tampak pada frame itu

const jarakGaris = (px: number, pz: number, x1: number, z1: number, x2: number, z2: number) => {
  const dx = x2 - x1, dz = z2 - z1;
  const u = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - (x1 + u * dx), pz - (z1 + u * dz));
};

export const cekJalur = (nama: string, titik: TitikJalur, dari: number, sampai: number, rintangan: Rintangan[], rTokoh = 0.28) => {
  const laporan: string[] = [];
  const sudah = new Set<string>();
  for (let t = dari; t <= sampai; t++) {
    const p = titik(t);
    if (!p) continue;
    for (const o of rintangan) {
      const d = 'r' in o ? Math.hypot(p.x - o.x, p.z - o.z) - o.r : jarakGaris(p.x, p.z, o.x1, o.z1, o.x2, o.z2) - o.tebal / 2;
      if (d < rTokoh && !sudah.has(o.nama)) {
        sudah.add(o.nama);
        laporan.push(`${nama} menembus ${o.nama} di frame ${t} (x ${p.x.toFixed(2)}, z ${p.z.toFixed(2)}, kurang ${(rTokoh - d).toFixed(2)} m)`);
      }
    }
  }
  return laporan;
};

// antar tokoh: dua tokoh tidak boleh saling menembus (kecuali saat serah terima, jarak minimal 0,5 m)
export const cekAntarTokoh = (a: string, pa: TitikJalur, b: string, pb: TitikJalur, dari: number, sampai: number, min = 0.5) => {
  for (let t = dari; t <= sampai; t++) {
    const p = pa(t), q = pb(t);
    if (p && q && Math.hypot(p.x - q.x, p.z - q.z) < min) return [`${a} dan ${b} bertabrakan di frame ${t} (jarak ${Math.hypot(p.x - q.x, p.z - q.z).toFixed(2)} m)`];
  }
  return [];
};
