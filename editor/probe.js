// Übungsmodus: gleiche Bedienung wie echt, aber alles bleibt auf diesem Gerät. Die Webseite wird nicht berührt.
import { lesen, schreiben, loeschen } from './speicher.js';
import { seiteBauen } from './seite-bauen.js';
import { gleich, seitePruefen } from './github.js';

const warte = ms => new Promise(r => setTimeout(r, ms));
export class Probe {
  bereit = true;
  constructor(holen) { this.holen = holen; }          // holt die Ausgangsdaten der Seite
  async versionen() { return (await lesen('probe')) || []; }
  async laden() {
    const start = await this.holen(), v = await this.versionen();
    return { daten: v[0]?.daten || start.daten, vorlage: start.vorlage };
  }
  async veroeffentlichen({ daten, basis, fotos, nachricht, melde }) {
    const start = await this.holen(), v = await this.versionen(), online = v[0]?.daten || start.daten;
    if (!gleich(online.angebote, basis.angebote)) throw Object.assign(new Error('Inzwischen geändert'), { art: 'konflikt', online });
    seitePruefen(seiteBauen(start.vorlage, daten), start.vorlage, daten);
    for (let i = 0; i < fotos.length; i++) { melde('fotos', i + 1, fotos.length); await warte(350); }
    melde('speichern'); await warte(600);
    if (!v.length) v.push({ id: 'start', zeit: start.daten.stand, text: ['Ausgangsstand der Webseite'], daten: start.daten });
    v.unshift({ id: 'p' + Date.now(), zeit: new Date().toISOString(), text: nachricht.split('\n'), daten });
    await schreiben('probe', v.slice(0, 30));
    return { vorlage: start.vorlage };
  }
  async verlauf() { const v = await this.versionen(), s = await this.holen(); return v.length ? v : [{ id: 'start', zeit: s.daten.stand, text: ['Ausgangsstand der Webseite'] }]; }
  async version(id) { const x = (await this.versionen()).find(y => y.id === id); return structuredClone(x ? x.daten : (await this.holen()).daten); }
  async zuruecksetzen() { await loeschen('probe'); }
}
