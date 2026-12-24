// Alle automatischen Texte in Deutsch, Kroatisch und Englisch.
// Der Editor braucht nur Zahlen und Schalter, die Sätze dazu entstehen hier.

export const SPRACHEN = ['de', 'hr', 'en'];
export const SPRACHNAME = { de: 'Deutsch', hr: 'Kroatisch', en: 'Englisch' };

// der/die/das und Fälle stehen dabei, damit die Sätze in allen Sprachen stimmen
export const ARTEN = {
  wohnung:     { wohnen: true,  mitQm: true,  name: { de: 'Wohnung', hr: 'Stan', en: 'Apartment' },
                 de: { nom: 'die', akk: 'die', zu: 'zur' }, hr: { nom: 'stan', akk: 'stan' }, en: 'apartment' },
  apartment:   { wohnen: true,  mitQm: true,  name: { de: 'Apartment', hr: 'Apartman', en: 'Studio' },
                 de: { nom: 'das', akk: 'das', zu: 'zum' }, hr: { nom: 'apartman', akk: 'apartman' }, en: 'studio' },
  zimmer:      { wohnen: true,  mitQm: true,  name: { de: 'Zimmer', hr: 'Soba', en: 'Room' },
                 de: { nom: 'das', akk: 'das', zu: 'zum' }, hr: { nom: 'soba', akk: 'sobu' }, en: 'room' },
  haus:        { wohnen: true,  mitQm: true,  name: { de: 'Haus', hr: 'Kuća', en: 'House' },
                 de: { nom: 'das', akk: 'das', zu: 'zum' }, hr: { nom: 'kuća', akk: 'kuću' }, en: 'house' },
  geschaeft:   { wohnen: false, mitQm: true,  name: { de: 'Geschäftsraum', hr: 'Poslovni prostor', en: 'Commercial space' },
                 de: { nom: 'der', akk: 'den', zu: 'zum' }, hr: { nom: 'poslovni prostor', akk: 'poslovni prostor' }, en: 'commercial space' },
  parkplatz:   { wohnen: false, mitQm: false, name: { de: 'Parkplatz', hr: 'Parkirno mjesto', en: 'Parking space' },
                 de: { nom: 'der', akk: 'den', zu: 'zum' }, hr: { nom: 'parkirno mjesto', akk: 'parkirno mjesto' }, en: 'parking space' },
  garage:      { wohnen: false, mitQm: false, name: { de: 'Garage', hr: 'Garaža', en: 'Garage' },
                 de: { nom: 'die', akk: 'die', zu: 'zur' }, hr: { nom: 'garaža', akk: 'garažu' }, en: 'garage' },
  abstellraum: { wohnen: false, mitQm: false, name: { de: 'Abstellraum', hr: 'Spremište', en: 'Storage room' },
                 de: { nom: 'der', akk: 'den', zu: 'zum' }, hr: { nom: 'spremište', akk: 'spremište' }, en: 'storage room' },
};
const art = a => ARTEN[a.art] || ARTEN.wohnung;

// ---------- kleine Helfer ----------
const gross = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const zahl = (n, l = 'de') => String(n).replace('.', l === 'en' ? '.' : ',');
export function preisText(n) {                       // 1000 -> "1.000 €", 99.5 -> "99,50 €"
  const [g, k] = (Number.isInteger(n) ? String(n) : n.toFixed(2)).split('.');
  return g.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (k ? ',' + k : '') + ' €';
}
export const heuteIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const istDatum = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const MONATE_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function datumText(iso, l) {
  const [j, m, t] = iso.split('-').map(Number);
  if (l === 'hr') return `${t}. ${m}. ${j}.`;
  if (l === 'en') return `${t} ${MONATE_EN[m - 1]} ${j}`;
  return `${String(t).padStart(2, '0')}.${String(m).padStart(2, '0')}.${j}`;
}
export function monateText(n, l) {
  if (l === 'de') return `${n} ${n === 1 ? 'Monat' : 'Monate'}`;
  if (l === 'en') return `${n} ${n === 1 ? 'month' : 'months'}`;
  const e = n % 10, h = n % 100;                     // kroatische Mehrzahl: 1 mjesec, 2 mjeseca, 5 mjeseci
  return `${n} ${e === 1 && h !== 11 ? 'mjesec' : e >= 2 && e <= 4 && !(h >= 12 && h <= 14) ? 'mjeseca' : 'mjeseci'}`;
}
const je = f => ({ de: f('de'), hr: f('hr'), en: f('en') });

