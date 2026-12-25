# Raumhüllen (Boden, Wände, Sockel, Vertäfelung) mit zwei vorberechneten Lichtkarten (Tag, Abend) und nahtlose Oberflächen.
#   huelle.py kacheln          nahtlose Texturen (Dielen, Fischgrät, Fliesen …) → build/models/kachel/*.png
#   huelle.py raeume [r1,…]    Hüllen + Lichtkarten → build/models/raeume.glb, build/models/licht/*.png
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werk import *

B, T, HO = 5.4, 4.8, 3.0          # Breite (x), Tiefe (y: hinten +2,4), Höhe
HI, VO = T / 2, -T / 2
# Je Raum: Fenster [(Wand, Mitte, Höhe der Mitte)], Tür (Wand, Mitte), Vertäfelungshöhe, Licht, Boden-/Wandfarbe fürs Streulicht
RAEUME = {
    'r1':  dict(fe=[('h', -1.25, 1.62)], tu=('h', 1.75), vt=.98, boden='#b9814e', wand='#f2dcc0', unten='#f4ead9'),
    'r2':  dict(fe=[('h', 1.15, 1.62)], tu=('h', -1.95), vt=.98, boden='#c08a58', wand='#cfe6df', unten='#f6efe2'),
    'r4':  dict(fe=[('h', 1.80, 1.80)], tu=('h', -1.95), vt=1.30, boden='#dfe9ea', wand='#ffe3d3', unten='#ffffff'),
    'r6':  dict(fe=[('h', 1.35, 1.62)], tu=('h', -1.85), vt=.98, boden='#a5713f', wand='#d8d3f0', unten='#f3eee6'),
    'r7':  dict(fe=[('h', .30, 1.62)], tu=('h', -1.95), vt=.0, boden='#c79a63', wand='#ffe2b0', unten='#ffe2b0'),
    'r3':  dict(fe=[('h', -1.35, 1.72), ('h', .75, 1.72)], tu=('h', 2.1), vt=.0, boden='#555b6e', wand='#d9cbb8', unten='#d9cbb8'),
    'r8':  dict(fe=[('h', -1.35, 1.62)], tu=('h', 1.85), vt=.98, boden='#8f5f38', wand='#ffd0c4', unten='#f6ece4'),
    'r5':  dict(fe=[], tu=('h', 2.0), vt=.0, boden='#a8774a', wand='#d29a5e', unten='#d29a5e', warm=1),
    'r9':  dict(fe=[], tu=('h', -1.95), vt=.98, boden='#7a4a34', wand='#c8705c', unten='#8a4a40', rot=1),
    'r10': dict(fe=[('h', .0, 1.62)], tu=('h', 1.95), vt=.98, boden='#94683f', wand='#c4dcc0', unten='#f1ece0'),
    'r11': dict(fe=[('h', -1.65, 1.72), ('h', 1.65, 1.72)], tu=('r', .9), vt=.0, boden='#c99a62', wand='#e6d4f4', unten='#e6d4f4'),
    'r12': dict(fe=[('h', 1.45, 1.72)], tu=('h', -1.95), vt=.0, boden='#4a5268', wand='#bfd6e6', unten='#bfd6e6'),
    'r13': dict(fe=[('h', -1.5, 1.70), ('h', 1.1, 1.70)], tu=('r', 1.5), vt=.0, boden='#cfe6ec', wand='#d8f0f4', unten='#d8f0f4', pool=1),
}
FB, FH, TB, TH = 1.50, 1.30, 1.00, 2.18
POOL = (-2.05, 1.35, -1.75, .55)      # x0, x1, y0, y1 im Boden


def quad(vs, uv, mat_i, M_): M_[0].extend(tuple(v) for v in vs); n = len(M_[0]); M_[1].append((n - 4, n - 3, n - 2, n - 1)); M_[2].extend(uv); M_[3].append(mat_i)


