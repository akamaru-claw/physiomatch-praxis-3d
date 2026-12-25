#!/usr/bin/env bash
# Blender-Aufrufe nacheinander auf einem zweiten Rechner (SSH, Container, gedrosselt), Ergebnisse kommen nach build/ zurück:
#   tools/fern.sh "raum1.py r1a backen" "huelle.py raeume r1" …
# Einstellungen als Umgebung oder in praxis3d/.env.lokal (bleibt außerhalb des Repos): PX_FERN=benutzer@rechner  PX_FERN_DIR=bau
# Dort nötig: Docker, Blender 4.5 entpackt in ~/$PX_FERN_DIR/blender, Image „blender-bau“ (docker build -t blender-bau blender/)
cd "$(dirname "$0")/.."; [ -f .env.lokal ] && . ./.env.lokal; Z=${PX_FERN:?PX_FERN=benutzer@rechner setzen, oder blender/b.sh auf dem eigenen Rechner nehmen}; D=${PX_FERN_DIR:-bau}; S="ssh -o BatchMode=yes"; mkdir -p build; ok=0
$S "$Z" "mkdir -p $D/arbeit/blender $D/arbeit/build" && rsync -a -e "$S" --exclude __pycache__ blender/ "$Z:$D/arbeit/blender/" || exit 1
for a in "$@"; do set -- $a; P=$1; shift; t0=$(date +%s); $S "$Z" "set -o pipefail; docker run --rm --cpus ${PX_KERNE:-1.9} --cpu-shares 128 --memory 3500m -u \$(id -u):\$(id -g) -e HOME=/tmp -v ~/$D/blender:/b:ro -v ~/$D/arbeit:/w -w /w blender-bau /b/blender -b --python-exit-code 1 -P blender/$P -- $* 2>&1 | grep -E 'LICHT|EXPORT|GEBACKEN|KACHEL|DREIECKE|BILD|rror|line ' | cut -c1-240"; r=$?; [ $r = 0 ] || ok=1; echo "== $a: Ende mit $r nach $(( $(date +%s) - t0 )) s"; done
rsync -a -e "$S" --exclude '_t*.png' "$Z:$D/arbeit/build/" build/ || ok=1; exit $ok
