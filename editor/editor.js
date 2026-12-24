// Pula Editor: Angebote der Webseite anlegen, ändern, ausblenden und löschen.
// Aufbau der Dateien: siehe LIESMICH.txt
import * as T from './texte.js';
import { seiteBauen, sichtbare, ADRESSE } from './seite-bauen.js';
import * as S from './speicher.js';
import { GitHub, gleich, SCHLUESSEL_ANLEGEN } from './github.js';
import { Probe } from './probe.js';

const WURZEL = document.documentElement;
const BASIS = new URL(WURZEL.dataset.basis || '../', document.baseURI).href;   // hier liegt die Webseite
const VORLAGE = WURZEL.dataset.vorlage || 'index.html';
const PROBE = WURZEL.dataset.modus === 'probe';
const $ = id => document.getElementById(id);
const klon = o => structuredClone(o);
const warte = ms => new Promise(r => setTimeout(r, ms));

const Z = {
  basis: null,      // Stand, der online ist
  entwurf: null,    // Stand mit deinen Änderungen
  vorlage: '',      // index.html der Webseite
  offen: null,      // Angebot, das gerade bearbeitet wird
  punkt: -1,        // aufgeklappter Punkt der Ausstattung
  schritte: [],     // für "Rückgängig"
  anfang: 0,        // im Formular nimmt "Rückgängig" nur zurück, was dort geändert wurde
  sprache: 'de', breite: 'handy',
};
const lokal = new Map();                               // Fotos, die nur auf diesem Gerät liegen: Pfad -> Adresse
const fotoUrl = p => lokal.get(p) || BASIS + p;

async function holeSeite() {
  const hol = async (d, art) => { const r = await fetch(BASIS + d, { cache: 'no-store' }); if (!r.ok) throw Object.assign(new Error(d), { art: 'netz' }); return r[art](); };
  return { daten: await hol('angebote.json', 'json'), vorlage: await hol(VORLAGE, VORLAGE.endsWith('.json') ? 'json' : 'text') };
}
const quelle = PROBE ? new Probe(holeSeite) : new GitHub();

