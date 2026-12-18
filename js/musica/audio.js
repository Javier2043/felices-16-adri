(()=>{
const files=['assets/audio/fondo/fondo-1.webm','assets/audio/fondo/buenas.m4a','assets/audio/fondo/fondo-3.m4a','assets/audio/fondo/fondo-4.webm','assets/audio/fondo/fondo5-6.m4a','assets/audio/fondo/fondo5-6.m4a','assets/audio/fondo/fondo-6.mp3?v=20261217-2','assets/audio/fondo/si-no.mp3','assets/audio/fondo/asturiana.m4a'];
const songs={'66IRBm1bKJY':'assets/audio/canciones/se-de-ti.m4a','RDul2PPB2LE':'assets/audio/canciones/especial-bb.mp3','gavOTxXGUJw':'assets/audio/canciones/contigo.m4a','jqDEKHwpOJ0':'assets/audio/canciones/que-bonito-es-querer.mp3','XH9jnG1Ylwc':'assets/audio/canciones/el-principio-de-algo.m4a'};
const bgOrder=[1,4,2,3,0,6,7,8], bgStarts=[3,0,3,4,16,565,16,0,0], bgEnds=[Infinity,Infinity,Infinity,Infinity,55,725,107,Infinity,Infinity];
let bg=new Audio(), standby=null, standbyIndex=-1;bg.preload='auto';bg.volume=0;
let bgIndex=4;
function loadBackground(i){bgIndex=i;const start=bgStarts[i];bg.src=files[i]+'#t='+start;bg.load();}
loadBackground(bgIndex);
const toggle=document.getElementById('background-music-toggle'),select=document.getElementById('background-music-select'),status=document.getElementById('background-music-status');
const bgPicker=document.getElementById('background-music-picker'),bgList=document.getElementById('background-music-list'),bgOff=document.getElementById('background-music-off');
const guideToggle=document.getElementById('entry-music-toggle');
const guideList=document.getElementById('entry-music-list');
const guideOff=document.getElementById('entry-music-off');
const guideHint=document.querySelector('.entry-music-hint');
const guideTracks=new Map(),bgTracks=new Map();
let enabled=false,active=null,blocked=false,bgRequest=0,ytOpen=false,closing=document.hidden;
let bgPausedByPage=document.hidden;
const musicPlayers=new Set();
let cgOpen=false;function occupied(){return ytOpen || cgOpen || !!(active?.wantsPlay && !active.ending);}
function refresh(){
  const needsResume=enabled&&(bgPausedByPage||(blocked&&!occupied()));
  const activeBg=enabled&&!needsResume;
  guideToggle.textContent=enabled?'Cambiar música':'Activar música';
  for(const [value,button] of guideTracks){
    button.setAttribute('aria-pressed',String(activeBg&&String(bgIndex)===value));
  }
  guideOff.setAttribute('aria-pressed',String(!enabled));
  if(bgTracks.size){
    for(const [value,button] of bgTracks){
      button.setAttribute('aria-pressed',String(activeBg&&String(bgIndex)===value));
    }
  }
  if(bgOff)bgOff.setAttribute('aria-pressed',String(!enabled));
  if(bgPicker){
    const currentLabel=select.selectedOptions[0]?.textContent||'Fondo';
    bgPicker.textContent=currentLabel+' ▾';
  }
  toggle.textContent=needsResume?'♫ Reanudar fondo':enabled?'♫ Fondo: activado':'♫ Fondo: desactivado';
  toggle.setAttribute('aria-pressed',String(activeBg));
  const msg=!enabled?'':occupied()?'Fondo en pausa':bg.error?'Error de audio':blocked?'Activa el sonido':'';
  const detail=!enabled?'':occupied()?'Pausado mientras escuchas una canción':bg.error?'No se ha podido cargar el fondo':blocked?'Pulsa para activar el sonido':'';
  if(status.textContent!==msg)status.textContent=msg;
  status.title=detail;
  status.setAttribute('aria-label',detail);
  document.dispatchEvent(new Event('adri-bg-update'));
}
const fades=new WeakMap(), levels=new WeakMap(), gains=new WeakMap();
const FADE_MS=2000;
const SEPARATE_FADE_MS=650, SEPARATE_GAP_MS=25;
let mixTimer=0;
let soundContext=null;
levels.set(bg,0);
function unlockSound(){try{if(closing||document.hidden||location.protocol==='file:')return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!soundContext)soundContext=new AC();if(soundContext.state!=='running')soundContext.resume().then(()=>{gainFor(bg);}).catch(()=>{});else gainFor(bg);}catch{}}
for(const type of ['pointerdown','pointerup','touchend','click','keydown'])document.addEventListener(type,unlockSound,{capture:true,passive:true});
function gainFor(audio){if(gains.has(audio))return gains.get(audio);if(!soundContext||soundContext.state!=='running')return null;try{const node=soundContext.createGain();node.gain.value=levels.get(audio)??audio.volume;const source=soundContext.createMediaElementSource(audio);source.connect(node);node.connect(soundContext.destination);audio.volume=1;gains.set(audio,node);if(audio.dataset.musicFragment==='true')window.adriEstrellas?.conectar(audio,node);return node;}catch{return null;}}
function setLevel(audio,value){value=Math.max(0,Math.min(1,value));levels.set(audio,value);const node=gainFor(audio);if(node){const now=soundContext.currentTime;node.gain.cancelScheduledValues(now);node.gain.setValueAtTime(value,now);}else audio.volume=value;}
window.adriSetLevel=setLevel;
window.adriFade=fade;
// Equal-power crossfade. A new request continues from the current gain.
function curve(f,t){
  const u=Math.max(0,Math.min(1,t));
  // Make the first part of the overlap audible while keeping a soft landing.
  const phase=Math.PI*.5*(u+f.attack*u*(1-u));
  return Math.hypot(f.from*Math.cos(phase), f.target*Math.sin(phase));
}
function cancelFade(audio){
  const f=fades.get(audio);
  if(!f)return;
  cancelAnimationFrame(f.frame);
  clearTimeout(f.timer);
  const elapsed=f.node ? (soundContext.currentTime-f.clock)*1000 : performance.now()-f.start;
  fades.delete(audio);
  setLevel(audio,curve(f,elapsed/f.duration));
  f.resolve(false);
}
function fade(audio,target,duration=FADE_MS){
  const prior=fades.get(audio);
  if(prior?.target===target)return prior.promise;
  cancelFade(audio);
  const from=levels.get(audio)??audio.volume;
  const node=gainFor(audio);
  if(Math.abs(from-target)<.001||duration<=0){setLevel(audio,target);return Promise.resolve(true);}
  const f={frame:0,timer:0,start:performance.now(),duration,from,target,node,attack:musicPlayers.has(audio) ? .88 : 0};
  f.promise=new Promise(resolve=>{f.resolve=resolve;});
  fades.set(audio,f);
  function finish(){
    if(fades.get(audio)!==f)return;
    fades.delete(audio);
    setLevel(audio,target);
    f.resolve(true);
  }
  if(node){
    f.clock=soundContext.currentTime;
    node.gain.cancelScheduledValues(f.clock);
    node.gain.setValueAtTime(from,f.clock);
    for(let i=1;i<=32;i++)node.gain.linearRampToValueAtTime(curve(f,i/32),f.clock+duration*i/32000);
    f.timer=setTimeout(finish,duration);
  }else{
    function step(now){
      if(fades.get(audio)!==f)return;
      const progress=(now-f.start)/duration;
      if(progress>=1)return finish();
      setLevel(audio,curve(f,progress));
      f.frame=requestAnimationFrame(step);
    }
    f.frame=requestAnimationFrame(step);
  }
  return f.promise;
}

const tails=document.createElement('div');
tails.hidden=true;
document.body.append(tails);
let pendingBg=null;
let switching=false;
let audible=null;
function dispose(audio){
  cancelFade(audio);
  musicPlayers.delete(audio);
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  audio.remove();
  gains.get(audio)?.disconnect();
}
function silence(audio,ms){
  if(audio.fragmentTimeLeft && !audio.paused){
    ms=Math.min(ms,Math.max(20,audio.fragmentTimeLeft()));
  }
  fade(audio,0,ms).then(done=>{
    if(!done||audio===audible||!musicPlayers.has(audio))return;
    if(audio===bg||audio===active?.audio)audio.pause();
    else if(audio!==pendingBg)dispose(audio);
  });
}
// Start the volume change in the click handler, independently of the tonearm.
// During a cold network request, keep a bed of sound instead of fading to silence.
function leadIn(next){
  if(next===audible || next.error || closing)return;
  if(audible && (next===bg || next===active?.audio))return;
  if(audible && !audible.paused){
    cancelFade(audible);
    const level=levels.get(audible)??audible.volume;
    fade(audible,Math.max(.7,level*.84),420);
  }
  cancelFade(next);
  const level=levels.get(next)??next.volume;
  fade(next,Math.max(level,.25),420);
}

function mixTo(next,ms=FADE_MS){
  if(next===audible && mixTimer)return;
  clearTimeout(mixTimer);mixTimer=0;
  const previous=audible;
  const separate=next && previous && previous!==next &&
    (next===active?.audio || (next===bg && previous!==bg && !previous.dataset.track));
  audible=next;
  if(separate){
    const outMs=Math.min(SEPARATE_FADE_MS,ms);
    cancelFade(next);setLevel(next,0);
    for(const other of musicPlayers){
      if(other!==next && other!==pendingBg) silence(other,outMs);
    }
    mixTimer=setTimeout(()=>{
      mixTimer=0;
      if(audible===next&&!closing&&!next.paused)fade(next,1,SEPARATE_FADE_MS);
    },outMs+SEPARATE_GAP_MS);
    return;
  }
  if(next)fade(next,1,ms);
  for(const other of musicPlayers){
    if(other!==next && other!==pendingBg) silence(other,ms);
  }
}
function cancelPending(){
  ++bgRequest;
  switching=false;
  if(pendingBg){
    const deck=pendingBg;
    pendingBg=null;
    dispose(deck);
    select.value=String(bgIndex);
  }
}
function pauseBg(){
  cancelPending();
  if(active?.wantsPlay&&!active.ending) {
    if(audible===bg)audible=null;
    silence(bg,FADE_MS);
  }else mixTo(null);
  refresh();
}
function resumeBg(ms=FADE_MS){
  if(closing||bgPausedByPage||pendingBg)return;
  if(occupied())return;
  if(!enabled){mixTo(null,ms);refresh();return;}
  if(bg.currentTime>=bgEnds[bgIndex]||bg.ended){nextBackground();return;}
  const req=++bgRequest,deck=bg;
  deck.muted=false;
  function ready(){
    if(req!==bgRequest||deck!==bg||occupied()||deck.paused||closing)return;
    blocked=false;
    const outgoing=active?.ending ? active.remaining() : Infinity;
    mixTo(deck,Math.min(ms,Math.max(120,outgoing)));
    refresh();
  }
  if(!deck.paused&&deck.readyState>=3&&!deck.seeking){ready();return;}
  if(deck.paused){cancelFade(deck);setLevel(deck,0);}
  const playback=deck.play();
  if(!deck.paused && deck.readyState>=3 && !deck.seeking)ready();
  else leadIn(deck);
  playback.then(ready).catch(()=>{
    if(req!==bgRequest)return;
    blocked=true;
    mixTo(null);
    refresh();
  });
}
function nextIndex(){return bgOrder[(bgOrder.indexOf(bgIndex)+1)%bgOrder.length];}
function loadAt(audio,file,start){
  audio.preload='auto';
  audio.src=localSource(file)+(start?'#t='+start:'');
  if(start)audio.addEventListener('loadedmetadata',()=>{
    if(Math.abs(audio.currentTime-start)>.35 && start<audio.duration)audio.currentTime=start;
  },{once:true});
}
function prepare(i){
  if(standby&&standbyIndex===i&&!standby.error)return standby;
  if(standby)dispose(standby);
  standby=new Audio();
  standby.volume=0;
  standbyIndex=i;
  loadAt(standby,files[i],bgStarts[i]);
  return standby;
}
async function choose(i){
  if(closing||!files[i])return;
  if(pendingBg&&select.value===String(i)&&pendingBg.dataset.track===String(i))return;
  cancelPending();
  if(i===bgIndex&&!bg.error&&!bg.ended){select.value=String(i);resumeBg();return;}
  const req=++bgRequest;
  const incoming=prepare(i);
  incoming.dataset.track=String(i);
  standby=null;standbyIndex=-1;
  pendingBg=incoming;switching=true;
  select.value=String(i);
  blocked=false;
  setLevel(incoming,0);
  musicPlayers.add(incoming);
  try{
    if(enabled&&!bgPausedByPage&&!occupied()){
      const playback=incoming.play();
      if(incoming.readyState<3 || incoming.seeking)leadIn(incoming);
      await playback;
    }
    if(req!==bgRequest||pendingBg!==incoming)return;
    const old=bg, oldIndex=bgIndex;
    pendingBg=null;switching=false;
    bg=incoming;bgIndex=i;
    bindBackground(bg);
    if(!incoming.paused&&!occupied()){
      const tail=Math.min(bgEnds[oldIndex],old.duration||Infinity)-old.currentTime;
      const duration=audible===old && tail>0 ? Math.min(FADE_MS,tail*1000) : FADE_MS;
      mixTo(bg,duration);
    }else if(!occupied())mixTo(null);
    else silence(old,FADE_MS);
    queueBackground();
    refresh();
  }catch{
    if(req!==bgRequest)return;
    cancelPending();
    blocked=bg.paused||bg.ended;
    if(!occupied()){
      if(bg.ended||bg.error||bg.currentTime>=bgEnds[bgIndex])mixTo(null);
      else resumeBg();
    }
    refresh();
  }
}
function setBackgroundEnabled(value){
  bgPausedByPage=false;
  blocked=false;
  enabled=Boolean(value);
  enabled?resumeBg():pauseBg();
  refresh();
}
function toggleBackground(){
  setBackgroundEnabled(!enabled||bgPausedByPage||(blocked&&!occupied()));
}
toggle.addEventListener('click',toggleBackground);
function finishEntryChoice(){
  document.removeEventListener('click',startDefaultBackground,true);
  guideHint.hidden=true;
}
function startDefaultBackground(event){
  if(!event.isTrusted||!event.detail)return;
  if(event.target.closest('#entry-music-toggle,#entry-music-list'))return;
  finishEntryChoice();
  if(!enabled&&!event.target.closest('#background-music-controls,.song-play,#fusion-mini')){
    setBackgroundEnabled(true);
  }
}
document.addEventListener('click',startDefaultBackground,true);
function expandGuideMusic(expanded){
  guideList.hidden=!expanded;
  guideToggle.setAttribute('aria-expanded',String(expanded));
}
function expandBgMusic(expanded){
  if(!bgList||!bgPicker)return;
  bgList.hidden=!expanded;
  bgPicker.setAttribute('aria-expanded',String(expanded));
}
guideToggle.addEventListener('click',()=>{
  finishEntryChoice();
  expandGuideMusic(guideList.hidden);
});
function populateTrackList(offBtn,tracksMap,onSelect){
  for(const option of select.options){
    const {title,cover}=option.dataset;
    const button=document.createElement('button');
    button.type='button';
    button.className='entry-track';
    const art=document.createElement(cover?'img':'span');
    art.className='entry-track-art';
    if(cover){art.alt='';art.src=cover;}
    else{art.setAttribute('aria-hidden','true');art.textContent='♪';}
    const label=document.createElement('span');
    if(title){
      const number=document.createElement('small');
      number.textContent=option.label;
      label.append(number,title);
    }else label.textContent=option.label;
    button.append(art,label);
    button.addEventListener('click',()=>{
      window.adriBgControl.choose(Number(option.value));
      onSelect();
    });
    offBtn.before(button);
    tracksMap.set(option.value,button);
  }
}
populateTrackList(guideOff,guideTracks,()=>{
  expandGuideMusic(false);
  guideToggle.focus({preventScroll:true});
});
guideOff.addEventListener('click',()=>{
  setBackgroundEnabled(false);
  expandGuideMusic(false);
  guideToggle.focus({preventScroll:true});
});
if(bgPicker&&bgList&&bgOff){
  populateTrackList(bgOff,bgTracks,()=>{
    expandBgMusic(false);
    bgPicker.focus({preventScroll:true});
  });
  bgPicker.addEventListener('click',()=>expandBgMusic(bgList.hidden));
  bgOff.addEventListener('click',()=>{
    setBackgroundEnabled(false);
    expandBgMusic(false);
    bgPicker.focus({preventScroll:true});
  });
  document.addEventListener('click',e=>{
    if(!bgList.hidden&&!e.target.closest('#background-music-controls'))expandBgMusic(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!bgList.hidden){
      e.preventDefault();
      expandBgMusic(false);
      bgPicker.focus({preventScroll:true});
    }
  });
}
select.addEventListener('change',()=>{bgPausedByPage=false;if(enabled)close(false,true);choose(Number(select.value));});
document.querySelectorAll('.postscript-funds [data-background]').forEach(button => {
  button.addEventListener('click', () => open(button));
});
window.adriBgControl={getAudio:()=>bg,isEnabled:()=>enabled,isPlaying:()=>enabled&&!occupied()&&!bg.paused&&!bg.ended&&!bg.error,isBlocked:()=>blocked,setEnabled:setBackgroundEnabled,choose(i){close(false,true);bgPausedByPage=false;enabled=true;choose(i);}};
function nextBackground(){if(!closing&&!bgPausedByPage&&!switching&&bgIndex===Number(select.value)){choose(nextIndex());}}
function bindBackground(deck){musicPlayers.add(deck);for(const ev of ['play','playing','pause','waiting','ended','timeupdate','loadedmetadata','durationchange','seeking','seeked','error'])deck.addEventListener(ev,()=>{if(deck===bg)document.dispatchEvent(new Event('adri-bg-update'));});deck.addEventListener('loadedmetadata',()=>{if(deck!==bg)return;const start=bgStarts[bgIndex];if(Number.isFinite(deck.duration)&&deck.duration>start&&Math.abs(deck.currentTime-start)>.5)deck.currentTime=start;});deck.addEventListener('timeupdate',()=>{if(deck!==bg||deck.paused||deck.seeking||!enabled||occupied()||switching)return;const end=Math.min(bgEnds[bgIndex],Number.isFinite(deck.duration)?deck.duration:Infinity);if(end-deck.currentTime<=FADE_MS/1000)nextBackground();});deck.addEventListener('ended',()=>{if(deck===bg&&enabled&&!occupied())nextBackground();});deck.addEventListener('error',()=>{if(deck===bg)refresh();});}
bindBackground(bg);
// Retry in the browser's gesture handler when autoplay needs user interaction.
function retryBackground(event){
  if(event.target.closest?.('#entry-guide,#background-music-controls,.song-play,#fusion-mini,.postscript-funds'))return;
  if(enabled&&!occupied()&&!pendingBg&&bg.paused&&!document.hidden){
    resumeBg();
  }
}
for(const type of ['pointerdown','pointerup','touchend','click','keydown']){
  document.addEventListener(type,retryBackground,{capture:true,passive:true});
}

// Prime the first excerpt immediately, then other play buttons as they enter view.
const cache=new Map();
function sourceFor(button){
  const pd=button.dataset.background;
  return pd===undefined ? [button.dataset.audio||songs[button.dataset.video],Number(button.dataset.start)||0] : [files[pd],bgStarts[pd]];
}
// The HTTP cache handles subsequent visits and revalidation. During this visit
// one object URL per complete file supports all its fragment offsets.
const localFiles = new Map();
const inFlight = new Map();
const connection = navigator.connection;
const canPrefetch = /^https?:$/.test(location.protocol) && typeof fetch==='function' &&
  typeof URL.createObjectURL==='function' && typeof AbortController==='function';
const saveData = () => connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType);
const firstButtons = [...document.querySelectorAll('#playlist .track')]
  .map(card => card.querySelector('.song-play')).filter(Boolean);