// ---------- Bezeichnungen ----------
// "95-m²-Wohnung", "stan od 95 m²", "95 m² apartment"
export function kurzname(a, l) {
  const t = art(a), q = t.mitQm && a.qm ? zahl(a.qm, l) : '';
  if (l === 'de') return (q ? q + '-m²-' : '') + t.name.de;
  if (l === 'hr') return t.hr.nom + (q ? ` od ${q} m²` : '');
  return (q ? q + ' m² ' : '') + t.en;
}
function fuer(a, l) {                                 // "die 95-m²-Wohnung", "stan od 95 m²", "the 95 m² apartment"
  const t = art(a);
  if (l === 'de') return `${t.de.akk} ${kurzname(a, 'de')}`;
  if (l === 'hr') return t.hr.akk + (t.mitQm && a.qm ? ` od ${zahl(a.qm, 'hr')} m²` : '');
  return `the ${kurzname(a, 'en')}`;
}

const ZIMMER_HR = { 1: 's jednom spavaćom sobom', 2: 's dvije spavaće sobe', 3: 's tri spavaće sobe', 4: 's četiri spavaće sobe', 5: 's pet spavaćih soba', 6: 'sa šest spavaćih soba' };
export function titelAuto(a) {
  const t = art(a), z = t.wohnen ? a.zimmer | 0 : 0;
  if (!t.mitQm) return je(l => t.name[l] + (a.qm ? ` ${ungefaehr(a, l)}${zahl(a.qm, l)} m²` : ''));
  const q = l => a.qm ? zahl(a.qm, l) : '';
  return {
    de: kurzname(a, 'de') + (z ? ` mit ${z} Schlafzimmer${z > 1 ? 'n' : ''}` : ''),
    hr: t.name.hr + (a.qm ? ` ${q('hr')} m²` : '') + (z ? ` ${ZIMMER_HR[z] || ''}` : ''),
    en: gross(kurzname(a, 'en') + (z ? ` with ${z} bedroom${z > 1 ? 's' : ''}` : '')),
  };
}
// Eigene Überschrift, sonst die automatische
export function titel(a) {
  const auto = titelAuto(a), t = a.titel || {};
  return je(l => (t[l] || '').trim() || auto[l]);
}

const ungefaehr = (a, l) => a.ca ? { de: 'ca. ', hr: 'cca ', en: 'approx. ' }[l] : '';
const SOFORT = { de: 'sofort frei', hr: 'slobodno odmah', en: 'available now' };
const freiAb = (d, l) => ({ de: 'frei ab ', hr: 'slobodno od ', en: 'available from ' })[l] + datumText(d, l);
function etikettMit(a, frei) {
  const t = art(a);
  return je(l => [t.name[l], a.qm ? `${ungefaehr(a, l)}${zahl(a.qm, l)} m²` : '', frei ? frei(l) : ''].filter(Boolean).join(' · '));
}
// { text, ab, danach }: steht ein Datum da, wechselt die Seite am Stichtag von selbst auf "sofort frei"
export function etikett(a, heute = heuteIso()) {
  const sofort = etikettMit(a, l => SOFORT[l]);
  if (istDatum(a.ab) && a.ab > heute) return { text: etikettMit(a, l => freiAb(a.ab, l)), ab: a.ab, danach: sofort };
  if (a.ab) return { text: sofort };
  return { text: etikettMit(a, null) };
}

