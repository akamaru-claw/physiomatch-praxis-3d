// Räume: Hülle mit Lichtkarten, Raumstile, Fenster und Tür, Möbel nach Spielstand, bewegte Teile.
import { pc, hex, clamp, lerp, sanft, dingStoff, raumStoff } from './motor.js';
import { ausblick, AUSSEN } from './effekte.js';
export const B = 5.4, T = 4.8, HO = 3.0, ZB = 5.68, ZH = 3.24; // Raummaß und Raster im Haus
const F = (a) => new Float32Array(a), S = Math.sin, C = Math.cos;
/** 390 Pixel der alten Ansicht = Raumbreite; Tiefe ist dort gestaucht. */
export const PX_X = B / 390, PX_Z = 0.0195, PX_H = 0.0125;

export const RAUM = {
  1: { h: 'r1', fe: [[-1.25, 1.62]], tu: ['h', 1.75], vt: 0.98, boden: ['dielen', '#e9c59a'], wand: ['putz', '#f6dfc4'], mu: [3, 2.1, 0.42, '#e3b48e'], tep: '#e2725b', saetze: ['r1a', 'r1b'] },
  2: { h: 'r2', fe: [[1.15, 1.62]], tu: ['h', -1.95], vt: 0.98, boden: ['fisch', '#e8c79c'], wand: ['putz', '#bfe3da'], mu: [4, 1.7, 0.45, '#8fcabd'], tep: '#ffc45c', saetze: ['r2'] },
  4: { h: 'r4', fe: [[1.8, 1.8]], tu: ['h', -1.95], vt: 1.3, boden: ['fliese', '#d5ecee'], wand: ['metro', '#ffe0d2'], mu: null, tep: '#7ad0c4', saetze: ['r4'] },
  6: { h: 'r6', fe: [[1.35, 1.62]], tu: ['h', -1.85], vt: 0.98, boden: ['dielen', '#e8bd92'], wand: ['putz', '#d6cff2'], mu: [6, 1.7, 0.5, '#b0a3e4'], tep: '#8f7bf0', saetze: ['r6', 'r1a'] },
  7: { h: 'r7', fe: [[0.3, 1.62]], tu: ['h', -1.95], vt: 0, boden: ['fisch', '#ecca9a'], wand: ['putz', '#ffdf9e'], mu: [1, 2.4, 0.4, '#f7c469'], tep: '#2bb5a8', saetze: ['r7', 'tiere'] },
  3: { h: 'r3', fe: [[-1.35, 1.72], [0.75, 1.72]], tu: ['h', 2.1], vt: 0, boden: ['gummi', '#a9b2cc'], wand: ['ziegel', '#e6b79c'], mu: null, tep: null, saetze: ['r3'] },
  8: { h: 'r8', fe: [[-1.35, 1.62]], tu: ['h', 1.85], vt: 0.98, boden: ['dielen', '#e2b48c'], wand: ['putz', '#ffc9bd'], mu: [2, 4.2, 0.5, '#f59f90'], tep: '#ff8ac0', saetze: ['r6', 'r1a'] },
  5: { h: 'r5', fe: [], tu: ['h', 2.0], vt: 0, boden: ['latten', '#e0bd90'], wand: ['latten', '#f0cfa0'], mu: null, tep: null, saetze: ['r5'], warm: 1 },
  9: { h: 'r9', fe: [], tu: ['h', -1.95], vt: 0.98, boden: ['dielen', '#c08a6a'], wand: ['putz', '#d98a78'], mu: [7, 1.5, 0.5, '#c26a5c'], tep: '#e2574c', saetze: ['r5', 'tiere'], rot: 1 },
  10: { h: 'r10', fe: [[0, 1.62]], tu: ['h', 1.95], vt: 0.98, boden: ['fisch', '#cfa274'], wand: ['putz', '#c2deb8'], mu: [3, 1.6, 0.5, '#93c088'], tep: '#4fae7a', saetze: ['r6', 'r1a'] },
  11: { h: 'r11', fe: [[-1.65, 1.72], [1.65, 1.72]], tu: ['r', 0.9], vt: 0, boden: ['fisch', '#efcfa4'], wand: ['putz', '#e4d0f6'], mu: [2, 2.2, 0.35, '#cdb0ec'], tep: null, saetze: ['r13', 'r3'] },
  12: { h: 'r12', fe: [[1.45, 1.72]], tu: ['h', -1.95], vt: 0, boden: ['gummi', '#9fb0d0'], wand: ['putz', '#a9cfe6'], mu: [7, 0.9, 0.5, '#7fb4d6'], tep: null, saetze: ['r3'] },
  13: { h: 'r13', fe: [[-1.5, 1.7], [1.1, 1.7]], tu: ['r', 1.5], vt: 0, boden: ['fliese', '#d8eef2'], wand: ['mosaik', '#e6f8fb'], mu: null, tep: null, saetze: ['r13', 'r5'], pool: 1 },
};
export const STIL = {
  cozy: { holz: '#fff6e8', vor: '#ef8f6d', aus: 'dorf' },
  med: { boden: ['fliese', '#d3ecea'], wand: ['putz', '#e4f5f2'], mu: [6, 2.4, 0.35, '#b5e0da'], holz: '#ffffff', vor: '#7fd3c8', tep: '#7fd3c8', aus: 'dorf', licht: [0.97, 1, 1.02] },
  gruen: { boden: ['fisch', '#e0b988'], wand: ['putz', '#a8cf95'], mu: [3, 1.5, 0.75, '#6fa860'], holz: '#f4f2df', vor: '#5fa05a', tep: '#6fb060', aus: 'wald' },
  modern: { boden: ['fliese', '#bcc4d4'], wand: ['putz', '#8a96bd'], mu: [1, 0.9, 0.35, '#5f6b94'], holz: '#5a6590', vor: '#d3d9ea', tep: '#ff7a5c', aus: 'stadt', glut: 1.1 },
  alt: { boden: ['dielen', '#dcb084'], wand: ['ziegel', '#f6cdb2'], mu: null, holz: '#c79a6a', vor: '#d9a441', tep: '#a8483a', aus: 'dorf' },
  surf: { boden: ['dielen', '#e6c899'], wand: ['latten', '#9edbe4'], mu: null, holz: '#ffffff', vor: '#ffcf5c', tep: '#ff8f6b', aus: 'meer' },
  gasse: { boden: ['ziegel', '#d3c9d2'], wand: ['ziegel', '#e6b4a8'], mu: null, holz: '#a07e90', vor: '#9a2f42', tep: '#5f3d68', aus: 'gasse', licht: [1.05, 0.9, 0.78] },
  baum: { boden: ['dielen', '#ecc292'], wand: ['latten', '#f6d3a4'], mu: null, holz: '#d8a873', vor: '#9acb62', tep: '#6fa348', aus: 'wald' },
  wasser: { boden: ['mosaik', '#a8e2ee'], wand: ['putz', '#3f9cc4'], mu: [4, 1.4, 0.7, '#74cbe4'], holz: '#d2f2f6', vor: '#2fb4c4', tep: '#46cbd2', aus: 'unterwasser', licht: [0.72, 1.02, 1.12], kaustik: 1 },
  arcade: { boden: ['fliese', '#6e55a6'], wand: ['putz', '#6a48ac'], mu: [5, 1.3, 1, '#ff62d6'], holz: '#241a3c', vor: '#ff4fd0', tep: '#35d6f0', aus: 'neonstadt', licht: [1.0, 0.82, 1.15], neon: ['#ff3dc8', '#28dcff'] },
  all: { boden: ['fliese', '#8f9bc6'], wand: ['putz', '#4756a6'], mu: [5, 1.6, 0.9, '#dfe8ff'], holz: '#b8c4e6', vor: '#7a6cf6', tep: '#8f82fa', aus: 'weltraum', licht: [0.86, 0.92, 1.2], neon: ['#6ad8ff', '#a07cff'] },
};

