// Tokoh siluet bersendi (tampak samping, menghadap kanan) untuk dipasang di atas latar realistis.
// Adab: tokoh selalu siluet tanpa wajah. Nabi ﷺ dan Jibril TIDAK pernah memakai komponen ini,
// keduanya hanya digambarkan sebagai cahaya.
import React from "react";

// Semua sudut dalam derajat.
// - torso: arah pinggul→leher, 0 = tegak ke atas, positif = condong ke depan (kanan).
// - kepala: arah leher→kepala, diukur sama seperti torso.
// - anggota badan: 0 = lurus ke bawah, positif = ke depan (kanan), negatif = ke belakang.
export type Pose = {
  torso: number;
  kepala: number;
  lenganAtasD: number; // D = sisi dekat kamera
  lenganBawahD: number;
  lenganAtasB: number; // B = sisi belakang (jauh)
  lenganBawahB: number;
  pahaD: number;
  betisD: number;
  pahaB: number;
  betisB: number;
};

export const POSE: Record<string, Pose> = {
  berdiri: { torso: 0, kepala: 0, lenganAtasD: 4, lenganBawahD: 8, lenganAtasB: -4, lenganBawahB: 4, pahaD: 0, betisD: 0, pahaB: 0, betisB: 0 },
  takbir: { torso: 0, kepala: 0, lenganAtasD: 38, lenganBawahD: 172, lenganAtasB: 34, lenganBawahB: 168, pahaD: 0, betisD: 0, pahaB: 0, betisB: 0 },
  sedekap: { torso: 0, kepala: 6, lenganAtasD: 6, lenganBawahD: 128, lenganAtasB: 2, lenganBawahB: 122, pahaD: 0, betisD: 0, pahaB: 0, betisB: 0 },
  rukuk: { torso: 86, kepala: 92, lenganAtasD: -50, lenganBawahD: -46, lenganAtasB: -54, lenganBawahB: -50, pahaD: -6, betisD: -6, pahaB: -6, betisB: -6 },
  sujud: { torso: 106, kepala: 150, lenganAtasD: 100, lenganBawahD: -20, lenganAtasB: 96, lenganBawahB: -24, pahaD: 22, betisD: -112, pahaB: 18, betisB: -112 },
  duduk: { torso: 2, kepala: 8, lenganAtasD: 22, lenganBawahD: 78, lenganAtasB: 18, lenganBawahB: 74, pahaD: 88, betisD: -88, pahaB: 86, betisB: -88 },
  doa: { torso: 4, kepala: 16, lenganAtasD: 46, lenganBawahD: 150, lenganAtasB: 40, lenganBawahB: 146, pahaD: 88, betisD: -88, pahaB: 86, betisB: -88 },
};

const KUNCI = Object.keys(POSE.berdiri) as (keyof Pose)[];

export const campurPose = (a: Pose, b: Pose, t: number): Pose => {
  const h = {} as Pose;
  for (const k of KUNCI) h[k] = a[k] + (b[k] - a[k]) * t;
  return h;
};

// Siklus jalan; fase dalam radian.
export const poseJalan = (fase: number): Pose => {
  const s = Math.sin(fase);
  // lutut menekuk saat kaki diayun KE DEPAN (paha bergerak maju = cos positif)
  const tekukD = 45 * Math.max(0, Math.cos(fase));
  const tekukB = 45 * Math.max(0, -Math.cos(fase));
  return {
    torso: 4,
    kepala: 4,
    lenganAtasD: -18 * s,
    lenganBawahD: -18 * s + 14,
    lenganAtasB: 18 * s,
    lenganBawahB: 18 * s + 14,
    pahaD: 22 * s,
    betisD: 22 * s - tekukD,
    pahaB: -22 * s,
    betisB: -22 * s - tekukB,
  };
};

// Ukuran tubuh (piksel, untuk skala 1)
const P = { torso: 168, leher: 12, kepalaR: 30, lenganAtas: 92, lenganBawah: 88, paha: 114, betis: 112, kaki: 40 };
const TEBAL = { lengan: 30, kaki: 36 };

type Titik = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
// arah dari "bawah", positif ke depan
const turun = (o: Titik, sudut: number, pj: number): Titik => [o[0] + Math.sin(rad(sudut)) * pj, o[1] + Math.cos(rad(sudut)) * pj];
// arah dari "atas", positif ke depan
const naik = (o: Titik, sudut: number, pj: number): Titik => [o[0] + Math.sin(rad(sudut)) * pj, o[1] - Math.cos(rad(sudut)) * pj];

export type Rangka = ReturnType<typeof hitungRangka>;

