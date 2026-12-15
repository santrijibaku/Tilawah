import React from 'react';
import {AbsoluteFill, Audio, CalculateMetadataFunction, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import data from './hadist.json';
import info from './pengantar.json';
import waktu1 from '../public/narasi/pengantar-01/waktu.json';
import waktu2 from '../public/narasi/pengantar-02/waktu.json';
import {ARABIC_FONT, loadFonts, SERIF_FONT} from './fonts';
import {Badge, Ceklis, COKLAT, EMAS, HIJAU, Kalimat, Kartu, KRIM, Masuk, Merek} from './HadistShorts';
import {Bunga, H, HORIZON, Kolam, KupuKupu, Langit, Lentera, Partikel, PohonKurma, Rumah, SinarPagi, Suasana, Tanah, W} from './ilustrasi';

loadFonts();

// Video pengantar seri Riyadhus Shalihin. Visual non-figuratif:
// langit, pola geometris, peta, kitab, rak buku. Tidak ada gambar manusia.

const FPS = 30;
const s = (detik: number) => Math.round(detik * FPS);

type Teks = {isi: string; mulai: number; selesai: number; lama_ucap: number; ucap_mulai: number; ucap_selesai: number; kata_mulai: number[]; kata: string[]};
const WAKTU: Record<number, {teks: Teks[]}> = {
  1: waktu1 as unknown as {teks: Teks[]},
  2: waktu2 as unknown as {teks: Teks[]},
};

export type PengantarProps = {nomor: number};
export const pengantarDefaults: PengantarProps = {nomor: 1};

const ambil = (nomor: number) => info.video.find((v) => v.nomor === nomor) ?? info.video[0];
const teksDari = (nomor: number) => WAKTU[nomor]?.teks ?? WAKTU[1].teks;

export const hitungDurasiPengantar: CalculateMetadataFunction<PengantarProps> = ({props}) => {
  const t = teksDari(props.nomor);
  return {durationInFrames: s(t[t.length - 1].selesai)};
};

/* ---------- latar ---------- */

const PolaGeometris: React.FC<{warna?: string; kuat?: number}> = ({warna = '#F2C46D', kuat = 0.1}) => {
  const f = useCurrentFrame();
  const id = React.useId().replace(/:/g, '');
  const geser = (f * 0.4) % 120;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <defs>
        <pattern id={`pola${id}`} width={120} height={120} patternUnits="userSpaceOnUse" patternTransform={`translate(${geser} ${geser * 0.5})`}>
          <g fill="none" stroke={warna} strokeWidth={2} opacity={kuat}>
            <rect x={30} y={30} width={60} height={60} />
            <rect x={30} y={30} width={60} height={60} transform="rotate(45 60 60)" />
            <circle cx={60} cy={60} r={14} />
            <path d="M 0 0 L 30 30 M 120 0 L 90 30 M 0 120 L 30 90 M 120 120 L 90 90" />
          </g>
        </pattern>
      </defs>
      <rect width={W} height={H} fill={`url(#pola${id})`} />
    </svg>
  );
};

const LangitBintang: React.FC<{atas?: string; bawah?: string}> = ({atas = '#0E1430', bawah = '#2A2350'}) => {
  const f = useCurrentFrame();
  const bintang = Array.from({length: 46}, (_, i) => ({x: (i * 233) % W, y: (i * 157) % 1300, r: 1.5 + (i % 3)}));
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="langitPengantar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={atas} />
          <stop offset="1" stopColor={bawah} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#langitPengantar)" />
      {bintang.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#F6E7C1" opacity={0.35 + 0.45 * Math.abs(Math.sin(f / 14 + i))} />
      ))}
    </svg>
  );
};

const Pemandangan: React.FC<{suasana: Suasana; children?: React.ReactNode}> = ({suasana, children}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    <Langit suasana={suasana} />
    {children}
    <Tanah suasana={suasana} />
    <Partikel suasana={suasana} />
  </svg>
);

