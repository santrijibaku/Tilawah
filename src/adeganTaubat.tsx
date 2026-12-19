// Adegan Riyadus Shalihin no. 11-15 (video 46-50): catatan kebaikan, tiga orang di gua,
// istighfar 70x & 100x, dan perumpamaan unta yang hilang.
// Semua tokoh tanpa wajah; Rasulullah ﷺ hanya nur (NurSosok); malaikat tidak digambar.
import React from 'react';
import {interpolate, spring, useCurrentFrame} from 'remotion';
import {
  AlasGelap, H, HORIZON, Kambing, Langit, Lentera, MasjidSederhana, NurSosok, Partikel, PohonKurma, Rumah,
  Tanah, Tokoh, TokohDuduk, Unta, W,
} from './ilustrasi';
import {
  ANAK, Berbaring, Buku, HatiCahaya, IBU, Kamera, KamarSiang, Kilau, klem, Lapis, ORANG, Penghitung, Timbangan,
} from './adeganNiat';

const Y0 = HORIZON + 150;

/* ---------------- unsur kecil ---------------- */

// Mangkuk susu di tangan
const Mangkuk: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={-6} rx={34} ry={9} fill="#FBF6EC" />
    <path d="M -36 -6 Q -30 30 0 32 Q 30 30 36 -6 Z" fill="#A9774A" />
    <path d="M -36 -6 Q 0 4 36 -6" stroke="#8A5E38" strokeWidth={3} fill="none" />
  </g>
);

// Kantong upah
const Kantong: React.FC<{x: number; y: number; s?: number; kilau?: boolean}> = ({x, y, s = 1, kilau}) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {kilau && <circle cx={0} cy={-30} r={70} fill="#FFD98A" opacity={0.18 + Math.sin(f / 8) * 0.06} />}
      <path d="M -40 0 Q -52 -50 -14 -62 L 14 -62 Q 52 -50 40 0 Z" fill="#8E6A3A" />
      <path d="M -16 -62 Q 0 -80 16 -62" stroke="#5A3E22" strokeWidth={6} fill="none" />
      <rect x={-18} y={-66} width={36} height={8} rx={4} fill="#C9A15A" />
    </g>
  );
};

// Tumpukan koin emas berkilau
const Koin: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-20} r={80} fill="#FFD98A" opacity={0.14 + Math.sin(f / 9) * 0.05} />
      {[[-40, 0], [0, 0], [40, 0], [-20, -14], [20, -14], [0, -28]].map(([cx, cy], i) => (
        <g key={i}>
          <ellipse cx={cx} cy={cy + 4} rx={24} ry={8} fill="#B8892E" />
          <ellipse cx={cx} cy={cy} rx={24} ry={8} fill="#E8C66A" />
        </g>
      ))}
      <path d={`M 30 -50 l 4 -10 l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 z`} fill="#FFF6D0" opacity={0.5 + 0.5 * Math.sin(f / 6)} />
    </g>
  );
};

// Sapi sederhana
const Sapi: React.FC<{x: number; y?: number; s?: number; balik?: boolean}> = ({x, y = HORIZON + 130, s = 1, balik}) => {
  const f = useCurrentFrame();
  const ekor = Math.sin(f / 10 + x) * 10;
  return (
    <g transform={`translate(${x} ${y}) scale(${balik ? -s : s} ${s})`}>
      <ellipse cx={0} cy={96} rx={92} ry={12} fill="#000" opacity={0.15} />
      {[-58, -34, 34, 58].map((k, i) => <rect key={i} x={k - 8} y={20} width={16} height={74} rx={6} fill="#6E4B2E" />)}
      <ellipse cx={0} cy={10} rx={88} ry={44} fill="#8A5E38" />
      <ellipse cx={-20} cy={0} rx={26} ry={18} fill="#EADBC4" opacity={0.85} />
      <path d={`M -86 0 Q -108 ${20 + ekor} -102 ${50 + ekor}`} stroke="#6E4B2E" strokeWidth={6} fill="none" />
      <path d="M 70 -10 Q 96 -30 120 -20 L 132 14 Q 110 30 82 18 Z" fill="#8A5E38" />
      <path d="M 104 -26 l -10 -16 M 120 -24 l 8 -16" stroke="#EADBC4" strokeWidth={6} strokeLinecap="round" />
      <ellipse cx={130} cy={8} rx={12} ry={10} fill="#C9A07A" />
    </g>
  );
};

