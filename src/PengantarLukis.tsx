import React from 'react';
import {AbsoluteFill, Audio, CalculateMetadataFunction, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import naskah from './data/pengantar/naskah.json';
import waktu from '../public/narasi/pengantar-asbab/waktu.json';
import brand from './data/brand.json';
import infoUlama from '../public/latar-ai/ulama/info.json';
import {ARABIC_FONT, loadFonts, SERIF_FONT} from './fonts-kisah';
import {Butiran, Cahaya, Lembar, Malam, Panggung, TokohUrutan, latarLukis} from './ilustrasi-lukis';
import {alfa, Buku, Ceklis, Kartu, KUTIPAN, Muncul, pecah, Penutup, Pil} from './PengantarAsbab';

loadFonts();

// Video pengantar seri Asbabun Nuzul, gaya "lukis" seperti video kisah:
// latar lukisan AI penuh + tokoh sprite, badge kiri atas, merek kanan atas, teks narasi di y=1250.
// Narasi & waktu sama dengan PengantarAsbab (gaya Safinah).
// Adab: Imam Al-Wahidi & gurunya hanya ilustrasi, wajah dalam bayangan tanpa detail.
// Latar kisah beliau memakai lukisan Naisabur (bukan Madinah); Madinah hanya untuk masa Nabi ﷺ.

const FPS = 30;
const s = (detik: number) => Math.round(detik * FPS);

const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const KARTU = '#F7F0E1';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';
const TUA = '#3B2A1A';
const ATAS = 290;

// 0 menulis (hadap kanan), 1 membaca (hadap kanan), 2 guru menjelaskan (hadap kiri),
// 3 mendengarkan (hadap kanan), 4 murid muda dengan kitab (hadap kanan)
const ULAMA: Lembar = {folder: 'ulama', info: infoUlama};

type Teks = {isi: string; kalimat: number; ucap_mulai: number; lama_ucap: number; mulai: number; selesai: number};
type Waktu = {durasi: number; kalimat: [number, number][]; teks: Teks[]};
type Naskah = {nomor: number; judul: string; rekaman: string; kalimat: string[]};

export type PengantarLukisProps = {nomor: number};
export const pengantarLukisDefaults: PengantarLukisProps = {nomor: 1};
const ambilNaskah = (n: number) => ((naskah.video as Naskah[]).find((v) => v.nomor === n) ?? naskah.video[0]) as Naskah;
const ambilWaktu = (n: number) => (waktu.video as unknown as Record<string, Waktu>)[String(n)] ?? (waktu.video as unknown as Record<string, Waktu>)['1'];
export const hitungDurasiPengantarLukis: CalculateMetadataFunction<PengantarLukisProps> = ({props}) => ({
  durationInFrames: s(ambilWaktu(props.nomor).durasi),
});

/* ---------- Hiasan: badge, merek, teks narasi ---------- */

const Badge: React.FC<{isi: string}> = ({isi}) => (
  <div
    style={{
      position: 'absolute', top: 164, left: 60, background: '#1F4D3A', color: KRIM, borderRadius: 999, padding: '10px 26px',
      fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 26, letterSpacing: 2,
    }}
  >
    {isi}
  </div>
);

const Merek: React.FC = () => (
  <div
    style={{
      position: 'absolute', top: 150, right: 56, display: 'flex', alignItems: 'center', gap: 14, fontFamily: SERIF_FONT, fontStyle: 'italic',
      fontSize: 34, color: '#FFFFFF', textShadow: '0 2px 6px #000000AA, 0 0 18px #00000066',
    }}
  >
    <Img src={staticFile(brand.logo)} style={{width: 60, height: 60, borderRadius: 30, objectFit: 'cover', border: '3px solid #FFFFFFAA'}} />
    {brand.nama}
  </div>
);

const Kalimat: React.FC<{isi: string; durasi: number; lamaUcap: number; tunda: number}> = ({isi, durasi, lamaUcap, tunda}) => {
  const f = useCurrentFrame();
  const kata = pecah(isi);
  const lamaMuncul = s(lamaUcap) * 0.9;
  const keluar = interpolate(f, [durasi - 6, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 1250, left: 100, right: 100, textAlign: 'center', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 56, lineHeight: 1.33, opacity: keluar}}>
      {kata.map((k, i) => {
        const t = tunda + (i / Math.max(1, kata.length)) * lamaMuncul;
        const nyala = interpolate(f, [t, t + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <span
            key={i}
            style={{
              display: 'inline-block', position: 'relative', top: Math.round((1 - nyala) * 8), marginRight: '0.25em',
              textShadow: `0 3px 18px rgba(0,0,0,${(0.85 * (0.18 + 0.82 * nyala)).toFixed(3)}), 0 1px 3px rgba(0,0,0,0.85)`,
            }}
          >
            {k.map((p, j) => (
              <span key={j} style={{color: alfa(p.emas ? EMAS : KRIM, 0.18 + 0.82 * nyala), ...(/[\uFDFA]/.test(p.teks) ? {fontFamily: ARABIC_FONT, fontSize: '1.2em', lineHeight: 1} : {})}}>
                {p.teks}
              </span>
            ))}
          </span>
        );
      })}
    </div>
  );
};

/* ---------- Latar & tokoh ---------- */

const Ulama: React.FC<{i: number; x: number; y?: number; skala?: number; tunda?: number; cermin?: boolean}> = ({i, x, y = 1240, skala = 0.6, tunda = 0, cermin}) => (
  <TokohUrutan urutan={[{g: {l: ULAMA, i}, mulai: 0}]} x={x} y={y} skala={skala} goyang={0.35} tunda={tunda} cermin={cermin} />
);

// Ruang kerja ulama di Naisabur: pelita berkedip, debu cahaya
const RuangUlama: React.FC<{durasi: number; redup?: boolean; children?: React.ReactNode; zoom?: [number, number]}> = ({durasi, redup, children, zoom = [1.0, 1.08]}) => {
  const f = useCurrentFrame();
  const kedip = 0.7 + 0.15 * Math.sin(f / 3.3) + 0.08 * Math.sin(f / 1.7);
  return (
    <Panggung latar="ruang-ulama" durasi={durasi} redup={redup} zoom={zoom} titik="45% 62%">
      <Cahaya x={455} y={555} r={120} warna="#FFC870" kuat={kedip} denyut={0} />
      <Cahaya x={1035} y={1020} r={130} warna="#FFC870" kuat={kedip} denyut={0} />
      {children}
      <Butiran jumlah={22} atas={200} bawah={1150} ukuran={4} />
    </Panggung>
  );
};

const Naisabur: React.FC<{durasi: number; redup?: boolean; senja?: boolean; children?: React.ReactNode}> = ({durasi, redup, senja, children}) => {
  const isi = (
    <Panggung latar="naisabur" durasi={durasi} redup={redup} zoom={[1.0, 1.08]} geser={[16, -16]} titik="50% 30%">
      <Cahaya x={930} y={200} r={360} warna="#FFD9A0" kuat={senja ? 0.35 : 0.55} />
      {children}
      <Butiran jumlah={18} atas={300} bawah={1150} ukuran={4} warna="#FFE7C0" />
    </Panggung>
  );
  return senja ? (
    <>
      <Malam kuat={0.62}>{isi}</Malam>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(120,60,90,0.25) 0%, rgba(20,10,30,0.15) 60%)'}} />
    </>
  ) : (
    isi
  );
};

