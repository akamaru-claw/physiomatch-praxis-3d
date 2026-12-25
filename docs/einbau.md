# Einbau in die App

## Kurzfassung

```bash
git -C /pfad/zur/app status                                   # sauber? sonst erst committen
node einbau/einbau.mjs /pfad/zur/app/site-exp                 # prüfen
node einbau/einbau.mjs /pfad/zur/app/site-exp --schreiben     # einbauen
```

Danach die Seite neu laden und die Praxis öffnen. Zurück geht es mit `git checkout` in der App oder über die Sicherungen `*.vor-3d`, die neben den geänderten Dateien liegen (nicht mit einchecken).

## Was das Skript tut

1. Es sucht jede Stelle aus `einbau/stellen.json`. Eine Stelle ist ein kurzer Ausschnitt (`alt`), der genau einmal vorkommen muss, und sein Ersatz (`neu`).
2. Passt etwas nicht, ändert es **nichts** und druckt die offenen Stellen mit `alt` und `neu`. Trag sie von Hand ein. Beim nächsten Lauf meldet das Skript dafür „schon drin“.
3. Mit `--schreiben` trägt es die Stellen ein, kopiert `praxis3d.js` und den Ordner `praxis3d/` in die App und setzt die Fassung. Sie hängt als `?v=…` an jeder 3D-Datei, damit nach einem Update nichts Altes im Browser bleibt.

Ein weiterer Lauf mit `--schreiben` ist jederzeit möglich, zum Beispiel nach neuen Modellen. Dann werden nur die 3D-Dateien erneuert.

## Schalter

| Schalter | Wirkung |
|---|---|
| `--schriften` | Schriften selbst ausliefern (`fonts/`) statt von Google laden |
| `--server=/pfad/zur/app/server.js` | Dateitypen für Modelle, ein Jahr Browser-Cache für Adressen mit `?v=`, fertig gepackte `.br`-Dateien |
| `--melden` | Die Praxis schickt alle 24 Sekunden, höchstens 15-mal je Seitenaufruf, Bildrate, Qualitätsstufe, Fenstergröße und Grafikchip an `/api/px3`. Der Server schreibt sie mit Benutzernamen ins Protokoll. **Voreinstellung: aus.** Nur einschalten, wenn die Nutzer davon wissen. Braucht `--server` |

Ohne `--server` läuft alles, nur lädt `welt.js` dann mit 3 MB statt 0,7 MB, falls davor nichts packt.

## Ausliefern mit gepackten Dateien

Nach dem Kopieren auf den Server oder in den Auslieferungsordner:

```bash
node praxis3d/tools/packen.mjs /pfad/zum/web-ordner           # legt .br neben .js, .css, .html, .json, .svg
```

Der Server nimmt eine `.br` nur, wenn sie nicht älter als das Original ist. Nach jeder Änderung also neu packen.

## Was sich in der App ändert

- **`index.html`:** `praxis3d.js` wird vor `app.js` geladen.
- **`app.js`:** `pxDrei()` fragt, ob 3D läuft. `window.PX3APP` stellt `praxis3d.js` Daten und Aktionen bereit. `pxFull()` setzt statt der Zeichnung einen unsichtbaren Platzhalter gleicher Größe ein, damit alle übrigen Berechnungen weiterlaufen, und ruft danach `PX3.zeig()` auf. Dazu kommen Weichen für Emotes, Einrichten, Einführung, Tagesgruß und Bilder in Shop, Team und Gästeliste.
- **`avatar.js`:** Der Figuren-Editor zeigt die Figur in 3D und benutzt Portraits für die Auswahl.

Am Spielstand, an der Datenbank und an den Regeln ändert sich nichts. Verschobene Möbel werden weiter über `/api/praxis/place` in den Pixeln der alten Zeichnung gespeichert, beide Ansichten passen also zusammen.

## Testen

Immer mit einer Kopie der App und einer eigenen Datenbank, nie mit der echten. Du brauchst darin ein Testkonto mit Admin-Rechten, das hat unbegrenzt Berrys. Sein Passwort kommt in eine Datei, die nicht im Repo liegt. Die volle Praxis liefert die App nur unter einem Namen, der mit `lernen.` anfängt. Lokal geht das mit `lernen.localhost`, das der Browser von selbst auf den eigenen Rechner legt.

```bash
export PWDATEI=/pfad/zur/passwortdatei
node praxis3d/tools/ausbau.cjs http://lernen.localhost:8790 Testkonto     # kauft alle Räume, Möbel und das Team
cd praxis3d
node tools/spieltest.mjs --url=http://lernen.localhost:8790 --nutzer=Testkonto --schritte=raum,runde,haus
node tools/spieltest.mjs --url=http://lernen.localhost:8790 --nutzer=Testkonto --schritte=raum,edit,patient,shop,zu,team,zu,gaeste,zu,freunde
node tools/spieltest.mjs --url=http://lernen.localhost:8790 --nutzer=NeuesKonto --schritte=raum,tour --n=44    # Einführung mit einem leeren Konto
```

Bilder landen in `shots/3d/`, Fehler aus der Browserkonsole stehen am Ende der Ausgabe. Weitere Schritte: `figur`, `login`, `r1` bis `r13`, `w1500` (warten), `hauszu`. Ansichten: `--ansicht=hoch|klein|quer|pc`.

## Anmeldeseite (unabhängig)

`anmeldeseite/index.html` ist eine fertige Seite ohne Platzhalter. Sie schickt Benutzername und Passwort als JSON an `/api/login`, mit der Kopfzeile `X-MT: 1` wie die bisherige. Zum Einsetzen:

1. `anmeldeseite/start/` in den Web-Ordner kopieren und unter `/start/…` **ohne Anmeldung** ausliefern, nur `.webp` und `.woff2`.
2. Den Inhalt von `index.html` unter `/login` ausliefern.
3. Ein Link zur Registrierung fehlt absichtlich, weil unsere Kopie keine hat. Bei Bedarf unter dem Knopf ergänzen.
