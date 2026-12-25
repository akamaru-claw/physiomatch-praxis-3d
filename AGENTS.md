# Anleitung für Agenten

Ziel dieses Repos: Du sollst die 3D-Praxis verstehen, in die App einbauen, nachbauen und weiterentwickeln können, ohne nachfragen zu müssen. Reihenfolge zum Einlesen: diese Datei, dann je nach Aufgabe `docs/einbau.md`, `docs/architektur.md` oder `docs/blender.md`.

## Regeln

1. **Öffentliches Repo.** Hier hinein gehören nie: App-Code über die kurzen Einbaustellen hinaus, Lerninhalte aus dem Buch, Nutzerdaten, Zugangsdaten, Serveradressen.
2. **Erst prüfen, dann schreiben.** `einbau.mjs` ohne `--schreiben` laufen lassen. Die App vorher committen.
3. **Tests nur gegen eine Kopie der App** mit eigener Datenbank. `spieltest.mjs` und `ausbau.cjs` kaufen, verschieben und behandeln wirklich.
4. **Gebautes gehört dazu.** Nach Änderungen in `src/` immer `node tools/bau.mjs`, nach neuen Modellen `node tools/pack.mjs <satz>`, und `site/` mit einchecken.
5. **Ansehen, nicht vermuten.** Jede sichtbare Änderung mit `tools/bild.mjs` fotografieren und das Bild wirklich anschauen, Tag und Abend, Raum und Haus.

## Karte

| Datei | Aufgabe |
|---|---|
| `site/praxis3d.js` | Verbindung zur App. Übersetzt den Spielstand in Weltdaten (`daten()`), hängt die Zeichenfläche ein (`zeig()`), Namensschilder, Umkleide, Portraits, Rückfall auf 2D. Wird von Hand geschrieben, nicht gebaut |
| `src/main.js` | `Welt` und `Kamera`: Raum- und Hausansicht, Zeigen, Ziehen, Zoomen, Umkleide, Portraits |
| `src/raum.js` | Räume, Stile, Standplätze, einzelne Möbel, bewegte Teile, Seitenwand ausblenden |
| `src/leben.js` | Wer ist wo und tut was: Belegung, Wegesuche, Behandlung, Geräte, Tiere, Sprüche |
| `src/leute.js` | Figuren: Farben, Statur, Frisuren, alle Bewegungen (`POSE`), Hände per IK, Tiere |
| `src/haus.js` | Haus, Stockwerke, Dach, Garten, Schnee |
| `src/effekte.js` | Partikel, Schatten- und Lichtflecken, Ausblick aus den Fenstern, Himmel |
| `src/motor.js` | PlayCanvas starten, Qualitätsstufen, Licht, Shader, Laden von Modellen |
| `blender/lib.py`, `werk.py` | Formen, gemalte Materialien, Backen, Export |
| `blender/raum1.py` bis `raum4.py` | alle Möbel, Tiere, Einbauten, Garten |
| `blender/leute.py` | Körper, Frisuren, Bärte, Brillen, Mützen, Dinge für die Hand |
| `blender/huelle.py` | Raumhüllen, Lichtkarten, nahtlose Oberflächen |

Namen im Code sind deutsch (Welt, Raum, Ding, Leben, Akteur). Die Zeilen sind lang, dafür gibt es wenige Dateien.

## Befehle (im Ordner `praxis3d/`)

```bash
npm ci                                        # einmalig; ohne Browser-Tests: npm ci --omit=dev
node tools/bau.mjs                            # src/ → site/praxis3d/welt.js  (--dev = lesbar)
node tools/testserver.mjs 8797                # Testseite auf 127.0.0.1
node tools/bild.mjs "raum=7&zeit=nacht" --aus=pause --dpr=1   # Foto nach ../shots/3d/pause-1.png
node tools/tempo.mjs "raum=1&stufe=mid" "haus=1&stufe=mid"    # Millisekunden pro Bild, ungebremst
blender/b.sh raum3.py r7 vorschau sofa,tisch  # schnelles Bild einzelner Möbel → build/vorschau/r7.png
blender/b.sh raum3.py r7 backen               # ganzen Satz backen → build/models/
node tools/pack.mjs r7                        # verpacken → site/praxis3d/a/
```