const MasjidNaisabur: React.FC<{durasi: number; redup?: boolean; children?: React.ReactNode}> = ({durasi, redup, children}) => (
  <Panggung latar="masjid-naisabur" durasi={durasi} redup={redup} zoom={[1.0, 1.06]} geser={[-10, 10]}>
    <Cahaya x={260} y={420} r={300} warna="#FFE6B0" kuat={0.45} />
    {children}
    <Butiran jumlah={24} atas={250} bawah={1150} ukuran={4} />
  </Panggung>
);

/* ---------- Kartu ringkas (area atas, y 290..~800) ---------- */

const JudulAtas: React.FC<{bagian: number; judul: string; judulPada: number}> = ({bagian, judul, judulPada}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = (t: number) => spring({frame: f - t, fps, config: {damping: 15}});
  const naik = (t: number) => ({opacity: m(t), transform: `translateY(${(1 - m(t)) * 40}px)`});
  return (
    <div style={{position: 'absolute', top: ATAS + 20, left: 60, right: 60, textAlign: 'center', color: KRIM, textShadow: '0 4px 24px #000000CC'}}>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 112, color: EMAS, direction: 'rtl', lineHeight: 1.3, ...naik(0)}}>أَسْبَابُ النُّزُولِ</div>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30, letterSpacing: 3, marginTop: 6, ...naik(8)}}>PENGANTAR SERI · BAGIAN {bagian}</div>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 96, lineHeight: 1.15, marginTop: 20, ...naik(judulPada)}}>{judul}</div>
    </div>
  );
};

