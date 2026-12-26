#!/usr/bin/env bash
# Ambil beberapa frame dari komposisi mana pun, digabung berjajar (cek cepat sebelum render penuh).
# Pakai: bash kit-3d/scripts/foto_frame.sh <Komposisi> "<frame1 frame2 ...>" [keluaran.png]
set -e
K=$1; L=$2; O=${3:-out/periksa/$K.png}; B=$(mktemp -d); CHROME=${CHROME:-/usr/bin/google-chrome}
mkdir -p "$(dirname "$O")"
npx remotion bundle src/index.ts --out-dir=$B --log=error </dev/null >/dev/null
n=0; for fr in $L; do npx remotion still $B $K $B/$n.png --frame=$fr --gl=angle --browser-executable=$CHROME --log=error </dev/null >/dev/null 2>&1 & n=$((n+1)); [ $((n%4)) = 0 ] && wait; done; wait
ffmpeg -nostdin -loglevel error -y $(for i in $(seq 0 $((n-1))); do echo -i $B/$i.png; done) -filter_complex "$(for i in $(seq 0 $((n-1))); do printf "[$i]scale=300:-1[s$i];"; done)$(for i in $(seq 0 $((n-1))); do printf "[s$i]"; done)hstack=$n" "$O"
rm -rf $B; echo "$O"
