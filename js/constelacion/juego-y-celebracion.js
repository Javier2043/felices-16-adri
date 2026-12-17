(()=>{'use strict';const $=id=>document.getElementById(id),root=$('constellation'),sky=$('cg-sky'),panel=$('cg-panel'),form=$('cg-form'),input=$('cg-answer'),extra=$('cg-extra'),feedback=$('cg-feedback'),hintBtn=$('cg-hint'),hintText=$('cg-hint-text'),nextBtn=$('cg-next');const norm=x=>x.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');const coords=[[160,234],[49,128],[72,24],[160,71],[248,24],[271,128]],letters=['A','N','H','E','L','O'],titles=['Un lenguaje sin palabras','El cielo partido','Palabras en desorden','Una pregunta personal','Lo que nos une','La última luz'];
function hasWords(value,required){const words=value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z0-9]+/g)||[];return required.every(w=>words.includes(w));}
function isCorrectAnswer(riddle,value){return riddle.requiredWords?riddle.requiredWords.some(words => hasWords(value, words)):riddle.a.some(a=>norm(a)===norm(value));}
const tracks=Array.from(document.querySelectorAll('#playlist .track'));const files={'66IRBm1bKJY':'assets/audio/canciones/se-de-ti.m4a','RDul2PPB2LE':'assets/audio/canciones/especial-bb.mp3','gavOTxXGUJw':'assets/audio/canciones/contigo.m4a','jqDEKHwpOJ0':'assets/audio/canciones/que-bonito-es-querer.mp3','XH9jnG1Ylwc':'assets/audio/canciones/el-principio-de-algo.m4a'};
const questions=[
  {q:'No se puede ver ni tocar, pero acompaña cada página de esta carta; a veces basta escuchar una sola nota para sentir más cerca a alguien. ¿Qué soy?',a:['musica','la musica','cancion','una cancion','la cancion'],h:'Suena de fondo en esta página y da vida a las nueve tarjetas de la carta.'},
  {q:'Intercambia dos piezas pulsándolas para ordenar el cielo del 1 al 9. Cuando estén ordenadas, se revelará la segunda letra.',a:[],h:'Lee las filas de izquierda a derecha, de arriba abajo.'},
  {q:'Coloca las palabras en orden para construir un deseo.',a:['que nunca te falten motivos para sonreir'],h:'Empieza por «Que».'},
  {q:'¿Como tienes el Miembro viril?',a:['recta y bonita'],requiredWords:[['recta','bonita'],['recto','bonito']],h:'tu eres tonto? como no vas a saber como tienes la polla? Espabila tt.'},
  {q:'No tengo precio, no se me puede envolver y no ocupo sitio en ningún armario. Me construyen las risas, la confianza y cada paseo sin rumbo. ¿Qué soy?',a:['amistad','la amistad','nuestra amistad'],h:'Es el vínculo entre dos personas que se quieren y se cuidan bien, y aparece en una de las canciones de la carta.'},
  {q:'No soy un objeto ni se puede envolver. Puedo nacer de una mirada o de un abrazo y acompañarte mucho tiempo. ¿Qué palabra me describe?',a:['recuerdo','recuerdos'],h:'Es también el nombre de esta constelación.'}
];

const cursi = $('apartado-cursi');
const cursiToggle = cursi?.querySelector('.cursi-toggle');
if (cursi && cursiToggle) {
  const cursiBody = document.createElement('div');
  cursiBody.className = 'cursi-fold-content';
  const cursiItems = [...cursi.children].filter(el => el !== cursiToggle);
  cursiToggle.after(cursiBody);
  cursiBody.append(...cursiItems);
  let cursiMotion = null;
  let cursiTarget = cursi.open;
  const settleCursi = open => {
    cursiMotion?.cancel();
    cursiMotion = null;
    cursi.open = open;
    cursiTarget = open;
    cursiBody.style.removeProperty('height');
    cursi.classList.remove('cursi-folding-active');
  };
  cursiToggle.addEventListener('click', event => {
    if (!cursiBody.animate) {
      if (cursiMotion) settleCursi(cursiTarget);
      return;
    }
    event.preventDefault();
    const opening = cursiMotion ? !cursiTarget : !cursi.open;
    const from = cursi.open ? cursiBody.getBoundingClientRect().height : 0;
    cursiMotion?.cancel();
    cursiTarget = opening;
    cursi.classList.add('cursi-folding-active');
    let to = 0;
    if (opening) {
      cursi.open = true;
      cursiBody.style.removeProperty('height');
      to = cursiBody.getBoundingClientRect().height;
    }
    const distance = Math.abs(to - from);
    if (distance < 1) {
      settleCursi(opening);
      return;
    }
    cursiBody.style.height = from + 'px';
    const anim = cursiBody.animate(
      [{ height: from + 'px' }, { height: to + 'px' }],
      { duration: Math.min(360, 170 + distance * 0.14), easing: 'cubic-bezier(.35,.05,.22,1)', fill: 'forwards' }
    );
    cursiMotion = anim;
    anim.onfinish = () => { if (cursiMotion === anim) settleCursi(opening); };
  });
}
const keyForm = $('cursi-key-form');
const keyAnswer = $('cursi-key-answer');
const keyFeedback = $('cursi-key-feedback');
const keySuccess = $('cursi-key-success');const keyHintBtn = $('cursi-key-hint');const cursiClue = $('cursi-clue');cursi?.querySelector('.cursi-close')?.addEventListener('click', () => { if (cursi.open) cursiToggle?.click(); });keyHintBtn?.addEventListener('click', () => { cursi?.querySelector('.cursi-poem')?.classList.add('acrostic-hint'); if (cursiClue) cursiClue.hidden = false; keyHintBtn.hidden = true; });
const progressKey = 'adri-constelacion-progreso';
const wordBank = ['sonreír','Que','motivos','nunca','para','falten','te'];
const drafts = {};
function saveProgress() {
  if (current >= 0 && !panel.hidden && nextBtn.hidden) {
    drafts[current] = {
      question: currentRiddle().q,
      answer: input.value, hintsUsed, hint: hintText.textContent,
      resultVisible: hintBtn.hidden, feedback: feedback.textContent,
      wordOrder: current === 2 ? [...wordOrder] : undefined,
      tiles: current === 1 ? [...tiles] : undefined,
      selected: current === 1 ? selected : undefined
    };
  }
  try {
    localStorage.setItem(progressKey, JSON.stringify({
      current, drafts,
      keySolved: !root.hidden,
      solved: [...solved],
      firstRiddleOfLastStarSolved,
      completed: root.classList.contains('complete')
    }));
  } catch {}
}
let keyAttempts = 0;

keyForm.addEventListener('submit', event => {
  event.preventDefault();
  const result = window.adriPistasAcceso.comprobar(keyAnswer.value, 1, ++keyAttempts);

  if (!result.correcta) {
    keyFeedback.textContent = result.pista;
    return;
  }

  cursi.querySelector('.cursi-poem')?.classList.add('acrostic-solved');
  keyForm.hidden = true;
  keySuccess.hidden = false;
  root.hidden = false;
  saveProgress();
  keySuccess.focus();
});

cursi.addEventListener('toggle', () => {
  if (cursi.open) return;
  stopClip();
  if (partyActive) partyAudio?.pause();
  partyUnlock();
});

const lastStar=questions.length-1;
const finalRiddle={
  title:'Un gesto sin palabras',
  q:'Aparezco en tu cara sin hacer ruido. A veces alguien me regala una y yo le devuelvo otra, sin que nadie diga una palabra. ¿Qué soy?',
  a:['sonrisa','una sonrisa','la sonrisa'],
  h:'Se dibuja en los labios cuando algo te alegra.'
};
let firstRiddleOfLastStarSolved=false;
function currentRiddle(){
  return current===lastStar&&firstRiddleOfLastStarSolved?finalRiddle:questions[current];
}

let hintsUsed = 0;
const solutions = ['música', '1 · 2 · 3 / 4 · 5 · 6 / 7 · 8 · 9', 'Que nunca te falten motivos para sonreír',
  'recta y bonita', 'amistad', 'recuerdo'];

function solution() {
  return currentRiddle() === finalRiddle ? 'sonrisa' : solutions[current];
}

function spellingHint(guess, word, level) {
  const expected = norm(word);
  let i = 0;
  while (i < guess.length && guess[i] === expected[i]) i++;
  if (i === guess.length && i === expected.length) return '';
  const position = 'la posición ' + (i + 1);
  if (guess.length === expected.length && guess[i] === expected[i + 1] &&
      guess[i + 1] === expected[i] && guess.slice(i + 2) === expected.slice(i + 2)) {
    return level === 1 ? 'Revisa el orden de las letras ' + (i + 1) + ' y ' + (i + 2) + '.'
      : 'Intercambia «' + guess.slice(i, i + 2) + '» para que diga «' + word.slice(i, i + 2) + '».';
  }
  if (guess.slice(i) === expected.slice(i + 1) && guess.length + 1 === expected.length)
    return 'Falta una letra en ' + position + (level > 1 ? ': «' + word[i] + '».' : '.');
  if (guess.slice(i + 1) === expected.slice(i) && guess.length === expected.length + 1)
    return 'Hay una letra de más en ' + position + (level > 1 ? ': quita «' + guess[i] + '».' : '.');
  if (guess.length === expected.length && guess.slice(i + 1) === expected.slice(i + 1))
    return 'Solo tienes que cambiar la letra de ' + position + (level > 1 ? ' por «' + word[i] + '».' : '.');
  return '';
}