// ---------- Bausteine der Oberfläche ----------
function h(tag, a = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [n, w] of Object.entries(a)) {
    if (w == null || w === false) continue;
    if (n.startsWith('on')) e.addEventListener(n.slice(2), w);
    else if (n === 'class') e.className = w;
    else if (['value', 'checked', 'disabled', 'selected', 'multiple'].includes(n)) e[n] = w;
    else e.setAttribute(n, w === true ? '' : w);
  }
  e.append(...kinder.flat(3).filter(k => k != null && k !== false && k !== ''));
  return e;
}
const SYMBOL = {
  zurueck: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14', weg: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', hoch: 'M12 19V5M6 11l6-6 6 6', runter: 'M12 5v14M6 13l6 6 6-6',
  auge: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z', stift: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', haken: 'M5 13l4 4L19 7', zu: 'M6 6l12 12M18 6L6 18',
  menue: 'M12 5.5v.01M12 12v.01M12 18.5v.01', kamera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16.5a3.2 3.2 0 100-6.400 3.200 3.200 0 000 6.400z', kopie: 'M9 9h11v11H9zM5 15H4V4h11v1', uhr: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2', schluessel: 'M8 15a4 4 0 100-8 4 4 0 000 8zM12 11h9v4M17 11v3',
  raus: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', hilfe: 'M9 9a3 3 0 115 2.200c-1 .8-2 1.300-2 2.800M12 18v.01M12 22a10 10 0 100-20 10 10 0 000 20z', pfeil: 'M9 5l7 7-7 7', rueck: 'M9 7L4 12l5 5M4 12h10a6 6 0 010 12',
};
function symbol(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', SYMBOL[n]);
  if (n === 'menue') s.style.strokeWidth = 3.5;
  s.append(p); return s;
}
const knopf = (text, tun, { sym, klasse = '', ...a } = {}) => h('button', { type: 'button', class: `knopf ${klasse}`, onclick: tun, ...a }, sym && symbol(sym), text);
const textknopf = (text, tun, sym, klasse = '', a = {}) => h('button', { type: 'button', class: `textknopf ${klasse}`, onclick: tun, ...a }, sym && symbol(sym), text);
const bild = p => h('img', { src: fotoUrl(p), alt: '', loading: 'lazy', decoding: 'async' });
const zeit = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}, ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`; };
const mehrzahl = (n, e, m) => `${n} ${n === 1 ? e : m}`;

let meldungUhr;
const meldungWeg = () => { $('meldung').hidden = true; };
function melde(text, knopfText, tun) {
  const m = $('meldung');
  m.replaceChildren(h('span', {}, text), ...(knopfText ? [h('button', { type: 'button', onclick: () => { m.hidden = true; tun(); } }, knopfText)] : []));
  m.hidden = false;
  clearTimeout(meldungUhr);
  meldungUhr = setTimeout(() => { m.hidden = true; }, knopfText ? 8000 : 5000);
}

// Zurück-Taste am Handy schließt immer zuerst das oberste Fenster
const ebenen = [];
let waechter = false;
function ebeneAuf(schliessen) {
  ebenen.push(schliessen);
  if (!waechter) { try { history.pushState({ editor: 1 }, ''); waechter = true; } catch (e) { /* ohne geht es auch */ } }
  return schliessen;
}
function ebeneZu(schliessen) { const i = ebenen.indexOf(schliessen); if (i >= 0) { ebenen.splice(i, 1); schliessen(); } }
addEventListener('popstate', () => {
  waechter = false;
  const oben = ebenen.pop();
  if (oben) oben();
  if (ebenen.length) { history.pushState({ editor: 1 }, ''); waechter = true; }
});

function dialog(titel, inhalt, knoepfe = [], { fest = false } = {}) {
  meldungWeg();
  const d = h('dialog', { 'aria-label': titel });
  const weg = ebeneAuf(() => { d.close(); d.remove(); });
  const zu = () => ebeneZu(weg);
  const fuellen = (t, i, k = []) => d.replaceChildren(
    h('div', { class: 'd-kopf' }, h('h2', {}, t), h('button', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, symbol('zu'))),
    h('div', { class: 'd-inhalt' }, i), ...(k.length ? [h('div', { class: 'd-knoepfe' }, k)] : []));
  fuellen(titel, inhalt, knoepfe);
  d.addEventListener('cancel', e => { e.preventDefault(); zu(); });
  d.addEventListener('mousedown', e => { if (e.target === d && !fest) zu(); });
  document.body.append(d);
  d.showModal();
  return { zu, fuellen, d };
}

// ---------- Änderungen merken ----------
let sichernUhr;
const sichern = () => { clearTimeout(sichernUhr); sichernUhr = setTimeout(sofortSichern, 250); };
function sofortSichern() {
  clearTimeout(sichernUhr);
  if (!Z.basis) return;
  return gleich(Z.basis.angebote, Z.entwurf.angebote) ? S.loeschen('entwurf') : S.schreiben('entwurf', { basis: Z.basis, entwurf: Z.entwurf });
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sofortSichern(); });
addEventListener('pagehide', sofortSichern);

const merken = (stand = JSON.stringify(Z.entwurf.angebote)) => { Z.schritte.push(stand); if (Z.schritte.length > 80) Z.schritte.shift(); };
function geaendert() { sichern(); leisteZeigen(); vorschauBald(); formularAuffrischen(); }
function aendern(fn) { merken(); fn(); geaendert(); }
function rueckgaengig() {
  const s = Z.schritte.pop();
  if (!s) return;
  Z.entwurf.angebote = JSON.parse(s);
  if (Z.offen && !angebot(Z.offen)) ebeneZu(formularZu);
  else alles();
  geaendert();
}
const angebot = id => Z.entwurf.angebote.find(a => a.id === id);
const alles = () => { Z.offen ? formular() : liste(); };

// ---------- Was ist anders als online? ----------
const geld = n => n > 0 ? T.preisText(n) : 'auf Anfrage';
const groesse = a => a.qm ? `${a.ca ? 'ca. ' : ''}${T.zahl(a.qm)} m²` : 'keine Angabe';
const abText = a => T.istDatum(a.ab) ? `ab ${T.datumText(a.ab, 'de')}` : a.ab ? 'ab sofort' : 'ohne Angabe';
function unterschiede(alt, neu) {
  const l = [], A = new Map(alt.map(a => [a.id, a])), N = new Map(neu.map(a => [a.id, a]));
  for (const n of neu) {
    const a = A.get(n.id), name = T.titel(n).de, p = [];
    if (!a) { l.push({ id: n.id, name: `Neu: ${name}`, punkte: [`Miete ${geld(n.preis)}, ${mehrzahl(n.fotos.length, 'Foto', 'Fotos')}${n.frei ? '' : ', noch nicht sichtbar'}`] }); continue; }
    if (a.frei !== n.frei) p.push(n.frei ? 'jetzt frei, erscheint auf der Webseite' : 'vermietet, verschwindet von der Webseite');
    if (a.preis !== n.preis) p.push(`Miete ${geld(a.preis)} → ${geld(n.preis)}`);
    if (a.dazu !== n.dazu) p.push(`Nebenkosten: ${T.DAZU[n.dazu].wahl}`);
    if (a.qm !== n.qm || a.ca !== n.ca) p.push(`Größe ${groesse(a)} → ${groesse(n)}`);
    if (a.zimmer !== n.zimmer) p.push(`Schlafzimmer ${a.zimmer || 'keine Angabe'} → ${n.zimmer || 'keine Angabe'}`);
    if (a.monate !== n.monate) p.push(n.monate ? `Mindestmietdauer ${T.monateText(n.monate, 'de')}` : 'keine Mindestmietdauer');
    if (a.rabatt !== n.rabatt) p.push(n.rabatt ? 'mit Rabatt bei Vorauszahlung' : 'kein Rabatt mehr');
    if (a.parken !== n.parken) p.push(`Parkplatz: ${T.PARKEN[n.parken].wahl}`);
    if (a.ab !== n.ab) p.push(`frei ${abText(n)}`);
    const dazu = n.fotos.filter(f => !a.fotos.includes(f)).length, weg = a.fotos.filter(f => !n.fotos.includes(f)).length;
    if (dazu) p.push(mehrzahl(dazu, 'neues Foto', 'neue Fotos'));
    if (weg) p.push(`${mehrzahl(weg, 'Foto', 'Fotos')} entfernt`);
    if (!dazu && !weg && !gleich(a.fotos, n.fotos)) p.push('Fotos anders sortiert');
    if (!gleich(a.titel, n.titel)) p.push('Überschrift geändert');
    if (!gleich(a.punkte, n.punkte)) p.push('Ausstattung geändert');
    if (p.length) l.push({ id: n.id, name: name + (a.frei || n.frei ? '' : ' (nicht sichtbar)'), punkte: p });
  }
  for (const a of alt) if (!N.has(a.id)) l.push({ id: a.id, name: `Gelöscht: ${T.titel(a).de}`, punkte: [] });
  const folge = (x, y) => x.filter(a => y.has(a.id)).map(a => a.id);
  if (!gleich(folge(alt, N), folge(neu, A))) l.push({ name: 'Reihenfolge auf der Seite', punkte: [] });
  return l;
}
const anzahl = l => l.reduce((n, x) => n + Math.max(1, x.punkte.length), 0);
const zeilen = l => l.flatMap(x => x.punkte.length ? x.punkte.map(p => `${x.name}: ${p}`) : [x.name]);

// Zwei Geräte haben gleichzeitig geändert: je Angebot gilt, wer etwas geändert hat. Bei beiden gewinnt dieses Gerät.
function zusammenfuehren(basis, meine, deren) {
  const B = new Map(basis.map(a => [a.id, a])), M = new Map(meine.map(a => [a.id, a])), D = new Map(deren.map(a => [a.id, a])), aus = [];
  for (const m of meine) {
    const b = B.get(m.id), d = D.get(m.id);
    if (b && gleich(m, b)) { if (d) aus.push(d); }     // von mir nicht angefasst: deren Stand (auch gelöscht)
    else aus.push(m);
  }
  for (const d of deren) if (!M.has(d.id) && !B.has(d.id)) aus.push(d);
  return aus;
}

// ---------- Liste ----------
function leerling(a) { return !a.preis && !a.qm && !a.fotos.length && !a.punkte.length && !T.SPRACHEN.some(l => a.titel[l]); }

function karte(a) {
  const online = Z.basis.angebote.find(b => b.id === a.id), name = T.titel(a).de;
  const info = [a.qm && groesse(a), mehrzahl(a.fotos.length, 'Foto', 'Fotos'), a.frei && a.ab && `frei ${abText(a)}`].filter(Boolean).join(' · ');
  const zustand = !online ? 'Neu, noch nicht online' : !gleich(online, a) ? 'Geändert, noch nicht online' : '';
  return h('article', { class: `karte${a.frei ? '' : ' aus'}`, 'data-id': a.id },
    h('button', { type: 'button', class: 'karte-auf', 'aria-label': `${name} bearbeiten`, onclick: () => formularAuf(a.id) },
      a.fotos.length ? Object.assign(bild(a.fotos[0]), { className: 'karte-bild' }) : h('span', { class: 'karte-bild' }, 'Noch kein Foto'),
      h('span', {}, h('strong', {}, name),
        h('span', { class: 'preis' }, a.preis > 0 ? T.preisText(a.preis) : 'Preis fehlt', ' ', h('small', {}, a.dazu === 'nur' ? 'im Monat' : T.DAZU[a.dazu].wahl)),
        h('span', { class: 'info' }, info), zustand && h('span', { class: 'neuheit' }, zustand))),
    h('div', { class: 'karte-fuss' },
      h('label', { class: 'schalter' }, h('input', { type: 'checkbox', role: 'switch', checked: a.frei, 'aria-label': `${name}: frei`, onchange: e => umschalten(a.id, e.target.checked) }), a.frei ? 'Frei' : 'Vermietet'),
      textknopf('Ändern', () => formularAuf(a.id), 'stift', '', { 'aria-label': `${name} ändern` }),
      textknopf('Löschen', () => loeschenFragen(a.id), 'weg', 'rot', { 'aria-label': `${name} löschen` })));
}

function umschalten(id, frei) {
  aendern(() => { const a = angebot(id); a.frei = frei; if (frei && T.istDatum(a.ab) && a.ab <= T.heuteIso()) a.ab = 'sofort'; });
  alles();
  melde(frei ? 'Steht nach „Online stellen“ wieder auf der Webseite.' : 'Verschwindet nach „Online stellen“ von der Webseite.', 'Rückgängig', rueckgaengig);
}

function liste() {
  const alleA = Z.entwurf.angebote, frei = alleA.filter(a => a.frei), aus = alleA.filter(a => !a.frei), A = $('arbeit'), oben = A.scrollTop;
  A.replaceChildren(...[
    h('h2', { class: 'ueber' }, 'Deine Angebote'),
    h('p', { class: 'unter' }, `Zuletzt online gestellt: ${zeit(Z.basis.stand)}`),
    knopf('Neues Angebot', neuFragen, { sym: 'plus', klasse: 'voll still' }),
    h('h3', { class: 'gruppe' }, frei.length ? `Frei, auf der Webseite (${frei.length})` : 'Auf der Webseite steht gerade kein Angebot'),
    frei.length ? frei.map(karte) : h('p', { class: 'unter' }, 'Besucher lesen dort: „Im Moment ist alles vermietet. Schreiben Sie uns …“'),
    aus.length && h('h3', { class: 'gruppe' }, `Vermietet, nicht sichtbar (${aus.length})`), aus.map(karte),
  ].flat().filter(Boolean));
  A.scrollTop = oben;
  leisteZeigen();
}

function leisteZeigen() {
  const L = $('leiste'), n = anzahl(unterschiede(Z.basis.angebote, Z.entwurf.angebote));
  L.hidden = false;
  L.replaceChildren(
    knopf('Vorschau', vorschauAuf, { sym: 'auge', klasse: 'still nur-schmal' }),
    Z.offen ? knopf('Fertig', () => ebeneZu(formularZu), { sym: 'haken', id: 'k-fertig' })
      : knopf(n ? `${mehrzahl(n, 'Änderung', 'Änderungen')} online stellen` : 'Alles ist online', onlineStellen, { disabled: !n, id: 'k-online' }));
}

// ---------- Neu, kopieren, löschen ----------
function neueId(art) { for (let i = 2; ; i++) { const id = `${art}-${i}`; if (![...Z.entwurf.angebote, ...Z.basis.angebote].some(a => a.id === id)) return id; } }
function neuFragen() {
  const d = dialog('Neues Angebot', [
    h('p', { class: 'unter' }, 'Was wird frei?'),
    h('div', { class: 'arten' }, Object.entries(T.ARTEN).map(([k, t]) => knopf(t.name.de, () => { d.zu(); anlegen(k); }, { klasse: 'still' }))),
    Z.entwurf.angebote.length > 0 && h('h3', { class: 'gruppe' }, 'Oder ein vorhandenes kopieren'),
    h('div', { class: 'menue' }, Z.entwurf.angebote.map(a => h('button', { type: 'button', onclick: () => { d.zu(); kopieren(a.id); } }, symbol('kopie'), T.titel(a).de))),
  ]);
}
function anlegen(art) {
  const id = neueId(art);
  aendern(() => Z.entwurf.angebote.push({ id, art, frei: true, ab: 'sofort', preis: null, dazu: 'nur', qm: null, ca: false, zimmer: 0, monate: 0, rabatt: false, parken: '', titel: { de: '', hr: '', en: '' }, punkte: [], fotos: [] }));
  formularAuf(id);
}
function kopieren(von) {
  const a = angebot(von), id = neueId(a.art);
  aendern(() => Z.entwurf.angebote.splice(Z.entwurf.angebote.indexOf(a) + 1, 0, { ...klon(a), id, frei: true }));
  if (Z.offen) { Z.offen = id; Z.punkt = -1; Z.anfang = Z.schritte.length; formular(true); vorschauZu(id); } else formularAuf(id);
  melde('Kopie angelegt. Du bearbeitest jetzt die Kopie.');
}
function loeschenFragen(id) {
  const a = angebot(id), name = T.titel(a).de;
  const weg = () => {
    d.zu();
    aendern(() => { Z.entwurf.angebote = Z.entwurf.angebote.filter(x => x.id !== id); });
    if (Z.offen) ebeneZu(formularZu); else liste();
    melde('Gelöscht.', 'Rückgängig', rueckgaengig);
  };
  const d = dialog('Angebot löschen?', [
    h('p', {}, h('strong', {}, name)),
    a.frei ? h('p', {}, 'Ist es nur vermietet? Dann stell es besser auf „Vermietet“. Es verschwindet genauso von der Webseite, aber Fotos und Texte bleiben hier und du kannst es später mit einem Tipp wieder anbieten.')
      : h('p', {}, 'Es steht schon nicht mehr auf der Webseite. Beim Löschen verschwindet es auch hier.'),
  ], [a.frei && knopf('Auf Vermietet stellen', () => { d.zu(); umschalten(id, false); }, { klasse: 'still' }), knopf('Löschen', weg, { klasse: 'gefahr', sym: 'weg' })].filter(Boolean));
}

// ---------- Formular ----------
function formularAuf(id) {
  meldungWeg();
  Z.offen = id; Z.punkt = -1; Z.anfang = Z.schritte.length;
  ebeneAuf(formularZu);
  formular(true);
  leisteZeigen(); vorschauZu(id);
}
function formularZu() {
  const id = Z.offen, a = angebot(id);
  if (a && !Z.basis.angebote.some(b => b.id === id) && leerling(a)) { Z.entwurf.angebote = Z.entwurf.angebote.filter(x => x !== a); geaendert(); }  // angelegt, aber nichts eingetragen
  const i = ebenen.indexOf(formularZu); if (i >= 0) ebenen.splice(i, 1);
  Z.offen = null; $('arbeit').scrollTop = 0; liste();
  document.querySelector(`.karte[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center' });
}