// Muncul membal
const Muncul: React.FC<{mulai: number; x: number; y: number; children: React.ReactNode}> = ({mulai, x, y, children}) => {
  const f = useCurrentFrame();
  const p = spring({frame: f - mulai, fps: 30, config: {damping: 12}});
  return <g transform={`translate(${x} ${y}) scale(${p}) translate(${-x} ${-y})`} opacity={Math.min(1, p * 1.5)}>{children}</g>;
};

// Untaian tasbih, butir menyala bergiliran
const Tasbih: React.FC<{x: number; y: number; r?: number; butir?: number}> = ({x, y, r = 150, butir = 33}) => {
  const f = useCurrentFrame();
  const aktif = Math.floor(f / 6) % butir;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="none" stroke="#8E6A3A" strokeWidth={3} opacity={0.6} />
      {Array.from({length: butir}).map((_, i) => {
        const a = (i / butir) * Math.PI * 2 - Math.PI / 2;
        const sudah = (i - aktif + butir) % butir > butir - 6;
        return (
          <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r={i === aktif ? 15 : 11}
            fill={i === aktif ? '#FFE7A3' : sudah ? '#E8C66A' : '#A9834B'} />
        );
      })}
      <path d={`M 0 ${r} l -12 46 h 24 z`} fill="#C9A15A" />
    </g>
  );
};

// Orang berbaring di tanah (tanpa kasur), tanpa wajah
const BerbaringLuar: React.FC<{x: number; y: number; warna?: string}> = ({x, y, warna = '#6B5A3A'}) => {
  const f = useCurrentFrame();
  const napas = Math.sin(f / 22) * 3;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={14} rx={230} ry={16} fill="#000" opacity={0.18} />
      <path d={`M -150 -10 Q -60 ${-52 - napas} 60 ${-44 - napas} Q 170 -36 210 -6 L 210 10 L -150 10 Z`} fill="#EDE6D8" />
      <path d={`M -150 -14 Q -60 ${-58 - napas} 40 ${-50 - napas} L 60 10 L -150 10 Z`} fill={warna} />
      <rect x={206} y={-14} width={20} height={22} rx={6} fill="#D9B48C" />
      <circle cx={-182} cy={-22} r={32} fill="#E2C29B" />
      <path d="M -214 -22 A 32 34 0 0 1 -150 -22 L -152 -4 Z" fill="#EDE3D0" />
      <circle cx={-60} cy={-40} r={13} fill="#D9B48C" />
    </g>
  );
};

// Buku catatan amal (tanpa angka)
const CatatBuku: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#D9BC8C" />
    <circle cx={540} cy={900} r={560} fill="#FFE7A3" opacity={0.25} />
    <Buku x={540} y={980} s={1.05} />
    <Kilau x={540} y={1100} lebar={700} jumlah={14} />
    <AlasGelap />
  </Kamera>
);

/* ---------------- 46 · catatan kebaikan (no. 11) ---------------- */

const NiatLampu: React.FC<{durasi: number}> = ({durasi}) => (
  <>
    <Kamera durasi={durasi}>
      <Langit suasana="pagi" />
      <Tanah suasana="pagi" />
      <Rumah x={60} w={230} h={250} />
      <PohonKurma x={900} tinggi={460} />
      <Kantong x={720} y={Y0 - 10} s={1.3} kilau />
      <HatiCahaya x={480} y={760} skala={2} />
      <Kilau x={480} y={900} lebar={360} jumlah={10} />
      <Tokoh x={480} {...ORANG[0]} />
      <Partikel suasana="pagi" />
      <AlasGelap />
    </Kamera>
    <Lapis><Penghitung x={540} y={520} label="KEBAIKAN" nilai="+1" /></Lapis>
  </>
);

