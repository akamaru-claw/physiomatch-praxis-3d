# Menschen: ein Körper mit Skelett, dazu Köpfe, Frisuren, Bärte, Brillen, Mützen und Dinge für die Hand.
# Farben sind NICHT gebacken: jeder Punkt trägt eine Slot-Nummer (Vertexfarbe R = Slot/31), die Farbe kommt im Browser aus einer
# Palette je Person. Gebacken wird nur das Relief: Falten, Schatten, Kanten, Haarsträhnen.
#   b.sh leute.py koerper|haare|hand [vorschau|backen]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werk import *

HAUT, WANGE, HEMD, AERMEL, HOSE, WADE, SCHUH, SOHLE, HAAR, KRAGEN, AUGE, GLANZ, MUND, BRAUE, ZIER, ZUNGE = range(16)
# Vorschaufarben (nur fürs Bild, nicht im Export)
FARBE = {HAUT: '#f3c9a3', WANGE: '#f09a86', HEMD: '#2bb5a8', AERMEL: '#f3c9a3', HOSE: '#3a3f5a', WADE: '#3a3f5a', SCHUH: '#ffffff', SOHLE: '#e8ecf4', HAAR: '#6a3a1a', KRAGEN: '#eafffb', AUGE: '#2a1a16', GLANZ: '#ffffff', MUND: '#7a2a34', BRAUE: '#4a2814', ZIER: '#ffd23d', ZUNGE: '#ff7a86'}
VORSCHAU = [True]
BONES = {
    'root': ((0, 0, 0), None), 'huefte': ((0, 0, .58), 'root'), 'rumpf': ((0, 0, .70), 'huefte'), 'brust': ((0, 0, .86), 'rumpf'), 'kopf': ((0, 0, 1.035), 'brust'),
    'bauch': ((0, -.04, .72), 'rumpf'), 'busen': ((0, -.07, .87), 'brust'),
    'arm.L': ((.170, 0, .945), 'brust'), 'unter.L': ((.215, 0, .765), 'arm.L'), 'hand.L': ((.234, 0, .600), 'unter.L'),
    'arm.R': ((-.170, 0, .945), 'brust'), 'unter.R': ((-.215, 0, .765), 'arm.R'), 'hand.R': ((-.234, 0, .600), 'unter.R'),
    'bein.L': ((.080, 0, .555), 'huefte'), 'schien.L': ((.083, 0, .315), 'bein.L'), 'fuss.L': ((.083, .005, .078), 'schien.L'),
    'bein.R': ((-.080, 0, .555), 'huefte'), 'schien.R': ((-.083, 0, .315), 'bein.R'), 'fuss.R': ((-.083, .005, .078), 'schien.R'),
    'auge.L': ((.086, -.20, 1.285), 'kopf'), 'auge.R': ((-.086, -.20, 1.285), 'kopf'), 'braue.L': ((.088, -.20, 1.365), 'kopf'), 'braue.R': ((-.088, -.20, 1.365), 'kopf'),
    'mund': ((0, -.205, 1.165), 'kopf'), 'offen': ((0, -.200, 1.160), 'kopf'),
}
KOPF = Vector(BONES['kopf'][0])


def mt(slot, art):
    f = FARBE[slot] if VORSCHAU[0] else '#f4f4f4'; hell = VORSCHAU[0]
    f2 = None if hell else {'stoff': '#d6d6d6', 'haut': '#e6e6e6', 'fell': '#a8a8a8', 'leder': '#d0d0d0', 'plastik': '#e8e8e8', 'keramik': '#f0f0f0', 'metall': '#d8d8d8'}.get(art, '#dcdcdc')
    return mal(f, art, f2)
def slot(o, s):
    if isinstance(o, (list, tuple)): [slot(x, s) for x in o]; return o
    a = o.data.color_attributes.new('Slot', 'FLOAT_COLOR', 'POINT'); n = len(o.data.vertices); a.data.foreach_set('color', np.tile(np.array([s / 31, 0, 0, 1], 'f'), n)); return o


def loft(rows, mat, seg=30, kappe=(True, True)):
    """Körper aus Ellipsen: [(z, rx, ry, dy, ecke), …]; ecke 1 = rund, kleiner = eckiger."""
    vs, fs = [], []
    for z_, rx, ry, dy, e in rows:
        for j in range(seg): a = T_ * j / seg; c, s = S_(a), -C_(a); vs.append(Vector((math.copysign(abs(c) ** e, c) * rx, math.copysign(abs(s) ** e, s) * ry + dy, z_)))
    for i in range(len(rows) - 1):
        for j in range(seg): fs.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    if kappe[0]: fs.append(tuple(range(seg))[::-1])
    if kappe[1]: fs.append(tuple((len(rows) - 1) * seg + j for j in range(seg)))
    return lp(fix_normals(lib._obj(nm('lo'), vs, fs, mat)))


# ---------------------------------------------------------------- Kopf
KR = (.226, .214, .236); KM = Vector((0, -.004, 1.272))
def kopfform(v):
    w = 1 + .075 * smooth(clamp(-v.z * 1.2 + .25)) - .05 * max(0, v.z) ** 2; return Vector((v.x * w * (1 - .06 * max(0, -v.z - .55)), v.y * (1 + .05 * max(0, v.y)) - .02 * max(0, -v.z), v.z * (1 - .03 * max(0, -v.z))))
