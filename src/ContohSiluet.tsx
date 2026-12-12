// Adegan contoh: latar Madinah realistis (gambar AI) + tokoh siluet bersendi.
// Penduduk berjalan pagi hari, lalu shalat: takbir, sedekap, rukuk, i'tidal, sujud, duduk, berdoa.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { POSE, Pose, Siluet, campurPose, hitungRangka, poseJalan, titikTerendah } from "./siluet";

const TANAH = 1735; // garis tanah di layar
const BERHENTI_X = 520;

// Kunci gerakan setelah berhenti berjalan: [frame mulai transisi, frame selesai, pose]
const URUTAN: [number, number, Pose][] = [
  [96, 112, POSE.berdiri],
  [118, 134, POSE.takbir],
  [140, 158, POSE.sedekap],
  [176, 198, POSE.rukuk],
  [214, 232, POSE.berdiri],
  [240, 266, POSE.sujud],
  [290, 312, POSE.duduk],
  [322, 342, POSE.doa],
];

const halus = Easing.inOut(Easing.cubic);

const poseSaat = (f: number): Pose => {
  if (f < URUTAN[0][0]) return poseJalan((f / 42) * Math.PI * 2);
  let pose = campurPose(poseJalan((URUTAN[0][0] / 42) * Math.PI * 2), POSE.berdiri, 0);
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
const xJalan = (f: number) =>
  interpolate(f, [0, 80, URUTAN[0][1]], [-160, BERHENTI_X - 40, BERHENTI_X], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.quad),
  });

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

export const ContohSiluet: React.FC = () => {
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
  if (f < URUTAN[0][1]) {
    x = xJalan(f);
  } else {
    // tumit sisi dekat tetap di tempat saat shalat
    x = BERHENTI_X - r.kakiD.tumit[0] * sk;
  }
  const y = TANAH - bawah * sk;
  const kibar = Math.sin(f / 9) * 6 + (f < 96 ? 10 : 3);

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
          cx={x + 200}
          cy={TANAH + 4}
          rx={pose.pahaD > 60 ? 230 : 280}
          ry={16}
          fill="#2b1a0e"
          opacity={0.45}
          style={{ filter: "blur(6px)" }}
        />
        <Siluet pose={pose} x={x} y={y} skala={sk} kibar={kibar} />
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