const KotakKecil: React.FC<{children: React.ReactNode; top?: number; pada?: number; lebar?: number}> = ({children, top = ATAS, pada = 4, lebar = 860}) => (
  <div style={{position: 'absolute', top, left: 0, right: 0, textAlign: 'center'}}>
    <Muncul pada={pada}>
      <div style={{display: 'inline-block', width: lebar, background: alfa(KARTU, 0.96), borderRadius: 26, padding: '24px 34px 28px', boxShadow: '0 20px 50px #00000066'}}>{children}</div>
    </Muncul>
  </div>
);

const Label: React.FC<{isi: string}> = ({isi}) => (
  <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 26, letterSpacing: 3, color: COKLAT, marginBottom: 10}}>{isi}</div>
);

/* ---------- Video 1 ---------- */

const V1Rujukan: React.FC<{durasi: number; karyaPada: number}> = ({durasi, karyaPada}) => (
  <>
    <RuangUlama durasi={durasi}>
      <Ulama i={0} x={250} />
    </RuangUlama>
    <KotakKecil>
      <Label isi="KITAB RUJUKAN SERI INI" />
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 72, color: HIJAU, direction: 'rtl', lineHeight: 1.4}}>أَسْبَابُ نُزُولِ الْقُرْآنِ</div>
      <Muncul pada={karyaPada} style={{marginTop: 10}}>
        <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 32, color: COKLAT}}>karya</div>
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 56, color: TUA}}>Imam Al-Wahidi</div>
      </Muncul>
    </KotakKecil>
  </>
);

const V1Nama: React.FC<{durasi: number}> = ({durasi}) => (
  <>
    <RuangUlama durasi={durasi} zoom={[1.06, 1.12]}>
      <Ulama i={1} x={300} />
    </RuangUlama>
    <KotakKecil>
      <Label isi="NAMA LENGKAP" />
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 62, color: HIJAU, direction: 'rtl', lineHeight: 1.5}}>أبو الحسن علي بن أحمد الواحدي</div>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 46, color: TUA}}>Abul Hasan Ali bin Ahmad</div>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 46, color: TUA}}>Al-Wahidi</div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 26, color: COKLAT, marginTop: 8}}>(ilustrasi, bukan gambar sebenarnya)</div>
    </KotakKecil>
  </>
);

const V1Naisabur: React.FC<{durasi: number; pusatPada: number}> = ({durasi, pusatPada}) => (
  <>
    <Naisabur durasi={durasi} />
    <div style={{position: 'absolute', top: ATAS + 10, left: 0, right: 0, textAlign: 'center', textShadow: '0 4px 20px #000000CC'}}>
      <Muncul pada={4}>
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 100, color: EMAS, direction: 'rtl'}}>نَيْسَابُور</div>
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 64, color: KRIM}}>Naisabur</div>
        <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 36, color: KRIM}}>negeri Khurasan</div>
      </Muncul>
      <Muncul pada={pusatPada} style={{marginTop: 20}}>
        <Pil isi="salah satu pusat ilmu" warna={HIJAU} besar={38} />
      </Muncul>
    </div>
  </>
);

const V1Guru: React.FC<{durasi: number; namaPada: number}> = ({durasi, namaPada}) => {
  const f = useCurrentFrame();
  const sorot = interpolate(f, [namaPada - 6, namaPada + 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      <MasjidNaisabur durasi={durasi}>
        <Cahaya x={830} y={1020} r={260} warna="#FFE2A8" kuat={0.5 * sorot} />
        <TokohUrutan urutan={[{g: {l: ULAMA, i: 2}, mulai: 0}]} x={760} y={1245} skala={0.56} bicara goyang={0.3} />
        <Ulama i={4} x={70} y={1250} skala={0.5} tunda={20} />
        <Ulama i={3} x={300} y={1245} skala={0.56} tunda={40} />
      </MasjidNaisabur>
      <KotakKecil pada={namaPada}>
        <Label isi="DI ANTARA GURU BELIAU" />
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 64, color: HIJAU, direction: 'rtl', lineHeight: 1.4}}>أبو إسحاق الثعلبي</div>
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 48, color: TUA}}>Abu Ishaq Ats-Tsa'labi</div>
        <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 30, color: COKLAT}}>ahli tafsir</div>
      </KotakKecil>
      <div style={{position: 'absolute', top: ATAS, left: 0, right: 0, textAlign: 'center', opacity: 1 - sorot}}>
        <Muncul pada={4}>
          <Pil isi="Berguru kepada banyak ulama" warna={HIJAU} besar={40} />
        </Muncul>
      </div>
    </>
  );
};

