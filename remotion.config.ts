import {Config} from '@remotion/cli/config';

Config.setEntryPoint('src/index.ts');
Config.setVideoImageFormat('jpeg');
// Kualitas: JPEG 95 untuk frame perantara, CRF 17, dan warna BT.709 (standar video
// yang dipakai TikTok/IG/YouTube; bawaan sebelumnya full-range bt470bg bisa tampil pudar).
// Uji 12-1: file 25% lebih kecil, lebih mirip aslinya (SSIM 0,983-0,988 vs 0,976-0,983).
Config.setJpegQuality(95);
Config.setCrf(17);
Config.setColorSpace('bt709');
// 4 tab sekaligus (mesin 4 CPU): ~1,8x lebih cepat. Dulu diset 1 karena teks kadang
// berkedip; uji 12-1 dengan 4 tab menghasilkan 1300/1300 frame identik dengan 1 tab.
// Bila kedipan muncul lagi, kembalikan ke 1 (atau CLI: --concurrency=1).
Config.setConcurrency(4);
