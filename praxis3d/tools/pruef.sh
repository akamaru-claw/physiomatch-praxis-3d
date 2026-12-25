#!/usr/bin/env bash
# Baut alle Sätze nur zusammen (ohne Rendern) und meldet Fehler und Dreiecke.
cd "$(dirname "$0")/.."; for a in "$@"; do blender/b.sh "${a%%:*}.py" "${a##*:}" zaehlen 2>&1 | grep -E "DREIECKE|rror|line " | cut -c1-900; done
