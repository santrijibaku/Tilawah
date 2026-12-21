#!/bin/bash
# Gabungkan pembuka 3D + video hadist dengan transisi lebur (kartu penutup -> adegan pertama).
# Pakai: scripts/gabung_pembuka.sh <nomor> [pembuka.mp4]
set -e
# L: lewati fade-in bawaan adegan pertama (10 frame) supaya kartu melebur ke gambar yang sudah terang
L=0.4
N=$1; P=${2:-out/pembuka-3d.mp4}; T=0.8
# IN/OUT bisa diganti lewat variabel lingkungan (mis. untuk video percobaan gaya lain)
IN=${IN:-out/hadist-$N-kisah.mp4}; OUT=${OUT:-out/hadist-$N-lengkap.mp4}
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$P")
OFF=$(python3 -c "print(round($DUR-$T,3))")
MS=$(python3 -c "print(int($T*1000))")
ffmpeg -y -loglevel error -i "$P" -i "$IN" -filter_complex "\
[0:v]fps=30,format=yuv420p,setsar=1[v0];\
[1:v]fps=30,format=yuv420p,setsar=1,trim=start=$L,setpts=PTS-STARTPTS,tpad=start_duration=$(python3 -c "print($T+$L)"):start_mode=clone[v1];\
[v0][v1]xfade=transition=fade:duration=$T:offset=$OFF[v];\
[0:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=out:st=$(python3 -c "print($OFF-0.3)"):d=0.3,atrim=0:$OFF,asetpts=N/SR/TB[a0];\
[1:a]aresample=48000,aformat=channel_layouts=stereo,adelay=$MS:all=1[a1];\
[a0][a1]concat=n=2:v=0:a=1[a]" \
 -map "[v]" -map "[a]" -c:v libx264 -crf 20 -preset medium -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "$N $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT")"