const tracks = new Set([...document.querySelectorAll('#playlist .song-play:not([data-background])')]
  .map(button=>sourceFor(button)[0]).filter(Boolean));
tracks.add('assets/audio/canciones/luces-de-navidad.webm');
const initialFile = files[bgIndex];
const queue = [...new Set([...tracks,files[nextIndex()],...bgOrder.map(i=>files[i])])]
  .filter(file=>file && file!==initialFile);
let requested=false;
const retried=new Set();
function statusSongs(){
  let ready=0, pending=0;
  for(const file of tracks){
    if(localFiles.has(file))ready++;
    else if(queue.includes(file)||inFlight.has(file))pending++;
  }
  return {ready,total:tracks.size,pending};
}
window.adriSongs=canPrefetch ? {
  status:statusSongs,
  deferred:()=>saveData()&&!requested,
  request(){
    requested=true;
    pump();
  }
} : null;
function localSource(file){
  if(localFiles.has(file))return localFiles.get(file);
  // Never wait behind a speculative fetch after a real tap.
  const at=queue.indexOf(file);
  if(at>=0)queue.splice(at,1);
  // A direct tap takes over the request. Do not retry it behind the player.
  const pending=inFlight.get(file);
  if(pending){
    pending.takenOver=true;
    pending.abort();
  }
  return file;
}
window.adriAudioSource=localSource;
function prioritize(file){
  const at=queue.indexOf(file);
  if(at>0)queue.unshift(...queue.splice(at,1));
}
function queueBackground(){
  const file=files[nextIndex()];
  if(localFiles.has(file)||!canPrefetch||file===initialFile)prepare(nextIndex());
  else prioritize(file);
}
function primeAvailable(file){
  if(file===files[nextIndex()]&&!pendingBg)prepare(nextIndex());
  for(const button of firstButtons){
    if(sourceFor(button)[0]===file && (button.closest('details')?.open ||
        (firstButtons.indexOf(button)<2 && document.getElementById('revealed').hidden)))warm(button);
  }
}
async function preloadFile(file){
  const controller=new AbortController();
  inFlight.set(file,controller);
  const song=tracks.has(file);
  const timeout=setTimeout(()=>controller.abort(),song?90000:30000);
  try{
    const response=await fetch(file,{cache:'default',priority:song?'high':'low',signal:controller.signal});
    if(response.status!==200||response.headers.has('content-range'))return;
    const blob=await response.blob();
    if(controller.signal.aborted||!blob.size||blob.type.startsWith('text/'))return;
    localFiles.set(file,URL.createObjectURL(blob));
    primeAvailable(file);
  }catch{
    // A failed preload must leave the normal media URL usable.
  }finally{
    clearTimeout(timeout);
    inFlight.delete(file);
    if(song && !controller.takenOver && !localFiles.has(file) && !retried.has(file) && (!closing||document.hidden)){
      retried.add(file);
      queue.unshift(file);
    }
    pump();
    if(song)document.dispatchEvent(new Event('adri-song-progress'));
  }
}
function pump(){
  if(!canPrefetch||document.hidden||closing||(saveData()&&!requested))return;
  const slots=saveData()?2:connection?.effectiveType==='3g'?3:4;
  while(queue.length && inFlight.size<slots){
    const index=queue.findIndex(file=>tracks.has(file));
    if(index>=0)preloadFile(queue.splice(index,1)[0]);
    else if(!saveData() && inFlight.size<2 && ![...inFlight.keys()].some(file=>tracks.has(file))){
      preloadFile(queue.shift());
    }else break;
  }
}
pump();
window.addEventListener('pageshow',()=>queueMicrotask(pump));
document.addEventListener('visibilitychange',()=>queueMicrotask(pump));
connection?.addEventListener?.('change',pump);
window.addEventListener('pagehide',event=>{
  if(event.persisted)return;
  for(const controller of inFlight.values())controller.abort();
  for(const url of localFiles.values())URL.revokeObjectURL(url);
  localFiles.clear();
});
if(!canPrefetch)prepare(nextIndex());

