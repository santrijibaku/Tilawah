import React from 'react';
import {AbsoluteFill, Audio, CalculateMetadataFunction, staticFile, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import data from './hadist.json';
import {ARABIC_FONT, loadFonts, SERIF_FONT} from './fonts';
import {
  AlasGelap, Batu, Cahaya, H, HORIZON, Kambing, Kemah, Lentera, Langit, Matahari, PohonKurma, Rumah, Sumur, Suasana, Tanah, Tokoh, W,
} from './ilustrasi';

loadFonts();

// Video gaya "kisah": ilustrasi + teks muncul kata per kata.
// Seluruh naskah diambil dari src/hadist.json -> hadist[index].video

const FPS = 30;
const s = (detik: number) => Math.round(detik * FPS);

const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const KARTU = '#F7F0E1';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';

type Adegan = {
  jenis: string;
  mulai: number;
  selesai: number;
  badge?: string;
  latar?: string;
  label_kartu?: string;
  gelembung?: {mulai: number; selesai: number; isi: string; oleh: string; kecil?: boolean}[];
  cahaya_mulai?: number;
  follow_mulai?: number;
};
type Teks = {mulai: number; selesai: number; isi: string; lama_ucap?: number};
type Label = {mulai: number; selesai: number; isi: string; x: number; y: number; warna?: string; silang?: boolean};
type Video = {
  durasi: number;
  adegan: Adegan[];
  teks: Teks[];
  label: Label[];
  // Folder suara per kalimat (dibuat oleh scripts/narasi.py): public/<narasi>/<urutan>.wav
  narasi?: string;
  // ATAU satu rekaman suara utuh, misalnya "narasi/rekaman-hadist-1.m4a"
  rekaman?: string;
  // Musik latar pelan (opsional)
  musik?: string;
};
type Hadist = (typeof data.hadist)[number] & {
  video?: Video;
  sabda_arab?: string;
  sabda_arti?: string;
  sabda_sumber?: string;
  sabda_label_perawi?: string;
  sabda_penutup?: string;
  pelajaran?: string[];
};

export type HadistProps = {index: number};
export const hadistDefaults: HadistProps = {index: 0};

const ambil = (index: number): Hadist => (data.hadist[index] ?? data.hadist[0]) as Hadist;

export const hitungDurasi: CalculateMetadataFunction<HadistProps> = ({props}) => {
  const v = ambil(props.index).video;
  return {durationInFrames: s(v?.durasi ?? 30)};
};

/* ---------- Teks kata per kata ---------- */

type Potong = {teks: string; emas: boolean};
const pecah = (isi: string) => {
  // Setiap kata (dipisah spasi) bisa berisi bagian emas: "*kata emas*" -> warna emas.
  // Tanda baca tetap menempel pada kata, tanpa spasi tambahan.
  const kata: Potong[][] = [];
  let emas = false;
  for (const token of isi.split(/\s+/).filter(Boolean)) {
    const potong: Potong[] = [];
    for (const bagian of token.split(/(\*)/)) {
      if (bagian === '*') emas = !emas;
      else if (bagian) potong.push({teks: bagian, emas});
    }
    if (potong.length) kata.push(potong);
  }
  return kata;
};

const Kalimat: React.FC<{isi: string; durasi: number; lamaUcap?: number}> = ({isi, durasi, lamaUcap}) => {
  const f = useCurrentFrame();
  const kata = pecah(isi);
  // Ikuti kecepatan ucapan narator bila diketahui
  const lamaMuncul = lamaUcap !== undefined ? s(lamaUcap) * 0.9 : Math.min(durasi * 0.65, kata.length * 7);
  const keluar = interpolate(f, [durasi - 8, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div
      style={{
        position: 'absolute',
        top: 1290,
        left: 110,
        right: 110,
        textAlign: 'center',
        fontFamily: SERIF_FONT,
        fontWeight: 700,
        fontSize: 58,
        lineHeight: 1.35,
        opacity: keluar,
      }}
    >
      {kata.map((k, i) => {
        const t = (i / Math.max(1, kata.length)) * lamaMuncul;
        const nyala = interpolate(f, [t, t + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <span
            key={i}
            style={{
              opacity: 0.18 + 0.82 * nyala,
              display: 'inline-block',
              transform: `translateY(${(1 - nyala) * 8}px)`,
              marginRight: '0.25em',
            }}
          >
            {k.map((p, j) => (
              <span key={j} style={{color: p.emas ? EMAS : KRIM}}>
                {p.teks}
              </span>
            ))}
          </span>
        );
      })}
    </div>
  );
};

/* ---------- Label kecil (pil) ---------- */

const Pil: React.FC<{isi: string; durasi: number; x: number; y: number; warna?: string; silang?: boolean; kecil?: boolean}> = ({
  isi, durasi, x, y, warna, silang, kecil,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f, fps, config: {damping: 12, stiffness: 160}});
  const keluar = interpolate(f, [durasi - 8, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const latar = silang ? '#6B2430' : warna === 'emas' ? '#3A2A14' : '#1E2440';
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${pop})`,
        opacity: keluar,
        background: latar,
        color: warna === 'emas' ? EMAS : KRIM,
        border: `3px solid ${warna === 'emas' ? EMAS : '#ffffff40'}`,
        borderRadius: 999,
        padding: kecil ? '8px 26px' : '12px 34px',
        fontFamily: SERIF_FONT,
        fontWeight: 700,
        fontSize: kecil ? 30 : 38,
        whiteSpace: 'nowrap',
        boxShadow: '0 8px 24px #00000040',
      }}
    >
      {silang ? '✗ ' : ''}
      {isi}
    </div>
  );
};

/* ---------- Gelembung ucapan ---------- */

const Gelembung: React.FC<{isi: string; durasi: number; x: number; y: number; ekorKe: 'kiri' | 'kanan'; kecil?: boolean}> = ({
  isi, durasi, x, y, ekorKe, kecil,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f, fps, config: {damping: 13}});
  const keluar = interpolate(f, [durasi - 8, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -100%) scale(${pop})`, opacity: keluar}}>
      <div
        style={{
          background: kecil ? '#5E5A6E' : KARTU,
          color: kecil ? KRIM : '#2E2418',
          border: kecil ? 'none' : `4px solid ${HIJAU}`,
          borderRadius: kecil ? 999 : 26,
          padding: kecil ? '8px 24px' : '22px 34px',
          fontFamily: SERIF_FONT,
          fontWeight: 700,
          fontSize: kecil ? 30 : 42,
          whiteSpace: 'nowrap',
          boxShadow: '0 10px 30px #00000035',
        }}
      >
        {isi}
      </div>
      {!kecil && (
        <div
          style={{
            position: 'absolute',
            bottom: -26,
            [ekorKe === 'kiri' ? 'left' : 'right']: 120,
            width: 0,
            height: 0,
            borderLeft: '18px solid transparent',
            borderRight: '18px solid transparent',
            borderTop: `28px solid ${HIJAU}`,
          }}
        />
      )}
    </div>
  );
};

