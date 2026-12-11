import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// Satu tab saja: dengan beberapa tab sekaligus, kadang frame difoto sebelum teks
// selesai digambar sehingga teks berkedip (hilang 1 frame).
Config.setConcurrency(1);
