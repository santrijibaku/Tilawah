import React from 'react';
import {Composition} from 'remotion';
import {HadistShorts, hadistDefaults, hitungDurasi} from './HadistShorts';
import {Pengantar, pengantarDefaults, hitungDurasiPengantar} from './Pengantar';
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
    {/* Video pengantar seri Riyadhus Shalihin (tanpa figur manusia) */}
    <Composition
      id="Pengantar"
      component={Pengantar}
      durationInFrames={1700}
      calculateMetadata={hitungDurasiPengantar}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={pengantarDefaults}
    />
  </>
);