/* ---------- Pemandangan (SVG) ---------- */

const Kamera: React.FC<{durasi: number; children: React.ReactNode; dari?: number; ke?: number}> = ({durasi, children, dari = 1, ke = 1.07}) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, durasi], [dari, ke], {easing: Easing.inOut(Easing.quad)});
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute'}}>
      <g transform={`translate(540 900) scale(${z}) translate(-540 -900)`}>{children}</g>
    </svg>
  );
};

const PemandanganPembuka: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi} dari={1.12} ke={1}>
    <Langit suasana="senja" />
    <Matahari />
    <Tanah suasana="senja" />
    <PohonKurma x={160} tinggi={420} />
    <PohonKurma x={930} tinggi={340} skala={-1} />
    <Rumah x={330} w={170} h={230} warna="#C08E55" />
    <Rumah x={560} w={200} h={280} warna="#B98449" />
    <Tokoh x={540} warna="#3F6A6A" kainKepala="#D8CDB8" menunduk tinggi={300} />
    <Kambing x={820} y={1150} balik />
    <AlasGelap />
  </Kamera>
);

const PemandanganJalan: React.FC<{
  durasi: number;
  cahayaMulai?: number;
  suasana?: Suasana;
  redup?: boolean;
  tokoh?: 'dua' | 'satu' | 'batu' | 'tidak';
}> = ({durasi, cahayaMulai, suasana = 'siang', redup, tokoh = 'dua'}) => (
  <Kamera durasi={durasi}>
    <Langit suasana={suasana} />
    <Tanah suasana={suasana} />
    <Rumah x={40} w={200} h={300} />
    <Rumah x={270} w={160} h={220} warna="#B8905C" />
    <Rumah x={790} w={240} h={330} warna="#BE9662" />
    <PohonKurma x={700} tinggi={460} />
    {(tokoh === 'dua' || tokoh === 'tidak') && <Sumur x={560} />}
    <Kambing x={140} y={1150} />
    <Kambing x={940} y={1140} balik />
    {tokoh === 'dua' && (
      <>
        {/* laki-laki Anshar yang menegur */}
        <Tokoh x={360} warna="#5C4434" kainKepala="#EDE3D0" gerak="tegur" tinggi={350} />
        {/* saudaranya yang pemalu, sedikit menunduk */}
        <Tokoh x={780} warna="#3F6A6A" kainKepala="#D8CDB8" menunduk balik tinggi={320} />
      </>
    )}
    {tokoh === 'satu' && <Tokoh x={500} warna="#3F6A6A" kainKepala="#D8CDB8" menunduk tinggi={330} />}
    {tokoh === 'batu' && (
      <>
        <Tokoh x={400} warna="#5C4434" kainKepala="#EDE3D0" menunduk gerak="angkat" tinggi={340} />
        <Batu dariX={520} keX={980} mulai={25} lama={Math.min(90, durasi * 0.5)} />
      </>
    )}
    {cahayaMulai !== undefined && <Cahaya mulai={cahayaMulai} />}
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.45} />}
    <AlasGelap />
  </Kamera>
);