function tailoredHint(level) {
  const target = solution();
  if (current === 2) {
    const expected = target.split(' ');
    const wrong = wordOrder.findIndex((w, i) => norm(w) !== norm(expected[i]));
    const i = wrong < 0 ? wordOrder.length : wrong;
    if (i === expected.length) return 'El deseo ya está completo. Pulsa «Comprobar orden».';
    const action = wrong < 0 ? 'Busca la palabra ' + (i + 1) + '.'
      : 'Usa «Borrar última» hasta quitar «' + wordOrder[i] + '» de la posición ' + (i + 1) + '.';
    if (level === 1) return action + (i ? ' Conserva las palabras anteriores.' : ' Piensa en cómo empieza un deseo.');
    if (level === 2) return action + ' Ahí va una palabra que empieza por «' + expected[i][0] + '».';
    return action + ' Coloca «' + expected.slice(i, i + 2).join(' ') + '».';
  }
  if (current === 1) {
    const i = tiles.findIndex((v, k) => v !== k + 1);
    const other = tiles.indexOf(i + 1);
    const place = k => 'fila ' + (Math.floor(k / 3) + 1) + ', columna ' + (k % 3 + 1);
    if (level === 1) return 'Busca la primera pieza fuera de orden en la ' + place(i) + '.';
    if (level === 2) return 'En lugar del ' + tiles[i] + ' va el ' + (i + 1) + '. Búscalo en la ' + place(other) + '.';
    if (selected === i || selected === other) return 'Ya tienes una pieza seleccionada. Pulsa el ' + tiles[selected === i ? other : i] + ' para completar el intercambio.';
    return (selected < 0 ? '' : 'Pulsa otra vez tu pieza para soltarla. ') + 'Intercambia el ' + tiles[i] + ' con el ' + (i + 1) + '.';
  }
  const answer = norm(input.value);
  const riddle = currentRiddle();
  if (isCorrectAnswer(riddle, input.value)) return '¡Lo tienes! Pulsa «Comprobar».';
  if (current === 3) return riddle.h;
  const guess = norm(input.value.trim().replace(/^(la|el|un|una|nuestra)\s+/i, ''));
  for (const candidate of new Set([target, ...riddle.a.filter(a => !a.includes(' '))])) {
    const hint = spellingHint(guess, candidate, level);
    if (hint) return hint;
  }
  function prefix(word) {
    const normalized = norm(word);
    let i = 0;
    while (i < normalized.length && normalized[i] === guess[i]) i++;
    return i;
  }
  const word = current === 0 && prefix('canción') > prefix(target) ? 'canción' : target;
  const n = prefix(word);
  if (n === word.length) return 'Ya has escrito «' + word + '». Prueba con esa palabra sola.';
  if (level === 1) {
    if (target === 'amistad' && ['amigo','amiga','confianza','amor','carino'].includes(guess)) return 'Piensa en el nombre del vínculo entre dos amigos.';
    if (target === 'música' && ['nota','notas','melodia','sonido','voz'].includes(guess)) return '¿Qué forman esas notas o sonidos cuando los escuchas juntos?';
    if (target === 'recuerdo' && ['foto','fotografia','memoria'].includes(guess)) return 'La foto te ayuda a traerlo a la memoria. ¿Qué guardas de aquel momento?';
    if (target === 'sonrisa' && ['risa','carcajada','reir'].includes(guess)) return 'Ese gesto también se puede hacer en silencio, solo con los labios.';
    return n ? 'Vas bien hasta «' + word.slice(0,n) + '». Revisa lo que viene después.' : riddle.h;
  }
  if (level === 2) return (n ? 'Después de «' + word.slice(0,n) + '» va ' : 'Empieza por ') + '«' + word[n] + '». Busca una palabra de ' + word.length + ' letras.';
  const shown = Math.min(word.length - 1, Math.max(n + 2, word.length - 3));
  return 'Completa la palabra: ' + word.slice(0,shown) + '… Termina en «' + word.slice(-1) + '».';
}