def kopf():
    h = k(KR, KM, mt(HAUT, 'haut'), seg=44, rings=30, fn=kopfform); p = [slot(h, HAUT)]; F = Surf(h); B_ = {}
    ein = lambda o, s, b: (slot(o, s), p.append(o), B_.setdefault(b, []).append(o)); B_['kopf'] = [h]
    for s in (-1, 1):
        ein(k((.030, .050, .060), (s * .224, .012, 1.255), mt(HAUT, 'haut'), (0, s * .18, s * .25), 16, 12), HAUT, 'kopf'); ein(k((.014, .028, .036), (s * .243, .000, 1.255), mt(WANGE, 'haut'), (0, s * .18, s * .25), 12, 9), WANGE, 'kopf')
        c, n = F.front(s * .086, 1.285, -.002); R = look_rot(n); b = 'auge.' + ('L' if s > 0 else 'R')
        ein(um(k((.033, .013, .047), (0, 0, 0), mt(AUGE, 'keramik'), seg=20, rings=14), c, R), AUGE, b); ein(um(k((.0115, .006, .0135), (.010, -.0118, .017), mt(GLANZ, 'keramik'), seg=10, rings=7), c, R), GLANZ, b); ein(um(k((.0055, .004, .0065), (-.011, -.0115, -.018), mt(GLANZ, 'keramik'), seg=8, rings=6), c, R), GLANZ, b)
        A = [F.front(s * (.088 + d), 1.362 + z_, .004)[0] for d, z_ in ((-.040, .012), (-.012, .021), (.020, .016), (.046, -.004))]; ein(t(A, [.0085, .0125, .0115, .006], mt(BRAUE, 'fell'), 8, 10), BRAUE, 'braue.' + ('L' if s > 0 else 'R'))
        c, n = F.front(s * .140, 1.205, -.0065); ein(um(k((.034, .009, .024), (0, 0, 0), mt(WANGE, 'haut'), seg=18, rings=10), c, look_rot(n)), WANGE, 'kopf')
    c, n = F.front(0, 1.232, .006); ein(k((.027, .025, .023), c, mt(HAUT, 'haut'), seg=16, rings=12), HAUT, 'kopf')
    A = [F.front(x, z_, .003)[0] for x, z_ in ((-.052, 1.180), (-.030, 1.164), (0, 1.158), (.030, 1.164), (.052, 1.180))]; ein(t(A, [.004, .0066, .0070, .0066, .004], mt(MUND, 'haut'), 8, 16), MUND, 'mund')
    c, n = F.front(0, 1.158, -.004); R = look_rot(n); ein(um(k((.036, .012, .030), (0, 0, 0), mt(MUND, 'haut'), seg=20, rings=12), c, R), MUND, 'offen'); ein(um(k((.024, .009, .013), (0, -.0062, -.014), mt(ZUNGE, 'haut'), seg=14, rings=8), c, R), ZUNGE, 'offen'); ein(um(q((.040, .008, .010), (0, -.0070, .018), mt(GLANZ, 'keramik'), b=.003), c, R), GLANZ, 'offen')
    for b, L in B_.items(): bind(L, b)
    return p


# ---------------------------------------------------------------- Körper
def gewicht_rumpf(co):
    z_ = co.z; w = {}
    a = clamp((z_ - .60) / .12); b = clamp((z_ - .77) / .13); w['huefte'] = 1 - a; w['rumpf'] = a * (1 - b); w['brust'] = b
    vorn = clamp(-co.y / .10); ba = vorn * math.exp(-((z_ - .715) / .085) ** 2) * math.exp(-(co.x / .13) ** 2); bu = vorn * math.exp(-((z_ - .865) / .055) ** 2) * math.exp(-((abs(co.x) - .07) / .062) ** 2)
    m_ = 1 - .85 * max(ba, bu); w = {k_: v * m_ for k_, v in w.items()}; w['bauch'] = .85 * ba if ba > bu else 0; w['busen'] = .85 * bu if bu >= ba else 0; return w


