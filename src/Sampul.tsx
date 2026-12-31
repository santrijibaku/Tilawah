import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import data from './hadist.json';
import {latarIso} from './adeganIso';
import {ARABIC_FONT, SERIF_FONT, TEXT_FONT, loadFonts} from './fonts';

loadFonts();

// Sampul (cover) seri Riyadus Shalihin: gambar diam yang tampil 0,5 detik di depan video
// dan dipakai sebagai thumbnail. Latar = adegan pembuka (isometris) tanpa teks video.
const EMAS = '#F2C46D', KREM = '#FBF3E2', GELAP = '#1E140C';

// judul kisah + inti cerita per video (nomor video), diambil dari isi hadist & pelajarannya
const INTI: Record<number, [string, string]> = {
  48: ['Istighfar 70 Kali Sehari', 'Manusia paling *bertakwa* pun beristighfar setiap hari'],
  49: ['Bertaubatlah, Wahai Manusia', 'Rasulullah ﷺ bertaubat *100 kali* sehari'],
  50: ['Musafir dan Untanya yang Hilang', 'Allah lebih *gembira* dengan taubat hamba-Nya'],
  51: ['Taubat Siang dan Malam', 'Kesempatan taubat terbuka *setiap waktu*'],
  52: ['Sebelum Matahari Terbit dari Barat', 'Selama itu, *taubat masih diterima*'],
  53: ['Sebelum Nyawa di Tenggorokan', 'Taubat diterima *sebelum ajal* datang'],
  54: ['Pintu Taubat di Arah Barat', 'Seseorang akan *bersama* yang dicintainya'],
  55: ['Pembunuh 100 Orang yang Bertaubat', 'Tak ada dosa yang *terlalu besar* untuk ditaubati'],
  56: ["Kejujuran Ka'b bin Malik", '*Jujur* menyelamatkannya, sabar mengantar taubatnya'],
  57: ['Taubat Wanita dari Juhainah', 'Taubat yang *jujur* sangat besar nilainya'],
  58: ['Satu Lembah Emas', 'Manusia *tak pernah puas*, obatnya taubat'],
  59: ['Dua Orang Masuk Surga', 'Islam *menghapus* dosa sebelumnya'],
  60: ['Bersuci Separuh Iman', 'Amalan ringan, *nilainya besar*'],
  61: ['Pemberian Terbaik', 'Tak ada pemberian *lebih luas* dari sabar'],
  62: ['Urusan Orang Beriman', 'Senang *bersyukur*, susah *bersabar*'],
  63: ['Fathimah dan Sakit Rasulullah ﷺ', 'Sedih saat kehilangan itu *wajar*'],
  64: ['Air Mata Rahmat', 'Semua *milik Allah*, kembali kepada-Nya'],
  65: ['Pemuda dan Raja', 'Kesembuhan hanya dari *Allah*'],
  66: ['Pemuda dan Raja', 'Allah *melindungi* hamba-Nya'],
  67: ['Pemuda dan Raja', 'Sabar di atas *kebenaran*'],
};

type H = {nomor: number; nomor_kitab: number; bab_singkat?: string; video: {adegan: {jenis: string; latar?: string; latar_per_kalimat?: string[]; kalimat?: string[]; badge?: string}[]; teks: {isi: string}[]}};

const Sorot: React.FC<{isi: string}> = ({isi}) => (
  <>{isi.split(/(\*[^*]+\*)/).map((p, i) => p.startsWith('*') ? <span key={i} style={{color: EMAS}}>{p.slice(1, -1)}</span> : <span key={i}>{p}</span>)}</>
);

const SorotPutih: React.FC<{isi: string}> = ({isi}) => (
  <>{isi.split(/(\*[^*]+\*)/).map((p, i) => p.startsWith('*') ? <span key={i} style={{color: EMAS, fontWeight: 700}}>{p.slice(1, -1)}</span> : <span key={i}>{p}</span>)}</>
);