// ---------- Preis und Hinweiszeile ----------
export const DAZU = {
  strom: { wahl: 'zzgl. Strom und Wasser', de: 'pro Monat zzgl. Strom und Wasser', hr: 'mjesečno + struja i voda', en: 'per month plus electricity and water' },
  inkl:  { wahl: 'alles inklusive', de: 'pro Monat inklusive Nebenkosten', hr: 'mjesečno, režije uključene', en: 'per month, utilities included' },
  nk:    { wahl: 'zzgl. Nebenkosten', de: 'pro Monat zzgl. Nebenkosten', hr: 'mjesečno + režije', en: 'per month plus utilities' },
  nur:   { wahl: 'nichts dazu schreiben', de: 'pro Monat', hr: 'mjesečno', en: 'per month' },
};
export const preisZusatz = a => je(l => (DAZU[a.dazu] || DAZU.nur)[l]);
export const AUF_ANFRAGE = { de: 'Preis auf Anfrage', hr: 'Cijena na upit', en: 'Price on request' };
const hatPreis = a => typeof a.preis === 'number' && a.preis > 0;

export const PARKEN = {
  '':     { wahl: 'nichts dazu schreiben' },
  hof:    { wahl: 'ja, im Hof hinter elektrischem Tor' },
  ja:     { wahl: 'ja, eigener Parkplatz' },
  nein:   { wahl: 'kein Parkplatz' },
};
export function hinweis(a) {
  return je(l => {
    const t = [a.monate > 0
      ? { de: `Mindestmietdauer ${monateText(a.monate, 'de')}`, hr: `Najam min. ${monateText(a.monate, 'hr')}`, en: `Minimum ${monateText(a.monate, 'en')}` }[l]
      : { de: 'Nur Langzeitmiete', hr: 'Samo dugoročni najam', en: 'Long-term rent only' }[l]];
    if (a.rabatt) t.push({ de: 'Rabatt bei Vorauszahlung', hr: 'popust uz jednokratno plaćanje', en: 'discount for advance payment' }[l]);
    if (art(a).wohnen && a.parken === 'nein') t.push({ de: 'kein Parkplatz', hr: 'bez parkinga', en: 'no parking' }[l]);
    return t.join(' · ');
  });
}

// ---------- WhatsApp-Text ----------
export function anfrageText(a, alle) {
  const grund = x => `Anfrage ${art(x).wohnen ? kurzname(x, 'de') : art(x).name.de} Pula`;
  const doppelt = alle.some(b => b !== a && grund(b) === grund(a));
  return grund(a) + (doppelt && hatPreis(a) ? ` (${preisText(a.preis)})` : '');
}

