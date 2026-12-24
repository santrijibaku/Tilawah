#!/bin/bash
# Render video panjang dalam 4 potong bersamaan (tiap potong satu tab, agar teks tidak berkedip), lalu sambung + audio.
# Pakai: scripts/render-panjang.sh <Komposisi> <keluaran.mp4> <rekaman.mp3> <jumlah_frame>
# CRF=22 untuk video > 8 menit (batas GitHub 100 MB per berkas).
# BROWSER=/path/ke/chrome-headless-shell bila Chrome Remotion tidak bisa diunduh.
set -e
K=$1; O=$2; R=$3; N=$4; D=$(mktemp -d); P=4
npx remotion bundle src/index.ts --out-dir "$D/b" >/dev/null 2>&1
for i in $(seq 0 $((P-1))); do
  A=$((N*i/P)); Z=$((N*(i+1)/P-1))
  npx remotion render "$D/b" "$K" "$D/$i.mp4" --frames=$A-$Z --muted --crf=${CRF:-18} --log=error ${BROWSER:+--browser-executable=$BROWSER} & pid[$i]=$!
done
for p in "${pid[@]}"; do wait "$p"; done
for i in $(seq 0 $((P-1))); do echo "file '$D/$i.mp4'"; done > "$D/daftar.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$D/daftar.txt" -i "$R" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart "$O"
rm -r "$D"; ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$O"
