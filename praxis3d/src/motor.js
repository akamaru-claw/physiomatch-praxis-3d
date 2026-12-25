// PlayCanvas ohne Editor: Gerät, Szene, Licht, Nachbearbeitung, Qualitätsstufen, Materialien.
import * as pc from 'playcanvas';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
export { pc };
export const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const hex = (h, k = 1) => { h = String(h || '#ffffff'); if (h.length === 4) h = '#' + [...h.slice(1)].map((c) => c + c).join(''); const n = parseInt(h.slice(1, 7), 16) || 0; return [lin(((n >> 16) & 255) / 255) * k, lin(((n >> 8) & 255) / 255) * k, lin((n & 255) / 255) * k]; };
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sanft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;

export const STUFEN = {
  low: { dpr: 1.2, schatten: 1024, weich: pc.SHADOW_PCF1_32F, post: false, ssao: false, msaa: 1, fern: true, lichter: 4, klein: true, flocken: 160 },
  mid: { dpr: 1.6, schatten: 2048, weich: pc.SHADOW_PCF3_32F, post: true, ssao: false, msaa: 4, fern: false, lichter: 8, klein: false, flocken: 320 },
  high: { dpr: 2, schatten: 2048, weich: pc.SHADOW_PCF5_32F, post: true, ssao: true, msaa: 4, fern: false, lichter: 14, klein: false, flocken: 520 },
};
export function rateStufe(gpu) {
  const g = (gpu || '').toLowerCase(), mem = navigator.deviceMemory || 4, mobil = /android|iphone|ipad|mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
  if (/swiftshader|llvmpipe|software/.test(g)) return 'low';
  if (/rtx|radeon rx|geforce gtx 1[0-9]|apple m\d|arc a/.test(g) && !mobil) return 'high';
  if (/intel.*(hd|uhd) graphics (4|5)|mali-(4|g5[0-7]|t)|adreno.*(3|4|5)\d\d|powervr/.test(g)) return 'low';
  return mobil && mem < 4 ? 'low' : 'mid';
}

export const MOBIL = /android|iphone|ipad|mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
async function kleiner(blob, ab = 768) { const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, b = await createImageBitmap(blob, o); if (b.width < ab) return b; const n = await createImageBitmap(blob, { ...o, resizeWidth: b.width >> 1, resizeHeight: b.height >> 1, resizeQuality: 'high' }); b.close(); return n; }

export function starte(canvas, stufe, studio) {
  pc.meshoptInitialize({ decoder: MeshoptDecoder });
  const device = new pc.WebglGraphicsDevice(canvas, { antialias: !!studio, alpha: !!studio, preserveDrawingBuffer: !!studio, depth: true, stencil: false, powerPreference: 'high-performance' });
  const o = new pc.AppOptions(); o.graphicsDevice = device; o.componentSystems = [pc.RenderComponentSystem, pc.CameraComponentSystem, pc.LightComponentSystem]; o.resourceHandlers = [pc.TextureHandler, pc.ContainerHandler];
  const app = new pc.AppBase(canvas); app.init(o); app.setCanvasFillMode(pc.FILLMODE_NONE); app.setCanvasResolution(pc.RESOLUTION_FIXED, 16, 16); app.autoRender = true;
  const gpu = device.unmaskedRenderer || '', q = STUFEN[stufe] ? stufe : rateStufe(gpu);
  if ((STUFEN[q].klein || MOBIL) && !studio && device.supportsImageBitmap) { const p = app.loader.getHandler('texture').imgParser; p._loadImageBitmapFromBlob = (blob, fertig) => { kleiner(blob, STUFEN[q].klein ? 768 : 2048 /* Handy: große Farbtafeln halbieren, das ganze Haus passt sonst nicht in den Grafikspeicher */).then((b) => fertig(null, b)).catch((e) => fertig(e)); }; }
  return { app, device, gpu, stufe: q };
}

