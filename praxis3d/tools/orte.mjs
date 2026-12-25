// Gemeinsame Orte der Werkzeuge.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const HIER = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
/** Web-Dateien (praxis3d.js, praxis3d/): PX_SITE, sonst ../app/site (App liegt daneben), sonst ../site (nur dieses Paket) */
export const SITE = path.resolve(process.env.PX_SITE || path.join(HIER, fs.existsSync(path.join(HIER, '../app/site')) ? '../app/site' : '../site'));
export const SHOTS = path.join(HIER, '../shots');
/** Aussehen der Figuren: test/looks.json (mit tools/looks.mjs aus der App geholt), sonst die mitgelieferten Beispiele */
export const LOOKS = ['looks.json', 'beispiel.json'].map((x) => path.join(HIER, 'test', x)).find((x) => fs.existsSync(x));
