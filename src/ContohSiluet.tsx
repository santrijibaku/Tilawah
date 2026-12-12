// Adegan contoh: latar Madinah realistis (gambar AI) + tokoh siluet bersendi.
// Penduduk berjalan pagi hari, lalu shalat: takbir, sedekap, rukuk, i'tidal, sujud, duduk, berdoa.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { POSE, Pose, Siluet, campurPose, hitungRangka, poseJalan, titikTerendah } from "./siluet";
import infoPose from "../public/latar-ai/pose/info.json";

export type GayaTokoh = "siluet" | "warna" | "lukis";

const TANAH = 1735; // garis tanah di layar
const BERHENTI_X = 520;

// Kunci gerakan setelah berhenti berjalan: [frame mulai transisi, frame selesai, pose]
const URUTAN: [number, number, Pose][] = [
  [84, 100, POSE.berdiri],
  [118, 134, POSE.takbir],
  [140, 158, POSE.sedekap],
  [176, 198, POSE.rukuk],
  [214, 232, POSE.berdiri],
  [240, 266, POSE.sujud],
  [290, 312, POSE.duduk],
  [322, 342, POSE.doa],
];

const halus = Easing.inOut(Easing.cubic);

// Berjalan tepat 2 siklus langkah (84 frame); di akhir siklus kedua kaki rapat kembali.
const SIKLUS = 42;
const AKHIR_JALAN = SIKLUS * 2;
// kecepatan badan disamakan dengan gerak kaki yang menapak, supaya kaki tidak tergelincir
const faseJalan = (f: number) => (Math.min(f, AKHIR_JALAN) / SIKLUS) * Math.PI * 2;

const poseSaat = (f: number): Pose => {
  if (f < URUTAN[0][0]) return poseJalan(faseJalan(f));
  let pose = poseJalan(faseJalan(f));
  for (const [a, b, target] of URUTAN) {
    if (f <= a) break;
    const t = halus(Math.min(1, (f - a) / (b - a)));
    pose = campurPose(pose, target, t);
  }
  // napas pelan
  const napas = Math.sin(f / 22) * 1.2;
  return { ...pose, torso: pose.torso + napas, kepala: pose.kepala + napas * 0.6 };
};

// posisi pinggul saat berjalan (melambat di akhir)
// Saat berjalan, kaki yang menapak dikunci di tanah dan badan bergerak di atasnya.
// Kaki D menapak saat fase di (pi/2, 3pi/2) + 2k*pi; kaki B sebaliknya.
const PANJANG_LANGKAH = 2 * 226 * Math.sin(rad22()) ;
function rad22() { return (22 * Math.PI) / 180; }
const posisiJalan = (f: number, sk: number) => {
  const p = faseJalan(f);
  const k = Math.floor((p - Math.PI / 2) / Math.PI);
  const r = hitungRangka(poseJalan(p));
  const kaki = k % 2 === 0 ? r.kakiD : r.kakiB;
  const kAkhir = Math.floor((faseJalan(AKHIR_JALAN) - Math.PI / 2) / Math.PI);
  const tapak = BERHENTI_X + (k - kAkhir) * PANJANG_LANGKAH * sk;
  const bawahKaki = Math.max(kaki.tumit[1] + 18, kaki.ujung[1] + 8);
  return { x: tapak - kaki.tumit[0] * sk, y: TANAH - bawahKaki * sk };
};

const Debu: React.FC<{ f: number }> = ({ f }) => (
  <>
    {Array.from({ length: 46 }, (_, i) => {
      const x0 = random(`dx${i}`) * 1200 - 60;
      const y0 = 700 + random(`dy${i}`) * 1200;
      const kec = 0.3 + random(`dk${i}`) * 0.8;
      const x = ((x0 + f * kec * 1.6) % 1200) - 60;
      const y = y0 - f * kec * 0.5 + Math.sin(f / 30 + i) * 12;
      const r = 1.5 + random(`dr${i}`) * 3.5;
      const kedip = 0.35 + 0.45 * Math.sin(f / 18 + i * 1.7);
      return <circle key={i} cx={x} cy={y} r={r} fill="#ffe2a8" opacity={Math.max(0, kedip)} />;
    })}
  </>
);

const Burung: React.FC<{ f: number }> = ({ f }) => (
  <>
    {[0, 1, 2, 3].map((i) => {
      const x = -80 + f * (2.2 + i * 0.25) + i * 70;
      const y = 380 + i * 34 + Math.sin(f / 25 + i) * 14;
      const kepak = Math.sin(f / 3 + i * 1.3) * 9;
      return (
        <path
          key={i}
          d={`M${x - 16},${y - kepak} Q${x - 7},${y - 4} ${x},${y} Q${x + 7},${y - 4} ${x + 16},${y - kepak}`}
          stroke="#2a1d14"
          strokeWidth={3.5}
          fill="none"
          strokeLinecap="round"
        />
      );
    })}
  </>
);

// Versi "lukis": tokoh dari lembar pose gambar AI, berganti pose dengan memudar silang.
const SKALA_LUKIS = 0.74;
const JADWAL_LUKIS: [keyof typeof infoPose, number, number][] = [
  ["jalan", 0, 90],
  ["sedekap", 84, 182],
  ["rukuk", 176, 250],
  ["sujud", 244, 312],
  ["doa", 306, 9999],
];
const PUDAR = 12;