const LipatGanda: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const n = Math.floor(interpolate(f, [10, durasi * 0.8], [10, 700], klem));
  return (
    <>
      <Kamera durasi={durasi}>
        <Langit suasana="senja" />
        <Tanah suasana="senja" />
        <Rumah x={720} w={260} h={300} warna="#BE9662" />
        <Tokoh x={360} {...ORANG[0]} gerak="angkat" />
        <Kantong x={470} y={Y0 - 230} s={0.8} />
        <TokohDuduk x={640} warna="#7A6A5A" skala={1.2} menunduk />
        <Kilau x={540} y={1000} lebar={700} jumlah={26} />
        <Partikel suasana="senja" />
        <AlasGelap />
      </Kamera>
      <Lapis><Penghitung x={540} y={520} label="KEBAIKAN" nilai={f > durasi * 0.8 ? '700+' : `×${n}`} /></Lapis>
    </>
  );
};

// Berniat buruk lalu berbalik: jalan gelap di kanan, ia kembali ke arah terang
const NiatBurukBatal: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const balik = f > 30;
  return (
    <>
      <Kamera durasi={durasi}>
        <Langit suasana="senja" />
        <Tanah suasana="senja" />
        <rect x={560} y={0} width={W} height={H} fill="#1C1418" opacity={0.45} />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={850 + i * 60} cy={760 + Math.sin(f / 20 + i) * 20} r={110 - i * 20} fill="#2A2028" opacity={0.6} />
        ))}
        <HatiCahaya x={430} y={780} skala={1.6} kuat={interpolate(f, [30, 60], [0, 1], klem)} />
        <Tokoh x={balik ? interpolate(f, [30, 80], [600, 430], klem) : 600} {...ORANG[1]} balik={balik} masukDari={balik ? undefined : 600} />
        <Partikel suasana="senja" />
        <AlasGelap />
      </Kamera>
      <Lapis><Penghitung x={540} y={520} label="KEBAIKAN" nilai="+1" mulai={40} /></Lapis>
    </>
  );
};

const SatuKeburukan: React.FC<{durasi: number}> = ({durasi}) => (
  <>
    <Kamera durasi={durasi}>
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#2A2230" />
      <circle cx={540} cy={900} r={520} fill="#4A3A4E" opacity={0.5} />
      <Timbangan x={540} y={1240} miring={-6} />
      <AlasGelap />
    </Kamera>
    <Lapis><Penghitung x={540} y={520} label="KEBURUKAN" nilai="1" /></Lapis>
  </>
);

// Menahan diri: tangan menolak, bayang gelap menjauh
const TahanDiri: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const jauh = interpolate(f, [0, 60], [0, 260], klem);
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="pagi" />
      <Tanah suasana="pagi" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={760 + jauh + i * 50} cy={820 + i * 40} r={120 - i * 25} fill="#3A3040" opacity={interpolate(f, [0, 60], [0.55, 0.1], klem)} />
      ))}
      <HatiCahaya x={430} y={760} skala={1.8} />
      <Kilau x={430} y={880} lebar={300} />
      <Tokoh x={430} {...ORANG[2]} gerak="tegur" />
      <Partikel suasana="pagi" />
      <AlasGelap />
    </Kamera>
  );
};

/* ---------------- 47 · tiga orang di gua (no. 12) ---------------- */