/** Umgebungslicht eines Innenraums: gemaltes Rundumbild (Tag: Fenster hell, Abend: warme Lampen). */
function umgebung(device, F) {
  const w = 256, h = 128, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, h);
  F.grund.forEach((f, i) => l.addColorStop(i / (F.grund.length - 1), f)); g.fillStyle = l; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col, a] of F.flecken) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.45, `rgba(${col},${a * 0.35})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  const s = new pc.Texture(device, { name: 'umgebung', width: w, height: h, format: pc.PIXELFORMAT_SRGBA8, projection: pc.TEXTUREPROJECTION_EQUIRECT, mipmaps: true, addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_CLAMP_TO_EDGE }); s.setSource(c);
  const li = pc.EnvLighting.generateLightingSource(s, { size: 64 }), at = pc.EnvLighting.generateAtlas(li, { size: 256, numReflectionSamples: 128, numAmbientSamples: 256 }); li.destroy(); s.destroy(); return at;
}
const RUND = {
  tag: { grund: ['#f6f1ea', '#d9d3d0', '#b7a99c', '#8f7a68'], flecken: [[70, 46, 46, '255,255,255', 0.95], [190, 50, 40, '255,244,225', 0.7], [128, 14, 60, '255,252,244', 0.7]] },
  nacht: { grund: ['#7a6c86', '#665878', '#5a4a58', '#3a3040'], flecken: [[64, 34, 34, '255,214,160', 0.8], [190, 34, 34, '255,206,150', 0.8], [128, 60, 26, '120,150,255', 0.45], [12, 60, 24, '110,140,255', 0.35]] },
};

export class Buehne {
  constructor(app, stufe) {
    this.app = app; this.q = STUFEN[stufe]; this.stufe = stufe; this.res = 1; this.w = this.h = 1; const sc = app.scene, d = app.graphicsDevice;
    this.env = { tag: umgebung(d, RUND.tag), nacht: umgebung(d, RUND.nacht) }; sc.envAtlas = this.env.tag; sc.skyboxIntensity = 0.85; sc.ambientLight = new pc.Color(0.02, 0.02, 0.03); sc.exposure = 1; sc.clusteredLightingEnabled = false; sc.fog.type = pc.FOG_NONE; const we = sc.layers.getLayerById(pc.LAYERID_WORLD); we.opaqueSortMode = pc.SORTMODE_FRONT2BACK;
    const cam = this.cam = new pc.Entity('kamera'); cam.addComponent('camera', { clearColor: new pc.Color(0.05, 0.04, 0.10), nearClip: 0.5, farClip: 160, fov: 28, toneMapping: pc.TONEMAP_ACES2, gammaCorrection: pc.GAMMA_SRGB }); cam.camera.layers = cam.camera.layers.filter((l) => l !== pc.LAYERID_SKYBOX); app.root.addChild(cam);
    const so = this.sonne = new pc.Entity('sonne'); so.addComponent('light', { type: 'directional', color: new pc.Color(1, 0.95, 0.86), intensity: 1.7, castShadows: true, shadowResolution: this.q.schatten, shadowDistance: 22, shadowBias: 0.12, normalOffsetBias: 0.045, shadowType: this.q.weich, shadowIntensity: 0.82 }); so.setEulerAngles(52, 32, 0); app.root.addChild(so);
    this.nach();
  }
  nach() {
    const q = this.q, cam = this.cam.camera, dev = this.app.graphicsDevice; if (this.frame) { this.frame.destroy(); this.frame = null; } const ch = pc.ShaderChunks.get(dev, pc.SHADERLANGUAGE_GLSL); this._aces = this._aces || ch.get('tonemappingAces2PS');
    ch.set('tonemappingAces2PS', q.post ? this._aces : this._aces.replace('color = clamp(color, 0.0, 1.0);', 'color = clamp(color, 0.0, 1.0); color = mix(vec3(dot(color, vec3(0.3, 0.55, 0.15))), color, 1.12); color = clamp((color - 0.22) * 1.08 + 0.22, 0.0, 1.0);')); if (!q.post) return;
    const f = this.frame = new pc.CameraFrame(this.app, cam); f.rendering.toneMapping = pc.TONEMAP_ACES2; f.rendering.samples = q.msaa; f.rendering.sceneDepthMap = !!q.ssao; f.bloom.intensity = 0.022; f.bloom.blurLevel = q.ssao ? 10 : 7;
    f.grading.enabled = true; f.grading.saturation = 1.12; f.grading.contrast = 1.06; f.grading.brightness = 1.02; f.vignette.intensity = 0.28; f.vignette.inner = 0.55; f.vignette.outer = 1.3; f.vignette.curvature = 0.6;
    if (q.ssao) { f.ssao.type = pc.SSAOTYPE_LIGHTING; f.ssao.intensity = 0.6; f.ssao.radius = 0.5; f.ssao.samples = 10; f.ssao.scale = 0.5; f.ssao.power = 3; f.ssao.minAngle = 10; f.ssao.blurEnabled = true; } f.update();
  }
  stelle(stufe) { this.stufe = stufe; this.q = STUFEN[stufe]; const l = this.sonne.light; l.shadowResolution = this.q.schatten; l.shadowType = this.q.weich; this.nach(); this.masse(this.cw, this.chh, true); }
  masse(w, h, zwang) { this.cw = w; this.chh = h; const c = this.app.graphicsDevice.canvas, dpr = Math.min(devicePixelRatio || 1, this.q.dpr) * this.res, W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); if (!zwang && W === this.w && H === this.h) return; this.w = W; this.h = H; this.app.setCanvasResolution(pc.RESOLUTION_FIXED, W, H); c.width = W; c.height = H; }
}

/** Bildraten-Regler: erst Auflösung senken, dann Stufe. */
export class Tempo {
  constructor(b, runter) { this.b = b; this.runter = runter; this.a = []; this.fps = 60; this.schlecht = 0; this.pause = 4; }
  tick(dt) { if (dt > 0.4) return; this.a.push(dt); if (this.a.length < 40) return; const s = this.a.slice().sort((x, y) => x - y), p = s[Math.floor(s.length * 0.7)]; this.fps = 1 / s[s.length >> 1]; this.a.length = 0; if (this.pause-- > 0) return; this.pause = 0; if (p > 1 / 32) { if (++this.schlecht >= 2) { this.schlecht = 0; this.pause = 3; if (this.b.res > 0.65) { this.b.res -= 0.15; this.b.masse(this.b.cw, this.b.chh); } else this.runter(); } } else this.schlecht = 0; }
}

// ---------------------------------------------------------------- Materialien
const RAUSCH = `float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;
const RASTER = `if (uBlass > 0.004) { vec2 rg = floor(gl_FragCoord.xy); if (fract(52.9829189 * fract(dot(rg, vec2(0.06711056, 0.00583715)))) < uBlass) discard; }`;
/** Möbel: Leuchtmaske im Alphakanal der Farbtextur (1 = aus). */
const DING_FARBE = `uniform vec3 material_diffuse; uniform vec4 uTon; uniform float uBlass; float dGlut;
void getAlbedo() { ${RASTER} dAlbedo = material_diffuse.rgb; dGlut = 0.0;
  #ifdef STD_DIFFUSE_TEXTURE
    vec4 roh = texture2DBias({STD_DIFFUSE_TEXTURE_NAME}, {STD_DIFFUSE_TEXTURE_UV}, {STD_TEXTURE_BIAS}); vec3 tx = {STD_DIFFUSE_TEXTURE_DECODE}(roh).rgb; dAlbedo *= mix(vec3(dot(tx, vec3(0.3, 0.55, 0.15))), tx, uTon.w) * uTon.rgb; dGlut = clamp((1.0 - roh.a) * 1.25, 0.0, 1.0);
  #endif
}`;
const DING_GLUT = `uniform vec3 uInnen; uniform float uGlut; uniform vec4 uRand; uniform vec3 uWahl;
void getEmission() { float v = max(dot(dNormalW, dViewDirW), 0.0), r = pow(1.0 - v, 3.0); dEmission = dAlbedo * dGlut * uGlut + (dAlbedo * 0.75 + 0.04) * uRand.rgb * r * uRand.a * clamp(dNormalW.y * 0.6 + 0.6, 0.0, 1.0) + uWahl * (0.10 + 1.5 * r) + dAlbedo * uInnen * (0.62 + 0.38 * dNormalW.y); litArgs_albedo = dAlbedo * (1.0 - dGlut * 0.6); }`;
/** Menschen: Slot-Nummer im Rotkanal der Punktfarbe, Farbe aus der Palette der Person. */
const HAUT_FARBE = `uniform vec3 material_diffuse; uniform vec3 uPal[16]; uniform float uBlass; float dGlut;
void getAlbedo() { ${RASTER} dGlut = 0.0; int s = int(vVertexColor.r * 31.0 + 0.5); dAlbedo = uPal[clamp(s, 0, 15)];
  #ifdef STD_DIFFUSE_TEXTURE
    vec3 tx = {STD_DIFFUSE_TEXTURE_DECODE}(texture2DBias({STD_DIFFUSE_TEXTURE_NAME}, {STD_DIFFUSE_TEXTURE_UV}, {STD_TEXTURE_BIAS})).rgb; if (s == 0) tx = max(tx, vec3(0.80)); dAlbedo *= tx * 1.08; if (s <= 1) dAlbedo = mix(dAlbedo, dAlbedo * vec3(1.10, 0.93, 0.86), (1.0 - tx.g) * 0.9);
  #endif
}`;
/** Raumhülle: zwei Lichtkarten (Tag, Abend), Muster an der Wand, Relief im Streulicht. */
const RAUM_LICHT = `uniform sampler2D uLM1; uniform sampler2D uLM2; uniform vec4 uLicht; uniform vec3 uLichtFarbe;
void getLightMap() { vec3 a = texture2D(uLM1, vUv1).rgb, b = texture2D(uLM2, vUv1).rgb; dLightmap = mix(a * a * 4.0, b * b * 4.0 * uLichtFarbe, uLicht.x) * uLicht.y; dLightmap *= clamp(1.0 + 1.6 * dot(dNormalW - normalize(dVertexNormalW), vec3(-0.45, 0.62, 0.64)), 0.45, 1.6); }`;
const RAUM_FARBE = `uniform vec3 material_diffuse; uniform vec4 uRaum; uniform vec4 uMuster; uniform vec3 uMusterF; uniform float uBlass; uniform vec4 uTeil; float dGlut; ${RAUSCH}
float mst(vec2 p) { int k = int(uMuster.x + 0.5); p *= uMuster.y; vec2 i = floor(p), f = fract(p) - 0.5; float w = 0.03 * uMuster.y;
  if (k == 1) return smoothstep(-w, w, abs(f.x) - 0.25);
  if (k == 2) { if (mod(i.y, 2.0) > 0.5) f.x = fract(p.x + 0.5) - 0.5; return smoothstep(0.17 + w, 0.17 - w, length(f)); }
  if (k == 3) { float s = mod(i.x + i.y, 2.0) * 2.0 - 1.0; vec2 q = vec2(f.x * 0.8 + f.y * 0.6 * s, -f.x * 0.6 * s + f.y * 0.8); float r = length(vec2(q.x * 2.6, q.y)) - 0.40; float ad = smoothstep(0.015, 0.035, abs(q.x)); return smoothstep(w, -w, r) * mix(0.45, 1.0, ad); }
  if (k == 4) { vec2 q = vec2(fract(p.x + 0.5 * mod(i.y, 2.0)) - 0.5, f.y + 0.5); float r = length(q); return smoothstep(0.5, 0.5 - w, r) * (0.35 + 0.65 * step(0.5, fract(r * 5.0))); }
  if (k == 5) { float z = h21(i); vec2 q = f + (vec2(h21(i + 3.1), h21(i + 7.7)) - 0.5) * 0.6; float a = atan(q.y, q.x); return step(0.35, z) * smoothstep(w, -w, length(q) - (0.10 + 0.05 * cos(a * 5.0)) * (0.6 + z)); }
  if (k == 6) return smoothstep(w, -w, abs(abs(f.x) + abs(f.y) - 0.42) - 0.045);
  if (k == 7) { float a = 0.0; for (int o = 0; o < 3; o++) { float y = f.y + (float(o) - 1.0) * 0.33 - 0.10 * sin(p.x * 6.2832); a = max(a, smoothstep(0.05 + w, 0.05 - w, abs(y))); } return a; }
  return 0.0; }
void getAlbedo() { ${RASTER} float seit = (vPositionW.x - uRaum.x) * uRaum.y; if (seit > 2.585) discard; dGlut = 0.0; dAlbedo = material_diffuse.rgb;
  #ifdef STD_DIFFUSE_TEXTURE
    dAlbedo *= {STD_DIFFUSE_TEXTURE_DECODE}(texture2DBias({STD_DIFFUSE_TEXTURE_NAME}, {STD_DIFFUSE_TEXTURE_UV}, {STD_TEXTURE_BIAS})).rgb;
    vec2 ort = {STD_DIFFUSE_TEXTURE_UV}; ort = vec2(ort.x, 1.0 - ort.y) / uTeil.x; if (uMuster.x > 0.5 && ort.y > uMuster.w) dAlbedo = mix(dAlbedo, uMusterF * dot(dAlbedo, vec3(0.33)) * 1.6, mst(ort) * uMuster.z);
  #endif
}`;
const setzeChunks = (m, o) => { const c = m.getShaderChunks(pc.SHADERLANGUAGE_GLSL); for (const [k, v] of Object.entries(o)) c.set(k, v); };
const F4 = (...a) => new Float32Array(a);
export function dingStoff(src, o = {}) {
  const m = src.clone(); m.aoMap = m.glossMap || null; m.aoMapChannel = 'r'; m.useMetalness = true; setzeChunks(m, { diffusePS: DING_FARBE, emissivePS: DING_GLUT });
  m.setParameter('uTon', F4(...(o.ton || [1, 1, 1, 1]))); m.setParameter('uGlut', o.glut ?? 2.2); m.setParameter('uRand', F4(...(o.rand || [1, 0.92, 0.82, 0.5]))); m.setParameter('uWahl', F4(0, 0, 0).slice(0, 3)); m.setParameter('uBlass', 0); if (o.draussen) m.setParameter('uInnen', F4(0, 0, 0).slice(0, 3)); if (o.klar) { m.opacity = o.klar; m.blendType = pc.BLEND_PREMULTIPLIED; m.depthWrite = false; m.gloss = 0.95; } m.update(); return m;
}
export function hautStoff(src) { const m = src.clone(); m.aoMap = m.glossMap || null; m.aoMapChannel = 'r'; m.useMetalness = true; m.diffuseVertexColor = true; setzeChunks(m, { diffusePS: HAUT_FARBE, emissivePS: DING_GLUT }); m.setParameter('uGlut', 0); m.setParameter('uRand', F4(1, 0.90, 0.80, 0.7)); m.setParameter('uWahl', F4(0, 0, 0)); m.setParameter('uBlass', 0); m.setParameter('uPal[0]', new Float32Array(48).fill(0.8)); m.update(); return m; }
export function raumStoff(tex, lm1, lm2, glanz) { const m = new pc.StandardMaterial(); m.diffuseMap = tex.col; m.normalMap = tex.nor; if (glanz) { m.glossMap = tex.orm; m.glossMapChannel = 'g'; m.glossInvert = true; m.gloss = 1; m.useMetalness = true; m.metalness = 0; } else { m.useMetalness = false; m.specular = new pc.Color(0, 0, 0); m.gloss = 0; m.useSkybox = false; }  m.bumpiness = 0.9; m.lightMap = lm1; m.lightMapUv = 1; m.ambient = new pc.Color(0, 0, 0); m.cull = pc.CULLFACE_BACK; setzeChunks(m, { diffusePS: RAUM_FARBE, lightmapPS: RAUM_LICHT }); m.setParameter('uLM1', lm1); m.setParameter('uLM2', lm2); m.setParameter('uLicht', F4(0, 1, 0, 0)); m.setParameter('uLichtFarbe', F4(1, 1, 1)); m.setParameter('uMuster', F4(0, 1, 0, 0)); m.setParameter('uTeil', F4(1, 0, 0, 0)); m.setParameter('uRaum', F4(0, 0, 0, 0)); m.setParameter('uMusterF', F4(1, 1, 1)); m.setParameter('uBlass', 0); m.update(); return m; }

