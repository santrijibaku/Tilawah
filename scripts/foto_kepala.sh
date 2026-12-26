# Foto kepala tokoh dari 4 arah (sorban dan peci). Jalankan dari folder repo.
S=${S:-/tmp/uji-kepala}; mkdir -p $S/tk; rm -rf $S/b8; npx remotion bundle src/index.ts --out-dir=$S/b8 --log=error </dev/null >/dev/null 2>&1
for p in false true; do for fr in 0 1 2 3; do npx remotion still $S/b8 UjiKepala $S/tk/h$p$fr.png --frame=$fr --props="{\"peci\":$p}" --gl=angle --browser-executable=/usr/bin/google-chrome --log=error </dev/null >/dev/null 2>&1 & done; done; wait
ffmpeg -nostdin -loglevel error -y $(for p in false true; do for fr in 0 1 2 3; do echo -i $S/tk/h$p$fr.png; done; done) -filter_complex "$(for i in 0 1 2 3 4 5 6 7; do echo -n "[$i]crop=700:700:190:610[c$i];"; done)[c0][c1][c2][c3]hstack=4[a];[c4][c5][c6][c7]hstack=4[b];[a][b]vstack,scale=1600:-1" $S/tk/kepala.png
