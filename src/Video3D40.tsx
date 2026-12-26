import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {Debu, BerkasCahaya, Pendar} from './Detail3D';
import {Guci3D, Kantong3D, Keranjang3D, Koin3D, Lentera3D, NamaNur3D, SosokNur3D} from './Objek3D';
import {usePramuatPH} from './PolyHaven';
import KOIN_FISIKA from './koin-fisika.json';
import {HadistShorts} from './HadistShorts';
import {Manusia, Ruang3D, V3, ease, mix, mixV, sm} from './Dunia3D';
import {Adegan1, Adegan2, Burung, DuniaLuar, Interior, Kanvas, SapuL, STEP, buatJalur, gerak, lw} from './Uji3D';

// VIDEO 40 VERSI 3D — teks, kartu, label, dan suara diambil utuh dari HadistShorts (hadist.json, index 39).
// Yang diganti hanya latar: lapisan 3D di bawah. Pergantian gambar memakai sapuan cahaya emas tipis.

export const DURASI_3D_40 = 1826; // 60.86 detik

type Kam = {a: V3; b: V3; la: V3; lb: V3; fov?: number};
const kamera = (k: Kam, f: number, lama: number): {pos: V3; look: V3; fov: number} => {
  const t = ease(sm(f, 0, lama));
  return {pos: mixV(k.a, k.b, t), look: mixV(k.la, k.lb, t), fov: k.fov ?? 34};
};

/* ---------- ruang malam berisi dinar (pembuka, pelajaran, penutup) ---------- */
const IsiRuang: React.FC<{f: number; tokoh?: React.ReactNode}> = ({f, tokoh}) => (
  <>
    <color attach="background" args={['#1D130C']} />
    <hemisphereLight args={['#9A8268', '#4A3220', 1.2]} />
    <directionalLight position={[3, 5, 8]} intensity={0.8} color="#FFD9A0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-bias={-0.0004} />
    <Ruang3D f={f} />
    <Debu f={f} pusat={[0, 1.0, -1.3]} sebar={[4, 1.6, 1.4]} n={45} />
    <BerkasCahaya p={[2.2, 2.2, -1.5]} rot={[0, 0.3, 0.6]} w={1.6} h={5} opa={0.14} />
    <Guci3D p={[-2.1, 0, -0.6]} s={1.3} />
    <Keranjang3D p={[2.4, 0, -0.4]} isi={false} />
    <Lentera3D p={[1.55, 0, 1.3]} f={f} />
    {/* dinar di atas karpet dan kantong yang terbuka */}
    <Koin3D p={[0.05, 0.007, 0.45]} n={110} sebar={0.3} tumpuk={[12, 7, 16, 5, 9]} seed={2} fisika={KOIN_FISIKA} />
    <Kantong3D p={[0.42, 0.155, 0.2]} f={0} />
    {/* dinar yang disisihkan di meja rendah */}
    <Koin3D p={[-1.35, 0.318, -1.2]} n={30} sebar={0.15} tumpuk={[9, 6]} seed={5} />
    {tokoh}
  </>
);

const RuangKoin: React.FC<{k: Kam; lama: number}> = ({k, lama}) => {
  const f = useCurrentFrame();
  const c = kamera(k, f, lama);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <IsiRuang f={f} />
    </Kanvas>
  );
};

/* ---------- Yazid menyisihkan dinar untuk sedekah ---------- */
const YazidDinar: React.FC<{lama: number}> = ({lama}) => {
  const f = useCurrentFrame();
  const t = ease(sm(f, 0, lama));
  const x = -0.55, z = -0.45, r = 0.35;
  // kantong dipegang dua tangan di depan dada; menunduk melihat isinya, lalu menoleh ke arah pintu (hendak pergi)
  const kiri = lw(x, z, r, [0.1, 1.1, 0.27]);
  const kanan = lw(x, z, r, [-0.1, 1.1, 0.27]);
  const kantong = lw(x, z, r, [0, 1.07, 0.31]);
  const tunduk = 0.16 * (1 - ease(sm(f, 110, 140)));
  const toleh = -0.55 * ease(sm(f, 120, 150));
  return (
    <Kanvas pos={[mix(1.2, 0.9, t), 1.45, mix(4.4, 3.9, t)]} look={[mix(-0.4, -0.5, t), 1.2, -0.5]} fov={34}>
      <IsiRuang
        f={f}
        tokoh={
          <>
            <Manusia x={x} z={z} rotY={r} f={f} gamis="#7A5C42" jenggot tangan={{kanan, kiri}} tunduk={tunduk} toleh={toleh} />
            <Kantong3D p={kantong} f={f} />
          </>
        }
      />
    </Kanvas>
  );
};

/* ---------- Yazid dan Ma'n menghadap Rasulullah ﷺ (hanya cahaya, tanpa sosok) ---------- */
export const jY = buatJalur([[1.45, -3.4], [1.5, -7.0], [1.55, -10.4]]);
export const jMa = buatJalur([[2.55, -3.7], [2.5, -7.2], [2.45, -10.45]]);

