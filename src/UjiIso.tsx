import React from 'react';
import {AbsoluteFill} from 'remotion';
import {latarIso} from './adeganIso';

// pratinjau satu adegan isometrik (untuk cek sebelum render video)
export const UjiIso: React.FC<{latar: string; durasi: number}> = ({latar, durasi}) => <AbsoluteFill>{latarIso(latar, durasi)}</AbsoluteFill>;
