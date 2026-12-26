#!/bin/bash
# Buat versi hook (hook di depan -> tokoh 3D pengantar -> cerita) untuk banyak video sekaligus,
# plus thumbnail dari saat kalimat hook utama sudah tampil lengkap di layar.
# Pakai: DIR=<folder keluaran> scripts/hook_semua.sh <nomor...>
#   IN_<nomor>=<file kisah> untuk memakai file kisah lain (mis. versi 3D)
# Keluaran: $DIR/hadist-N-hook.mp4, $DIR/thumb-N.jpg, $DIR/thumb.tsv (nomor, detik thumbnail, offset ms)
set -e
DIR=${DIR:-out/hook}; mkdir -p "$DIR"
for N in "$@"; do
  v="IN_$N"; IN=${!v:-out/hadist-$N-kisah.mp4}
  IN="$IN" OUT="$DIR/hadist-$N-hook.mp4" bash scripts/gabung_hook.sh "$N"
  T=$(python3 -c "
import json;d=json.load(open('src/hadist.json'));t=[x for x in d['hadist'] if x['nomor']==$N][0]['video']['teks'][0]
print(round(min(t['selesai']-0.15, t['mulai']+t.get('lama_ucap',t['selesai']-t['mulai'])+0.35),2))")
  ffmpeg -nostdin -loglevel error -y -ss "$T" -i "$DIR/hadist-$N-hook.mp4" -frames:v 1 -q:v 2 "$DIR/thumb-$N.jpg"
  printf "%s\t%s\t%s\n" "$N" "$T" "$(python3 -c "print(int(round($T*1000)))")" >> "$DIR/thumb.tsv"
done