function revealHint() {
  if (current < 0 || hintBtn.hidden) return;
  if (hintsUsed === 3) {
    hintText.textContent = 'Resultado: ' + solution() + '.';
    hintBtn.hidden = true;
  } else {
    hintsUsed++;
    hintText.textContent = tailoredHint(hintsUsed);
    hintBtn.textContent = hintsUsed === 3 ? 'Ver resultado' : 'Otra pista';
  }
  hintText.hidden = false;
  hintText.classList.remove('hint-pop','hint-shake');
  void hintText.offsetWidth;
  hintText.classList.add('hint-pop','hint-shake');
  saveProgress();
  scrollPanelIntoView('center',40);
}
let solved=new Set(),current=-1,wordOrder=[],tiles=[],selected=-1,typing=0;let clip=null,clipTimer=0;const buttons=[];const ns='http://www.w3.org/2000/svg';const depthStars=$('cg-depth-stars');if(depthStars){const pts=[[26,28,1.2,0],[58,54,.85,.7],[96,19,1.05,1.4],[138,34,.8,2.1],[184,22,1.15,.4],[228,48,.85,1.8],[278,30,1.25,1.1],[298,74,.9,2.6],[22,88,.95,1.5],[38,168,1.1,.3],[28,214,.85,2.2],[78,224,1.2,.9],[124,238,.8,1.7],[204,236,.95,.6],[252,218,1.25,2.4],[294,186,.9,1.2],[288,128,.8,2.8],[120,122,.75,1.3],[202,126,.85,.8],[160,152,1.1,2.0],[108,82,.75,2.5],[214,84,.8,.5],[160,18,.95,1.6],[66,184,.75,2.9]];pts.forEach(([x,y,r,d])=>{const s=document.createElementNS(ns,'circle');s.setAttribute('cx',x);s.setAttribute('cy',y);s.setAttribute('r',r);s.setAttribute('class','cg-depth-star');s.style.animationDelay=-d+'s';depthStars.append(s);});}for(let i=0;i<64;i++){const c=document.createElementNS(ns,'circle');c.setAttribute('cx',(i*137.51)%320);c.setAttribute('cy',(i*43.73)%260);c.setAttribute('r',i%5===0?1.35:.65);c.setAttribute('fill','#f5e1d8');c.setAttribute('opacity',i%5===0?.65:.3);if(i%5===0){c.setAttribute('class','cg-spark');c.style.animationDelay=(i%7)*-.5+'s';}$('cg-dust').append(c);}coords.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='cg-star';b.style.left=p[0]/320*100+'%';b.style.top=p[1]/260*100+'%';b.textContent='✦';b.setAttribute('aria-label','Estrella '+(i+1));b.setAttribute('aria-pressed','false');b.onclick=()=>open(i);sky.append(b);buttons.push(b);});function scrollPanelIntoView(block='center',delay=90){setTimeout(()=>panel?.scrollIntoView({block,behavior:'smooth'}),delay);}function keepButtonsVisible(){scrollPanelIntoView('center',140);}function syncKeyboard(){if(!window.visualViewport)return;const diff=Math.max(0,window.innerHeight-window.visualViewport.height);root.classList.toggle('cg-keyboard-open',diff>140);panel.style.scrollMarginBottom=(diff?diff+90:120)+'px';if(diff>140&&document.activeElement===input)keepButtonsVisible();}input.addEventListener('focus',keepButtonsVisible);window.visualViewport?.addEventListener('resize',syncKeyboard);window.addEventListener('resize',syncKeyboard);window.addEventListener('orientationchange',syncKeyboard);const party=$('cg-party'),surprise=$('cg-surprise'),partyBtn=$('cg-surprise-button'),partyControl=$('cg-music'),progress=$('cg-party-progress'),status=$('cg-party-status'),fileLabel=$('cg-file-label'),fileInput=$('cg-file');
const PARTY_START=150, partyEnvelope=[52,89,52,33,2,55,61,18,2,3,37,88,17,27,14,11,27,14,21,22,23,18,24,18,16,16,25,6,31,59,54,22,26,24,10,15,12,21,16,54,35,5,18,21,17,26,19,10,0,39,55,43,18,11,52,24,5,0,0,0,9,68,66,61,44,66,29,19,12,6,7,3,0,49,87,77,45,24,6,0,0,17,100,55,57,29,9,0,0,0,59,59,41,36,42,47,7,4,24,22,7,0,28,85,63,38,35,46,38,22,12,0,0,0,0,75,99,68,47,20,0,0,0,65,79,64,35,16,13,15,7,14,58,49,35,29,29,14,4,0,56,63,40,25,22,13,8,6,40,57,49,42,36,0,0,0,2,57,37,62,36,63,11,0,0,59,60,58,49,27,0,0,0,31,91,54,49,33,18,12,5,19,42,30,31,1,69,40,24,0,0,0,0,0,60,73,69,21,7,60,30,23,11,46,37,2,16,67,26,0,0,55,56,41,28,46,34,0,0,12,55,43,22,29,32,19,23,24,46,37,38,36,43,40,35,8,23,29,15,11,29,35,30,23,0,0,0,0,36,93,83,49,30,9,0,0,0,63,18,6,0,42,52,66,48,74,49,0,0,17,64,8,0,4,52,26,12,43,57,38,22,0,29,39,26,8,34,41,42,40,51,49,46,39,11,0,0,0,17,42,48,48,28,2,0,0,4,84,77,53,29,24,10,0,0,40,28,37,11,59,53,25,10,0,0,0,0,45,72,99,67,30,73,16,0,0,47,52,5,0,56,99,16,0,18,40,0,0,58,65,26,22,25,31,26,27,28,31,35,29,30,34,39,42,6,53,31,0,0,7,67,50,34,63,50,0,0,0,67,56,37,16,4,96,62,45,0,0,0,0,38,64,65,54,33,40,36,36,0,55,31,4,0,44,52,34,44,53,13,0,4,46,71,49,9,38,33,4,0,19,42,44,51,61,56,48,59,0,2,0,0,0,41,53,44,30,5,0,0,0,98,76,52,42,24,21,15,9,21,28,32,11,21,62,28,0,0,0,0,0,1,95,100,84,44,43,38,0,0,19,17,0,0,38,77,63,66,5,48,30,21,0,41,17,0,0,55,56,44,26,0,17,8,9,53,28,92,66,49,30,15,1,0,9,3,0,16,79,82,100,39,13,12,0,0,0,0,0,0,100,100,36,0,0,0,0,0,45,83,99,89,44,46,13,0,0,16,25,19,8,62,83,67,27,11,41,33,25,19,0,0,0,32,93,66,38,1,1,0,0,2,61,79,86,45,47,38,15,0,0,0,0,0,57,99,64,69,12,24,6,5,10,36,28,12,13,68,59,28,7,0,0,0,0,60,68,94,57,35,36,18,0,2,27,15,0,6,76,73,86,29,24,35,0,0,8,39,18,0,59,60,39,17,11,11,5,8,28,47,85,83,37,30,22,0,0,16,14,2,0,53,88,78,35,18,41,25,0,0,21,24,21,37,67,43,22,6,9,9,6,2,60,74,70,36,34,28,7,0,2,18,27,12,42,71,53,52,4,33,23,24,6,11,19,28,14,61,51,18,4,12,2,0,3,53,64,89,55,46,26,26,1,0,2,0,0,9,85,60,63,19,30,31,22,18,28,28,29,0,38,46,50,27,24,15,6,0,4,71,62,48,28,34,11,3,4,42,64,55,35,25,18,4,0,15,76,39,51,22,26,4,5,17,54,67,62,28,11,0,0,0,38,61,62,39,27,25,9,11,27,62,55,43,26,10,0,0,5,65,44,54,22,24,15,23,22,46,46,40,37,17,9,2,14,25,64,43,53,19,12,9,10,15,40,62,67,22,23,3,0,0,39,57,52,35,21,22,24,24,18,46,43,46,29,20,9,12,20,47,31,33,19,32,25,19,51,18,42,43,48,13,0,0,0,43,61,89,58,73,35,5,0,0,28,67,31,6,9,17,28,18,29,60,57,51,39,38,11,15,33,9,0,0,33,71,60,65,9,21,19,11,14,32,30,16,5,58,53,11,0,27,21,21,6,29,48,62,46,34,46,25,0,7,40,8,0,7,68,49,66,29,34,35,8,1,28,33,15,7,50,43,23,19,20,13,22,24,23,35,57,54,17,34,32,11,7,41,19,7,4,37,74,55,27,22,35,25,4,23,32,9,0,27,64,26,9,8,37,32,10,3,36,62,68,26,43,37,13,2,19,19,4,0,39,67,48,47,2,27,26,18,34,46,21,7,10,41,20,11,2,19,59,45,32,37,26,52,47,36,24,5,0,18,25,0,0,11,72,67,75,21,15,16,6,6,38,31,42,23,47,55,17,0,10,23,0,3,29,53,57,73,18,45,19,0,5,39,30,6,11,45,57,51,29,29,23,18,17,50,31,8,0,16,50,31,35,28,16,16,5,0,41,74,65,35,36,25,0,0,47,26,12,0,33,62,47,47,10,31,30,26,21,29,16,5,0,48,52,37,19,31,18,9,6,39,37,66,56,38,37,12,0,16,34,9,7,1,46,25,25,20,55,61,66,40,27,0,0,0,29,49,77,62,37,15,2,5,13,39,68,76,36,32,17,0,0,38,7,0,0,49,80,63,44,15,21,20,10,33,37,17,8,29,66,25,12,0,9,30,23,19,46,65,60,25,35,38,0,0,37,34,0,0,30,62,47,54,16,43,12,16,27,43,32,12,6,45,39,21,17,33,13,15,12,38,45,53,30,29,37,21,2,23,34,21,18,11,59,50,57,13,21,25,10,3,39,40,23,18,52,45,14,0,21,29,18,0,20,52,68,81,26,45,24,0,0,38,35,0,0,30,69,64,47,8,32,25,13,31,38,10,3,38,44,27,4,0,41,45,50,15,34,56,56,26,35,17,0,0,29,19,0,0,30,76,65,60,9,24,14,10,32,47,27,11,18,68,36,6,9,26,9,0,0,50,49,81,58,28,48,0,0,12,37,15,17,17,50,53,59,20,34,41,12,14,24,40,1,0,31,47,31,31,28,21,12,16,25,38,53,55,13,36,27,24,20,48,17,0,0,32,66,61,32,27,44,25,4,19,32,6,0,28,48,33,35,37,24,11,18,13,27,57,74,33,53,27,0,0,30,34,13,0,32,73,46,34,0,23,43,31,42,33,16,0,0,44,27,23,18,28,47,45,20,22,26,58,34,34,22,17,8,22,39,7,0,5,43,36,58,39,40,25,12,22,21,20,27,36,45,31,39,22,11,6,15,27,27,34,39,51,28,37,19,16,22,24,29,21,16,26,68,49,22,11,24,33,27,30,37,17,25,27,41,6,1,1,29,29,12,24,54,64,53,32,38,40,0,0,27,39,0,0,43,62,14,0,42,67,42,0,19,51,7,0,7,42,48,32,25,35,52,46,42,21,33,5,0,8,55,23,11,44,54,36,32,2,18,33,11,27,33,30,18,0,27,64,62,20,36,42,18,26,22,24,19,8,21,40,59,57,41,34,12,2,0,38,23,5,0,42,56,44,33,27,40,36,24,2,10,26,35,21,50,38,34,21,17,0,12,13,34,49,68,36,42,26,4,6,33,20,24,15,33,47,43,67,27,34,24,5,13,0,8,16,8,68,44,17,11,26,20,12,0,35,55,71,48,29,38,6,1,16,45,26,0,3,58,43,54,25,46,37,11,0,23,20,7,5,45,60,30,21,25,22,17,18,23,39,50,54,22,38,22,4,3,45,35,21,1,29,57,47,17,35,42,21,8,23,37,26,0,25,39,20,14,35,28,23,26,12,36,48,61,39,42,22,10,2,23,26,13,0,44,49,40,46,10,36,30,24,11,26,24,27,13,42,41,26,32,24,1,16,16,40,42,65,38,21,23,12,21,24,34,22,15,21,44,45,63,35,27,35,11,8,0,8,1,11,59,67,31,5,16,19,7,2,31,49,67,62,34,41,26,0,0,41,27,3,1,43,64,53,31,33,47,31,0,3,26,19,0,20,63,42,24,23,30,24,22,7,47,50,40,51,16,6,27,27,32,28,29,33,23,26,28,29,25,23,15,22,24,19,20,26,29,23,22,22,16,11,1,3,0,50,60,88,67,44,33,16,0,0,6,7,9,23,78,60,64,29,39,36,4,0,8,21,11,2,48,65,35,12,0,18,22,14,28,32,91,89,44,45,21,0,0,0,0,0,0,74,100,94,67,15,34,4,0,6,0,0,1,82,100,77,12,0,0,0,0,0,100,86,100,78,53,38,3,0,0,6,1,0,49,89,69,70,28,19,32,20,8,0,0,6,45,86,54,20,0,1,0,0,0,78,100,69,77,2,26,14,2,19,21,5,0,26,52,33,25,10,36,31,21,3,51,34,17,8,66,59,39,15,0,0,0,0,12,64,84,73,32,50,24,4,2,18,7,0,0,61,80,69,32,27,32,20,0,11,27,18,10,27,62,34,32,2,7,14,19,0,42,63,78,46,49,37,22,0,5,8,0,0,34,90,78,69,12,24,37,17,16,0,0,0,48,64,55,32,18,15,8,10,0,37,40,81,61,45,47,27,0,0,11,5,0,0,92,82,75,21,12,27,21,10,13,19,17,10,52,47,28,18,13,18,16,19,26,47,65,62,43,44,34,16,9,3,0,0,0,63,100,67,31,17,35,26,22,27,32,30,13,34,51,37,28,14,25,0,0,0,47,84,44,36,36,18,12,11,23,62,53,48,24,14,5,0,4,51,53,59,26,25,21,12,12,34,65,56,22,16,0,0,0,29,72,54,51,23,24,15,11,22,55,58,54,24,25,0,0,0,52,60,60,35,24,15,12,14,35,54,42,44,16,14,0,3,18,55,47,57,26,21,15,6,15,33,56,60,41,31,14,0,0,9,50,46,40,28,23,29,15,25,39,46,48,31,36,6,9,5,39,38,30,24,31,29,21,47,26,25,48,47,27,0,0,0,30,39,63,55,53,53,19,0,0,44,62,46,17,8,3,28,15,27,34,61,56,39,44,14,14,26,22,0,0,10,63,60,70,34,14,25,15,10,22,29,22,3,44,61,25,7,5,34,17,18,15,34,59,62,31,46,41,0,0,37,23,0,0,43,77,54,47,25,40,12,1,25,34,16,6,32,49,34,21,21,13,19,24,12,37,56,54,19,37,35,15,5,37,24,10,0,32,64,48,52,16,37,23,12,10,37,23,0,0,70,42,15,2,28,42,10,5,31,45,71,44,30,39,27,6,11,24,4,0,19,61,52,57,12,17,35,23,19,48,31,7,0,38,31,12,8,10,57,40,47,20,33,48,49,32,35,15,1,0,37,10,0,0,49,84,77,33,11,23,9,4,26,35,34,32,42,55,31,1,0,30,2,0,2,59,62,70,31,41,31,0,3,27,37,12,8,36,53,42,51,29,26,20,13,45,30,17,0,0,55,37,31,30,24,18,6,0,34,49,75,49,45,26,5,0,25,37,13,7,6,60,50,60,17,29,32,20,22,23,22,12,0,33,57,33,22,33,20,11,1,26,41,64,68,39,45,13,0,0,38,18,4,1,24,47,25,18,53,44,67,48,36,9,0,0,8,43,68,72,36,20,10,5,7,35,54,75,48,35,24,2,0,27,17,0,0,43,68,52,64,17,24,19,13,27,41,17,14,8,71,32,16,0,6,20,20,25,46,42,69,40,28,46,3,0,19,43,6,0,3,53,60,54,25,36,27,15,16,40,33,23,1,32,44,29,17,32,13,20,11,26,36,57,49,15,41,26,8,10,36,28,19,9,36,69,51,25,10,27,17,2,23,50,30,17,36,55,24,0,7,32,26,0,0,46,71,76,48,41,30,0,0,25,41,9,0,21,63,55,59,10,24,32,19,23,45,21,0,18,50,31,11,0,17,56,44,29,26,41,58,40,27,23,6,0,22,28,0,0,7,65,62,69,20,22,22,12,21,47,33,12,10,62,41,16,5,31,9,0,0,25,48,78,80,18,47,17,0,0,42,23,17,12,37,64,52,33,24,44,16,17,22,40,10,0,16,45,38,30,22,25,20,12,16,45,47,56,23,28,29,21,21,40,31,2,0,19,62,48,55,17,40,35,5,12,33,19,0,0,55,41,24,41,30,16,16,21,24,32,74,43,49,31,1,0,19,37,17,4,5,65,57,42,6,12,39,33,36,38,26,2,0,36,33,22,23,14,48,44,34,15,24,54,44,31,26,24,10,9,42,10,1,0,37,47,52,41,33,38,11,16,26,22,29,28,36,41,31,30,16,7,9,33,20,38,31,57,31,37,24,9,21,24,19,26,20,19,68,52,30,10,16,28,35,25,37,27,25,18,46,17,4,0,14,30,22,12,52,64,54,41,27,46,12,0,14,42,15,0,23,60,31,1,13,73,59,1,0,59,16,0,0,26,61,35,19,35,51,49,43,28,30,18,0,0,58,21,20,18,64,43,33,7,14,30,20,14,33,39,22,0,15,57,50,45,26,47,21,23,24,16,23,9,17,43,51,57,44,37,17,3,0,31,23,14,0,40,48,34,47,17,44,37,36,2,9,15,33,20,51,42,35,21,23,0,17,8,38,26,68,50,35,42,0,11,19,29,28,14,23,39,47,65,38,34,32,7,5,9,6,11,5,50,52,28,11,22,27,15,2,21,42,77,62,18,44,20,0,0,46,37,6,0,45,56,58,29,36,40,24,0,14,30,8,1,19,70,35,26,20,26,18,21,17,41,55,52,22,36,28,0,7,36,35,30,10,18,59,39,33,25,41,29,5,18,36,30,12,3,43,28,9,34,29,18,29,20,31,32,57,53,41,27,15,8,16,26,17,0,10,56,46,52,17,31,29,30,14,14,27,26,18,35,33,37,31,40,7,10,17,26,26,52,51,23,42,20,22,10,30,32,8,24,26,53,66,46,26,31,14,5,3,5,3,6,39,79,43,12,9,21,6,0,21,58,71,68,22,36,28,0,0,36,24,13,4,39,58,51,47,23,42,31,1,0,25,26,7,0,59,53,31,24,28,25,18,18,33,49,20,62,23,10,24,28,35,28,24,30,32,32,24,22,23,19,21,25,26,26,21,27,28,27,25,21,18,12,10,3,0,23,86,68,66,24,23,11,0,0,51,65,76,27,22,20,0,0,20,89,61,57,29,24,0,0,0,72,75,78,33,22,5,0,0,61,82,84,53,19,5,0,0,14,95,87,70,22,12,0,0,3,85,82,76,35,23,1,0,0,57,90,89,44,21,1,0,0,23,100,56,52,9,20,10,4,19,79,76,63,13,12,0,0,0,64,100,84,54,18,2,0,0,19,88,66,50,29,35,9,0,0,77,67,70,32,28,0,0,0,46,76,71,27,31,19,0,0,23,78,51,53,27,23,15,0,10,65,67,68,13,7,0,0,0,68,82,69,40,21,18,9,0,23,69,59,47,29,25,1,0,0,73,62,66,25,35,17,0,0,44,82,73,43,33,22,0,0,31,80,73,72,35,9,0,0,0,81,85,82,34,12,0,0,0,61,93,82,48,31,5,0,0,23,96,80,68,19,8,0,0,2,84,74,63,7,17,21,4,0,50,93,69,22,17,8,0,0,36,100,75,69,21,8,0,0,0,75,77,69,26,34,3,0,0,57,80,70,50,43,0,0,0,12,84,64,54,24,18,6,0,7,70,64,61,32,23,13,0,3,55,81,68,27,8,0,0,0,26,93,53,54,25,27,16,0,7,54,60,56,25,40,13,0,0,45,73,60,32,21,20,0,0,19,80,63,54,32,17,0,0,6,60,61,78,52,28,6,0,0,36,73,74,46,28,2,0,0,30,66,69,56,34,14,0,0,7,54,49,48,12,27,10,22,31,40,59,65,55,15,27,0,0,12,71,41,0,0,16,25,4,27,62,82,19,0,18,34,14,0,68,35,29,21,29,34,27,33,40,21,34,40,37,46,44,31,21,21,0,0,0,0,0,0,36,100,100,81,66,31,0,0,0,44,51,69,48,35,11,0,0,9,83,71,82,44,34,17,9,17,30,34,39,33,51,50,17,0,0,0,0,0,51,100,58,0,12,62,14,0,0,57,29,39,60,58,50,58,29,21,44,8,0,23,53,0,0,40,42,29,0,24,86,35,0,6,58,24,0,5,56,58,39,41,26,18,23,18,27,30,47,31,32,29,27,19,21,34,18,15,22,40,45,49,26,31,29,17,8,31,27,10,0,42,49,25,15,20,48,19,10,12,32,61,54,17,54,40,3,0,23,14,9,6,67,57,49,13,0,31,38,21,49,45,4,0,23,47,12,13,2,38,47,57,18,32,44,42,23,31,28,11,0,27,20,12,8,34,63,53,49,12,25,22,11,19,37,30,38,29,52,41,3,0,38,14,0,0,49,48,65,51,22,44,0,1,15,48,33,16,24,56,39,38,17,31,31,13,29,59,17,0,0,33,34,34,33,33,41,19,8,12,24,72,58,36,34,26,0,0,54,15,11,0,48,66,47,25,22,34,27,26,27,30,10,0,9,53,41,30,35,19,20,20,21,37,49,57,43,40,22,2,0,30,26,5,3,19,43,18,23,36,51,62,58,40,22,0,0,0,46,60,69,41,31,13,8,4,29,48,62,56,38,25,7,4,18,28,3,0,13,59,48,67,36,16,22,16,24,24,31,15,4,52,55,19,4,2,12,26,26,31,40,69,58,15,47,18,1,0,51,22,0,0,36,69,56,31,22,41,14,15,32,40,27,6,22,47,35,15,29,22,12,17,14,40,63,52,5,40,23,12,2,34,30,28,29,22,57,41,36,12,34,22,12,19,47,30,20,25,56,27,5,0,30,30,1,0,39,54,72,67,38,28,14,0,9,41,20,0,0,47,61,64,27,11,38,20,19,38,29,5,4,48,38,19,2,0,61,42,43,15,34,59,51,16,33,6,0,0,41,23,10,11,35,63,60,28,18,33,25,19,31,34,20,18,43,54,20,4,11,27,1,0,0,53,73,81,36,42,28,0,0,28,31,18,16,32,58,43,52,20,40,27,14,16,35,26,0,0,47,43,31,26,26,19,11,20,44,34,57,36,21,34,20,24,34,38,9,0,0,54,46,58,27,44,40,12,9,24,25,1,0,44,42,27,37,35,25,16,18,14,24,66,66,37,43,16,0,0,39,31,6,0,45,74,50,11,0,34,42,32,39,30,5,0,17,40,26,23,16,42,45,37,15,25,48,44,32,30,26,9,8,36,27,2,0,26,46,34,60,26,41,20,13,27,27,22,21,37,45,24,37,20,10,7,28,21,31,37,43,41,34,29,13,18,29,19,25,20,19,49,54,44,12,16,21,35,22,35,34,20,29,43,28,6,0,4,29,28,6,40,63,51,54,32,47,25,0,5,32,27,0,2,55,48,3,0,72,83,27,0,35,20,7,0,6,52,51,28,39,40,43,48,40,11,23,0,0,48,35,29,23,52,41,33,26,6,15,22,4,47,45,29,0,0,46,50,53,21,40,32,11,25,21,23,22,12,39,38,61,45,35,28,6,2,19,35,13,0,11,50,40,48,27,36,37,40,8,3,13,30,31,40,43,37,28,25,9,5,6,28,33,58,61,29,45,9,12,7,32,31,14,18,30,47,53,43,32,38,11,10,17,14,16,8,33,48,31,17,25,33,17,12,9,44,61,56,22,39,34,8,4,29,41,15,0,29,53,47,46,27,46,32,2,0,24,21,6,5,59,51,26,18,23,26,24,17,39,30,53,31,36,32,9,10,26,39,26,12,9,46,38,47,17,39,41,17,9,31,29,13,1,36,37,18,27,35,25,26,21,21,30,55,61,34,36,16,10,0,28,29,4,0,45,61,46,20,23,37,28,19,12,27,28,18,28,34,44,21,39,16,6,18,13,49,51,58,25,27,14,7,29,25,28,27,18,26,46,46,50,19,30,29,12,18,16,14,19,19,62,42,17,6,16,12,11,5,49,56,60,42,38,32,22,0,17,39,21,0,6,54,51,57,24,56,43,7,0,16,21,7,14,46,52,34,22,24,21,18,14,23,64,26,40,40,28,23,20,28,29,17,23,26,26,25,23,32,34,35,28,21,21,28,26,30,30,31,38,42,39,34,27,16,7,14,18,16,19,31,30,29,28,30,29,20,18,18,21,13,23,38,19,33,24,29,51,42,24,20,20,18,18,21,19,17,26,36,29,14,26,43,34,20,25,22,19,8,3,12,21,41,51,59,54,43,42,19,13,10,0,7,7,9,25,16,34,48,41,8,14,32,27,24,78,81];let partyAudio=null,partyURL='',partyActive=false,partyHold=false,partyTimer=0,partyRaf=0,partySource='assets/audio/canciones/besos.webm',partyFresh=true;
const fx=party.querySelector('.party-fx');for(let i=0;i<30;i++){const el=document.createElement('span');el.className='party-star';el.textContent=i%4?'·':'✦';el.style.cssText=`--x:${(i*37+7)%96}%;--y:${(i*23+4)%95}%;--size:${i%4?12:19}px`;el.style.setProperty('--star-light','.25');fx.append(el);}const partyStars=Array.from(fx.querySelectorAll('.party-star'));for(let i=0;i<44;i++){const el=document.createElement('i');el.className='party-confetti';const a=i*2.39996,r=110+(i*19)%180;el.style.cssText=`--dx:${Math.cos(a)*r}px;--dy:${Math.sin(a)*r+55}px;--rot:${i*41}deg;--delay:${i%8*.035}s;--dur:${1.6+i%5*.25}s;--color:${['#e7bb70','#fff0d6','#bc778a'][i%3]}`;fx.append(el);}
function partyClock(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');}
const partyLyricEl=$('cg-party-lyric');
const partyLyrics=[
  {start:9.2,end:12.2,text:'¿Quién te dijo esa mentira'},
  {start:12.2,end:15.2,text:'que eras fácil de olvidar?'},
  {start:15.6,end:18.4,text:'No hagas caso a tus amigos,'},
  {start:18.4,end:22.2,text:'solo son testigos de la otra mitad.'},
  {start:22.5,end:25.5,text:'Dos besos son demasiado,'},
  {start:25.5,end:29.0,text:'y un beso no bastará.'},
  {start:29.3,end:32.2,text:'Y aunque adviertan al soldado,'},
  {start:32.2,end:35.4,text:'si está enamorado, en guerra morirá.'},
  {start:35.6,end:41.5,text:'Ya no tienes que cuidarme'},
  {start:41.5,end:46.8,text:'porque yo siempre he sabido que tus besos matan,'},
  {start:46.8,end:50.3,text:'que tus promesas riman con dolor,'},
  {start:50.3,end:55.4,text:'que eres experta en robarle latidos a mi corazón.'},
  {start:55.6,end:60.2,text:'Y tú nunca juraste que saldría ileso,'},
  {start:60.2,end:63.6,text:'ya no te atrevas a pedir perdón.'},
  {start:63.8,end:67.2,text:'Yo te confieso que no me arrepiento,'},
  {start:67.2,end:70.4,text:'y aunque estoy sufriendo, podría estar peor.'},
  {start:70.6,end:73.2,text:'Ohhh...'},
  {start:73.2,end:77.2,text:'Sabiendo que tus besos matan, moriré de amor.'},
  {start:77.4,end:80.2,text:'Ohhh...'},
  {start:80.2,end:84.0,text:'Sabiendo que tus besos matan, moriré de amor.'},
  {start:84.2,end:86.8,text:'Ohhh...'},
  {start:86.8,end:89.6,text:'Sabiendo que tus besos matan.'},
  {start:89.8,end:92.6,text:'Para mí nunca fue un juego,'},
  {start:92.6,end:95.8,text:'para ti fue un beso más.'},
  {start:96.0,end:99.2,text:'Y si hoy vuelves a mi vida, no es que estés perdida,'},
  {start:99.2,end:102.2,text:'no es casualidad.'},
  {start:102.4,end:108.4,text:'Ya no tienes que cuidarme'},
  {start:108.4,end:113.8,text:'porque yo siempre he sabido que tus besos matan,'},
  {start:113.8,end:117.2,text:'que tus promesas riman con dolor,'},
  {start:117.2,end:122.4,text:'que eres experta en robarle latidos a mi corazón.'},
  {start:122.6,end:127.2,text:'Y tú nunca juraste que saldría ileso,'},
  {start:127.2,end:130.6,text:'ya no te atrevas a pedir perdón.'},
  {start:130.8,end:134.2,text:'Yo te confieso que no me arrepiento,'},
  {start:134.2,end:137.4,text:'y aunque estoy sufriendo, podría estar peor.'},
  {start:137.6,end:140.2,text:'Ohhh...'},
  {start:140.2,end:144.0,text:'Sabiendo que tus besos matan, moriré de amor.'},
  {start:144.2,end:146.8,text:'Ohhh...'},
  {start:146.8,end:150.2,text:'Sabiendo que tus besos matan, moriré de amor.'},
  {start:150.2,end:152.8,text:'Ohhh...'},
  {start:152.8,end:156.2,text:'Sabiendo que tus besos matan.'},
  {start:156.2,end:159.6,text:'Ganaré la guerra para conquistarte,'},
  {start:159.6,end:163.0,text:'no quiero admitir que te vas, que te vas.'},
  {start:163.0,end:166.4,text:'Ganaré la guerra para conquistarte,'},
  {start:166.4,end:169.8,text:'no quiero admitir que te vas, que te vas.'},
  {start:169.8,end:173.2,text:'Yo perdí batallas por nunca aceptar que'},
  {start:173.2,end:175.6,text:'no eras fácil de olvidar.'},
  {start:175.6,end:181.2,text:'Porque yo siempre he sabido que tus besos matan,'},
  {start:181.2,end:184.4,text:'que tus promesas riman con dolor,'},
  {start:184.4,end:189.2,text:'que eres experta en robarle latidos a mi corazón.'},
  {start:189.4,end:194.2,text:'Y tú nunca juraste que saldría ileso,'},
  {start:194.2,end:197.4,text:'ya no te atrevas a pedir perdón.'},
  {start:197.4,end:200.8,text:'Yo te confieso que no me arrepiento,'},
  {start:200.8,end:204.2,text:'y aunque estoy sufriendo, podría estar peor.'},
  {start:204.2,end:207.0,text:'Ohhh...'},
  {start:207.0,end:210.8,text:'Sabiendo que tus besos matan, moriré de amor.'},
  {start:210.8,end:213.6,text:'Ohhh...'},
  {start:213.6,end:217.2,text:'Sabiendo que tus besos matan, moriré de amor.'},
  {start:217.2,end:219.8,text:'Ohhh...'},
  {start:219.8,end:223.8,text:'Sabiendo que tus besos matan.'}
];
let partyCueIndex=-1,partyChars=[],partyLitCount=-1;
function updatePartyLyric(t){
  if(!partyLyricEl)return;
  const idx=partyLyrics.findIndex(c=>t>=c.start&&t<c.end);
  if(idx<0){
    if(partyCueIndex!==-1){partyCueIndex=-1;partyChars=[];partyLitCount=-1;partyLyricEl.classList.remove('is-visible');}
    return;
  }
  if(idx!==partyCueIndex){
    partyCueIndex=idx;partyLitCount=-1;
    const line=document.createElement('span');line.className='sky-line';partyChars=[];
    partyLyrics[idx].text.split(' ').forEach((word,wi)=>{
      if(wi>0)line.append(document.createTextNode(' '));
      const wrap=document.createElement('span');wrap.className='sky-word';
      for(const ch of word){const s=document.createElement('span');s.className='sky-char';s.textContent=ch;wrap.append(s);partyChars.push(s);}
      line.append(wrap);
    });
    partyLyricEl.replaceChildren(line);partyLyricEl.classList.add('is-visible');
  }
  const cue=partyLyrics[idx];
  const count=Math.min(partyChars.length,Math.max(1,Math.ceil(((t-cue.start)/Math.max(.4,(cue.end-cue.start)*.78))*partyChars.length)));
  if(count===partyLitCount)return;
  partyLitCount=count;
  partyChars.forEach((el,i)=>el.classList.toggle('is-on',i<count));
}
function partyUI(){if(!partyAudio)return;const a=partyAudio;party.classList.toggle('party-playing',Boolean(partyActive&&!a.paused));partyControl.textContent=a.ended?'▷ Volver a escuchar':a.paused?'▷ Reanudar canción final':'Ⅱ Pausar canción final';if(Number.isFinite(a.duration)){progress.max=a.duration;$('cg-party-duration').textContent=partyClock(a.duration);}progress.value=a.currentTime;$('cg-party-time').textContent=partyClock(a.currentTime);updatePartyLyric(a.currentTime);}
const cinemaCanvas=document.createElement('canvas');cinemaCanvas.className='cinema-stars';cinemaCanvas.setAttribute('aria-hidden','true');fx.prepend(cinemaCanvas);const cinemaCtx=cinemaCanvas.getContext('2d');const cinemaPoints=Array.from({length:110},(_,i)=>({x:((i*73.137)%100)/100,y:((i*47.731)%100)/100,r:.5+(i%5)*.24,phase:i*2.39}));const partyMotes=Array.from({length:26},(_,i)=>({x:.14+((i*31.7)%72)/100,y:.30+((i*19.3)%66)/100,r:1.3+(i%4)*.65,speed:.028+(i%5)*.01,sway:.01+(i%3)*.007,phase:i*1.47}));const cinemaPath=[[.18,.37],[.32,.23],[.47,.36],[.61,.19],[.77,.32],[.68,.52],[.85,.61]];let cinemaStart=0,cinemaEnergy=0;
let partyInView = true;
let lastSkyDraw = -Infinity;
if ('IntersectionObserver' in window) {
  const view = new IntersectionObserver(([entry]) => {
    partyInView = entry.isIntersecting;
    if (!partyInView) {
      cancelAnimationFrame(partyRaf);
      partyRaf = 0;
    } else if (partyActive && partyAudio && !partyAudio.paused && !partyRaf && !document.hidden) {
      partyFrame();
    }
  }, {rootMargin:'60px 0px'});
  view.observe(party);
}
function cinemaDraw(now,beat){
  if (!cinemaCtx || quietFinal.matches) return;
  const interval = document.documentElement.classList.contains('light-fx') ? 50 : 1000/30;
  if (now - lastSkyDraw < interval - 1) return;
  lastSkyDraw = now;const w=cinemaCanvas.clientWidth,h=cinemaCanvas.clientHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio||1,document.documentElement.classList.contains('light-fx')?1:1.5);if(cinemaCanvas.width!==Math.round(w*dpr)||cinemaCanvas.height!==Math.round(h*dpr)){cinemaCanvas.width=Math.round(w*dpr);cinemaCanvas.height=Math.round(h*dpr);}const c=cinemaCtx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);cinemaEnergy=cinemaEnergy*.87+beat*.13;const t=(now-cinemaStart)/1000;for(const p of cinemaPoints){const a=.15+.55*(.5+.5*Math.sin(t*(.55+cinemaEnergy*1.6)+p.phase));c.fillStyle=`rgba(246,219,164,${a})`;c.beginPath();c.arc(p.x*w,p.y*h,p.r*(1+cinemaEnergy*.5),0,Math.PI*2);c.fill();}for(const m of partyMotes){const prog=((m.y-t*m.speed)%0.68+0.68)%0.68,py=0.28+prog,px=m.x+Math.sin(t*.85+m.phase)*m.sway,fade=Math.sin((prog/0.68)*Math.PI),alpha=(0.18+0.42*fade)*(0.65+cinemaEnergy*0.6),rad=m.r*(1+cinemaEnergy*0.45),g=c.createRadialGradient(px*w,py*h,0,px*w,py*h,rad*3.4);g.addColorStop(0,`rgba(255,232,178,${alpha})`);g.addColorStop(0.45,`rgba(235,194,116,${alpha*0.45})`);g.addColorStop(1,'rgba(235,194,116,0)');c.fillStyle=g;c.beginPath();c.arc(px*w,py*h,rad*3.4,0,Math.PI*2);c.fill();}const n=Math.min(cinemaPath.length-1,Math.max(0,(t-1)/1.1));c.strokeStyle='rgba(227,187,121,.7)';c.lineWidth=1.1;c.beginPath();cinemaPath.forEach((p,i)=>{if(i===0)c.moveTo(p[0]*w,p[1]*h);else if(i<=n)c.lineTo(p[0]*w,p[1]*h);else if(i-1<n){const f=n-i+1,q=cinemaPath[i-1];c.lineTo((q[0]+(p[0]-q[0])*f)*w,(q[1]+(p[1]-q[1])*f)*h);}});c.stroke();cinemaPath.forEach((p,i)=>{if(i>n+.1)return;c.shadowBlur=12;c.shadowColor='#f5cb83';c.fillStyle='#ffe8b7';c.beginPath();c.arc(p[0]*w,p[1]*h,2.1+cinemaEnergy*1.6,0,Math.PI*2);c.fill();c.shadowBlur=0;});}
