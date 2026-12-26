#!/usr/bin/env bash
# Render satu komposisi dengan beberapa proses Chrome sekaligus (lebih cepat di mesin tanpa GPU).
# Pakai: bash scripts/render_bagi.sh <bundle|src/index.ts> <Komposisi> <keluaran.mp4> [props-json] [jumlah-proses]
# Contoh: bash scripts/render_bagi.sh src/index.ts Uji3D out/uji.mp4 '{}' 4
set -euo pipefail
SRC=$1; KOMP=$2; OUT=$3; PROPS=${4:-'{}'}; N=${5:-$(nproc)}
CHROME=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
[ -x "$CHROME" ] || CHROME=/usr/bin/google-chrome
# GL kosong = bawaan Remotion (cukup untuk video lukis 2D); isi GL=angle untuk adegan three.js
GL=${GL:-}
GLF=""; [ -n "$GL" ] && GLF="--gl=$GL"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
if [ ! -f "$SRC/index.html" ]; then npx remotion bundle "$SRC" --out-dir="$TMP/bundle" --log=error </dev/null >/dev/null; SRC="$TMP/bundle"; fi
TOTAL=$(npx remotion compositions "$SRC" --props="$PROPS" --browser-executable="$CHROME" </dev/null 2>/dev/null | awk -v k="$KOMP" '$1==k && $3 ~ /x/ {print $4; exit}')
if [ -z "${TOTAL:-}" ]; then echo "Gagal membaca jumlah frame $KOMP" >&2; exit 1; fi
# opsional: hanya sebagian frame (MULAI..AKHIR) untuk uji pendek
M0=${MULAI:-0}; [ -n "${AKHIR:-}" ] && TOTAL=$((AKHIR+1))
PER=$(( (TOTAL - M0 + N - 1) / N ))
echo "$KOMP: $TOTAL frame, $N proses x $PER frame"
for ((p=0; p<N; p++)); do
  A=$((M0+p*PER)); B=$((A+PER-1)); [ $B -ge $TOTAL ] && B=$((TOTAL-1)); [ $A -gt $B ] && continue
  npx remotion render "$SRC" "$KOMP" "$TMP/bagian-$p.mp4" --props="$PROPS" --frames=$A-$B --muted \
    $GLF --concurrency=1 --browser-executable="$CHROME" --log=error </dev/null >"$TMP/log-$p.txt" 2>&1 &
  echo "file '$TMP/bagian-$p.mp4'" >> "$TMP/daftar.txt"
done
wait
for f in "$TMP"/log-*.txt; do if grep -qi error "$f"; then cat "$f" >&2; fi; done
npx remotion render "$SRC" "$KOMP" "$TMP/suara.mp3" --props="$PROPS" --frames=$M0-$((TOTAL-1)) --codec=mp3 --browser-executable="$CHROME" --log=error </dev/null >/dev/null 2>&1 || true
if [ -s "$TMP/suara.mp3" ]; then
  ffmpeg -nostdin -loglevel error -y -fflags +genpts -f concat -safe 0 -i "$TMP/daftar.txt" -i "$TMP/suara.mp3" \
    -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart "$OUT"
else
  ffmpeg -nostdin -loglevel error -y -fflags +genpts -f concat -safe 0 -i "$TMP/daftar.txt" -c:v copy -movflags +faststart "$OUT"
fi
echo "SELESAI $OUT ($(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 "$OUT") frame)"
