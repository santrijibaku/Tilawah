#!/usr/bin/env bash
# Lembar periksa tokoh: 3 baris x 4 sudut (jauh, dekat kiri, dekat kanan) dari komposisi UjiTokoh.
# Pakai (dari akar proyek): bash kit-3d/scripts/foto_tokoh.sh <nama> [folder-keluaran]
# JALAN=0.6 untuk pose berjalan. Butuh komposisi UjiTokoh terdaftar di Root.tsx (lihat kit-3d/contoh/UjiTokoh.tsx).
set -e
N=$1; O=${2:-out/periksa}; J=${JALAN:-0}; B=$(mktemp -d)
CHROME=${CHROME:-/usr/bin/google-chrome}
mkdir -p "$O"
npx remotion bundle src/index.ts --out-dir=$B --log=error </dev/null >/dev/null
k=0; for pr in "{\"jalan\":$J}" "{\"dekat\":true,\"cx\":0.45,\"jalan\":$J}" "{\"dekat\":true,\"cx\":-0.45,\"jalan\":$J}"; do
  for i in 0 1 2 3; do npx remotion still $B UjiTokoh $B/$k-$i.png --frame=$i --props="$pr" --gl=angle --browser-executable=$CHROME --log=error </dev/null >/dev/null 2>&1 & done; wait; k=$((k+1)); done
ffmpeg -nostdin -loglevel error -y $(for k in 0 1 2; do for i in 0 1 2 3; do echo -i $B/$k-$i.png; done; done) -filter_complex "[0][1][2][3]hstack=4,scale=1080:-1[a];[4][5][6][7]hstack=4,scale=1080:-1[b];[8][9][10][11]hstack=4,scale=1080:-1[c];[a][b][c]vstack=3" "$O/$N.png"
rm -rf $B; echo "$O/$N.png"
