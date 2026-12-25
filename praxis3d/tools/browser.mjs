// Chrome mit WebGL2 starten. Umgebung: PUPPET (Pfad zu puppeteer, sonst node_modules), CHROM (Chrome-Programm),
// GRAFIK=gpu|software, CHROMARG (weitere Schalter, mit | getrennt)
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const hole = createRequire(import.meta.url), darf = (f) => { try { fs.accessSync(f, fs.constants.R_OK | fs.constants.W_OK); return true; } catch { return false; } };
function puppeteer() { if (process.env.PUPPET) return hole(path.resolve(process.env.PUPPET)); try { return hole('puppeteer'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; throw new Error('puppeteer fehlt: „npm ci“ ausführen oder PUPPET=/pfad/zu/puppeteer setzen'); } }
/** Grafikkarte vorhanden? Ohne rechnet der Prozessor: richtig, aber langsam. Bilder pro Sekunde sagen dann nichts. */
export const GPU = process.env.GRAFIK ? process.env.GRAFIK !== 'software' : process.platform !== 'linux' || darf('/dev/dri/renderD128');
const SCHALTER = GPU ? { linux: ['--use-angle=gl-egl'], darwin: ['--use-angle=metal'], win32: ['--use-angle=d3d11'] }[process.platform] || [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
export function starteBrowser(mehr = []) {
  if (fs.existsSync('/proc/meminfo')) { const frei = Math.round(+fs.readFileSync('/proc/meminfo', 'utf8').match(/MemAvailable:\s+(\d+)/)[1] / 1024); if (frei < 900) throw new Error(`nur ${frei} MB Arbeitsspeicher frei, der Browser braucht etwa 900`); }
  if (!GPU) console.log('Hinweis: keine Grafikkarte gefunden, gerechnet wird mit dem Prozessor.'); const chrom = process.env.CHROM || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
  return puppeteer().launch({ ...(chrom ? { executablePath: chrom } : {}), headless: true, protocolTimeout: 240000, args: ['--no-sandbox', '--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', ...SCHALTER, ...mehr, ...(process.env.CHROMARG || '').split('|').filter(Boolean)] });
}
export const ANSICHT = { hoch: { width: 390, height: 844, isMobile: true, hasTouch: true }, klein: { width: 360, height: 640, isMobile: true, hasTouch: true }, quer: { width: 844, height: 390, isMobile: true, hasTouch: true }, pc: { width: 1280, height: 800 }, lang: { width: 540, height: 960 }, breit: { width: 1200, height: 750 } };
export const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=').slice(1).join('=') ?? d;
export const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
