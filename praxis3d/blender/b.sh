#!/usr/bin/env bash
# Blender ohne Fenster auf diesem Rechner, knappe Ausgabe:  blender/b.sh raum1.py r1a backen
# BLENDER = Pfad zu Blender 4.5 (sonst „blender“ aus dem Suchpfad)
B=${BLENDER:-blender}; command -v "$B" >/dev/null || { echo "Blender nicht gefunden, BLENDER=/pfad/zu/blender setzen"; exit 9; }
if command -v free >/dev/null; then frei=$(free -m | awk 'NR==2{print $7}'); [ "$frei" -lt 700 ] && { echo "Zu wenig Speicher frei: $frei MB"; exit 9; }; fi
S=$1; shift; cd "$(dirname "$0")/.."
nice -n 5 "$B" -b --python-exit-code 1 -P "blender/$S" -- "$@" 2>&1 | grep -v -E '^Fra:|^Saved:|^Time:|^$|Blender 4.5|Blender quit|INFO|^Info: Baking|DeprecationWarn' | tail -${LINES_MAX:-40}
exit ${PIPESTATUS[0]}
