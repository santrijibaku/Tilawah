#!/usr/bin/env bash
# Buat latar suara ambient (drone/pad lembut) per tema dengan ffmpeg. Tanpa musik berhak cipta.
#   bash scripts/buat_ambient.sh   -> public/sufi/ambient-<tema>.mp3 (40 detik)
set -e
cd "$(dirname "$0")/.."
mkdir -p public/sufi
D=40
pad() { # nama, frek dasar, frek kuint, frek oktaf, warna noise
  ffmpeg -y -loglevel error \
    -f lavfi -i "sine=f=$2:d=$D" -f lavfi -i "sine=f=$3:d=$D" -f lavfi -i "sine=f=$4:d=$D" \
    -f lavfi -i "anoisesrc=c=$5:a=0.5:d=$D" \
    -filter_complex "\
[0]volume='0.5*(1-0.25+0.25*sin(2*PI*0.07*t))':eval=frame[a];\
[1]volume='0.28*(1-0.3+0.3*sin(2*PI*0.11*t))':eval=frame[b];\
[2]volume='0.12*(1-0.4+0.4*sin(2*PI*0.05*t))':eval=frame[c];\
[3]lowpass=f=420,highpass=f=60,volume='0.35*(1-0.35+0.35*sin(2*PI*0.09*t))':eval=frame[n];\
[a][b][c][n]amix=inputs=4:normalize=0,aecho=0.8:0.85:900|1500:0.35|0.25,\
lowpass=f=1800,volume=0.9,afade=t=in:d=3,afade=t=out:st=$((D-5)):d=5,\
aformat=channel_layouts=stereo,alimiter=limit=0.5" \
    -ar 44100 -b:a 160k "public/sufi/ambient-$1.mp3"
  echo "ambient-$1.mp3"
}
pad senja-gurun 98 147 196 brown   # G, hangat
pad laut-malam  87.3 130.8 174.6 pink  # F, ombak lebih terasa
pad fajar       110 164.8 220 brown    # A, cerah
pad bintang     73.4 110 146.8 brown   # D, dalam