export const Sampul: React.FC<{index: number; latar?: string; judul?: string; bingkai?: number}> = ({index, latar, judul, bingkai = 40}) => {
  const h = (data as {hadist: H[]}).hadist[index];
  const a0 = h.video.adegan[0];
  const lt = (latar ?? a0.latar_per_kalimat?.[0] ?? a0.latar ?? 'iso_nur').split('@')[0];
  const isi = judul ?? h.video.teks[0].isi;
  const inti = judul ? undefined : INTI[h.nomor];
  const badge = a0.badge ?? 'HADIST HARI INI';
  const bagian = badge.match(/\((\d\/\d)\)/)?.[1];
  const jenis = badge.replace(/\s*\(\d\/\d\)/, '');
  const seri = [jenis, `NO. ${h.nomor_kitab}`, ...(bagian ? [`BAGIAN ${bagian}`] : [])].join('  ·  ');
  return (
    <AbsoluteFill style={{backgroundColor: GELAP}}>
      <AbsoluteFill style={{transform: 'scale(1.22)', transformOrigin: '50% 52%'}}>{latarIso(lt, bingkai * 4)}</AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(20,12,6,0.85) 0%, rgba(20,12,6,0.45) 20%, rgba(20,12,6,0.12) 30%, rgba(20,12,6,0) 42%, rgba(20,12,6,0.35) 58%, rgba(20,12,6,0.92) 78%, rgba(20,12,6,0.97) 100%)'}} />
      <AbsoluteFill style={{border: `6px solid ${EMAS}`, margin: 34, borderRadius: 36, opacity: 0.9}} />
      <AbsoluteFill style={{border: '2px solid rgba(242,196,109,0.55)', margin: 50, borderRadius: 26}} />
      {/* kepala: nama kitab */}
      <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center'}}>
        <div style={{fontFamily: ARABIC_FONT, fontSize: 96, color: EMAS, lineHeight: 1.2, textShadow: '0 4px 18px rgba(0,0,0,0.6)'}}>رِيَاضُ الصَّالِحِينَ</div>
        <div style={{fontFamily: TEXT_FONT, fontWeight: 800, fontSize: 34, letterSpacing: 10, color: KREM, marginTop: 6}}>RIYADHUS SHALIHIN</div>
        <div style={{display: 'inline-block', marginTop: 26, padding: '12px 34px', borderRadius: 40, backgroundColor: 'rgba(122,40,48,0.92)', border: `2px solid ${EMAS}`,
          fontFamily: TEXT_FONT, fontWeight: 800, fontSize: 28, letterSpacing: 4, color: KREM}}>{seri}</div>
      </div>
      {/* judul = kalimat hook */}
      <div style={{position: 'absolute', bottom: 360, left: 90, right: 90, textAlign: 'center'}}>
        <div style={{width: 120, height: 5, backgroundColor: EMAS, margin: '0 auto 34px', borderRadius: 3}} />
        {inti ? (
          <>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 88, lineHeight: 1.15, color: EMAS, textShadow: '0 4px 20px rgba(0,0,0,0.7)'}}>{inti[0]}</div>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 600, fontStyle: 'normal', fontSize: 48, lineHeight: 1.3, color: KREM, marginTop: 26, textShadow: '0 3px 14px rgba(0,0,0,0.7)'}}><SorotPutih isi={inti[1]} /></div>
          </>
        ) : (
          <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 78, lineHeight: 1.22, color: KREM, textShadow: '0 4px 20px rgba(0,0,0,0.7)'}}><Sorot isi={isi} /></div>
        )}
        {h.bab_singkat && <div style={{fontFamily: TEXT_FONT, fontWeight: 600, fontSize: 32, letterSpacing: 6, color: EMAS, marginTop: 34}}>{h.bab_singkat.toUpperCase()}</div>}
      </div>
      {/* kaki: merek */}
      <div style={{position: 'absolute', bottom: 255, width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20}}>
        <Img src={staticFile('brand/logo-santri-langit-2.jpg')} style={{width: 78, height: 78, borderRadius: 39, border: `3px solid ${EMAS}`}} />
        <div style={{fontFamily: TEXT_FONT, fontWeight: 600, fontSize: 34, color: KREM}}>@santri_langit.id</div>
      </div>
    </AbsoluteFill>
  );
};
