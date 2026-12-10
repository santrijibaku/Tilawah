import { AbsoluteFill, Loop, OffthreadVideo, staticFile } from 'remotion';

// Latar dari file video milik sendiri (public/surah/<nomor>/latar.mp4).
// Video diulang terus sampai surah selesai, tanpa suara.
export const LatarVideo: React.FC<{ src: string; durasiFrame: number }> = ({
  src,
  durasiFrame,
}) => (
  <AbsoluteFill>
    <Loop durationInFrames={durasiFrame}>
      <OffthreadVideo
        src={staticFile(src)}
        muted
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    </Loop>
    <AbsoluteFill style={{ background: 'rgba(0,0,0,0.45)' }} />
  </AbsoluteFill>
);
