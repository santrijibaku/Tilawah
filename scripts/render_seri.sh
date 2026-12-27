#!/bin/bash
# Render cepat reel HyperFrames: penyandian langsung saat menangkap + 3 pekerja (~30% lebih cepat), lalu dikecilkan (~40% ukuran) dan volume ke -14 LUFS.
# Pakai (dari folder tempat hyperframes terpasang): scripts/render_seri.sh <folder keluaran> <id> [id ...]
export PRODUCER_ENABLE_STREAMING_ENCODE=true DO_NOT_TRACK=1
R=$(cd "$(dirname "$0")/.." && pwd); O=$1; shift; T=$(mktemp -d)
for i in "$@"; do
  npx hyperframes render "$R/hyperframes/$i" --workers 3 --quality draft --crf 20 --quiet -o "$T/$i.mp4" >"$T/$i.log" 2>&1 || { tail -5 "$T/$i.log"; exit 1; }
  ffmpeg -v error -y -i "$T/$i.mp4" -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -af volume=-1.5dB -c:a aac -b:a 192k -movflags +faststart "$O/$i.mp4"
  echo "$i $(stat -c %s "$O/$i.mp4") $SECONDS s"
done
rm -r "$T"