const V1Keahlian: React.FC<{durasi: number; pada: number[]}> = ({durasi, pada}) => (
  <>
    <RuangUlama durasi={durasi}>
      <Ulama i={1} x={250} />
    </RuangUlama>
    <div style={{position: 'absolute', top: ATAS, left: 120, right: 120}}>
      <Muncul pada={2} style={{textAlign: 'center', marginBottom: 6}}>
        <Pil isi="Dikenal menguasai" besar={38} />
      </Muncul>
      <Ceklis isi="Tafsir" pada={pada[0]} />
      <Ceklis isi="Bahasa Arab" pada={pada[1]} />
      <Ceklis isi="Sastra" pada={pada[2]} />
    </div>
  </>
);

const V1TigaTafsir: React.FC<{durasi: number; pada: number[]}> = ({durasi, pada}) => (
  <>
    <RuangUlama durasi={durasi}>
      <Ulama i={0} x={250} />
    </RuangUlama>
    <div style={{position: 'absolute', top: ATAS, left: 0, right: 0}}>
      <Muncul pada={2} style={{textAlign: 'center', marginBottom: 6}}>
        <Pil isi="Tiga kitab tafsir beliau" besar={38} />
      </Muncul>
      <Muncul pada={pada[0]} dari={-60}>
        <Buku judul="Al-Basith" sub="yang luas" warna="#3E5C7A" lebar={820} tinggi={140} besar={54} />
      </Muncul>
      <Muncul pada={pada[1]} dari={-60}>
        <Buku judul="Al-Wasith" sub="yang sedang" warna="#7A3E3E" lebar={660} tinggi={120} besar={48} />
      </Muncul>
      <Muncul pada={pada[2]} dari={-60}>
        <Buku judul="Al-Wajiz" sub="yang ringkas" warna="#4E6B3A" lebar={500} tinggi={104} besar={44} />
      </Muncul>
    </div>
  </>
);

const V1KitabKhusus: React.FC<{durasi: number; judulPada: number}> = ({durasi, judulPada}) => {
  const f = useCurrentFrame();
  const nyala = interpolate(f, [judulPada, judulPada + 20], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      <RuangUlama durasi={durasi} zoom={[1.04, 1.1]}>
        <Cahaya x={470} y={1080} r={260} warna="#FFE2A8" kuat={0.7 * nyala} />
        <Ulama i={0} x={250} />
      </RuangUlama>
      <div style={{position: 'absolute', top: ATAS, left: 0, right: 0, textAlign: 'center'}}>
        <Muncul pada={2}>
          <Pil isi="Kitab khusus: sebab turunnya ayat" warna={HIJAU} besar={36} />
        </Muncul>
        <Muncul pada={judulPada} dari={50} style={{marginTop: 24}}>
          <div
            style={{
              width: 520, height: 400, margin: '0 auto', background: HIJAU, borderRadius: 18, border: `6px solid ${EMAS}`, position: 'relative',
              boxShadow: `0 0 ${40 + 20 * Math.sin(f / 8)}px #F2C46DAA, 0 24px 50px #00000088`,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <div style={{position: 'absolute', inset: 20, border: `2px solid ${alfa(EMAS, 0.7)}`, borderRadius: 10}} />
            <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 80, color: EMAS, direction: 'rtl', lineHeight: 1.3}}>أسباب النزول</div>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 48, color: KRIM, marginTop: 10}}>Asbabun Nuzul</div>
            <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 30, color: '#F2E3C0', marginTop: 8}}>Imam Al-Wahidi</div>
          </div>
        </Muncul>
      </div>
    </>
  );
};

const V1Wafat: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const n = Math.round(interpolate(f, [s(0.8), s(2.2)], [400, 468], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <>
      <Naisabur durasi={durasi} senja />
      <KotakKecil lebar={640}>
        <Label isi="WAFAT" />
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 120, color: HIJAU, lineHeight: 1}}>{n} H</div>
        <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 30, color: COKLAT, marginTop: 6}}>± 1076 Masehi · di Naisabur</div>
        <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 30, color: COKLAT}}>rahimahullah</div>
      </KotakKecil>
    </>
  );
};

/* ---------- Video 2 ---------- */