const Muncul: React.FC<{pada: number; children: React.ReactNode; dari?: number; style?: React.CSSProperties}> = ({pada, children, dari = 40, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = spring({frame: f - pada, fps, config: {damping: 15}});
  return <div style={{opacity: m, transform: `translateY(${(1 - m) * dari}px)`, ...style}}>{children}</div>;
};

const Pil: React.FC<{isi: string; warna?: string; besar?: number}> = ({isi, warna = '#5B2C3E', besar = 40}) => (
  <div
    style={{
      display: 'inline-block', background: warna, color: KRIM, borderRadius: 999, padding: '14px 36px',
      fontFamily: SERIF_FONT, fontWeight: 700, fontSize: besar, boxShadow: '0 12px 30px #00000055',
    }}
  >
    {isi}
  </div>
);

// Teks besar dengan bagian *emas*
const TeksEmas: React.FC<{isi: string; style?: React.CSSProperties}> = ({isi, style}) => (
  <div style={style}>
    {isi.split(/(\*[^*]+\*)/).map((b, i) =>
      b.startsWith('*') ? (
        <span key={i} style={{color: EMAS}}>
          {b.slice(1, -1)}
        </span>
      ) : (
        <span key={i}>{b}</span>
      ),
    )}
  </div>
);

/* ---------- adegan ---------- */

const AdeganHook: React.FC<{hook: string; faktaPada: number[]}> = ({hook, faktaPada}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = spring({frame: f, fps, config: {damping: 14}});
  const geser = interpolate(f, [faktaPada[0] - 6, faktaPada[0] + 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fakta = ['Wafat ± *44 tahun*', 'Tidak pernah menikah', 'Kitabnya masih dibaca *hingga kini*'];
  return (
    <AbsoluteFill>
      <LangitBintang />
      <PolaGeometris kuat={0.12} />
      <div
        style={{
          position: 'absolute', top: 300 - 130 * geser, left: 70, right: 70, textAlign: 'center',
          transform: `scale(${(0.9 + 0.1 * m) * (1 - 0.22 * geser)})`, transformOrigin: 'top center', opacity: m,
        }}
      >
        <div style={{fontFamily: ARABIC_FONT, fontSize: 70, color: EMAS, direction: 'rtl', opacity: 0.9}}>رياض الصالحين</div>
        <TeksEmas
          isi={hook}
          style={{
            marginTop: 30, fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 84, lineHeight: 1.25, color: '#FFFFFF',
            textShadow: '0 6px 30px #000000AA',
          }}
        />
      </div>
      <div style={{position: 'absolute', top: 700, left: 0, right: 0}}>
        {fakta.map((isi, i) => (
          <Muncul key={isi} pada={faktaPada[i]} style={{textAlign: 'center', marginTop: 26}}>
            <div
              style={{
                display: 'inline-block', background: '#F7F0E1', borderRadius: 22, padding: '18px 40px',
                boxShadow: '0 16px 40px #00000066',
              }}
            >
              <TeksEmas isi={isi} style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 56, color: '#3B2A1A'}} />
            </div>
          </Muncul>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const AdeganNama: React.FC<{namaPada: number; lengkapPada: number}> = ({namaPada, lengkapPada}) => {
  const f = useCurrentFrame();
  const sinar = 0.5 + 0.2 * Math.sin(f / 12);
  return (
    <AbsoluteFill>
      <LangitBintang atas="#14123A" bawah="#3A2A5C" />
      <PolaGeometris kuat={0.09} />
      <div
        style={{
          position: 'absolute', left: 140, right: 140, top: 260, height: 520, borderRadius: 400,
          background: `radial-gradient(circle, rgba(246,217,139,${sinar}) 0%, rgba(246,217,139,0) 70%)`,
        }}
      />
      <div style={{position: 'absolute', top: 330, left: 60, right: 60, textAlign: 'center'}}>
        <Muncul pada={namaPada}>
          <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 150, color: EMAS, direction: 'rtl', textShadow: '0 6px 30px #000000AA'}}>
            الإمام النووي
          </div>
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 92, color: '#FFFFFF', textShadow: '0 4px 20px #000000AA'}}>
            Imam an-Nawawi
          </div>
        </Muncul>
        <Muncul pada={lengkapPada} style={{marginTop: 60}}>
          <div style={{display: 'inline-block', background: '#F7F0E1', borderRadius: 28, padding: '28px 44px', boxShadow: '0 20px 50px #00000066'}}>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: COKLAT}}>NAMA LENGKAP</div>
            <div style={{fontFamily: ARABIC_FONT, fontSize: 62, color: HIJAU, direction: 'rtl', marginTop: 6}}>أبو زكريا يحيى بن شرف</div>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 50, color: '#3B2A1A', marginTop: 4}}>Abu Zakariya Yahya bin Syaraf</div>
          </div>
        </Muncul>
      </div>
    </AbsoluteFill>
  );
};