const PemandanganKemah: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1} ke={1.08}>
    <Langit suasana="senja" />
    <Matahari />
    <Tanah suasana="senja" />
    <PohonKurma x={150} tinggi={430} />
    <PohonKurma x={950} tinggi={360} skala={-1} />
    <Kemah x={540} />
    <Kambing x={860} y={1150} balik />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.35} />}
    <AlasGelap />
  </Kamera>
);

const PemandanganRumahMalam: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1}>
    <Langit suasana="malam" />
    <Tanah suasana="malam" />
    <Rumah x={40} w={180} h={250} warna="#3E3448" />
    <Rumah x={330} w={420} h={430} warna="#5A4A5E" />
    <Rumah x={860} w={200} h={290} warna="#3E3448" />
    <Lentera x={300} y={HORIZON - 260} />
    <PohonKurma x={800} tinggi={380} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0E0B14" opacity={0.3} />}
    <AlasGelap />
  </Kamera>
);

const Latar: React.FC<{latar?: string; durasi: number; redup?: boolean}> = ({latar, durasi, redup}) => {
  switch (latar) {
    case 'senja':
      return <PemandanganPembuka durasi={durasi} />;
    case 'kemah':
      return <PemandanganKemah durasi={durasi} redup={redup} />;
    case 'rumah':
      return <PemandanganRumahMalam durasi={durasi} redup={redup} />;
    case 'jalan_kosong':
      return <PemandanganJalan durasi={durasi} tokoh="tidak" redup={redup} />;
    default:
      return <PemandanganJalan durasi={durasi} cahayaMulai={-60} redup={redup} />;
  }
};

const PemandanganMalam: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi} ke={1.04}>
    <Langit suasana="malam" />
    <Tanah suasana="malam" />
    <Rumah x={60} w={220} h={300} warna="#4A3F55" />
    <Rumah x={800} w={220} h={340} warna="#463B52" />
    <PohonKurma x={620} tinggi={420} />
    <AlasGelap />
  </Kamera>
);

/* ---------- Kartu ---------- */

// Teks Arab panjang diperkecil supaya kartu tetap muat
const ukuranArab = (panjang: number) => (panjang <= 45 ? 92 : panjang <= 90 ? 74 : panjang <= 140 ? 60 : 52);

const munculKartu = (f: number, fps: number) => spring({frame: f - 4, fps, config: {damping: 16}});

const Kartu: React.FC<{label: string; children: React.ReactNode; top?: number}> = ({label, children, top = 200}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = munculKartu(f, fps);
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: 80,
        right: 80,
        background: KARTU,
        borderRadius: 28,
        padding: '34px 44px 44px',
        boxShadow: '0 24px 60px #00000055',
        opacity: m,
        transform: `translateY(${(1 - m) * 60}px)`,
        textAlign: 'center',
      }}
    >
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: COKLAT, marginBottom: 18}}>
        {label}
      </div>
      {children}
    </div>
  );
};