let partyLastTick=-1;function partyFrame(){if(!partyInView){partyRaf=0;return;}if(!partyActive||!partyAudio||partyAudio.paused||document.hidden){partyRaf=0;partyLastTick=-1;party.classList.remove('party-playing');party.style.setProperty('--beat',0);partyStars.forEach(el=>el.style.setProperty('--star-light','.25'));return;}// The audio timeupdate listener keeps lyrics and controls in sync after the sky fades.
if(party.classList.contains('afterglow') || quietFinal.matches){
  partyRaf=0;
  party.style.setProperty('--beat',0);
  return;
}
party.classList.add('party-playing');
const i=Math.max(0,Math.floor(partyAudio.currentTime*20));
if(i!==partyLastTick){partyLastTick=i;updatePartyLyric(partyAudio.currentTime);const beat=(partyEnvelope[i]||0)/100;party.style.setProperty('--beat',beat*.55);partyStars.forEach((el,k)=>{const shift=(k*7)%29;const level=(partyEnvelope[Math.max(0,i-shift)]||0)/100;const wave=.45+.55*Math.max(0,Math.cos(i*.13+k*1.7));el.style.setProperty('--star-light',(.18+.64*level*wave).toFixed(2));});}cinemaDraw(performance.now(),(partyEnvelope[i]||0)/100);partyRaf=requestAnimationFrame(partyFrame);}
function partyBurst(){party.classList.remove('burst');void party.offsetWidth;party.classList.add('burst');}
function partyLock(){if(!partyHold){partyHold=true;document.dispatchEvent(new Event('cg-audio-open'));}}function partyUnlock(){if(partyHold){partyHold=false;document.dispatchEvent(new Event('cg-audio-close'));}}
function partyError(){status.hidden=false;status.textContent='No se ha podido abrir el audio. Selecciona el archivo original o colócalo junto al HTML.';fileLabel.hidden=false;partyControl.textContent='▷ Reproducir canción final';}
function makePartyAudio(){if(partyAudio){partyAudio.pause();partyAudio.removeAttribute('src');partyAudio.load();}const a=new Audio();partyAudio=a;a.preload='auto';window.adriSetLevel(a,0);a.src=window.adriAudioSource(partySource);a.addEventListener('loadedmetadata',()=>{if(a!==partyAudio)return;if(a.duration<=PARTY_START){partyError();a.pause();return;}if(partyFresh){a.currentTime=PARTY_START;partyFresh=false;}partyUI();});a.addEventListener('playing',()=>{if(a!==partyAudio||!partyActive)return;status.hidden=true;window.adriFade?.(a,1);partyUI();partyBurst();if(!partyRaf)partyFrame();});for(const ev of ['pause','timeupdate','seeked'])a.addEventListener(ev,()=>{if(a===partyAudio){partyUI();if(ev==='pause'&&!a.ended)partyUnlock();}});a.addEventListener('ended',()=>{if(a===partyAudio&&partyActive){party.dispatchEvent(new Event('adri-finale'));a.currentTime=0;partyPlay();}});a.addEventListener('error',()=>{if(a===partyAudio&&partyActive){partyUnlock();partyError();}});return a;}
function partyPlay(){if(document.hidden)return;partyLock();let a=partyAudio||makePartyAudio();if(partyFresh&&a.readyState>=1){a.currentTime=PARTY_START;partyFresh=false;}else if(a.ended){a.currentTime=0;}a.play().catch(err=>{if(err.name!=='AbortError'&&a===partyAudio&&partyActive){partyUnlock();partyError();}});}
function partyStop(){clearTimeout(partyTimer);cancelAnimationFrame(partyRaf);partyRaf=0;partyActive=false;partyFresh=true;if(partyAudio){const a=partyAudio;window.adriFade(a,0).then(ok=>{if(ok&&!partyActive)a.pause();});}party.classList.remove('burst','party-playing');party.style.setProperty('--beat',0);updatePartyLyric(-1);partyLyricEl?.replaceChildren();party.hidden=true;surprise.hidden=!root.classList.contains('complete');root.classList.remove('party-mode');partyUnlock();}
partyBtn.onclick = () => {
  if (surprise.hidden) return;
  stopClip();
  cinemaStart = performance.now();
  cinemaEnergy = 0;
  partyActive = true;
  partyFresh = true;
  surprise.hidden = true;
  party.hidden = false;
  cancelFinalScroll();
  completeInk();
  root.classList.add('party-mode');
  document.dispatchEvent(new Event('adri-final-surprise-opened'));
  partyPlay();
  party.scrollIntoView({block: 'center', behavior: quietFinal.matches ? 'instant' : 'smooth'});
};
function silenceConstellationAudio(){if(clip){clip.pause();stopClip();}if(partyAudio&&!partyAudio.paused){cancelAnimationFrame(partyRaf);partyRaf=0;party.classList.remove('party-playing');partyAudio.pause();}}
window.addEventListener('pagehide',silenceConstellationAudio);
partyControl.onclick=()=>{if(partyAudio&&!partyAudio.paused){const a=partyAudio;partyUnlock();window.adriFade(a,0).then(ok=>{if(ok&&a===partyAudio)a.pause();});}else partyPlay();};progress.oninput=()=>{const val=Number(progress.value);if(partyAudio&&Number.isFinite(partyAudio.duration))partyAudio.currentTime=val;updatePartyLyric(val);};fileInput.onchange=()=>{const f=fileInput.files[0];if(!f)return;if(partyURL)URL.revokeObjectURL(partyURL);partyURL=URL.createObjectURL(f);partySource=partyURL;partyFresh=true;makePartyAudio();partyPlay();};document.addEventListener('visibilitychange',()=>{if(document.hidden)silenceConstellationAudio();else if(partyActive&&partyAudio&&!partyAudio.paused&&!partyRaf)partyFrame();});
const christmasNote = $('christmas-note');
const christmasStatus = $('christmas-audio-status');
function updateFinalControl() {
  const playing = clip?.dataset.christmas === 'true';
  christmasNote.setAttribute('aria-pressed', String(playing));
  christmasNote.title = playing ? 'Detener el fragmento' : 'Escuchar el fragmento';
}
christmasNote.onclick = () => {
  const wasPlaying = clip?.dataset.christmas === 'true';
  stopClip();
  if (wasPlaying) return;
  christmasStatus.hidden = true;
  const audio = new Audio(window.adriAudioSource('assets/audio/canciones/luces-de-navidad.webm'));
  clip = audio;
  audio.dataset.christmas = 'true';
  audio.dataset.musicFragment = 'true';
  audio.currentTime = 160;
  function failed() {
    if (clip !== audio) return;
    stopClip();
    christmasStatus.textContent = 'No se ha podido reproducir el fragmento. Toca la nota para volver a intentarlo.';
    christmasStatus.hidden = false;
  }
  audio.addEventListener('error', failed);
  audio.addEventListener('ended', () => { if (clip === audio) stopClip(); });
  document.dispatchEvent(new Event('cg-audio-open'));
  updateFinalControl();
  audio.play().catch(failed);
};
function stopClip(){clearTimeout(clipTimer);if(clip){const old=clip;clip=null;window.adriFade(old,0).then(()=>{old.pause();old.removeAttribute('src');old.load();});document.dispatchEvent(new Event('cg-audio-close'));}updateFinalControl();}function playClip(i,full=false){stopClip();const b=tracks[i]?.querySelector('.song-play');if(!b){feedback.textContent='Audio no disponible.';return;}const f=b.dataset.audio||files[b.dataset.video];if(!f)return;const a=new Audio(window.adriAudioSource(f));if(!full)a.dataset.musicFragment='true';clip=a;a.addEventListener('play',updateFinalControl);a.addEventListener('pause',updateFinalControl);a.preload='auto';window.adriSetLevel(a,0);a.addEventListener('playing',()=>{if(clip===a)window.adriFade(a,.8);});const start=full?0:Number(b.dataset.start)||0;document.dispatchEvent(new Event('cg-audio-open'));a.addEventListener('loadedmetadata',()=>{if(clip===a)a.currentTime=start;},{once:true});a.addEventListener('ended',()=>{if(clip===a)stopClip();});a.addEventListener('error',()=>{if(clip===a){stopClip();feedback.textContent='No se ha podido cargar el audio. Puedes continuar con la pista.';}});a.addEventListener('timeupdate',()=>{if(!full&&clip===a&&a.currentTime>=start+6)stopClip();});a.play().catch(()=>{if(clip===a){stopClip();feedback.textContent='Pulsa el botón para volver a intentar reproducir.';}});}
const threads = document.createElementNS(ns, 'g');
$('cg-heart').after(threads);
const curves = [
  'C125 200 75 165 49 128', 'C14 84 20 24 72 24', 'C108 24 137 41 160 71',
  'C183 41 212 24 248 24', 'C300 24 306 84 271 128', 'C245 165 195 200 160 234'
];
function drawThreads() {
  const order = [...solved];
  if (!order.length) {
    threads.replaceChildren();
    return;
  }
  if (order.length === coords.length) order.push(order[0]);
  for (let n = threads.childElementCount + 1; n < order.length; n++) {
    const from = order[n - 1], to = order[n];
    const path = document.createElementNS(ns, 'path');
    const segment = to === (from + 1) % coords.length ? curves[from] : 'L' + coords[to].join(' ');
    path.setAttribute('d', 'M' + coords[from].join(' ') + ' ' + segment);
    path.setAttribute('class', 'cg-gold-thread');
    path.setAttribute('pathLength', '1');
    threads.append(path);
  }
}
const letterRow=$('cg-letters');
const letterCells=letters.map(()=>{
  const cell=document.createElement('span');
  cell.textContent='·';
  return cell;
});
letterRow.replaceChildren(...letterCells);