// Gunung batu dengan mulut gua (tampak luar)
const GunungGua: React.FC<{tutup?: number; jatuh?: number}> = ({tutup = 0, jatuh}) => {
  const f = useCurrentFrame();
  const yb = jatuh === undefined ? 0 : interpolate(f, [jatuh, jatuh + 22], [-520, 0], {...klem, easing: (t) => t * t});
  const debu = jatuh === undefined ? 0 : interpolate(f, [jatuh + 22, jatuh + 70], [1, 0], klem);
  return (
    <g>
      <path d={`M -100 ${HORIZON + 60} L 120 520 L 300 640 L 520 380 L 760 600 L 900 480 L 1180 ${HORIZON + 60} Z`} fill="#6E5A4A" />
      <path d={`M 120 520 L 300 640 L 260 ${HORIZON + 60} L -100 ${HORIZON + 60} Z`} fill="#5E4A3C" />
      <path d={`M 760 600 L 900 480 L 1180 ${HORIZON + 60} L 820 ${HORIZON + 60} Z`} fill="#5E4A3C" />
      {[[300, 760], [700, 720], [480, 600], [880, 860], [200, 900]].map(([x, y], i) => (
        <path key={i} d={`M ${x} ${y} l 40 -20 l 30 30`} stroke="#4E3E32" strokeWidth={6} fill="none" />
      ))}
      <path d={`M 360 ${HORIZON + 60} V 960 Q 540 760 720 960 V ${HORIZON + 60} Z`} fill="#140E0C" />
      {tutup > 0 && (
        <g transform={`translate(0 ${yb})`}>
          <path d={`M 330 ${HORIZON + 64} Q 310 900 540 820 Q 770 900 750 ${HORIZON + 64} Z`} fill="#8A7A6A" />
          <path d="M 400 960 Q 540 880 680 960" stroke="#A89888" strokeWidth={10} fill="none" />
          <path d="M 440 1080 l 60 -30 l 50 40" stroke="#6E6052" strokeWidth={6} fill="none" />
        </g>
      )}
      {debu > 0 && [0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={360 + i * 90} cy={HORIZON + 40 - (1 - debu) * 60} r={60 + (1 - debu) * 60} fill="#C9B49A" opacity={debu * 0.5} />
      ))}
    </g>
  );
};

const GuaBerangkat: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="magrib" />
    <Tanah suasana="magrib" />
    <GunungGua />
    {ORANG.map((o, i) => <Tokoh key={i} x={420 + i * 120} {...o} tinggi={o.tinggi * 0.8} masukDari={1100 + i * 140} balik />)}
    <Partikel suasana="magrib" />
    <AlasGelap />
  </Kamera>
);

const GuaBatuJatuh: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const goyang = f > 22 && f < 40 ? Math.sin(f * 3) * 10 : 0;
  return (
    <Kamera durasi={durasi}>
      <g transform={`translate(${goyang} 0)`}>
        <Langit suasana="malam" />
        <Tanah suasana="malam" />
        <GunungGua tutup={1} jatuh={0} />
      </g>
      <AlasGelap />
    </Kamera>
  );
};

// Dalam gua: mulut gua tertutup batu; batu bergeser sesuai celah
const GuaDalam: React.FC<{durasi: number; dari?: number; ke?: number; doa?: boolean; fajar?: boolean}> = ({durasi, dari = 0, ke = 0, doa, fajar}) => {
  const f = useCurrentFrame();
  const c = interpolate(f, [15, Math.min(durasi * 0.7, 90)], [dari, ke], klem);
  const geser = c * 420;
  return (
    <Kamera durasi={durasi} dari={1.08} ke={1}>
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#1A1210" />
      {/* langit di balik mulut gua */}
      <defs>
        <clipPath id="mulutGua"><path d="M 300 1180 V 840 Q 540 520 780 840 V 1180 Z" /></clipPath>
        <linearGradient id="langitGua" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={fajar ? '#F6C98A' : '#1E2A55'} />
          <stop offset="1" stopColor={fajar ? '#FFE9B8' : '#3B3F6E'} />
        </linearGradient>
      </defs>
      <g clipPath="url(#mulutGua)">
        <rect x={300} y={500} width={480} height={700} fill="url(#langitGua)" />
        {!fajar && [[380, 720], [520, 660], [690, 760], [610, 820]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} fill="#fff" opacity={0.8} />)}
        {/* batu penutup */}
        <g transform={`translate(${geser} 0)`}>
          <path d="M 280 1190 Q 260 860 540 640 Q 820 860 800 1190 Z" fill="#6E6052" />
          <path d="M 360 980 Q 540 820 700 980" stroke="#8A7A6A" strokeWidth={12} fill="none" />
          <path d="M 420 1100 l 60 -30 l 50 40 M 600 900 l 40 30" stroke="#55493E" strokeWidth={6} fill="none" />
        </g>
      </g>
      {/* sinar dari celah */}
      {c > 0 && (
        <path d={`M ${300} ${600} L ${300 + geser} 600 L ${300 + geser * 2.2} 1500 L ${150} 1500 Z`} fill={fajar ? '#FFE7A3' : '#AFC3FF'} opacity={0.12 + c * 0.25} />
      )}
      {/* dinding gua */}
      <path d="M -100 -100 H 1180 V 1300 H 800 V 840 Q 540 460 280 840 V 1300 H -100 Z" fill="#3A2C24" />
      <path d="M -100 400 Q 200 300 280 840 V 1300 H -100 Z" fill="#2E221C" />
      <path d="M 1180 400 Q 880 300 800 840 V 1300 H 1180 Z" fill="#2E221C" />
      {[[120, 520], [940, 620], [200, 1000], [960, 1040]].map(([x, y], i) => (
        <path key={i} d={`M ${x} ${y} l 50 -24 l 40 36`} stroke="#4A3A30" strokeWidth={8} fill="none" />
      ))}
      <rect x={-100} y={1180} width={W + 200} height={800} fill="#2A1E18" />
      {/* tiga orang duduk */}
      {ORANG.map((o, i) => (
        <TokohDuduk key={i} x={290 + i * 250} y={1290} warna={o.warna} kainKepala={o.kainKepala} skala={1.25} menunduk={doa} jenggot={i !== 1} />
      ))}
      {doa && <Kilau x={540} y={1120} lebar={620} jumlah={16} />}
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#000" opacity={0.15 - c * 0.15} />
      <AlasGelap />
    </Kamera>
  );
};