// Eingabefeld: schreibt sofort in den Entwurf, "Rückgängig" nimmt die ganze Eingabe zurück
function verbinden(e, schreiben, fertig) {
  let vorher = null;
  e.addEventListener('focus', () => { vorher = JSON.stringify(Z.entwurf.angebote); });
  e.addEventListener('input', () => { schreiben(e.value); geaendert(); });
  e.addEventListener('change', () => {
    if (vorher && vorher !== JSON.stringify(Z.entwurf.angebote)) merken(vorher);
    fertig?.(vorher ? JSON.parse(vorher) : null);
    vorher = JSON.stringify(Z.entwurf.angebote);
  });
  return e;
}
const feld = (label, id, eingabe, klasse = '') => h('div', { class: `feld ${klasse}` }, h('label', { for: id }, label), eingabe);
function zahlFeld(a, label, k, einheit, { fertig, ganz } = {}) {
  const zeig = () => a[k] ? (k === 'preis' ? T.preisText(a[k]).replace(' €', '') : T.zahl(a[k])) : '';
  const e = h('input', { type: 'text', id: `f-${k}`, inputmode: 'decimal', autocomplete: 'off', value: zeig(), placeholder: k === 'monate' ? 'keine' : '' });
  verbinden(e, w => { const n = T.zahlLesen(w); a[k] = k === 'monate' ? Math.min(120, Math.round(n || 0)) : n || null; }, alt => { e.value = zeig(); fertig?.(alt); });
  return feld(label, e.id, h('div', { class: 'mit-einheit' }, e, h('span', {}, einheit)), ganz ? 'ganz' : '');
}
function auswahl(a, label, k, werte, klasse) {
  const e = h('select', { id: `f-${k}`, onchange: () => aendern(() => { a[k] = k === 'zimmer' ? Number(e.value) : e.value; }) }, werte.map(([w, t]) => h('option', { value: w, selected: String(a[k]) === String(w) }, t)));
  return feld(label, e.id, e, klasse);
}
const schalter = (a, label, k) => h('label', { class: 'schalter ganz' }, h('input', { type: 'checkbox', role: 'switch', id: `f-${k}`, checked: a[k], onchange: e => aendern(() => { a[k] = e.target.checked; }) }), label);
function wahl(werte, jetzt, tun, name) {
  return h('div', { class: 'wahl', role: 'group', 'aria-label': name }, werte.map(([w, t]) => h('button', { type: 'button', 'aria-pressed': String(w === jetzt), onclick: () => tun(w) }, t)));
}
function sprachFelder(texte, id, { platzhalter = {}, laenge = 160 } = {}) {
  return T.SPRACHEN.map(l => {
    const t = h('textarea', { id: `${id}-${l}`, rows: 1, maxlength: laenge, lang: l, value: texte[l] || '', placeholder: platzhalter[l] || '' });
    const wachsen = () => { t.style.height = 'auto'; if (t.scrollHeight) t.style.height = t.scrollHeight + 3 + 'px'; };
    t.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); t.blur(); } });
    verbinden(t, w => { texte[l] = w.replace(/\s+/g, ' ').trimStart(); wachsen(); }, () => { texte[l] = (texte[l] || '').trim(); });
    requestAnimationFrame(wachsen);
    return h('div', { class: 'sprachfeld' }, h('label', { for: t.id, 'aria-label': T.SPRACHNAME[l] }, l.toUpperCase()), t);
  });
}
const fehlt = p => T.SPRACHEN.filter(l => !(p[l] || '').trim());
function uebersetzen(texte) {                           // fehlende Sprache schnell im Google Übersetzer holen
  const von = T.SPRACHEN.find(l => (texte[l] || '').trim()), nach = fehlt(texte);
  if (!von || !nach.length) return null;
  return h('p', { class: 'hilfe' }, 'Im Google Übersetzer öffnen: ', nach.flatMap((l, i) => [i ? ', ' : '',
    h('a', { href: `https://translate.google.com/?sl=${von}&tl=${l}&op=translate&text=${encodeURIComponent(texte[von])}`, target: '_blank', rel: 'noopener', style: 'color:inherit' }, T.SPRACHNAME[l])]));
}

