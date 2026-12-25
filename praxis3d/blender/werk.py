# Werkbank für die Praxis: kurze Formbefehle, gemalte Materialien nach Art (Holz, Stoff, Metall …) und schnelles Backen.
# Baut auf lib.py auf (Formen, Skelett, Export). Boden z = 0, Vorderseite = -Y, 1 Einheit = 1 m.
import os, sys, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib
import random

S_, C_, T_ = math.sin, math.cos, 2 * math.pi
_n = [0]
def nm(p='t'): _n[0] += 1; return f'{p}{_n[0]}'
RND = random.Random(5)
def U(a, b): return RND.uniform(a, b)


# ---------------------------------------------------------------- Materialien nach Art
#        rau   metall wolke fein  kante ao   bump                         glanzvar
ARTEN = {
    'holz':    (.55, 0.0, .55, .25, .55, .85, [('faser', 1, .5)], .10),
    'lack':    (.34, 0.0, .18, .06, .55, .80, [('faser', 1, .15)], .05),
    'stoff':   (.94, 0.0, .30, .25, .22, .90, [('webe', 1, .5)], .03),
    'leder':   (.42, 0.0, .28, .12, .45, .85, [('narbe', 1, .35)], .08),
    'plastik': (.36, 0.0, .14, .05, .45, .75, [], .04),
    'gummi':   (.72, 0.0, .20, .10, .35, .80, [('korn', 1, .25)], .05),
    'metall':  (.26, 1.0, .22, .10, .60, .70, [('korn', 1, .08)], .10),
    'keramik': (.12, 0.0, .10, .03, .30, .70, [], .02),
    'papier':  (.88, 0.0, .12, .08, .10, .55, [], .02),
    'blatt':   (.48, 0.0, .60, .30, .35, .80, [('faser', 1, .25)], .06),
    'fell':    (.92, 0.0, .45, .45, .10, .85, [('fell', 1, .9)], .03),
    'stein':   (.80, 0.0, .65, .35, .60, .90, [('korn', 1, .8)], .10),
    'erde':    (.97, 0.0, .80, .60, .10, .80, [('korn', 1, 1.4)], .03),
    'leucht':  (.50, 0.0, .10, .04, .00, .15, [], .02),
    'haut':    (.50, 0.0, .10, .04, .00, .60, [], .03),
}
WM = {}


