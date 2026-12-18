(()=>{
const q=(x)=>document.querySelector(x);const countdown=q('#birthday-countdown'), greeting=q('#birthday-greeting');
function tick(){const now=Date.now(), left=birthdayStart-now;if(countdown.hidden!==(left<=0))countdown.hidden=left<=0;const action = 'Abrir mi carta';
if (q('#cover-action').textContent !== action) q('#cover-action').textContent = action;
q('.envelope').setAttribute('aria-label', action);
q('#cover').classList.toggle('birthday-seal', now >= birthdayStart && now < birthdayEnd);
const hideGreeting=now<birthdayStart||now>=birthdayEnd;if(greeting.hidden!==hideGreeting)greeting.hidden=hideGreeting;if(left>0){const seconds=Math.floor(left/1000);const values=[Math.floor(seconds/86400),Math.floor(seconds%86400/3600),Math.floor(seconds%3600/60),seconds%60];['days','hours','minutes','seconds'].forEach((key,i)=>{const el=q('#cd-'+key),v=String(values[i]).padStart(2,'0');if(el.textContent!==v)el.textContent=v;});}}
const clockCover=q('#cover');
let clockTimer;
function syncClock(){
  clearInterval(clockTimer);
  if(document.hidden || clockCover.hidden)return;
  tick();
  clockTimer=setInterval(tick,1000);
}
new MutationObserver(syncClock).observe(clockCover,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('visibilitychange',syncClock);
syncClock();
const pdf=q('#pdf-dialog');pdf.querySelector('.dialog-close').addEventListener('click',()=>pdf.close());pdf.addEventListener('click',e=>{if(e.target===pdf)pdf.close();});
pdf.close?.();q('#read-letter').addEventListener('click',()=>{pdf.showModal();q('#letter-pages').scrollTop=0;});q('#pdf-download').addEventListener('click',()=>q('#download-letter').click());
q('#read-letter').addEventListener('click', () => {
  const preload = document.createElement('link');
  preload.rel = 'prefetch';
  preload.href = q('#download-letter').href;
  document.head.append(preload);
}, {once:true});
const secretAnswer = q('#secret-answer');
const secretSlots = [...document.querySelectorAll('#riddle-slots span')];
const secretFeedback = q('#secret-feedback');
const locked = Array(secretSlots.length).fill('');
let current = 0;
q('#riddle-slots').addEventListener('click', () => secretAnswer.focus());
const letterPreview = q('#riddle-letter-preview');
const passageButton = q('#riddle-show-paragraph');
const passageMarker = q('#riddle-paragraph-marker');for(const item of document.querySelectorAll('.riddle-clue')){const btn=item.querySelector('.riddle-clue-hint'),help=item.querySelector('.riddle-clue-help'),idx=Number(item.dataset.clue);if(btn&&help)btn.addEventListener('click',()=>{const info=window.adriPistasAcceso?.pistaDe?.(idx);if(!info)return;const opening=help.hidden;help.textContent=info.ayuda;help.hidden=!opening;btn.setAttribute('aria-expanded',String(opening));btn.textContent=opening?'Ocultar':'Pista';if(opening)showPassageHint(info.pasaje);});}

const clues = [...document.querySelectorAll('.riddle-clue')];
const navigation = document.createElement('nav');
navigation.className = 'clue-tabs';
navigation.setAttribute('aria-label', 'Pistas de la llave');
clues[0].before(navigation);
const deck = document.createElement('div');
deck.className = 'clue-deck';
navigation.after(deck);
deck.append(...clues);
const paragraphs = [3, 3, 8, 9, 4, 4];
const passage = document.createElement('details');
const label = document.createElement('summary');
label.textContent = 'Ver párrafo';
const excerpt = document.createElement('p');
passage.append(label, excerpt);
deck.append(passage);
function updateExcerpt() {
  if (passage.open && current >= 0) {
    excerpt.textContent = window.adriCartaContenido[0][paragraphs[current]].texto;
  }
}
passage.addEventListener('toggle', updateExcerpt);
function selectClue(selected) {
  current = selected;
  secretAnswer.value = '';
  secretAnswer.hidden = selected < 0;
  secretAnswer.disabled = selected < 0;
  q('#riddle-answer-label').textContent = selected < 0 ? 'Llave completada' : 'Letra de la pista ' + (selected + 1);
  q('#riddle-submit').hidden = selected >= 0;
  navigation.hidden = selected < 0;
  deck.hidden = selected < 0;
  if (selected < 0) passage.open = false;
  updateExcerpt();
  showPassageHint(null);
  clues.forEach((card, i) => {
    const slot = secretSlots[i];
    if (slot.textContent !== locked[i]) {
      slot.replaceChildren();
      if (locked[i]) {
        const ink = document.createElement('b');
        ink.textContent = locked[i];
        slot.append(ink);
      }
    }
    slot.classList.toggle('is-filled', Boolean(locked[i]));
    slot.classList.toggle('is-current', i === selected);
    navigation.children[i].hidden = Boolean(locked[i]);
    card.hidden = i !== selected;
    navigation.children[i].setAttribute('aria-pressed', String(i === selected));
  });
}
clues.forEach((card, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = i + 1;
  button.setAttribute('aria-label', 'Pista ' + (i + 1));
  button.onclick = () => { selectClue(i); secretFeedback.textContent = ''; };
  navigation.append(button);
});
selectClue(0);
function checkLetters(event) {
  if (event.isComposing || current < 0) return;
  const letters = Array.from(secretAnswer.value.trim());
  secretAnswer.value = '';
  for (const letter of letters) {
    if (!window.adriPistasAcceso.letraCorrecta(current, letter)) {
      secretFeedback.textContent = 'Prueba otra letra para la pista ' + (current + 1) + '.';
      break;
    }
    const solved = current;
    locked[solved] = letter.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    let next = locked.findIndex((value, i) => i > solved && !value);
    if (next < 0) next = locked.indexOf('');
    selectClue(next);
    if (next < 0) {
      q('#cover').classList.add('key-complete');
      secretFeedback.textContent = 'Has formado la llave ' + locked.join('') + '.';
      if(window.adriSongs?.deferred()){
        secretFeedback.textContent+=' Ahorro de datos activo. Preparar las canciones puede consumir unos 39 MB.';
        submit.textContent='Cargar y abrir el sobre';
        skipData.hidden=false;
      }
      q('#riddle-submit').focus();
      break;
    }
    secretFeedback.textContent = locked[solved] + ' fijada. Ahora, pista ' + (next + 1) + '.';
  }
}
secretAnswer.addEventListener('input', checkLetters);
secretAnswer.addEventListener('compositionend', checkLetters);

function showPassageHint(passage) {
  passageButton.hidden = !passage;
  passageMarker.hidden = true;
  passageMarker.dataset.passage = passage || '';
}

passageButton.addEventListener('click', () => {
  letterPreview.open = true;
  passageMarker.hidden = false;
  passageMarker.focus({ preventScroll: true });
  passageMarker.scrollIntoView({
    block: 'center',
    behavior: 'smooth'
  });
});

const riddle=q('#entry-riddle'), submit=q('#riddle-submit');
const normalLabel=submit.textContent;
const skipData=document.createElement('button');
skipData.type='button';
skipData.className='btn outline';
skipData.textContent='Abrir sin descargar';
skipData.hidden=true;
submit.after(skipData);
skipData.addEventListener('click',()=>{if(current<0&&!waiting)openLetter();});
let waiting=false, allowSkip=false, slowTimer;
function resetWait(){
  clearTimeout(slowTimer);
  if(waiting)secretFeedback.textContent='';
  waiting=false;
  allowSkip=false;
  submit.disabled=false;
  submit.textContent=normalLabel;
}
function updateWait(){
  if(!waiting || !riddle.open || document.hidden)return;
  const {ready,total,pending}=window.adriSongs.status();
  if(ready===total){openLetter();return;}
  if(!pending)allowSkip=true;
  secretFeedback.textContent=pending
    ? 'Preparando las canciones… '+ready+' de '+total
    : 'Se han cargado '+ready+' de '+total+'. Las demás se intentarán cargar al reproducirlas.';
  submit.disabled=!allowSkip;
  submit.textContent=allowSkip?'Abrir sin esperar':'Preparando…';
}
document.addEventListener('adri-song-progress',updateWait);
document.addEventListener('visibilitychange',updateWait);
riddle.addEventListener('close',()=>{if(waiting)resetWait();});
q('#secret-form').addEventListener('submit', event => {
  event.preventDefault();
  if(current>=0 || (waiting&&!allowSkip))return;
  if(!window.adriSongs || allowSkip || window.adriSongs.status().ready===window.adriSongs.status().total){
    openLetter();
    return;
  }
  skipData.hidden=true;
  waiting=true;
  slowTimer=setTimeout(()=>{allowSkip=true;updateWait();},15000);
  window.adriSongs.request();
  updateWait();
});
function openLetter(){
  resetWait();
  skipData.hidden=true;
  riddleUnlocked = true;
  document.dispatchEvent(new Event('adri-entry-riddle-solved'));
  q('#entry-riddle').close();
  locked.fill('');
  letterPreview.open = false;
  showPassageHint(null);document.querySelectorAll('.riddle-clue').forEach(item=>{const btn=item.querySelector('.riddle-clue-hint'),help=item.querySelector('.riddle-clue-help');if(help)help.hidden=true;if(btn){btn.setAttribute('aria-expanded','false');btn.textContent='Pista';}});
  secretAnswer.value = '';
  secretFeedback.textContent = '';
  selectClue(0);
  q('#discover').click();
}
q('#riddle-cancel').addEventListener('click', () => q('#entry-riddle').close());

})();