Testseite, Parameter: `raum`, `haus=1`, `zeit=tag|nacht`, `stil`, `stufe=low|mid|high`, `rooms=1,2,4` (vorhandene Räume), `next=6` (nächster, noch gesperrt), `leer=1` (kaum Möbel), `ohne=kamin,lampe`, `dazu=<ding>`, `edit=1`, `az`/`nei`/`zoom`/`px`/`py`/`pz` (Kamera), `schild=0` (keine Namen), `posen=1` (alle Bewegungen nebeneinander, mit `raum=4&leer=1`).

Umgebung: `CHROM` (Chrome-Programm), `PUPPET` (Pfad zu puppeteer), `GRAFIK=software` (ohne Grafikkarte, langsam), `BLENDER` (Pfad zu Blender 4.5), `PX_SITE` (anderer Zielordner).

## Typische Aufgaben

| Aufgabe | Wo |
|---|---|
| Neues Möbel | `docs/blender.md`, Abschnitt „Ein neues Möbel“ |
| Möbel anders hinstellen | `PLATZ` (kaufbar) oder `FEST` (immer da) in `src/raum.js` |
| Neuer Einrichtungsstil | `STIL` in `src/raum.js`, kein Blender nötig |
| Farben eines Raums | `RAUM` in `src/raum.js` |
| Neue Bewegung | `POSE` in `src/leute.js`, benutzen über `AKT` in `src/leben.js` |
| Sprüche der Figuren | `src/leben.js`, Suche nach `a.sag(` |
| Neue Frisur | Funktion in `blender/leute.py`, Zuordnung `FRISUR` in `src/leute.js` |
| Knöpfe und Schilder über der Szene | CSS am Ende von `site/praxis3d.js` |
| Neuer Raum | `docs/blender.md`, Abschnitt „Ein neuer Raum“ |

## Fallen, in die wir schon getappt sind

- **Geteilte Netze:** PlayCanvas zählt Benutzer eines Netzes. Wird der letzte Raum abgeräumt, der ein gemerktes Netz benutzt, wird es gelöscht und die nächste Szene friert ein. Gemerkte Netze darum einmal mit `incRefCount()` festhalten.
- **Knochenachsen:** Blender exportiert Knochen mit z nach oben. `pack.mjs` dreht sie auf Spielachsen. Ohne das sitzen Haare, Hände und Körpermaße falsch.
- **Koordinaten der Lichtkarte:** `prune` wirft „unbenutzte“ UV-Sätze weg. Bei Raumhüllen ist `keepAttributes: true` nötig, sonst ist der Raum schwarz.
- **Texturen nicht spiegeln:** glTF zählt v von oben. Bilder ohne `flipY` laden, für Höhen an der Wand `1.0 - v` nehmen.
- **Echte Lichtquellen kosten am meisten.** Neben der Sonne gibt es genau drei, die Welt vergibt sie an die stärksten Lampen des gezeigten Raums (`Welt.lichter()`). Neue Lampen mit `Raum.lampe()` anmelden, nie selbst ein `light` anlegen. Im Haus leuchten nur Lichtkarten, `uInnen` und gemalte Lichtflecken.
- **Backen immer den ganzen Satz.** Mit einer Namensliste enthielte die Datei nur diese Möbel.
- **`praxis3d.js` neu einhängen:** Die App baut die Praxis nach jeder Aktion neu auf. Die Zeichenfläche bleibt dieselbe und wird nur umgehängt. Wer sie neu erzeugt, verliert nach einigen Wechseln den WebGL-Kontext.
- **Speicher auf Handys:** Große Farbtafeln werden dort halbiert (`kleiner()` in `motor.js`). Ohne das passt das ganze Haus nicht sicher in den Grafikspeicher.
- **Rundung beim Verschieben:** Der Spielstand kennt Pixel der alten Zeichnung. `Raum.ort()` und `Raum.versatz()` rechnen um, die Faktoren `PX_X`, `PX_Z`, `PX_H` nicht ändern, sonst rutschen gespeicherte Möbel.

## Ideen, die noch offen sind

- Porträts der Patienten im Behandlungsfenster, Raumliste, Schilder- und Stilauswahl sind noch gezeichnet.
- Weihnachtsschmuck und Schnee richten sich nach dem Datum (`Welt.uhr()`), Ostern oder Sommer gibt es noch nicht.
- Beim ersten Betreten eines Raums ist der Boden kurz einfarbig, bis seine Oberfläche geladen ist (`Lager.textur()` hat dafür `fertig`).
- Auf iPhone und schwachen Handys testen, siehe „Nicht geprüft“ im README.
