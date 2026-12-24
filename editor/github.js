// Verbindung zum GitHub-Projekt der Webseite. Jedes Veröffentlichen ist dort ein eigener Eintrag,
// deshalb lässt sich jeder frühere Stand zurückholen.
import { seiteBauen, teilenHtml, sichtbare } from './seite-bauen.js';

const PROJEKT = 'HulkGT/pula-rent', ZWEIG = 'main', API = `https://api.github.com/repos/${PROJEKT}`;
const AUTOR = { name: 'Pula Editor', email: 'pula.rentals@gmail.com' };
const SCHLUESSEL = 'pula-editor-schluessel';

// Vorausgefüllte GitHub-Seite: nur dieses Projekt, nur Dateien ändern, ein Jahr gültig
export const SCHLUESSEL_ANLEGEN = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({
  name: 'Pula Editor', description: 'Editor fuer die Pula-Webseite. Nur Projekt pula-rent auswaehlen.', target_name: PROJEKT.split('/')[0], expires_in: '366', contents: 'write',
});

const fehler = (art, text, mehr) => Object.assign(new Error(text), { art }, mehr);
export const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function base64(blob) {
  return new Promise((ok, nein) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1]);
    r.onerror = () => nein(fehler('foto', 'Foto konnte nicht gelesen werden'));
    r.readAsDataURL(blob);
  });
}

// Letzte Kontrolle vor dem Speichern: lieber abbrechen als eine kaputte Seite online stellen
export function seitePruefen(html, vorlage, daten) {
  const d = new DOMParser().parseFromString(html, 'text/html'), n = Math.max(1, sichtbare(daten).length);
  const gut = d.querySelectorAll('#wohnungen article.flat').length === n && d.querySelector('header.top') && d.querySelector('#kontakt')
    && d.querySelector('footer') && d.querySelector('script[src^="seite.js"]') && html.trimEnd().endsWith('</html>') && html.length > 4000;
  if (!gut) throw fehler('aufbau', 'Die fertige Seite wäre unvollständig');
}

export class GitHub {
  constructor() { try { this.schluessel = localStorage.getItem(SCHLUESSEL) || ''; } catch (e) { this.schluessel = ''; } }
  get bereit() { return !!this.schluessel; }

  async ruf(pfad, { daten, methode = daten ? 'POST' : 'GET', roh, schluessel = this.schluessel } = {}) {
    let r;
    try {
      r = await fetch(API + pfad, {
        method: methode, cache: 'no-store',            // sonst liefert der Browser bis zu 60 Sekunden alte Antworten
        headers: { Accept: roh ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(schluessel && { Authorization: `Bearer ${schluessel}` }), ...(daten && { 'Content-Type': 'application/json' }) },
        body: daten && JSON.stringify(daten),
      });
    } catch (e) { throw fehler('netz', 'Keine Verbindung zu GitHub'); }
    if (r.ok) return roh ? r.text() : r.json();
    const t = await r.json().catch(() => ({}));
    if (r.status === 401) throw fehler('schluessel', 'Der Schlüssel gilt nicht mehr');
    if (r.status === 429 || (r.status === 403 && (r.headers.get('x-ratelimit-remaining') === '0' || /rate limit/i.test(t.message || '')))) throw fehler('limit', 'Zu viele Anfragen an GitHub');
    if (r.status === 403 || r.status === 404) throw fehler('rechte', t.message || 'Kein Zugriff');
    if (r.status === 409 || r.status === 422) throw fehler('ueberholt', t.message || 'Stand hat sich geändert');
    throw fehler('github', `GitHub meldet Fehler ${r.status}`);
  }

