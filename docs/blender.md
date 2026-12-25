# Modelle bauen

Alle Modelle, Oberflächen und Lichtkarten entstehen aus Python-Skripten in Blender 4.5 ohne Fenster. Eine Grafikkarte ist nicht nötig.

## Einrichten

Blender 4.5 von blender.org laden und entpacken, dann:

```bash
export BLENDER=/pfad/zu/blender
cd praxis3d && blender/b.sh raum1.py r1a zaehlen     # baut die Formen, druckt die Zahl der Dreiecke
```

Fehlen auf einem Server Bibliotheken: `blender/Dockerfile` listet, was Blender braucht. Mit `tools/fern.sh` lässt sich alles auf einem zweiten Rechner backen.

## Ablauf

```
Python-Funktion ──b.sh … backen──▶ build/models/<satz>.glb + .json ──pack.mjs──▶ site/praxis3d/a/<satz>.glb + info.json
```

| Datei | Sätze |
|---|---|
| `raum1.py` | `r1a`, `r1b` (Behandlungsraum 1) |
| `raum2.py` | `r2` (Anmeldung), `r4` (WC) |
| `raum3.py` | `r6` (Behandlungsräume), `r7` (Pausenraum), `r3` (Training) |
| `raum4.py` | `r5` (Sauna, Rotlicht), `r13` (Schwimmbad, Kursraum), `tiere`, `einbau` (Fenster, Tür, Vorhang, Schmuck), `draussen` (Garten, Dach) |
| `leute.py` | `koerper` → `mensch.glb`, `haare`, `hand` |
| `huelle.py` | `kacheln [name,…]` (Oberflächen), `raeume [r1,…]` (Hüllen und Lichtkarten) |

Betriebsarten für Möbelsätze: `zaehlen` (nur bauen, Sekunden), `vorschau [name,…]` (Bild nach `build/vorschau/<satz>.png`), `backen` (immer den ganzen Satz). Gemessen auf zwei alten Kernen: ein Satz 25 bis 35 Sekunden, eine Oberfläche etwa eine Minute, ein Raum mit beiden Lichtkarten 2 bis 4 Minuten. Alles auf einmal: `tools/alles-backen.sh hier`.

`backen` wirft einen Strahlensatz je Bildpunkt und malt daraus Schatten in Ritzen und helle Kanten in eine gemeinsame Farbtafel. Dazu kommen Tafeln für Relief und für Verdeckung, Rauheit und Metall.

## Ein neues Möbel

Beispiel: ein Hutständer für den Pausenraum (Raum 7, Satz `r7`).

**1. Form** in `blender/raum3.py`, Füße auf z = 0, Vorderseite nach −y:

```python
def hutstaender():
    holz = H('#b5783f'); p = [z(.20, .04, (0, 0, 0), holz), z(.024, 1.52, (0, 0, .03), holz)]
    for i in range(5): a = T_ * i / 5; p.append(t([(0, 0, 1.42), (S_(a) * .12, C_(a) * .12, 1.46), (S_(a) * .17, C_(a) * .17, 1.54)], .014, M(CHROM), 7, 6))
    return p + [k((.13, .15, .07), (.10, 0, 1.58), S('#5b3fd0'))]
```

und den Namen in `SAETZE['r7']` eintragen. Der Funktionsname ist der Name des Möbels. Bausteine aus `werk.py`:

- Formen: `q` Quader (Ort = Mitte), `z` Zylinder (Ort = Mitte der Unterseite), `k` Kugelform, `t` Schlauch durch Punkte, `ring`, `pl` Platte aus Umriss, `kissen`, `dreh` Drehkörper, `blatt`, `schrift`, `um` (verschieben und drehen)
- Materialien: `H` Holz, `S` Stoff, `P` Plastik, `M` Metall, `LK` Lack, `K_` Keramik, `L_` Leder, `GU` Gummi, `FE` Fell, `ST` Stein, `B` Blatt, `PA` Papier, `E` leuchtet
- Bewegliche Teile: statt einer Liste `{'': [Teile], 'rad@0,0,1.2': [Teile]}` zurückgeben. Das Unterteil dreht sich um den angegebenen Punkt und heißt im Browser `d.teile.rad`, bewegt wird es in `Raum.update()`.

**2. Ansehen, backen, verpacken:**

```bash
blender/b.sh raum3.py r7 vorschau hutstaender        # Bild anschauen, nachbessern
blender/b.sh raum3.py r7 backen && node tools/pack.mjs r7
```

**3. Hinstellen** in `src/raum.js`, Tabelle `PLATZ`, bei Raum 7: `hutstaender: [0.45, -2.05, 0]`. Steht es in einem Raum, der den Satz noch nicht lädt, den Satz in `RAUM[id].saetze` ergänzen.

**4. Benutzen** (freiwillig) in `src/leben.js`, in der Tabelle `AKT`: `hutstaender: { p: 'zeigt', o: [0, 0, 0.7, 180] }`, also Pose und Standort vor dem Möbel.

**5. Prüfen:**

```bash
node tools/bau.mjs && node tools/testserver.mjs 8797 &
node tools/bild.mjs "raum=7&zeit=tag&dazu=hutstaender" --aus=hut --dpr=1
```

**6. Shopbild:** `node tools/studio.mjs i-hutstaender && node tools/studio-packen.mjs` (der Testserver muss laufen).

**7. In der App** braucht das Möbel denselben Namen im Katalog von `praxis.js`, dazu Preis, Raum und Sterne.

## Eine neue Frisur

Funktion in `blender/leute.py` nach dem Muster von `bob()` oder `afro()`, in `HAARE` eintragen, `leute.py haare backen`, `pack.mjs haare`. In `src/leute.js` die Frisur der App in `FRISUR` zuordnen und in `UNTER_KAPPE` festlegen, was unter einer Mütze übrig bleibt. `haube(maske)` legt Haare auf den Kopf, `str_()` zieht Strähnen, `auf(x, y, z)` liefert Punkte knapp über der Kopfhaut.

## Ein neuer Raum

1. Eintrag in `RAEUME` (`huelle.py`): Fenster, Tür, Vertäfelung, Farben fürs Streulicht. `huelle.py raeume r14`, dann `pack.mjs huelle_r14 licht`.
2. Eintrag in `RAUM` (`raum.js`) mit denselben Fenstern und derselben Tür. Bei Türen in der rechten Wand haben beide dasselbe Vorzeichen, geprüft wird es am Bild.
3. `PLATZ`, `FEST` und in `haus.js` der Platz in `STOCK`.
4. Wer dort was tut: `Leben.plan()` und `start()` in `leben.js`.

## Farben abstimmen

Lichtkarten enthalten nur Licht, keine Farbe. Wand- und Bodenfarben in `raum.js` lassen sich also jederzeit ohne Blender ändern. Eher heller wählen, als es im Farbwähler richtig wirkt: Oberfläche, Lichtkarte und Farbabstimmung dunkeln zusammen ab.