// Peta sederhana wilayah Syam: Nawa di selatan Damaskus
const Peta: React.FC<{garisPada: number; garis?: boolean; label?: string; labelPada?: number; tahun?: string}> = ({garisPada, garis = true, label, labelPada = 0, tahun}) => {
  const f = useCurrentFrame();
  const NAWA = {x: 600, y: 980};
  const DAMASKUS = {x: 470, y: 560};
  const p = interpolate(f, [garisPada, garisPada + s(1.6)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const titik = (x: number, y: number, nama: string, sub: string, kanan: boolean, nyala: number) => (
    <g>
      <circle cx={x} cy={y} r={34 + 8 * Math.sin(f / 8)} fill={EMAS} opacity={0.25 * nyala} />
      <circle cx={x} cy={y} r={18} fill={EMAS} stroke="#5B2C3E" strokeWidth={6} opacity={nyala} />
      <text x={kanan ? x + 44 : x - 44} y={y + 4} textAnchor={kanan ? 'start' : 'end'} fontFamily="Lora" fontWeight={700} fontSize={58} fill="#3B2A1A" opacity={nyala}>
        {nama}
      </text>
      <text x={kanan ? x + 44 : x - 44} y={y + 52} textAnchor={kanan ? 'start' : 'end'} fontFamily="Lora" fontStyle="italic" fontSize={34} fill={COKLAT} opacity={nyala}>
        {sub}
      </text>
    </g>
  );
  return (
    <AbsoluteFill style={{background: '#E9D9B6'}}>
      <PolaGeometris warna="#7A5A3A" kuat={0.08} />
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {/* pantai Laut Tengah di kiri */}
        <path d="M 0 200 C 120 380 70 620 170 820 C 230 960 150 1120 230 1300 L 0 1300 Z" fill="#9EC6C9" />
        <text x={50} y={1040} fontFamily="Lora" fontStyle="italic" fontSize={30} fill="#4E7F86" transform="rotate(-80 50 1040)">
          Laut Tengah
        </text>
        {/* bukit-bukit */}
        {[[820, 420], [900, 760], [760, 1180], [330, 1200]].map(([x, y], i) => (
          <path key={i} d={`M ${x - 70} ${y} L ${x} ${y - 60} L ${x + 70} ${y} Z`} fill="#C9AE7E" />
        ))}
        <text x={540} y={300} textAnchor="middle" fontFamily="Lora" fontWeight={700} fontSize={44} letterSpacing={10} fill="#8A6A44">
          NEGERI SYAM
        </text>
        <line
          x1={NAWA.x} y1={NAWA.y} x2={NAWA.x + (DAMASKUS.x - NAWA.x) * p} y2={NAWA.y + (DAMASKUS.y - NAWA.y) * p}
          stroke="#5B2C3E" strokeWidth={8} strokeDasharray="22 16" strokeLinecap="round" opacity={garis && p > 0 ? 1 : 0}
        />
        {garis && p > 0.98 && (
          <path d={`M ${DAMASKUS.x + 10} ${DAMASKUS.y + 60} l -10 -34 l 30 18`} fill="none" stroke="#5B2C3E" strokeWidth={8} strokeLinecap="round" />
        )}
        {titik(DAMASKUS.x, DAMASKUS.y, 'Damaskus', 'tempat menimba ilmu', false, 1)}
        {titik(NAWA.x, NAWA.y, 'Nawa', 'desa kelahiran', true, 1)}
        <text x={540} y={1270} textAnchor="middle" fontFamily="Lora" fontStyle="italic" fontSize={26} fill="#8A6A44">
          ilustrasi peta, tidak berskala
        </text>
        <defs>
          <linearGradient id="gelapBawahPeta" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2A1E14" stopOpacity={0} />
            <stop offset="0.35" stopColor="#2A1E14" stopOpacity={0.92} />
          </linearGradient>
        </defs>
        <rect x={0} y={1300} width={W} height={H - 1300} fill="url(#gelapBawahPeta)" />
      </svg>
      {tahun && (
        <div style={{position: 'absolute', top: 150, left: 0, right: 0, textAlign: 'center'}}>
          <Muncul pada={s(0.3)}>
            <Pil isi={tahun} besar={46} />
          </Muncul>
        </div>
      )}
      {label && (
        <div style={{position: 'absolute', top: 690, left: 560, right: 40}}>
          <Muncul pada={labelPada}>
            <Pil isi={label} warna={HIJAU} besar={40} />
          </Muncul>
        </div>
      )}
    </AbsoluteFill>
  );
};

// Kitab terbuka di atas rehal, bercahaya (garis-garis tulisan abstrak)
const KitabTerbuka: React.FC<{x: number; y: number; skala?: number; nyala?: number}> = ({x, y, skala = 1, nyala = 1}) => {
  const f = useCurrentFrame();
  const baris = (sisi: number) =>
    Array.from({length: 7}, (_, i) => (
      <path key={i} d={`M ${sisi * 30} ${-150 + i * 26} h ${sisi * (150 - (i % 3) * 18)}`} stroke="#7A5A3A" strokeWidth={6} strokeLinecap="round" opacity={0.55} />
    ));
  return (
    <g transform={`translate(${x} ${y}) scale(${skala})`}>
      <ellipse cx={0} cy={-90} rx={300} ry={190} fill="#F6D98B" opacity={(0.18 + 0.08 * Math.sin(f / 10)) * nyala} />
      {/* rehal */}
      <path d="M -210 40 L 0 -40 L 210 40 L 180 70 L 0 0 L -180 70 Z" fill="#8E5F3B" />
      <path d="M -120 70 L 120 160 M 120 70 L -120 160" stroke="#6E4628" strokeWidth={18} strokeLinecap="round" />
      {/* halaman */}
      <path d="M 0 -20 C -60 -40 -150 -30 -220 -10 L -200 -190 C -140 -210 -60 -210 0 -180 Z" fill="#FBF3E2" />
      <path d="M 0 -20 C 60 -40 150 -30 220 -10 L 200 -190 C 140 -210 60 -210 0 -180 Z" fill="#F4E8CF" />
      <path d="M 0 -180 V -20" stroke="#C9AE7E" strokeWidth={4} />
      <g transform="translate(0 0) skewY(4)">{baris(-1)}</g>
      <g transform="translate(0 0) skewY(-4)">{baris(1)}</g>
    </g>
  );
};

const AdeganKitab: React.FC = () => (
  <AbsoluteFill>
    <Pemandangan suasana="malam" />
    <AbsoluteFill style={{background: 'rgba(10,8,20,0.35)'}} />
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <KitabTerbuka x={540} y={980} skala={1.6} />
      <Lentera x={170} y={520} />
      <Lentera x={910} y={520} />
    </svg>
    <div style={{position: 'absolute', top: 230, left: 0, right: 0, textAlign: 'center'}}>
      <Muncul pada={s(0.4)}>
        <Pil isi="Sejak kecil: belajar & menghafal Al-Qur'an" warna={HIJAU} besar={38} />
      </Muncul>
    </div>
  </AbsoluteFill>
);

// Siluet kota Damaskus: kubah dan menara
const KotaDamaskus: React.FC = () => {
  const y = HORIZON + 10;
  const kubah = (cx: number, r: number, warna: string) => (
    <g>
      <rect x={cx - r} y={y - r * 1.6} width={r * 2} height={r * 1.6} fill={warna} />
      <path d={`M ${cx - r} ${y - r * 1.6} A ${r} ${r} 0 0 1 ${cx + r} ${y - r * 1.6} Z`} fill={warna} />
      <path d={`M ${cx} ${y - r * 2.6} v -30`} stroke="#E7B567" strokeWidth={5} />
    </g>
  );
  const menara = (cx: number, t: number, warna: string) => (
    <g>
      <rect x={cx - 22} y={y - t} width={44} height={t} fill={warna} />
      <rect x={cx - 32} y={y - t + 40} width={64} height={16} fill={warna} />
      <path d={`M ${cx - 22} ${y - t} L ${cx} ${y - t - 60} L ${cx + 22} ${y - t} Z`} fill={warna} />
    </g>
  );
  return (
    <g>
      <Rumah x={60} w={180} h={200} warna="#B9915F" />
      <Rumah x={830} w={200} h={230} warna="#B9915F" />
      {menara(250, 440, '#9C7A52')}
      {kubah(540, 150, '#A9875C')}
      {menara(800, 380, '#9C7A52')}
      <Rumah x={330} w={130} h={160} warna="#C9A271" />
      <Rumah x={640} w={140} h={170} warna="#C9A271" />
    </g>
  );
};

const Buku: React.FC<{judul: string; warna: string; lebar?: number; tinggi?: number; emas?: boolean}> = ({judul, warna, lebar = 760, tinggi = 96, emas}) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        width: lebar, height: tinggi, margin: '0 auto', marginTop: 12, background: warna, borderRadius: 12,
        display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
        boxShadow: emas ? `0 0 ${30 + 14 * Math.sin(f / 7)}px #F2C46DCC, 0 10px 24px #00000066` : '0 10px 24px #00000066',
        border: emas ? '4px solid #F2C46D' : '4px solid #00000022',
      }}
    >
      <div style={{position: 'absolute', left: 22, top: 10, bottom: 10, width: 10, background: '#F2C46D', borderRadius: 4, opacity: 0.8}} />
      <div style={{position: 'absolute', right: 22, top: 10, bottom: 10, width: 10, background: '#F2C46D', borderRadius: 4, opacity: 0.8}} />
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 50, color: emas ? '#FFF3D0' : KRIM}}>{judul}</div>
    </div>
  );
};