const V2Arti: React.FC<{durasi: number; artiPada: number}> = ({durasi, artiPada}) => (
  <>
    <RuangUlama durasi={durasi}>
      <Ulama i={1} x={250} />
    </RuangUlama>
    <KotakKecil>
      <Label isi="ARTINYA" />
      <div style={{display: 'flex', justifyContent: 'center', gap: 40, direction: 'rtl'}}>
        {[
          ['أَسْبَابُ', 'sebab-sebab'],
          ['النُّزُولِ', 'turunnya (ayat)'],
        ].map(([a, b], i) => (
          <div key={a}>
            <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 96, color: HIJAU, lineHeight: 1.4}}>{a}</div>
            <Muncul pada={artiPada + i * 10}>
              <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 38, color: TUA, direction: 'ltr'}}>{b}</div>
            </Muncul>
          </div>
        ))}
      </div>
    </KotakKecil>
  </>
);

// Masa Nabi ﷺ: suasana Madinah (pasar), lalu wahyu turun sebagai cahaya
const V2Peristiwa: React.FC<{durasi: number; tanyaPada: number; ayatPada: number}> = ({durasi, tanyaPada, ayatPada}) => {
  const f = useCurrentFrame();
  const kotak = (judul: string, ket: string, warna: string) => (
    <div style={{width: 380, background: warna, borderRadius: 22, padding: '20px 12px', boxShadow: '0 14px 30px #00000066', textAlign: 'center'}}>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 44, color: KRIM}}>{judul}</div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 28, color: '#F2E3C0'}}>{ket}</div>
    </div>
  );
  return (
    <>
      {f < ayatPada ? latarLukis('lukis_pasar', ayatPada, false) : <Sequence from={ayatPada}>{latarLukis('lukis_wahyu_turun', durasi - ayatPada, false)}</Sequence>}
      <div style={{position: 'absolute', top: ATAS, left: 0, right: 0, textAlign: 'center'}}>
        <Muncul pada={2}>
          <Pil isi={<>Di masa Nabi <span style={{fontFamily: ARABIC_FONT, fontSize: '1.2em', lineHeight: 1}}>ﷺ</span></>} besar={38} />
        </Muncul>
        <div style={{display: 'flex', justifyContent: 'center', gap: 24, marginTop: 24}}>
          <Muncul pada={6}>{kotak('Peristiwa', 'sebuah kejadian', '#7A3E3E')}</Muncul>
          <Muncul pada={tanyaPada}>{kotak('Pertanyaan', 'yang diajukan', '#3E5C7A')}</Muncul>
        </div>
        <Muncul pada={ayatPada + 6}>
          <div style={{fontSize: 70, color: EMAS, lineHeight: 1.2, textShadow: '0 2px 10px #000'}}>↓</div>
          <Pil isi="Allah menurunkan ayat" warna={HIJAU} besar={46} />
        </Muncul>
      </div>
    </>
  );
};

const V2TidakSemua: React.FC<{durasi: number; banyakPada: number}> = ({durasi, banyakPada}) => {
  const f = useCurrentFrame();
  const punya = new Set([3, 10, 17, 22, 30, 37]);
  return (
    <>
      {latarLukis('lukis_wahyu_turun', durasi, true)}
      <KotakKecil>
        <Label isi="TIDAK SEMUA AYAT PUNYA SEBAB TURUN" />
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 10}}>
          {Array.from({length: 40}).map((_, i) => {
            const ada = punya.has(i);
            const nyala = ada ? interpolate(f, [banyakPada - 30, banyakPada - 15], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
            return (
              <div
                key={i}
                style={{
                  height: 46, borderRadius: 9, opacity: interpolate(f, [2 + i * 0.6, 8 + i * 0.6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
                  background: ada && nyala > 0 ? alfa('#D9A63E', 0.35 + 0.65 * nyala) : '#E6D8BC', boxShadow: ada && nyala > 0 ? `0 0 ${16 * nyala}px #F2C46D` : 'none',
                }}
              />
            );
          })}
        </div>
        <div style={{display: 'flex', justifyContent: 'center', gap: 30, marginTop: 18, fontFamily: SERIF_FONT, fontSize: 28, color: TUA}}>
          <span><span style={{display: 'inline-block', width: 24, height: 24, borderRadius: 6, background: '#D9A63E', verticalAlign: 'middle', marginRight: 8}} />ada sebab turun</span>
          <span><span style={{display: 'inline-block', width: 24, height: 24, borderRadius: 6, background: '#E6D8BC', verticalAlign: 'middle', marginRight: 8}} />tanpa peristiwa</span>
        </div>
        <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 22, color: COKLAT, marginTop: 8}}>(ilustrasi, bukan jumlah sebenarnya)</div>
      </KotakKecil>
    </>
  );
};