// ---------- Häufige Fragen: passen sich den freien Angeboten an ----------
export function fragen(frei) {
  const wohnen = frei.filter(a => art(a).wohnen);
  const namen = wohnen.map(a => kurzname(a, 'de'));
  // gleiche Kurznamen (zwei 20-m²-Apartments) bekommen die ganze Überschrift
  const name = (a, l) => gross(namen.filter(n => n === kurzname(a, 'de')).length > 1 ? titel(a)[l] : kurzname(a, l));
  const einmalig = saetze => [...new Set(saetze)].join(' ');
  const liste = [];

  liste.push({ nr: 1, ...je(l => einmalig([
    { de: 'Wir vermieten nur langfristig.', hr: 'Iznajmljujemo samo dugoročno.', en: 'We only rent long-term.' }[l],
    ...frei.filter(a => a.monate > 0).map(a => (
      // zwei gleich große Angebote mit verschiedener Dauer: dann mit ganzer Überschrift
      frei.some(b => fuer(b, 'de') === fuer(a, 'de') && b.monate !== a.monate) ? {
        de: `${titel(a).de}: Mindestmietdauer ${monateText(a.monate, 'de')}.`,
        hr: `${titel(a).hr}: najam najmanje ${monateText(a.monate, 'hr')}.`,
        en: `${titel(a).en}: minimum ${monateText(a.monate, 'en')}.`,
      } : {
        de: `Für ${fuer(a, 'de')} beträgt die Mindestmietdauer ${monateText(a.monate, 'de')}.`,
        hr: `Za ${fuer(a, 'hr')} minimalno trajanje najma je ${monateText(a.monate, 'hr')}.`,
        en: `For ${fuer(a, 'en')} the minimum term is ${monateText(a.monate, 'en')}.`,
      })[l]),
  ])) });

  const kosten = wohnen.filter(a => a.dazu && a.dazu !== 'nur'), arten = [...new Set(wohnen.map(a => a.dazu || 'nur'))];
  if (kosten.length) {
    const ALLE = {
      strom: { de: 'Zur Miete kommen nur Strom und Wasser nach Verbrauch dazu.', hr: 'Uz najam se dodatno plaćaju samo struja i voda prema potrošnji.', en: 'On top of the rent you only pay electricity and water as used.' },
      inkl:  { de: 'Keine, die Nebenkosten sind in der Miete enthalten.', hr: 'Nema dodatnih troškova, režije su uključene u najam.', en: 'None, utilities are included in the rent.' },
      nk:    { de: 'Zur Miete kommen die Nebenkosten dazu.', hr: 'Uz najam se plaćaju i režije.', en: 'Utilities are paid on top of the rent.' },
    }, EINZELN = {
      strom: { de: 'Strom und Wasser nach Verbrauch', hr: 'struja i voda prema potrošnji', en: 'electricity and water as used' },
      inkl:  { de: 'Nebenkosten inklusive', hr: 'režije uključene', en: 'utilities included' },
      nk:    { de: 'zzgl. Nebenkosten', hr: '+ režije', en: 'plus utilities' },
    };
    liste.push({ nr: 2, ...(arten.length === 1 ? ALLE[arten[0]] : je(l => einmalig(kosten.map(a => `${name(a, l)}: ${EINZELN[a.dazu][l]}.`)))) });
  }

  const park = wohnen.filter(a => a.parken);
  if (park.length) {
    const separat = frei.some(a => a.art === 'parkplatz' || a.art === 'garage');
    const extra = { de: ' Einen Parkplatz können Sie separat mieten, siehe oben.', hr: ' Parkirno mjesto možete unajmiti zasebno, pogledajte gore.', en: ' You can rent a parking space separately, see above.' };
    if (wohnen.length === 1) {
      const a = wohnen[0], t = art(a);
      liste.push({ nr: 3, ...je(l => ({
        hof:  { de: `Ja, ${t.de.nom} ${t.name.de} hat einen eigenen Parkplatz im Hof hinter einem elektrischen Tor.`, hr: `Da, ${t.hr.nom} ima vlastito parkirno mjesto u dvorištu iza električne kapije.`, en: `Yes, the ${t.en} has a private parking space in the courtyard behind an electric gate.` },
        ja:   { de: `Ja, ${t.de.nom} ${t.name.de} hat einen eigenen Parkplatz.`, hr: `Da, ${t.hr.nom} ima vlastito parkirno mjesto.`, en: `Yes, the ${t.en} has a private parking space.` },
        nein: { de: `Nein, ${t.de.zu} ${t.name.de} gehört kein Parkplatz.${separat ? extra.de : ''}`, hr: `Ne, uz ${t.hr.akk} nema parkirnog mjesta.${separat ? extra.hr : ''}`, en: `No, the ${t.en} does not come with a parking space.${separat ? extra.en : ''}` },
      })[a.parken][l]) });
    } else {
      const P = {
        hof:  { de: 'eigener Parkplatz im Hof', hr: 'vlastito parkirno mjesto u dvorištu', en: 'private parking space in the courtyard' },
        ja:   { de: 'eigener Parkplatz', hr: 'vlastito parkirno mjesto', en: 'private parking space' },
        nein: { de: 'kein Parkplatz', hr: 'bez parkinga', en: 'no parking' },
      };
      liste.push({ nr: 3, ...je(l => einmalig(park.map(a => `${name(a, l)}: ${P[a.parken][l]}.`)) + (separat && park.some(a => a.parken === 'nein') ? extra[l] : '')) });
    }
  }
  if (wohnen.length) liste.push({ nr: 4 });          // Text steht fest auf der Seite
  if (frei.some(a => a.rabatt)) liste.push({ nr: 5, de: 'Ja, bei Vorauszahlung der Miete. Sprechen Sie uns einfach an.', hr: 'Da, uz jednokratno plaćanje najma. Javite nam se.', en: 'Yes, if you pay the rent in advance. Just ask us.' });
  return liste;
}

