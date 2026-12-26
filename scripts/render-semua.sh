#!/bin/bash
cd /home/user/Tilawah
B=--browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
for kp in "$@"; do
  k=${kp%:*}; p=${kp#*:}; o=out/asbab-$k-part-$p.mp4
  if npx remotion render AsbabNuzulKisah $o.tmp.mp4 --props="{\"kisah\":\"$k\",\"part\":$p${HALUS:+,\"halus\":true}}" $B --concurrency=4 --log=error >/dev/null 2>&1; then
    mv $o.tmp.mp4 $o; echo "OK $k $p $(ffprobe -v error -show_entries format=duration -of csv=p=0 $o) $(date +%H:%M)"
  else echo "GAGAL $k $p"; fi
done
echo SELESAI