const Ceklis: React.FC<{isi: string; muncul: number}> = ({isi, muncul}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = spring({frame: f - muncul, fps, config: {damping: 14}});
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 22,
        background: '#F6E3B8',
        borderRadius: 16,
        padding: '18px 24px',
        marginTop: 16,
        opacity: m,
        transform: `translateX(${(1 - m) * -40}px)`,
        textAlign: 'left',
      }}
    >
      <div
        style={{
          width: 48, height: 48, borderRadius: 24, background: '#D9A63E', color: 'white', fontSize: 30,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontFamily: 'sans-serif',
        }}
      >
        ✓
      </div>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 40, color: '#4A3420'}}>{isi}</div>
    </div>
  );
};

/* ---------- Hiasan atas: badge & merek ---------- */

const Badge: React.FC<{isi: string}> = ({isi}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <div
      style={{
        position: 'absolute', top: 70, left: 60, opacity: o,
        background: isi === isi.toUpperCase() ? '#5B2C3E' : '#1C1A22', color: KRIM,
        borderRadius: 999, padding: '10px 26px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 28,
        letterSpacing: isi === isi.toUpperCase() ? 2 : 0.5,
      }}
    >
      {isi}
    </div>
  );
};

const Merek: React.FC = () => (
  <div
    style={{
      position: 'absolute', top: 58, right: 64, fontFamily: SERIF_FONT, fontStyle: 'italic',
      fontSize: 44, color: '#FFFFFFCC', textShadow: '0 2px 10px #00000055',
    }}
  >
    {data.brand.nama}
  </div>
);

const Masuk: React.FC<{children: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

/* ---------- Isi tiap adegan ---------- */

const IsiAdegan: React.FC<{a: Adegan; h: Hadist}> = ({a, h}) => {
  const durasi = s(a.selesai - a.mulai);
  const rel = (detik: number) => s(detik - a.mulai);
  const {fps} = useVideoConfig();
  const f = useCurrentFrame();

  switch (a.jenis) {
    case 'pembuka':
      return a.latar === 'rumah' ? <PemandanganRumahMalam durasi={durasi} /> : <PemandanganPembuka durasi={durasi} />;

    case 'renung':
      return <PemandanganJalan durasi={durasi} tokoh="satu" />;

    case 'batu':
      return <PemandanganJalan durasi={durasi} tokoh="batu" />;

    case 'jalan':
      return (
        <>
          <PemandanganJalan durasi={durasi} cahayaMulai={a.cahaya_mulai !== undefined ? rel(a.cahaya_mulai) : undefined} />
          {a.gelembung?.map((g, i) => (
            <Sequence key={i} from={rel(g.mulai)} durationInFrames={s(g.selesai - g.mulai)} layout="none">
              <Gelembung
                isi={g.isi}
                durasi={s(g.selesai - g.mulai)}
                x={g.oleh === 'kiri' ? 400 : 800}
                y={g.oleh === 'kiri' ? 760 : 850}
                ekorKe="kiri"
                kecil={g.kecil}
              />
            </Sequence>
          ))}
        </>
      );

    case 'sabda':
      return (
        <>
          <Latar latar={a.latar} durasi={durasi} redup />
          <Kartu label={a.label_kartu ?? 'SABDA'} top={190}>
            <div
              style={{
                fontFamily: ARABIC_FONT, fontWeight: 700, color: HIJAU, direction: 'rtl', lineHeight: 1.7,
                fontSize: ukuranArab((h.sabda_arab ?? '').length),
              }}
            >
              {h.sabda_arab}
            </div>
            <div
              style={{
                fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: (h.sabda_arti ?? '').length > 110 ? 30 : 34, color: COKLAT, marginTop: 8,
                opacity: interpolate(f, [s(3), s(3.6)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              }}
            >
              {h.sabda_arti}
            </div>
            <div style={{fontFamily: SERIF_FONT, fontSize: 28, color: '#9C8466', marginTop: 14}}>
              {h.sabda_sumber ?? h.sumber} · {h.sabda_label_perawi ?? `dari ${h.perawi}`}
            </div>
          </Kartu>
        </>
      );

    case 'pelajaran':
      return (
        <>
          <PemandanganMalam durasi={durasi} />
          <Kartu label={a.label_kartu ?? 'PELAJARAN'} top={230}>
            {(h.pelajaran ?? []).map((p, i) => (
              <Ceklis key={i} isi={p} muncul={Math.round(durasi * (0.08 + i * 0.25))} />
            ))}
          </Kartu>
        </>
      );

    case 'penutup': {
      const followMulai = a.follow_mulai !== undefined ? rel(a.follow_mulai) : durasi;
      const pop = spring({frame: f - followMulai, fps, config: {damping: 13}});
      const redup = interpolate(f, [followMulai, followMulai + 12], [1, 0.25], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
      return (
        <>
          <PemandanganMalam durasi={durasi} />
          <AbsoluteFill style={{opacity: redup}}>
            <Kartu label={`RIYADUS SHALIHIN · BAB ADAB · NO. ${h.nomor}`} top={230}>
              <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 80, color: HIJAU, direction: 'rtl'}}>رياض الصالحين</div>
              {h.sabda_penutup && (
                <div style={{fontFamily: ARABIC_FONT, fontSize: 56, color: HIJAU, direction: 'rtl', marginTop: 6}}>{h.sabda_penutup}</div>
              )}
              <div style={{fontFamily: SERIF_FONT, fontSize: 32, color: COKLAT, marginTop: 18}}>Diriwayatkan oleh</div>
              <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 40, color: '#3B2A1A', marginTop: 6}}>{h.perawi}</div>
              <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 30, color: '#9C8466', marginTop: 6}}>{h.sumber}</div>
              <div
                style={{
                  display: 'inline-block', marginTop: 26, background: HIJAU, color: KRIM, borderRadius: 999,
                  padding: '10px 30px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30,
                }}
              >
                ★ Simpan hadist ini
              </div>
            </Kartu>
          </AbsoluteFill>
          {f >= followMulai && (
            <div
              style={{
                position: 'absolute', left: '50%', top: 640, width: 560, background: 'white', borderRadius: 34,
                padding: '50px 40px', textAlign: 'center', boxShadow: '0 30px 80px #00000080',
                transform: `translateX(-50%) scale(${pop})`,
              }}
            >
              <div
                style={{
                  width: 190, height: 190, borderRadius: 95, background: HIJAU, margin: '0 auto',
                  border: `10px solid #DDE8DC`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: ARABIC_FONT, fontSize: 110, color: KRIM, direction: 'rtl',
                }}
              >
                تلاوة
              </div>
              <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 56, color: '#2A2A2A', marginTop: 22}}>{data.brand.nama}</div>
              <div
                style={{
                  display: 'inline-block', marginTop: 14, background: HIJAU, color: 'white', borderRadius: 999,
                  padding: '8px 30px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 32,
                }}
              >
                follow
              </div>
              <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: HIJAU, marginTop: 18}}>
                {data.brand.ajakan}
              </div>
            </div>
          )}
        </>
      );
    }
    default:
      return null;
  }
};