/** Standardplätze: [x, z, Drehung, Art, y]; z hinten = −2,4. Art: b Boden, h/l/r Wand (y = Höhe), d Decke. */
export const PLATZ = {
  1: { bank: [0.15, 0.55, 0], regal: [0.42, -2.17, 0], pflanze: [-2.2, -1.85, 0], poster: [-2.7, -0.45, 90, 'l', 1.78], lampe: [2.35, -1.25, 0], kaktus: [-0.5, -2.0, 0], robbi: [1.5, 1.7, 30], kratzbaum: [-2.2, -0.75, 60], kamin: [2.4, 0.35, -90], neon: [0.42, -2.4, 0, 'h', 2.38], urkunde: [2.7, 1.55, -90, 'r', 1.72], hund: [1.2, 1.9, -30], skelett: [2.15, 1.75, -42], ws: [-2.25, 1.35, 40], ball: [-1.75, 2.0, 0], rolle: [-2.45, 0.32, 90] },
  2: { tresen: [1.0, -0.35, 0], stuhl: [-2.25, 0.55, 90], garderobe: [-0.95, -2.0, 0], bonbon: [2.3, 1.85, 0], tv: [2.7, 0.75, -90, 'r', 1.85], teddy: [-2.2, 2.0, 55], aquarium: [2.42, 0.75, -90] },
  4: { spruch: [0.62, -2.4, 0, 'h', 1.95], ente: [1.45, 0.75, -35], handtuch: [2.5, -0.7, -90], goldbuerste: [1.22, -2.1, 0], desinf: [-2.4, -0.85, 60], waage: [-2.15, 0.7, 70], kronl: [0, 0, 0, 'd', 3.0] },
  6: { salzlampe: [-2.25, -0.85, 30], kuckuck: [-0.25, -2.4, 0, 'h', 2.0], gong: [2.05, -1.15, -38], brunnen: [-2.2, 1.1, 40] },
  7: { kuehl: [1.72, -2.02, 0], dart: [-2.7, -1.0, 90, 'l', 1.72], papagei: [-2.2, 2.0, 40], automat: [-0.95, -2.0, 0], jukebox: [2.4, 1.75, -90], kicker: [0.95, 1.05, 0] },
  3: { hantel: [-0.3, -2.0, 0], klimmzug: [1.55, -1.25, 0], rack: [-1.35, -0.85, 0], seil: [2.7, 0.55, -90, 'r', 1.5], matte: [0.55, 1.75, 0], boxsack: [2.05, 0.7, -90], protein: [-2.35, 2.0, 25] },
  8: { lavalampe: [-0.35, -2.05, 0], platten: [0.5, -2.1, 0], riese: [-2.1, 0.2, 48] },
  5: { flamingo: [-0.4, 1.85, 20], eimer: [1.55, -1.25, -20], fass: [1.8, 0.95, -52], tonne: [-1.95, 1.45, 20], liege: [0.1, 0.35, 28] },
  9: { brillen: [2.25, -1.6, -25], palme: [2.05, 1.45, 0], huhn: [-1.5, 1.6, 20] },
  10: { bonsai: [-2.25, -0.9, 30], klang: [-1.9, 1.75, 0], ritter: [2.15, -0.85, -40] },
  11: { baelle: [0, -2.05, 0], musikbox: [2.2, -1.55, -42], disco: [0, 0.2, 0, 'd', 3.0] },
  12: { ventil: [2.3, -1.7, -35], shaker: [2.35, 0.85, -90], pokale: [0.0, -2.18, 0] },
  13: { schirm: [2.0, 0.55, -78], hai: [-0.2, 0.9, 40], eisbar: [2.05, -1.55, -38], rutsche: [-1.35, -1.3, 0] },
};
/** Fest eingebaut, immer da: [Ding, x, z, Drehung, Art, y] */
export const FEST = {
  1: [['hocker', 0.95, 1.25, 20], ['rollwagen', 1.6, -0.35, -18], ['uhr', -2.7, 0.75, 90, 'l', 2.15], ['heizung', -1.25, -2.4, 0, 'h', 0]],
  2: [['uhr', -0.35, -2.4, 0, 'h', 2.15], ['heizung', 1.15, -2.4, 0, 'h', 0]],
  4: [['wc', 0.62, -1.98, 0], ['waschbecken', -0.6, -2.12, 0], ['spiegel', -0.6, -2.4, 0, 'h', 1.82]],
  6: [['bank', 0.1, 0.55, 0], ['hocker', 1.0, 1.35, 0], ['rollwagen', 0.55, -1.95, 0], ['heizung', 1.35, -2.4, 0, 'h', 0]],
  7: [['sofa', -2.12, 0.55, 90], ['tisch', -1.02, 0.55, 90], ['kaffee', 2.36, 0.1, -90], ['uhr', -0.95, -2.4, 0, 'h', 2.5]],
  3: [['sprossen', -2.7, -0.75, 90, 'l', 0], ['sprossen', -2.7, 0.85, 90, 'l', 0]],
  8: [['bank', 0.15, 0.6, 0], ['hocker', 1.05, 1.4, 0], ['rollwagen', 2.2, -0.75, -60], ['heizung', -1.35, -2.4, 0, 'h', 0], ['pflanze', 2.2, 1.7, 0]],
  5: [['saunabank', -1.05, -1.78, 0], ['saunaofen', 0.95, -1.85, 0]],
  9: [['liege', 0.0, 0.15, 0], ['rotlicht', 0.95, -0.55, -28], ['rotlicht', -1.05, -0.75, 35], ['liege', 1.35, 0.75, -30]],
  10: [['bank', 0.1, 0.55, 0], ['hocker', 1.0, 1.35, 0], ['rollwagen', -1.2, -1.95, 10], ['heizung', 0, -2.4, 0, 'h', 0]],
  11: [['spiegelwand', -2.7, 0.0, 90, 'l', 0], ['matte', -0.95, 0.75, 90], ['matte', 0.1, 1.05, 90], ['matte', 1.1, 0.75, 90], ['matte', 0.1, -0.95, 90]],
  12: [['laufband', -0.75, -0.55, 180], ['trampolin', 0.65, 1.15, 0], ['sprossen', -2.7, 0.6, 90, 'l', 0]],
  13: [['leiter', 1.27, 1.05, -90], ['rettung', -0.2, -2.4, 0, 'h', 1.65], ['liege', -2.35, -1.2, 90]],
};
const POOL = [-2.05, 1.35, -0.55, 1.75];

