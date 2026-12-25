# Aufbau der 3D-Welt

## Datenfluss

```
Server ──/api/praxis──▶ app.js: pxFull(d) ──PX3.zeig(root, d, …)──▶ praxis3d.js: daten(d) ──Welt.setze(…)──▶ Haus, Räume, Leben
                           ▲                                                                                      │
                           └────────── PX3APP (Aktionen der App) ◀── praxis3d.js ◀── handler (Tipp, Ziehen, …) ───┘
```

Die App bleibt Herrin über Spielstand und Regeln. Die 3D-Welt bekommt bei jeder Änderung den ganzen Zustand und gleicht sich selbst an: Neues erscheint mit einer kleinen Bewegung, Fehlendes verschwindet, Personen gehen zur Tür.

## Welt benutzen

```js
const w = new PX3Welt({ canvas, url: (f) => 'praxis3d/a/' + f, stufe /* low | mid | high, sonst selbst gewählt */, handler });
await w.start(); w.masse(breite, hoehe); w.raender(oben, unten); w.setze(d); w.zeigeRaum(1, true); w.an();
```

`d` beschreibt den ganzen Zustand:

```js
{ rooms: [1, 2, 4], naechster: 6,                        // vorhandene Räume, nächster (als Baustelle) oder null
  dinge: { 1: [{ id: 'bank', dx: 0, dy: 0 }, …] },       // Möbel je Raum, Versatz in Pixeln der alten Zeichnung; zweites Stück: id~2
  gold: false, stile: { 1: 'surf' },                     // Goldbank, Einrichtungsstil je Raum
  staff: [{ id, name, role: 'empfang' | 'physio' | 'azubi', look }], krank: { id: true },
  patienten: [{ id, name, look, satz, fall, ktr }],      // Reihenfolge = Plätze: erst Bänke, dann Wartezimmer
  me: 'Name', ich: look, ichDienst: true, katzen: [], katzeRaum: 7 }
```

`look` ist das Aussehen aus der App: `skin, hair, style, shirt, pants, shoe, eye, fem, belly, muscle, slim, bust, tee, tank, polo, shorts, beard, stache, glasses, acc, accC`. Farben als `#rrggbb`.

| Methode | Zweck |
|---|---|
| `setze(d)` | neuer Zustand |
| `zeigeRaum(id, sofort)`, `zeigeHaus(sofort)` | Ansicht wechseln |
| `masse(b, h)`, `raender(oben, unten)` | Größe der Fläche und was die Bedienung davon verdeckt |
| `an()`, `aus()`, `sparen(ja)` | laufen, anhalten, hinter einem offenen Fenster langsam zeichnen |
| `einrichten(ja)` | Möbel lassen sich ziehen |
| `uhr()`, `festZeit = 'tag' \| 'nacht' \| null` | Tageszeit, Schnee und Schmuck nach Datum |
| `feier()`, `glanz(id)`, `emote(pose, zeichen)` | Konfetti, neues Möbel hervorheben, eigene Figur |
| `portrait(look, { ganz })` | Bild einer Figur als Data-URL, wird zwischen zwei Bildern aufgenommen |
| `umkleide(look)`, `umkleide(null)` | nur eine Figur auf dem Podest, für den Editor |
| `schirm(x, y, z)` | Punkt im Raum → Ort auf der Fläche |
| `wechsel()` | andere Praxis (Besuch): alles abräumen |

`handler` bekommt: `schilder(liste)` in jedem Bild mit Ort und Text aller Namen und Sprechblasen, `geladen(raum)`, `raum(id, gesperrt)`, `person(schlüssel, daten)`, `ding(id, name)`, `boden()`, `gewaehlt(id)`, `losgelassen()`, `platziert(id, raum, dx, dy)`, `text(name)` für den Spruch zu einem Möbel, `ton(name)`. Gibt `person` oder `ding` `true` zurück, macht die Welt selbst nichts mehr.

## Maße und Achsen

- 1 Einheit = 1 Meter. Raum: 5,4 breit, 4,8 tief, 3,0 hoch, Ursprung in der Mitte des Bodens.
- Browser: y nach oben, **+z zur Kamera**. Blender: z nach oben, **−y nach vorn**. Beim Export wird (x, y, z) zu (x, z, −y).
- Raster im Haus: 5,68 breit, 3,24 hoch. Welche Räume in welchem Stock liegen, steht in `STOCK` (`haus.js`).
- `info.json` enthält je Möbel den Satz, die Drehpunkte der Unterteile und den Kasten zum Antippen, in Blender-Achsen.

