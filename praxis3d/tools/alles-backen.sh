#!/usr/bin/env bash
# Alle Modelle, Oberflächen und Lichtkarten neu erzeugen und verpacken: tools/alles-backen.sh hier|fern
# Gemessen auf zwei Kernen eines alten Xeon: Modelle zusammen 6 Minuten, Licht für 13 Räume knapp 40 Minuten.
set -e; cd "$(dirname "$0")/.."; WO=${1:?hier oder fern}
L=("leute.py koerper backen" "leute.py haare backen" "leute.py hand backen" "raum1.py r1a backen" "raum1.py r1b backen" "raum2.py r2 backen" "raum2.py r4 backen" "raum3.py r6 backen" "raum3.py r7 backen" "raum3.py r3 backen" "raum4.py r5 backen" "raum4.py r13 backen" "raum4.py tiere backen" "raum4.py einbau backen" "raum4.py draussen backen" "huelle.py kacheln")
for r in r1 r2 r3 r4 r5 r6 r7 r8 r9 r10 r11 r12 r13; do L+=("huelle.py raeume $r"); done
if [ "$WO" = fern ]; then tools/fern.sh "${L[@]}"; else for a in "${L[@]}"; do set -- $a; echo "== $a"; blender/b.sh "$@"; done; fi
node tools/pack.mjs