const TokohLukis: React.FC<{ f: number }> = ({ f }) => {
  const majuJalan = Math.min(f, AKHIR_JALAN);
  const tumitX = BERHENTI_X - 70 - 7.4 * (AKHIR_JALAN - majuJalan);
  const fase = (majuJalan / SIKLUS) * Math.PI * 4;
  return (
    <>
      {JADWAL_LUKIS.map(([nama, a, b]) => {
        if (f < a - 1 || f > b + 1) return null;
        const op = Math.min(
          a === 0 ? 1 : interpolate(f, [a, a + PUDAR], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          interpolate(f, [b - PUDAR, b], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        );
        const info = infoPose[nama];
        const w = info.w * SKALA_LUKIS;
        const h = info.h * SKALA_LUKIS;
        const jalan = nama === "jalan" && f < AKHIR_JALAN;
        const naik = jalan ? Math.abs(Math.sin(fase / 2)) * 9 : 0;
        const goyang = jalan ? Math.sin(fase / 2) * 1.2 : 0;
        // napas pelan untuk pose diam
        const napas = jalan ? 1 : 1 + Math.sin(f / 22) * 0.006;
        const x = (nama === "jalan" ? tumitX : BERHENTI_X - 70) - info.tumit * SKALA_LUKIS;
        return (
          <Img
            key={nama}
            src={staticFile(`latar-ai/pose/${nama}.png`)}
            style={{
              position: "absolute",
              left: x,
              top: TANAH - h - naik,
              width: w,
              height: h,
              opacity: op,
              transform: `rotate(${goyang}deg) scaleY(${napas})`,
              transformOrigin: "50% 100%",
            }}
          />
        );
      })}
    </>
  );
};

export const ContohSiluet: React.FC<{ gaya?: GayaTokoh }> = ({ gaya = "siluet" }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // latar: gambar 1280x720 diperbesar ke tinggi 1920, kamera menggeser pelan dan sedikit mendekat
  const lebarLatar = (1280 * 1920) / 720;
  const geser = interpolate(f, [0, durationInFrames], [-60, -320], { easing: Easing.inOut(Easing.sin) });
  const zoom = interpolate(f, [0, durationInFrames], [1.0, 1.06]);

  // tokoh
  const pose = poseSaat(f);
  const r = hitungRangka(pose);
  const sk = 1.3;
  const bawah = titikTerendah(r);
  let x: number;
  let y = TANAH - bawah * sk;
  if (f < AKHIR_JALAN) {
    const pj = posisiJalan(f, sk);
    x = pj.x;
    y = pj.y;
  } else if (f < URUTAN[0][1]) {
    x = BERHENTI_X;
  } else {
    // tumit sisi dekat tetap di tempat saat shalat
    x = BERHENTI_X - r.kakiD.tumit[0] * sk;
  }
  const kibar = Math.sin(f / 9) * 6 + (f < AKHIR_JALAN ? 10 : 3);

  // posisi matahari di layar (untuk sinar)
  const mx = 185 * (1920 / 720) * zoom + geser;
  const my = 270 * (1920 / 720) * zoom - (zoom - 1) * 960;

  const masuk = interpolate(f, [0, 12], [0, 1], { extrapolateRight: "clamp" });
  const keluar = interpolate(f, [durationInFrames - 15, durationInFrames], [1, 0], { extrapolateLeft: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", opacity: Math.min(masuk, keluar) }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "50% 50%" }}>
        <Img
          src={staticFile("latar-ai/madinah-pagi.png")}
          style={{ position: "absolute", height: 1920, width: lebarLatar, left: geser, top: 0 }}
        />
      </AbsoluteFill>

      {/* sinar matahari berputar pelan */}
      <AbsoluteFill
        style={{
          background: `repeating-conic-gradient(from ${f * 0.08}deg at ${mx}px ${my}px, rgba(255,214,150,0.11) 0deg 4deg, rgba(255,214,150,0) 4deg 11deg)`,
          mixBlendMode: "screen",
          maskImage: `radial-gradient(circle at ${mx}px ${my}px, black 0%, transparent 65%)`,
          WebkitMaskImage: `radial-gradient(circle at ${mx}px ${my}px, black 0%, transparent 65%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${mx}px ${my}px, rgba(255,200,120,0.35) 0%, rgba(255,170,90,0.08) 30%, transparent 55%)`,
          mixBlendMode: "screen",
        }}
      />

      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <Burung f={f} />
        {/* bayangan panjang di tanah, menjauhi matahari */}
        <ellipse
          cx={(gaya === "lukis" ? (f < AKHIR_JALAN ? BERHENTI_X - 7.4 * (AKHIR_JALAN - f) : BERHENTI_X) : x) + 200}
          cy={TANAH + 4}
          rx={pose.pahaD > 60 ? 230 : 280}
          ry={16}
          fill="#2b1a0e"
          opacity={0.45}
          style={{ filter: "blur(6px)" }}
        />
        {gaya !== "lukis" && <Siluet pose={pose} x={x} y={y} skala={sk} kibar={kibar} gaya={gaya} />}
      </svg>
      {gaya === "warna" && (
        <svg
          width={1080}
          height={1920}
          style={{
            position: "absolute",
            // sisi depan tokoh (membelakangi matahari di kiri) makin gelap
            maskImage: `linear-gradient(90deg, transparent ${x - 70}px, rgba(0,0,0,0.5) ${x + 10}px, black ${x + 110}px)`,
            WebkitMaskImage: `linear-gradient(90deg, transparent ${x - 70}px, rgba(0,0,0,0.5) ${x + 10}px, black ${x + 110}px)`,
          }}
        >
          <Siluet pose={pose} x={x} y={y} skala={sk} kibar={kibar} gaya="bayangan" />
        </svg>
      )}
      {gaya === "lukis" && <TokohLukis f={f} />}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <Debu f={f} />
      </svg>

      {/* vinyet & sapuan warna hangat */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(20,10,4,0.55) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