const GuaTerbuka: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="pagi" />
    <Tanah suasana="pagi" />
    <GunungGua />
    {/* batu sudah bergeser ke samping */}
    <path d={`M 700 ${HORIZON + 64} Q 690 960 860 900 Q 1000 960 990 ${HORIZON + 64} Z`} fill="#8A7A6A" />
    <circle cx={540} cy={1000} r={260} fill="#FFE7A3" opacity={0.12} />
    {ORANG.map((o, i) => <Tokoh key={i} x={300 + i * 230} {...o} tinggi={o.tinggi * 0.85} masukDari={540} />)}
    <Kilau x={540} y={900} lebar={500} />
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Kamar malam/senja keluarga
const KamarMalam: React.FC<{fajar?: number; children?: React.ReactNode}> = ({fajar = 0, children}) => (
  <g>
    <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#4A3A40" />
    <path d="M 620 860 V 640 A 120 120 0 0 1 860 640 V 860 Z" fill="#1E2A55" stroke="#6E5A4A" strokeWidth={14} />
    <path d="M 620 860 V 640 A 120 120 0 0 1 860 640 V 860 Z" fill="#F6C98A" opacity={fajar} />
    <path d="M 740 860 V 520 M 620 720 H 860" stroke="#6E5A4A" strokeWidth={8} />
    <rect x={-100} y={1150} width={W + 200} height={900} fill="#3A2C28" />
    {children}
    <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#F6C98A" opacity={fajar * 0.12} />
  </g>
);

const SusuOrangTua: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <KamarSiang pintu={false}>
      <Lentera x={900} y={700} />
      <TokohDuduk x={250} warna="#6B5A4A" skala={1.2} gaya="sorban" jenggot />
      <TokohDuduk x={470} warna={IBU.warna} kainKepala={IBU.kainKepala} skala={1.15} gaya="kerudung" />
      <Tokoh x={760} {...ORANG[0]} gerak="angkat" balik />
      <Mangkuk x={630} y={Y0 - 250} s={1.2} />
      <Tokoh x={960} {...ANAK} tinggi={220} balik />
    </KamarSiang>
    <AlasGelap />
  </Kamera>
);

const OrangTuaTidur: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <KamarMalam>
      <Lentera x={160} y={760} />
      <g transform="translate(380 1240) scale(1.05)"><Berbaring x={0} y={0} /></g>
      <g transform="translate(400 1340) scale(1.05)"><Berbaring x={0} y={0} /></g>
      <Tokoh x={860} {...ORANG[0]} masukDari={1180} balik />
      <Mangkuk x={800} y={Y0 - 235} />
    </KamarMalam>
    <AlasGelap />
  </Kamera>
);