// Hitung titik-titik sendi relatif terhadap pinggul (0,0).
export const hitungRangka = (p: Pose) => {
  const pinggul: Titik = [0, 0];
  const leher = naik(pinggul, p.torso, P.torso);
  const bahu = naik(pinggul, p.torso, P.torso - 16);
  const kepala = naik(leher, p.kepala, P.leher + P.kepalaR);
  const kaki = (paha: number, betis: number) => {
    const lutut = turun(pinggul, paha, P.paha);
    const tumit = turun(lutut, betis, P.betis);
    // telapak: mendatar ke depan saat berdiri, jari menekuk ke tanah saat betis mendatar ke belakang
    // tekuk lutut 0-30: telapak ke depan; 90-140: jari menekuk ke tanah (sujud); >=170: telapak rebah ke belakang (duduk)
    const tekuk = paha - betis;
    const sudutTelapak =
      tekuk <= 30 ? 90 :
      tekuk <= 90 ? 90 - ((tekuk - 30) / 60) * 90 :
      tekuk <= 140 ? 0 :
      tekuk <= 170 ? -((tekuk - 140) / 30) * 90 : -90;
    const ujung = turun(tumit, sudutTelapak, P.kaki);
    return { lutut, tumit, ujung };
  };
  const lengan = (atas: number, bawah: number) => {
    const siku = turun(bahu, atas, P.lenganAtas);
    const tangan = turun(siku, bawah, P.lenganBawah);
    return { siku, tangan };
  };
  return {
    pinggul,
    leher,
    bahu,
    kepala,
    kakiD: kaki(p.pahaD, p.betisD),
    kakiB: kaki(p.pahaB, p.betisB),
    lenganD: lengan(p.lenganAtasD, p.lenganBawahD),
    lenganB: lengan(p.lenganAtasB, p.lenganBawahB),
    sudutKepala: p.kepala,
  };
};

// Titik terendah tubuh (untuk menapakkan ke tanah)
export const titikTerendah = (r: Rangka) => {
  const ys = [
    r.kakiD.tumit[1] + TEBAL.kaki / 2,
    r.kakiB.tumit[1] + TEBAL.kaki / 2,
    r.kakiD.ujung[1] + 8,
    r.kakiB.ujung[1] + 8,
    r.kakiD.lutut[1] + TEBAL.kaki / 2,
    r.kakiB.lutut[1] + TEBAL.kaki / 2,
    r.lenganD.tangan[1] + 8,
    r.kepala[1] + P.kepalaR,
  ];
  return Math.max(...ys);
};


export type Palet = {
  gamis: string;
  gamisGelap: string;
  kulit: string;
  kulitGelap: string;
  wajah: string;
  sorban: string;
  sorbanGelap: string;
  janggut: string;
  sandal: string;
};
const paletSatuWarna = (w: string): Palet => ({
  gamis: w, gamisGelap: w, kulit: w, kulitGelap: w, wajah: w, sorban: w, sorbanGelap: w, janggut: w, sandal: w,
});
// Warna pagi hari: gamis katun putih gading, sorban cokelat muda; wajah selalu dalam bayangan gelap.
const PALET_WARNA: Palet = {
  gamis: "#e6d3b0",
  gamisGelap: "#a88f6c",
  kulit: "#b9805a",
  kulitGelap: "#8a5a3c",
  wajah: "#3a2418",
  sorban: "#c79a5e",
  sorbanGelap: "#9a7140",
  janggut: "#24170f",
  sandal: "#5a3a22",
};

// Ruas tubuh meruncing: lebar wa di pangkal, wb di ujung, ujung membulat.
const ruas = (a: Titik, b: Titik, wa: number, wb: number) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const pj = Math.hypot(dx, dy) || 1;
  const nx = -dy / pj;
  const ny = dx / pj;
  return [
    `M${a[0] + nx * wa},${a[1] + ny * wa}`,
    `L${b[0] + nx * wb},${b[1] + ny * wb}`,
    `A${wb},${wb} 0 0 0 ${b[0] - nx * wb},${b[1] - ny * wb}`,
    `L${a[0] - nx * wa},${a[1] - ny * wa}`,
    `A${wa},${wa} 0 0 0 ${a[0] + nx * wa},${a[1] + ny * wa}`,
    "Z",
  ].join(" ");
};

