import {UjiCahaya} from './UjiCahaya';
import {UjiIso} from './UjiIso';
import React from 'react';
import {Composition} from 'remotion';
import {HadistShorts, hadistDefaults, hitungDurasi} from './HadistShorts';
import {Pembuka3D, DURASI_PEMBUKA_3D, durasiPembuka3D} from './Pembuka3D';
import {HadistFlat, hitungDurasiFlat} from './HadistFlat';
import {DURASI_RIYADUS_PANJANG, RiyadusPanjang} from './RiyadusPanjang';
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
    {/* Video panjang Riyadhus Shalihin 16:9 */}
    <Composition id="RiyadusPanjang" component={RiyadusPanjang} durationInFrames={DURASI_RIYADUS_PANJANG} fps={30} width={1920} height={1080} />
    </>
);