/** Ein Möbel mit nahem und fernem Netz und Unterteilen. */
export class Ding {
  constructor(lager, name, o = {}) {
    this.name = name; this.id = o.id || name; const inf = lager.info.dinge[name]; this.inf = inf; const L = lager.c.get(inf.satz); L.stoffe = L.stoffe || {}; this.lager = lager; this.L = L; this.wurzel = new pc.Entity(name); this.innen = new pc.Entity('innen'); this.wurzel.addChild(this.innen); this.teile = {}; this.lod = []; const farbe = o.farbe;
    for (const [k, v] of Object.entries(inf.t)) {
      const n = name + (k ? '__' + k : ''), klar = k === 'glas' || k === 'wasser', key = klar ? 'klar' : farbe ? 'f' + farbe : 'normal', m = L.stoffe[key] || (L.stoffe[key] = dingStoff(L.mat, { draussen: inf.satz === 'draussen', ...(klar ? { klar: 0.26, rand: [1, 1, 1, 1.2] } : farbe ? { ton: [...hex(farbe), 1] } : {}) })), e = new pc.Entity(k || 'leib'); e.setLocalPosition(v.o[0], v.o[2], -v.o[1]);
      for (const [nn, f] of [[n, 0], [n + '_L1', 1]]) { const N = L.netz[nn]; if (!N) continue; const r = new pc.Entity(nn); r.addComponent('render', { meshInstances: N.map((x) => new pc.MeshInstance(x.mesh, m)), castShadows: !klar && !o.ohneSchatten, receiveShadows: true }); r.fern = f; e.addChild(r); this.lod.push(r); } this.innen.addChild(e); this.teile[k || 'leib'] = e;
    }
    const a = [9, 9, 9], b = [-9, -9, -9]; for (const v of Object.values(inf.t)) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], v.a[i] + v.o[i]); b[i] = Math.max(b[i], v.b[i] + v.o[i]); } this.kasten = { a: [a[0], a[2], -b[1]], b: [b[0], b[2], -a[1]] }; if (/^(gold)?bank$/.test(name)) { this.innen.setLocalScale(1, 0.81, 1); this.kasten.b[1] *= 0.81; } this.fern(!!o.fern);
  }
  fern(f) { for (const r of this.lod) r.enabled = (r.fern === 1) === f; }
  stelle(x, y, z, ry) { this.x = x; this.y = y; this.z = z; this.ry = ry; this.wurzel.setLocalPosition(x, y, z); this.wurzel.setLocalEulerAngles(0, ry, 0); }
  hebe(c) { if (!c) { if (this.eigen) { for (const r of this.lod) for (const mi of r.render.meshInstances) mi.material = mi._alt || mi.material; this.eigen = null; } return; } if (!this.eigen) { this.eigen = new Map(); for (const r of this.lod) for (const mi of r.render.meshInstances) { mi._alt = mi.material; let m = this.eigen.get(mi.material); if (!m) { m = mi.material.clone(); this.eigen.set(mi.material, m); } mi.material = m; } } for (const m of this.eigen.values()) m.setParameter('uWahl', F(c)); }
  /** Grundfläche in Raumkoordinaten als gedrehtes Rechteck: Mitte, halbe Maße, Winkel */
  flaeche() { const k = this.kasten, cx = (k.a[0] + k.b[0]) / 2, cz = (k.a[2] + k.b[2]) / 2, w = this.ry * Math.PI / 180, c = C(w), s = S(w); return { x: this.x + cx * c + cz * s, z: this.z - cx * s + cz * c, hx: (k.b[0] - k.a[0]) / 2, hz: (k.b[2] - k.a[2]) / 2, w }; }
  weg() { this.wurzel.destroy(); }
}

const EBENE = {};
function ebene(app) { if (!EBENE.m) { EBENE.m = pc.Mesh.fromGeometry(app.graphicsDevice, new pc.PlaneGeometry({ halfExtents: new pc.Vec2(0.5, 0.5), widthSegments: 1, lengthSegments: 1 })); EBENE.m.incRefCount(); } return EBENE.m; }

/** Kiste mit runden Kanten (Radius r), einmal je Maß gebaut. */
const KISTEN = new Map();
export function rundkiste(app, w, h, d, r = 0.03) {
  const key = [w, h, d, r].map((v) => v.toFixed(3)).join(); if (KISTEN.has(key)) return KISTEN.get(key); const N = 4, P = [], M = [], I = [], hx = w / 2, hy = h / 2, hz = d / 2; r = Math.min(r, hx, hy, hz); const st = []; for (let i = 0; i <= N; i++) st.push(-Math.cos(i / N * Math.PI / 2)); const g = [...st.map((v) => [0, v]), ...st.map((v) => [1, -v]).reverse()];
  for (const [a, b, c, s] of [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]]) { const H = [hx, hy, hz], o = P.length / 3; for (const [sj, vj] of g) for (const [si, vi] of g) { const q = [0, 0, 0], n = [0, 0, 0]; q[a] = (si ? 1 : -1) * (H[a] - r); q[b] = (sj ? 1 : -1) * (H[b] - r); q[c] = s * (H[c] - r); n[a] = vi; n[b] = vj; const l = Math.hypot(vi, vj); n[c] = s * Math.sqrt(Math.max(0, 1 - Math.min(1, vi * vi + vj * vj))); if (l > 1) { n[a] /= l; n[b] /= l; } for (let k = 0; k < 3; k++) { P.push(q[k] + n[k] * r); M.push(n[k]); } } const m = g.length; for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const k = o + j * m + i; if (s > 0) I.push(k, k + 1, k + m, k + 1, k + m + 1, k + m); else I.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); } }
  const me = new pc.Mesh(app.graphicsDevice); me.setPositions(P); me.setNormals(M); me.setIndices(I); me.update(); me.incRefCount(); /* gemerktes Netz überlebt das Abräumen eines Raums */ KISTEN.set(key, me); return me;
}
const RAHMEN = {};
function rahmenstoff(k, f, gl = 0.35) { if (RAHMEN[k]) return RAHMEN[k]; const m = new pc.StandardMaterial(); m.diffuse = new pc.Color(...hex(f)); m.useMetalness = true; m.metalness = 0; m.gloss = gl; m.update(); return (RAHMEN[k] = m); }

