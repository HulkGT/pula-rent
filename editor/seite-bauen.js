// Baut aus den Angeboten (angebote.json) die fertigen Teile der Webseite.
// index.html bleibt eine normale Seite. Ersetzt wird nur, was zwischen
//   <!-- EDITOR NAME ANFANG -->  und  <!-- EDITOR NAME ENDE -->  steht.
import { titel, etikett, preisText, preisZusatz, AUF_ANFRAGE, hinweis, anfrageText, fragen, ARTEN } from './texte.js';

export const ADRESSE = 'https://pula.cleardesk-service.de/';
const WHATSAPP = 'https://wa.me/491714243723';
const TITELBILD = 'img/w1.jpg';                       // falls kein Angebot ein Foto hat

export const esc = s => String(s ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z]);
export const sichtbare = daten => daten.angebote.filter(a => a.frei);
const wohnt = a => ARTEN[a.art]?.wohnen;

// Element mit Deutsch im Text und Kroatisch/Englisch daneben. Fehlt eine Sprache, zeigt die Seite Deutsch.
function text(tag, t, attr = '') {
  const de = (t.de || t.hr || t.en || '').trim(), hr = (t.hr || '').trim(), en = (t.en || '').trim();
  return `<${tag}${attr}${hr ? ` data-hr="${esc(hr)}"` : ''}${en ? ` data-en="${esc(en)}"` : ''}>${esc(de)}</${tag}>`;
}

function karte(a, alle, foto) {
  const t = titel(a), fotos = a.fotos || [], n = fotos.length, e = etikett(a);
  const stichtag = e.ab ? ` data-ab="${e.ab}" data-ab-de="${esc(e.danach.de)}" data-ab-hr="${esc(e.danach.hr)}" data-ab-en="${esc(e.danach.en)}"` : '';
  const punkte = (a.punkte || []).filter(p => (p.de || p.hr || p.en || '').trim());
  const z = [];
  z.push(`  <article class="flat${n ? '' : ' ohne'}" id="${esc(a.id)}">`);
  if (n) {
    z.push(`    <div class="gal" data-n="${n}">`);
    fotos.forEach((p, i) => z.push(`      <img src="${esc(foto(p))}" alt="${i ? '' : esc(t.de)}" loading="lazy"${i > 4 ? ' class="more"' : ''}>`));
    if (n > 5) z.push(`      ${text('button', { de: `Alle ${n} Fotos`, hr: `Sve fotografije (${n})`, en: `All ${n} photos` }, ' type="button"')}`);
    z.push('    </div>');
  }
  z.push('    <div class="info">');
  z.push(`      ${text('span', e.text, ` class="tag"${stichtag}`)}`);
  z.push(`      ${text('h3', t)}`);
  if (punkte.length) {
    z.push('      <ul>');
    punkte.forEach(p => z.push(`        ${text('li', p)}`));
    z.push('      </ul>');
  }
  z.push(a.preis > 0
    ? `      <p class="price"><b>${preisText(a.preis)}</b> ${text('span', preisZusatz(a))}</p>`
    : `      <p class="price">${text('b', AUF_ANFRAGE)}</p>`);
  z.push(`      ${text('p', hinweis(a), ' class="note"')}`);
  z.push(`      <a class="btn wa sm" href="${WHATSAPP}?text=${encodeURIComponent(anfrageText(a, alle))}" target="_blank" rel="noopener" data-t="ask">Anfragen</a>`);
  z.push('    </div>', '  </article>');
  return z.join('\n');
}

const NICHTS_FREI = {
  de: 'Im Moment ist alles vermietet. Schreiben Sie uns, wir melden uns, sobald wieder etwas frei wird.',
  hr: 'Trenutno je sve iznajmljeno. Pišite nam, javit ćemo se čim se nešto oslobodi.',
  en: 'Everything is currently rented. Write to us and we will get back to you as soon as something becomes available.',
};
export function angeboteHtml(daten, foto = p => p) {
  const frei = sichtbare(daten);
  if (frei.length) return frei.map(a => karte(a, frei, foto)).join('\n\n');
  return ['  <article class="flat ohne">', '    <div class="info">', `      ${text('p', NICHTS_FREI)}`,
    `      <a class="btn wa sm" href="${WHATSAPP}" target="_blank" rel="noopener" data-t="ask" style="margin-top:16px">Anfragen</a>`,
    '    </div>', '  </article>'].join('\n');
}

const FRAGE = { 1: 'Wie lange kann ich mieten?', 2: 'Welche Nebenkosten kommen dazu?', 3: 'Gibt es einen Parkplatz?', 4: 'Kann ich die Wohnung vorher ansehen?', 5: 'Gibt es einen Rabatt?' };
export function fragenHtml(daten) {
  return fragen(sichtbare(daten)).map(f => `  <details><summary data-t="q${f.nr}">${FRAGE[f.nr]}</summary>${
    f.nr === 4 ? '<p data-t="a4">Ja – vor Ort oder per Videoanruf.</p>' : text('p', f)}</details>`).join('\n');
}

