// Verbindet die App mit der 3D-Welt (praxis3d/welt.js, gebaut aus dem Ordner praxis3d/ im Repo).
// app.js ruft PX3.zeig() nach jedem Neuzeichnen der Praxis auf. Zeichenfläche und Welt bleiben dabei dieselben.
(() => {
  const FASSUNG = '__FASSUNG__', MELDEN = '__MELDEN__', A = () => window.PX3APP, $ = (s, r = document) => r.querySelector(s), ES = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let kann = null, w = null, laedt = null, kiste = null, lage = null, d = null, wer = null, haus = false, raum = 0, zu = false, blick = null, fertigRaum = new Set(), glanz = null, spar = 0;

  /** Geht 3D auf diesem Gerät? Mit ?praxis=2d in der Adresse lässt sich die alte Ansicht erzwingen. */
  function da() {
    if (kann !== null) return kann; try { if (/[?&]praxis=2d/.test(location.search)) return (kann = false); const c = document.createElement('canvas'), g = c.getContext('webgl2', { failIfMajorPerformanceCaveat: false }); kann = !!g; if (g) g.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { kann = false; } return kann;
  }
  function aufgeben(e) { console.error('3D-Praxis', e); melde({ fehler: String(e && (e.stack || e.message) || e).slice(0, 300) }); kann = false; try { w && w.aus(); } catch (x) { } w = null; if (kiste) kiste.remove(); if (location.hash === '#praxis' && A().d) A().neu(); }

  // Bricht die 3D-Darstellung dauerhaft, zeichnet wieder die alte Praxis: lieber flach als eingefroren
  let feh = []; addEventListener('error', (e) => { if (!w || !/praxis3d\/welt\.js/.test((e.filename || '') + (e.error && e.error.stack || ''))) return; const t = performance.now(); feh = feh.filter((x) => t - x < 4000); feh.push(t); if (feh.length >= 25) { feh = []; aufgeben(e.error || e.message); } });

  function lade() {
    if (laedt || !da()) return laedt; laedt = new Promise((ok, no) => { if (window.PX3Welt) return ok(); const s = document.createElement('script'); s.src = 'praxis3d/welt.js?v=' + FASSUNG; s.onload = ok; s.onerror = () => no(new Error('welt.js lädt nicht')); document.head.append(s); }).then(async () => {
      bau(); w = new PX3Welt({ canvas: $('canvas', kiste), url: (f) => 'praxis3d/a/' + f + '?v=' + FASSUNG, handler: { schilder, geladen, platziert, gewaehlt, losgelassen, raum: tippRaum, person, ding, boden: () => A().hinweis(), text, ton: (n) => { try { A().ton(n === 'gong' ? 'gong' : n); } catch (e) { } } } }); window.PX3W = w; await w.start(); return w;
    }); laedt.catch(aufgeben); return laedt;
  }
  function bau() {
    if (kiste) return; kiste = document.createElement('div'); kiste.id = 'px3'; kiste.innerHTML = '<canvas aria-label="Deine Praxis in 3D"></canvas><div class="px3l" aria-hidden="true"></div><div class="px3h"><button type="button" class="px3z" aria-label="Zurück in den Raum">‹</button><div class="px3t"><b></b><span>Tippe auf einen Raum</span></div><button type="button" class="px3p">Liste</button></div><div class="px3w" role="status"><i></i><b>Die Praxis wird aufgeschlossen</b></div>'; lage = $('.px3l', kiste);
    $('.px3z', kiste).onclick = () => { haus = false; A().neu(); }; $('.px3p', kiste).onclick = () => { haus = false; A().blatt = 'plan'; A().neu(); }; for (const e of ['touchstart', 'touchend']) kiste.addEventListener(e, (x) => x.stopPropagation(), { passive: true });
  }
  /** Unsichtbarer Platzhalter im Maß der alten Zeichnung, damit alles in app.js weiterrechnet. */
  const platz = (h) => `<svg class="pxfs pxroom px3s" viewBox="0 0 390 ${h}" aria-hidden="true"></svg>`;

  // ---------------------------------------------------------------- Spielstand → Welt
  const FREMD = ['Mein Rücken!', 'Es zwickt im Knie.', 'Ist hier noch frei?', 'Ich hab Zeit.', 'Schöne Praxis!'];
  function daten(D) {
    const P = window.PXA || {}, G = P.GUEST_LOOKS || {}, T = P.STAFF_LOOKS || {}, a = A(), rooms = D.rooms.slice(), own = new Set(D.owned || []), nx = D.visit ? null : a.naechster(D), dinge = {}, stile = {}; for (const r of rooms) { dinge[r] = (D.items || []).filter((x) => (x.room || 1) === r && !(r !== 1 && x.id === 'bank')).map((x) => ({ id: x.id, dx: x.dx || 0, dy: x.dy || 0 })); stile[r] = a.stil(D, r); } if (nx) stile[nx.id] = 'cozy';
    let vis = [], p1 = null; try { vis = a.vis(D); } catch (e) { console.warn(e); } try { p1 = (a.cast(D) || {}).p1; } catch (e) { } if (p1 && vis.includes(p1)) vis = [p1, ...vis.filter((x) => x !== p1)]; const F = (() => { try { return a.faelle(D); } catch (e) { return []; } })(), st = (D.econ && D.econ.stars) || 1, team = a.team(D).map((s) => ({ id: s.id, name: s.name || (D.staffCatalog || []).find((x) => x.id === s.id)?.name || s.id, role: s.role, look: T[s.id] || {} })), krank = (D.life && D.life.sick) || {};
    const betten = [1, 6, 8, 10].filter((r) => rooms.includes(r)).length, plaetze = Math.min(betten, 1 + team.filter((s) => s.role === 'physio' && !krank[s.id]).length) + (rooms.includes(2) ? [1, 1, 2, 3, 3][st - 1] || 1 : 0) + (rooms.includes(7) ? 1 : 0) + (rooms.includes(9) ? 1 : 0), gym = vis.filter((g) => g === 'kai' || g === 'paul'), rest = vis.filter((g) => !gym.includes(g)).slice(0, plaetze);
    const pat = [...rest, ...gym].map((g, i) => { const f = F.find((x) => x.id === g); return { id: g, name: a.gname(g) || g, look: G[g] || {}, satz: f ? a.satz(f.c) || FREMD[i % 5] : FREMD[i % 5], fall: !!f && !f.ktr, ktr: !!(f && f.ktr) }; }); let ich = {}; try { ich = P.charOpts(D.char); } catch (e) { } let katzeRaum = 0; if ((D.katzen || []).length) { try { PXKA.laden(D, a.raum); katzeRaum = PXKA.wo(D.katzen[0].id) || 0; } catch (e) { } if (!rooms.includes(katzeRaum)) katzeRaum = rooms[rooms.length - 1]; }
    return { rooms, naechster: nx ? nx.id : null, dinge, gold: own.has('goldbank'), stile, staff: team, krank, patienten: pat, me: D.me, ich, ichDienst: true, katzen: D.katzen || [], katzeRaum };
  }

  /** Nach jedem Neuzeichnen: Fläche einhängen, Daten übernehmen, richtigen Raum zeigen. */
  function zeig(root, D, o) {
    d = D; raum = o.raum; zu = !!o.zu; if (o.glanz) glanz = o.glanz; bau(); if (!ukTeil) root.prepend(kiste); root.classList.add('drei'); root.classList.toggle('pxhaus', haus); root.addEventListener('click', (e) => { const b = e.target.closest('[data-pxs="plan"]'); if (!b || b.closest('.pxfs2') || A().tour()) return; /* die Einführung erklärt noch die Liste */ e.stopPropagation(); e.preventDefault(); haus = true; root.classList.add('pxhaus'); passe(root); }, true); lade(); laedt && laedt.then(() => { if (d === D && document.getElementById('pxf')) passe($('#pxf')); });
  }
  function passe(root) {
    if (!w || !root || ukTeil || !root.contains(kiste)) return; const b = root.getBoundingClientRect(); if (b.width && (b.width !== w.breite || b.height !== w.hoehe)) w.masse(b.width, b.height); const neu = (d.visit ? 'v:' : '') + d.me; if (wer !== null && wer !== neu) { w.wechsel(); fertigRaum.clear(); } wer = neu; w.setze(daten(d)); $('.px3t b', kiste).textContent = d.name || (d.visit ? `Praxis von ${d.me}` : 'Meine Praxis');
    const o = [...root.querySelectorAll('.pxft,.pxdt')].reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom - b.top), 60), f = $('.pxff', root), fu = f && f.offsetHeight ? b.bottom - f.getBoundingClientRect().top + (f.querySelector('.pxpks') ? 30 : 0) : 90; if (haus) { w.raender(84, 20); if (w.modus !== 'haus') w.zeigeHaus(blick === null); } else { w.raender(Math.min(o + 4, b.height * 0.34), Math.min(fu + 6, b.height * 0.46)); if (w.modus !== 'raum' || w.raumId !== raum) w.zeigeRaum(raum, blick === null); } blick = 1; w.einrichten(!!A().edit && !d.visit);
    kiste.classList.toggle('laedt', !haus && !fertigRaum.has(raum) && !w.raeume.get(raum)?.bereit); w.an(); w.sparen(!!A().blatt); if (glanz && fertigRaum.has(raum)) { w.glanz(glanz); glanz = null; }
  }
  addEventListener('hashchange', () => { if (location.hash !== '#praxis' && w) { w.aus(); haus = false; if (d && d.visit) d = null; } });
  document.addEventListener('visibilitychange', () => { if (!w || location.hash !== '#praxis') return; if (document.hidden) w.aus(); else w.an(); });
  addEventListener('resize', () => { if (w && location.hash === '#praxis') setTimeout(() => passe($('#pxf')), 260); });

  /** Bildrate und Grafikchip an den eigenen Server, damit sich Ruckler auf echten Geräten finden lassen */
  let mT = 0; function melde(x) { if (MELDEN !== 'ja') return; try { fetch('/api/px3', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MT': '1' }, body: JSON.stringify(x) }).catch(() => {}); } catch (e) { } }
  setInterval(() => { if (!w || !w.laeuft || document.hidden || location.hash !== '#praxis') return; if (++mT % 4 !== 1 || mT > 60) return; melde({ fps: Math.round(w.tempo.fps), stufe: w.B.stufe, res: w.B.res.toFixed(2), wo: w.modus === 'raum' ? w.raumId : w.modus, px: w.B.w + 'x' + w.B.h, ram: navigator.deviceMemory || '', gpu: w.gpu }); }, 6000);

  // ---------------------------------------------------------------- Rückmeldungen aus der Welt
  function geladen(id) { fertigRaum.add(id); if (id === raum && kiste) kiste.classList.remove('laedt'); if (glanz && id === raum) { w.glanz(glanz); glanz = null; } }
  let gew = null, gewNeu = false; function gewaehlt(id) { if (id === gew) return; gew = id; gewNeu = true; } function losgelassen() { if (!gewNeu || !A().edit) return; gewNeu = false; A().sel = gew; A().neu(); }
  async function platziert(id, r, dx, dy) { gewNeu = false; A().sel = gew = id; const a = await A().post('/api/praxis/place', { item: id, room: r, dx: Math.max(-400, Math.min(400, dx)), dy: Math.max(-400, Math.min(400, dy)) }); if (a.ok) A().neu(a.j); else { A().meldung('Hat nicht geklappt'); A().neu(); } }
  function tippRaum(id) { haus = false; A().blatt = null; A().raum = id; A().neu(); }
  function person(k, o) { A().hinweis(); if (!d || d.visit || A().tour()) return false; if (o.ktr) { A().kontrolle(d); return true; } if (o.fall) { const f = A().faelle(d).find((x) => x.id === o.id); if (f) { A().behandle(f.t, d); return true; } } if (o.rolle === 'azubi' && d.azq) { A().azubi(d); return true; } return false; }
  function ding() { A().hinweis(); return false; } function text(n) { try { return (window.PXR && PXR.TIPP && PXR.TIPP[n] || [])[1] || null; } catch (e) { return null; } }
  const TANZ = { liegestuetz: 'stuetzt', plank: 'stuetzt', burpees: 'springt', dab: 'zeigt', floss: 'tanzt', wave: 'winkt', winken: 'winkt', flex: 'curl', yoga: 'yoga', boxen: 'boxt', schlaf: 'denkt', seil: 'seilt' };
  function emote(id) { if (!w || !w.leben.ich || haus) return false; const e = (window.CHS && CHS.catalog || []).find((x) => x.id === id) || {}; w.emote(TANZ[id] || (/tanz|dance|moon|disco|shuffle/.test(id) ? 'tanzt' : /wink|hallo/.test(id) ? 'winkt' : /kraft|muskel/.test(id) ? 'curl' : 'tanzt'), e.ic || ''); return true; }
  /** Freies Stück Boden als Fläche auf dem Bildschirm (für die Einführung): auf der Seite, auf der die Figur nicht steht */
  let bfS = 0; function bodenfeld() { if (!w || !w.raeume.get(w.raumId)?.bereit) return null; const a = w.leben.ich; if (!bfS) bfS = a && a.x > 0.2 ? -1 : 1; const c = $('canvas', kiste).getBoundingClientRect(), f = w.schirm(bfS * 1.55, 0, 1.5), h = 34; return f ? { left: c.left + f.x - 54, right: c.left + f.x + 54, top: c.top + f.y - h, bottom: c.top + f.y + h } : null; }
  function fertig() { if (w && !haus) w.feier(); }

  // ---------------------------------------------------------------- Bilder aus dem Fotostudio (praxis3d/tools/studio.mjs)
  const BILDER = new Set((/*BILDER*/'g-bernd g-erna g-gisela g-jonas g-kai g-mandy g-paul g-peter g-rudi g-yvonne i-aquarium i-automat i-baelle i-ball i-bank i-bonbon i-bonsai i-boxsack i-brillen i-brunnen i-dart i-desinf i-disco i-eimer i-eisbar i-ente i-fass i-flamingo i-garderobe i-goldbank i-goldbuerste i-gong i-hai i-handtuch i-hantel i-huhn i-hund i-jukebox i-kaktus i-kamin i-katze i-kicker i-klang i-klimmzug i-kratzbaum i-kronl i-kuckuck i-kuehl i-lampe i-laufband i-lavalampe i-liege i-matte i-musikbox i-neon i-paketstapel i-palme i-papagei i-pflanze i-platten i-pokale i-poster i-protein i-rack i-regal i-riese i-ritter i-robbi i-rolle i-rutsche i-salzlampe i-schirm i-seil i-shaker i-skelett i-sofa i-spruch i-stuhl i-teddy i-tonne i-trampolin i-tresen i-tv i-urkunde i-ventil i-waage i-ws t-babsi t-ben t-biggi t-chiara t-dirk t-jan t-leonie t-melanie t-pascal t-philipp t-romi t-ulla u-winkt u-zeigt'/*ENDE*/).split(' ')); const bild = (n, k = '') => (da() && BILDER.has(n) ? `<img class="px3b ${k}" src="praxis3d/b/${n}.webp?v=${FASSUNG}" alt="" loading="lazy" decoding="async">` : '');
  /** Kopf einer Figur mit eigenem Aussehen: wird einmal in der laufenden Welt fotografiert */
  let gNr = 0; const GES = new Map(), LEER = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; function gesicht(look, k = 'pxface', ganz = false, vorher = '') {
    const s = (ganz ? 'g' : '') + JSON.stringify(look || {}); let g = GES.get(s); if (GES.size > 500) GES.clear(); if (!g) { g = { id: 'g' + (gNr++), url: '' }; GES.set(s, g); Promise.resolve(lade()).then(() => w && w.portrait(look || {}, { ganz })).then((u) => { if (!u) return; g.url = u; document.querySelectorAll(`img[data-g="${g.id}"]`).forEach((i) => { i.src = u; }); }).catch((e) => console.warn('Portrait', e)); } return `<img class="px3b ${k}" data-g="${g.id}" src="${g.url || vorher || LEER}" alt="">`;
  }
  /** Figuren-Editor: die Zeichenfläche zieht in die Bühne des Editors um und zeigt nur die Figur */
  let ukTeil = null, ukLook = ''; function umkleide(el, look) { if (!da()) return false; const s = JSON.stringify(look); if (el === ukTeil && s === ukLook) return true; ukLook = s; const neu = el !== ukTeil; ukTeil = el; bau(); lade().then(() => { if (!w || ukTeil !== el || !el.isConnected) return; if (neu || kiste.parentNode !== el) { el.append(kiste); kiste.classList.remove('laedt'); kiste.classList.add('uk'); } w.umkleide(JSON.parse(ukLook)); const b = el.getBoundingClientRect(); if (b.width !== w.breite || b.height !== w.hoehe) w.masse(b.width, b.height); w.an(); w.sparen(false); }); return true; }
  function umkleideZu() { if (!ukTeil) return; ukTeil = null; ukLook = ''; kiste.classList.remove('uk'); if (w) w.umkleide(null); const f = $('#pxf'); if (f && location.hash === '#praxis' && A().d) A().neu(); else { kiste.remove(); if (w) w.aus(); } }
  /** Ulla spricht: steht sie im gezeigten Raum, sagt es ihre 3D-Figur */
  function ulla(t) { if (!w || haus) return false; const L = w.leben.raeume.get(w.raumId), a = L && [...L.akt.values()].find((x) => x.o.rolle === 'empfang'); if (!a) return false; a.sag(t, 6); return true; }

  // Namensschilder und Sprechblasen
  const S = new Map(); function schilder(L) {
    const da2 = new Set(); for (const a of L) {
      da2.add(a.k); let e = S.get(a.k); if (!e) { e = document.createElement('div'); e.innerHTML = '<span></span>'; lage.append(e); S.set(a.k, e); } const R = a.raum && (d.roomCatalog || []).find((x) => x.id === a.raum), n = R ? (a.zu ? '🔒 ' : '') + R.name : a.name || '', f = a.raum ? 'raum' + (a.zu ? ' zu' : '') : a.art === 'ich' ? 'ich' : a.o && a.o.fall ? 'fall' : a.o && (a.o.ktr || (a.o.rolle === 'azubi' && d.azq)) ? 'frage' : a.o && a.o.dienst ? 'team' : '';
      if (e.n !== n) { e.n = n; e.firstChild.textContent = n; } if (e.f !== f) { e.f = f; e.className = f; } const t = a.blase || ''; if (e.t !== t) { e.t = t; e.querySelector('em')?.remove(); if (t) { const m = document.createElement('em'); m.textContent = t; e.append(m); } } e.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px)`; const z = Math.round(1000 - a.d * 500 + (t ? 2000 : 0)); if (e.z !== z) { e.z = z; e.style.zIndex = z; }
    } for (const [k, e] of S) if (!da2.has(k)) { e.remove(); S.delete(k); }
  }

  const css = document.createElement('style'); css.textContent = `
#px3.uk{border-radius:0;background:none}#px3.uk .px3l,#px3.uk .px3h,#px3.uk .px3w{display:none}.avxs.drei{overflow:hidden;touch-action:none}.avxs.drei>svg{display:none}.avxs.drei small{z-index:3;right:auto;left:0;width:100%;text-align:center;bottom:8px;pointer-events:none;text-shadow:0 1px 3px #0008}.avxt .px3b{width:100%;height:66px}.avxt.f .px3b{height:92px}
#px3{position:absolute;inset:0;z-index:1;overflow:hidden;background:#2a1a5c}#px3 canvas{position:absolute;inset:0;display:block;touch-action:none;outline:none;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.pxf.drei{background:#2a1a5c}.pxf .px3s{visibility:hidden;pointer-events:none}
.px3l{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}.px3l>div{position:absolute;left:0;top:0;white-space:nowrap;will-change:transform}
.px3l span{display:inline-block;transform:translate(-50%,-100%);padding:4px 9px 5px;border-radius:99px;background:#1d1238cc;color:#fff;font:700 11.5px/1 "Plus Jakarta Sans",sans-serif;box-shadow:0 2px 0 #0003}
.px3l .ich span{background:#ffc42e;color:#3a2300}.px3l .team span{background:#17806fdd}.px3l .fall span{background:#ff4f8b;box-shadow:0 2px 0 #a01f52}.px3l .fall span::before{content:"♥";margin-right:4px;font-size:10px}.px3l .frage span{background:#ffc42e;color:#3a2300}.px3l .frage span::after{content:" ?"}
.px3l .raum span{padding:5px 10px 6px;background:#fff;color:#2b1d5c;font:14px/1 "Lilita One",sans-serif;box-shadow:0 3px 0 #1d123855}.px3l .raum.zu span{background:#2a1d55e8;color:#ffd23d}
.px3l em{position:absolute;left:0;bottom:27px;transform:translateX(-50%);max-width:230px;width:max-content;white-space:normal;padding:8px 12px 9px;border-radius:15px;background:#fff;color:#1d1633;font:700 13px/1.25 "Plus Jakarta Sans",sans-serif;font-style:normal;text-align:center;box-shadow:0 4px 0 #1d123840;animation:px3b .22s cubic-bezier(.2,1.5,.4,1)}.px3l em::after{content:"";position:absolute;left:50%;top:100%;margin:-1px 0 0 -7px;border:7px solid transparent;border-top-color:#fff;border-bottom:0}@keyframes px3b{from{opacity:0;transform:translateX(-50%) scale(.6)}}
.px3h{position:absolute;left:10px;right:10px;top:10px;z-index:3;display:none;align-items:center;gap:10px}.pxhaus .px3h{display:flex}.pxf.pxhaus>:not(#px3){display:none!important}
.px3t{flex:1;min-width:0;display:grid;justify-items:center;padding:7px 10px 8px;border-radius:16px;background:#2a1d55e8;color:#fff;box-shadow:0 3px 0 #140b30;text-align:center}.px3t b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:19px/1.15 "Lilita One",sans-serif;font-weight:400}.px3t span{font:600 12px/1.2 "Plus Jakarta Sans",sans-serif;opacity:.85}
.pxf .px3h button{flex:none;min-width:48px;height:50px;min-height:0;margin:0;padding:0 13px;border:0;border-radius:16px;background:linear-gradient(#ffe06a,#f5b400);color:#3a2400;box-shadow:0 3px 0 #a86f00;font:18px/1 "Lilita One",sans-serif}.pxf .px3h .px3z{font-size:28px;padding:0 0 4px}
.px3w{position:absolute;inset:0;z-index:2;display:grid;place-content:center;justify-items:center;gap:14px;background:#2a1a5c;color:#fff;opacity:0;pointer-events:none;transition:opacity .35s}.laedt .px3w,#px3:not(:has(canvas[width])) .px3w{opacity:1}.px3w b{font:18px "Lilita One",sans-serif;font-weight:400}.px3w i{width:46px;height:46px;border-radius:50%;border:5px solid #ffffff2e;border-top-color:#ffc42e;animation:px3d .8s linear infinite}@keyframes px3d{to{transform:rotate(1turn)}}

.px3b{display:block;object-fit:contain}.pxi .px3b{width:100%;height:92px}.pxitem.lk .px3b{filter:saturate(.35) opacity(.6)}.px2ni .px3b{width:58px;height:52px}.ttn>span{flex:none;display:grid;place-items:center;width:46px}.ttn .px3b{width:46px;height:36px}.pxface.px3b{width:100%;height:100%;object-fit:cover;object-position:50% 100%}.pxwa .pxface.px3b{width:52px;height:56px}.pxtp .pxface.px3b{height:84px;object-fit:contain}.pxtu .px3b{width:170px;margin:0 -34px 0 -26px}@media (prefers-reduced-motion:no-preference){.pxtu .px3b{animation:px3u 1.6s ease-in-out infinite;transform-origin:50% 100%}}@keyframes px3u{50%{transform:rotate(-2.2deg)}}
@media (prefers-reduced-motion:reduce){.px3w i{animation-duration:2.4s}.px3l em{animation:none}}`; document.head.append(css);
  window.PX3 = { da, bodenfeld, bild, gesicht, umkleide, umkleideZu, ulla, lade, platz, zeig, emote, fertig, get welt() { return w; }, haus: (an) => { haus = an !== false; if (A().d) A().neu(); } };
})();