const AdeganDamaskus: React.FC<{ilmuPada: number; belasanPada: number}> = ({ilmuPada, belasanPada}) => (
  <AbsoluteFill>
    <Pemandangan suasana="pagi">
      <SinarPagi />
      <KotaDamaskus />
    </Pemandangan>
    <div style={{position: 'absolute', top: 170, left: 0, right: 0, textAlign: 'center'}}>
      <Muncul pada={s(0.3)}>
        <Pil isi="± 18 tahun → Damaskus" besar={46} />
      </Muncul>
    </div>
    <div style={{position: 'absolute', top: 300, left: 0, right: 0}}>
      <Muncul pada={ilmuPada}>
        <Buku judul="Ilmu Hadist" warna="#2F5D3A" />
      </Muncul>
      <Muncul pada={ilmuPada + s(1.2)}>
        <Buku judul="Fikih Mazhab Syafi'i" warna="#5B2C3E" />
      </Muncul>
    </div>
    <div style={{position: 'absolute', top: 560, left: 0, right: 0, textAlign: 'center'}}>
      <Muncul pada={belasanPada}>
        <div style={{display: 'inline-block', background: '#F7F0E1', borderRadius: 24, padding: '18px 40px', boxShadow: '0 16px 40px #00000055'}}>
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 54, color: '#3B2A1A'}}>
            belasan pelajaran <span style={{color: '#B0782A'}}>/ hari</span>
          </div>
          <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 30, color: COKLAT}}>(dikisahkan)</div>
        </div>
      </Muncul>
    </div>
  </AbsoluteFill>
);

const AdeganAkhlak: React.FC<{pada: number[]}> = ({pada}) => (
  <AbsoluteFill>
    <LangitBintang atas="#1A2A22" bawah="#2F4A38" />
    <PolaGeometris kuat={0.1} />
    <Kartu label="DIKENAL SEBAGAI" top={380}>
      <div style={{padding: '0 10px'}}>
        <Ceklis isi="Sangat zuhud" muncul={pada[0]} />
        <Ceklis isi="Sederhana" muncul={pada[1]} />
        <Ceklis isi="Berani menasihati penguasa" muncul={pada[2]} />
      </div>
    </Kartu>
  </AbsoluteFill>
);

const AdeganKarya: React.FC<{pada: number[]}> = ({pada}) => {
  const buku: Array<[string, string]> = [
    ["Al-Arba'in", '#3E5C7A'],
    ['Syarah Shahih Muslim', '#7A3E3E'],
    ["Al-Majmu'", '#4E6B3A'],
    ['Al-Adzkar', '#6B4E7A'],
    ['Riyadhus Shalihin', '#2F5D3A'],
  ];
  return (
    <AbsoluteFill>
      <LangitBintang atas="#2A1E14" bawah="#4A3422" />
      <PolaGeometris kuat={0.08} />
      <div style={{position: 'absolute', top: 190, left: 0, right: 0, textAlign: 'center'}}>
        <Muncul pada={s(0.2)}>
          <Pil isi="Sebagian karya beliau" warna="#5B2C3E" besar={42} />
        </Muncul>
      </div>
      {/* tumpukan dari bawah ke atas: yang terakhir muncul di paling atas */}
      <div style={{position: 'absolute', bottom: 560, left: 0, right: 0, display: 'flex', flexDirection: 'column-reverse'}}>
        {buku.map(([judul, warna], i) => (
          <Muncul key={judul} pada={pada[i]} dari={-120}>
            <Buku judul={judul} warna={warna} emas={i === 4} lebar={i === 4 ? 860 : 720 + (i % 2) * 60} tinggi={i === 4 ? 120 : 96} />
          </Muncul>
        ))}
      </div>
      {/* papan rak */}
      <div style={{position: 'absolute', bottom: 520, left: 100, right: 100, height: 34, background: '#6E4628', borderRadius: 8, boxShadow: '0 12px 24px #00000066'}} />
    </AbsoluteFill>
  );
};

