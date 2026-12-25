// Baut die 3D-Praxis in eine Kopie der App ein.
//   node einbau/einbau.mjs <Web-Ordner der App>                         nur prüfen, nichts ändern
//   node einbau/einbau.mjs <Web-Ordner der App> --schreiben             einbauen
//   … --server=<Pfad zu server.js>   Dateitypen, langer Cache und gepackte Dateien im Server
//   … --schriften                    Schriften selbst ausliefern statt von Google laden
//   … --melden                       Bildrate und Grafikchip an den eigenen Server schicken (braucht --server)
// Geändert wird erst, wenn jede Stelle genau einmal gefunden ist. Vorher entsteht von jeder Datei eine Sicherung *.vor-3d.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process'; import { stempeln } from './fassung.mjs';
const HIER = path.dirname(fileURLToPath(import.meta.url)), QUELLE = [process.env.PX_SITE, path.join(HIER, '../site'), path.join(HIER, '../app/site')].find((x) => x && fs.existsSync(path.join(x, 'praxis3d.js'))), A = process.argv.slice(2), hat = (x) => A.includes('--' + x), ziel = A.find((x) => !x.startsWith('--')), server = A.find((x) => x.startsWith('--server='))?.slice(9), schreiben = hat('schreiben');
const raus = (t) => { console.error(t); process.exit(1); }; if (!ziel) raus('Aufruf: node einbau/einbau.mjs <Web-Ordner der App> [--schreiben] [--server=…/server.js] [--schriften] [--melden]'); if (hat('melden') && !server) raus('--melden braucht --server=<Pfad zu server.js>');
for (const f of ['app.js', 'avatar.js', 'index.html', 'praxis-anim.js', 'praxis-figur.js', 'praxis-raum.js']) if (!fs.existsSync(path.join(ziel, f))) raus(`${f} fehlt in ${ziel}. Gemeint ist der Ordner mit der vollen Praxis (Labor), nicht die Hauptversion mit der Ankündigung.`);
const gruppen = new Set(['praxis', ...(hat('schriften') ? ['schriften'] : []), ...(server ? ['server'] : []), ...(hat('melden') ? ['melden'] : [])]), S = JSON.parse(fs.readFileSync(path.join(HIER, 'stellen.json'), 'utf8')).filter((s) => gruppen.has(s.gruppe)), zaehl = (t, x) => t.split(x).length - 1;
let fehlt = 0, offen = 0; const neu = new Map(); for (const datei of new Set(S.map((s) => s.datei))) {
  const p = datei === 'server.js' ? path.resolve(server) : path.join(ziel, datei), t = fs.readFileSync(p, 'utf8'), tun = [];
  for (const s of S.filter((x) => x.datei === datei)) { const n = zaehl(t, s.alt), da = t.includes(s.neu); const stand = da ? 'schon drin' : n === 1 ? 'passt' : n ? `kommt ${n}-mal vor` : 'nicht gefunden'; if (!da && n === 1) { tun.push({ von: t.indexOf(s.alt), s }); offen++; } else if (!da) { fehlt++; s.offen = stand; } console.log(`${(da || n === 1 ? '  ' : '! ') + datei.padEnd(11)} ${stand.padEnd(15)} ${s.was}`); }
  tun.sort((a, b) => b.von - a.von); let u = t, letzte = Infinity; for (const { von, s } of tun) { if (von + s.alt.length > letzte) raus(`${datei}: zwei Stellen überlappen sich bei „${s.was}“`); u = u.slice(0, von) + s.neu + u.slice(von + s.alt.length); letzte = von; } if (u !== t) neu.set(p, { t, u });
}
if (fehlt) { console.log(`\n${fehlt} Stellen passen nicht zu deinem Stand der App. Bitte von Hand eintragen, danach meldet das Skript „schon drin“:`); for (const s of S.filter((x) => x.offen)) console.log(`\n── ${s.datei}, früher Zeile ${s.zeile}: ${s.was}\nalt: ${s.alt}\nneu: ${s.neu}`); process.exit(1); }
if (!schreiben) { console.log(offen ? `\nAlles passt, ${offen} Stellen sind offen. Einbauen mit --schreiben.` : '\nAlles ist schon eingebaut. --schreiben erneuert die 3D-Dateien.'); process.exit(0); }
for (const [p, { t, u }] of neu) { if (!fs.existsSync(p + '.vor-3d')) fs.writeFileSync(p + '.vor-3d', t); fs.writeFileSync(p, u); }
fs.copyFileSync(path.join(QUELLE, 'praxis3d.js'), path.join(ziel, 'praxis3d.js')); fs.cpSync(path.join(QUELLE, 'praxis3d'), path.join(ziel, 'praxis3d'), { recursive: true }); if (hat('schriften')) fs.cpSync(path.join(QUELLE, 'fonts'), path.join(ziel, 'fonts'), { recursive: true });
const v = stempeln(ziel, hat('melden')); for (const p of [...neu.keys(), path.join(ziel, 'praxis3d.js')].filter((x) => x.endsWith('.js'))) { const r = spawnSync(process.execPath, ['--check', p], { encoding: 'utf8' }); if (r.status) raus(`Schreibfehler in ${p}:\n${r.stderr}`); }
console.log(`\nEingebaut: ${neu.size} Dateien geändert, 3D-Dateien kopiert, Fassung ${v}. Sicherungen liegen daneben als *.vor-3d.`);