  // Schlüssel prüfen: darf er im Projekt wirklich schreiben? (legt nur einen unsichtbaren Testschnipsel an)
  async einrichten(eingabe) {
    const s = eingabe.trim();
    if (/^gh[pousr]_/.test(s)) throw fehler('falsch', 'Das ist ein Schlüssel für alle deine Projekte. Bitte den Link oben benutzen, der gilt nur für die Pula-Seite.');
    if (!/^github_pat_\w{20,}$/.test(s)) throw fehler('falsch', 'Das sieht nicht nach dem Schlüssel aus. Er beginnt mit github_pat_');
    try { await this.ruf('/git/blobs', { daten: { content: 'Schluesseltest', encoding: 'utf-8' }, schluessel: s }); }
    catch (e) {
      if (e.art === 'schluessel') throw fehler('falsch', 'GitHub kennt diesen Schlüssel nicht. Ist er vollständig kopiert?');
      if (e.art === 'rechte') throw fehler('falsch', 'Der Schlüssel darf die Pula-Seite nicht ändern. Beim Anlegen „Only select repositories“ und dann „pula-rent“ auswählen.');
      throw e;
    }
    this.schluessel = s;
    try { localStorage.setItem(SCHLUESSEL, s); } catch (e) { /* gilt dann nur bis zum Schließen */ }
  }
  abmelden() { this.schluessel = ''; try { localStorage.removeItem(SCHLUESSEL); } catch (e) { /* egal */ } }

  async kopf() { return (await this.ruf(`/git/ref/heads/${ZWEIG}`)).object.sha; }
  datei(pfad, stand) { return this.ruf(`/contents/${pfad}?ref=${stand}`, { roh: true }); }

  // Aktueller Stand direkt aus dem Projekt (nicht aus dem Zwischenspeicher der Webseite)
  async laden() {
    const k = await this.kopf();
    const [angebote, vorlage] = await Promise.all([this.datei('angebote.json', k), this.datei('index.html', k)]);
    return { daten: JSON.parse(angebote), vorlage };
  }

  async veroeffentlichen({ daten, basis, fotos, nachricht, melde }) {
    const hochgeladen = new Map();
    for (let versuch = 1; ; versuch++) {
      const eltern = await this.kopf();
      const online = JSON.parse(await this.datei('angebote.json', eltern));
      if (!gleich(online.angebote, basis.angebote)) throw fehler('konflikt', 'Die Webseite wurde inzwischen geändert', { online });
      const vorlage = await this.datei('index.html', eltern), html = seiteBauen(vorlage, daten);
      seitePruefen(html, vorlage, daten);

      for (const [i, f] of fotos.entries()) {
        if (hochgeladen.has(f.pfad)) continue;
        melde('fotos', i + 1, fotos.length);
        hochgeladen.set(f.pfad, (await this.ruf('/git/blobs', { daten: { content: await base64(f.blob), encoding: 'base64' } })).sha);
      }
      melde('speichern');
      const datei = (path, content) => ({ path, mode: '100644', type: 'blob', content });
      const baum = [datei('angebote.json', JSON.stringify(daten, null, 1) + '\n'), datei('index.html', html),
        ...[...hochgeladen].map(([path, sha]) => ({ path, mode: '100644', type: 'blob', sha }))];
      const teilen = teilenHtml(daten);
      if (teilen !== teilenHtml(online)) baum.push(datei('parkplatz-abstellraum.html', teilen));

      const grund = (await this.ruf(`/git/commits/${eltern}`)).tree.sha;
      const tree = (await this.ruf('/git/trees', { daten: { base_tree: grund, tree: baum } })).sha;
      const commit = (await this.ruf('/git/commits', { daten: { message: nachricht, tree, parents: [eltern], author: { ...AUTOR, date: new Date().toISOString() } } })).sha;
      try {
        await this.ruf(`/git/refs/heads/${ZWEIG}`, { methode: 'PATCH', daten: { sha: commit, force: false } });
        return { vorlage: html };
      } catch (e) {                                   // genau in dieser Sekunde kam etwas anderes dazwischen: nochmal von vorn
        if (e.art !== 'ueberholt' || versuch >= 3) throw e;
      }
    }
  }

  async verlauf() {
    const l = await this.ruf(`/commits?path=angebote.json&sha=${ZWEIG}&per_page=30`);
    return l.map(c => ({ id: c.sha, zeit: c.commit.author.date, text: c.commit.message.split('\n') }));
  }
  async version(id) { return JSON.parse(await this.datei('angebote.json', id)); }
}