def mal(farbe, art='plastik', farbe2=None, glut=0.0, rau=None, fleck=None, streif=None, scale=1.0, metall=None):
    """Material holen oder anlegen. farbe2 = zweite Wolkenfarbe, fleck = (Farbe, Größe, Dichte), streif = (Achse 0..2, Frequenz, Farbe, Anteil 0..1)."""
    key = (farbe, art, farbe2, glut, rau, fleck, streif, scale, metall)
    if key in WM: return WM[key]
    r0, me, wolke, fein_, kante, ao, bump, gv = ARTEN[art]
    if rau is not None: r0 = rau
    if metall is not None: me = metall
    kurz = lambda h: '#' + ''.join(c * 2 for c in h[1:]) if h and len(h) == 4 else h
    farbe, farbe2 = kurz(farbe), kurz(farbe2); c1 = hexc(farbe); c2 = hexc(farbe2) if farbe2 else mulc(c1, .62)
    m = bpy.data.materials.new('w%d' % len(WM)); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes, nt.links
    def nd(t, **kw):
        x = N.new(t)
        for k, v in kw.items(): setattr(x, k, v)
        return x
    def inp(s, v):
        if hasattr(v, 'links'): L.new(v, s)
        else: s.default_value = v
    def mix(f, a, b, bl='MIX'):
        x = nd('ShaderNodeMix', data_type='RGBA', blend_type=bl); inp(x.inputs[0], f); inp(x.inputs[6], a); inp(x.inputs[7], b); return x.outputs[2]
    def ma(op, a, b=0.0, cl=False):
        x = nd('ShaderNodeMath', operation=op, use_clamp=cl); inp(x.inputs[0], a); inp(x.inputs[1], b); return x.outputs[0]
    def ramp(v, a, b, t0=0.0, t1=1.0):
        x = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); L.new(v, x.inputs[0])
        for i, q_ in ((1, a), (2, b), (3, t0), (4, t1)): x.inputs[i].default_value = q_
        return x.outputs[0]
    at = nd('ShaderNodeAttribute', attribute_name='lp'); pos = at.outputs['Vector']
    def strecken(v):
        mp = nd('ShaderNodeMapping'); L.new(pos, mp.inputs[0]); mp.inputs['Scale'].default_value = v; return mp.outputs[0]
    def noise(sc, det=3, ro=.55, vec=None, dist=0.0):
        x = nd('ShaderNodeTexNoise'); L.new(vec or pos, x.inputs['Vector']); x.inputs['Scale'].default_value = sc * scale; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = ro; x.inputs['Distortion'].default_value = dist; return x.outputs[0]
    big = noise(2.6, 2); fine = noise(16, 3, .6)
    if art in ('holz', 'lack'):
        fas = noise(3.2, 4, .62, strecken((1.6, 15, 15)), .5); ring = noise(1.1, 2, .5, strecken((.7, 7, 7)), 1.2)
        c = mix(ramp(ring, .34, .68, 0, wolke), c1, c2); c = mix(ramp(fas, .46, .74, 0, wolke * .8), c, mulc(c2, .78)); c = mix(ramp(fas, .52, .28, 0, fein_), c, mulc(c1, 1.28))
    elif art == 'metall':
        c = mix(ramp(big, .3, .7, 0, wolke), c1, c2); c = mix(ramp(fine, .4, .75, 0, fein_), c, mulc(c1, 1.2)); fas = fine
    else:
        c = mix(ramp(big, .26, .74, 0, wolke), c1, c2); c = mix(ramp(fine, .4, .8, 0, fein_), c, mulc(c1, 1.25)); fas = fine
    sep = nd('ShaderNodeSeparateXYZ'); L.new(pos, sep.inputs[0])
    if streif:
        ax, fr, sc, an = streif; v = ma('FRACT', ma('MULTIPLY', sep.outputs[ax], fr)); c = mix(ramp(v, an - .02, an + .02, 1, 0), c, hexc(sc))
    if fleck:
        fc, gr, di = fleck; v = nd('ShaderNodeTexVoronoi'); L.new(pos, v.inputs['Vector']); v.inputs['Scale'].default_value = di; c = mix(ramp(v.outputs['Distance'], gr * .8, gr, 1, 0), c, hexc(fc))
    rgh = ma('ADD', r0, ma('MULTIPLY', ma('SUBTRACT', fas, .5), gv * 3), True)
    h = None
    for a, _, k in bump:
        if a == 'faser': v = noise(3.2, 4, .62, strecken((1.6, 22, 22)), .4)
        elif a == 'webe': v = ma('MULTIPLY', ma('ADD', ma('SINE', ma('MULTIPLY', sep.outputs[0], 760)), ma('SINE', ma('MULTIPLY', ma('ADD', sep.outputs[1], sep.outputs[2]), 760))), .07)
        elif a == 'narbe': x = nd('ShaderNodeTexVoronoi', feature='SMOOTH_F1'); L.new(pos, x.inputs['Vector']); x.inputs['Scale'].default_value = 60; v = x.outputs['Distance']
        elif a == 'fell': v = noise(26, 4, .7, strecken((1, 1, .35)), .8)
        else: v = noise(46, 3, .7)
        v = ma('MULTIPLY', v, k); h = v if h is None else ma('ADD', h, v)
    bs = nd('ShaderNodeBsdfPrincipled'); bs.name = 'BSDF'; L.new(c, bs.inputs['Base Color']); L.new(rgh, bs.inputs['Roughness']); bs.inputs['Metallic'].default_value = me
    if h is not None: bp = nd('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .012; L.new(h, bp.inputs['Height']); L.new(bp.outputs[0], bs.inputs['Normal'])
    if glut: L.new(c, bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = glut * 3
    out = nd('ShaderNodeOutputMaterial'); out.name = 'OUT'; L.new(bs.outputs[0], out.inputs[0])
    def em(name, sock): e = nd('ShaderNodeEmission'); e.name = 'B_' + name; inp(e.inputs[0], sock)
    def comb(a, b, d): x = nd('ShaderNodeCombineColor'); inp(x.inputs[0], a); inp(x.inputs[1], b); inp(x.inputs[2], d); return x.outputs[0]
    em('COL', c); em('PAR', comb(rgh, me, float(glut))); em('MIX', comb(ao, kante, 0.0))
    aon = nd('ShaderNodeAmbientOcclusion', samples=1); aon.inputs['Distance'].default_value = .34
    bv = nd('ShaderNodeBevel', samples=2); bv.inputs['Radius'].default_value = .014
    geo = nd('ShaderNodeNewGeometry'); dt = nd('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L.new(bv.outputs[0], dt.inputs[0]); L.new(geo.outputs['Normal'], dt.inputs[1])
    em('GEO', comb(aon.outputs['AO'], ma('SUBTRACT', 1.0, dt.outputs['Value'], True), 0.0))
    WM[key] = m; return m


def P(f, **k): return mal(f, 'plastik', **k)
def S(f, **k): return mal(f, 'stoff', **k)
def H(f='#c98d55', f2=None, **k): return mal(f, 'holz', f2, **k)
def LK(f, **k): return mal(f, 'lack', **k)
def M(f='#cfd6e2', **k): return mal(f, 'metall', **k)
def K_(f='#f4f3ee', **k): return mal(f, 'keramik', **k)
def L_(f, **k): return mal(f, 'leder', **k)
def E(f, g=1.0, **k): return mal(f, 'leucht', glut=g, **k)
def B(f, f2=None, **k): return mal(f, 'blatt', f2, **k)
def PA(f='#fbf6ea', **k): return mal(f, 'papier', **k)
def GU(f='#2b2d36', **k): return mal(f, 'gummi', **k)
def FE(f, f2=None, **k): return mal(f, 'fell', f2, **k)
def ST(f, f2=None, **k): return mal(f, 'stein', f2, **k)
def ER(f='#4a3022', **k): return mal(f, 'erde', **k)
GOLD, CHROM, STAHL, EISEN = '#f2b632', '#e4e9f2', '#aab4c4', '#5a6072'


# ---------------------------------------------------------------- Formen, kurz
def lp(o, achse=None):
    """Eigene Koordinaten je Teil; bei Brettern läuft die Faser (x) entlang der längsten Kante."""
    if 'lp' in o.data.attributes: return o
    n = len(o.data.vertices); c = np.empty(n * 3, 'f'); o.data.vertices.foreach_get('co', c); c = c.reshape(n, 3)
    if achse is None: achse = int(np.argmax(np.ptp(c, axis=0))) if n else 0
    d = c[:, [achse, (achse + 1) % 3, (achse + 2) % 3]].copy(); d += np.array([U(-30, 30) for _ in range(3)], 'f')
    o.data.attributes.new('lp', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', d.ravel()); return o


def q(size, loc, mat, rot=(0, 0, 0), b=.02, seg=2, taper=1.0, sub=0, jit=0.0):
    b = min(b, min(size) * .48); o = box(nm('q'), size, (0, 0, 0), (0, 0, 0), mat, b, seg, jit, _n[0], taper, sub); lp(o); return xform(o, loc, rot)
def z(r, h, loc, mat, rot=(0, 0, 0), seg=22, b=.012, r2=None, hohl=0):
    """Zylinder, Unterkante auf loc; r2 = Radius oben; hohl = Wandstärke (oben offen)."""
    r2 = r if r2 is None else r2; b = min(b, h * .3, r * .5, max(r2, .001) * .5)
    pr = [(0, 0), (r - b, 0), (r, b), (r2, h - b), (r2 - b, h)]
    pr += [(r2 - hohl, h), (r2 - hohl, h - b), (max(.004, r - hohl), hohl), (0, hohl)] if hohl else [(0, h)]
    o = lathe(nm('z'), pr, mat, seg); lp(o, 2); return xform(o, loc, rot)
def dreh(prof, mat, loc=(0, 0, 0), rot=(0, 0, 0), seg=24, wob=0.0): o = lathe(nm('d'), prof, mat, seg, wob=wob); lp(o, 2); return xform(o, loc, rot)
def k(r, loc, mat, rot=(0, 0, 0), seg=18, rings=12, fn=None): o = blob(nm('k'), r, mat=mat, seg=seg, rings=rings, fn=fn); lp(o); return xform(o, loc, rot)
def t(pts, r, mat, seg=9, n=10, closed=False, cap=True, flat=1.0, flat_axis=None): return lp(tube(nm('t'), pts, r, mat, seg, n, cap, flat, flat_axis, closed))
def ring(r, d, loc, mat, rot=(0, 0, 0), seg=8, n=28): o = t([(S_(a) * r, C_(a) * r, 0) for a in [T_ * i / 14 for i in range(14)]], d, mat, seg, n, True); return xform(o, loc, rot)
def pl(um, d, mat, loc=(0, 0, 0), rot=(0, 0, 0), b=.008): o = plate(nm('p'), um, d, mat, b); lp(o); return xform(o, loc, rot)
def kissen(size, loc, mat, rot=(0, 0, 0), e=.42, seg=22, rings=12, bauch=.0):
    """Polster: abgerundeter Kasten mit weichem Bauch."""
    f = lambda v: Vector([math.copysign(abs(c) ** e, c) for c in v]) * (1 + bauch * (1 - abs(v.z)))
    o = blob(nm('ki'), (size[0] / 2, size[1] / 2, size[2] / 2), mat=mat, seg=seg, rings=rings, fn=f); lp(o); return xform(o, loc, rot)
def blatt(L, W, mat, loc, rot, bend=.5, fold=.25, n=6, thick=.008, wave=0.0): o = leaf(nm('b'), L, W, mat, bend, fold, n, thick=thick, wave=wave); lp(o, 2); return xform(o, loc, rot)
def schrift(txt, h, d, mat, loc, rot=(0, 0, 0), font=None, mitte=True):
    """Buchstaben als Körper, lesbar von vorn (-Y)."""
    cu = bpy.data.curves.new(nm('s'), 'FONT'); cu.body = txt; cu.size = h; cu.extrude = d / 2; cu.bevel_depth = min(d, h) * .12; cu.bevel_resolution = 0; cu.resolution_u = 2
    if mitte: cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    if font: cu.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new(nm('s'), cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    o = bpy.data.objects.new(nm('s'), me); bpy.context.scene.collection.objects.link(o); me.materials.clear(); me.materials.append(mat); lp(o, 0); xform(o, rot=(pi / 2, 0, 0)); return xform(o, loc, rot)
def rolle_(r, l, loc, mat, rot=(0, 0, 0), seg=22, b=.02): """Zylinder entlang X, mittig."""; return xform(z(r, l, (0, 0, -l / 2), mat, seg=seg, b=b), loc=loc, rot=(rot[0], rot[1] + pi / 2, rot[2]))
def spiegel_x(o): c = copy(o, nm('m')); return xform(c, scale=(-1, 1, 1))
def um(o, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    for x in (o if isinstance(o, (list, tuple)) else [o]): xform(x, loc, rot, s)
    return o


FONT = os.path.join(ROOT, 'blender', 'schrift.ttf')  # Lato Black (OFL)


# ---------------------------------------------------------------- Zusammenbauen, Backen, Ausgeben
def bauen(items, nur=None):
    """items: [Funktion, …]. Jede liefert eine Liste von Teilen oder {'': Teile, 'unterteil@x,y,z': Teile}. Gibt (Objekte, Infos) zurück."""
    objs, info = [], {}
    for f in items:
        n = f.__name__.rstrip('_')
        if nur and n not in nur: continue
        RND.seed(len(n) * 977 + sum(map(ord, n))); r = f(); r = r if isinstance(r, dict) else {'': r}; info[n] = {}
        for key, parts in r.items():
            sub, _, ort = key.partition('@'); ort = [float(x) for x in ort.split(',')] if ort else [0, 0, 0]
            flat = []
            def ein(x):
                if isinstance(x, (list, tuple)): [ein(y) for y in x]
                elif x is not None: flat.append(x)
            ein(parts)
            for p in flat: lp(p)
            name = n + ('__' + sub if sub else ''); o = join(flat, name); c = np.empty(len(o.data.vertices) * 3, 'f'); o.data.vertices.foreach_get('co', c); c = c.reshape(-1, 3)
            info[n][sub] = {'ort': ort, 'min': [round(float(v), 3) for v in c.min(0)], 'max': [round(float(v), 3) for v in c.max(0)], 'tris': tris(o)}; objs.append(o)
        for x in [x for x in bpy.data.objects if x.type == 'MESH' and x not in objs]: bpy.data.objects.remove(x)  # verworfene Teile
    return objs, info


def bogen(name, objs, info, cols=5, step=1.9, size=(1400, 1000), az=14, el=24, samples=14, bg='#6f7896'):
    """Vorschaubild: alle Teile auf einem Raster, Unterteile an ihrem Platz."""
    seen = []
    for o in objs:
        n, _, sub = o.name.partition('__')
        if n not in seen: seen.append(n)
        i = seen.index(n); ort = info[n][sub]['ort']; o.location = ((i % cols) * step + ort[0], (i // cols) * step * 1.15 + ort[1], ort[2])
    studio(300, samples, bg); s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = size; R = (len(seen) - 1) // cols + 1; W = min(cols, len(seen))
    hoch = max(c[2] for o in objs for c in o.bound_box); cam(((W - 1) * step / 2, (R - 1) * step * 1.15 / 2, max(.75, hoch / 2)), max(W * step, R * step * 1.5, hoch * 2.1) * 1.18, az, el, 38); render(os.path.join(PREV, name + '.png')); print('BILD', os.path.join(PREV, name + '.png'), flush=True)


def _pass(o, mats, art, res, spp, typ='EMIT'):
    im = bpy.data.images.new('p_' + art, res, res, alpha=False, float_buffer=(art != 'COL')); im.colorspace_settings.name = 'sRGB' if art == 'COL' else 'Non-Color'
    if art == 'NOR': im.generated_color = (.5, .5, 1, 1)
    for m in mats:
        nt = m.node_tree; tn = nt.nodes.get('ZIEL') or nt.nodes.new('ShaderNodeTexImage'); tn.name = 'ZIEL'; tn.image = im; nt.nodes.active = tn
        for l in list(nt.nodes['OUT'].inputs[0].links): nt.links.remove(l)
        nt.links.new(nt.nodes['BSDF' if art == 'NOR' else 'B_' + art].outputs[0], nt.nodes['OUT'].inputs[0])
    bpy.context.scene.cycles.samples = spp; t0 = time.time(); bpy.ops.object.bake(type='NORMAL' if art == 'NOR' else 'EMIT', use_clear=(art != 'NOR'))
    a = np.empty(res * res * 4, 'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); print(f'  {art} {res} {time.time() - t0:.0f}s', flush=True); return a.reshape(res, res, 4)


def _gr(a, res):
    k_ = res // a.shape[0]
    if k_ <= 1: return a
    b = np.repeat(np.repeat(a, k_, 0), k_, 1)  # vergrößern und weichzeichnen
    for ax in (0, 1):
        for _ in range(k_): b = (np.roll(b, 1, ax) + 2 * b + np.roll(b, -1, ax)) / 4
    return b


def _sm(x, a, b): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


def backen(o, name, res=2048, spp=18, schatten=(.46, .36, .56)):
    """Farbe (+ Leuchten im Alphakanal), ORM, Normalen als PNG in build/models/tex. Ecken und Kanten entstehen in EINEM Strahlendurchgang."""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.use_denoising = False; s.render.bake.margin = max(4, res // 256); s.render.bake.margin_type = 'EXTEND'
    if 'Boden' in bpy.data.objects: bpy.data.objects['Boden'].hide_render = True
    bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); mats = list({m.name: m for m in o.data.materials}.values()); g = res // 2; t0 = time.time()
    col = _pass(o, mats, 'COL', res, 2)[..., :3]; par = _pass(o, mats, 'PAR', g, 1); mx = _gr(_pass(o, mats, 'MIX', g, 1)[..., :3], res); geo = _gr(_pass(o, mats, 'GEO', g, spp)[..., :3], res); nor = _pass(o, mats, 'NOR', g, 2)
    ao = _sm(geo[..., 0], .12, .92); ed = _sm(geo[..., 1], .015, .16) * mx[..., 1]; dun = (1 - ao) * mx[..., 0]
    c = col * (1 - dun[..., None] * (1 - np.array(schatten, 'f'))); hell = np.clip(col * 1.28 + .13, 0, 1); c = c + (hell - c) * (ed * .75)[..., None]
    d = os.path.join(OUT, 'tex'); os.makedirs(d, exist_ok=True)
    def speichern(a, k_, cs):
        r_ = a.shape[0]; im = bpy.data.images.new(name + k_, r_, r_, alpha=a.shape[2] == 4); im.alpha_mode = 'CHANNEL_PACKED'; im.colorspace_settings.name = cs
        if a.shape[2] == 3: a = np.dstack([a, np.ones((r_, r_), 'f')])
        im.pixels.foreach_set(np.clip(a, 0, 1).astype('f').ravel()); im.filepath_raw = os.path.join(d, f'{name}_{k_}.png'); im.file_format = 'PNG'; im.save(); return im
    gl = _gr(par[..., 2:3], res); speichern(np.dstack([c, 1 - .8 * np.clip(gl[..., 0], 0, 1)]), 'col', 'sRGB')
    ag = geo[::2, ::2, 0] if geo.shape[0] == res else geo[..., 0]; speichern(np.dstack([_sm(ag, .0, .95), par[..., 0], par[..., 1]]), 'orm', 'Non-Color'); speichern(nor[..., :3], 'nor', 'Non-Color')
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    def tex(k_, cs): x = nt.nodes.new('ShaderNodeTexImage'); x.image = bpy.data.images.load(os.path.join(d, f'{name}_{k_}.png')); x.image.colorspace_settings.name = cs; x.image.alpha_mode = 'CHANNEL_PACKED'; return x
    nt.links.new(tex('col', 'sRGB').outputs[0], b.inputs['Base Color']); to = tex('orm', 'Non-Color'); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(to.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness']); nt.links.new(sp.outputs[2], b.inputs['Metallic'])
    n_ = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('nor', 'Non-Color').outputs[0], n_.inputs[1]); nt.links.new(n_.outputs[0], b.inputs['Normal'])
    o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons)); o.data.update(); print(f'GEBACKEN {name} {res} in {time.time() - t0:.0f}s', flush=True)


def satz(name, items, res=2048, spp=18):
    """Aufruf: b.sh datei.py <satz> [vorschau|backen] [name,name …]"""
    a = args(); mode = a[1] if len(a) > 1 else 'vorschau'; nur = a[2].split(',') if len(a) > 2 else None
    reset(); WM.clear(); objs, info = bauen(items, nur); print('DREIECKE', name, sum(tris(o) for o in objs), {n: sum(v['tris'] for v in d.values()) for n, d in info.items()}, flush=True)
    if mode == 'vorschau': return bogen(name, objs, info)
    if mode == 'zaehlen': return
    seen = []
    for i, o in enumerate(objs): xform(o, loc=((i % 9) * 5.5, (i // 9) * 6.5, 0)); o['ix'] = i
    ix = {o.name: o['ix'] for o in objs}
    for o in objs: g = o.vertex_groups.new(name=o.name); g.add(range(len(o.data.vertices)), 1, 'REPLACE')
    o = join(objs, name); unwrap(o, .0012); studio(300); backen(o, name, res, spp); names = [g.name for g in o.vertex_groups]; out = []
    for g, n in enumerate(names):
        c = copy(o, n); bm = bmesh.new(); bm.from_mesh(c.data); dl = bm.verts.layers.deform.active; bmesh.ops.delete(bm, geom=[v for v in bm.verts if g not in v[dl]], context='VERTS'); bm.to_mesh(c.data); bm.free(); c.vertex_groups.clear(); i = ix[n]
        xform(c, loc=(-(i % 9) * 5.5, -(i // 9) * 6.5, 0)); c.data.name = n
        if 'lp' in c.data.attributes: c.data.attributes.remove(c.data.attributes['lp'])
        out.append(c)
    bpy.data.objects.remove(o); export(name, out, anim=False)
    with open(os.path.join(OUT, name + '.json'), 'w') as f: json.dump(info, f)