const AdeganWafat: React.FC = () => {
  const f = useCurrentFrame();
  const p = interpolate(f, [s(0.4), s(2)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <LangitBintang atas="#0E1430" bawah="#3B2A5C" />
      <PolaGeometris kuat={0.1} />
      <Kartu label="PERJALANAN HIDUP" top={360}>
        <div style={{position: 'relative', height: 300, marginTop: 20}}>
          <div style={{position: 'absolute', top: 96, left: 70, width: `${(820 - 140 - 140) * p}px`, height: 10, background: EMAS, borderRadius: 5}} />
          {[
            {x: 0, th: '631 H', ket: 'lahir · Nawa'},
            {x: 1, th: '676 H', ket: 'wafat'},
          ].map((t) => (
            <div key={t.th} style={{position: 'absolute', top: 60, [t.x ? 'right' : 'left']: 0, width: 200, textAlign: 'center', opacity: t.x ? p : 1}}>
              <div style={{width: 80, height: 80, borderRadius: 40, background: t.x ? '#5B2C3E' : HIJAU, margin: '0 auto', border: '8px solid #F2C46D'}} />
              <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 62, color: '#3B2A1A', marginTop: 10}}>{t.th}</div>
              <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: COKLAT}}>{t.ket}</div>
            </div>
          ))}
        </div>
      </Kartu>
    </AbsoluteFill>
  );
};

const AdeganPenutup: React.FC<{berikutnya?: string; followPada: number; kartu?: React.ReactNode}> = ({berikutnya, followPada, kartu}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f - followPada, fps, config: {damping: 13}});
  const redup = interpolate(f, [followPada, followPada + 12], [1, 0.25], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <LangitBintang />
      <PolaGeometris kuat={0.12} />
      <AbsoluteFill style={{opacity: redup}}>
        {kartu ?? (
          <Kartu label="VIDEO BERIKUTNYA" top={300}>
            <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 96, color: HIJAU, direction: 'rtl'}}>رياض الصالحين</div>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 60, color: '#3B2A1A', marginTop: 10}}>{berikutnya}</div>
          </Kartu>
        )}
      </AbsoluteFill>
      {f >= followPada && (
        <div
          style={{
            position: 'absolute', left: '50%', top: 600, width: 640, background: 'white', borderRadius: 34,
            padding: '50px 40px', textAlign: 'center', boxShadow: '0 30px 80px #00000080',
            transform: `translateX(-50%) scale(${pop})`,
          }}
        >
          <Img
            src={staticFile(data.brand.logo)}
            style={{width: 210, height: 210, borderRadius: 105, objectFit: 'cover', border: '8px solid #E4E8F4', display: 'block', margin: '0 auto'}}
          />
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 52, color: '#2A2A2A', marginTop: 22}}>{data.brand.akun}</div>
          <div style={{fontFamily: SERIF_FONT, fontSize: 28, color: '#8A8A8A', marginTop: 6}}>{data.brand.platform}</div>
          <div
            style={{
              display: 'inline-block', marginTop: 16, background: '#1E2A5A', color: 'white', borderRadius: 999,
              padding: '8px 34px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 32,
            }}
          >
            follow
          </div>
          <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: '#1E2A5A', marginTop: 18}}>{data.brand.ajakan}</div>
        </div>
      )}
    </AbsoluteFill>
  );
};


/* ---------- adegan Video 2: isi Riyadhus Shalihin ---------- */

const AdeganHook2: React.FC<{hook: string}> = ({hook}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = spring({frame: f, fps, config: {damping: 14}});
  return (
    <AbsoluteFill>
      <LangitBintang />
      <PolaGeometris kuat={0.12} />
      <div style={{position: 'absolute', top: 300, left: 70, right: 70, textAlign: 'center', transform: `scale(${0.9 + 0.1 * m})`, opacity: m}}>
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 120, color: EMAS, direction: 'rtl', textShadow: '0 6px 30px #000000AA'}}>رياض الصالحين</div>
        <TeksEmas
          isi={hook}
          style={{marginTop: 30, fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 84, lineHeight: 1.25, color: '#FFFFFF', textShadow: '0 6px 30px #000000AA'}}
        />
      </div>
    </AbsoluteFill>
  );
};

