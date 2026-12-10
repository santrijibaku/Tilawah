import {Config} from '@remotion/cli/config';

Config.setEntryPoint('src/index.ts');
Config.setVideoImageFormat('jpeg');
// Satu tab saja: dengan beberapa tab sekaligus, kadang frame difoto sebelum teks
// selesai digambar sehingga teks berkedip (hilang 1 frame).
Config.setConcurrency(1);
