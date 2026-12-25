# PhysioMatch: die Praxis in 3D

Eine 3D-Praxis für die Lern-App PhysioMatch. Sie ersetzt die gezeichneten Räume und benutzt dabei Spielstand, Regeln und Server der App unverändert weiter: 13 Räume, 11 Einrichtungsstile, über 80 Möbel, 23 Frisuren, Tag und Abend, ein Haus, das mit jedem neuen Raum wächst.

![Das Haus am Abend](bilder/haus.webp)

| Behandlungsraum am Abend | Anmeldung am Tag |
|---|---|
| ![Behandlungsraum](bilder/behandlung-abend.webp) | ![Anmeldung](bilder/anmeldung.webp) |
| **Trainingsraum** | **Schwimmbad** |
| ![Trainingsraum](bilder/training.webp) | ![Schwimmbad](bilder/schwimmbad.webp) |

Alles ist aus Code entstanden: Die Modelle baut Blender aus Python-Skripten, die Bewegungen rechnet der Browser. Fremde Modelle stecken nicht darin.

**Du bist ein Agent und sollst damit weiterarbeiten?** Lies [AGENTS.md](AGENTS.md), dort stehen Aufbau, Befehle und Fallen.

## Was drin ist

| Ordner | Inhalt |
|---|---|
| `site/` | Fertig gebaut für den Browser: `praxis3d.js` (Verbindung zur App), `praxis3d/welt.js` (3D-Welt), `praxis3d/a/` (Modelle, Oberflächen, Licht), `praxis3d/b/` (Bilder für Shop, Team und Gäste), `fonts/` |
| `einbau/` | Skript, das die 3D-Praxis in die App einträgt |
| `praxis3d/src/` | Quellen der 3D-Welt (JavaScript, PlayCanvas) |
| `praxis3d/blender/` | Quellen aller Modelle, Oberflächen und Lichtkarten (Python für Blender 4.5) |
| `praxis3d/tools/` | Bauen, Verpacken, Fotografieren, Testen |
| `anmeldeseite/` | Neue Anmeldeseite mit dem Haus als Bild, unabhängig vom Rest |
| `docs/` | [Einbau](docs/einbau.md), [Aufbau der 3D-Welt](docs/architektur.md), [Modelle bauen](docs/blender.md) |

## Was fehlt, und warum

Dieses Repo ist öffentlich. Deshalb stehen hier **nicht**: der Code der App selbst, ihre Lerninhalte (Texte und Abbildungen aus einem Buch), Konten, Zugangsdaten und Angaben zu Servern. Für den Einbau brauchst du also die App, für alles andere nicht.

**Bitte haltet das in Forks und Beiträgen genauso.**

## Ansehen, ohne die App

Voraussetzung ist Node 22.12 oder neuer.

```bash
cd praxis3d
npm ci
npm run ansehen
```

Dann im Browser zum Beispiel:

- `http://127.0.0.1:8797/?raum=1&zeit=nacht` zeigt einen Raum (Nummern 1 bis 13)
- `http://127.0.0.1:8797/?haus=1&zeit=tag` zeigt das ganze Haus
- `http://127.0.0.1:8797/?raum=1&stil=arcade` zeigt einen Einrichtungsstil: `cozy`, `med`, `gruen`, `modern`, `alt`, `surf`, `gasse`, `baum`, `wasser`, `arcade`, `all`

Drehen mit einem Finger oder der Maus, zoomen mit zwei Fingern oder dem Mausrad, Boden und Möbel antippen.

## In die App einbauen

```bash
node einbau/einbau.mjs /pfad/zur/app/site-exp                # prüft nur, ändert nichts
node einbau/einbau.mjs /pfad/zur/app/site-exp --schreiben    # baut ein
```

Gemeint ist der Web-Ordner mit der vollen Praxis (Labor). Das Skript sucht 24 kurze Stellen in `app.js`, `avatar.js` und `index.html`. Nur wenn alle eindeutig passen, schreibt es, sonst nennt es die fehlenden zum Eintragen von Hand. Einzelheiten und die Ergänzungen für den Server stehen in [docs/einbau.md](docs/einbau.md).

Ohne WebGL2 oder nach einem dauerhaften Fehler zeichnet die App wieder die alte Praxis. Mit `?praxis=2d` in der Adresse lässt sich das erzwingen.

## Geprüft

- **Einbau:** an einer frischen Kopie der App vom Stand `4330e0a`. Ergebnis gleich wie in der laufenden Testkopie.
- **Bauen:** `npm ci` und `node tools/bau.mjs` ergeben `welt.js` Byte für Byte wie hier abgelegt.
- **Bedienung:** Einführung für neue Spieler, Behandeln, Einkaufen, Einrichten, Figur gestalten und Besuche, im Browser in Handygröße automatisch durchgespielt.
- **Tempo:** Android-Handy mit Mali-G715: 60 Bilder pro Sekunde in voller Auflösung der mittleren Stufe (Behandlungsraum 1 und Anmeldung). Intel-Grafik von 2013: 15 bis 30.

**Nicht geprüft:** iPhone und iPad, Firefox, schwache Handys. Die Stufe passt sich zwar selbst an, gesehen hat das dort aber noch niemand.

## Rechte

Der Betreiber von PhysioMatch und sein Agent dürfen alles in diesem Repo benutzen, ändern und weiterentwickeln, auch auf seiner Seite einsetzen. Für alle anderen gibt es bisher keine Lizenz. Fremde Bestandteile (PlayCanvas, meshoptimizer, Schriften) und ihre Lizenzen: [LIZENZEN.md](LIZENZEN.md).