const sudutDari = (a: Titik, b: Titik) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const titikAntara = (a: Titik, b: Titik, t: number): Titik => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Kain gamis sebagai satu bentuk yang membungkus kedua kaki (selubung cembung), supaya tidak terbelah seperti celana.
const rokGamis = (r: Rangka, torso: number) => {
  const pinggang = naik([0, 0], torso, 30);
  const titik: Titik[] = [];
  const lingkar = (c: Titik, w: number) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      titik.push([c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w]);
    }
  };
  lingkar(pinggang, 42);
  for (const kk of [r.kakiD, r.kakiB]) {
    lingkar(kk.lutut, 30);
    lingkar(titikAntara(kk.lutut, kk.tumit, 0.8), 27);
  }
  // monotone chain
  const ps = titik.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const silang = (o: Titik, a: Titik, b: Titik) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const bawah: Titik[] = [];
  for (const q of ps) {
    while (bawah.length >= 2 && silang(bawah[bawah.length - 2], bawah[bawah.length - 1], q) <= 0) bawah.pop();
    bawah.push(q);
  }
  const atas: Titik[] = [];
  for (const q of [...ps].reverse()) {
    while (atas.length >= 2 && silang(atas[atas.length - 2], atas[atas.length - 1], q) <= 0) atas.pop();
    atas.push(q);
  }
  const hull = [...bawah.slice(0, -1), ...atas.slice(0, -1)];
  return "M" + hull.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" L") + " Z";
};

// Lengan: lengan gamis lebar sampai dekat pergelangan, lalu pergelangan & telapak tangan.
const Lengan: React.FC<{ bahu: Titik; siku: Titik; tangan: Titik; kain: string; kulit: string }> = ({ bahu, siku, tangan, kain, kulit }) => {
  const manset = titikAntara(siku, tangan, 0.78);
  const arah = sudutDari(siku, tangan);
  // telapak menempel datar di tanah bila lengan bawah menunjuk ke bawah (sujud)
  const sd = arah > 50 && arah < 130 ? 0 : arah;
  return (
    <>
      <path d={ruas(manset, tangan, 7, 7)} fill={kulit} />
      <path d={ruas(bahu, siku, 21, 17)} fill={kain} />
      <path d={ruas(siku, manset, 17, 15)} fill={kain} />
      {/* telapak tangan + ibu jari */}
      <g transform={`translate(${tangan[0]},${tangan[1]}) rotate(${sd})`} fill={kulit}>
        <path d="M-4,-8 Q14,-11 26,-4 Q30,0 26,4 Q14,10 -4,8 Z" />
        <path d="M2,-7 Q10,-16 16,-12 Q12,-8 8,-4 Z" />
      </g>
    </>
  );
};

// Kaki yang terlihat di bawah gamis: betis bawah, pergelangan, telapak bersandal.
const Kaki: React.FC<{ pinggul: Titik; lutut: Titik; tumit: Titik; ujung: Titik; kain: string; kulit: string; sandal: string }> = ({ pinggul, lutut, tumit, ujung, kain, kulit, sandal }) => {
  const sd = sudutDari(tumit, ujung);
  const pj = Math.hypot(ujung[0] - tumit[0], ujung[1] - tumit[1]);
  return (
    <>
      <path d={ruas(pinggul, lutut, 22, 16)} fill={kain} />
      <path d={ruas(lutut, tumit, 16, 9)} fill={kulit} />
      <g transform={`translate(${tumit[0]},${tumit[1]}) rotate(${sd})`} fill={kulit}>
        {/* tumit tebal, jari menipis, sol sandal di bawah */}
        <path d={`M-12,-8 Q-14,8 -6,11 L${pj + 6},10 Q${pj + 12},6 ${pj + 4},2 Q${pj * 0.5},-4 6,-10 Z`} />
        <path d={`M-14,8 L${pj + 10},8 Q${pj + 13},11 ${pj + 9},14 L-12,14 Q-16,11 -14,8 Z`} fill={sandal} />
      </g>
    </>
  );
};

// Kepala tampak samping (menghadap kanan): hanya garis luar, tanpa wajah.
const Kepala: React.FC<{ kibar: number; pl: Palet }> = ({ kibar, pl }) => (
  <>
    {/* profil: belakang kepala, dahi, hidung, bibir, janggut */}
    <path
      d={[
        "M-16,30",
        "Q-34,14 -30,-6",
        "Q-26,-30 0,-32",
        "Q22,-30 27,-14",
        "L29,-5",
        "Q31,-1 30,1",
        "Q36,8 38,11",
        "Q34,14 30,14",
        "Q32,17 31,19",
        "Q30,22 31,25",
        "Q30,38 20,44",
        "Q8,50 -2,42",
        "Q-8,38 -16,30 Z",
      ].join(" ")}
      fill={pl.wajah}
    />
    {/* janggut & rambut belakang (bentuk saja) */}
    <path d="M31,24 Q30,38 20,44 Q8,50 -2,42 Q-10,36 -14,26 Q-2,30 10,28 Q22,27 31,20 Z" fill={pl.janggut} />
    <path d="M-30,-6 Q-34,14 -16,30 Q-18,12 -20,-2 Z" fill={pl.janggut} />
    {/* sorban berlilit */}
    <path
      d={[
        "M-34,-2",
        "Q-40,-26 -22,-40",
        "Q0,-54 20,-42",
        "Q32,-34 31,-16",
        "Q26,-12 18,-14",
        "Q-6,-20 -30,4 Z",
      ].join(" ")}
      fill={pl.sorban}
    />
    {/* lilitan sorban */}
    <path d="M-34,-14 Q-4,-34 28,-26" fill="none" stroke={pl.sorbanGelap} strokeWidth={3} />
    <path d="M-32,-26 Q-2,-46 24,-38" fill="none" stroke={pl.sorbanGelap} strokeWidth={3} />
    {/* ujung kain sorban menjuntai di belakang */}
    <path d={ruas([-28, -8], [-40 - kibar * 0.8, 34], 9, 6)} fill={pl.sorbanGelap} />
    <path d={ruas([-40 - kibar * 0.8, 34], [-36 - kibar * 1.6, 70], 6, 4)} fill={pl.sorbanGelap} />
  </>
);