const TungguFajar: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const fj = interpolate(f, [10, durasi * 0.85], [0, 1], klem);
  return (
    <Kamera durasi={durasi}>
      <KamarMalam fajar={fj}>
        <g transform="translate(300 1240) scale(0.95)"><Berbaring x={0} y={0} /></g>
        <g transform="translate(320 1340) scale(0.95)"><Berbaring x={0} y={0} /></g>
        <Tokoh x={760} {...ORANG[0]} gerak="angkat" balik />
        <Mangkuk x={630} y={Y0 - 250} s={1.2} />
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(${Math.sin(f / 3 + i) * 2} 0)`}>
            <TokohDuduk x={900 + i * 110} y={Y0 + 40} warna={i ? '#8A6A4A' : '#6A7A5A'} skala={0.7} menunduk />
          </g>
        ))}
      </KamarMalam>
      <AlasGelap />
    </Kamera>
  );
};

// Orang kedua: wanita (jauh, berkerudung) mengingatkan; ia berhenti dan berbalik
const SepupuTakwa: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="senja" />
      <Tanah suasana="senja" />
      <Rumah x={700} w={300} h={320} warna="#BE9662" />
      <Tokoh x={860} warna="#6A4C6A" kainKepala="#E8DDCC" tinggi={300} gaya="kerudung" />
      <Koin x={620} y={Y0 - 4} />
      <HatiCahaya x={300} y={780} skala={1.5} kuat={interpolate(f, [20, 50], [0, 1], klem)} />
      <Tokoh x={300} {...ORANG[1]} balik={f > 25} />
      <Partikel suasana="senja" />
      <AlasGelap />
    </Kamera>
  );
};

const TinggalEmas: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="magrib" />
    <Tanah suasana="magrib" />
    <Rumah x={760} w={280} h={300} warna="#A98458" />
    <Koin x={680} y={Y0 - 4} s={1.3} />
    <HatiCahaya x={260} y={780} skala={1.4} />
    <Tokoh x={220} {...ORANG[1]} masukDari={520} balik />
    <Partikel suasana="magrib" />
    <AlasGelap />
  </Kamera>
);

// Orang ketiga: upah yang ditinggalkan
const UpahTertinggal: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="siang" />
    <Tanah suasana="siang" />
    <PohonKurma x={120} tinggi={520} />
    <PohonKurma x={260} tinggi={440} skala={-1} />
    <Rumah x={720} w={280} h={300} />
    <Tokoh x={330} {...ORANG[0]} gerak="tegur" />
    <Kantong x={520} y={Y0 - 6} s={1.3} kilau />
    <Tokoh x={900} {...ORANG[2]} tinggi={280} masukDari={640} />
    <Partikel suasana="siang" />
    <AlasGelap />
  </Kamera>
);

const TernakBanyak: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="pagi" />
    <Tanah suasana="pagi" />
    <Muncul mulai={8} x={330} y={HORIZON + 120}><Unta x={330} skala={1.1} /></Muncul>
    <Muncul mulai={20} x={720} y={HORIZON + 130}><Sapi x={720} s={0.95} /></Muncul>
    <Muncul mulai={32} x={540} y={HORIZON + 230}><Kambing x={540} y={HORIZON + 230} /></Muncul>
    <Muncul mulai={40} x={880} y={HORIZON + 240}><Kambing x={880} y={HORIZON + 240} balik /></Muncul>
    <Muncul mulai={48} x={200} y={HORIZON + 250}><Kambing x={200} y={HORIZON + 250} /></Muncul>
    <Muncul mulai={56} x={420} y={HORIZON + 40}><Sapi x={420} y={HORIZON + 40} s={0.7} balik /></Muncul>
    <Muncul mulai={64} x={860} y={HORIZON + 30}><Unta x={860} y={HORIZON + 30} skala={0.75} /></Muncul>
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

/* ---------------- 48-49 · istighfar ---------------- */

const IstighfarTasbih: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="malam" />
    <Tanah suasana="malam" />
    <MasjidSederhana />
    <rect x={0} y={0} width={W} height={H} fill="#0E0B1A" opacity={0.35} />
    <Tasbih x={540} y={720} r={170} />
    <TokohDuduk x={540} y={HORIZON + 200} warna="#3F6A6A" skala={1.5} menunduk />
    <Kilau x={540} y={1150} lebar={380} />
    <AlasGelap />
  </Kamera>
);

const Hitung: React.FC<{durasi: number; sampai: number; label: string}> = ({durasi, sampai, label}) => {
  const f = useCurrentFrame();
  const n = Math.floor(interpolate(f, [5, durasi * 0.85], [1, sampai], klem));
  return (
    <>
      <Kamera durasi={durasi}>
        <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#2A2238" />
        <circle cx={540} cy={1000} r={600} fill="#4A3A5E" opacity={0.5} />
        <Tasbih x={540} y={1000} r={260} butir={sampai >= 100 ? 99 : 33} />
        <Kilau x={540} y={1250} lebar={600} jumlah={18} />
        <AlasGelap />
      </Kamera>
      <Lapis><Penghitung x={540} y={1000} label={label} nilai={f > durasi * 0.85 && sampai === 70 ? '70+' : String(n)} /></Lapis>
    </>
  );
};

const MalamRenung: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="malam" />
      <Tanah suasana="malam" />
      {Array.from({length: 40}).map((_, i) => (
        <circle key={i} cx={(i * 137) % 1080} cy={300 + ((i * 89) % 700)} r={2 + (i % 3)} fill="#C9C0D8"
          opacity={0.2 + 0.3 * Math.abs(Math.sin(f / 20 + i))} />
      ))}
      <TokohDuduk x={540} y={HORIZON + 200} warna="#5A4A6A" skala={1.5} menunduk />
      <AlasGelap />
    </Kamera>
  );
};

// Nabi ﷺ (nur) menyeru manusia; orang-orang menghadap
const SeruManusia: React.FC<{durasi: number}> = ({durasi}) => {
  const warna = ['#5C4434', '#3F6A6A', '#6B5A3A', '#4E5B7A', '#7A4A4A', '#5C6B3A', '#6A4C8C', '#8A6A4A'];
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="siang" />
      <Tanah suasana="siang" />
      <MasjidSederhana />
      <NurSosok x={180} y={HORIZON + 120} skala={0.95} />
      {warna.map((w, i) => (
        <Tokoh key={i} x={430 + (i % 4) * 170 + (i < 4 ? 0 : 60)} warna={w} tinggi={i < 4 ? 290 : 340}
          menunduk balik />
      ))}
      <Partikel suasana="siang" />
      <AlasGelap />
    </Kamera>
  );
};

/* ---------------- 50 · unta yang hilang (no. 15) ---------------- */

const Gurun: React.FC<{suasana?: 'siang' | 'senja' | 'pagi'; children?: React.ReactNode}> = ({suasana = 'siang', children}) => {
  const f = useCurrentFrame();
  return (
    <g>
      <Langit suasana={suasana} />
      <circle cx={820} cy={420} r={110} fill="#FFF1C2" opacity={suasana === 'siang' ? 0.95 : 0.6} />
      <Tanah suasana={suasana} />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M 0 ${HORIZON + 20 + i * 14} Q 270 ${HORIZON + 10 + i * 14 + Math.sin(f / 8 + i) * 6} 540 ${HORIZON + 20 + i * 14} T 1080 ${HORIZON + 20 + i * 14}`}
          stroke="#FFF3D6" strokeWidth={3} fill="none" opacity={0.25} />
      ))}
      {children}
    </g>
  );
};