const Mengadu: React.FC<{k: Kam; lama: number; mulai: number}> = ({k, lama, mulai}) => {
  const f = useCurrentFrame();
  const g = f + mulai; // waktu sejak adegan sabda dimulai
  const c = kamera(k, f, lama);
  const gY = gerak(g, 0, jY.len, 0.042);
  const gM = gerak(g, 6, jMa.len, 0.042);
  const pY = jY.at(gY.d);
  const pM = jMa.at(gM.d);
  const tunduk = 0.08 * ease(sm(g, 175, 205));
  const kiri = lw(pM.x, pM.z, pM.rot, [0.1, 1.1, 0.27]);
  const kanan = lw(pM.x, pM.z, pM.rot, [-0.1, 1.1, 0.27]);
  const kantong = lw(pM.x, pM.z, pM.rot, [0, 1.07, 0.31]);
  const nyala = 0.85 + 0.15 * ease(sm(g, 0, 90));
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <DuniaLuar tg={g + 400} kisah={false} lapang bayangLebar={12}>
        {/* cahaya lembut di pintu masjid */}
        {/* Rasulullah ﷺ: sosok cahaya tanpa wajah di depan pintu masjid */}
        <SosokNur3D p={[2, 0, -11.55]} f={g} kuat={nyala} />
        <NamaNur3D p={[2, 1.2, -11.55]} lebar={0.3} />
        <Pendar p={[2, 2.0, -12.2]} s={9} opa={0.22 * nyala} warna="#FFE7B0" />
        <BerkasCahaya p={[2, 1.6, -10.6]} rot={[-1.35, 0, 0]} w={2.2} h={4} opa={0.12 * nyala} />
        <Manusia x={pY.x} z={pY.z} rotY={pY.rot} f={g} fase={(Math.PI * gY.d) / STEP} jalan={gY.j} gamis="#7A5C42" jenggot tunduk={tunduk} />
        <Manusia x={pM.x} z={pM.z} rotY={pM.rot} f={g} fase={(Math.PI * gM.d) / STEP} jalan={gM.j} gamis="#3F7C7C" kain="#D8CDB8" sorban={false} tangan={{kanan, kiri}} tunduk={tunduk} />
        <Kantong3D p={kantong} f={g} />
      </DuniaLuar>
    </Kanvas>
  );
};

/* ---------- susunan gambar ---------- */
type Shot = {dari: number; sampai: number; isi: (lama: number) => React.ReactNode; redup?: boolean};
const SHOT: Shot[] = [
  // pembuka: dinar (dekat, lalu dari samping)
  {dari: 0, sampai: 148, isi: (l) => <RuangKoin lama={l} k={{a: [0.25, 0.62, 1.35], b: [0.12, 0.52, 1.05], la: [0.08, 0.06, 0.4], lb: [0.08, 0.05, 0.38]}} />},
  {dari: 148, sampai: 271, isi: (l) => <RuangKoin lama={l} k={{a: [-1.3, 0.62, 0.65], b: [-1.15, 0.6, 1.05], la: [0.1, 0.08, 0.35], lb: [0.12, 0.08, 0.35]}} />},
  {dari: 271, sampai: 460, isi: (l) => <YazidDinar lama={l} />},
  // 460–849: kisah di masjid (sama dengan uji v5), ditaruh terpisah di bawah
  {dari: 849, sampai: 1202, redup: true, isi: (l) => <Mengadu lama={l} mulai={0} k={{a: [2.0, 1.65, -1.2], b: [2.0, 1.95, 1.0], la: [2.0, 1.5, -11], lb: [2.0, 1.45, -11]}} />},
  {dari: 1202, sampai: 1296, redup: true, isi: (l) => <Mengadu lama={l} mulai={353} k={{a: [2.2, 1.7, -3.3], b: [2.05, 1.68, -3.8], la: [2.0, 1.6, -11.5], lb: [2.0, 1.6, -11.5]}} />},
  {dari: 1296, sampai: 1401, redup: true, isi: (l) => <Mengadu lama={l} mulai={447} k={{a: [8.6, 1.55, -7.0], b: [8.3, 1.55, -6.7], la: [1.8, 1.55, -11.0], lb: [1.9, 1.55, -11.0]}} />},
  // pelajaran
  {dari: 1401, sampai: 1476, redup: true, isi: (l) => <RuangKoin lama={l} k={{a: [0.05, 0.95, 1.95], b: [0.05, 0.85, 1.6], la: [0.05, 0.2, 0.3], lb: [0.05, 0.2, 0.3]}} />},
  {dari: 1476, sampai: 1567, redup: true, isi: (l) => <RuangKoin lama={l} k={{a: [-0.9, 0.75, 1.5], b: [-0.35, 0.75, 1.65], la: [0.05, 0.22, 0.3], lb: [0.1, 0.22, 0.3]}} />},
  {dari: 1567, sampai: 1651, redup: true, isi: (l) => <RuangKoin lama={l} k={{a: [1.25, 0.38, 1.35], b: [1.05, 0.36, 1.2], la: [0.1, 0.22, 0.3], lb: [0.1, 0.2, 0.3]}} />},
  // penutup
  {dari: 1651, sampai: DURASI_3D_40, redup: true, isi: (l) => <RuangKoin lama={l} k={{a: [0.05, 1.55, 1.9], b: [0.05, 1.45, 1.6], la: [0.05, 0.3, 0.3], lb: [0.05, 0.3, 0.3]}} />},
];