def huelle(name, R):
    """Ein Netz mit drei Materialien: 0 Boden, 1 Wand, 2 Holzwerk (Sockel, Vertäfelung, Leisten), 3 Becken. uv = Meter, uv2 = Lichtkarte."""
    M_ = ([], [], [], [])
    # Boden in Feldern (für das Becken ausgespart)
    xs = [-B / 2, B / 2]; ys = [VO, HI]
    if R.get('pool'): xs = [-B / 2, POOL[0], POOL[1], B / 2]; ys = [VO, POOL[2], POOL[3], HI]
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            if R.get('pool') and i == 1 and j == 1: continue
            a, b, c, d = xs[i], xs[i + 1], ys[j], ys[j + 1]; quad([(a, c, 0), (b, c, 0), (b, d, 0), (a, d, 0)], [(a, c), (b, c), (b, d), (a, d)], 0, M_)
    if R.get('pool'):
        x0, x1, y0, y1 = POOL; t_ = -1.05; quad([(x0, y0, t_), (x1, y0, t_), (x1, y1, t_), (x0, y1, t_)], [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 3, M_)
        for a, b in (((x0, y1), (x1, y1)), ((x1, y1), (x1, y0)), ((x0, y0), (x0, y1)), ((x1, y0), (x0, y0))): L = math.dist(a, b); quad([(*a, t_), (*b, t_), (*b, 0), (*a, 0)], [(0, t_), (L, t_), (L, 0), (0, 0)], 3, M_)
    # Wände mit Löchern: Raster aus allen Kanten
    def wand(w, loecher):
        L = B if w == 'h' else T; pu = {'h': lambda u, z_, d=0: (u, HI - d, z_), 'l': lambda u, z_, d=0: (-B / 2 + d, u, z_), 'r': lambda u, z_, d=0: (B / 2 - d, -u, z_)}[w]
        us = sorted({-L / 2, L / 2, *[v for a, b, c, d in loecher for v in (a, b)]}); zs = sorted({0, HO, *[v for a, b, c, d in loecher for v in (c, d)]})
        for i in range(len(us) - 1):
            for j in range(len(zs) - 1):
                m_ = ((us[i] + us[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)
                if any(a < m_[0] < b and c < m_[1] < d for a, b, c, d in loecher): continue
                a, b, c, d = us[i], us[i + 1], zs[j], zs[j + 1]; quad([pu(a, c), pu(b, c), pu(b, d), pu(a, d)], [(a, c), (b, c), (b, d), (a, d)], 1, M_)
        for a, b, c, d in loecher:  # Laibung nach außen
            for p_, q_ in (((a, c), (b, c)), ((b, c), (b, d)), ((b, d), (a, d)), ((a, d), (a, c))): quad([pu(*p_, -.22), pu(*q_, -.22), pu(*q_), pu(*p_)], [(0, 0), (1, 0), (1, .22), (0, .22)], 2, M_)
        return pu, L
    lo = {'h': [], 'l': [], 'r': []}
    for w, m_, h in R['fe']: lo[w].append((m_ - FB / 2, m_ + FB / 2, h - FH / 2, h + FH / 2))
    w, m_ = R['tu']; lo[w].append((m_ - TB / 2, m_ + TB / 2, 0, TH)); W = {w: wand(w, L) for w, L in lo.items()}
    me = bpy.data.meshes.new(name); me.from_pydata(M_[0], [], M_[1]); me.uv_layers.new(name='UVMap'); me.uv_layers['UVMap'].data.foreach_set('uv', np.array(M_[2], 'f').ravel()); me.polygons.foreach_set('material_index', M_[3])
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.data.update(); extra = []
    # Holzwerk: Sockelleiste, Vertäfelung mit Füllungen, Abschlussleiste, Deckenleiste
    LE = mal('#ffffff', 'lack')
    def leiste(w, a, b, z0, h, d): L = b - a; return [um(q((L, d, h), (0, 0, 0), LE, b=min(h, d) * .28), *{'h': ((a + L / 2, HI - d / 2, z0 + h / 2), (0, 0, 0)), 'l': ((-B / 2 + d / 2, a + L / 2, z0 + h / 2), (0, 0, pi / 2)), 'r': ((B / 2 - d / 2, -(a + L / 2), z0 + h / 2), (0, 0, pi / 2))}[w])]
    for w in 'hlr':
        L = B if w == 'h' else T; frei = [(-L / 2, L / 2)]
        for a, b, c, d in lo[w]:
            if c < .3: frei = [s for f0, f1 in frei for s in ((f0, a - .06), (b + .06, f1)) if s[1] - s[0] > .05]
        for f0, f1 in frei:
            extra += leiste(w, f0, f1, 0, .16, .045)
            if R['vt']:
                n = max(1, round((f1 - f0) / .52)); s = (f1 - f0) / n; extra += leiste(w, f0, f1, .16, R['vt'] - .16, .018) + leiste(w, f0, f1, R['vt'] - .02, .065, .062)
                for i in range(n): extra += [um(q((s - .13, .022, R['vt'] - .42), (0, 0, 0), LE, b=.012), *{'h': ((f0 + s * (i + .5), HI - .025, (R['vt'] + .14) / 2), (0, 0, 0)), 'l': ((-B / 2 + .025, f0 + s * (i + .5), (R['vt'] + .14) / 2), (0, 0, pi / 2)), 'r': ((B / 2 - .025, -(f0 + s * (i + .5)), (R['vt'] + .14) / 2), (0, 0, pi / 2))}[w])]
        extra += leiste(w, -L / 2, L / 2, HO - .11, .11, .09)
    if R.get('pool'):
        x0, x1, y0, y1 = POOL; extra += [q((x1 - x0 + .36, .18, .06), ((x0 + x1) / 2, y, .02), LE, b=.022) for y in (y0 - .09, y1 + .09)] + [q((.18, y1 - y0, .06), (x, (y0 + y1) / 2, .02), LE, b=.022) for x in (x0 - .09, x1 + .09)]
    h = join(extra, name + '_h'); h.data.materials.clear(); uvl = h.data.uv_layers.new(name='UVMap'); co = np.array([h.data.vertices[l.vertex_index].co[:] for l in h.data.loops], 'f'); nn = np.array([p.normal[:] for p in h.data.polygons for _ in p.loop_indices], 'f'); ax = np.abs(nn).argmax(1)
    uvl.data.foreach_set('uv', np.where((ax == 0)[:, None], co[:, [1, 2]], np.where((ax == 1)[:, None], co[:, [0, 2]], co[:, [0, 1]])).astype('f').ravel())
    return o, h


def farbmat(c, rauh=.8): m = bpy.data.materials.new('f'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs[0].default_value = hexc(c); b.inputs['Roughness'].default_value = rauh; return m


def backen_licht(o, name, R, res=512):
    """Diffuses Licht (direkt + gestreut, ohne Farbe) für Tag und Abend."""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 5; s.cycles.sample_clamp_indirect = 4; s.cycles.use_denoising = False; s.render.bake.margin = 6; d = os.path.join(OUT, 'licht'); os.makedirs(d, exist_ok=True)
    w = s.world or bpy.data.worlds.new('W'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; li = []
    def flaeche(ort, rot, gr, en, col, art='AREA', **k):
        l = bpy.data.lights.new('l', art); l.energy = en; l.color = col
        if art == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = gr
        else: l.shadow_soft_size = gr
        ob = bpy.data.objects.new('l', l); ob.location = ort; ob.rotation_euler = rot; s.collection.objects.link(ob); li.append(ob); return l
    im = bpy.data.images.new('lm', res, res, alpha=False, float_buffer=True)
    for m in o.data.materials: nt = m.node_tree; tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = im; nt.nodes.active = tn; uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'Licht'; nt.links.new(uv.outputs[0], tn.inputs[0])
    o.data.uv_layers['Licht'].active = True; bpy.context.view_layer.objects.active = o; [x.select_set(False) for x in bpy.context.selected_objects]; o.select_set(True)
    for zeit in ('tag', 'nacht'):
        for x in li: bpy.data.objects.remove(x)
        li.clear(); tag = zeit == 'tag'; bg.inputs[0].default_value = (.80, .88, 1, 1) if tag else (.10, .14, .34, 1); bg.inputs[1].default_value = .42 if tag else .16
        for wd, m_, h in R['fe']:  # Himmelslicht durchs Fenster
            flaeche((m_, HI + .10, h), (-pi / 2, 0, 0), (FB, FH), 92 if tag else 9, (.86, .93, 1) if tag else (.42, .56, 1))
        if R.get('rot'): flaeche((.4, .6, 1.9), (0, 0, 0), .16, 70, (1, .16, .08), 'POINT'); flaeche((-1.6, 1.2, 2.4), (0, 0, 0), .16, 22, (1, .42, .2), 'POINT')
        elif R.get('warm'): [flaeche((x, 1.9, .30), (0, 0, 0), .10, 13, (1, .60, .26), 'POINT') for x in (-1.6, -.4, .8)]; flaeche((.2, -.2, 2.72), (0, 0, 0), .20, 46 if tag else 40, (1, .72, .42), 'POINT')
        elif R.get('pool'): flaeche((0, 0, 2.95), (0, 0, 0), (3.4, 2.4), 80 if tag else 26, (.92, .97, 1) if tag else (.70, .82, 1)); flaeche((-.35, -.6, -.7), (pi, 0, 0), (2.4, 1.6), 16 if tag else 34, (.35, .85, 1))
        else:
            for x, y in ((-1.25, .1), (1.25, .1)): flaeche((x, y, 2.30), (0, 0, 0), .16, 20 if tag else 50, (1, .84, .62) if tag else (1, .70, .40), 'POINT')
        for x, y in ((-B / 2 + .06, -1.2), (B / 2 - .06, -1.2)): flaeche((0, VO - .7, 2.1), (1.15, 0, 0), (4.6, 1.6), 16 if tag else 7, (1, .97, .93) if tag else (.75, .74, 1)); break
        s.cycles.samples = 72; t0 = time.time(); s.render.bake.use_pass_direct = True; s.render.bake.use_pass_indirect = True; s.render.bake.use_pass_color = False; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True)
        a = np.empty(res * res * 4, 'f'); im.pixels.foreach_get(a); a = a.reshape(res, res, 4)[..., :3]
        for _ in range(2):  # leicht glätten gegen Rauschen
            for ax in (0, 1): a = (np.roll(a, 1, ax) + 2 * a + np.roll(a, -1, ax)) / 4
        e = np.sqrt(np.clip(a / 4.0, 0, 1)); im2 = bpy.data.images.new(f'{name}_{zeit}', res, res, alpha=False); im2.colorspace_settings.name = 'Non-Color'; im2.pixels.foreach_set(np.dstack([e, np.ones((res, res), 'f')]).astype('f').ravel()); im2.filepath_raw = os.path.join(d, f'{name}_{zeit}.png'); im2.file_format = 'PNG'; im2.save(); print(f'LICHT {name} {zeit} {time.time() - t0:.0f}s mittel {a.mean():.2f} max {a.max():.1f}', flush=True)


def raeume(nur=None):
    out = []
    for name, R in RAEUME.items():
        if nur and name not in nur: continue
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.cycles.device = 'CPU'; WM.clear(); RND.seed(4); o, h = huelle(name, R)
        for m in (farbmat(R['boden']), farbmat(R['wand']), farbmat('#ffffff'), farbmat('#8fdcee')): o.data.materials.append(m)
        h.data.materials.append(farbmat(R['unten']))
        for p in h.data.polygons: p.material_index = 0
        o = join([o, h], name)
        if 'lp' in o.data.attributes: o.data.attributes.remove(o.data.attributes['lp'])
        uv = o.data.uv_layers.new(name='Licht'); o.data.uv_layers.active = uv; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.004); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.004, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
        # Deckel über dem Raum, damit Licht wie im geschlossenen Raum streut (kommt nicht mit in den Export)
        dk = lib._obj('deckel', [(-B / 2, VO, HO), (B / 2, VO, HO), (B / 2, HI, HO), (-B / 2, HI, HO)], [(0, 1, 2, 3)], farbmat('#f6efe4'), False); backen_licht(o, name, R, 512); bpy.data.objects.remove(dk)
        for i, n in enumerate(('boden', 'wand', 'holz', 'becken', 'holz')): m = o.data.materials[i]; m.name = f'{n}{i}'; [m.node_tree.nodes.remove(x) for x in list(m.node_tree.nodes) if x.type in ('TEX_IMAGE', 'UVMAP')]
        o.data.uv_layers['UVMap'].active = True; o.data.uv_layers['UVMap'].active_render = True; p = os.path.join(OUT, f'huelle_{name}.glb'); [x.select_set(False) for x in bpy.context.selected_objects]; o.select_set(True); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_normals=True, export_texcoords=True, export_materials='EXPORT'); print('EXPORT', p, tris(o), flush=True)


# ---------------------------------------------------------------- Nahtlose Oberflächen (orthografisch gerendert, Kante auf Kante)
def kachel(name, teile, gr, res=1024, hoehe=.05):
    """teile: Funktion, die Objekte im Feld [0,gr]² baut; sie werden 3×3 wiederholt, fotografiert wird das mittlere Feld."""
    objs = [x for x in teile if x]; s = bpy.context.scene; o = join(objs, 'k'); lp(o); alle = [o]
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            if i or j: c = bpy.data.objects.new('kk', o.data); c.location = (i * gr, j * gr, 0); s.collection.objects.link(c)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = gr; co = bpy.data.objects.new('c', c); co.location = (gr / 2, gr / 2, 3); s.collection.objects.link(co); s.camera = co; s.render.engine = 'CYCLES'; s.render.resolution_x = s.render.resolution_y = res; s.cycles.use_denoising = False; s.render.film_transparent = False; s.render.filter_size = 1.0; s.view_settings.view_transform = 'Raw'; s.cycles.max_bounces = 0; bilder = {}; d = os.path.join(OUT, 'kachel'); os.makedirs(d, exist_ok=True); mats = list({m.name: m for m in o.data.materials}.values())
    for m in mats:  # Normalen als Farbe
        nt = m.node_tree; bs = nt.nodes['BSDF']; bump = next((l.from_node for l in bs.inputs['Normal'].links), None); g = nt.nodes.new('ShaderNodeNewGeometry'); ad = nt.nodes.new('ShaderNodeVectorMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = (.5, .5, .5); ad.inputs[2].default_value = (.5, .5, .5); nt.links.new((bump.outputs[0] if bump else g.outputs['Normal']), ad.inputs[0]); e = nt.nodes.new('ShaderNodeEmission'); e.name = 'B_NOR'; nt.links.new(ad.outputs[0], e.inputs[0])
    for art, spp in (('COL', 6), ('PAR', 3), ('MIX', 1), ('GEO', 28), ('NOR', 6)):
        for m in mats: nt = m.node_tree; [nt.links.remove(l) for l in list(nt.nodes['OUT'].inputs[0].links)]; nt.links.new(nt.nodes['B_' + art].outputs[0], nt.nodes['OUT'].inputs[0])
        s.cycles.samples = spp; p = f'/tmp/_{name}_{art}.exr'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '16'; s.render.filepath = p; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; a = np.empty(res * res * 4, 'f'); im.pixels.foreach_get(a); bilder[art] = a.reshape(res, res, 4)[..., :3]; bpy.data.images.remove(im); os.remove(p)
    lin = np.clip(bilder['COL'], 0, 1); col = np.where(lin <= .0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - .055); ao = _smx(bilder['GEO'][..., 0], .10, .95); ed = _smx(bilder['GEO'][..., 1], .015, .16) * bilder['MIX'][..., 1]; dun = (1 - ao) * bilder['MIX'][..., 0]; c_ = col * (1 - dun[..., None] * (1 - np.array((.42, .34, .46), 'f'))); hell = np.clip(col * 1.25 + .10, 0, 1); c_ = c_ + (hell - c_) * (ed * .6)[..., None]
    def spe(a, k_): im = bpy.data.images.new(k_, res, res, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([np.clip(a, 0, 1), np.ones((res, res), 'f')]).astype('f').ravel()); im.filepath_raw = os.path.join(d, f'{name}_{k_}.png'); im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
    spe(c_, 'col'); spe(np.dstack([_smx(bilder['GEO'][..., 0], 0, .95), bilder['PAR'][..., 0], bilder['PAR'][..., 1]]), 'orm'); spe(bilder['NOR'], 'nor'); print('KACHEL', name, flush=True)
def _smx(x, a, b): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


def kacheln():
    W1 = ['#ffffff', '#efe9e2', '#dcd2c8', '#f6efe8', '#e6dcd2']  # hell gehalten: die Farbe gibt der Raumstil
    hz = lambda: mal(RND.choice(W1), 'holz', '#a89888')
    def dielen():
        p = []; n = 8; b = 2.4 / n
        for i in range(n):
            y = U(0, 2.4); L = [0]; 
            for off in (0, 1.2): p.append(q((b - .010, 1.2 - .008, .05), ((i + .5) * b, y + off + .6 - (2.4 if y + off + .6 > 2.4 else 0), 0), hz(), (U(-.004, .004), U(-.004, .004), 0), .007, 2))
        return p
    def fisch():
        s, n = .15, 4; p = []  # Block-Fischgrät, wiederholt sich nach 8 Feldern = 1,2 m
        for k_ in range(8): p += [q((n * s - .007, s - .007, .05), (k_ * s + n * s / 2, (k_ + .5) * s, 0), hz(), b=.006), q((s - .007, n * s - .007, .05), ((k_ + .5) * s, ((k_ - 7) % 8) * s + n * s / 2, 0), hz(), b=.006)]
        return p
    def fliese(): F = [mal(c, 'keramik', rau=.16) for c in ('#ffffff', '#f2f5f6', '#e8eef0')]; return [q((.29, .29, .05), ((i + .5) * .3, (j + .5) * .3, 0), RND.choice(F), (U(-.006, .006), U(-.006, .006), 0), .012, 3) for i in range(4) for j in range(4)] + [q((1.2, 1.2, .02), (.6, .6, -.005), mal('#b8b0a8', 'stein'), b=0, seg=1)]
    def metro(): F = [mal(c, 'keramik', rau=.12) for c in ('#ffffff', '#f4f7f8', '#e9eff1')]; return [q((.292, .142, .05), (((i + .5 + .5 * (j % 2)) * .3) % 1.2 if not (j % 2 and i == 3) else 0, (j + .5) * .15, 0), RND.choice(F), (U(-.01, .01), U(-.006, .006), 0), .018, 3) for i in range(4) for j in range(8)] + [q((1.2, 1.2, .02), (.6, .6, -.005), mal('#c4beb8', 'stein'), b=0, seg=1)]
    def mosaik(): F = [mal(c, 'keramik', rau=.10) for c in ('#ffffff', '#cfeaf0', '#a8dcea', '#e6f6fa', '#8fd0e4')]; return [q((.092, .092, .04), ((i + .5) * .1, (j + .5) * .1, 0), RND.choice(F), b=.010, seg=2) for i in range(12) for j in range(12)] + [q((1.2, 1.2, .02), (.6, .6, -.005), mal('#e8f2f4', 'stein'), b=0, seg=1)]
    def gummi(): p = [q((.594, .594, .05), ((i + .5) * .6, (j + .5) * .6, 0), GU('#d8d8dc'), b=.006) for i in range(2) for j in range(2)]; return p + [k((U(.006, .014), U(.006, .012), .004), (U(.02, 1.18), U(.02, 1.18), .026), mal(RND.choice(['#ffffff', '#ffb46a', '#8fd8ff', '#8a8a96']), 'gummi'), (0, 0, U(0, 3)), 7, 4) for _ in range(420)]
    def latten(): return [q((.142, 2.4, .05), ((i + .5) * .15, 1.2, 0), hz(), (0, U(-.01, .01), 0), .010, 2) for i in range(16)]
    def ziegel():
        F = ['#ffffff', '#e6d8cf', '#cdbab0', '#f2e6de']; p = [q((1.2, 1.2, .02), (.6, .6, -.012), mal('#d8d0c8', 'stein'), b=0, seg=1)]
        for j in range(12):
            for i in range(4 + j % 2): x = (i + (.5 if j % 2 == 0 else 0)) * .3; p.append(q((.288 if 0 < x < 1.2 else .288, .088, .06), (x, (j + .5) * .1, 0), mal(RND.choice(F), 'stein', '#a8988e'), (U(-.02, .02), U(-.02, .02), U(-.006, .006)), .014, 2, jit=.004))
        return p
    def putz(): o = q((1.2, 1.2, .02), (.6, .6, 0), mal('#ffffff', 'papier', '#f3eee8'), b=0, seg=1); return [o] + [k((U(.08, .22), U(.06, .16), .0012), (U(.1, 1.1), U(.1, 1.1), .0095), mal('#ffffff', 'papier', '#f3eee8'), (0, 0, U(0, 3)), 12, 5) for _ in range(90)]
    def teppich_(): return [q((2.4 / 40 - .001, 2.4 / 40 - .001, .02), ((i + .5) * .06, (j + .5) * .06, 0), mal('#ffffff' if (i // 5 + j // 5) % 2 else '#e6e0da', 'stoff'), b=.010, seg=2) for i in range(40) for j in range(40)]
    for name, f, gr in (('dielen', dielen, 2.4), ('fisch', fisch, 1.2), ('fliese', fliese, 1.2), ('metro', metro, 1.2), ('mosaik', mosaik, 1.2), ('gummi', gummi, 1.2), ('latten', latten, 2.4), ('ziegel', ziegel, 1.2), ('putz', putz, 1.2)):
        if len(args()) > 1 and name not in args()[1].split(','): continue
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.cycles.device = 'CPU'; WM.clear(); RND.seed(11); kachel(name, f(), gr)


if __name__ == '__main__':
    a = args(); kacheln() if a[0] == 'kacheln' else raeume(a[1].split(',') if len(a) > 1 else None)