function render(){
  buttons.forEach((button,index)=>{
    const discovered=solved.has(index);
    button.setAttribute('aria-pressed',String(discovered));
    button.classList.toggle('current',index===current);
    button.setAttribute('aria-label','Estrella '+(index+1)+(discovered?', descubierta':''));
  });
  $('cg-count').textContent=solved.size+' de 6 estrellas descubiertas';
  $('cg-bar').style.width=solved.size/6*100+'%';
  const isComplete=root.classList.contains('complete');
  root.classList.toggle('cg-lit',solved.size>0);
  root.dataset.stars=String(isComplete?questions.length:solved.size);
  drawThreads();
  letterCells.forEach((cell,index)=>{
    const visible=solved.has(index);
    const value=visible?letters[index]:'·';
    if(cell.textContent===value)return;
    cell.textContent=value;
    cell.classList.toggle('cg-letter-reveal',visible);
  });
}
function button(label,fn,cls=''){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.onclick=fn;return b;}function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}function words(){extra.replaceChildren();const bank=document.createElement('div');bank.className='cg-wordbank';const line=document.createElement('p');line.textContent=wordOrder.join(' ')||'Pulsa las palabras en orden.';extra.append(line,bank);wordBank.forEach(w=>{const b=button(w,()=>{wordOrder.push(w);words();});b.disabled=wordOrder.includes(w);bank.append(b);});extra.append(button('Borrar última',()=>{wordOrder.pop();words();},'cg-secondary'),button('Comprobar orden',()=>{if(norm(wordOrder.join(' '))===norm(questions[2].a[0]))success();else{feedback.textContent='Todavía no está en orden. Puedes volver a intentarlo.';}}));}function puzzle(){extra.replaceChildren();const grid=document.createElement('div');grid.className='cg-puzzle';tiles.forEach((v,i)=>{const b=button(String(v),()=>{if(selected<0){selected=i;puzzle();return;}[tiles[selected],tiles[i]]=[tiles[i],tiles[selected]];selected=-1;if(tiles.every((n,k)=>n===k+1))success();else puzzle();},selected===i?'selected':'');grid.append(b);});extra.append(grid);}function open(i, restoring = false){if(root.classList.contains('complete'))return;stopClip();current=i;const riddle=currentRiddle();panel.hidden=false;$('cg-start').hidden=true;
  const starStep='Estrella '+(i+1)+' de 6';
  const riddleStep=firstRiddleOfLastStarSolved?'Adivinanza 2 de 2':'Adivinanza 1 de 2';
  $('cg-step').textContent=i===lastStar?starStep+' · '+riddleStep:starStep;
  $('cg-question-title').textContent=riddle.title||titles[i];$('cg-question').textContent=riddle.q;extra.replaceChildren();feedback.textContent='';input.value='';hintText.hidden=true;hintText.classList.remove('hint-pop','hint-shake');hintsUsed=0;hintBtn.textContent='Una pista';hintText.textContent='';nextBtn.textContent=solved.size===questions.length?'Revelar el último mensaje':'Continuar';nextBtn.hidden=true;form.hidden=false;hintBtn.hidden=false;render();syncKeyboard();if(solved.has(i)){form.hidden=true;hintBtn.hidden=true;feedback.textContent='Ya descubriste esta estrella: '+letters[i===lastStar?lastStar+1:i];nextBtn.hidden=false;saveProgress();if(!restoring)scrollPanelIntoView('center',40);return;}
  const savedDraft = drafts[i];
  // Las partidas antiguas tenían preguntas duplicadas en las dos últimas estrellas.
  const matchesQuestion = savedDraft?.question === riddle.q || (!savedDraft?.question && i < 4);
  const draft = matchesQuestion && savedDraft ? savedDraft : {};
  input.value = typeof draft.answer === 'string' ? draft.answer : '';
  feedback.textContent = draft.feedback || '';
  if (Number.isInteger(draft.hintsUsed) && draft.hintsUsed > 0 && draft.hintsUsed <= 3) {
    hintsUsed = draft.hintsUsed;
    hintText.textContent = draft.hint;
    hintText.hidden = false;
    hintBtn.textContent = hintsUsed === 3 ? 'Ver resultado' : 'Otra pista';
    hintBtn.hidden = hintsUsed === 3 && draft.resultVisible === true;
  }
  if (i === 2) {
    form.hidden = true;
    const order = draft.wordOrder;
    wordOrder = Array.isArray(order) && order.every(w => wordBank.includes(w)) &&
      new Set(order).size === order.length ? [...order] : [];
    words();
  }
  if (i === 1) {
    form.hidden = true;
    const board = draft.tiles;
    if (Array.isArray(board) && board.length === 9 && new Set(board).size === 9 &&
        board.every(n => Number.isInteger(n) && n >= 1 && n <= 9) &&
        board.some((n,k) => n !== k + 1)) {
      tiles = [...board];
      selected = Number.isInteger(draft.selected) && draft.selected >= 0 && draft.selected < 9 ? draft.selected : -1;
    } else {
      tiles = shuffle([1,2,3,4,5,6,7,8,9]);
      if (tiles.every((n,k) => n === k+1)) [tiles[0],tiles[1]] = [tiles[1],tiles[0]];
      selected = -1;
    }
    puzzle();
  }
  saveProgress();
  if (!restoring) scrollPanelIntoView('center',40);
}
input.addEventListener('input', saveProgress);
extra.addEventListener('click', saveProgress);
function success(){
  if(current<0||solved.has(current))return;
  delete drafts[current];
  stopClip();
  form.hidden=true;
  extra.replaceChildren();
  hintBtn.hidden=true;
  hintText.hidden=true;
  nextBtn.hidden=false;
  if(current===lastStar&&!firstRiddleOfLastStarSolved){
    firstRiddleOfLastStarSolved=true;
    feedback.textContent='¡Primera adivinanza resuelta! Queda una para descubrir la última letra.';
    nextBtn.textContent='Última adivinanza';
  }else{
    solved.add(current);
    const letter=letters[current];
    feedback.textContent='¡Estrella descubierta! Letra: '+letter;
    nextBtn.textContent=solved.size===questions.length?'Revelar el último mensaje':'Continuar';
  }
  render();
  saveProgress();
  if (solved.size === questions.length) finish();
  else scrollPanelIntoView('center',40);
}
const dedication = $('cg-dedication');
const quietFinal = matchMedia('(prefers-reduced-motion: reduce)');
const inkLines = [...dedication.children, ...root.querySelectorAll('.christmas-line')];
const originalLines = inkLines.map(line => line.textContent);
const showAll = document.createElement('button');
showAll.type = 'button';
showAll.className = 'read-dedication-now';
showAll.textContent = 'Mostrar texto completo';
showAll.hidden = true;
dedication.before(showAll);