export class Raum {
  constructor(welt, id) {
    this.welt = welt; this.id = id; this.D = RAUM[id]; this.app = welt.app; this.lager = welt.lager; this.wurzel = new pc.Entity('raum' + id); welt.app.root.addChild(this.wurzel); this.dinge = new Map(); this.fest = []; this.lichter = []; this.t = Math.random() * 20; this.bereit = false; this.stil = null; this.istFern = true; this.blassK = 0; this.tuerK = 0; this.tuerZ = 0;
  }
  async lade() {
    const L = this.lager, n = 'huelle_' + this.D.h; await Promise.all([n, ...this.D.saetze, 'einbau'].map((x) => L.lade(x).catch((e) => console.warn(e)))); if (this.tot) return; this.lm = [L.textur(`l_${this.D.h}_tag`, false, false), L.textur(`l_${this.D.h}_nacht`, false, false)];
    const e = L.c.get(n); this.huelle = e.res.instantiateRenderEntity(); this.wurzel.addChild(this.huelle); this.mi = {}; for (const r of this.huelle.findComponents('render')) { r.castShadows = false; r.receiveShadows = true; for (const mi of r.meshInstances) { const k = mi.material.name.replace(/\d+$/, ''); (this.mi[k] = this.mi[k] || []).push(mi); mi.setLightmapped(true); mi.castShadow = false; mi.drawBucket = 200; // hinter allem anderen, also zuletzt zeichnen
        } }
    this.bauteile(); this.bereit = true; this.setzeStil(this.stil || 'cozy', true); if (this.daten) this.setze(this.daten);
  }
  bauteile() {
    const D = this.D, L = this.lager, neu = (n, x, y, z, ry, o) => { const d = new Ding(L, n, { ohneSchatten: true, ...o }); d.stelle(x, y, z, ry); this.wurzel.addChild(d.wurzel); this.fest.push(d); return d; };
    this.fenster = []; for (const [x, y] of D.fe) { neu('fenster', x, y, -T / 2, 0); const m = ausblick(), e = new pc.Entity('ausblick'), mi = new pc.MeshInstance(ebene(this.app), m); mi.castShadow = false; e.addComponent('render', { meshInstances: [mi], castShadows: false }); e.setLocalPosition(x, y, -T / 2 - 0.20); e.setLocalEulerAngles(90, 0, 0); e.setLocalScale(1.62, 1, 1.42); this.wurzel.addChild(e); this.fenster.push({ m, x, y }); }
    const [w, m_] = D.tu; this.tuer = w === 'h' ? neu('tuer', m_, 0, -T / 2, 0) : neu('tuer', B / 2, 0, m_, -90); const fl = new pc.Entity('flur'), fm = new pc.StandardMaterial(); fm.diffuse = new pc.Color(0, 0, 0); fm.emissive = new pc.Color(...hex('#6a4a36', 0.7)); fm.useLighting = false; fm.update(); fl.addComponent('render', { meshInstances: [new pc.MeshInstance(ebene(this.app), fm)], castShadows: false }); if (w === 'h') { fl.setLocalPosition(m_, 1.09, -T / 2 - 0.24); fl.setLocalEulerAngles(90, 0, 0); } else { fl.setLocalPosition(B / 2 + 0.24, 1.09, m_); fl.setLocalEulerAngles(90, -90, 0); } fl.setLocalScale(1.2, 1, 2.4); this.wurzel.addChild(fl); this.flur = fl;
    if (!D.warm && !D.rot && !D.pool) for (const x of [-1.25, 1.25]) { const d = neu('deckenlampe', x, HO, 0.1, 0); d.lampe = 1; } for (const [n, x, z, ry, art, y] of FEST[this.id] || []) { const d = neu(n, x, y || 0, art === 'l' ? z : z, ry, { ohneSchatten: false }); d.art = art || 'b'; d.festId = n; }
    this.licht = this.lampe([0, 2.35, 0.5], D.rot ? '#ff5a3a' : D.warm ? '#ffb066' : D.pool ? '#d8f2ff' : '#ffd9ac', 1, 7.5, false); if (D.rot) this.lampe([0.7, 1.5, -0.35], '#ff6a3a', 1.1, 4.5, true); if (D.warm) this.glut = this.lampe([0.95, 0.75, -1.3], '#ff7a2a', 1.8, 3.4, true);
    // dicke Wandkanten und Bodenplatte: der Raum wirkt wie ein aufgeschnittenes Puppenhaus
    this.rahmen = new pc.Entity('rahmen'); this.wurzel.addChild(this.rahmen); const kis = (x, y, z, w, h, d, m, r) => { const e = new pc.Entity('k'); e.addComponent('render', { meshInstances: [new pc.MeshInstance(rundkiste(this.app, w, h, d, r), m)], castShadows: false, receiveShadows: false }); e.setLocalPosition(x, y, z); this.rahmen.addChild(e); }, W1 = rahmenstoff('wand', '#fbf1e2'), W2 = rahmenstoff('platte', '#e8b98c'), W3 = rahmenstoff('kante', '#c08a62'), hp = D.pool ? 1.16 : 0.24;
    for (const s of [-1, 1]) { kis(s * (B / 2 + 0.07), HO / 2 - 0.02, T / 2 + 0.03, 0.17, HO + 0.16, 0.12, W1, 0.045); kis(s * (B / 2 + 0.04), HO + 0.04, 0.0, 0.26, 0.10, T + 0.14, W1, 0.04); } kis(0, HO + 0.04, -T / 2 - 0.06, B + 0.34, 0.10, 0.28, W1, 0.04); kis(0, -hp / 2 - 0.004, T / 2 + 0.02, B + 0.36, hp, 0.14, D.pool ? rahmenstoff('pool', '#5fc3d8') : W2, 0.05); kis(0, -hp - 0.05, T / 2 - 0.05, B + 0.5, 0.12, 0.36, W3, 0.05); this.rahmen.enabled = !this.istFern;
    if (D.pool) { const m = new pc.StandardMaterial(); m.diffuse = new pc.Color(...hex('#2aa8c8')); m.opacity = 0.62; m.blendType = pc.BLEND_NORMAL; m.gloss = 0.96; m.useMetalness = true; m.metalness = 0; m.specular = new pc.Color(1, 1, 1); m.emissive = new pc.Color(...hex('#1f8fb0', 0.55)); m.normalMap = this.wellen(); m.normalMapTiling = new pc.Vec2(2.2, 1.6); m.bumpiness = 0.55; m.depthWrite = false; m.update(); this.wasser = m; const e = new pc.Entity('wasser'); e.addComponent('render', { meshInstances: [new pc.MeshInstance(ebene(this.app), m)], castShadows: false, receiveShadows: false }); e.setLocalPosition((POOL[0] + POOL[1]) / 2, -0.13, (POOL[2] + POOL[3]) / 2); e.setLocalScale(POOL[1] - POOL[0], 1, POOL[3] - POOL[2]); this.wurzel.addChild(e); this.wasserE = e; } for (const d of this.fest) if (d.lampe) d.wurzel.enabled = this.istFern; for (const mi of this.mi.becken || []) mi.visible = !this.istFern;
  }
  wellen() { const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), h = (x, y) => { let v = 0; const a = x / n * 6.283, b = y / n * 6.283; v += S(a * 2 + 1.3 * S(b * 1)) + S(b * 3 + 1.1 * S(a * 2 + 1)) + 0.6 * S(a * 4 - b * 3) + 0.5 * S(a * 5 + b * 6 + 2 * S(a)); return v; }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), l = Math.hypot(dx, dy, 0.9), o = (y * n + x) * 4; im.data[o] = 128 - dx / l * 127; im.data[o + 1] = 128 + dy / l * 127; im.data[o + 2] = 128 + 0.9 / l * 127; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); const t = new pc.Texture(this.app.graphicsDevice, { width: n, height: n, mipmaps: true, addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_REPEAT }); t.setSource(c); return t; }
  /** Lampe nur als Angabe; die Welt hat drei echte Lichtquellen und gibt sie den hellsten Lampen des gezeigten Raums (Welt.lichter). */
  lampe(p, f, k, r, wand) { const l = { p: [...p], k0: k, r, wand, light: { intensity: k, color: new pc.Color(...hex(f)) }, setLocalPosition(x, y, z) { this.p = [x, y, z]; }, destroy() {} }; this.lichter.push(l); return l; }

  setzeStil(name, zwang) {
    if (!STIL[name]) name = 'cozy'; if (name === this.stil && !zwang) return; this.stil = name; if (!this.bereit) return; const st = STIL[name], D = this.D, L = this.lager, eigen = name !== 'cozy' && !D.pool, bo = (eigen && st.boden) || D.boden, wa = (eigen && st.wand) || D.wand, mu = eigen && st.wand ? st.mu : D.mu; this.st = st;
    const tex = (k) => ({ col: L.textur(`k_${k}_col`, true), nor: L.textur(`k_${k}_nor`, false), orm: L.textur(`k_${k}_orm`, false) }), GR = { dielen: 2.4, latten: 2.4 }; this.stoffe = this.stoffe || {}; for (const m of Object.values(this.stoffe)) m.destroy(); this.stoffe = {};
    const mach = (teil, k, f, u = 1) => { const m = raumStoff(tex(k), this.lm[0], this.lm[1], teil === 'boden' || teil === 'becken' || /metro|mosaik|fliese/.test(k)), s = 1 / (GR[k] || 1.2) / u; m.diffuse = new pc.Color(...hex(f)); for (const x of ['diffuseMap', 'normalMap', 'glossMap']) if (m[x]) m[x + 'Tiling'] = new pc.Vec2(s, s); m.setParameter('uTeil', F([s, 0, 0, 0])); m.update(); this.stoffe[teil] = m; return m; };
    const b = mach('boden', ...bo), w = mach('wand', ...wa), h = mach('holz', 'putz', D.rot && !eigen ? '#c98676' : D.warm && !eigen ? '#d9aa74' : st.holz); h.bumpiness = 0.3; h.update(); if (wa[0] === 'putz') { w.bumpiness = 0.35; w.update(); } if (mu) { w.setParameter('uMuster', F([mu[0], mu[1], mu[2], D.vt])); w.setParameter('uMusterF', F(hex(mu[3], 1.25))); } mach('becken', 'mosaik', '#8fe0f0');
    for (const [k, l] of Object.entries(this.mi)) for (const mi of l) mi.material = this.stoffe[k] || h;
    for (const d of [this.vorhaenge, this.tep, this.lm2].flat().filter(Boolean)) d.weg?.(); this.vorhaenge = D.fe.map(([x, y]) => { if (D.pool || D.h === 'r3' || D.h === 'r12') return null; const d = new Ding(L, 'vorhang', { farbe: st.vor, ohneSchatten: true, fern: this.istFern }); d.stelle(x, y - 0.05, -T / 2, 0); this.wurzel.addChild(d.wurzel); return d; }).filter(Boolean);
    this.tep = null; const tf = (eigen && st.tep) || D.tep; if (tf && this.id !== 4) { this.tep = new Ding(L, 'teppich', { farbe: tf, ohneSchatten: true, fern: this.istFern }); const p = this.id === 2 ? [-0.55, 0.85, 0.82] : this.id === 7 ? [-1.35, 0.6, 0.72] : [0.12, 0.65, 0.98]; this.tep.stelle(p[0], 0.002, p[1], this.id === 7 ? 90 : 0); this.tep.wurzel.setLocalScale(p[2], 1, p[2]); this.wurzel.addChild(this.tep.wurzel); }
    for (const l of this.neon || []) { this.lichter.splice(this.lichter.indexOf(l), 1); l.destroy(); } this.neon = (st.neon && eigen ? st.neon : []).map((f, i) => this.lampe([i ? 2.2 : -2.2, 2.5, -1.6], f, 2.2, 5, true));
    this.seite = null; for (const { m } of this.fenster) { m.setParameter('uAus', F([AUSSEN[eigen ? st.aus : 'dorf'], this.welt.nacht, this.welt.winter ? 1 : 0, 1.15])); } this.saison(); this.lichtNeu();
  }
  /** Schmuck nach Jahreszeit */
  saison() { for (const d of this.schmuck || []) d.weg(); this.schmuck = []; if (!this.bereit || !this.welt.advent || this.D.pool || this.D.warm || this.D.rot) return; const L = this.lager, neu = (n, x, y, z, ry, o) => { const d = new Ding(L, n, { fern: this.istFern, ohneSchatten: true, ...o }); d.stelle(x, y, z, ry); this.wurzel.addChild(d.wurzel); this.schmuck.push(d); return d; }; neu('girlande', -1.35, 2.82, -T / 2 + 0.06, 0); neu('girlande', 1.35, 2.82, -T / 2 + 0.06, 0); if (this.D.tu[0] === 'h') neu('kranz', this.D.tu[1], 1.42, -T / 2 + 0.03, 0).tuer = 1; if (this.id === 2) { const d = neu('baum', 2.1, 0, -1.75, 0, { ohneSchatten: false }); d.wurzel.setLocalScale(0.94, 0.94, 0.94); } }
  lichtNeu() {
    if (!this.bereit) return; const n = this.welt.nacht, st = this.st || STIL.cozy, eigen = this.stil !== 'cozy', lf = (eigen && st.licht) || [1, 1, 1], hell = lerp(1.0, 1.25, n); for (const m of Object.values(this.stoffe)) { m.setParameter('uLicht', F([n, hell * (this.D.rot ? 0.9 : 1), 0, 0])); m.setParameter('uLichtFarbe', F(this.D.rot ? [0.62, 2.3, 2.9] : this.D.warm ? [0.74, 1.12, 1.75] : [lf[0] * 0.92, lf[1] * 1.04, lf[2] * 1.42])); }
    this.licht.light.intensity = (this.D.rot ? 0.8 : this.D.warm ? 1.6 : lerp(0.35, 0.95, n)) * (this.istFern ? 0.8 : 1); this.licht.light.color = new pc.Color(...hex(this.D.rot ? '#ff5a3a' : this.D.warm ? '#ffd2a0' : n > 0.5 ? '#ffdcb4' : '#fff0dc').map((v, i) => v * lf[i])); for (const { m } of this.fenster) { m.setParameter('uAus', F([AUSSEN[eigen ? st.aus : 'dorf'], n, this.welt.winter ? 1 : 0, 1.15])); m.setParameter('uAus2', F([lerp(1.05, 0.9, n), 0, 0, 0])); }
  }
  fern(f) { if (f === this.istFern) return; this.istFern = f; for (const d of this.alleDinge()) { d.fern(f); if (d.lampe) d.wurzel.enabled = f; } if (this.rahmen) this.rahmen.enabled = !f; for (const mi of (this.mi && this.mi.becken) || []) mi.visible = !f; if (this.wasserE) { const p = this.wasserE.getLocalPosition(); this.wasserE.setLocalPosition(p.x, f ? -0.05 : -0.13, p.z); } this.lichtNeu(); }
  alleDinge() { return [...this.dinge.values(), ...this.fest, ...(this.schmuck || []), ...(this.vorhaenge || []), this.tep].filter(Boolean); }

  platz(id) { const g = id.split('~')[0], p = (PLATZ[this.id] || {})[g]; return p ? { x: p[0], z: p[1], ry: p[2], art: p[3] || 'b', y: p[4] || 0 } : null; }
  /** Pixelversatz aus dem Spielstand → Ort im Raum */
  ort(it) { const p = this.platz(it.id); if (!p) return null; const dx = it.dx || 0, dy = it.dy || 0, n = +(it.id.split('~')[1] || 0); let { x, z, y } = p; if (p.art === 'b' || p.art === 'd') { x += dx * PX_X; z += dy * PX_Z; x = clamp(x, -B / 2 + 0.25, B / 2 - 0.25); z = clamp(z, -T / 2 + 0.22, T / 2 - 0.2); } else if (p.art === 'h') { x = clamp(x + dx * PX_X, -B / 2 + 0.3, B / 2 - 0.3); y = clamp(y - dy * PX_H, 0.6, HO - 0.3); } else { z = clamp(z + (p.art === 'l' ? 1 : -1) * dx * PX_X, -T / 2 + 0.3, T / 2 - 0.3); y = clamp(y - dy * PX_H, 0.6, HO - 0.3); } if (n && !dx && !dy) { x = clamp(x + n * 0.7, -2.3, 2.3); z = clamp(z + 0.5 * n, -2, 2); } return { x, y, z, ry: p.ry, art: p.art }; }
  /** Ort im Raum → Pixelversatz */
  versatz(id, x, y, z) { const p = this.platz(id); if (!p) return { dx: 0, dy: 0 }; const r = Math.round; if (p.art === 'b' || p.art === 'd') return { dx: r((x - p.x) / PX_X), dy: r((z - p.z) / PX_Z) }; if (p.art === 'h') return { dx: r((x - p.x) / PX_X), dy: r(-(y - p.y) / PX_H) }; return { dx: r((p.art === 'l' ? 1 : -1) * (z - p.z) / PX_X), dy: r(-(y - p.y) / PX_H) }; }
  /** Gegenstände aus dem Spielstand aufstellen. items: [{id, dx, dy}] */
  setze(items, gold) {
    this.daten = items; this.gold = gold ?? this.gold; if (!this.bereit) return; const da = new Set(); for (const it of items) {
      const g = it.id.split('~')[0], echt = g === 'bank' && it.id === 'bank' && this.gold ? 'goldbank' : g, o = this.ort(it); if (!o || !this.lager.info.dinge[echt] || g === 'hund' || g === 'huhn') continue; da.add(it.id); let d = this.dinge.get(it.id); if (d && d.name !== echt) { d.weg(); this.dinge.delete(it.id); d = null; } if (!d) { d = new Ding(this.lager, echt, { id: it.id, fern: this.istFern }); this.wurzel.addChild(d.wurzel); this.dinge.set(it.id, d); d.neu = this.schonMal ? 1 : 0; if (g === 'kamin') d.licht = this.lampe([0, 0, 0], '#ff8a3a', 0.85, 3.4, true); if (g === 'lampe') d.licht = this.lampe([0, 0, 0], '#ffc98a', 0.55, 2.8, true); if (g === 'neon') d.licht = this.lampe([0, 0, 0], '#ff4f9a', 0.7, 2.6, true); if (g === 'salzlampe') d.licht = this.lampe([0, 0, 0], '#ff8a4a', 0.6, 2.4, true); if (g === 'jukebox') d.licht = this.lampe([0, 0, 0], '#ff7a3a', 0.7, 2.8, true); if (g === 'lavalampe') d.licht = this.lampe([0, 0, 0], '#e06aff', 0.6, 2.2, true); }
      if (d.zieht) continue; d.art = o.art; d.stelle(o.x, o.y, o.z, o.ry); this.lichtAn(d);
    }
    for (const [id, d] of this.dinge) if (!da.has(id)) { if (d.licht) { this.lichter.splice(this.lichter.indexOf(d.licht), 1); d.licht.destroy(); } d.weg(); this.dinge.delete(id); } this.schonMal = 1; this.wegeNeu = 1;
  }
  lichtAn(d) { if (!d.licht) return; const H = { kamin: [0, 0.5, 0.55], lampe: [0, 1.45, 0], neon: [0, 0, 0.35], salzlampe: [0, 0.85, 0.1], jukebox: [0, 0.9, 0.5], lavalampe: [0, 0.95, 0.1] }[d.name] || [0, 1, 0], w = d.ry * Math.PI / 180; d.licht.setLocalPosition(d.x + H[0] * C(w) + H[2] * S(w), d.y + H[1], d.z - H[0] * S(w) + H[2] * C(w)); }
  finde(name) { return [...this.dinge.values(), ...this.fest].find((d) => d.name === name || d.id === name); }
  alle(name) { return [...this.dinge.values(), ...this.fest].filter((d) => d.name === name || d.id.split('~')[0] === name); }
  /** Punkt vor einem Ding (in dessen Blickrichtung) */
  vor(d, ab = 0.55, seite = 0) { const w = d.ry * Math.PI / 180, z = d.kasten.b[2] + ab; return { x: d.x + z * S(w) + seite * C(w), z: d.z + z * C(w) - seite * S(w), gier: d.ry + 180 }; }

  update(dt, zeit, P, BO, k) {
    if (!this.bereit) return; const t = (this.t += dt), ox = this.wurzel.getLocalPosition(); for (const { m } of this.fenster) m.setParameter('uZeit', zeit % 1000);
    // Steht die Kamera außerhalb einer Seitenwand, verschwindet diese Wand samt allem, was daran hängt
    const kx = this.welt.B.cam.getPosition().x - ox.x, seite = this.istFern ? 0 : kx > B / 2 + 0.05 ? 1 : kx < -B / 2 - 0.05 ? -1 : 0; if (seite !== this.seite) { this.seite = seite; for (const m of Object.values(this.stoffe)) m.setParameter('uRaum', F([ox.x, seite, 0, 0])); this.tuer.wurzel.enabled = !(this.D.tu[0] === 'r' && seite === 1); this.flur.enabled = this.tuer.wurzel.enabled; } for (const d of [...this.dinge.values(), ...this.fest]) if (d.art === 'l' || d.art === 'r') { const an = !(seite && seite === (d.art === 'l' ? -1 : 1)) || !!d.zieht; if (d.wurzel.enabled !== an) d.wurzel.enabled = an; }
    this.tuerK += (this.tuerZ - this.tuerK) * Math.min(1, dt * 5); const bl = this.tuer.teile.blatt; bl.setLocalEulerAngles(0, -96 * sanft(this.tuerK), 0); for (const d of this.schmuck || []) if (d.tuer) d.wurzel.enabled = this.tuerK < 0.05;
    if (this.wasser) { this.wasser.normalMapOffset = new pc.Vec2((t * 0.018) % 1, (t * 0.026) % 1); this.wasser.update(); }
    for (const l of this.lichter) if (l.flacker) l.light.intensity = l.k0 * (0.85 + 0.15 * S(t * 9) + 0.12 * S(t * 23.7));
    const W = (d, x, y, z) => { const w = d.ry * Math.PI / 180; return [ox.x + d.x + x * C(w) + z * S(w), ox.y + d.y + y, ox.z + d.z - x * S(w) + z * C(w)]; }, nah = !this.istFern;
    for (const d of [...this.dinge.values(), ...this.fest]) {
      const Q = d.teile, n = d.name; if (d.neu > 0) { d.neu = Math.max(0, d.neu - dt * 1.1); const u = 1 - d.neu, s = u < 0.55 ? sanft(u / 0.55) * 1.12 : 1.12 - 0.12 * sanft((u - 0.55) / 0.3); d.wurzel.setLocalScale(s, s * (1 + 0.12 * S(u * 16) * (1 - u)), s); if (!d.jubel) { d.jubel = 1; const p = W(d, 0, 0.8, 0); P.funkeln(p[0], p[1], p[2], 26); } if (!d.neu) d.wurzel.setLocalScale(1, 1, 1); }
      if (d.wackel > 0) { d.wackel = Math.max(0, d.wackel - dt * 1.4); d.innen.setLocalEulerAngles(0, 0, S(d.wackel * 26) * 7 * d.wackel); }
      if (d.art === 'b' && !d.ohneBlob) { const f = d.flaeche(); BO.add(ox.x + f.x, ox.y + 0.012 + (d.y || 0), ox.z + f.z, f.hx * 1.18 + 0.05, 0.06, 0.03, 0.08, 0.50 * k, 0, -f.w, (f.hz * 1.18 + 0.05) / (f.hx * 1.18 + 0.05)); }
      if (Q.minute) { const z = new Date(); Q.minute.setLocalEulerAngles(0, 0, -(z.getMinutes() + z.getSeconds() / 60) * 6); Q.stunde.setLocalEulerAngles(0, 0, -(z.getHours() % 12 + z.getMinutes() / 60) * 30); }
      if (n === 'ventil') Q.rad.setLocalEulerAngles(0, 0, t * 620); else if (n === 'platten') Q.platte.setLocalEulerAngles(0, -t * 200, 0); else if (n === 'boxsack') { const h = (d.hieb = Math.max(0, (d.hieb || 0) - dt * 0.7)); Q.sack.setLocalEulerAngles(S(t * 5.2) * (1.2 + 15 * h), 0, S(t * 3.9) * 5 * h); } else if (n === 'gong') { const h = (d.hieb = Math.max(0, (d.hieb || 0) - dt * 0.35)); Q.platte.setLocalEulerAngles(S(t * 7) * 16 * h, 0, 0); }
      else if (n === 'kuckuck') { Q.pendel.setLocalEulerAngles(0, 0, 13 * S(t * 3.1)); const h = (d.hieb = Math.max(0, (d.hieb || 0) - dt * 0.4)), v = h > 0 ? Math.abs(S(h * 11)) : 0, o = d.inf.t.vogel.o; Q.vogel.setLocalPosition(o[0], o[2], -o[1] + 0.17 * v); Q.vogel.enabled = v > 0.05; }
      else if (n === 'disco') { Q.kugel.setLocalEulerAngles(0, t * 34, 0); if (nah) for (let i = 0; i < 26; i++) { const a = i * 2.399 + t * 0.6, r = 0.5 + (i % 7) * 0.33, f = hex(['#ff5ad0', '#5ad8ff', '#ffe05a', '#8aff7a'][i % 4], 1.6); BO.add(ox.x + d.x + S(a) * r * 1.15, ox.y + 0.016, ox.z + d.z + C(a) * r * 0.95, 0.10 + 0.05 * (i % 3), ...f, 0.55 * k, 4, a, 0.7); } }
      else if (n === 'aquarium' && nah) { for (let i = 1; i < 4; i++) { const e = Q['fisch' + i], o = d.inf.t['fisch' + i].o, a = t * (0.5 + i * 0.13) + i * 2.1, x = S(a) * 0.40; e.setLocalPosition(x, o[2] + 0.04 * S(t * 1.1 + i), 0.07 * C(a * 1.7)); e.setLocalEulerAngles(0, (C(a) > 0 ? 180 : 0) + 14 * S(t * 9 + i), 0); } if (Math.random() < dt * 3) { const p = W(d, -0.3 + Math.random() * 0.6, 0.8, 0); P.neu({ x: p[0], y: p[1], z: p[2], vy: 0.22, g: 0.012, f: [0.9, 1.3, 1.5], a: 0.8, art: 5, d: 1.8 }); } }
      else if (n === 'lavalampe') { const o = d.inf.t.blase.o; Q.blase.setLocalPosition(0, o[2] + 0.13 + 0.12 * S(t * 0.7), 0); const s = 1 + 0.25 * S(t * 1.9); Q.blase.setLocalScale(s, 1.9 - s * 0.7, s); }
      else if (n === 'kicker') { for (let i = 0; i < 8; i++) { const e = Q['stange' + i], o = d.inf.t['stange' + i].o, a = d.spielt ? 1 : 0.12; e.setLocalEulerAngles(0, 0, S(t * (7 + i) + i) * 70 * a); e.setLocalPosition(o[0], o[2], 0.05 * S(t * (3 + i * 0.4) + i * 2) * a); } if (d.spielt) Q.baelle.setLocalPosition(0.55 * S(t * 2.3) * S(t * 0.9), 0.648, 0.24 * S(t * 3.7)); }
      else if (n === 'robbi') { for (const e of [Q.besen]) e.setLocalEulerAngles(0, t * 500, 0); }
      if (nah) {
        if (n === 'kamin' || n === 'saunaofen') { if (d.licht) d.licht.light.intensity = d.licht.k0 * (0.8 + 0.12 * S(t * 11) + 0.12 * S(t * 27)); else if (this.glut) this.glut.light.intensity = 1.8 * (0.85 + 0.15 * S(t * 12)); d.feuer = (d.feuer || 0) + dt * (n === 'kamin' ? 26 : 0); while (d.feuer > 1) { d.feuer--; const p = W(d, (Math.random() - 0.5) * 0.44, 0.24 + Math.random() * 0.08, 0.10 + Math.random() * 0.12); P.neu({ x: p[0], y: p[1], z: p[2], vy: 0.45 + Math.random() * 0.4, g: 0.12 + Math.random() * 0.06, g1: 0.04, f: [2.6, 0.75, 0.12], a: 0.85, art: 2, d: 0.55 + Math.random() * 0.3, add: 0.85, st: 1.5, dr: 0 }); } if (n === 'saunaofen' && Math.random() < dt * 4) { const p = W(d, (Math.random() - 0.5) * 0.4, 0.9, 0); P.neu({ x: p[0], y: p[1], z: p[2], vy: 0.5, g: 0.16, g1: 0.42, f: [1, 0.95, 0.9], a: 0.20, art: 6, d: 2.6 }); } }
        else if ((n === 'brunnen') && Math.random() < dt * 24) { const a = Math.random() * 6.28, p = W(d, 0, 0.72, 0); P.neu({ x: p[0], y: p[1], z: p[2], vx: S(a) * 0.45, vz: C(a) * 0.45, vy: 0.9, schwer: 4.2, g: 0.018, f: [0.7, 1.2, 1.5], a: 0.9, art: 0, d: 0.62 }); }
        else if (n === 'tonne' && Math.random() < dt * 5) { const p = W(d, (Math.random() - 0.5) * 0.5, 0.85, (Math.random() - 0.5) * 0.5); P.neu({ x: p[0], y: p[1], z: p[2], vy: 0.12, g: 0.14, g1: 0.34, f: [0.9, 1, 1.1], a: 0.18, art: 6, d: 2.4 }); }
        else if (n === 'jukebox' && d.spielt && Math.random() < dt * 3) { const p = W(d, (Math.random() - 0.5) * 0.6, 1.4, 0.3); P.neu({ x: p[0], y: p[1], z: p[2], vx: (Math.random() - 0.5) * 0.4, vy: 0.5, g: 0.07, f: hex(['#ff5ad0', '#5ad8ff', '#ffe05a'][Math.floor(t * 3) % 3], 1.6), art: 3, add: 1, d: 1.4 }); }
      }
    }
    if (nah && this.D.warm && Math.random() < dt * 2) P.neu({ x: ox.x + (Math.random() - 0.5) * 4.6, y: ox.y + 0.4 + Math.random() * 1.6, z: ox.z + (Math.random() - 0.5) * 3, vy: 0.10, g: 0.5, g1: 0.9, f: [1, 0.86, 0.72], a: 0.10, art: 6, d: 4, auf: 3 });
    if (nah && this.welt.nacht < 0.5 && this.fenster.length && Math.random() < dt * 5) { const f = this.fenster[0]; P.neu({ x: ox.x + f.x + (Math.random() - 0.4) * 1.8, y: ox.y + 0.6 + Math.random() * 1.6, z: ox.z - 2.1 + Math.random() * 2.4, vx: 0.02, vy: -0.03, g: 0.010, f: [1.6, 1.4, 1.1], a: 0.55, art: 0, add: 0.8, d: 5, auf: 4 }); }
  }
  weg() { this.tot = true; this.wurzel.destroy(); }
}