// Knopf im Kopfbereich: "Freie Wohnungen ansehen" nur, wenn auch eine Wohnung frei ist
export function knopfHtml(daten) {
  const frei = sichtbare(daten);
  if (!frei.length) return '';
  return '        ' + (frei.some(wohnt)
    ? '<a class="btn ghost" href="#wohnungen" data-t="cta_see">Freie Wohnungen ansehen</a>'
    : text('a', { de: 'Freie Angebote ansehen', hr: 'Pogledaj slobodne ponude', en: 'See what is available' }, ' class="btn ghost" href="#wohnungen"'));
}

// Beschreibung für Google und die Link-Vorschau in WhatsApp
export function kopfHtml(daten) {
  const frei = sichtbare(daten), titelListe = frei.slice(0, 3).map(a => titel(a).de);
  const erstes = frei.find(wohnt) || frei[0], bild = frei.find(a => a.fotos?.length)?.fotos[0] || TITELBILD;
  const lang = `Wohnungen zur Langzeitmiete in Pula (Šijana), Kroatien${titelListe.length ? ': ' + titelListe.join('; ') : ''}. Direkt vom Eigentümer, auch für Firmen und Mitarbeiter. Deutsch, Kroatisch, Englisch.`;
  const kurz = `${erstes ? titel(erstes).de + '. ' : ''}Langzeitmiete in Pula, direkt vom Eigentümer.`;
  return [`<meta name="description" content="${esc(lang)}">`, `<meta property="og:description" content="${esc(kurz)}">`, `<meta property="og:image" content="${ADRESSE}${esc(bild)}">`].join('\n');
}

function ersetze(html, name, neu) {
  const a = `<!-- EDITOR ${name} ANFANG -->`, e = `<!-- EDITOR ${name} ENDE -->`, i = html.indexOf(a), j = html.indexOf(e);
  if (i < 0 || j < i || html.indexOf(a, i + 1) >= 0) throw Object.assign(new Error(`Markierung ${name} fehlt in index.html`), { art: 'aufbau' });
  return html.slice(0, i + a.length) + '\n' + (neu ? neu + '\n' : '') + html.slice(j);
}
export function seiteBauen(vorlage, daten, { foto = p => p } = {}) {
  let html = vorlage;
  html = ersetze(html, 'KOPF', kopfHtml(daten));
  html = ersetze(html, 'KNOPF', knopfHtml(daten));
  html = ersetze(html, 'ANGEBOTE', angeboteHtml(daten, foto));
  html = ersetze(html, 'FRAGEN', fragenHtml(daten));
  return html;
}

// parkplatz-abstellraum.html: kurze Seite für geteilte Links, leitet auf das Angebot weiter
export function teilenHtml(daten) {
  const liste = sichtbare(daten).filter(a => ['parkplatz', 'garage', 'abstellraum'].includes(a.art));
  const namen = [...new Set(liste.map(a => ARTEN[a.art].name.de))].join(' und ');
  const ueber = liste.length ? `${namen} zu vermieten in Pula, Benčićeva` : 'Pula Long Term Rent: aktuelle Angebote';
  const besch = liste.length
    ? liste.map(a => `${titel(a).de}${a.preis > 0 ? `: ${preisText(a.preis)} pro Monat` : ''}`).join('. ') + '. Langzeitmiete, direkt vom Eigentümer.'
    : 'Wohnungen zur Langzeitmiete in Pula, direkt vom Eigentümer.';
  // Auf der fertigen Grafik steht "150 €" für beide. Nur verwenden, solange das stimmt.
  const grafikStimmt = ['parkplatz', 'abstellraum'].every(id => liste.some(a => a.id === id && a.preis === 150)) && liste.length === 2;
  const bild = grafikStimmt ? 'img/og-parkplatz-abstellraum.jpg' : liste.find(a => a.fotos?.length)?.fotos[0] || TITELBILD;
  const ziel = liste.length ? `./#${esc(liste[0].id)}` : './';
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>${esc(ueber)}</title>
<meta name="description" content="${esc(besch)}">
<link rel="canonical" href="${ADRESSE}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(ueber)}">
<meta property="og:description" content="${esc(besch)}">
<meta property="og:image" content="${ADRESSE}${esc(bild)}">
<meta property="og:url" content="${ADRESSE}parkplatz-abstellraum.html">
<meta http-equiv="refresh" content="0; url=${ziel}">
</head>
<body><p><a href="${ziel}">Angebote ansehen</a></p></body>
</html>
`;
}
