import React from 'react';
import {Composition} from 'remotion';
import {HadistShorts, hadistDefaults, hitungDurasi} from './HadistShorts';
import {SafinahShorts, safinahDefaults, hitungDurasiSafinah} from './SafinahShorts';
import {DURASI_SAFINAH_PANJANG, SafinahPanjang} from './SafinahPanjang';
import {AirNawawi, DURASI_AIR_NAWAWI} from './AirNawawi';
import {DataSyarah, SyarahPanjang} from './SyarahPanjang';
import rukunIslam from './syarah/rukun-islam.json';
import rukunIman from './syarah/rukun-iman.json';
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
    {/* Safinatun Najah: hanya teks matan. Pilih video lewat props, misalnya --props='{"id":"01"}' */}
    <Composition
      id="SafinahShorts"
      component={SafinahShorts}
      durationInFrames={1500}
      calculateMetadata={hitungDurasiSafinah}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={safinahDefaults}
    />
    {/* Video panjang Safinah 16:9 (gabungan klip yang sudah ada) */}
    <Composition id="SafinahPanjang" component={SafinahPanjang} durationInFrames={DURASI_SAFINAH_PANJANG} fps={30} width={1920} height={1080} />
    <Composition id="AirNawawi" component={AirNawawi} durationInFrames={DURASI_AIR_NAWAWI} fps={30} width={1920} height={1080} />
    <Composition id="SyarahRukunIslam" component={SyarahPanjang} defaultProps={{d: rukunIslam as unknown as DataSyarah}} durationInFrames={Math.round(rukunIslam.durasi * 30)} fps={30} width={1920} height={1080} />
    <Composition id="SyarahRukunIman" component={SyarahPanjang} defaultProps={{d: rukunIman as unknown as DataSyarah}} durationInFrames={Math.round(rukunIman.durasi * 30)} fps={30} width={1920} height={1080} />
  </>
);