const AdeganNiat: React.FC<{hukumPada: number; niatPada: number}> = ({hukumPada, niatPada}) => {
  const f = useCurrentFrame();
  const coret = interpolate(f, [niatPada - 4, niatPada + 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const denyut = 1 + 0.04 * Math.sin(f / 8);
  return (
    <AbsoluteFill>
      <LangitBintang atas="#1A1430" bawah="#3A2A5C" />
      <PolaGeometris kuat={0.1} />
      <div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center'}}>
        <Muncul pada={s(0.2)}>
          <Pil isi="Kitab ini dibuka dengan…" warna="#5B2C3E" besar={42} />
        </Muncul>
        <Muncul pada={hukumPada} style={{marginTop: 70}}>
          <div style={{display: 'inline-block', position: 'relative', opacity: 1 - 0.55 * coret}}>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 86, color: '#D8CFC0'}}>Hukum</div>
            <div style={{position: 'absolute', left: -20, top: '52%', height: 10, width: `${(100 + 12) * coret}%`, background: '#C0392B', borderRadius: 5}} />
          </div>
        </Muncul>
        <Muncul pada={niatPada} style={{marginTop: 50}}>
          <div
            style={{
              display: 'inline-block', background: '#F7F0E1', borderRadius: 36, padding: '34px 70px', transform: `scale(${denyut})`,
              boxShadow: `0 0 ${40 + 20 * Math.sin(f / 8)}px #F2C46DAA, 0 20px 50px #00000066`, border: '5px solid #F2C46D',
            }}
          >
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: COKLAT}}>HADIST TENTANG</div>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 130, color: HIJAU, lineHeight: 1.1}}>NIAT</div>
          </div>
        </Muncul>
      </div>
    </AbsoluteFill>
  );
};

const AdeganTaman: React.FC<{artiPada: number}> = ({artiPada}) => (
  <AbsoluteFill>
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <Langit suasana="pagi" />
      <SinarPagi />
      <Tanah suasana="pagi" />
      <PohonKurma x={120} tinggi={470} />
      <PohonKurma x={960} tinggi={430} skala={-1} />
      <Kolam cx={540} cy={HORIZON + 130} rx={230} ry={50} />
      {Array.from({length: 16}).map((_, i) => (
        <Bunga key={i} x={60 + i * 64} y={HORIZON + 210 + (i % 3) * 40} warna={['#F28FA0', '#F6C35C', '#B98CE0', '#F7A07A'][i % 4]} tunda={6 + i * 3} skala={0.9 + (i % 3) * 0.15} />
      ))}
      <KupuKupu x={200} y={HORIZON - 220} />
      <KupuKupu x={640} y={HORIZON - 330} warna="#F28FA0" tunda={60} />
      <Partikel suasana="pagi" />
    </svg>
    <div style={{position: 'absolute', top: 220, left: 60, right: 60, textAlign: 'center'}}>
      <Muncul pada={s(0.2)}>
        <div style={{display: 'inline-block', background: '#F7F0E1EE', borderRadius: 30, padding: '24px 50px', boxShadow: '0 20px 50px #00000044'}}>
          <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 110, color: HIJAU, direction: 'rtl', lineHeight: 1.3}}>رياض الصالحين</div>
          <Muncul pada={artiPada}>
            <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: COKLAT}}>artinya</div>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 64, color: '#3B2A1A'}}>Taman Orang-Orang Saleh</div>
          </Muncul>
        </div>
      </Muncul>
    </div>
  </AbsoluteFill>
);

const AdeganAngka: React.FC<{jumlahPada: number}> = ({jumlahPada}) => {
  const f = useCurrentFrame();
  const n = Math.round(interpolate(f, [jumlahPada, jumlahPada + s(1.4)], [0, 1900], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <AbsoluteFill>
      <LangitBintang atas="#2A1E14" bawah="#4A3422" />
      <PolaGeometris kuat={0.08} />
      <Kartu label="TENTANG KITAB INI" top={300}>
        <div style={{display: 'flex', justifyContent: 'space-around', marginTop: 10}}>
          {[
            ['± 670 H', 'disusun'],
            ['Damaskus', 'tempat disusun'],
          ].map(([a, b]) => (
            <div key={a}>
              <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 60, color: '#3B2A1A'}}>{a}</div>
              <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 32, color: COKLAT}}>{b}</div>
            </div>
          ))}
        </div>
        <div style={{height: 3, background: '#E2D3B4', margin: '30px 20px'}} />
        <Muncul pada={jumlahPada}>
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 140, color: HIJAU, lineHeight: 1}}>± {n.toLocaleString('id-ID')}</div>
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 48, color: '#3B2A1A', marginTop: 6}}>hadist</div>
        </Muncul>
      </Kartu>
    </AbsoluteFill>
  );
};

const AdeganSusunan: React.FC<{hadistPada: number}> = ({hadistPada}) => {
  const kotak = (judul: string, ket: string, warna: string) => (
    <div style={{width: 760, margin: '0 auto', background: warna, borderRadius: 26, padding: '26px 30px', boxShadow: '0 16px 40px #00000066', textAlign: 'center'}}>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 58, color: KRIM}}>{judul}</div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: '#F2E3C0'}}>{ket}</div>
    </div>
  );
  const panah = <div style={{textAlign: 'center', fontSize: 70, color: EMAS, lineHeight: 1.2}}>↓</div>;
  return (
    <AbsoluteFill>
      <LangitBintang atas="#14243A" bawah="#2A3A5C" />
      <PolaGeometris kuat={0.1} />
      <div style={{position: 'absolute', top: 210, left: 0, right: 0}}>
        <Muncul pada={s(0.1)} style={{textAlign: 'center'}}>
          <Pil isi="Susunan tiap bab" warna="#5B2C3E" besar={42} />
        </Muncul>
        <Muncul pada={s(0.6)} style={{marginTop: 40}}>
          {kotak('Ayat Al-Qur\'an', 'pembuka (hampir) setiap bab', HIJAU)}
        </Muncul>
        <Muncul pada={hadistPada}>
          {panah}
          {kotak('Hadist-hadist', 'yang menjelaskannya', '#7A3E3E')}
        </Muncul>
      </div>
    </AbsoluteFill>
  );
};

