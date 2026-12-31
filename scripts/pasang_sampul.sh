#!/bin/bash
# Tempel sampul (gambar diam 0,5 detik, tanpa suara) di depan video.
# Pakai: IN=<video> OUT=<keluaran> SAMPUL=<png 1080x1920> bash scripts/pasang_sampul.sh
set -e
D=${D:-0.5}
ffmpeg -y -loglevel error -loop 1 -t "$D" -i "$SAMPUL" -f lavfi -t "$D" -i anullsrc=r=48000:cl=stereo -i "$IN" -filter_complex "\
[0:v]scale=1080:1920,fps=30,format=yuv420p,setsar=1[v0];\
[2:v]fps=30,format=yuv420p,setsar=1[v1];\
[2:a]aresample=48000,aformat=channel_layouts=stereo[a1];\
[v0][1:a][v1][a1]concat=n=2:v=1:a=1[v][a]" \
 -map "[v]" -map "[a]" -c:v libx264 -crf 20 -preset medium -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "$OUT $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT")"
