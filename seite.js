// Texte der Seite auf Kroatisch und Englisch. Deutsch steht direkt in index.html.
// Angebote und häufige Fragen bringen ihre Übersetzung selbst mit (data-hr, data-en).
// Sie werden vom Editor geschrieben (Ordner editor), nicht hier.
const T = {
  hr: {
    eyebrow: "Pula · Istra · Hrvatska",
    h1: "Stanovi za dugoročni najam u Puli",
    lead: "Izravno od vlasnika, bez agencije – za radnike i projektne timove, obitelji i sve koji žele dulje živjeti u Puli.",
    cta_wa: "Pošalji WhatsApp",
    cta_see: "Pogledaj slobodne stanove",
    free_h: "Trenutno slobodno",
    ask: "Pošalji upit",
    firm_h: "Za tvrtke: smještaj za vaše zaposlenike",
    firm_p: "Imate radnike, montere ili projektni tim u Istri? Iznajmljujemo dugoročno i jednostavno – jasni troškovi, vlastiti ulaz i parking. Ugovor i komunikacija na hrvatskom, njemačkom ili engleskom.",
    firm_cta: "Upit e-mailom",
    loc_h: "Lokacija: Pula – Šijana",
    loc1: "do Kauflanda",
    loc2: "do zračne luke Pula",
    loc3b: "Mirno",
    loc3: "stambena ulica u Šijani",
    map: "Otvori u Google Maps →",
    faq_h: "Česta pitanja",
    q1: "Koliko dugo mogu iznajmiti?",
    q2: "Koje su režije?",
    q3: "Ima li parkinga?",
    q4: "Mogu li prvo pogledati stan?",
    a4: "Da – uživo ili videopozivom.",
    q5: "Postoji li popust?",
    c_h: "Kontakt",
    c_p: "Denis Jozić – vlasnik. Odgovaramo na hrvatskom, njemačkom i engleskom.",
    imp: "Impressum",
    ds: "Zaštita podataka",
  },
  en: {
    eyebrow: "Pula · Istria · Croatia",
    h1: "Long-term rental apartments in Pula",
    lead: "Directly from the owner, no agency – for employees and project teams, families and anyone staying in Pula for longer.",
    cta_wa: "Message on WhatsApp",
    cta_see: "See available apartments",
    free_h: "Available now",
    ask: "Enquire",
    firm_h: "For companies: housing for your staff",
    firm_p: "Do you have employees, fitters or a project team in Istria? We rent long-term and without fuss – clear costs, separate entrance and parking. Contract and communication in English, German or Croatian.",
    firm_cta: "Enquire by email",
    loc_h: "Location: Pula – Šijana",
    loc1: "to Kaufland supermarket",
    loc2: "to Pula airport",
    loc3b: "Quiet",
    loc3: "residential street in Šijana",
    map: "Open in Google Maps →",
    faq_h: "FAQ",
    q1: "How long can I rent?",
    q2: "What about utilities?",
    q3: "Is there parking?",
    q4: "Can I view the apartment first?",
    a4: "Yes – in person or by video call.",
    q5: "Is there a discount?",
    c_h: "Contact",
    c_p: "Denis Jozić – owner. We reply in English, German and Croatian.",
    imp: "Legal notice",
    ds: "Privacy",
  },
};

const alle = (s, w = document) => [...w.querySelectorAll(s)];
const deutsch = new WeakMap();                        // deutscher Text jedes Elements, zum Zurückschalten
let sprache = 'de';

function setL(l) {
  sprache = l;
  document.documentElement.lang = l;
  alle('[data-t],[data-hr],[data-en]').forEach(e => {
    const de = deutsch.get(e);
    e.textContent = l === 'de' ? de : e.dataset[l] || T[l][e.dataset.t] || de;
  });
  alle('.langs button').forEach(b => b.classList.toggle('on', b.dataset.l === l));
}

// Fotos: Tippen öffnet die große Ansicht, ab dem sechsten Foto erscheint der Knopf "Alle Fotos"
const lb = document.getElementById('lb'), li = lb.querySelector('img');
let cur = [], ix = 0;
const show = () => { li.src = cur[ix]; };

// Wird beim Laden aufgerufen und im Editor nach jeder Änderung der Vorschau
function angeboteStarten() {
  const heute = new Date().toLocaleDateString('sv');  // JJJJ-MM-TT
  alle('[data-ab]').forEach(e => {                    // "frei ab" ist vorbei: "sofort frei"
    if (e.dataset.ab > heute) return;
    e.textContent = e.dataset.abDe; e.dataset.hr = e.dataset.abHr; e.dataset.en = e.dataset.abEn;
    e.removeAttribute('data-ab');
  });
  alle('[data-t],[data-hr],[data-en]').forEach(e => { if (!deutsch.has(e)) deutsch.set(e, e.textContent); });
  alle('.gal').forEach(g => {
    const bilder = alle('img', g), knopf = g.querySelector('button');
    bilder.forEach((b, i) => { b.onclick = () => { cur = bilder.map(x => x.src); ix = i; show(); lb.hidden = false; }; });
    if (knopf) knopf.onclick = () => { g.classList.add('open'); knopf.remove(); };
  });
  setL(sprache);
}

lb.querySelector('.x').onclick = () => { lb.hidden = true; };
lb.onclick = e => { if (e.target === lb) lb.hidden = true; };
lb.querySelector('.nx').onclick = e => { e.stopPropagation(); ix = (ix + 1) % cur.length; show(); };
lb.querySelector('.pv').onclick = e => { e.stopPropagation(); ix = (ix - 1 + cur.length) % cur.length; show(); };
document.addEventListener('keydown', e => {
  if (lb.hidden) return;
  if (e.key === 'Escape') lb.hidden = true;
  if (e.key === 'ArrowRight') lb.querySelector('.nx').click();
  if (e.key === 'ArrowLeft') lb.querySelector('.pv').click();
});

// Sprache: in der Editor-Vorschau vorgegeben, sonst die gemerkte, sonst die des Browsers
const vorgabe = document.documentElement.dataset.sprache;
let gemerkt = null;
try { gemerkt = localStorage.getItem('l'); } catch (e) { /* kein Speicher, kein Problem */ }
const nl = (navigator.language || '').slice(0, 2);
sprache = vorgabe || gemerkt || (['hr', 'bs', 'sr'].includes(nl) ? 'hr' : nl === 'de' ? 'de' : nl ? 'en' : 'de');
if (!vorgabe) { try { localStorage.setItem('l', sprache); } catch (e) { /* siehe oben */ } }
alle('.langs button').forEach(b => { b.onclick = () => { setL(b.dataset.l); if (!vorgabe) { try { localStorage.setItem('l', b.dataset.l); } catch (e) { /* siehe oben */ } } }; });
angeboteStarten();
