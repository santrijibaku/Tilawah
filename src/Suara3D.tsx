import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';

// Efek suara pas momennya (bukan musik): langkah kaki tepat saat kaki menapak, kantong dan koin saat serah terima.
// File sintetis di public/sfx (dibuat dengan scripts/buat_sfx.py, bebas lisensi).

// frame-frame saat kaki menapak: tiap kali jarak tempuh melewati kelipatan satu langkah
export const frameLangkah = (jarak: (t: number) => number | null, dari: number, sampai: number, langkah = 0.52): number[] => {
  const out: number[] = [];
  let prev: number | null = null;
  for (let t = dari; t <= sampai; t++) {
    const d = jarak(t);
    if (d === null) {
      prev = null;
      continue;
    }
    if (prev !== null && Math.floor(d / langkah) > Math.floor(prev / langkah)) out.push(t);
    prev = d;
  }
  return out;
};

export type Bunyi = {f: number; file: string; vol: number};

// variasi langkah supaya tidak terdengar sama persis
export const bunyiLangkah = (frames: number[], vol: number, seed = 0): Bunyi[] =>
  frames.map((f, i) => ({f, file: `sfx/langkah-${(i + seed) % 4}.wav`, vol: vol * (0.82 + 0.18 * (((i * 7 + seed * 3) % 5) / 4))}));

export const Suara: React.FC<{bunyi: Bunyi[]; geser?: number}> = ({bunyi, geser = 0}) => (
  <>
    {bunyi.map((b, i) =>
      b.f + geser >= 0 ? (
        <Sequence key={i} from={b.f + geser} durationInFrames={30} layout="none">
          <Audio src={staticFile(b.file)} volume={b.vol} />
        </Sequence>
      ) : null,
    )}
  </>
);
