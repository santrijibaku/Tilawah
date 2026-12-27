import React from 'react';
import {Composition, Still} from 'remotion';
import {HadistShorts, hadistDefaults, hitungDurasi} from './HadistShorts';
import {SafinahShorts, safinahDefaults, hitungDurasiSafinah} from './SafinahShorts';
import {DURASI_SAFINAH_PANJANG, SafinahPanjang} from './SafinahPanjang';
import {AirNawawi, DURASI_AIR_NAWAWI} from './AirNawawi';
import {DataSyarah, SampulSyarah, SyarahPanjang} from './SyarahPanjang';
import reelIslam from './reel/rukun-islam.json';
import reelIman from './reel/rukun-iman.json';
import {DataReel, ReelSyarah, SampulReel} from './ReelSyarah';
import rukunIslam from './syarah/rukun-islam.json';
import rukunIman from './syarah/rukun-iman.json';
import kalimatTauhid from './syarah/kalimat-tauhid.json';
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
    <Composition id="ReelRukunIslam" component={ReelSyarah} defaultProps={{d: reelIslam as unknown as DataReel}} durationInFrames={Math.round(reelIslam.durasi * 30)} fps={30} width={1080} height={1920} />
    <Still id="SampulRukunIslam" component={SampulReel} defaultProps={{d: reelIslam as unknown as DataReel}} width={1080} height={1920} />
    <Composition id="ReelRukunIman" component={ReelSyarah} defaultProps={{d: reelIman as unknown as DataReel}} durationInFrames={Math.round(reelIman.durasi * 30)} fps={30} width={1080} height={1920} />
    <Still id="SampulRukunIman" component={SampulReel} defaultProps={{d: reelIman as unknown as DataReel}} width={1080} height={1920} />
    <Composition id="SyarahRukunIslam" component={SyarahPanjang} defaultProps={{d: rukunIslam as unknown as DataSyarah}} durationInFrames={Math.round(rukunIslam.durasi * 30)} fps={30} width={1920} height={1080} />
    <Composition id="SyarahRukunIman" component={SyarahPanjang} defaultProps={{d: rukunIman as unknown as DataSyarah}} durationInFrames={Math.round(rukunIman.durasi * 30)} fps={30} width={1920} height={1080} />
    <Composition id="SyarahKalimatTauhid" component={SyarahPanjang} defaultProps={{d: kalimatTauhid as unknown as DataSyarah}} durationInFrames={Math.round(kalimatTauhid.durasi * 30)} fps={30} width={1920} height={1080} />
    <Still id="SampulSyarah" component={SampulSyarah} defaultProps={{id: 'kalimat-tauhid'}} width={1920} height={1080} />
  </>
);