const Redup: React.FC = () => <AbsoluteFill style={{background: '#1A140F', opacity: 0.35}} />;

// blok kisah di masjid (frame 460–849), sama persis dengan uji v5
const KisahMasjid: React.FC = () => (
  <>
    <Sequence from={281} durationInFrames={120} layout="none">
      <AbsoluteFill>
        <Interior />
      </AbsoluteFill>
    </Sequence>
    <Sequence from={218} durationInFrames={90} layout="none">
      <SapuL a={70} b={84}>
        <AbsoluteFill>
          <Burung offset={218} />
        </AbsoluteFill>
      </SapuL>
    </Sequence>
    <Sequence from={90} durationInFrames={160} layout="none">
      <SapuL a={136} b={150}>
        <AbsoluteFill>
          <Adegan2 offset={90} />
        </AbsoluteFill>
      </SapuL>
    </Sequence>
    <Sequence from={0} durationInFrames={112} layout="none">
      <SapuL a={94} b={108}>
        <AbsoluteFill>
          <Adegan1 />
        </AbsoluteFill>
      </SapuL>
    </Sequence>
  </>
);

// tiap gambar mulai 8 frame sebelum batas (sudah siap di bawah), lalu yang lama disapu cahaya di sekitar batas
const AWAL = 8;
const SAPU = 14;
// tepat: gambar berikutnya baru ada tepat di batas (blok kisah), jadi sapuan dimulai di batas
const Lapis: React.FC<{dari: number; sampai: number; akhir: boolean; children: React.ReactNode; redup?: boolean; tepat?: boolean}> = ({dari, sampai, akhir, children, redup, tepat}) => {
  const mulai = Math.max(0, dari - AWAL);
  const g = tepat ? 0 : 4;
  const lama = sampai - mulai + (akhir ? 0 : SAPU - g);
  const isi = (
    <AbsoluteFill>
      {children}
      {redup && <Redup />}
    </AbsoluteFill>
  );
  return (
    <Sequence from={mulai} durationInFrames={lama} layout="none">
      {akhir ? isi : <SapuL a={sampai - mulai - g} b={sampai - mulai - g + SAPU}>{isi}</SapuL>}
    </Sequence>
  );
};

export const Latar3D40: React.FC = () => {
  // urutan digambar terbalik: gambar berikutnya di bawah, gambar sekarang di atas lalu tersapu
  const semua = [
    ...SHOT.slice(0, 3).map((s) => ({...s, key: `s${s.dari}`})),
    {dari: 460, sampai: 849, key: 'kisah', isi: () => <KisahMasjid />, redup: false},
    ...SHOT.slice(3).map((s) => ({...s, key: `s${s.dari}`})),
  ];
  return (
    <AbsoluteFill style={{background: '#1a100a'}}>
      <AbsoluteFill style={{filter: 'saturate(1.06) contrast(1.05)'}}>
        {[...semua].reverse().map((s, i) => {
          const akhir = i === 0;
          const mulai = Math.max(0, s.dari - AWAL);
          // blok kisah punya garis waktunya sendiri: mulai tepat di frame 460
          if (s.key === 'kisah')
            return (
              <Sequence key={s.key} from={s.dari} durationInFrames={s.sampai - s.dari + SAPU - 4} layout="none">
                <SapuL a={s.sampai - s.dari - 4} b={s.sampai - s.dari - 4 + SAPU}>
                  <AbsoluteFill>
                    <KisahMasjid />
                  </AbsoluteFill>
                </SapuL>
              </Sequence>
            );
          return (
            <Lapis key={s.key} dari={s.dari} sampai={s.sampai} akhir={akhir} redup={s.redup} tepat={s.sampai === 460}>
              {s.isi(s.sampai - mulai)}
            </Lapis>
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,214,150,0.10) 0%, rgba(255,255,255,0) 45%, rgba(40,20,0,0.10) 100%)', mixBlendMode: 'soft-light'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,8,0,0.4) 100%)'}} />
    </AbsoluteFill>
  );
};

export const Hadist3D40: React.FC = () => {
  const siap = usePramuatPH();
  if (!siap) return <AbsoluteFill style={{background: '#1a100a'}} />;
  return (
    <AbsoluteFill>
      <Latar3D40 />
      <HadistShorts index={39} tanpaLatar />
    </AbsoluteFill>
  );
};