function warm(button){
  if(!button||closing||button===active?.button||cache.has(button)||navigator.connection?.saveData)return;
  const [file,start]=sourceFor(button);
  if(!file)return;
  if(canPrefetch&&!localFiles.has(file)){
    prioritize(file);
    pump();
    return;
  }
  if(cache.size>=3){
    const first=cache.keys().next().value;
    dispose(cache.get(first));
    cache.delete(first);
  }
  const audio=new Audio();
  audio.volume=0;
  loadAt(audio,file,start);
  cache.set(button,audio);
}
document.querySelectorAll('#playlist .track details').forEach(details=>{
  details.addEventListener('toggle',()=>{if(details.open)warm(details.querySelector('.song-play'));});
});
if('IntersectionObserver' in window){
  const nearby=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting && entry.target.closest('details')?.open)warm(entry.target);
    }
  },{rootMargin:'60px 0px'});
  document.querySelectorAll('#playlist .song-play').forEach(button=>nearby.observe(button));
}
function anticipate(event){
  const button=event.target.closest('.song-play,.postscript-funds [data-background]');
  if(button)warm(button);
  const note=event.target.closest('[data-letter-fragment]');
  if(note)warm(document.querySelector('.song-play[aria-controls="'+CSS.escape(note.dataset.letterFragment)+'"]'));
}
for(const type of ['pointerdown','focusin'])document.addEventListener(type,anticipate,{passive:true});