const V2Kutipan: React.FC<{durasi: number; bacaMulai: number; bacaSelesai: number}> = ({durasi, bacaMulai, bacaSelesai}) => {
  const f = useCurrentFrame();
  const kata = KUTIPAN.split(' ');
  return (
    <>
      <RuangUlama durasi={durasi}>
        <Ulama i={0} x={250} />
      </RuangUlama>
      <KotakKecil>
        <Label isi="DI MUQADDIMAH KITABNYA" />
        <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 56, direction: 'rtl', lineHeight: 1.75}}>
          {kata.map((w, i) => {
            const t = bacaMulai + ((bacaSelesai - bacaMulai) * i) / kata.length;
            return (
              <span key={i} style={{color: f >= t ? HIJAU : alfa(HIJAU, 0.3)}}>
                {w}{' '}
              </span>
            );
          })}
        </div>
        <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 28, color: COKLAT, marginTop: 8}}>— Imam Al-Wahidi</div>
      </KotakKecil>
    </>
  );
};

const V2Isi: React.FC<{durasi: number; sanadPada: number; suratPada: number}> = ({durasi, sanadPada, suratPada}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const surat = ['Al-Fatihah', 'Al-Baqarah', "Ali 'Imran", '…', 'An-Nas'];
  // rantai sanad: titik-titik cahaya yang bersambung
  const rantai = ['perawi', 'perawi', 'perawi', 'sahabat'];
  return (
    <>
      <RuangUlama durasi={durasi}>
        <Ulama i={1} x={250} />
      </RuangUlama>
      <KotakKecil>
        <Label isi="RIWAYAT LENGKAP DENGAN SANAD" />
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6}}>
          {rantai.map((r, i) => {
            const m = spring({frame: f - sanadPada - i * 6, fps, config: {damping: 13}});
            return (
              <React.Fragment key={i}>
                {i > 0 && <div style={{width: 46 * Math.min(1, m), height: 5, background: EMAS, borderRadius: 3}} />}
                <div style={{textAlign: 'center', opacity: Math.min(1, m), transform: `scale(${0.6 + 0.4 * m})`}}>
                  <div style={{width: 64, height: 64, borderRadius: 32, margin: '0 auto', background: i === 3 ? HIJAU : '#B89A6A', border: `5px solid ${EMAS}`}} />
                  <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 24, color: COKLAT, marginTop: 4}}>{r}</div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 26, letterSpacing: 3, color: COKLAT, marginTop: 20, opacity: interpolate(f, [suratPada, suratPada + 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          URUTAN SURAT DALAM MUSHAF
        </div>
        <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 10}}>
          {surat.map((x, i) => {
            const m = spring({frame: f - suratPada - 4 - i * 5, fps, config: {damping: 12}});
            return (
              <div key={x} style={{padding: '8px 20px', borderRadius: 999, background: x === '…' ? 'transparent' : HIJAU, color: x === '…' ? COKLAT : KRIM, fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30, opacity: Math.min(1, m), transform: `scale(${0.6 + 0.4 * m})`}}>
                {x}
              </div>
            );
          })}
        </div>
      </KotakKecil>
    </>
  );
};

const V2Terkenal: React.FC<{durasi: number; rujukPada: number}> = ({durasi, rujukPada}) => (
  <>
    <MasjidNaisabur durasi={durasi}>
      <Ulama i={1} x={110} y={1245} skala={0.52} />
      <Ulama i={4} x={430} y={1250} skala={0.5} tunda={25} />
      <Ulama i={0} x={700} y={1245} skala={0.52} tunda={50} />
    </MasjidNaisabur>
    <div style={{position: 'absolute', top: ATAS, left: 0, right: 0, textAlign: 'center'}}>
      <Muncul pada={2}>
        <Pil isi="Paling terkenal di bidangnya" besar={40} />
      </Muncul>
      <Muncul pada={6} dari={-40}>
        <Buku judul="Asbabun Nuzul" sub="Imam Al-Wahidi" warna={HIJAU} lebar={760} tinggi={150} besar={54} emas />
      </Muncul>
      <Muncul pada={rujukPada} style={{marginTop: 20}}>
        <Pil isi="banyak dirujuk ulama sesudahnya" warna={HIJAU} besar={36} />
      </Muncul>
    </div>
  </>
);