## Räume, Stile, Plätze (`raum.js`)

- `RAUM[id]`: `h` Hülle, `fe` Fenster, `tu` Tür, `vt` Höhe der Vertäfelung, `boden` und `wand` als [Oberfläche, Farbe], `mu` Wandmuster, `tep` Teppichfarbe, `saetze` Modellsätze, die dieser Raum braucht.
- Oberflächen: `dielen, fisch, fliese, metro, mosaik, gummi, latten, ziegel, putz`. Sie sind weiß gemalt und werden eingefärbt.
- Wandmuster `mu: [Nummer, Dichte, Stärke, Farbe]`: 1 Streifen, 2 Punkte, 3 Blätter, 4 Fächer, 5 Blüten, 6 Rauten, 7 Wellen.
- `STIL[name]` überschreibt Boden, Wand, Muster, Holzwerk, Vorhänge, Teppich, Ausblick (`aus`), Lichtfarbe und Neonlicht. Ausblicke: `dorf, wald, meer, stadt, neonstadt, unterwasser, weltraum, gasse`, gemalt im Shader in `effekte.js`.
- `PLATZ[raum][ding] = [x, z, Drehung, Art, y]`. Art: `b` Boden, `h` hinten, `l` links, `r` rechts, `d` Decke. `FEST` listet, was immer da ist.

## Figuren (`leute.js`, `leben.js`)

Ein Körper für alle. Im Modell trägt jeder Punkt eine Nummer von 0 bis 15 (Haut, Wange, Hemd, Ärmel, Hose, Wade, Schuh, Sohle, Haar, Kragen, Auge, Glanz, Mund, Braue, Zierde, Zunge), die Farbe kommt aus der Palette der Person. Statur entsteht durch Skalieren einzelner Knochen, Frisuren und Mützen hängen am Kopfknochen.

`POSE[name](P, t, m)` setzt die Winkel aller Knochen in Grad für die Zeit `t`. Übergänge blendet `Mensch.setze(name, dauer)` weich. Hände greifen über `ikL` und `ikR` nach Punkten in der Welt, zum Beispiel beim Behandeln.

`Leben.plan(d)` verteilt alle auf Räume und Rollen (`patient, physio, empfang, azubi, wartet, pause, sport, sauna, sonnt, kurs, schwimmt, ich`), `start()` gibt jeder Rolle ihr Verhalten. `Wege` sucht auf einem 15-cm-Raster um die Möbel herum. `AKT[ding]` beschreibt, wie ein Gerät benutzt wird: Pose, Versatz, Dinge für die Hand.

## Licht und Material

- **Lichtkarten:** je Raum eine für den Tag und eine für den Abend, in Blender gerechnet, gespeichert als √(Licht / 4). Der Shader blendet zwischen beiden.
- **Möbel:** Umgebungslicht aus einem gemalten Rundumbild, eine Sonne mit Schatten, höchstens drei weitere Lampen. Im Alphakanal der Farbtafel steht, was selbst leuchtet (1 = nichts).
- **Haus:** keine Lampen. Warmes Licht in den Räumen kommt aus `uInnen`, Laternenschein aus gemalten Flecken.
- **Seitenwand:** Steht die Kamera außerhalb, verwirft der Wandshader diese Seite, und alles, was daran hängt, wird ausgeblendet.

## Tempo

| Stufe | Auflösung | Schatten | Nachbearbeitung |
|---|---|---|---|
| `low` | bis 1,2-fach | 1024 | keine |
| `mid` | bis 1,6-fach | 2048 | Glühen, Farbabstimmung, 4-fach Kantenglättung |
| `high` | bis 2-fach | 2048, jedes Bild | dazu Umgebungsverdeckung |

`rateStufe()` wählt nach Grafikchip, danach senkt `Tempo` bei weniger als rund 32 Bildern pro Sekunde erst die Auflösung, dann die Stufe. Raumansicht: etwa 80 Zeichenaufrufe, Haus: etwa 540 mit vereinfachten Modellen. Modelle laden je Raum, das ganze Haus lädt alle (21 MB). Der erste Raum braucht rund 10 MB.
