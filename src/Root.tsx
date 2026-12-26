import {UjiCahaya} from './UjiCahaya';
import {UjiHidup} from './UjiHidup';
import {UjiGsap} from './UjiGsap';
import {UjiKarakter} from './UjiKarakter';
import {UjiKedalaman} from './UjiKedalaman';
import {UjiSinema} from './UjiSinema';
import {UjiTenang} from './UjiTenang';
import {UjiTenang2} from './UjiTenang2';
import {UjiTenang3} from './UjiTenang3';
import {Uji3D} from './Uji3D';
import {UjiRocketbox} from './UjiRocketbox';
import React from 'react';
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
    <Composition id="UjiCahaya" component={UjiCahaya} durationInFrames={90} fps={30} width={1080} height={1920}
        defaultProps={{varian: 'sosok_samar' as const}} />
    <Composition id="UjiHidup" component={UjiHidup} durationInFrames={300} fps={30} width={1080} height={1920} />
      <Composition id="UjiGsap" component={UjiGsap} durationInFrames={300} fps={30} width={1080} height={1920} />
      <Composition id="UjiKarakter" component={UjiKarakter} durationInFrames={389} fps={30} width={1080} height={1920} />
      <Composition id="UjiKedalaman" component={UjiKedalaman} durationInFrames={389} fps={30} width={1080} height={1920} />
      <Composition id="UjiSinema" component={UjiSinema} durationInFrames={389} fps={30} width={1080} height={1920} />
      <Composition id="UjiTenang" component={UjiTenang} durationInFrames={389} fps={30} width={1080} height={1920} />
      <Composition id="UjiTenang2" component={UjiTenang2} durationInFrames={389} fps={30} width={1080} height={1920} />
      <Composition id="UjiRocketbox" component={UjiRocketbox} durationInFrames={60} fps={30} width={1080} height={1920} />
      <Composition id="Uji3D" component={Uji3D} durationInFrames={389} fps={30} width={1080} height={1920} />
      <Composition id="UjiTenang3" component={UjiTenang3} durationInFrames={389} fps={30} width={1080} height={1920} />
    </>
);
