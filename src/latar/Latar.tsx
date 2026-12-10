import { PropsTilawah } from '../types';
import { LatarGua } from './LatarGua';
import { LatarPolos } from './LatarPolos';
import { LatarVideo } from './LatarVideo';

// Memilih latar sesuai pengaturan surah
export const Latar: React.FC<Pick<PropsTilawah, 'latar' | 'durasiVideoLatar' | 'nomorSurah'>> = ({
  latar,
  durasiVideoLatar,
  nomorSurah,
}) => {
  const folder = `surah/${String(nomorSurah).padStart(3, '0')}`;
  if (latar === 'gua') return <LatarGua />;
  if (latar === 'video' && durasiVideoLatar)
    return <LatarVideo src={`${folder}/latar.mp4`} durasiFrame={durasiVideoLatar} />;
  return <LatarPolos />;
};