// ---------------------------------------------------------------- Lager: Modelle und Texturen
export class Lager {
  constructor(app, url) { this.app = app; this.url = url; this.c = new Map(); this.t = new Map(); this.info = null; }
  async start() { this.info = await (await fetch(this.url('info.json'), { credentials: 'same-origin' })).json(); }
  lade(name) {
    if (this.c.has(name)) return this.c.get(name).p; const e = {}; this.c.set(name, e);
    e.p = new Promise((ok, no) => { const a = new pc.Asset(name, 'container', { url: this.url(name + '.glb'), filename: name + '.glb' }); this.app.assets.add(a); a.once('load', () => { e.res = a.resource; this.teile(e); ok(e); }); a.once('error', (err) => { this.c.delete(name); no(new Error(`Modell ${name}: ${err}`)); }); this.app.assets.load(a); }); return e.p;
  }
  teile(e) { const root = e.res.instantiateRenderEntity(); e.netz = {}; e.mat = null; for (const r of root.findComponents('render')) for (const mi of r.meshInstances) { (e.netz[r.entity.name] = e.netz[r.entity.name] || []).push({ mesh: mi.mesh, mat: mi.material }); e.mat = e.mat || mi.material; mi.mesh.incRefCount?.(); } e.root = root; }
  textur(name, srgb, wiederholen = true) {
    const key = name + (srgb ? 's' : ''); if (this.t.has(key)) return this.t.get(key); const d = this.app.graphicsDevice, tx = new pc.Texture(d, { name, width: 4, height: 4, format: srgb ? pc.PIXELFORMAT_SRGBA8 : pc.PIXELFORMAT_RGBA8, mipmaps: true, anisotropy: 4, addressU: wiederholen ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE, addressV: wiederholen ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE });
    const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = /nor/.test(name) ? '#8080ff' : '#999'; g.fillRect(0, 0, 4, 4); tx.setSource(c); this.t.set(key, tx);
    tx.fertig = fetch(this.url(name + '.webp'), { credentials: 'same-origin' }).then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((b) => { tx.resize(b.width, b.height); tx.setSource(b); }).catch((err) => console.warn('Textur', name, err)); return tx;
  }
}
