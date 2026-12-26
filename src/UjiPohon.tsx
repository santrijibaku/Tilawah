import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Kanvas, DuniaLuar} from './Uji3D';
import {PohonGurun3D} from './Pohon3D';
import {usePramuatPH} from './PolyHaven';

// uji pohon gurun ez-tree: frame 0 = akasia, 1 = bidara, 2 = semak, 3 = ketiganya di kampung
export const UjiPohon: React.FC = () => {
  const siap = usePramuatPH();
  const f = useCurrentFrame();
  if (!siap) return null;
  const k = f % 4;
  const cam: [number, number, number] = k === 3 ? [9, 3.2, 12] : [3.5, 2.0, 9];
  return (
    <Kanvas pos={cam} look={k === 3 ? [2, 1.5, 3] : [3.5, 2.0, 3]} fov={40} blur={0}>
      <DuniaLuar tg={f} kisah={false} jamaah={false}>
        {(k === 0 || k === 3) && <PohonGurun3D p={[3.5, 0, 3]} f={f} jenis="akasia" seed={1} />}
        {(k === 1 || k === 3) && <PohonGurun3D p={k === 3 ? [0.5, 0, 5] : [3.5, 0, 3]} f={f} jenis="bidara" seed={2} />}
        {(k === 2 || k === 3) && <PohonGurun3D p={k === 3 ? [6, 0, 6] : [3.5, 0, 3]} f={f} jenis="semak" seed={3} />}
      </DuniaLuar>
    </Kanvas>
  );
};
