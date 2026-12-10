import React from 'react';
import {Composition} from 'remotion';
import {HadistShorts, hadistSchemaDefaults, TOTAL_FRAMES} from './HadistShorts';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="HadistShorts"
    component={HadistShorts}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={hadistSchemaDefaults}
  />
);
