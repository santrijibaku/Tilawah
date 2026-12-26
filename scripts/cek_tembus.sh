#!/bin/bash
# Cek tembus otomatis (three-mesh-bvh): render kecil tiap N frame lalu tampilkan laporan benda yang saling menembus.
# Pakai: bash scripts/cek_tembus.sh <bundle> <Komposisi> [tiap=10] [dari-sampai]
set -e
B=$1; C=$2; N=${3:-10}; R=${4:-}
OUT=$(mktemp -d)
ARG=(); [ -n "$R" ] && ARG=(--frames="$R")
npx remotion render "$B" "$C" "$OUT/cek.gif" --codec=gif --every-nth-frame="$N" --scale=0.1 --props='{"cekTembus":true}' \
  --gl=angle --browser-executable=/usr/bin/google-chrome --log=verbose "${ARG[@]}" 2>&1 | grep -o "TEMBUS f=.*\|CEK f=.*" | sed 's/\x1b\[[0-9;]*m//g' | sort -t= -k2 -n -u > "$OUT/lapor.txt" || true
grep -c "^CEK" "$OUT/lapor.txt" | xargs echo "frame diperiksa:"
grep "^TEMBUS" "$OUT/lapor.txt" | sed 's/ f=[0-9]* / /; s/ @.*//' | sort | uniq -c | sort -rn | head -40
echo "rincian per frame: $OUT/lapor.txt"
