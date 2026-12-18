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
const PARTY_START=150;
let partyAudio=null,partyURL='',partyActive=false,partyHold=false,partyTimer=0,partyRaf=0,partySource='assets/audio/canciones/besos.webm',partyFresh=true;
const fx=party.querySelector('.party-fx');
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
  const previous=Math.max(0,partyLitCount);
  for(let i=Math.min(count,previous);i<Math.max(count,previous);i++){
    partyChars[i].classList.toggle('is-on',i<count);
  }
  partyLitCount=count;
}
const timeLabel=$('cg-party-time'), durationLabel=$('cg-party-duration');
function partyUI(){
  if(!partyAudio || party.hidden || party.classList.contains('showing-ending'))return;
  const a=partyAudio;
  party.classList.toggle('party-playing',Boolean(partyActive&&!a.paused));
  const label=a.ended?'▷ Volver a escuchar':a.paused?'▷ Reanudar canción final':'Ⅱ Pausar canción final';
  if(partyControl.textContent!==label)partyControl.textContent=label;
  if(Number.isFinite(a.duration) && a.duration!==Number(progress.max))progress.max=a.duration;
  const total=partyClock(Number(progress.max)), elapsed=partyClock(a.currentTime);
  if(durationLabel.textContent!==total)durationLabel.textContent=total;
  if(timeLabel.textContent!==elapsed)timeLabel.textContent=elapsed;
  progress.value=a.currentTime;
  progress.style.setProperty('--played',(100*a.currentTime/Math.max(1,Number(progress.max))).toFixed(2)+'%');
  updatePartyLyric(a.currentTime);
}

