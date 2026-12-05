function setL(l){document.documentElement.lang=l;document.querySelectorAll('[data-lang]').forEach(e=>e.hidden=e.dataset.lang!==l);document.querySelectorAll('.langs button').forEach(b=>b.classList.toggle('on',b.dataset.l===l));try{localStorage.setItem('l',l)}catch(e){}}
document.querySelectorAll('.langs button').forEach(b=>b.onclick=()=>setL(b.dataset.l));
let st=null;try{st=localStorage.getItem('l')}catch(e){}
const nl=(navigator.language||'').slice(0,2);setL(st||(['hr','bs','sr'].includes(nl)?'hr':nl==='de'?'de':nl?'en':'de'));
