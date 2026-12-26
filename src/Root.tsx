import { Composition, staticFile } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { AsbabNuzul, AsbabNuzulProps, asbabNuzulSchema, hitungDurasi } from "./AsbabNuzul";
import dataAyat from "./data/ayat.json";
import { ringkasan } from "./data/ringkasan";
import { AsbabKisah, asbabKisahDefaults, hitungDurasiAsbab } from "./AsbabKisah";
import { ContohSiluet } from "./ContohSiluet";
import { PengantarLukis, pengantarLukisDefaults, hitungDurasiPengantarLukis } from "./PengantarLukis";
import { KomikUji, DURASI_KOMIK_UJI } from "./KomikBerjalan";
import { UjiGerakCelair } from "./ilustrasi-lukis";
import { PengantarAsbab, pengantarAsbabDefaults, hitungDurasiPengantarAsbab } from "./PengantarAsbab";

export const FPS = 30;

export const RemotionRoot: React.FC = () => {
  const kunci = `${dataAyat.surah}:${dataAyat.ayat}`;
  const isi = ringkasan[kunci];
  if (!isi) {
    throw new Error(`Ringkasan untuk ${kunci} belum ditulis di src/data/ringkasan.ts`);
  }

  return (
    <>
    {/* Gaya kisah bergambar (seperti video hadist Riyadus Shalihin), dibagi beberapa part.
        Pilih part lewat props, misalnya --props='{"part":2}' */}
    {/* Uji gaya komik berjalan (motion comic) dari aset lukis yang sudah ada */}
    <Composition id="UjiGerakCelair" component={UjiGerakCelair} durationInFrames={240} fps={FPS} width={1080} height={1920} />
    <Composition id="KomikUji" component={KomikUji} durationInFrames={DURASI_KOMIK_UJI} fps={FPS} width={1080} height={1920} />
    <Composition
      id="AsbabNuzulKisah"
      component={AsbabKisah}
      durationInFrames={1500}
      calculateMetadata={hitungDurasiAsbab}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={asbabKisahDefaults}
    />
    {/* Video pengantar seri: --props='{"nomor":1}' (penulis) atau 2 (kitab) */}
    <Composition
      id="PengantarAsbab"
      component={PengantarAsbab}
      durationInFrames={1800}
      calculateMetadata={hitungDurasiPengantarAsbab}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={pengantarAsbabDefaults}
    />
    {/* Pengantar gaya lukis (seperti video kisah) */}
    <Composition
      id="PengantarLukis"
      component={PengantarLukis}
      durationInFrames={1800}
      calculateMetadata={hitungDurasiPengantarLukis}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={pengantarLukisDefaults}
    />
    {/* Contoh adegan: latar AI realistis + tokoh siluet */}
    <Composition id="ContohSiluet" component={ContohSiluet} durationInFrames={390} fps={FPS} width={1080} height={1920} defaultProps={{ gaya: "siluet" as const }} />
    <Composition id="ContohWarna" component={ContohSiluet} durationInFrames={390} fps={FPS} width={1080} height={1920} defaultProps={{ gaya: "warna" as const }} />
    <Composition id="ContohLukis" component={ContohSiluet} durationInFrames={390} fps={FPS} width={1080} height={1920} defaultProps={{ gaya: "lukis" as const }} />
    {/* Versi sederhana (latar hijau polos), satu video */}
    <Composition
      id="AsbabNuzul"
      component={AsbabNuzul}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={1650}
      schema={asbabNuzulSchema}
      defaultProps={{
        surah: dataAyat.surah,
        ayat: dataAyat.ayat,
        namaSurah: dataAyat.namaSurah,
        arab: dataAyat.arab,
        audio: dataAyat.audio,
        kalimat: isi.kalimat.slice(0, 4),
        pelajaran: isi.pelajaran,
        framesAyat: 0,
      }}
      calculateMetadata={async ({ props }: { props: AsbabNuzulProps }) => {
        const detik = await getAudioDurationInSeconds(staticFile(props.audio));
        const d = hitungDurasi(Math.ceil(detik * FPS));
        return {
          durationInFrames: d.total,
          props: { ...props, framesAyat: d.ayat },
        };
      }}
    />
    </>
  );
};
