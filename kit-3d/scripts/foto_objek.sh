#!/usr/bin/env bash
# Lembar periksa objek: 9 foto diam dari komposisi UjiObjek (frame 0-8), digabung jadi satu gambar.
# Pakai (dari akar proyek): bash kit-3d/scripts/foto_objek.sh <nama> [folder-keluaran]
set -e
N=$1; O=${2:-out/periksa}; B=$(mktemp -d); CHROME=${CHROME:-/usr/bin/google-chrome}
mkdir -p "$O"
npx remotion bundle src/index.ts --out-dir=$B --log=error </dev/null >/dev/null
for i in 0 1 2 3 4 5 6 7 8; do npx remotion still $B UjiObjek $B/o$i.png --frame=$i --gl=angle --browser-executable=$CHROME --log=error </dev/null >/dev/null 2>&1 & [ $i = 4 ] && wait; done; wait
ffmpeg -nostdin -loglevel error -y $(for i in 0 1 2 3 4 5 6 7 8; do echo -i $B/o$i.png; done) -filter_complex "[0][1][2][3][4]hstack=5,scale=1500:-1[a];[5][6][7][8]hstack=4,scale=1500:-1,pad=1500:ih:0:0[b];[a][b]vstack" "$O/$N-objek.png"
rm -rf $B; echo "$O/$N-objek.png"