// ---------- Bausteine für die Ausstattung ----------
// Mit Zahl: n [Startwert, kleinster, größter]. Mit Auswahl: w [Werte]. wahl ist die Beschriftung im Editor.
const ZAHL_HR = (n, e, z, v) => { const a = n % 10, h = n % 100; return a === 1 && h !== 11 ? e : a >= 2 && a <= 4 && !(h >= 12 && h <= 14) ? z : v; };
export const BAUSTEINE = [
  ['Räume', [
    { id: 'eg', de: 'Erdgeschoss', hr: 'Prizemlje', en: 'Ground floor' },
    { id: 'stock', wahl: 'Stockwerk', n: [1, 1, 9], de: n => `${n}. Stock`, hr: n => `${n}. kat`, en: n => `${n}${n == 1 ? 'st' : n == 2 ? 'nd' : n == 3 ? 'rd' : 'th'} floor` },
    { id: 'dach', de: 'Dachgeschoss', hr: 'Potkrovlje', en: 'Top floor' },
    { id: 'schlaf', wahl: 'Schlafzimmer', n: [2, 1, 9], de: n => `${n} Schlafzimmer`, hr: n => `${n} ${ZAHL_HR(n, 'spavaća soba', 'spavaće sobe', 'spavaćih soba')}`, en: n => `${n} bedroom${n == 1 ? '' : 's'}` },
    { id: 'wohnzimmer', de: 'Wohnzimmer', hr: 'Dnevni boravak', en: 'Living room' },
    { id: 'schlafwohn', de: 'Schlaf- und Wohnbereich', hr: 'Spavaći i dnevni dio', en: 'Sleeping and living area' },
    { id: 'kueche', de: 'Küche mit Essplatz', hr: 'Kuhinja s blagovaonicom', en: 'Kitchen with dining area' },
    { id: 'kuechevoll', de: 'Voll ausgestattete Küche', hr: 'Potpuno opremljena kuhinja', en: 'Fully equipped kitchen' },
    { id: 'dusche', de: 'Bad mit Dusche', hr: 'Kupaonica s tušem', en: 'Bathroom with shower' },
    { id: 'wanne', de: 'Bad mit Badewanne', hr: 'Kupaonica s kadom', en: 'Bathroom with bathtub' },
    { id: 'wc', de: 'Separates WC', hr: 'Odvojeni WC', en: 'Separate toilet' },
    { id: 'balkon', de: 'Balkon', hr: 'Balkon', en: 'Balcony' },
    { id: 'balkonpula', de: 'Großer Balkon mit Blick über Pula', hr: 'Veliki balkon s pogledom na Pulu', en: 'Large balcony overlooking Pula' },
    { id: 'terrasse', de: 'Terrasse', hr: 'Terasa', en: 'Terrace' },
  ]],
  ['Ausstattung', [
    { id: 'moebliert', de: 'Komplett möbliert', hr: 'Potpuno namješteno', en: 'Fully furnished' },
    { id: 'teilmoebliert', de: 'Teilweise möbliert', hr: 'Djelomično namješteno', en: 'Partly furnished' },
    { id: 'unmoebliert', de: 'Unmöbliert', hr: 'Nenamješteno', en: 'Unfurnished' },
    { id: 'renoviert', wahl: 'Renoviert im Jahr', n: [2026, 1990, 2060], de: n => `Renoviert ${n}`, hr: n => `Uređeno ${n}.`, en: n => `Renovated in ${n}` },
    { id: 'waschmaschine', de: 'Waschmaschine', hr: 'Perilica rublja', en: 'Washing machine' },
    { id: 'spuelmaschine', de: 'Geschirrspüler', hr: 'Perilica posuđa', en: 'Dishwasher' },
    { id: 'klima', de: 'Klimaanlage', hr: 'Klima-uređaj', en: 'Air conditioning' },
    { id: 'heizung', de: 'Heizung', hr: 'Grijanje', en: 'Heating' },
    { id: 'tv', de: 'TV und Internet', hr: 'TV i internet', en: 'TV and internet' },
    { id: 'wlan', de: 'WLAN', hr: 'Wi-Fi', en: 'Wi-Fi' },
    { id: 'parkett', de: 'Parkettboden', hr: 'Parket', en: 'Parquet flooring' },
    { id: 'fliesen', de: 'Fliesenboden', hr: 'Keramičke pločice', en: 'Tiled floor' },
    { id: 'energie', wahl: 'Energieklasse', w: ['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], de: w => `Energieklasse ${w}`, hr: w => `Energetski razred ${w}`, en: w => `Energy class ${w}` },
  ]],
  ['Haus und Hof', [
    { id: 'eingang', de: 'Eigener Eingang', hr: 'Vlastiti ulaz', en: 'Separate entrance' },
    { id: 'eigenpark', de: 'Eigener Parkplatz im Hof hinter elektrischem Tor', hr: 'Vlastito parkirno mjesto u dvorištu iza električne kapije', en: 'Private parking space in the courtyard behind an electric gate' },
    { id: 'hof', de: 'Hof komplett geschlossen, elektrisches Tor', hr: 'Dvorište potpuno zatvoreno, električna kapija', en: 'Fully enclosed courtyard, electric gate' },
    { id: 'video', de: 'Videoüberwachung', hr: 'Videonadzor', en: 'CCTV' },
    { id: 'aufzug', de: 'Aufzug', hr: 'Dizalo', en: 'Lift' },
    { id: 'garten', de: 'Garten zur Mitbenutzung', hr: 'Zajedničko korištenje vrta', en: 'Shared use of the garden' },
    { id: 'tiereja', de: 'Haustiere erlaubt', hr: 'Kućni ljubimci dopušteni', en: 'Pets allowed' },
    { id: 'tiereabsprache', de: 'Haustiere nach Absprache', hr: 'Kućni ljubimci po dogovoru', en: 'Pets by arrangement' },
    { id: 'tierenein', de: 'Keine Haustiere', hr: 'Bez kućnih ljubimaca', en: 'No pets' },
    { id: 'nichtraucher', de: 'Nur Nichtraucher', hr: 'Samo za nepušače', en: 'Non-smokers only' },
  ]],
  ['Lage', [
    { id: 'kaufland', de: 'Nähe Kaufland, 6 km zum Flughafen', hr: 'Blizu Kauflanda, 6 km do zračne luke', en: 'Near Kaufland, 6 km to the airport' },
    { id: 'ruhig', de: 'Ruhige Wohnstraße', hr: 'Mirna stambena ulica', en: 'Quiet residential street' },
    { id: 'meer', wahl: 'km zum Meer', n: [5, 1, 99], de: n => `${n} km zum Meer`, hr: n => `${n} km do mora`, en: n => `${n} km to the sea` },
    { id: 'zentrum', wahl: 'km ins Zentrum', n: [3, 1, 99], de: n => `${n} km ins Zentrum`, hr: n => `${n} km do centra`, en: n => `${n} km to the city centre` },
    { id: 'bus', de: 'Bushaltestelle in der Nähe', hr: 'Autobusna stanica u blizini', en: 'Bus stop nearby' },
  ]],
  ['Mietbedingungen', [
    { id: 'kaution', wahl: 'Kaution in Monatsmieten', n: [2, 1, 6], de: n => `Kaution: ${n} Monatsmiete${n == 1 ? '' : 'n'}`, hr: n => `Polog: ${n} ${ZAHL_HR(n, 'mjesečna najamnina', 'mjesečne najamnine', 'mjesečnih najamnina')}`, en: n => `Deposit: ${n} month${n == 1 ? "'s" : "s'"} rent` },
    { id: 'firmen', de: 'Auch für Firmen und Mitarbeiter geeignet', hr: 'Prikladno i za tvrtke i radnike', en: 'Also suitable for companies and their staff' },
    { id: 'vertrag', de: 'Mietvertrag auf Deutsch, Kroatisch oder Englisch', hr: 'Ugovor na hrvatskom, njemačkom ili engleskom', en: 'Contract in English, German or Croatian' },
  ]],
  ['Parkplatz und Lager', [
    { id: 'stellplatz', de: 'Stellplatz im Hof des Hauses Benčićeva 36', hr: 'Parkirno mjesto u dvorištu kuće Benčićeva 36', en: 'Parking space in the courtyard of Benčićeva 36' },
    { id: 'trocken', de: 'Trocken und sauber', hr: 'Suho i čisto', en: 'Dry and clean' },
    { id: 'zugang', de: 'Zugang über den geschlossenen Hof mit elektrischem Tor', hr: 'Ulaz iz zatvorenog dvorišta s električnom kapijom', en: 'Access via the closed courtyard with electric gate' },
    { id: 'lagern', de: 'Für Möbel, Werkzeug, Fahrräder oder Saisonausrüstung', hr: 'Za namještaj, alat, bicikle ili sezonsku opremu', en: 'For furniture, tools, bikes or seasonal equipment' },
    { id: 'ueberdacht', de: 'Überdacht', hr: 'Natkriveno', en: 'Covered' },
    { id: 'strom', de: 'Stromanschluss', hr: 'Priključak za struju', en: 'Power connection' },
    { id: 'rundumdieuhr', de: 'Zugang rund um die Uhr', hr: 'Pristup 24 sata dnevno', en: '24-hour access' },
  ]],
];
// Baustein in fertigen Text verwandeln
export const baustein = (b, wert) => je(l => typeof b[l] === 'function' ? b[l](wert) : b[l]);

// ---------- Größe geändert: alte Zahl auch in Überschrift und Punkten austauschen ----------
export function qmTauschen(a, alt, neu) {
  if (!alt || !neu || alt === neu) return 0;
  let n = 0;
  const tausche = o => { for (const l of SPRACHEN) if (o?.[l]) {
    const muster = new RegExp(`(^|[^\\d.,])${zahl(alt, l).replace(/[.]/g, '\\.')}(?=[-\\s\\u00a0]?m²)`, 'g');
    o[l] = o[l].replace(muster, (_, v) => { n++; return v + zahl(neu, l); });
  } };
  tausche(a.titel); (a.punkte || []).forEach(tausche);
  return n;
}

// ---------- Eingaben lesen: "1.050", "1050 €", "1.050,50" ----------
export function zahlLesen(s) {
  let t = String(s ?? '').replace(/[^\d.,]/g, '');
  if (!t) return null;
  t = t.replace(/[.,](?=\d{3}(?:[.,]|$))/g, '');      // Tausenderpunkte (oder -kommas) weg
  t = t.replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}