/* ---------- Komposisi utama ---------- */

export const HadistShorts: React.FC<HadistProps> = ({index}) => {
  const h = ambil(index);
  const v = h.video;
  if (!v) {
    return (
      <AbsoluteFill style={{background: '#1A140F', color: KRIM, justifyContent: 'center', alignItems: 'center', padding: 80, textAlign: 'center'}}>
        <div style={{fontFamily: SERIF_FONT, fontSize: 48}}>
          Hadist no. {h.nomor} belum punya naskah video.
          <br />
          Pakai komposisi "HadistSederhana" untuk hadist ini.
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{background: '#140F0B'}}>
      {v.adegan.map((a, i) => (
        <Sequence key={`a${i}`} from={s(a.mulai)} durationInFrames={s(a.selesai - a.mulai)}>
          <Masuk>
            <IsiAdegan a={a} h={h} />
            {a.badge && <Badge isi={a.badge} />}
          </Masuk>
        </Sequence>
      ))}
      {v.label.map((l, i) => (
        <Sequence key={`l${i}`} from={s(l.mulai)} durationInFrames={s(l.selesai - l.mulai)}>
          <Pil isi={l.isi} durasi={s(l.selesai - l.mulai)} x={l.x} y={l.y} warna={l.warna} silang={l.silang} />
        </Sequence>
      ))}
      {v.teks.map((t, i) => (
        <Sequence key={`t${i}`} from={s(t.mulai)} durationInFrames={s(t.selesai - t.mulai)}>
          <Kalimat isi={t.isi} durasi={s(t.selesai - t.mulai)} lamaUcap={t.lama_ucap} />
          {v.narasi && <Audio src={staticFile(`${v.narasi}/${i}.wav`)} />}
        </Sequence>
      ))}
      {v.rekaman && <Audio src={staticFile(v.rekaman)} />}
      {v.musik && <Audio src={staticFile(v.musik)} volume={0.12} />}
      <Merek />
    </AbsoluteFill>
  );
};
