import {continueRender, delayRender, staticFile} from 'remotion';

// Font disimpan lokal di public/fonts agar render tidak butuh internet.
const ARABIC_RANGE = 'U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFC, U+200C-200F';
const LATIN_RANGE = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122';

const faces: Array<[string, string, string, string, string?]> = [
  ['Amiri', 'fonts/amiri-arabic-400-normal.woff2', '400', ARABIC_RANGE],
  ['Amiri', 'fonts/amiri-arabic-700-normal.woff2', '700', ARABIC_RANGE],
  ['Amiri', 'fonts/amiri-latin-400-normal.woff2', '400', LATIN_RANGE],
  ['Amiri', 'fonts/amiri-latin-700-normal.woff2', '700', LATIN_RANGE],
  ['Lora', 'fonts/lora-latin-400-normal.woff2', '400', LATIN_RANGE],
  ['Lora', 'fonts/lora-latin-600-normal.woff2', '600', LATIN_RANGE],
  ['Lora', 'fonts/lora-latin-700-normal.woff2', '700', LATIN_RANGE],
  ['Lora', 'fonts/lora-latin-400-italic.woff2', '400', LATIN_RANGE, 'italic'],
  ['Inter', 'fonts/inter-latin-400-normal.woff2', '400', LATIN_RANGE],
  ['Inter', 'fonts/inter-latin-600-normal.woff2', '600', LATIN_RANGE],
  ['Inter', 'fonts/inter-latin-800-normal.woff2', '800', LATIN_RANGE],
  ['Courier Prime', 'fonts/courier-prime-latin-400-normal.woff2', '400', LATIN_RANGE],
  ['Courier Prime', 'fonts/courier-prime-latin-700-normal.woff2', '700', LATIN_RANGE],
  ['Cinzel', 'fonts/cinzel-latin-500-normal.woff2', '500', LATIN_RANGE],
];

let started = false;
export const loadFonts = () => {
  if (started || typeof document === 'undefined') return;
  started = true;
  const handle = delayRender('Memuat font Amiri & Inter');
  Promise.all(
    faces.map(([family, file, weight, unicodeRange, style = 'normal']) => {
      const face = new FontFace(family, `url(${staticFile(file)}) format('woff2')`, {weight, unicodeRange, style});
      document.fonts.add(face);
      return face.load();
    }),
  )
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error(err);
      continueRender(handle);
    });
};

export const ARABIC_FONT = 'Amiri, serif';
// ﷺ tidak ada di Inter, jadi jatuh ke Amiri.
export const TEXT_FONT = 'Inter, Amiri, sans-serif';
// Huruf berkait (serif) untuk teks cerita, seperti video contoh.
export const SERIF_FONT = 'Lora, Amiri, serif';
// Huruf mesin ketik & judul untuk video Kata Sufi (keduanya lisensi OFL).
export const MONO_FONT = "'Courier Prime', 'Courier New', monospace";
export const TITLE_FONT = 'Cinzel, Lora, serif';