function completeInk() {
  clearTimeout(typing);
  dedicationStart.disconnect();
  inkLines.forEach((line,i) => {line.textContent = originalLines[i];});
  showAll.hidden = true;
  christmasNote.hidden = false;
}
showAll.onclick = () => {
  completeInk();
  dedication.tabIndex = -1;
  dedication.focus({preventScroll:true});
};
quietFinal.addEventListener?.('change', () => {
  if (quietFinal.matches && !showAll.hidden) completeInk();
});

const dedicationStart = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  dedicationStart.disconnect();
  const words = root.querySelectorAll('#cg-dedication .pen-word, .christmas-line .pen-word');
  let i = 0;
  function stroke() {
    const word = words[i++];
    if (!word) return completeInk();
    const text = word.textContent;
    const duration = Math.min(515, 155 + text.length * 38);
    word.style.setProperty('--stroke-time',duration+'ms');
    word.classList.add('written');
    const pause = !word.nextElementSibling ? 460 : /[.!?…]$/.test(text) ? 300 : /[,;:]$/.test(text) ? 140 : -82;
    typing = setTimeout(stroke, duration + pause);
  }
  stroke();
});

function writeDedication() {
  clearTimeout(typing);
  dedicationStart.disconnect();
  if (quietFinal.matches) return completeInk();
  christmasNote.hidden = true;
  showAll.hidden = false;
  inkLines.forEach((line,i) => {
    const paragraph = document.createDocumentFragment();
    for (const token of originalLines[i].split(/(\s+)/)) {
      if (!token.trim()) { paragraph.append(token); continue; }
      const word = document.createElement('span');
      word.className = 'pen-word';
      word.textContent = token;
      paragraph.append(word);
    }
    line.replaceChildren(paragraph);
  });
  dedicationStart.observe(dedication.firstElementChild);
}
let cancelFinalScroll = () => {};
function showEnding(newlyCompleted) {
  cancelFinalScroll();
  const scrollToFinal = () => {
    if (!root.hidden && root.classList.contains('complete') && !root.classList.contains('party-mode'))
      $('cg-final').scrollIntoView({block:'start', behavior:quietFinal.matches ? 'instant' : 'smooth'});
  };
  if (!newlyCompleted || quietFinal.matches) return scrollToFinal();
  sky.scrollIntoView({block:'center',behavior:'smooth'});
  const events = ['pointerdown','wheel','keydown','touchstart'];
  const timer = setTimeout(() => {cancelFinalScroll(); scrollToFinal();},2200);
  cancelFinalScroll = () => {
    clearTimeout(timer);
    for (const type of events) window.removeEventListener(type,cancelFinalScroll);
    cancelFinalScroll = () => {};
  };
  for (const type of events) window.addEventListener(type,cancelFinalScroll,{passive:true});
}