def koerper():
    p = []; ST_, HT = mt(HEMD, 'stoff'), mt(HAUT, 'haut'); ein = lambda o, s: (p.append(slot(o, s)), o)[1]
    # Oberteil mit leichtem Saum, Halsausschnitt und Kragen
    r = [(.560, .148, .124, 0, .96), (.566, .160, .135, 0, .95), (.590, .163, .138, 0, .95), (.640, .153, .129, -.002, .95), (.700, .150, .126, -.004, .95), (.770, .156, .127, -.004, .94), (.840, .168, .129, -.002, .92), (.900, .176, .124, 0, .92), (.945, .166, .112, .002, .94), (.978, .128, .096, .004, .98), (1.000, .088, .080, .006, 1), (1.006, .074, .070, .006, 1)]
    bind_fn(ein(subsurf(loft(r, ST_, 32), 1), HEMD), gewicht_rumpf); bind_fn(ein(t([(S_(a) * .163, -C_(a) * .138, .572) for a in [T_ * i / 20 for i in range(20)]], .0065, ST_, 6, 40, True), HEMD), gewicht_rumpf)
    kr = [(S_(a) * .098, -C_(a) * .091 + .004, .990 - .046 * max(0, C_(a)) ** 3) for a in [T_ * i / 20 for i in range(20)]]; bind(ein(t(kr, .0150, mt(KRAGEN, 'stoff'), 8, 40, True, flat=.85), KRAGEN), 'brust')
    bind(ein(t([(0, .004, .94), (0, .002, 1.075)], [.066, .062], HT, 16, 5), HAUT), 'brust'); bind(ein(k((.066, .026, .044), (0, -.088, .968), HT, seg=16, rings=10), HAUT), 'brust')
    # Brusttasche mit Stift, Namensschild (Zier)
    bind(ein(q((.060, .010, .056), (.080, -.124, .850), ST_, (.05, 0, .28), .006), HEMD), 'brust'); bind(ein(t([(.092, -.128, .846), (.094, -.128, .892)], .0048, mt(ZIER, 'plastik'), 6, 2), ZIER), 'brust'); bind(ein(q((.056, .007, .028), (-.080, -.1265, .876), mt(ZIER, 'plastik'), (.02, 0, -.28), .004), ZIER), 'brust')
    # Hose
    HO = mt(HOSE, 'stoff'); r = [(.470, .070, .070, 0, 1), (.490, .125, .108, 0, .95), (.530, .146, .124, 0, .94), (.590, .143, .120, 0, .95), (.625, .134, .114, 0, .96)]; bind(ein(subsurf(loft(r, HO, 28), 1), HOSE), 'huefte')
    for s in (-1, 1):
        L = '.L' if s > 0 else '.R'; H_, KN, FU = Vector((s * .080, 0, .555)), Vector((s * .083, 0, .315)), Vector((s * .083, .005, .078)); ch = [('bein' + L, H_), ('schien' + L, KN), ('fuss' + L, FU)]
        o = ein(t([H_ + Vector((0, 0, -.015)), H_.lerp(KN, .5), KN + Vector((0, -.004, .03)), KN + Vector((0, -.004, -.04))], [.084, .080, .074, .070], HO, 16, 14), HOSE); bind_chain(o, ch, .30)
        o = ein(t([KN + Vector((0, -.004, .035)), KN.lerp(FU, .5), FU + Vector((0, 0, .055)), FU + Vector((0, 0, .022))], [.0705, .068, .070, .073], mt(WADE, 'stoff'), 16, 14, cap=True), WADE); bind_chain(o, ch, .30)
        o = ein(ring(.0725, .0055, FU + Vector((0, 0, .020)), mt(WADE, 'stoff'), seg=6), WADE); bind(o, 'schien' + L)
        # Schuh: Kappe, Zunge, Schnürsenkel, Sohle
        SM = mt(SCHUH, 'leder'); f_ = lambda v: Vector((v.x * (1 + .10 * max(0, -v.y)), v.y, max(v.z, -.62) * (1 - .30 * max(0, -v.y))))
        teile = [slot(k((.066, .122, .066), (s * .086, -.040, .062), SM, seg=26, rings=16, fn=f_), SCHUH), slot(k((.070, .127, .020), (s * .086, -.040, .018), mt(SOHLE, 'gummi'), seg=28, rings=8), SOHLE), slot(t([(s * .083, .005, .06), (s * .083, .005, .098)], [.060, .058], SM, 14, 3), SCHUH), slot(ring(.059, .008, (s * .083, .005, .096), SM, seg=6), SCHUH)]
        teile += [slot(t([(s * .086 - .030, -.052 - i * .024, .108 - i * .013), (s * .086, -.058 - i * .024, .117 - i * .013), (s * .086 + .030, -.052 - i * .024, .108 - i * .013)], .0052, mt(SOHLE, 'stoff'), 6, 6), SOHLE) for i in range(3)]
        for o in teile: p.append(o); bind(o, 'fuss' + L)
        # Arme: Ärmel bis über den Ellbogen, Unterarm eigener Slot, Hand mit Fingern
        A, E_, W_ = (Vector(BONES[b + L][0]) for b in ('arm', 'unter', 'hand')); ch = [('arm' + L, A), ('unter' + L, E_), ('hand' + L, W_)]; d1 = (E_ - A); d2 = (W_ - E_)
        o = ein(t([A + Vector((-s * .030, 0, -.004)), A + d1 * .15, A + d1 * .5, A + d1 * .80], [.050, .066, .060, .0585], ST_, 16, 12), HEMD); bind_chain(o, ch, .22); o = ein(ring(.0575, .0062, (0, 0, 0), ST_, seg=6), HEMD); xform(o, A + d1 * .80, up_rot(d1.normalized())); bind(o, 'arm' + L)
        o = ein(t([A + d1 * .45, A + d1 * .85, E_ + d2 * .25, E_ + d2 * .65, W_ + d2 * .06], [.050, .0495, .0480, .0430, .0395], mt(AERMEL, 'haut'), 16, 18), AERMEL); bind_chain(o, ch, .32)
        hd = [k((.0245, .040, .046), (0, 0, -.044), HT, seg=16, rings=12), t([(0, -.020, -.020), (-s * .004, -.046, -.040), (-s * .008, -.052, -.066)], [.0165, .0155, .0135], HT, 9, 8)] + [t([(0, y, -.066), (-s * .003, y * 1.04, -.092), (-s * .012, y * 1.02, -.112 + abs(y) * .22)], [.0140, .0132, .0118], HT, 9, 7) for y in (-.027, -.009, .009, .027)]
        for o in hd: slot(o, HAUT); xform(o, W_ + d2 * .02, (0, 0, 0)); p.append(o); bind(o, 'hand' + L)
    return p + kopf()


# ---------------------------------------------------------------- Haare: Haube über dem Kopf plus Strähnen
def haube(maske, d=.030, seg=56, rings=40, art='fell', rau=0.0):
    """maske(v) -> 0..1: wo Haare liegen (v = Richtung auf der Einheitskugel, vorn = -y). Der Rest verschwindet im Kopf."""
    def f(v):
        b = kopfform(v); m_ = smooth(clamp(maske(v))); n = 1 + rau * mnoise.noise(v * 6) if rau else 1; return b * (1 + (m_ * (d * n + .030) - .030) / .225)
    return slot(k(KR, KM, mt(HAAR, art), seg=seg, rings=rings, fn=f), HAAR)
def auf(x, y, z_, off=.0):
    """Punkt über der Kopfoberfläche in Richtung (x, y, z)."""
    v = Vector((x, y, z_)).normalized(); b = kopfform(v); return KM + Vector((b.x * KR[0], b.y * KR[1], b.z * KR[2])) * (1 + off / .225)