const UntaLepas: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Gurun>
      <Unta x={520} skala={1.2} jalan={4} />
      <Tokoh x={260} {...ORANG[1]} gerak="tegur" />
    </Gurun>
    <Partikel suasana="siang" />
    <AlasGelap />
  </Kamera>
);

const GurunSendiri: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi} dari={1.15} ke={1}>
    <Gurun>
      {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={980 - i * 70} cy={Y0 + 30 + (i % 2) * 14} rx={12} ry={6} fill="#8A6F45" opacity={0.5} />)}
      <Tokoh x={540} {...ORANG[1]} tinggi={300} masukDari={760} balik menunduk />
    </Gurun>
    <AlasGelap />
  </Kamera>
);

const PutusAsaPohon: React.FC<{durasi: number; unta?: boolean}> = ({durasi, unta}) => {
  const f = useCurrentFrame();
  return (
    <Kamera durasi={durasi}>
      <Gurun suasana={unta ? 'senja' : 'siang'}>
        <PohonKurma x={300} tinggi={560} />
        <ellipse cx={330} cy={Y0 + 40} rx={260} ry={30} fill="#000" opacity={0.18} />
        <BerbaringLuar x={400} y={Y0 + 10} warna={ORANG[1].warna} />
        {unta && (
          <g opacity={interpolate(f, [5, 35], [0, 1], klem)}>
            <circle cx={760} cy={HORIZON + 80} r={220} fill="#FFE7A3" opacity={0.15} />
            <Unta x={720} skala={1.3} />
          </g>
        )}
      </Gurun>
      <AlasGelap />
    </Kamera>
  );
};