function finish() {
  stopClip();
  panel.hidden = true;
  const newlyCompleted = !root.classList.contains('complete');
  root.classList.add('complete');
  $('cg-final').hidden = false;
  clearTimeout(partyTimer);
  surprise.hidden = false;
  party.hidden = true;
  saveProgress();
  if (newlyCompleted) document.dispatchEvent(new Event('adri-constellation-completed'));
  if (newlyCompleted) writeDedication();
  showEnding(newlyCompleted);
}
form.onsubmit=e=>{e.preventDefault();if(current<0||form.hidden)return;if(isCorrectAnswer(currentRiddle(),input.value))success();else{feedback.textContent='No es esa palabra. Prueba otra vez o utiliza una pista.';saveProgress();}};hintBtn.onclick=()=>revealHint();$('cg-start').onclick=()=>open(0);nextBtn.onclick=()=>{
  if(solved.size===questions.length)finish();
  else if(current===lastStar&&firstRiddleOfLastStarSolved&&!solved.has(lastStar))open(lastStar);
  else open(questions.findIndex((_,i)=>!solved.has(i)));
};
function resetGame() {
  cancelFinalScroll();
  dedicationStart.disconnect();
  partyStop();
  if (partyAudio) {
    try { partyAudio.currentTime = PARTY_START; } catch {}
  }
  stopClip();
  clearTimeout(typing);
  solved.clear();
  for (const id of Object.keys(drafts)) delete drafts[id];
  firstRiddleOfLastStarSolved = false;
  current = -1;
  root.classList.remove('complete');
  $('cg-final').hidden = true;
  surprise.hidden = true;
  panel.hidden = true;
  $('cg-start').hidden = false;
  nextBtn.textContent = 'Continuar';

  keyAttempts = 0;
  keyForm.reset();
  keyFeedback.textContent = 'Para volver a las estrellas, encuentra de nuevo la palabra que esconden los versos.';
  cursi.querySelector('.cursi-poem').classList.remove('acrostic-hint', 'acrostic-solved');
  cursiClue.hidden = true;
  keyHintBtn.hidden = false;
  keySuccess.hidden = true;
  keyForm.hidden = false;
  root.hidden = true;
  saveProgress();
  render();
}
$('cg-reset').onclick = () => {
  resetGame();
  $('cursi-poem-title').focus();
};
document.addEventListener('click',e=>{if(e.target.closest('.song-play,.postscript-funds [data-background]')){if(partyActive||partyHold)partyStop();stopClip();}},true);document.addEventListener('yt-modal-open',()=>{if(partyActive||partyHold)partyStop();stopClip();});new MutationObserver(()=>{if($('revealed').hidden){partyStop();stopClip();}}).observe($('revealed'),{attributes:true,attributeFilter:['hidden']});try{const raw=localStorage.getItem(progressKey);if(raw){const saved=JSON.parse(raw);if(saved?.keySolved){cursi.querySelector('.cursi-poem')?.classList.add('acrostic-solved');keyForm.hidden=true;keySuccess.hidden=false;root.hidden=false;}if(Array.isArray(saved?.solved)){saved.solved.forEach(idx=>{if(Number.isInteger(idx)&&idx>=0&&idx<questions.length)solved.add(idx);});}if(saved?.firstRiddleOfLastStarSolved||solved.has(lastStar)){firstRiddleOfLastStarSolved=true;}if(saved?.completed&&solved.size===questions.length){writeDedication();root.classList.add('complete');$('cg-final').hidden=false;$('cg-start').hidden=true;surprise.hidden=false;}
else if (saved.keySolved) {
  for (let i = 0; i < questions.length; i++) {
    if (!solved.has(i) && saved.drafts?.[i] && typeof saved.drafts[i] === 'object')
      drafts[i] = saved.drafts[i];
  }
  if (Number.isInteger(saved.current) && saved.current >= 0 && saved.current < questions.length)
    open(saved.current, true);
}
}}catch{}syncKeyboard();render();})();
