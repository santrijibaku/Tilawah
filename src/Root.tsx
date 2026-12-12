import React from 'react';
import {Composition} from 'remotion';
import {HadistShorts, hadistDefaults, hitungDurasi} from './HadistShorts';
import {HadistSederhana, hadistSchemaDefaults, TOTAL_FRAMES_SEDERHANA} from './HadistSederhana';
import {KataSufi, kataSufiDefaults, hitungDurasiSufi} from './KataSufi';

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
    {/* Kalimat hikmah sufi (Al-Hikam), sinematik tanpa penjelasan. Data di sufi.json */}
    <Composition
      id="KataSufi"
      component={KataSufi}
      durationInFrames={600}
      calculateMetadata={hitungDurasiSufi}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={kataSufiDefaults}
    />
  </>
);