def str_(pts, r, seg=9, n=12, flat=.62): return slot(t(pts, r, mt(HAAR, 'fell'), seg, n, flat=flat), HAAR)
hint = lambda v, z0=-.42: clamp((v.y + .10) * 5) * clamp((v.z - z0) * 6)      # Hinterkopf
ober = lambda v, z0=.34: clamp((v.z - z0 - .18 * max(0, -v.y)) * 7)              # Oberkopf
def basis(v, z0=-.42, st=.40): return max(hint(v, z0), ober(v, st))


def kurz():
    p = [haube(lambda v: basis(v, -.35), .030)]
    for x0, x1, h, l in ((-.55, .15, .74, .0), (-.35, .45, .80, .01), (-.12, .72, .78, .008), (.12, .92, .66, .0), (-.70, -.18, .62, .0)): p.append(str_([auf(x0, -.25, h + .22, .028), auf((x0 + x1) / 2, -.66, h * .92, .050 + l), auf(x1, -.80, h * .60, .030)], [.040, .058, .016]))
    return p + [str_([auf(s * .95, -.18, .30, .022), auf(s * .98, -.24, .02, .018), auf(s * .97, -.22, -.16, .008)], [.030, .024, .006]) for s in (-1, 1)]
def stachel():
    p = [haube(lambda v: basis(v, -.32), .028)]
    for i in range(26): a = i * 2.399; r = .16 + .74 * math.sqrt(i / 26); x, y = S_(a) * r, C_(a) * r * .9 - .06; z_ = math.sqrt(max(.04, 1 - min(.93, r * r))); b = auf(x, y, z_, .012); d = Vector((x * .55, y * .35 - .20, .95)).normalized(); p.append(str_([b, b + d * .055 + Vector((0, -.006, 0)), b + d * U(.105, .135) + Vector((x * .02, -.030, 0))], [.036, .028, .003], 7, 6, .8))
    return p
def glatze(): return [haube(lambda v: clamp((v.y + .28) * 6) * clamp((v.z + .42) * 7) * clamp((.36 - v.z) * 6), .026)]
def undercut():
    p = [haube(lambda v: clamp((v.y + .10) * 5) * clamp((v.z + .32) * 7), .008), haube(lambda v: ober(v, .46), .040)]
    for x in (-.42, -.18, .06, .30, .52): p.append(str_([auf(x, .55, .85, .030), auf(x, -.05, 1.05, .066), auf(x + .05, -.62, .82, .052), auf(x + .12, -.78, .62, .022)], [.030, .056, .046, .010]))
    return p
def dutt():
    p = [haube(lambda v: basis(v, -.45, .36), .026)] + [slot(k((.088, .086, .080), KM + Vector((0, .055, .272)), mt(HAAR, 'fell'), seg=22, rings=15, fn=lumpy(.05, 3, 2)), HAAR), slot(ring(.062, .015, KM + Vector((0, .048, .214)), mt(ZIER, 'stoff'), (-.18, 0, 0), 8), ZIER)]
    p += [str_([KM + Vector((S_(a) * .075, .055 + C_(a) * .072, .245)), KM + Vector((S_(a + .9) * .094, .055 + C_(a + .9) * .092, .280)), KM + Vector((S_(a + 1.8) * .050, .055 + C_(a + 1.8) * .050, .345))], [.016, .021, .010], 7, 7) for a in (T_ * i / 6 for i in range(6))]
    for s in (-1, 1): p += [str_([auf(s * .12, -.55, .86, .022), auf(s * .60, -.62, .52, .030), auf(s * .92, -.34, .16, .020)], [.026, .040, .014]), str_([auf(s * .93, -.30, .10, .016), auf(s * .96, -.34, -.16, .018), auf(s * .92, -.42, -.36, .020)], [.016, .012, .003], 7, 8)]
    return p
def pony_(p):
    for x0, x1, z1 in ((-.10, -.66, .40), (.05, .66, .40), (-.02, -.30, .56), (.02, .34, .56)): p.append(str_([auf(x0, -.30, .95, .024), auf((x0 + x1) / 2, -.72, .74, .040), auf(x1, -.80, z1, .026)], [.032, .052, .014]))
    return p
def zopf():
    p = pony_([haube(lambda v: basis(v, -.45, .36), .026)]); b = KM + Vector((0, .205, .130)); p += [slot(ring(.034, .015, b + Vector((0, .022, .0)), mt(ZIER, 'stoff'), (pi / 2 - .5, 0, 0), 8, 18), ZIER)]
    for dx, r in ((0, .050), (-.028, .034), (.028, .034), (.0, .030)): p.append(str_([b, b + Vector((dx * .8, .085, .012)), b + Vector((dx * 1.5, .120, -.110)), b + Vector((dx * 1.2, .085, -.235)), b + Vector((dx * .4, .100, -.330 + abs(dx)))], [r * .7, r, r * 1.05, r * .75, .004], 9, 16, .85))
    return p
def vorhang(p, z1, n=13, wel=0.0, d0=.030, vorn=.10, breit=1.0):
    """Lange Strähnen rund um den Hinterkopf bis z1."""
    for i in range(n):
        a = lerp(-pi * .5 - vorn, pi * .5 + vorn, i / (n - 1)); x, y = S_(a), C_(a); e = Vector((x * .205 * breit, y * .165 + .035, z1 + U(-.018, .018) + .03 * abs(x) ** 3)); m_ = auf(x, y, -.35, .034); w = lambda s: Vector((C_(a) * s, -S_(a) * s, 0)) * wel
        p.append(str_([auf(x * .8, y * .8, .55, d0), auf(x, y, .10, d0 + .014), m_ + w(.03), m_.lerp(e, .55) + w(-.034), e + w(.02)], [.030, .046, .050, .046, .006], 9, 18))
    return p
