// Modelle aus Blender fürs Netz verpacken: Texturen als WebP, zweite Feinheitsstufe (_L1), Meshopt.
//   node tools/pack.mjs [name …]     Ergebnis: <site>/praxis3d/a/*.glb, *.webp, info.json (nur die genannten werden ersetzt)
import fs from 'node:fs'; import path from 'node:path';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, reorder, quantize, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import { HIER, SITE } from "./orte.mjs";
const SRC = path.join(HIER, 'build/models'), OUT = path.join(SITE, 'praxis3d/a');
if (!fs.existsSync(SRC)) { console.error('build/models fehlt: erst mit Blender backen (blender/b.sh raum1.py r1a backen)'); process.exit(1); }
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready; fs.mkdirSync(OUT, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), ext = (n) => ALL_EXTENSIONS.find((e) => e.EXTENSION_NAME === n);
const nur = process.argv.slice(2), will = (n) => !nur.length || nur.includes(n), infoF = path.join(OUT, 'info.json'), info = fs.existsSync(infoF) ? JSON.parse(fs.readFileSync(infoF)) : { dinge: {} };
// [Feinheit nah, Feinheit fern] als Anteil der Dreiecke, dazu erlaubte Abweichung
const STUFEN = { mensch: [.46, .15, .004, .02], haare: [.34, .11, .008, .035], def: [.72, .20, .0025, .02], hand: [.8, 0, .004, 0] };
const mb = (f) => (fs.statSync(f).size / 1024).toFixed(0).padStart(5) + ' KB';
let summe = 0;
for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith('.glb'))) {
  const n = f.slice(0, -4); if (!will(n)) continue; const src = path.join(SRC, f), doc = await io.read(src), huelle = n.startsWith('huelle_');
  for (const t of doc.getRoot().listTextures()) { const nm = (t.getName() || '').toLowerCase(), nor = /nor/.test(nm), orm = /orm/.test(nm), w = n === 'hand' ? 512 : n === 'mensch' ? 1024 : nor ? 1024 : orm ? 768 : 2048;
    t.setImage(new Uint8Array(await sharp(Buffer.from(t.getImage())).resize(w, null, { withoutEnlargement: true }).webp({ quality: nor ? 82 : orm ? 70 : 82, alphaQuality: 80, effort: 5, exact: true, smartSubsample: true }).toBuffer())).setMimeType('image/webp'); }
  if (n === 'mensch') { // Knochen auf Spielachsen drehen (Blender: z oben, −y vorn → y oben, +z vorn), sonst sitzen Haare, Maße und Drehungen falsch
    const skin = doc.getRoot().listSkins()[0], J = skin.listJoints(), welt = new Map(), geh = (k, p) => { const [x, y, z] = k.getTranslation(), t = [x, z, -y]; k.setTranslation(t).setRotation([0, 0, 0, 1]); const w = [p[0] + t[0], p[1] + t[1], p[2] + t[2]]; welt.set(k, w); k.listChildren().forEach((c) => J.includes(c) && geh(c, w)); };
    const wurzel = J.find((k) => k.getName() === 'root'); const [rx, ry, rz] = wurzel.getTranslation(); if (Math.hypot(rx, ry, rz) > 1e-4) throw new Error('Wurzel nicht im Ursprung'); geh(wurzel, [0, 0, 0]); if (welt.size !== J.length) throw new Error('Knochen fehlen'); const M = new Float32Array(J.length * 16); J.forEach((k, i) => { const w = welt.get(k); M.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -w[0], -w[1], -w[2], 1], i * 16); }); skin.getInverseBindMatrices().setArray(M);
  }
  if (doc.getRoot().listTextures().length) doc.createExtension(ext('EXT_texture_webp')).setRequired(true);
  await doc.transform(dedup(), weld(), prune({ keepAttributes: huelle, keepLeaves: true, keepSolidTextures: true }));
  let vor = 0, nach = 0, fern = 0; const S = STUFEN[n] || STUFEN.def, buf = doc.getRoot().listBuffers()[0];
  const kuerzen = (prim, anteil, fehler, von) => { const P = prim.getAttribute('POSITION').getArray(), I = von || new Uint32Array(prim.getIndices().getArray()), N = prim.getAttribute('NORMAL')?.getArray(); if (anteil >= 1) return I; const [r] = N ? MeshoptSimplifier.simplifyWithAttributes(I, P instanceof Float32Array ? P : new Float32Array(P), 3, N instanceof Float32Array ? N : new Float32Array(N), 3, [.25, .25, .25], null, Math.floor(I.length * anteil / 3) * 3, fehler, []) : MeshoptSimplifier.simplify(I, P, 3, Math.floor(I.length * anteil / 3) * 3, fehler); return r; };
  const idx = (I, nV) => doc.createAccessor().setType('SCALAR').setBuffer(buf).setArray(nV < 65535 ? new Uint16Array(I) : new Uint32Array(I));
  if (!huelle) for (const node of doc.getRoot().listNodes().filter((x) => x.getMesh())) {
    const mesh = node.getMesh(), L1 = S[1] ? doc.createMesh(mesh.getName() + '_L1') : null;
    for (const p of mesh.listPrimitives()) { const n0 = p.getAttribute('POSITION').getCount(); vor += p.getIndices().getCount() / 3; let nI = kuerzen(p, S[0], S[2]), fI = L1 && kuerzen(p, S[1] / S[0], S[3], new Uint32Array(nI)); nach += nI.length / 3;
      // nur die Punkte behalten, die nach dem Vereinfachen noch gebraucht werden (nah und fern teilen sie sich)
      const map = new Int32Array(n0).fill(-1); let nV = 0; for (const i of nI) if (map[i] < 0) map[i] = nV++; for (const s of p.listSemantics()) { const a = p.getAttribute(s), q = a.getArray(), z = a.getElementSize(), w = new q.constructor(nV * z); for (let i = 0; i < n0; i++) if (map[i] >= 0) for (let k = 0; k < z; k++) w[map[i] * z + k] = q[i * z + k]; p.setAttribute(s, doc.createAccessor().setType(a.getType()).setNormalized(a.getNormalized()).setBuffer(buf).setArray(w)); } nI = nI.map((i) => map[i]); if (fI) fI = fI.map((i) => map[i]); p.setIndices(idx(nI, nV));
      if (L1) { fern += fI.length / 3; const q = doc.createPrimitive().setMaterial(p.getMaterial()).setIndices(idx(fI, nV)); for (const s of p.listSemantics()) q.setAttribute(s, p.getAttribute(s)); L1.addPrimitive(q); } }
    if (L1) { const k = doc.createNode(node.getName() + '_L1').setMesh(L1).setMatrix(node.getMatrix()); if (node.getSkin()) k.setSkin(node.getSkin()); (node.getParentNode() || doc.getRoot().listScenes()[0]).addChild(k); }
  }
  await doc.transform(quantize({ pattern: huelle ? /^NORMAL/ : /^(NORMAL|TEXCOORD|WEIGHTS)/, quantizeNormal: 10, quantizeTexcoord: 13 }), prune({ keepAttributes: true, keepLeaves: true, keepSolidTextures: true }));
  doc.createExtension(ext('EXT_meshopt_compression')).setRequired(true).setEncoderOptions({ method: 'filter' });
  const out = path.join(OUT, f); await io.write(out, doc); summe += fs.statSync(out).size; console.log(n.padEnd(12), mb(src), '→', mb(out), huelle ? '' : `Dreiecke ${vor | 0} → ${nach | 0} / fern ${fern | 0}`);
  const j = path.join(SRC, n + '.json'); if (fs.existsSync(j)) for (const [d, v] of Object.entries(JSON.parse(fs.readFileSync(j)))) info.dinge[d] = { satz: n, t: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, { o: x.ort, a: x.min, b: x.max }])) };
}
fs.writeFileSync(infoF, JSON.stringify(info));
const web = async (q, z, w, guete) => { await sharp(q).resize(w).webp({ quality: guete, effort: 5, smartSubsample: true }).toFile(z); summe += fs.statSync(z).size; };
if (will('kachel')) for (const x of fs.readdirSync(SRC + '/kachel')) await web(`${SRC}/kachel/${x}`, `${OUT}/k_${x.replace('.png', '.webp')}`, /orm/.test(x) ? 384 : 768, /nor/.test(x) ? 84 : 80);
if (will('licht') && fs.existsSync(SRC + '/licht')) for (const x of fs.readdirSync(SRC + '/licht')) await web(`${SRC}/licht/${x}`, `${OUT}/l_${x.replace('.png', '.webp')}`, 512, 88);
console.log('zusammen', (summe / 1048576).toFixed(1), 'MB');