const V2Dicocokkan: React.FC<{durasi: number; shahihPada: number}> = ({durasi, shahihPada}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cap = spring({frame: f - shahihPada - 20, fps, config: {damping: 10}});
  return (
    <>
      <RuangUlama durasi={durasi} redup>
        <Ulama i={1} x={250} />
      </RuangUlama>
      <div style={{position: 'absolute', top: ATAS, left: 0, right: 0}}>
        <Muncul pada={2} style={{textAlign: 'center'}}>
          <Pil isi="Tidak semua riwayatnya shahih" besar={38} />
        </Muncul>
        <Muncul pada={6}>
          <Buku judul="Asbabun Nuzul" sub="Imam Al-Wahidi" warna={HIJAU} lebar={720} tinggi={130} besar={48} />
        </Muncul>
        <Muncul pada={shahihPada}>
          <div style={{textAlign: 'center', fontSize: 54, color: EMAS, lineHeight: 1.2, textShadow: '0 2px 10px #000'}}>⇅</div>
          <Buku judul="Shahih Asbabun Nuzul" sub="dicocokkan dulu" warna="#3E5C7A" lebar={720} tinggi={130} besar={46} emas />
        </Muncul>
      </div>
      {f >= shahihPada + 20 && (
        <div
          style={{
            position: 'absolute', top: ATAS + 380, left: 650, transform: `rotate(-12deg) scale(${cap})`, border: `6px solid ${EMAS}`, color: EMAS,
            borderRadius: 16, padding: '6px 24px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 40, letterSpacing: 3, background: '#0E1430CC',
          }}
        >
          ✓ DICEK
        </div>
      )}
    </>
  );
};

const V2Kemenag: React.FC<{durasi: number}> = ({durasi}) => (
  <>
    <RuangUlama durasi={durasi} redup>
      <Ulama i={1} x={250} />
    </RuangUlama>
    <KotakKecil>
      <Label isi="TERJEMAHAN AYAT" />
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 64, color: HIJAU, direction: 'rtl', lineHeight: 1.5}}>قَالَ اللهُ تَعَالَى</div>
      <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 32, color: COKLAT}}>"Allah berfirman, yang artinya…"</div>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 50, color: TUA, marginTop: 14}}>Terjemahan Kemenag RI</div>
    </KotakKecil>
  </>
);

const Akhir: React.FC<{durasi: number; followPada: number; judul: string; label: string; latar: 'ruang' | 'senja'}> = ({durasi, followPada, judul, label, latar}) => (
  <>
    {latar === 'ruang' ? (
      <RuangUlama durasi={durasi} redup>
        <Ulama i={0} x={250} />
      </RuangUlama>
    ) : (
      <Naisabur durasi={durasi} senja redup />
    )}
    <Penutup
      followPada={followPada}
      kartu={
        <Kartu label={label} top={ATAS + 20}>
          <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 84, color: HIJAU, direction: 'rtl'}}>أسباب النزول</div>
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 54, color: TUA, marginTop: 6}}>{judul}</div>
        </Kartu>
      }
    />
  </>
);

/* ---------- Komposisi ---------- */

type Alat = {durasi: number; kata: (i: number, potongan: string) => number};
type Babak = {dari: number; isi: (a: Alat) => React.ReactNode};