const AdeganSumber: React.FC<{bukhariPada: number; muslimPada: number}> = ({bukhariPada, muslimPada}) => (
  <AbsoluteFill>
    <LangitBintang atas="#2A1E14" bawah="#4A3422" />
    <PolaGeometris kuat={0.08} />
    <div style={{position: 'absolute', top: 230, left: 0, right: 0, textAlign: 'center'}}>
      <Muncul pada={s(0.1)}>
        <Pil isi="Sebagian besar hadistnya dari" warna="#5B2C3E" besar={42} />
      </Muncul>
      <div style={{marginTop: 50}}>
        <Muncul pada={bukhariPada}>
          <Buku judul="Bukhari" warna="#2F5D3A" lebar={640} tinggi={150} />
        </Muncul>
        <Muncul pada={muslimPada}>
          <Buku judul="Muslim" warna="#3E5C7A" lebar={640} tinggi={150} />
        </Muncul>
      </div>
    </div>
  </AbsoluteFill>
);

const Chip: React.FC<{isi: string; pada: number; warna: string}> = ({isi, pada, warna}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = spring({frame: f - pada, fps, config: {damping: 12}});
  return (
    <div
      style={{
        display: 'inline-block', margin: 12, padding: '16px 36px', borderRadius: 999, background: warna, color: KRIM,
        fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 50, opacity: Math.min(1, m), transform: `scale(${0.6 + 0.4 * m})`,
        boxShadow: '0 10px 26px #00000055',
      }}
    >
      {isi}
    </div>
  );
};

const AdeganTopik: React.FC<{hati: Array<[string, number]>; lanjut: Array<[string, number]>; lanjutPada: number}> = ({hati, lanjut, lanjutPada}) => (
  <AbsoluteFill>
    <LangitBintang atas="#1A2A22" bawah="#2F4A38" />
    <PolaGeometris kuat={0.1} />
    <div style={{position: 'absolute', top: 200, left: 50, right: 50, textAlign: 'center'}}>
      <Muncul pada={s(0.1)}>
        <Pil isi="Bab-bab awal: amalan hati" warna={HIJAU} besar={42} />
      </Muncul>
      <div style={{marginTop: 24}}>
        {hati.map(([isi, pada]) => (
          <Chip key={isi} isi={isi} pada={pada} warna="#2F5D3A" />
        ))}
      </div>
      <Muncul pada={lanjutPada} style={{marginTop: 40}}>
        <Pil isi="Lalu berlanjut ke" warna="#5B2C3E" besar={42} />
      </Muncul>
      <div style={{marginTop: 24}}>
        {lanjut.map(([isi, pada]) => (
          <Chip key={isi} isi={isi} pada={pada} warna="#7A3E3E" />
        ))}
      </div>
    </div>
  </AbsoluteFill>
);

const AdeganHarian: React.FC<{bukanPada: number}> = ({bukanPada}) => (
  <AbsoluteFill>
    <Pemandangan suasana="pagi">
      <SinarPagi />
    </Pemandangan>
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <KitabTerbuka x={540} y={1060} skala={1.3} />
    </svg>
    <div style={{position: 'absolute', top: 230, left: 0, right: 0, textAlign: 'center'}}>
      <Muncul pada={s(0.2)}>
        <div style={{display: 'inline-block', background: '#F7F0E1', borderRadius: 30, padding: '26px 56px', boxShadow: '0 20px 50px #00000055', border: '5px solid #F2C46D'}}>
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: COKLAT}}>DIRANCANG SEBAGAI</div>
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 90, color: HIJAU}}>teman harian</div>
        </div>
      </Muncul>
      <Muncul pada={bukanPada} style={{marginTop: 30}}>
        <Pil isi="bukan kitab fikih yang tebal" warna="#5B2C3E" besar={40} />
      </Muncul>
    </div>
  </AbsoluteFill>
);

const AdeganAkun: React.FC<{berbagiPada: number}> = ({berbagiPada}) => (
  <AbsoluteFill>
    <LangitBintang atas="#0E1430" bawah="#2A2350" />
    <PolaGeometris kuat={0.1} />
    <Kartu label="TENTANG VIDEO DI AKUN INI" top={330}>
      <Img
        src={staticFile(data.brand.logo)}
        style={{width: 170, height: 170, borderRadius: 85, objectFit: 'cover', border: '6px solid #E4E8F4', display: 'block', margin: '0 auto'}}
      />
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 52, color: '#3B2A1A', marginTop: 20, lineHeight: 1.25}}>
        Ringkasan pengajaran guru kami atas kitab ini
      </div>
      <Muncul pada={berbagiPada} style={{marginTop: 20}}>
        <Pil isi="sekadar berbagi ilmu 🤍" warna={HIJAU} besar={40} />
      </Muncul>
    </Kartu>
  </AbsoluteFill>
);

const KartuRahmat: React.FC = () => (
  <Kartu label="KATA PARA ULAMA" top={330}>
    <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 82, color: HIJAU, lineHeight: 1.2, marginTop: 10}}>Perbedaan adalah rahmat</div>
    <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 40, color: COKLAT, marginTop: 24}}>Yuk, terus belajar bersama 🤍</div>
  </Kartu>
);

/* ---------- komposisi ---------- */

type Babak = {dari: number; sampai: number; tunda?: number; isi: (t: Teks[], rel: (detik: number) => number) => React.ReactNode};

