#!/bin/bash
# Versi "hook langsung": kalimat hook dari adegan pembuka video -kisah tampil di detik 0,
# lalu jembatan singkat tokoh ke-2 dari pembuka 3D ("Satu kisah dari kitab Riyadhus Shalihin.
# Tonton sampai habis, ya!" + kartu judul), lalu isi video -kisah seperti biasa.
# Tidak membuat suara baru: semua audio diambil dari file yang sudah ada.
# Pakai: scripts/gabung_hook.sh <nomor>   -> out/hadist-<nomor>-hook.mp4
set -e
N=$1
IN=${IN:-out/hadist-$N-kisah.mp4}; OUT=${OUT:-out/hadist-$N-hook.mp4}; P=${P:-out/pembuka-3d.mp4}
# H: akhir adegan pembuka (hook) di video -kisah, dari src/hadist.json (bisa diganti lewat H=<detik>)
H=${H:-$(python3 -c "import json;d=json.load(open('src/hadist.json'));h=[x for x in d['hadist'] if x['nomor']==$N][0];print(h['video']['adegan'][0]['selesai'])")}
# Jembatan: klip tokoh ke-2 pembuka 3D, mulai tepat setelah kata 'nih?' tokoh pertama selesai
B0=4.62
PD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$P")
LB=$(python3 -c "print(round($PD-$B0,3))")
# F: lewati fade-in hitam bawaan (10 frame) agar detik 0 langsung terlihat; audio tetap dari 0
F=0.4; T1=0.3; T2=0.8
O1=$(python3 -c "print(round($H-$T1,3))"); O2=$(python3 -c "print(round($H+$LB-$T2,3))")
ffmpeg -y -loglevel error -i "$IN" -i "$P" -filter_complex "\
[0:v]fps=30,format=yuv420p,setsar=1,split=2[k1][k2];\
[k1]trim=start=$F:end=$H,setpts=PTS-STARTPTS,tpad=start_duration=$F:start_mode=clone[vA];\
[1:v]fps=30,format=yuv420p,setsar=1,trim=start=$B0,setpts=PTS-STARTPTS,tpad=start_duration=$T1:start_mode=clone[vB];\
[k2]trim=start=$H,setpts=PTS-STARTPTS,tpad=start_duration=$T2:start_mode=clone[vC];\
[vA][vB]xfade=transition=fade:duration=$T1:offset=$O1[vAB];\
[vAB][vC]xfade=transition=fade:duration=$T2:offset=$O2[v];\
[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[a1][a2];\
[a1]atrim=0:$H,asetpts=N/SR/TB,afade=t=out:st=$(python3 -c "print($H-0.15)"):d=0.15[aA];\
[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start=$B0,asetpts=N/SR/TB,afade=t=in:d=0.05,afade=t=out:st=$(python3 -c "print($LB-0.3)"):d=0.3[aB];\
[a2]atrim=start=$H,asetpts=N/SR/TB,afade=t=in:d=0.1[aC];\
[aA][aB][aC]concat=n=3:v=0:a=1[a]" \
 -map "[v]" -map "[a]" -c:v libx264 -crf 20 -preset medium -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "$N $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") hook=$H jembatan=$LB"