const BABAK: Record<number, Babak[]> = {
  1: [
    {
      dari: 0,
      isi: (a) => (
        <>
          <Naisabur durasi={a.durasi} />
          <JudulAtas bagian={1} judul="Siapa Penulisnya?" judulPada={a.kata(1, 'siapa')} />
        </>
      ),
    },
    {dari: 2, isi: (a) => <V1Rujukan durasi={a.durasi} karyaPada={a.kata(2, 'karya')} />},
    {dari: 3, isi: (a) => <V1Nama durasi={a.durasi} />},
    {dari: 4, isi: (a) => <V1Naisabur durasi={a.durasi} pusatPada={a.kata(4, 'salah satu')} />},
    {dari: 5, isi: (a) => <V1Guru durasi={a.durasi} namaPada={a.kata(5, 'di antaranya')} />},
    {dari: 6, isi: (a) => <V1Keahlian durasi={a.durasi} pada={[a.kata(6, 'tafsir'), a.kata(6, 'bahasa'), a.kata(6, 'sastra')]} />},
    {dari: 7, isi: (a) => <V1TigaTafsir durasi={a.durasi} pada={[a.kata(7, 'Al-Basith'), a.kata(7, 'Al-Wasith'), a.kata(7, 'Al-Wajiz')]} />},
    {dari: 8, isi: (a) => <V1KitabKhusus durasi={a.durasi} judulPada={a.kata(8, 'Asbabun') - 6} />},
    {dari: 9, isi: (a) => <V1Wafat durasi={a.durasi} />},
    {dari: 10, isi: (a) => <Akhir durasi={a.durasi} latar="senja" label="VIDEO BERIKUTNYA" judul="Mengenal Kitabnya" followPada={a.kata(11, 'Simpan')} />},
  ],
  2: [
    {
      dari: 0,
      isi: (a) => (
        <>
          <RuangUlama durasi={a.durasi}>
            <Ulama i={0} x={250} />
          </RuangUlama>
          <JudulAtas bagian={2} judul="Mengenal Kitabnya" judulPada={a.kata(1, 'mengenal')} />
        </>
      ),
    },
    {dari: 2, isi: (a) => <V2Arti durasi={a.durasi} artiPada={a.kata(2, 'sebab-sebab')} />},
    {dari: 3, isi: (a) => <V2Peristiwa durasi={a.durasi} tanyaPada={a.kata(3, 'pertanyaan')} ayatPada={a.kata(3, 'lalu')} />},
    {dari: 4, isi: (a) => <V2TidakSemua durasi={a.durasi} banyakPada={a.kata(4, 'Banyak')} />},
    {dari: 5, isi: (a) => <V2Kutipan durasi={a.durasi} bacaMulai={a.kata(6, 'Tidak')} bacaSelesai={a.kata(6, 'turunnya wahyu')} />},
    {dari: 7, isi: (a) => <V2Isi durasi={a.durasi} sanadPada={a.kata(7, 'lengkap')} suratPada={a.kata(7, 'disusun')} />},
    {dari: 8, isi: (a) => <V2Terkenal durasi={a.durasi} rujukPada={a.kata(8, 'dan banyak')} />},
    {dari: 9, isi: (a) => <V2Dicocokkan durasi={a.durasi} shahihPada={a.kata(10, 'kami cocokkan')} />},
    {dari: 11, isi: (a) => <V2Kemenag durasi={a.durasi} />},
    {dari: 12, isi: (a) => <Akhir durasi={a.durasi} latar="ruang" label="SERI ASBABUN NUZUL" judul="Satu kisah, setiap hari" followPada={a.kata(12, 'Simpan')} />},
  ],
};

const polos = (x: string) => x.replace(/[|*]/g, '').replace(/\s+/g, ' ');

const Masuk: React.FC<{children: React.ReactNode; durasi: number; akhir: boolean}> = ({children, durasi, akhir}) => {
  const f = useCurrentFrame();
  const o = Math.min(
    interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'}),
    akhir ? 1 : interpolate(f, [durasi - 8, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
  );
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

export const PengantarLukis: React.FC<PengantarLukisProps> = ({nomor}) => {
  const n = ambilNaskah(nomor);
  const w = ambilWaktu(nomor);
  const babak = BABAK[nomor] ?? BABAK[1];
  const detikKata = (i: number, potongan: string) => {
    const teks = polos(n.kalimat[i]);
    const idx = Math.max(0, teks.toLowerCase().indexOf(potongan.toLowerCase()));
    const [a, b] = w.kalimat[i];
    return a + ((b - a) * idx) / teks.length;
  };
  const awal = (b: Babak) => Math.max(0, w.kalimat[b.dari][0] - 0.25);
  return (
    <AbsoluteFill style={{background: '#140F0B'}}>
      {babak.map((b, i) => {
        const mulai = awal(b);
        const selesai = i + 1 < babak.length ? awal(babak[i + 1]) : w.durasi;
        const durasi = s(selesai) - s(mulai);
        const alat: Alat = {durasi, kata: (j, p) => s(detikKata(j, p) - mulai)};
        return (
          <Sequence key={`b${i}`} from={s(mulai)} durationInFrames={durasi}>
            <Masuk durasi={durasi} akhir={i + 1 === babak.length}>{b.isi(alat)}</Masuk>
          </Sequence>
        );
      })}
      {w.teks.map((t, i) => (
        <Sequence key={`t${i}`} from={s(t.mulai)} durationInFrames={s(t.selesai) - s(t.mulai)}>
          <Kalimat isi={t.isi} durasi={s(t.selesai) - s(t.mulai)} lamaUcap={t.lama_ucap} tunda={s(t.ucap_mulai - t.mulai)} />
        </Sequence>
      ))}
      <Badge isi={`PENGANTAR ASBABUN NUZUL · ${nomor}/2`} />
      <Merek />
      <Audio src={staticFile(n.rekaman)} />
    </AbsoluteFill>
  );
};