// Badan (dada & punggung) dalam kerangka torso: y negatif ke atas, x positif ke depan.
const Badan: React.FC<{ torso: number; warna: string }> = ({ torso, warna }) => (
  <g transform={`rotate(${torso})`} fill={warna}>
    <path
      d={[
        "M-38,6",
        "Q-34,-60 -36,-104",
        "Q-40,-138 -24,-160",
        "Q-12,-172 2,-170",
        "Q14,-168 22,-158",
        "Q42,-140 42,-112",
        "Q40,-80 36,-50",
        "Q38,-20 40,6 Z",
      ].join(" ")}
    />
  </g>
);

const Tubuh: React.FC<{ r: Rangka; pose: Pose; pl: Palet; kibar: number }> = ({ r, pose, pl, kibar }) => {
  const k = r.kepala;
  return (
    <g stroke="none">
      {/* sisi belakang (lebih gelap) */}
      <Lengan bahu={r.bahu} siku={r.lenganB.siku} tangan={r.lenganB.tangan} kain={pl.gamisGelap} kulit={pl.kulitGelap} />
      <Kaki pinggul={r.pinggul} {...r.kakiB} kain={pl.gamisGelap} kulit={pl.kulitGelap} sandal={pl.sandal} />
      {/* sisi dekat */}
      <Kaki pinggul={r.pinggul} {...r.kakiD} kain={pl.gamis} kulit={pl.kulit} sandal={pl.sandal} />
      {/* badan + gamis */}
      <Badan torso={pose.torso} warna={pl.gamis} />
      <path d={rokGamis(r, pose.torso)} fill={pl.gamis} />
      {/* leher & kepala */}
      <path d={ruas(r.leher, titikAntara(r.leher, k, 0.6), 13, 12)} fill={pl.wajah} />
      <g transform={`translate(${k[0]},${k[1]}) rotate(${pose.kepala}) scale(0.86)`}>
        <Kepala kibar={kibar} pl={pl} />
      </g>
      {/* lengan sisi dekat di depan badan */}
      <Lengan bahu={r.bahu} siku={r.lenganD.siku} tangan={r.lenganD.tangan} kain={pl.gamis} kulit={pl.kulit} />
    </g>
  );
};

// Siluet dengan cahaya pinggir dari arah matahari.
export const Siluet: React.FC<{
  pose: Pose;
  x: number; // posisi pinggul
  y: number; // posisi pinggul
  skala?: number;
  arahCahaya?: [number, number]; // geseran lapisan cahaya pinggir
  kibar?: number;
  gaya?: "siluet" | "warna" | "bayangan";
}> = ({ pose, x, y, skala = 1, arahCahaya = [-7, -5], kibar = 0, gaya = "siluet" }) => {
  const r = hitungRangka(pose);
  if (gaya === "bayangan") {
    // satu lapisan gelap rata (opacity grup), diberi gradasi dari luar lewat CSS mask
    return (
      <g transform={`translate(${x},${y}) scale(${skala})`} opacity={0.72}>
        <Tubuh r={r} pose={pose} pl={paletSatuWarna("#2a160a")} kibar={kibar} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x},${y}) scale(${skala})`}>
      {/* cahaya pinggir keemasan */}
      <g style={{ filter: "blur(7px)" }} opacity={1}>
        <g transform={`translate(${arahCahaya[0]},${arahCahaya[1]})`}>
          <Tubuh r={r} pose={pose} pl={paletSatuWarna("#ffc56a")} kibar={kibar} />
        </g>
      </g>
      <g transform={`translate(${arahCahaya[0] * 0.5},${arahCahaya[1] * 0.5})`} opacity={0.9}>
        <Tubuh r={r} pose={pose} pl={paletSatuWarna("#ffe2a6")} kibar={kibar} />
      </g>
      {gaya === "siluet" ? (
        <Tubuh r={r} pose={pose} pl={paletSatuWarna("#1a120c")} kibar={kibar} />
      ) : (
        <>
          <Tubuh r={r} pose={pose} pl={PALET_WARNA} kibar={kibar} />
        </>
      )}
    </g>
  );
};