function formular(oben) {
  const a = angebot(Z.offen), t = T.ARTEN[a.art], A = $('arbeit'), hoehe = A.scrollTop, nochmal = () => formular();
  const datum = T.istDatum(a.ab);

  const status = h('section', { class: 'block' },
    wahl([[true, 'Frei'], [false, 'Vermietet']], a.frei, w => { if (w !== a.frei) umschalten(a.id, w); }, 'Status'),
    h('p', { class: 'hilfe' }, a.frei ? 'Steht auf der Webseite.' : 'Steht nicht auf der Webseite, bleibt aber hier mit allen Fotos und Texten gespeichert.'),
    a.frei && h('div', { class: 'abstand feld' }, h('span', { class: 'label' }, 'Ab wann frei?'),
      wahl([['sofort', 'Ab sofort'], ['datum', 'Ab Datum'], ['', 'Nicht anzeigen']], datum ? 'datum' : a.ab, w => { aendern(() => { a.ab = w === 'datum' ? naechsterErster() : w; }); nochmal(); }, 'Ab wann frei'),
      datum && h('input', { type: 'date', id: 'f-ab', class: 'abstand', 'aria-label': 'Frei ab', value: a.ab, onchange: e => { if (e.target.value) aendern(() => { a.ab = e.target.value; }); } })));

  const zahlen = h('section', { class: 'block' }, h('h2', {}, 'Miete und Zahlen'), h('div', { class: 'felder' },
    zahlFeld(a, 'Miete im Monat', 'preis', '€'),
    zahlFeld(a, 'Größe', 'qm', 'm²', { fertig: alt => {
      const vor = alt?.find(x => x.id === a.id)?.qm;
      if (T.qmTauschen(a, vor, a.qm)) { $('titelblock').replaceWith(titelBlock(a)); $('punkteblock').replaceWith(punkteBlock(a)); geaendert(); melde('Größe auch in Überschrift und Ausstattung angepasst.'); }
    } }),
    auswahl(a, 'Was kommt zur Miete dazu?', 'dazu', Object.entries(T.DAZU).map(([k, d]) => [k, d.wahl]), 'ganz'),
    zahlFeld(a, 'Mindestmietdauer', 'monate', 'Monate'),
    t.wohnen ? auswahl(a, 'Schlafzimmer', 'zimmer', [[0, 'keine Angabe'], ...[1, 2, 3, 4, 5, 6].map(n => [n, n])]) : null,
    t.wohnen ? auswahl(a, 'Parkplatz dabei?', 'parken', Object.entries(T.PARKEN).map(([k, d]) => [k, d.wahl]), 'ganz') : null,
    schalter(a, 'Rabatt bei Vorauszahlung', 'rabatt'), schalter(a, 'Größe ist ungefähr („ca.“)', 'ca')),
    h('p', { class: 'hilfe' }, 'Die Sätze dazu schreibt der Editor selbst in allen drei Sprachen, auch bei den häufigen Fragen unten auf der Seite.'));

  A.replaceChildren(
    h('div', { class: 'form-kopf' }, textknopf('Alle Angebote', () => ebeneZu(formularZu), 'zurueck'), h('span', { style: 'flex:1' }), textknopf('Rückgängig', () => { if (Z.schritte.length > Z.anfang) rueckgaengig(); }, null, '', { id: 'k-rueck' })),
    h('h2', { class: 'ueber' }, t.name.de), h('p', { class: 'unter', id: 'f-name' }, T.titel(a).de),
    status, zahlen, fotoBlock(a), titelBlock(a), punkteBlock(a),
    h('section', { class: 'block' }, h('h2', {}, 'Weiteres'), h('div', { class: 'arten zwei' },
      knopf('Nach oben', () => schieben(a, -1), { sym: 'hoch', klasse: 'still', 'aria-label': 'Auf der Seite weiter nach oben' }), knopf('Nach unten', () => schieben(a, 1), { sym: 'runter', klasse: 'still', 'aria-label': 'Auf der Seite weiter nach unten' }),
      knopf('Kopieren', () => kopieren(a.id), { sym: 'kopie', klasse: 'still' }), knopf('Löschen', () => loeschenFragen(a.id), { sym: 'weg', klasse: 'gefahr' }))));
  A.scrollTop = oben ? 0 : hoehe;
  formularAuffrischen();
}
const titelBlock = a => h('section', { class: 'block', id: 'titelblock' }, h('h2', {}, 'Überschrift'), sprachFelder(a.titel, 'f-titel', { platzhalter: T.titelAuto(a), laenge: 110 }),
  h('p', { class: 'hilfe' }, 'Leere Felder füllt der Editor selbst, wie grau angezeigt.'));