// One stable field for the full-screen scene and the card. Only the layer drifts.
const cinemaCanvas=document.createElement('canvas');
cinemaCanvas.className='cinema-stars';
cinemaCanvas.setAttribute('aria-hidden','true');
fx.prepend(cinemaCanvas);
const cinemaCtx=cinemaCanvas.getContext('2d');
let partyInView=true, skyFrame=0;
function refreshSky(){
  if(!skyFrame && !party.hidden)skyFrame=requestAnimationFrame(cinemaDraw);
}
function cinemaDraw(){
  skyFrame=0;
  if(!cinemaCtx || party.hidden)return;
  const w=cinemaCanvas.clientWidth,h=cinemaCanvas.clientHeight;
  if(!w||!h)return;
  const simple=document.documentElement.classList.contains('light-fx');
  const dpr=Math.min(devicePixelRatio||1,simple?1:1.75);
  const width=Math.round(w*dpr),height=Math.round(h*dpr);
  if(cinemaCanvas.width===width && cinemaCanvas.height===height && cinemaCanvas.dataset.ready)return;
  cinemaCanvas.width=width;
  cinemaCanvas.height=height;
  cinemaCanvas.dataset.ready='true';
  const c=cinemaCtx;
  c.setTransform(dpr,0,0,dpr,0,0);
  // Reuse the same distribution after rotation, even when the browser toolbar moves.
  let seed=7012027;
  const unit=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function halo(x,y,r){
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'#ffe3a7a8');
    glow.addColorStop(.31,'#ffb97944');
    glow.addColorStop(1,'#ff935500');
    c.fillStyle=glow;
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  const count=simple?92:208;
  for(let i=0;i<count;i++){
    const u=unit(),v=unit(),x=u*w,y=v*h;
    const r=.34+Math.pow(unit(),3)*1.02;
    const nearType=h>w ? v<.2 || v>.6 : u>.47;
    c.globalAlpha=(.28+.67*unit())*(nearType ? .52 : Math.abs(u-.5)<.31 ? .66 : 1);
    if(i%19===0 && !nearType){
      halo(x,y,10);
      c.fillStyle='#ffecbf';
      c.beginPath();
      c.moveTo(x,y-5);
      c.quadraticCurveTo(x+.45,y-.4,x+3.6,y);
      c.quadraticCurveTo(x+.45,y+.4,x,y+5);
      c.quadraticCurveTo(x-.45,y+.4,x-3.6,y);
      c.quadraticCurveTo(x-.45,y-.4,x,y-5);
      c.fill();
    }else{
      if(r>1.17)halo(x,y,r*4);
      c.fillStyle=i%4?'#ffe5b1':'#d6dbff';
      c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
    }
  }
  c.globalAlpha=1;
}
if(window.ResizeObserver)new ResizeObserver(refreshSky).observe(cinemaCanvas);
else window.addEventListener('resize',refreshSky);
if(window.IntersectionObserver){
  new IntersectionObserver(([entry])=>{
    partyInView=entry.isIntersecting;
    if(partyInView)syncScene();
    else { cancelAnimationFrame(partyRaf); partyRaf=0; }
  },{rootMargin:'60px 0px'}).observe(party);
}
function syncScene(){
  if(party.hidden)return;
  refreshSky();
  partyUI();
  if(!partyRaf && partyActive && partyAudio && !partyAudio.paused)partyFrame();
}
party.addEventListener('sky-ready',syncScene);
// Timeupdate keeps the inline player in sync. Only the opening needs finer lettering.
let partyLastTick=-1;
function partyFrame(){
  partyRaf=0;
  if(!partyInView || !partyActive || !partyAudio || partyAudio.paused || document.hidden ||
      quietFinal.matches || party.classList.contains('showing-ending') ||
      party.closest('.inline-finale,dialog:not([open])'))return;
  const tick=Math.floor(partyAudio.currentTime*20);
  if(tick!==partyLastTick){
    partyLastTick=tick;
    updatePartyLyric(partyAudio.currentTime);
  }
  partyRaf=requestAnimationFrame(partyFrame);
}
function partyLock(){if(!partyHold){partyHold=true;document.dispatchEvent(new Event('cg-audio-open'));}}function partyUnlock(){if(partyHold){partyHold=false;document.dispatchEvent(new Event('cg-audio-close'));}}
function partyError(){party.classList.remove('party-playing');status.hidden=false;status.textContent='No se ha podido cargar la canción.';fileLabel.hidden=false;partyControl.textContent='▷ Reproducir canción final';}
function makePartyAudio(){if(partyAudio){partyAudio.pause();partyAudio.removeAttribute('src');partyAudio.load();}const a=new Audio();partyAudio=a;a.preload='auto';window.adriSetLevel(a,0);a.src=window.adriAudioSource(partySource);a.addEventListener('loadedmetadata',()=>{if(a!==partyAudio)return;if(a.duration<=PARTY_START){partyError();a.pause();return;}if(partyFresh){a.currentTime=PARTY_START;partyFresh=false;}partyUI();});a.addEventListener('playing',()=>{if(a!==partyAudio||!partyActive)return;status.hidden=true;fileLabel.hidden=true;window.adriFade?.(a,1);partyUI();if(!partyRaf)partyFrame();});for(const ev of ['pause','timeupdate','seeked'])a.addEventListener(ev,()=>{if(a===partyAudio){partyUI();if(ev==='pause'&&!a.ended)partyUnlock();}});a.addEventListener('ended',()=>{if(a===partyAudio&&partyActive){a.currentTime=0;partyPlay();}});a.addEventListener('error',()=>{if(a===partyAudio&&partyActive){partyUnlock();partyError();}});return a;}
function partyPlay(){if(document.hidden)return;partyLock();let a=partyAudio||makePartyAudio();if(partyFresh&&a.readyState>=1){a.currentTime=PARTY_START;partyFresh=false;}else if(a.ended){a.currentTime=0;}a.play().catch(err=>{if(err.name!=='AbortError'&&a===partyAudio&&partyActive){partyUnlock();partyError();}});}
function partyStop(){clearTimeout(partyTimer);cancelAnimationFrame(partyRaf);partyRaf=0;partyActive=false;partyFresh=true;if(partyAudio){const a=partyAudio;window.adriFade(a,0).then(ok=>{if(ok&&!partyActive)a.pause();});}party.classList.remove('party-playing');updatePartyLyric(-1);partyLyricEl?.replaceChildren();party.hidden=true;surprise.hidden=!root.classList.contains('complete');root.classList.remove('party-mode');partyUnlock();}
partyBtn.onclick = () => {
  if (surprise.hidden) return;
  if(partyActive && !party.hidden){
    document.dispatchEvent(new Event("adri-final-surprise-opened"));
    if(!partyRaf && partyAudio && !partyAudio.paused)partyFrame();
    return;
  }
  stopClip();

  partyActive = true;
  partyFresh = true;
  party.hidden = false;
  cancelFinalScroll();
  completeInk();

  document.dispatchEvent(new Event('adri-final-surprise-opened'));
  partyPlay();
  if(!party.closest('dialog'))party.scrollIntoView({block:'center',behavior:quietFinal.matches?'instant':'smooth'});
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
  if(partyActive || partyHold)partyStop();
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