// Video 1: babak ditentukan dari indeks potongan narasi (lihat public/narasi/pengantar-01/waktu.json)
const BABAK_1: Babak[] = [
  {dari: 0, sampai: 5, isi: (t, rel) => <AdeganHook hook={ambil(1).hook} faktaPada={[rel(t[2].ucap_mulai), rel(t[3].ucap_mulai), rel(t[4].kata_mulai[1])]} />},
  {dari: 5, sampai: 7, isi: (t, rel) => <AdeganNama namaPada={rel(t[5].kata_mulai[2])} lengkapPada={rel(t[6].mulai)} />},
  {dari: 7, sampai: 9, isi: () => <Peta garisPada={-1} garis={false} tahun="Lahir 631 Hijriyah" />},
  {dari: 9, sampai: 11, isi: () => <AdeganKitab />},
  {dari: 11, sampai: 14, isi: (t, rel) => <AdeganDamaskus ilmuPada={rel(t[12].mulai)} belasanPada={rel(t[13].kata_mulai[3])} />},
  {dari: 14, sampai: 16, isi: (t, rel) => <AdeganAkhlak pada={[rel(t[14].kata_mulai[3]), rel(t[14].kata_mulai[4]), rel(t[15].kata_mulai[1])]} />},
  {
    dari: 16,
    sampai: 19,
    isi: (t, rel) => (
      <AdeganKarya pada={[rel(t[16].kata_mulai[2]), rel(t[17].kata_mulai[0]), rel(t[17].kata_mulai[3]), rel(t[17].kata_mulai[4]), rel(t[18].kata_mulai[5])]} />
    ),
  },
  {dari: 19, sampai: 20, isi: () => <AdeganWafat />},
  {dari: 20, sampai: 21, isi: (t, rel) => <AdeganPenutup berikutnya={ambil(1).berikutnya} followPada={rel(t[20].ucap_mulai + 2.6)} />},
];

// Video 2: babak dari public/narasi/pengantar-02/waktu.json
const BABAK_2: Babak[] = [
  {dari: 0, sampai: 2, isi: () => <AdeganHook2 hook={ambil(2).hook} />},
  {dari: 2, sampai: 4, isi: (t, rel) => <AdeganNiat hukumPada={rel(t[2].kata_mulai[6])} niatPada={rel(t[3].kata_mulai[2])} />},
  {dari: 4, sampai: 5, tunda: 1.2, isi: (t, rel) => <AdeganTaman artiPada={rel(t[4].kata_mulai[2])} />},
  {dari: 5, sampai: 7, isi: (t, rel) => <AdeganAngka jumlahPada={rel(t[6].kata_mulai[2])} />},
  {dari: 7, sampai: 9, isi: (t, rel) => <AdeganSusunan hadistPada={rel(t[8].mulai)} />},
  {dari: 9, sampai: 10, isi: (t, rel) => <AdeganSumber bukhariPada={rel(t[9].kata_mulai[5])} muslimPada={rel(t[9].kata_mulai[7])} />},
  {
    dari: 10,
    sampai: 14,
    isi: (t, rel) => (
      <AdeganTopik
        hati={[0, 1, 2, 3, 4, 6].map((k) => [t[11].kata[k].replace(/[,.]/g, ''), rel(t[11].kata_mulai[k])] as [string, number])}
        lanjutPada={rel(t[12].mulai)}
        lanjut={[
          ['adab', rel(t[12].kata_mulai[3])],
          ['zikir', rel(t[12].kata_mulai[4])],
          ['doa', rel(t[12].kata_mulai[5])],
          ['larangan', rel(t[13].kata_mulai[1])],
        ]}
      />
    ),
  },
  {dari: 14, sampai: 16, isi: (t, rel) => <AdeganHarian bukanPada={rel(t[15].mulai)} />},
  {dari: 16, sampai: 19, isi: (t, rel) => <AdeganAkun berbagiPada={rel(t[18].mulai)} />},
  {dari: 19, sampai: 21, isi: (t, rel) => <AdeganPenutup followPada={rel(t[20].ucap_selesai)} kartu={<KartuRahmat />} />},
];

const BABAK: Record<number, Babak[]> = {1: BABAK_1, 2: BABAK_2};

export const Pengantar: React.FC<PengantarProps> = ({nomor}) => {
  const v = ambil(nomor);
  const teks = teksDari(nomor);
  const akhir = teks[teks.length - 1].selesai;
  const babak = BABAK[nomor] ?? BABAK_1;
  const awal = (b: Babak) => teks[b.dari].mulai + (b.tunda ?? 0);
  return (
    <AbsoluteFill style={{background: '#140F0B'}}>
      {babak.map((b, i) => {
        const mulai = awal(b);
        const selesai = i + 1 < babak.length ? awal(babak[i + 1]) : akhir;
        const rel = (detik: number) => s(detik - mulai);
        return (
          <Sequence key={`b${i}`} from={s(mulai)} durationInFrames={s(selesai) - s(mulai)}>
            <Masuk>
              {b.isi(teks, rel)}
              <Badge isi={v.badge} />
            </Masuk>
          </Sequence>
        );
      })}
      {teks.map((t, i) => (
        <Sequence key={`t${i}`} from={s(t.mulai)} durationInFrames={s(t.selesai) - s(t.mulai)}>
          <Kalimat isi={t.isi} durasi={s(t.selesai) - s(t.mulai)} lamaUcap={t.lama_ucap} />
        </Sequence>
      ))}
      <Audio src={staticFile(v.rekaman)} />
      <Merek />
    </AbsoluteFill>
  );
};