def lang(): return vorhang(pony_([haube(lambda v: basis(v, -.60, .36), .030)]), .835)
def wellen(): return vorhang(pony_([haube(lambda v: basis(v, -.60, .36), .034)]), .820, 13, 1.0, .034, .10, 1.08)
def bob(): return vorhang(pony_([haube(lambda v: basis(v, -.60, .36), .032)]), 1.035, 15, 0, .034, .24, 1.10)
def locken_auf(p, n, z0, r0, vorn=.34):
    for i in range(n):
        h = 1 - 2 * (i + .5) / n; a = i * 2.399; rr = math.sqrt(1 - h * h); v = Vector((S_(a) * rr, C_(a) * rr, h))
        if basis(v, z0, vorn) > .35: c = auf(v.x, v.y, v.z, .030 + U(0, .016)); p.append(slot(k((r0 * U(.85, 1.2),) * 3, c, mt(HAAR, 'fell'), (U(0, 3), U(0, 3), 0), 10, 8, lumpy(.18, 2.2, i)), HAAR))
    return p
def locken(): return locken_auf([haube(lambda v: basis(v, -.35, .34), .026)], 170, -.35, .040)
def llocken():
    p = locken_auf([haube(lambda v: basis(v, -.60, .36), .028)], 150, -.55, .040)
    for i in range(46): a = lerp(-pi * .56, pi * .56, (i % 12) / 11) + U(-.06, .06); h = 1.13 - (i // 12) * .085 + U(-.02, .02); p.append(slot(k((.044 * U(.85, 1.2),) * 3, (S_(a) * (.215 + U(-.01, .025)), C_(a) * .185 + .03, h), mt(HAAR, 'fell'), (U(0, 3), 0, 0), 10, 8, lumpy(.18, 2.2, i)), HAAR))
    return p
def flecht():
    p = pony_([haube(lambda v: basis(v, -.45, .36), .026)])
    for s in (-1, 1):
        C = catmull([auf(s * .90, .30, -.30, .022), KM + Vector((s * .245, .015, -.200)), KM + Vector((s * .215, -.075, -.320)), KM + Vector((s * .190, -.110, -.440))], 11)
        for i in range(10): c, d = C[i], (C[i + 1] - C[i]).normalized(); r = lerp(.036, .024, i / 9); p.append(slot(um(k((r, r * .82, r * 1.02), (0, 0, 0), mt(HAAR, 'fell'), (0, (.5 if i % 2 else -.5), 0), 12, 9), c, up_rot(d)), HAAR))
        p += [slot(ring(.020, .009, C[10], mt(ZIER, 'stoff'), up_rot((C[10] - C[9]).normalized()), 7, 14), ZIER), str_([C[10], C[10] + Vector((s * .004, -.004, -.045))], [.018, .003], 8, 4)]
    return p
def spacebuns():
    p = pony_([haube(lambda v: basis(v, -.45, .36), .026)])
    for s in (-1, 1): p += [slot(k((.078, .074, .072), KM + Vector((s * .150, .030, .232)), mt(HAAR, 'fell'), seg=20, rings=14, fn=lumpy(.06, 3, s)), HAAR), slot(ring(.050, .012, KM + Vector((s * .128, .026, .186)), mt(ZIER, 'stoff'), (0, s * .5, 0), 7, 18), ZIER)]
    return p

def afro():
    p = [haube(lambda v: basis(v, -.40, .20), .105, rau=.25)]
    for i in range(210):
        h = 1 - 2 * (i + .5) / 210; a = i * 2.399; rr = math.sqrt(1 - h * h); v = Vector((S_(a) * rr, C_(a) * rr, h))
        if basis(v, -.42, .22) > .35: c = auf(v.x, v.y, v.z, .098 + U(0, .022)); p.append(slot(k((.050 * U(.85, 1.2),) * 3, c, mt(HAAR, 'fell'), (U(0, 3), U(0, 3), 0), 9, 7, lumpy(.22, 3.0, i)), HAAR))
    return p
def dreads():
    p = [haube(lambda v: basis(v, -.45, .36), .024)]
    for i in range(30):
        a = lerp(-pi * .60, pi * .60, (i % 15) / 14) + U(-.05, .05); r = i // 15; x, y = S_(a), C_(a); l = U(.955, 1.035) - .02 * r; w = U(-.018, .018)
        p.append(str_([auf(x * .35, y * .35 + .1, .92, .018), auf(x * .92, y * .92, .42 - .1 * r, .030 + .012 * r), auf(x, y, -.05, .036), Vector((x * .245 + w, y * .205 + .03, l + .10)), Vector((x * .238 - w, y * .200 + .03, l))], [.016, .021, .021, .019, .012], 8, 14, .95))
    return p + [str_([auf(s * .16, -.55, .84, .024), auf(s * .62, -.66, .50, .034), auf(s * .90, -.42, .10, .024), auf(s * .92, -.42, -.30, .020)], [.018, .021, .018, .010], 8, 12, .95) for s in (-1, 1)]
def anime():
    p = [haube(lambda v: basis(v, -.42, .34), .034)]
    for i in range(24): a = i * 2.399; r = .20 + .78 * math.sqrt(i / 24); x, y = S_(a) * r, C_(a) * r * .95 + .02; z_ = math.sqrt(max(.05, 1 - min(.93, r * r))); b = auf(x, y, z_, .010); d = Vector((x * 1.0, y * .75 + .10, .72 - .25 * r)).normalized(); l = U(.17, .23); p.append(str_([b, b + d * l * .45, b + d * l + Vector((0, .012, .020))], [.058, .044, .002], 7, 7, .72))
    for x0, x1, z1 in ((-.30, -.62, .22), (-.12, -.22, .12), (.06, .10, .20), (.24, .50, .12), (.42, .74, .24)): p.append(str_([auf(x0, -.35, .92, .024), auf((x0 + x1) / 2, -.78, .62, .046), auf(x1, -.90, z1, .024)], [.036, .046, .002], 8, 9, .6))
    return p
def emo():
    p = vorhang([haube(lambda v: basis(v, -.55, .36), .030)], 1.075, 13, 0, .032, .16, 1.04)
    for i in range(6): f = i / 5; p.append(str_([auf(.42 - .16 * f, .10 - .5 * f, .95, .028), auf(.10 - .34 * f, -.62, .80 - .08 * f, .052), auf(-.36 - .30 * f, -.84, .34 - .10 * f, .040), auf(-.62 - .24 * f, -.74, -.12 - .06 * f, .026)], [.032, .054, .044, .004], 9, 13, .55))
    return p + [str_([auf(.44, -.20, .92, .026), auf(.78, -.55, .52, .034), auf(.93, -.36, .02, .022)], [.030, .046, .006])]
def samurai():
    p = [haube(lambda v: basis(v, -.42, .32), .022)]; b = KM + Vector((0, .115, .235)); p += [slot(ring(.030, .013, b, mt(ZIER, 'stoff'), (-.6, 0, 0), 8, 18), ZIER)]
    for i in range(7): a = T_ * i / 7; p.append(str_([auf(S_(a) * .7, C_(a) * .55 + .1, .72, .018), auf(S_(a) * .34, C_(a) * .3 + .30, .98, .030), b + Vector((S_(a) * .012, C_(a) * .010, .0))], [.022, .030, .014], 7, 8))
    for dx in (-.022, 0, .022): p.append(str_([b, b + Vector((dx, .030, .070)), b + Vector((dx * 1.8, .090, .090)), b + Vector((dx * 2.4, .145, .030 - abs(dx)))], [.020, .034, .028, .003], 8, 11, .8))
    return p + [str_([auf(s * .93, -.28, .12, .014), auf(s * .97, -.26, -.18, .012)], [.018, .004], 7, 7) for s in (-1, 1)]
def irokese():
    p = [haube(lambda v: basis(v, -.34, .40), .006)]
    for i in range(11):
        f = i / 10; y = lerp(-.62, .92, f); z_ = math.sqrt(max(.02, 1 - y * y)) if y < .9 else .30; b = auf(0, y, z_, .0); d = Vector((U(-.10, .10), y * .75, z_ + .10)).normalized(); l = .20 - .10 * abs(f - .35)
        p += [str_([b + Vector((s * .020, 0, 0)), b + d * l * .55 + Vector((s * .012, 0, 0)), b + d * l + Vector((0, .030, 0))], [.038, .032, .002], 8, 8, .7) for s in (-1, 1)]
    return p
def twintails():
    p = pony_([haube(lambda v: basis(v, -.45, .36), .026)])
    for s in (-1, 1):
        b = KM + Vector((s * .205, .035, .120)); p += [slot(ring(.030, .013, b + Vector((s * .020, 0, .004)), mt(ZIER, 'stoff'), (0, s * .95, 0), 8, 18), ZIER)]
        for dx, r in ((0, .046), (-.026, .030), (.026, .030)): p.append(str_([b, b + Vector((s * .085, dx, .030)), b + Vector((s * .150, dx * 1.4, -.090)), b + Vector((s * .130, dx * 1.2, -.230)), b + Vector((s * (.165 + abs(dx)), dx * .4, -.345 + abs(dx)))], [r * .7, r, r * 1.05, r * .75, .003], 9, 16, .85))
    return p
def hime():
    p = vorhang([haube(lambda v: basis(v, -.60, .36), .030)], .800, 14, 0, .032, .02, 1.04)
    for i in range(7): f = i / 6 * 2 - 1; p.append(str_([auf(f * .34, -.20, .95, .026), auf(f * .56, -.72, .70, .046), auf(f * .64, -.88, .36, .036), auf(f * .64, -.90, .24, .026)], [.034, .046, .042, .030], 9, 11, .5))
    return p + [str_([auf(s * .84, -.44, .40, .030), auf(s * .95, -.46, -.05, .034), KM + Vector((s * .228, -.105, -.150)), KM + Vector((s * .226, -.105, -.205))], [.028, .042, .040, .030], 9, 13, .55) for s in (-1, 1)]
def drills():
    p = pony_([haube(lambda v: basis(v, -.50, .36), .028)])
    for s in (-1, 1):
        for q_, (ox, oy, r0, z1) in enumerate(((.235, -.055, .046, -.30), (.215, .075, .050, -.36))):
            c = [KM + Vector((s * ox + S_(f * 21 + q_) * r0 * (1 - .72 * f), oy + C_(f * 21 + q_) * r0 * (1 - .72 * f), lerp(.070, z1, f))) for f in [i / 44 for i in range(45)]]; p.append(str_([auf(s * .86, oy * 2, .42, .020), *c], [.020] + [.034 * (1 - .55 * i / 44) for i in range(45)], 8, 110, .95))
        p.append(slot(ring(.034, .012, KM + Vector((s * .225, .010, .100)), mt(ZIER, 'stoff'), (0, s * .3, 0), 7, 18), ZIER))
    return p
def vokuhila():
    p = kurz()
    for i in range(9): a = lerp(-.95, .95, i / 8); x, y = S_(a), C_(a); p.append(str_([auf(x * .8, y * .8, .45, .030), auf(x, y, -.02, .040), auf(x, y, -.42, .036), Vector((x * .165, y * .185 + .030, .955 + .02 * abs(x)))], [.030, .044, .046, .005], 9, 14))
    return p


# ---------------------------------------------------------------- Bart, Brille, Mützen (Slot HAAR bzw. ZIER)
def bart(): return [haube(lambda v: clamp((-v.y - .02) * 6) * clamp((-.16 - v.z + .18 * abs(v.x)) * 9) * (1 - clamp(1.6 - ((v.x / .30) ** 2 + ((v.z + .44) / .13) ** 2)) * clamp((-v.y - .4) * 4)), .030), *schnauzer()]
def schnauzer(): return [str_([auf(s * .02, -.95, -.265, .022), auf(s * .16, -.95, -.275, .030), auf(s * .30, -.90, -.345, .016)], [.016, .023, .004], 9, 9, .8) for s in (-1, 1)]
def brille():
    Z = mt(ZIER, 'plastik'); p = []
    for s in (-1, 1): c = auf(s * .39, -.92, .055, .024); p += [slot(um(t([(S_(a) * .062, 0, C_(a) * .058) for a in [T_ * i / 18 for i in range(18)]], .0085, Z, 8, 30, True), c, (0, 0, s * .32)), ZIER), slot(t([c + Vector((s * .058, .018, .016)), auf(s * .97, -.30, .08, .012), auf(s * 1.0, .10, .04, .006)], .0072, Z, 6, 8), ZIER)]
    a, b = auf(.39, -.92, .055, .024), auf(-.39, -.92, .055, .024); return p + [slot(t([a + Vector((-.058, -.014, .014)), (0, -.243, KM.z + .034), b + Vector((.058, -.014, .014))], .0075, Z, 7, 8), ZIER)]
def sonnenbrille(): return brille() + [slot(um(k((.060, .008, .056), (0, 0, 0), mt(AUGE, 'keramik'), seg=20, rings=10), auf(s * .39, -.92, .055, .026), (0, 0, s * .32)), AUGE) for s in (-1, 1)]
def nikolaus():
    R, W = mt(ZIER, 'stoff'), mt(GLANZ, 'fell'); z0 = KM.z + .115; p = [slot(ring(.215, .040, (0, .005, z0), W, (-.10, 0, 0), 11, 34), GLANZ)]
    p += [slot(t([(0, .005, z0 - .01), (0, .010, z0 + .10), (.035, .030, z0 + .215), (.125, .055, z0 + .285), (.215, .070, z0 + .235), (.250, .072, z0 + .150)], [.214, .198, .140, .078, .042, .026], R, 26, 26), ZIER), slot(k(.050, (.256, .072, z0 + .115), W, seg=14, rings=10, fn=lumpy(.1, 3, 1)), GLANZ)]; return p
def stirnband(): return [slot(t([auf(S_(a), -C_(a), .32 + .02 * C_(a), .016 + .026 * max(0, -C_(a))) for a in [T_ * i / 22 for i in range(22)]], .024, mt(ZIER, 'stoff'), 8, 40, True, flat=.45, flat_axis=(0, 0, 1)), ZIER)]
def kappe():
    p = [slot(k((.276, .266, .282), KM + Vector((0, .006, .000)), mt(ZIER, 'stoff'), seg=36, rings=24, fn=lambda v: kopfform(Vector((v.x, v.y, max(v.z, .26 + .02 * v.y))))), ZIER)]
    vs, fs = [], []
    for i in range(6):
        for j in range(15): a = lerp(-1.05, 1.05, j / 14); r = .254 + i * .028; vs.append((S_(a) * r * .98, -C_(a) * r + .012, KM.z + .066 - .010 * i - .030 * abs(S_(a)) ** 2 * (i / 5)))
    for i in range(5):
        for j in range(14): b_ = i * 15 + j; fs.append((b_, b_ + 1, b_ + 16, b_ + 15))
    o = lib._obj(nm('sc'), vs, fs, mt(ZIER, 'stoff')); m_ = o.modifiers.new('d', 'SOLIDIFY'); m_.thickness = .014; p.append(slot(lp(apply(o)), ZIER)); p.append(slot(k(.016, KM + Vector((0, .006, .280)), mt(ZIER, 'stoff'), seg=10, rings=6), ZIER)); return p
HAARE = [kurz, stachel, glatze, undercut, dutt, zopf, lang, wellen, bob, locken, llocken, flecht, spacebuns, afro, dreads, anime, emo, samurai, irokese, twintails, hime, drills, vokuhila, bart, schnauzer, brille, sonnenbrille, nikolaus, stirnband, kappe]


# ---------------------------------------------------------------- Dinge für die Hand: Ursprung = Handfläche, -Z = Finger, feste Farben
def handy(): return [q((.012, .070, .140), (0, -.052, -.055), P('#23252f', rau=.15), b=.006), q((.004, .062, .126), (-.0075, -.052, -.055), E('#8fdcff', .8), b=.002)]
def zeitung(): return [um([q((.19, .006, .26), (s * .095, 0, 0), PA('#fff8ec'), (0, 0, s * .16), .002) for s in (-1, 1)] + [q((.17, .008, .11), (s * .097, .006, .06), P(f), (0, 0, s * .16), .002) for s, f in ((-1, '#ff8a5c'), (1, '#4aa3e0'))] + [q((.15, .008, .012), (s * .097, .007, -.02 - i * .026), P('#b8c0d0'), (0, 0, s * .16), .001) for s in (-1, 1) for i in range(4)], (0, -.10, -.05))]
def klemmbrett(): return [q((.016, .20, .27), (0, -.05, -.02), H('#b57a44'), b=.006), q((.006, .175, .225), (-.011, -.05, -.03), PA(), b=.002), q((.014, .07, .03), (-.012, -.05, .105), M(CHROM), b=.005)] + [q((.003, .12, .008), (-.0150, -.05, .04 - i * .026), P('#7a8aa8'), b=.001) for i in range(6)]
def becher(): return [z(.040, .092, (0, -.045, -.10), K_('#ff8a5c'), seg=20, hohl=.006), t([(0, -.082, -.03), (0, -.115, -.045), (0, -.082, -.085)], .009, K_('#ff8a5c'), 7, 8), z(.034, .004, (0, -.045, -.022), P('#4a2814', rau=.1), seg=18, b=.001)]
def mopp(): return [t([(0, -.02, .62), (0, -.02, -.62)], .013, H('#d9a566'), 8, 3), q((.26, .07, .035), (0, -.02, -.63), P('#2b7fd0'), b=.01)] + [t([(x, y - .02, -.64), (x * 1.15, y * 1.9 - .02, -.71)], [.020, .013], S('#f4f6fa'), 7, 4) for x in (-.11, -.066, -.022, .022, .066, .11) for y in (-.03, .03)]
def hantelk(): return [rolle_(.016, .13, (0, -.03, -.05), M(CHROM), (0, 0, pi / 2), 12)] + [rolle_(.050, .045, (0, -.03 + s * .085, -.05), M(EISEN), (0, 0, pi / 2), 8, .008) for s in (-1, 1)]
def boxhand(): return [k((.062, .072, .078), (0, -.010, -.060), L_('#e2344a'), seg=20, rings=14, fn=lumpy(.05, 2, 1)), k((.028, .030, .044), (0, -.072, -.040), L_('#e2344a'), (.3, 0, 0), 12, 9), z(.048, .055, (0, 0, -.012), L_('#ffffff'), seg=18)]
def lappen(): return [kissen((.10, .12, .035), (0, -.01, -.08), S('#ffd23d'), e=.6)]
def buchh(): return buch_offen('#8a5cf0')
def buch_offen(f): return [um([q((.13, .010, .18), (s * .066, .004, 0), mal(f, 'papier'), (0, 0, s * .22), .003) for s in (-1, 1)] + [q((.120, .014, .165), (s * .063, -.006, 0), PA(), (0, 0, s * .22), .003) for s in (-1, 1)], (0, -.08, -.05))]
HAND = [handy, zeitung, klemmbrett, becher, mopp, hantelk, boxhand, lappen, buchh]


def ausgeben(name, objs, skelett=True):
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in objs: o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; p = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_animations=False, export_skins=skelett, export_influence_nb=4, export_normals=True, export_texcoords=True, export_image_format='AUTO', export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_rest_position_armature=True)
    print('EXPORT', p, os.path.getsize(p) // 1024, 'KB', [(o.name, tris(o)) for o in objs if o.type == 'MESH'], flush=True)


if __name__ == '__main__':
    a = args(); was = a[0]; mode = a[1] if len(a) > 1 else 'vorschau'; VORSCHAU[0] = mode == 'vorschau'; reset(); WM.clear()
    if was == 'hand': satz('hand', HAND, 512, 14)
    elif was == 'koerper':
        teile = koerper(); ko = [o for o in teile if any(g.name == 'offen' for g in o.vertex_groups)]
        if mode == 'vorschau':
            for o in ko: o.hide_render = True
            sets = [(afro,), (dreads,), (anime,), (emo,), (samurai,), (irokese,), (twintails,), (hime,), (drills,), (vokuhila,), (kurz, kappe), (stirnband, zopf)] if len(a) > 2 else [(kurz,), (dutt, brille), (stachel,), (lang,), (glatze, schnauzer), (locken,), (zopf,), (bob,), (undercut, bart), (llocken,), (flecht,), (nikolaus, wellen)]; bz = join([o for o in teile if o not in ko], 'b'); alle = []
            for i, fs in enumerate(sets): h = [x for f in fs for x in f()]; g = join(h, 'h%d' % i); c = copy(bz, 'k%d' % i); [xform(y, ((i % 6) * .72, (i // 6) * 1.1, 0)) for y in (g, c)]
            bpy.data.objects.remove(bz); studio(300, 14, '#8f98b4'); s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = 1500, 860; cam((1.8, .55, .95), 6.4, 12, 15, 38); render(os.path.join(PREV, 'leute.png')); print('BILD')
        else:
            o = join(teile, 'mensch'); unwrap(o, .002); studio(300); backen(o, 'mensch', 1024, 40, (.62, .50, .60)); limit_weights(o, 3); arm = armature('skelett', BONES); attach(o, arm); o.data.color_attributes.active_color = o.data.color_attributes['Slot']; o.data.color_attributes.render_color_index = 0
            if 'lp' in o.data.attributes: o.data.attributes.remove(o.data.attributes['lp'])
            ausgeben('mensch', [arm, o])
    elif was == 'haare':
        objs, info = bauen(HAARE); print('DREIECKE', {n: d['']['tris'] for n, d in info.items()})
        for i, o in enumerate(objs): xform(o, loc=((i % 7) * 1.6, (i // 7) * 1.6, 0)); g = o.vertex_groups.new(name=o.name); g.add(range(len(o.data.vertices)), 1, 'REPLACE')
        namen = [o.name for o in objs]; o = join(objs, 'haare'); unwrap(o, .0015); studio(300); backen(o, 'haare', 2048, 22, (.55, .46, .56)); gn = [g.name for g in o.vertex_groups]; out = []
        for g, n in enumerate(gn):
            c = copy(o, n); bm = bmesh.new(); bm.from_mesh(c.data); dl = bm.verts.layers.deform.active; bmesh.ops.delete(bm, geom=[v for v in bm.verts if g not in v[dl]], context='VERTS'); bm.to_mesh(c.data); bm.free(); c.vertex_groups.clear(); i = namen.index(n); xform(c, loc=(-(i % 7) * 1.6 - KOPF.x, -(i // 7) * 1.6 - KOPF.y, -KOPF.z)); c.data.name = n
            if 'lp' in c.data.attributes: c.data.attributes.remove(c.data.attributes['lp'])
            c.data.color_attributes.active_color = c.data.color_attributes['Slot']; out.append(c)
        bpy.data.objects.remove(o); ausgeben('haare', out, False)