function close(resume=true,hold=false){
  if(active){
    const old=active;
    active=null;
    old.cancelEnd();
    // Preserve playback and remove the old player from the mini-player lookup.
    tails.append(old.audio);
    old.panel.replaceChildren();
    old.panel.hidden=true;
    if(old.button.hasAttribute('data-background'))old.button.setAttribute('aria-pressed','false');
    else{old.button.setAttribute('aria-expanded','false');old.button.textContent=old.label;}
    if(old.audio!==audible){
      if(old.audio.readyState<3 || old.audio.paused)dispose(old.audio);
      else silence(old.audio,FADE_MS);
    }
  }
  if(hold)return;
  if(resume&&!closing&&!bgPausedByPage)resumeBg();
  else mixTo(null);
}
function open(button){
  if(closing)return;
  if(active?.button===button){close();return;}
  cancelPending();
  close(false,true);
  bgPausedByPage=false;
  const panel=document.getElementById(button.getAttribute('aria-controls'));
  const [file,start]=sourceFor(button);
  const pdIndex=button.dataset.background;
  let audio=cache.get(button);
  cache.delete(button);
  if(audio?.error){dispose(audio);audio=null;}
  const warmSource=!!audio;
  audio??=new Audio();
  musicPlayers.add(audio);
  if(button.hasAttribute('data-end')&&button.dataset.full!=='true')audio.dataset.musicFragment='true';
  if(pdIndex!==undefined)audio.dataset.postscript=pdIndex;
  setLevel(audio,0);
  audio.muted=false;
  audio.setAttribute('aria-label','Reproductor de audio');
  audio.dataset.waitStart=String(start);
  audio.dataset.waitEnd=button.dataset.end||'';
  if(!warmSource)loadAt(audio,file,start);
  if(pdIndex===undefined)panel.classList.add('audio-only');const state={button,panel,audio,label:button.textContent,wantsPlay:true,ending:false};active=state;panel.hidden=false;panel.append(audio);if(pdIndex!==undefined)button.setAttribute('aria-pressed','true');else{button.setAttribute('aria-expanded','true');button.textContent='Cerrar reproductor';}const notice=document.createElement('p');notice.className='audio-notice';notice.hidden=true;notice.textContent=pdIndex===undefined?'No se ha podido cargar el audio. Puedes utilizar el enlace de YouTube.':'No se ha podido cargar la canción.';panel.append(notice);
const finish=button.dataset.end===undefined?Infinity:Number(button.dataset.end);
let limit=finish,clipFinished=false;

let endTimer;
let returnWindow=SEPARATE_FADE_MS;
state.cancelEnd=()=>clearTimeout(endTimer);
state.remaining=()=>1000*(Math.min(limit,Number.isFinite(audio.duration)?audio.duration:Infinity)-audio.currentTime);
audio.fragmentTimeLeft=state.remaining;
audio.adriPlaying=()=>active===state&&state.wantsPlay&&!audio.paused&&!audio.ended&&!audio.error;

function monitor(){
  clearTimeout(endTimer);
  if(active!==state||audio.paused||audio.seeking||!state.wantsPlay||closing)return;
  const left=state.remaining();
  if(!Number.isFinite(left))return;
  if(left<=12){
    clipFinished=true;
    state.wantsPlay=false;
    state.ending=false;
    audio.pause();
    if(Number.isFinite(limit)&&limit<audio.duration)audio.currentTime=limit;
    if(audible!==bg)resumeBg();
    return;
  }
  if(left<=returnWindow+12&&!state.ending){
    state.ending=true;
    resumeBg(left);
  }
  if(left<returnWindow+1100)endTimer=setTimeout(monitor,Math.max(20,state.ending?left:left-returnWindow));
}
function ready(){
  if(!audio.adriPlaying()||closing||audio.seeking||state.ending||audio.readyState<3)return;
  if(audible!==audio){
    returnWindow=Math.min(SEPARATE_FADE_MS,Math.max(30,state.remaining()/2));
    mixTo(audio,returnWindow);
    refresh();
  }
  monitor();
}
function stopped(){
  if(active!==state||!state.wantsPlay||closing)return;
  state.cancelEnd();
  state.wantsPlay=false;
  state.ending=false;
  resumeBg();
  refresh();
}
audio.adriSeek=position=>{
  if(active!==state)return;
  limit=Infinity;clipFinished=false;state.ending=false;
  state.cancelEnd();
  audio.currentTime=position;
};
audio.adriPlay=()=>{
  if(closing||active!==state)return Promise.resolve();
  cancelPending();
  bgPausedByPage=false;
  if(clipFinished||audio.currentTime>=limit){limit=Infinity;clipFinished=false;}
  if(audio.ended){limit=Infinity;audio.currentTime=0;}
  state.wantsPlay=true;state.ending=false;audio.muted=false;
  if(!audio.paused){ready();return Promise.resolve();}
  const playback=audio.play();
  if(!audio.paused && !audio.seeking && audio.readyState>=3)ready();
  else leadIn(audio);
  return playback.then(ready).catch(err=>{
    if(active===state&&audio.paused)stopped();
    throw err;
  });
};
audio.adriPause=()=>{
  if(active!==state)return;
  state.cancelEnd();
  state.wantsPlay=false;
  state.ending=false;
  resumeBg(Math.min(FADE_MS,Math.max(30,state.remaining())));
};
audio.addEventListener('playing',ready);
audio.addEventListener('seeked',ready);
audio.addEventListener('timeupdate',monitor);
audio.addEventListener('pause',()=>{if(audio.paused)stopped();});
audio.addEventListener('ended',stopped);
audio.addEventListener('error',()=>{notice.hidden=false;stopped();});
audio.adriPlay().catch(err=>{
  if(err.name!=='AbortError'&&active===state)audio.dispatchEvent(new Event('playblocked'));
});
}
document.querySelectorAll('.song-play').forEach(button=>{button.addEventListener('click',()=>open(button));const details=button.closest('details');details?.addEventListener('toggle',()=>{if(active?.button===button&&!details.open)close();});});
const revealed=document.getElementById('revealed');if(revealed)new MutationObserver(()=>{if(revealed.hidden)close();}).observe(revealed,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('cg-audio-open',()=>{cgOpen=true;close(false);pauseBg();});document.addEventListener('cg-audio-close',()=>{cgOpen=false;resumeBg();});document.addEventListener('yt-modal-open',()=>{ytOpen=true;close(false);pauseBg(true);});
document.addEventListener('yt-modal-close',()=>{ytOpen=false;resumeBg();});
function silenceAll(){
  closing=true;
  clearTimeout(mixTimer);mixTimer=0;
  bgPausedByPage=true;
  blocked=false;
  cancelPending();
  audible=null;
  if(active)active.wantsPlay=false;
  for(const audio of musicPlayers){
    cancelFade(audio);
    setLevel(audio,0);
    audio.pause();
    if(audio!==bg&&audio!==active?.audio)dispose(audio);
  }
  if(soundContext && soundContext.state==='running')soundContext.suspend().catch(()=>{});
  refresh();
}
function updateVisibility(){
  if(document.hidden)silenceAll();
  else { closing=false; refresh(); }
}
window.addEventListener('pagehide',silenceAll,true);
window.addEventListener('pageshow',updateVisibility,true);
document.addEventListener('visibilitychange',updateVisibility,true);
refresh();
})();