function formularAuffrischen() {
  const a = Z.offen && angebot(Z.offen);
  if (!a || !$('f-name')) return;
  $('f-name').textContent = T.titel(a).de;
  $('k-rueck').disabled = Z.schritte.length <= Z.anfang;
  const auto = T.titelAuto(a);
  T.SPRACHEN.forEach(l => { const f = $(`f-titel-${l}`); if (f) f.placeholder = auto[l]; });
}
function naechsterErster() { const d = new Date(); const n = new Date(d.getFullYear(), d.getMonth() + 1, 1); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-01`; }
function schieben(a, r) {
  const l = Z.entwurf.angebote, i = l.indexOf(a);
  let j = i + r;
  while (l[j] && l[j].frei !== a.frei) j += r;          // ausgeblendete überspringen, sonst sähe man keine Wirkung
  if (!l[j]) return melde(r < 0 ? 'Steht schon ganz oben.' : 'Steht schon ganz unten.');
  aendern(() => { l.splice(i, 1); l.splice(j, 0, a); });
  melde(r < 0 ? 'Eins nach oben gerückt.' : 'Eins nach unten gerückt.', 'Rückgängig', rueckgaengig);
}

// ---------- Ausstattung ----------
const schreibePunkt = p => p.de || p.hr || p.en || 'Noch leer';
function punkteBlock(a) {
  const auf = i => { Z.punkt = Z.punkt === i ? -1 : i; formular(); document.querySelector('.punkt.auf')?.scrollIntoView({ block: 'nearest' }); };
  const rueck = (i, r) => { aendern(() => { const [p] = a.punkte.splice(i, 1); a.punkte.splice(i + r, 0, p); Z.punkt = i + r; }); formular(); };
  return h('section', { class: 'block', id: 'punkteblock' }, h('h2', {}, 'Ausstattung'),
    h('ul', { class: 'punkte' }, a.punkte.map((p, i) => i === Z.punkt
      ? h('li', { class: 'punkt auf' }, sprachFelder(p, 'f-punkt'), uebersetzen(p),
        h('div', { class: 'reihe' }, textknopf('Fertig', () => { if (!T.SPRACHEN.some(l => p[l])) a.punkte.splice(i, 1); Z.punkt = -1; geaendert(); formular(); }, 'haken'),
          i > 0 && textknopf('Hoch', () => rueck(i, -1), 'hoch'), i < a.punkte.length - 1 && textknopf('Runter', () => rueck(i, 1), 'runter'),
          textknopf('Löschen', () => { aendern(() => { a.punkte.splice(i, 1); Z.punkt = -1; }); formular(); melde('Punkt gelöscht.', 'Rückgängig', rueckgaengig); }, 'weg', 'rot')))
      : h('li', { class: 'punkt' }, h('button', { type: 'button', class: 'punkt-zeile', onclick: () => auf(i) }, h('span', {}, schreibePunkt(p)), fehlt(p).length ? h('em', {}, `${fehlt(p).map(l => l.toUpperCase()).join(', ')} fehlt`) : null, symbol('stift'))))),
    h('div', { class: 'reihe' }, knopf('Aussuchen', () => bausteine(a), { sym: 'plus', klasse: 'still' }),
      textknopf('Eigener Text', () => { aendern(() => { a.punkte.push({ de: '', hr: '', en: '' }); Z.punkt = a.punkte.length - 1; }); formular(); $('f-punkt-de').closest('li').scrollIntoView({ block: 'center' }); })),
    h('p', { class: 'hilfe' }, 'Unter „Aussuchen“ sind alle Punkte schon in drei Sprachen fertig.'));
}
function bausteine(a) {
  const drin = t => a.punkte.findIndex(p => p.de === t.de), inhalt = h('div', { class: 'bausteine' });
  const passt = (b, s) => !s || Object.values(T.baustein(b, b.n?.[0] ?? b.w?.[0])).some(x => x.toLowerCase().includes(s));
  const zeichnen = () => {
    const s = suche.value.trim().toLowerCase();
    inhalt.replaceChildren(...T.BAUSTEINE.map(([gruppe, liste]) => [gruppe, liste.filter(b => passt(b, s))]).filter(([, l]) => l.length).flatMap(([gruppe, liste]) => [h('h3', {}, gruppe), h('div', { class: 'chips' }, liste.map(chip))]));
    if (!inhalt.children.length) inhalt.append(h('p', { class: 'hilfe' }, 'Nichts gefunden. Unter „Eigener Text“ kannst du es selbst schreiben.'));
  };
  const chip = b => {
    if (b.n || b.w) {
      const e = b.w ? h('select', {}, b.w.map(w => h('option', { value: w }, w))) : h('input', { type: 'text', inputmode: 'numeric', value: b.n[0] });
      const wert = () => b.w ? e.value : Math.min(b.n[2], Math.max(b.n[1], Math.round(T.zahlLesen(e.value) || b.n[0])));
      e.setAttribute('aria-label', b.wahl);
      return h('span', { class: 'chip-zahl' }, b.wahl, e, textknopf('Dazu', () => { const t = T.baustein(b, wert()); if (drin(t) < 0) aendern(() => a.punkte.push(t)); stand(`„${t.de}“ ist drin. `); }, 'plus'));
    }
    const t = T.baustein(b), i = drin(t);
    return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(i >= 0), onclick: () => { aendern(() => { const j = drin(t); j >= 0 ? a.punkte.splice(j, 1) : a.punkte.push(t); }); stand(); zeichnen(); } }, i >= 0 ? symbol('haken') : null, t.de);
  };
  const suche = h('input', { type: 'search', placeholder: 'Suchen, zum Beispiel Balkon', 'aria-label': 'Suchen', oninput: () => zeichnen() });
  const zaehler = h('p', { class: 'hilfe', role: 'status' }), stand = (vor = '') => { zaehler.textContent = `${vor}${mehrzahl(a.punkte.length, 'Punkt', 'Punkte')} beim Angebot.`; };
  zeichnen(); stand();
  const d = dialog('Ausstattung aussuchen', [suche, zaehler, inhalt], [knopf('Fertig', () => d.zu(), { sym: 'haken' })]);
  d.d.addEventListener('close', () => { Z.punkt = -1; if (Z.offen) formular(); });
  suche.blur(); d.d.querySelector('.d-kopf button').focus();
}

// ---------- Fotos ----------
const laedt = new Map();                               // Angebot -> Fotos, die gerade verkleinert werden
function fotoBlock(a) {
  const wahlE = h('input', { type: 'file', accept: 'image/*', multiple: true, id: 'f-fotos', style: 'position:absolute;opacity:0;pointer-events:none;width:1px;height:1px', onchange: e => { fotosDazu(a.id, [...e.target.files]); e.target.value = ''; } });
  const dazu = h('label', { class: 'foto dazu', for: 'f-fotos' }, symbol('kamera'), 'Fotos dazu', wahlE);
  dazu.addEventListener('dragover', e => { e.preventDefault(); dazu.classList.add('drueber'); });
  dazu.addEventListener('dragleave', () => dazu.classList.remove('drueber'));
  dazu.addEventListener('drop', e => { e.preventDefault(); dazu.classList.remove('drueber'); fotosDazu(a.id, [...e.dataTransfer.files].filter(f => f.type.startsWith('image/'))); });
  return h('section', { class: 'block', id: 'fotoblock' }, h('h2', {}, `Fotos (${a.fotos.length})`),
    h('div', { class: 'fotos' }, a.fotos.map((p, i) => h('button', { type: 'button', class: 'foto', 'aria-label': `Foto ${i + 1} bearbeiten`, onclick: () => fotoMenue(a, p) }, bild(p), i === 0 && h('b', {}, 'Titelbild'))),
      Array.from({ length: laedt.get(a.id) || 0 }, () => h('span', { class: 'foto dreht' }, 'Lädt …')), dazu));
}
function fotoMenue(a, p) {
  const i = a.fotos.indexOf(p), n = a.fotos.length;
  const nach = j => { d.zu(); aendern(() => { a.fotos.splice(i, 1); a.fotos.splice(j, 0, p); }); formular(); };
  const d = dialog(`Foto ${i + 1} von ${n}`, [Object.assign(bild(p), { className: 'gross-foto' }), h('div', { class: 'reihe' },
    i > 0 && textknopf('Als Titelbild', () => nach(0), 'haken'), i > 0 && textknopf('Weiter nach vorn', () => nach(i - 1), 'hoch'), i < n - 1 && textknopf('Weiter nach hinten', () => nach(i + 1), 'runter'),
    textknopf('Foto löschen', () => { d.zu(); aendern(() => { a.fotos.splice(i, 1); }); formular(); melde('Foto gelöscht.', 'Rückgängig', rueckgaengig); }, 'weg', 'rot'))]);
}
// Verkleinern auf 1440 Pixel. Dabei fallen auch die Standortdaten aus dem Handyfoto weg.
async function verkleinern(datei) {
  let q;
  try { q = await createImageBitmap(datei, { imageOrientation: 'from-image' }); }
  catch (e) {
    const u = URL.createObjectURL(datei);
    try { q = await new Promise((ok, nein) => { const i = new Image(); i.onload = () => ok(i); i.onerror = nein; i.src = u; }); } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); }
  }
  const b = q.width || q.naturalWidth, ho = q.height || q.naturalHeight, f = Math.min(1, 1440 / Math.max(b, ho)), c = document.createElement('canvas');
  c.width = Math.round(b * f); c.height = Math.round(ho * f);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(q, 0, 0, c.width, c.height);
  q.close?.();
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
  if (!blob) throw new Error('leer');
  return blob;
}
async function fotosDazu(id, dateien) {
  if (!dateien.length) return;
  const zeichnen = () => { if (Z.offen === id) $('fotoblock')?.replaceWith(fotoBlock(angebot(id))); };
  const zaehle = n => laedt.set(id, (laedt.get(id) || 0) + n);
  zaehle(dateien.length); zeichnen();
  merken();
  let schlecht = 0;
  for (const f of dateien) {
    try {
      const blob = await verkleinern(f), p = `img/angebote/${id}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}.jpg`;
      await S.fotoSchreiben(p, blob);
      lokal.set(p, URL.createObjectURL(blob));
      angebot(id)?.fotos.push(p);
    } catch (e) { schlecht++; }
    zaehle(-1); zeichnen(); geaendert();
  }
  const gut = dateien.length - schlecht;
  if (!gut) { Z.schritte.pop(); formularAuffrischen(); }
  if (schlecht) dialog('Das hat nicht ganz geklappt', [h('p', {}, `${mehrzahl(schlecht, 'Foto konnte', 'Fotos konnten')} nicht gelesen werden${gut ? `, ${mehrzahl(gut, 'ist', 'sind')} drin` : ''}.`),
    h('p', {}, 'Meist liegt das am Format HEIC/HEIF. Stell in der Kamera-App bei den Einstellungen „Bilder mit hoher Effizienz“ aus oder speichere das Foto als JPG.')]);
}

// ---------- Vorschau ----------
let vorschauUhr;
const rahmen = $('v-seite'), breitGenug = matchMedia('(min-width:1040px)');
const vorschauOffen = () => breitGenug.matches || $('vorschau').classList.contains('zeigt');
function vorschauHtml() {
  return seiteBauen(Z.vorlage, Z.entwurf, { foto: p => lokal.get(p) || p })
    .replace(/<html[^>]*>/, `<html lang="de" data-sprache="${Z.sprache}">`)
    .replace('<head>', () => `<head><base href="${BASIS}">`);
}
const vorschauBald = () => { clearTimeout(vorschauUhr); vorschauUhr = setTimeout(vorschauZeichnen, 200); };
function vorschauZeichnen() {
  if (!Z.entwurf || !vorschauOffen()) return;
  hinweisZeigen();
  let d = null;
  try { d = rahmen.contentDocument; } catch (e) { /* dann eben ganz neu laden */ }
  const alt = d?.getElementById('wohnungen');
  if (!alt || !rahmen.contentWindow.angeboteStarten) { rahmen.srcdoc = vorschauHtml(); return; }
  // nur tauschen, was sich geändert hat, damit die Vorschau nicht springt
  const neu = new DOMParser().parseFromString(vorschauHtml(), 'text/html');
  for (const s of ['.faq', '.hero .cta']) d.querySelector(s).replaceWith(d.adoptNode(neu.querySelector(s)));
  const vorhanden = new Map([...alt.querySelectorAll('article')].map(x => [x.dataset.quelle, x]));
  const neue = [...neu.querySelectorAll('#wohnungen article')].map(x => { const q = x.outerHTML, da = vorhanden.get(q); if (da) return da; const y = d.adoptNode(x); y.dataset.quelle = q; return y; });
  alt.querySelectorAll('article').forEach(x => { if (!neue.includes(x)) x.remove(); });
  neue.forEach(x => alt.append(x));
  rahmen.contentWindow.angeboteStarten();
}
rahmen.addEventListener('load', () => {
  let d; try { d = rahmen.contentDocument; } catch (e) { return; }
  if (!d?.getElementById('wohnungen')) return;
  const q = [...new DOMParser().parseFromString(rahmen.srcdoc, 'text/html').querySelectorAll('#wohnungen article')];
  d.querySelectorAll('#wohnungen article').forEach((x, i) => { if (q[i]) x.dataset.quelle = q[i].outerHTML; });
  d.addEventListener('click', e => {                    // Links in der Vorschau sollen nicht wegführen
    const l = e.target.closest?.('a');
    if (!l || l.target === '_blank') return;
    e.preventDefault();
    const h = l.getAttribute('href') || '';
    if (h.startsWith('#') && h.length > 1) d.querySelector(h)?.scrollIntoView({ behavior: 'smooth' });
  });
  hinscrollen(Z.offen || 'wohnungen');
});
function hinscrollen(id) {
  const w = rahmen.contentWindow, e = rahmen.contentDocument?.getElementById(id);
  if (e) w.scrollTo({ top: e.getBoundingClientRect().top + w.scrollY - (id === 'wohnungen' ? 40 : 74) });
}
function vorschauZu(id) { vorschauZeichnen(); hinscrollen(id); }
function hinweisZeigen() {
  const a = Z.offen && angebot(Z.offen);
  $('v-hinweis').hidden = !(a && !a.frei);
  $('v-hinweis').textContent = 'Dieses Angebot ist vermietet und steht deshalb nicht auf der Webseite.';
}
function vorschauWeg() { $('vorschau').classList.remove('zeigt'); }
function vorschauAuf() { meldungWeg(); $('vorschau').classList.add('zeigt'); ebeneAuf(vorschauWeg); vorschauZeichnen(); masse(); if (Z.offen) hinscrollen(Z.offen); }
function masse() {
  const k = $('v-rahmen').clientWidth, ho = $('v-rahmen').clientHeight;
  if (!k) return;
  const b = Z.breite === 'pc' ? Math.max(1240, k) : Math.min(412, k), f = Math.min(1, k / b);
  Object.assign(rahmen.style, { width: `${b}px`, height: `${ho / f}px`, transform: f < 1 ? `scale(${f})` : '', marginLeft: `${Math.max(0, (k - b * f) / 2)}px` });
}
function vorschauKnoepfe() {
  $('v-sprache').replaceChildren(...T.SPRACHEN.map(l => h('button', { type: 'button', 'aria-pressed': String(l === Z.sprache), 'aria-label': T.SPRACHNAME[l], onclick: () => {
    Z.sprache = l; vorschauKnoepfe();
    const w = rahmen.contentWindow; if (w?.setL) w.setL(l); else vorschauZeichnen();
  } }, l.toUpperCase())));
  $('v-breite').replaceChildren(...[['handy', 'Handy'], ['pc', 'PC']].map(([w, t]) => h('button', { type: 'button', 'aria-pressed': String(w === Z.breite), onclick: () => { Z.breite = w; vorschauKnoepfe(); masse(); if (Z.offen) requestAnimationFrame(() => hinscrollen(Z.offen)); } }, t)));
}

// ---------- Online stellen ----------
function hinweise() {
  const l = [], alt = new Map(Z.basis.angebote.map(a => [a.id, a]));
  for (const a of sichtbare(Z.entwurf)) {
    const b = alt.get(a.id), n = T.titel(a).de;
    if (b && gleich(a, b)) continue;
    if (!a.preis) l.push(`${n}: Miete fehlt. Auf der Seite steht dann „Preis auf Anfrage“.`);
    else if (b?.preis && (a.preis > b.preis * 1.6 || a.preis < b.preis * 0.6)) l.push(`${n}: Miete von ${geld(b.preis)} auf ${geld(a.preis)}. Ist das kein Tippfehler?`);
    if (!a.fotos.length) l.push(`${n}: noch kein Foto.`);
    if (!a.punkte.length) l.push(`${n}: bei Ausstattung steht noch nichts.`);
    if (!b && T.ARTEN[a.art].wohnen && a.dazu === 'nur') l.push(`${n}: Es steht nicht da, ob Nebenkosten dazukommen.`);
    const ohne = T.SPRACHEN.filter(s => a.punkte.some(p => fehlt(p).includes(s)));
    if (ohne.length) l.push(`${n}: Text fehlt auf ${ohne.map(s => T.SPRACHNAME[s]).join(' und ')}.`);
  }
  return l;
}

async function onlineStellen() {
  if ([...laedt.values()].some(n => n > 0)) return melde('Einen Moment, die Fotos werden noch vorbereitet.');
  await sofortSichern();
  if (!quelle.bereit) return einrichten(onlineStellen);
  const l = unterschiede(Z.basis.angebote, Z.entwurf.angebote);
  if (!l.length) return;
  const hin = hinweise();
  const d = dialog('Das ändert sich', [
    h('ul', { class: 'liste-einfach' }, l.map(x => h('li', {}, h('strong', {}, x.name), x.punkte.join(', ')))),
    hin.length > 0 && h('div', { class: 'achtung' }, h('strong', {}, 'Bitte kurz ansehen'), h('ul', {}, hin.map(x => h('li', {}, x)))),
  ], [knopf('Noch nicht', () => d.zu(), { klasse: 'still' }), knopf('Jetzt online stellen', () => absenden(d, l), { id: 'k-los' })]);
}

async function absenden(d, l) {
  const STUFEN = [['fotos', 'Fotos hochladen'], ['speichern', 'Webseite speichern'], ['bauen', 'Seite geht online']];
  const alteFotos = new Set(Z.basis.angebote.flatMap(a => a.fotos)), pfade = [...new Set(Z.entwurf.angebote.flatMap(a => a.fotos))].filter(p => !alteFotos.has(p) && lokal.has(p));
  const stufen = STUFEN.filter(([k]) => k !== 'fotos' || pfade.length);
  let jetzt = stufen[0][0], zusatz = '';
  const zeigen = (titel, ...unten) => d.fuellen(titel, [h('ol', { class: 'fortschritt' }, stufen.map(([k, t], i) => {
    const j = stufen.findIndex(s => s[0] === jetzt), fertig = jetzt === 'ende' || i < j;
    return h('li', { class: fertig ? 'fertig' : i === j ? 'jetzt' : '' }, h('i', {}, fertig && symbol('haken')), t + (i === j ? zusatz : ''));
  })), ...unten]);
  zeigen('Wird online gestellt');

  const eintraege = zeilen(l), nachricht = eintraege.length === 1 ? `Editor: ${eintraege[0]}` : `Editor: ${eintraege.length} Änderungen\n\n${eintraege.join('\n')}`;
  const daten = { ...Z.entwurf, stand: new Date().toISOString() };
  try {
    const fotos = [];
    for (const pfad of pfade) { const blob = await S.fotoLesen(pfad); if (blob) fotos.push({ pfad, blob }); else throw Object.assign(new Error(pfad), { art: 'foto' }); }
    const { vorlage } = await quelle.veroeffentlichen({ daten, basis: Z.basis, fotos, nachricht, melde: (k, i, n) => { jetzt = k; zusatz = i ? ` (${i} von ${n})` : ''; zeigen('Wird online gestellt'); } });
    Z.basis = klon(daten); Z.entwurf = klon(daten); Z.vorlage = vorlage; Z.schritte = [];
    await S.loeschen('entwurf');
    if (Z.offen) ebeneZu(formularZu); else liste();
    jetzt = 'bauen'; zusatz = '';
    if (PROBE) {
      jetzt = 'ende';
      return zeigen('Geschafft', h('p', { class: 'achtung' }, 'Das war die Übung. Auf der echten Webseite wäre es jetzt nach 1 bis 2 Minuten zu sehen. Hier hat sich dort nichts geändert.'), knopf('Alles klar', () => d.zu(), { klasse: 'voll abstand' }));
    }
    zeigen('Gespeichert', h('p', { class: 'hilfe' }, 'GitHub baut die Seite jetzt neu, meist in 1 bis 2 Minuten, selten bis zu 10. Du kannst dieses Fenster und die App schon schließen, es läuft von allein weiter.'), knopf('Schließen', () => d.zu(), { klasse: 'still voll abstand' }));
    const da = await online(daten.stand);
    if (da) for (const f of fotos) S.fotoLoeschen(f.pfad);
    if (!d.d.isConnected) { if (da) melde('Deine Änderungen sind jetzt online.'); return; }
    if (da) jetzt = 'ende';
    zeigen(da ? 'Online' : 'Gespeichert', h('p', {}, da ? 'Die Webseite zeigt jetzt den neuen Stand.' : 'GitHub braucht heute etwas länger. Schau in 10 Minuten noch einmal nach, du musst nichts weiter tun.'),
      h('a', { class: 'knopf voll abstand', href: `${ADRESSE}?v=${Date.now()}`, target: '_blank', rel: 'noopener' }, symbol('raus'), 'Webseite ansehen'));
  } catch (e) { fehlerZeigen(e, d); }
}
async function online(stand) {
  for (const ende = Date.now() + 5 * 60e3; Date.now() < ende;) {
    await warte(5000);
    try { const r = await fetch(`${BASIS}angebote.json?${Date.now()}`, { cache: 'no-store' }); if (r.ok && (await r.json()).stand === stand) return true; } catch (e) { /* gleich nochmal */ }
  }
  return false;
}

const FEHLER = {
  netz: ['Keine Verbindung', 'Die Webseite wurde nicht geändert. Prüf dein Internet und versuch es noch einmal.'],
  limit: ['Kurz warten', 'GitHub nimmt gerade keine weiteren Anfragen an. In einer Stunde geht es wieder.'],
  foto: ['Ein Foto fehlt', 'Ein neues Foto liegt nicht mehr auf diesem Gerät. Bitte lösch es im Angebot und füg es noch einmal hinzu.'],
  aufbau: ['Die Webseite wurde umgebaut', 'Der Editor findet auf der Seite nicht mehr die Stelle für die Angebote. Zur Sicherheit hat er nichts geändert. Das muss sich jemand im Projekt ansehen, Hinweise stehen in editor/LIESMICH.txt.'],
};
function fehlerZeigen(e, d) {
  if (e.art === 'konflikt') {
    const meine = zusammenfuehren(Z.basis.angebote, Z.entwurf.angebote, e.online.angebote);
    Z.basis = e.online; Z.entwurf = { ...klon(e.online), angebote: klon(meine) }; Z.schritte = [];
    alles(); geaendert();
    return d.fuellen('Da war noch eine Änderung', [h('p', {}, 'Seit du angefangen hast, wurde die Webseite von einem anderen Gerät aus geändert. Beides ist jetzt zusammengeführt, es geht nichts verloren.'), h('p', {}, 'Schau es dir kurz an und stell es dann online.')],
      [knopf('Ansehen', () => d.zu(), { klasse: 'still' }), knopf('Weiter', () => { d.zu(); onlineStellen(); })]);
  }
  if (e.art === 'schluessel' || e.art === 'rechte') { d?.zu(); return einrichten(onlineStellen, e.art === 'schluessel' ? 'Dein Schlüssel gilt nicht mehr. Wahrscheinlich ist das Jahr um. Leg einfach einen neuen an, deine Änderungen bleiben erhalten.' : 'Dein Schlüssel darf die Pula-Seite nicht ändern. Leg bitte einen neuen an, deine Änderungen bleiben erhalten.'); }
  const [t, x] = FEHLER[e.art] || ['Das hat nicht geklappt', 'Die Webseite wurde nicht geändert. Deine Änderungen sind noch da, versuch es später noch einmal.'];
  console.error(e);
  d.fuellen(t, [h('p', {}, x), !FEHLER[e.art] && h('p', { class: 'hilfe' }, `Meldung: ${e.message}`)], [knopf('Schließen', () => d.zu())]);
}

// ---------- Schlüssel einrichten (einmal pro Gerät) ----------
function einrichten(danach, grund) {
  const e = h('input', { type: 'password', id: 'f-schluessel', autocomplete: 'off', spellcheck: 'false', placeholder: 'github_pat_…' }), m = h('p', { class: 'achtung', role: 'alert', hidden: true });
  const pruefen = async () => {
    m.hidden = true; k.disabled = true; k.textContent = 'Wird geprüft …';
    try { await quelle.einrichten(e.value); e.value = ''; d.zu(); melde('Schlüssel gespeichert. Ab jetzt geht es ohne.'); await neuLaden(); danach?.(); }
    catch (f) { m.textContent = f.art === 'falsch' ? f.message : 'Keine Verbindung zu GitHub. Bitte gleich noch einmal versuchen.'; m.hidden = false; k.disabled = false; k.textContent = 'Prüfen und speichern'; }
  };
  const k = knopf('Prüfen und speichern', pruefen, { klasse: 'voll' });
  const d = dialog('Einmal einrichten', [
    h('p', { class: 'unter' }, grund || 'Damit nur du die Webseite ändern kannst, braucht der Editor einen Schlüssel von GitHub. Er passt nur für die Pula-Seite und bleibt auf diesem Gerät.'),
    h('ol', { class: 'schritte' },
      h('li', {}, 'Öffne GitHub. Name, Laufzeit und Rechte sind schon ausgefüllt.', h('br'), h('a', { class: 'knopf still', href: SCHLUESSEL_ANLEGEN, target: '_blank', rel: 'noopener' }, symbol('raus'), 'Schlüssel anlegen')),
      h('li', {}, 'Bei ', h('b', {}, 'Repository access'), ' wählst du ', h('code', {}, 'Only select repositories'), ' und dann ', h('code', {}, 'pula-rent'), '.'),
      h('li', {}, 'Ganz unten auf ', h('code', {}, 'Generate token'), ' tippen und den Schlüssel kopieren. GitHub zeigt ihn nur dieses eine Mal.'),
      h('li', {}, 'Hier einfügen:', h('div', { class: 'feld' }, e))), m], [k]);
  e.addEventListener('keydown', x => { if (x.key === 'Enter') pruefen(); });
}
async function neuLaden() {                             // nach dem Einrichten den ganz aktuellen Stand holen
  try { const o = await quelle.laden(); uebernehmen(o, { basis: Z.basis, entwurf: Z.entwurf }); alles(); vorschauBald(); } catch (e) { /* bleibt beim bisherigen Stand */ }
}

// ---------- Frühere Versionen, Menü, Hilfe ----------
async function versionen() {
  const d = dialog('Frühere Versionen', h('p', { class: 'laden' }, 'Wird geladen …'));
  try {
    const l = await quelle.verlauf();
    d.fuellen('Frühere Versionen', [h('p', { class: 'unter' }, 'Hier holst du einen alten Stand zurück. Auf der Webseite ändert sich erst etwas, wenn du ihn online stellst.'),
      h('ul', { class: 'liste-einfach' }, l.map((v, i) => {
        const t = v.text.filter(Boolean), was = t.length > 1 ? t.slice(1) : [t[0].replace(/^Editor: /, '')];
        return h('li', {}, h('strong', {}, zeit(v.zeit)), was.map(x => h('div', {}, x)), i === 0 ? h('p', { class: 'hilfe' }, 'Das ist der Stand, der jetzt online ist.')
          : textknopf('Diesen Stand laden', async () => {
            try {
              const alt = ordnen(await quelle.version(v.id)); d.zu();
              if (Z.offen) ebeneZu(formularZu);
              aendern(() => { Z.entwurf.angebote = alt.angebote; }); liste();
              melde(gleich(alt.angebote, Z.basis.angebote) ? 'Dieser Stand ist gleich wie der jetzige.' : `Stand vom ${zeit(v.zeit)} geladen.`, 'Rückgängig', rueckgaengig);
            } catch (e) { fehlerZeigen(e, d); }
          }, 'uhr'));
      }))]);
  } catch (e) { fehlerZeigen(e, d); }
}
function hilfe() {
  const x = [['Etwas ist vermietet', 'Schalter beim Angebot auf „Vermietet“, dann unten „Online stellen“.'], ['Es wird wieder frei', 'Schalter auf „Frei“, wenn nötig die Miete anpassen, dann „Online stellen“.'],
    ['Etwas Neues wird frei', '„Neues Angebot“, Art wählen, Miete und Größe eintragen, Fotos dazu, Ausstattung aussuchen.'], ['Preis oder andere Zahl ändern', 'Auf das Angebot tippen, Zahl ändern, „Fertig“, dann „Online stellen“.'],
    ['Fehler gemacht', 'Vor dem Online stellen: „Rückgängig“. Danach: Menü, „Frühere Versionen“.'], ['Was der Editor nicht ändert', 'Titelbilder oben, Lage, Firmentext, Kontakt, Impressum und Datenschutz.']];
  dialog('So geht es', h('ul', { class: 'liste-einfach' }, x.map(([a, b]) => h('li', {}, h('strong', {}, a), b))));
}
function menue() {
  const offen = !gleich(Z.basis.angebote, Z.entwurf.angebote), p = (t, s, tun) => h('button', { type: 'button', onclick: () => { d.zu(); tun(); } }, symbol(s), t);
  const d = dialog('Menü', h('div', { class: 'menue' },
    p('Frühere Versionen', 'uhr', versionen),
    h('a', { href: `${ADRESSE}?v=${Date.now()}`, target: '_blank', rel: 'noopener', onclick: () => d.zu() }, symbol('raus'), 'Webseite öffnen'),
    offen && p('Alle Änderungen verwerfen', 'weg', () => { if (Z.offen) ebeneZu(formularZu); aendern(() => { Z.entwurf = klon(Z.basis); }); liste(); melde('Verworfen. Alles ist wieder wie online.', 'Rückgängig', rueckgaengig); }),
    PROBE && p('Übung neu beginnen', 'rueck', async () => { await quelle.zuruecksetzen(); await S.loeschen('entwurf'); Z.basis = null; location.reload(); }),
    !PROBE && !quelle.bereit && p('Schlüssel einrichten', 'schluessel', () => einrichten()),
    !PROBE && quelle.bereit && p('Schlüssel von diesem Gerät entfernen', 'schluessel', () => { quelle.abmelden(); melde('Entfernt. Zum Online stellen brauchst du hier wieder einen Schlüssel.'); }),
    p('So geht es', 'hilfe', hilfe)));
}

// ---------- Start ----------
const LEER = { art: 'wohnung', frei: true, ab: '', preis: null, dazu: 'nur', qm: null, ca: false, zimmer: 0, monate: 0, rabatt: false, parken: '', titel: {}, punkte: [], fotos: [] };
const ordnen = d => ({ ...d, angebote: d.angebote.map(a => ({ ...a, ...Object.fromEntries(Object.entries(LEER).filter(([k]) => a[k] === undefined)) })) });
function uebernehmen(online, gemerkt) {
  online = { ...online, daten: ordnen(online.daten) };
  Z.basis = online.daten; Z.vorlage = online.vorlage;
  if (gemerkt && !gleich(gemerkt.entwurf.angebote, gemerkt.basis.angebote)) {
    const gleicherStand = gleich(gemerkt.basis.angebote, online.daten.angebote);
    Z.entwurf = { ...klon(online.daten), angebote: klon(gleicherStand ? gemerkt.entwurf.angebote : zusammenfuehren(gemerkt.basis.angebote, gemerkt.entwurf.angebote, online.daten.angebote)) };
    return gleicherStand ? 'weiter' : 'gemischt';
  }
  Z.entwurf = klon(online.daten);
}
async function start() {
  $('k-menue').append(symbol('menue')); $('k-menue').onclick = () => Z.entwurf && menue(); $('k-versionen').onclick = () => Z.entwurf && versionen();
  $('v-zu').prepend(symbol('zurueck')); $('v-zu').onclick = () => ebeneZu(vorschauWeg);
  if (PROBE) { $('band').textContent = 'Zum Üben: Hier kannst du alles ausprobieren. Deine echte Webseite ändert sich dadurch nicht.'; $('band').hidden = false; }
  let online, grund;
  try { online = await (quelle.bereit ? quelle.laden() : holeSeite()); }
  catch (e) { grund = e; try { online = await holeSeite(); } catch (f) { grund = f; } }
  if (!online || online.daten?.format !== 1) {
    $('arbeit').replaceChildren(h('p', { class: 'laden' }, 'Die Angebote lassen sich gerade nicht laden. Hast du Internet?'), knopf('Noch einmal versuchen', () => location.reload(), { klasse: 'voll' }));
    return;
  }
  const gemerkt = await S.lesen('entwurf'), wie = uebernehmen(online, gemerkt);
  const gebraucht = new Set(Z.entwurf.angebote.flatMap(a => a.fotos));
  for (const p of (await S.fotoPfade()) || []) {
    if (!PROBE && !gebraucht.has(p)) { S.fotoLoeschen(p); continue; }   // Reste abgebrochener Versuche
    const b = await S.fotoLesen(p); if (b) lokal.set(p, URL.createObjectURL(b));
  }
  vorschauKnoepfe(); new ResizeObserver(masse).observe($('v-rahmen')); breitGenug.addEventListener('change', () => vorschauZeichnen());
  liste(); vorschauZeichnen();
  if (wie === 'weiter') melde('Deine angefangenen Änderungen sind noch da.');
  if (wie === 'gemischt') melde('Die Webseite wurde inzwischen geändert. Deine angefangenen Änderungen sind noch da.');
  if (grund?.art === 'schluessel') melde('Dein Schlüssel gilt nicht mehr.', 'Neu einrichten', () => einrichten(null, 'Dein Schlüssel gilt nicht mehr. Wahrscheinlich ist das Jahr um. Leg einfach einen neuen an.'));
}
start();
