import {UjiCahaya} from './UjiCahaya';
import {UjiIso} from './UjiIso';
import React from 'react';
import {Uji3D} from './Uji3D';
import {Hadist3D40, DURASI_3D_40} from './Video3D40';
import {Hadist3D44, Latar3D44, DURASI_3D_44} from './Video3D44';
import {Hadist3D45, Latar3D45, DURASI_3D_45} from './Video3D45';
import {Hadist3D46, Latar3D46, DURASI_3D_46} from './Video3D46';
import {Hadist3D47, Latar3D47, DURASI_3D_47} from './Video3D47';
import {Hadist3D48, Latar3D48, DURASI_3D_48} from './Video3D48';
import {UjiTokoh} from './UjiTokoh';
import {UjiKepala} from './UjiKepala';
import {UjiWajah} from './UjiWajah';
import {UjiPohon} from './UjiPohon';
import {UjiObjek} from './UjiObjek';
import {Composition} from 'remotion';
import {HadistShorts, hadistDefaults, hitungDurasi} from './HadistShorts';
import {Pembuka3D, DURASI_PEMBUKA_3D, durasiPembuka3D} from './Pembuka3D';
import {HadistFlat, hitungDurasiFlat} from './HadistFlat';
import {HadistSederhana, hadistSchemaDefaults, TOTAL_FRAMES_SEDERHANA} from './HadistSederhana';

export const RemotionRoot: React.FC = () => (
  <>
    {/* Gaya kisah bergambar (seperti video contoh). Durasi mengikuti naskah di hadist.json */}
    <Composition
      id="HadistShorts"
      component={HadistShorts}
      durationInFrames={1500}
      calculateMetadata={hitungDurasi}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={hadistDefaults}
    />
    {/* Versi sederhana 30 detik, untuk hadist yang belum punya naskah kisah */}
    <Composition
      id="HadistSederhana"
      component={HadistSederhana}
      durationInFrames={TOTAL_FRAMES_SEDERHANA}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={hadistSchemaDefaults}
    />
    {/* Percobaan gaya flat (ikon datar, teks tebal, adegan per kalimat) */}
    <Composition id="HadistFlat" component={HadistFlat} durationInFrames={1500} calculateMetadata={hitungDurasiFlat}
      fps={30} width={1080} height={1920} defaultProps={{index: 44}} />
    {/* Pembuka 10 detik dengan tokoh 3D santri_langit (percobaan) */}
    <Composition id="Pembuka3D" component={Pembuka3D} durationInFrames={DURASI_PEMBUKA_3D} fps={30} width={1080} height={1920}
      defaultProps={{varian: 'umum'}} calculateMetadata={({props}) => ({durationInFrames: durasiPembuka3D((props as {varian?: string}).varian)})} />
    <Composition id="UjiIso" component={UjiIso} durationInFrames={180} fps={30} width={1080} height={1920} defaultProps={{latar: 'iso_nur', durasi: 180}} />
    <Composition id="UjiCahaya" component={UjiCahaya} durationInFrames={90} fps={30} width={1080} height={1920}
        defaultProps={{varian: 'sosok_samar' as const}} />
      <Composition id="UjiKepala" component={UjiKepala} durationInFrames={4} fps={30} width={1080} height={1920} />
      <Composition id="UjiTokoh" component={UjiTokoh} durationInFrames={4} fps={30} width={1080} height={1920} />
      <Composition id="UjiObjek" component={UjiObjek} durationInFrames={9} fps={30} width={1080} height={1920} />
      <Composition id="Uji3D" component={Uji3D} durationInFrames={389} fps={30} width={1080} height={1920} />
      <Composition id="Hadist3D40" component={Hadist3D40} durationInFrames={DURASI_3D_40} fps={30} width={1080} height={1920} />
      <Composition id="Latar3D44" component={Latar3D44} durationInFrames={DURASI_3D_44} fps={30} width={1080} height={1920} />
      <Composition id="UjiWajah" component={UjiWajah} durationInFrames={6} fps={30} width={1080} height={1920} />
      <Composition id="UjiPohon" component={UjiPohon} durationInFrames={4} fps={30} width={1080} height={1920} />
      <Composition id="Hadist3D44" component={Hadist3D44} durationInFrames={DURASI_3D_44} fps={30} width={1080} height={1920} />
      <Composition id="Latar3D45" component={Latar3D45} durationInFrames={DURASI_3D_45} fps={30} width={1080} height={1920} />
      <Composition id="Hadist3D45" component={Hadist3D45} durationInFrames={DURASI_3D_45} fps={30} width={1080} height={1920} />
      <Composition id="Latar3D46" component={Latar3D46} durationInFrames={DURASI_3D_46} fps={30} width={1080} height={1920} />
      <Composition id="Hadist3D46" component={Hadist3D46} durationInFrames={DURASI_3D_46} fps={30} width={1080} height={1920} />
      <Composition id="Latar3D47" component={Latar3D47} durationInFrames={DURASI_3D_47} fps={30} width={1080} height={1920} />
      <Composition id="Hadist3D47" component={Hadist3D47} durationInFrames={DURASI_3D_47} fps={30} width={1080} height={1920} />
      <Composition id="Latar3D48" component={Latar3D48} durationInFrames={DURASI_3D_48} fps={30} width={1080} height={1920} />
      <Composition id="Hadist3D48" component={Hadist3D48} durationInFrames={DURASI_3D_48} fps={30} width={1080} height={1920} />
    </>
);