const UntaGembira: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const lompat = Math.abs(Math.sin(f / 7)) * 18;
  return (
    <Kamera durasi={durasi}>
      <Gurun suasana="senja">
        <PohonKurma x={150} tinggi={520} />
        <Unta x={700} skala={1.3} />
        <path d={`M 470 ${Y0 - 230 - lompat} Q 560 ${Y0 - 150} 640 ${Y0 - 230}`} stroke="#6E4B2E" strokeWidth={5} fill="none" />
        <g transform={`translate(0 ${-lompat})`}><Tokoh x={400} {...ORANG[1]} gerak="angkat" /></g>
        <HatiCahaya x={400} y={760 - lompat} skala={1.4} />
        <Kilau x={540} y={1000} lebar={700} jumlah={20} />
      </Gurun>
      <Partikel suasana="senja" />
      <AlasGelap />
    </Kamera>
  );
};

export const latarTaubat = (latar: string | undefined, durasi: number): React.ReactNode | null => {
  switch (latar) {
    case 'niat_lampu': return <NiatLampu durasi={durasi} />;
    case 'lipat_ganda': return <LipatGanda durasi={durasi} />;
    case 'niat_buruk_batal': return <NiatBurukBatal durasi={durasi} />;
    case 'catat_buku': return <CatatBuku durasi={durasi} />;
    case 'satu_keburukan': return <SatuKeburukan durasi={durasi} />;
    case 'tahan_diri': return <TahanDiri durasi={durasi} />;
    case 'gua_berangkat': return <GuaBerangkat durasi={durasi} />;
    case 'gua_batu_jatuh': return <GuaBatuJatuh durasi={durasi} />;
    case 'gua_tertutup': return <GuaDalam durasi={durasi} />;
    case 'gua_doa': return <GuaDalam durasi={durasi} doa />;
    case 'gua_celah1': return <GuaDalam durasi={durasi} dari={0} ke={0.2} doa />;
    case 'gua_celah2': return <GuaDalam durasi={durasi} dari={0.2} ke={0.42} doa />;
    case 'gua_terbuka': return <GuaTerbuka durasi={durasi} />;
    case 'susu_orangtua': return <SusuOrangTua durasi={durasi} />;
    case 'orangtua_tidur': return <OrangTuaTidur durasi={durasi} />;
    case 'tunggu_fajar': return <TungguFajar durasi={durasi} />;
    case 'sepupu_takwa': return <SepupuTakwa durasi={durasi} />;
    case 'tinggal_emas': return <TinggalEmas durasi={durasi} />;
    case 'upah_tertinggal': return <UpahTertinggal durasi={durasi} />;
    case 'ternak_banyak': return <TernakBanyak durasi={durasi} />;
    case 'istighfar_tasbih': return <IstighfarTasbih durasi={durasi} />;
    case 'hitung_70': return <Hitung durasi={durasi} sampai={70} label="ISTIGHFAR" />;
    case 'hitung_100': return <Hitung durasi={durasi} sampai={100} label="TAUBAT" />;
    case 'malam_renung': return <MalamRenung durasi={durasi} />;
    case 'seru_manusia': return <SeruManusia durasi={durasi} />;
    case 'unta_lepas': return <UntaLepas durasi={durasi} />;
    case 'gurun_sendiri': return <GurunSendiri durasi={durasi} />;
    case 'putus_asa_pohon': return <PutusAsaPohon durasi={durasi} />;
    case 'unta_kembali': return <PutusAsaPohon durasi={durasi} unta />;
    case 'unta_gembira': return <UntaGembira durasi={durasi} />;
    default: return null;
  }
};
