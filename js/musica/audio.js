(()=>{
const files=['assets/audio/fondo/fondo-1.webm','assets/audio/fondo/fondo-2.mp3','assets/audio/fondo/fondo-3.m4a','assets/audio/fondo/fondo-4.webm','assets/audio/fondo/fondo5-6.m4a','assets/audio/fondo/fondo5-6.m4a','assets/audio/fondo/fondo-6.mp3','assets/audio/fondo/si-no.mp3'];
const songs={'66IRBm1bKJY':'assets/audio/canciones/se-de-ti.m4a','RDul2PPB2LE':'assets/audio/canciones/especial-bb.mp3','gavOTxXGUJw':'assets/audio/canciones/contigo.m4a','jqDEKHwpOJ0':'assets/audio/canciones/que-bonito-es-querer.mp3','XH9jnG1Ylwc':'assets/audio/canciones/el-principio-de-algo.m4a'};
const bgOrder=[1,4,2,3,0,6,7], bgStarts=[3,25,3,4,16,565,0,0], bgEnds=[Infinity,Infinity,Infinity,Infinity,55,725,Infinity,Infinity];
let bg=new Audio(), standby=null, standbyIndex=-1;bg.preload='auto';bg.volume=0;
let bgIndex=4,bgEnding=false;
function loadBackground(i){bgIndex=i;bgEnding=false;const start=bgStarts[i];bg.src=files[i]+'#t='+start;bg.load();}
loadBackground(bgIndex);
const toggle=document.getElementById('background-music-toggle'),select=document.getElementById('background-music-select'),status=document.getElementById('background-music-status');
let enabled=true,active=null,blocked=false,bgRequest=0,ytOpen=false,closing=document.hidden;
let bgPausedByPage=document.hidden;
const musicPlayers=new Set();
let cgOpen=false;function occupied(){return ytOpen || cgOpen || !!(active && active.wantsPlay);}
function refresh(){toggle.textContent=enabled&&bgPausedByPage?'♫ Reanudar fondo':enabled?'♫ Fondo: activado':'♫ Fondo: desactivado';toggle.setAttribute('aria-pressed',String(enabled&&!bgPausedByPage));const msg=!enabled?'':occupied()?'Fondo en pausa':bg.error?'Error de audio':blocked?'Activa el sonido':'';const detail=!enabled?'':occupied()?'Pausado mientras escuchas una canción':bg.error?'No se ha podido cargar el fondo':blocked?'Pulsa para activar el sonido':'';if(status.textContent!==msg)status.textContent=msg;status.title=detail;status.setAttribute('aria-label',detail);document.dispatchEvent(new Event('adri-bg-update'));}
const fades=new WeakMap(), levels=new WeakMap(), gains=new WeakMap();
const FADE_MS=1200;
let soundContext=null;
levels.set(bg,0);
function unlockSound(){try{if(closing||document.hidden||location.protocol==='file:')return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!soundContext)soundContext=new AC();if(soundContext.state!=='running')soundContext.resume().then(()=>{gainFor(bg);}).catch(()=>{});else gainFor(bg);}catch{}}
for(const type of ['pointerdown','pointerup','touchend','click','keydown'])document.addEventListener(type,unlockSound,{capture:true,passive:true});
function gainFor(audio){if(gains.has(audio))return gains.get(audio);if(!soundContext||soundContext.state!=='running')return null;try{const node=soundContext.createGain();node.gain.value=levels.get(audio)??audio.volume;const source=soundContext.createMediaElementSource(audio);source.connect(node);node.connect(soundContext.destination);audio.volume=1;gains.set(audio,node);if(audio.dataset.musicFragment==='true')window.adriEstrellas?.conectar(audio,node);return node;}catch{return null;}}
function setLevel(audio,value){value=Math.max(0,Math.min(1,value));levels.set(audio,value);const node=gainFor(audio);if(node){const now=soundContext.currentTime;node.gain.cancelScheduledValues(now);node.gain.setValueAtTime(value,now);}else audio.volume=value;}
window.adriSetLevel=setLevel;
window.adriFade=fade;
function cancelFade(audio){const f=fades.get(audio);if(!f)return;cancelAnimationFrame(f.frame);clearTimeout(f.timer);const t=Math.min(1,Math.max(0,(performance.now()-f.start)/f.duration));const value=f.from+(f.target-f.from)*t;fades.delete(audio);setLevel(audio,value);f.resolve(false);}
function fade(audio,target,duration=FADE_MS){const prior=fades.get(audio);if(prior&&prior.target===target)return prior.promise;cancelFade(audio);const from=levels.get(audio)??audio.volume;const node=gainFor(audio);if(Math.abs(from-target)<.002||!duration){setLevel(audio,target);return Promise.resolve(true);}const f={frame:0,timer:0,start:performance.now(),duration,from,target};f.promise=new Promise(resolve=>{f.resolve=resolve;});fades.set(audio,f);function finish(){if(fades.get(audio)!==f)return;fades.delete(audio);setLevel(audio,target);f.resolve(true);}if(node){const now=soundContext.currentTime;node.gain.cancelScheduledValues(now);node.gain.setValueAtTime(from,now);node.gain.linearRampToValueAtTime(target,now+duration/1000);f.timer=setTimeout(finish,duration);}else{
  function step(now){
    if(fades.get(audio)!==f)return;
    const progress=Math.max(0,Math.min(1,(now-f.start)/duration));
    setLevel(audio,from+(target-from)*progress);
    if(progress<1)f.frame=requestAnimationFrame(step);
    else finish();
  }
  f.frame=requestAnimationFrame(step);
}return f.promise;}
function pauseBg(){const req=++bgRequest,deck=bg;fade(deck,0).then(ok=>{if(ok&&req===bgRequest&&deck===bg)deck.pause();});refresh();}
function resumeBg(){if(closing||bgPausedByPage)return;if(!enabled||occupied()){pauseBg();return;}if(bg.currentTime>=bgEnds[bgIndex]){nextBackground();return;}const req=++bgRequest;bgEnding=false;bg.muted=false;if(bg.paused)setLevel(bg,0);bg.play().then(()=>{if(req===bgRequest){blocked=false;fade(bg,1);refresh();}}).catch(()=>{if(req===bgRequest){blocked=true;refresh();}});}
function nextIndex(){return bgOrder[(bgOrder.indexOf(bgIndex)+1)%bgOrder.length];}
function prepare(i){if(standby&&standbyIndex===i)return standby;if(standby){standby.pause();standby.removeAttribute('src');standby.load();}standby=new Audio();standby.preload='auto';setLevel(standby,0);standbyIndex=i;standby.src=files[i]+'#t='+bgStarts[i];standby.addEventListener('loadedmetadata',()=>{if(Number.isFinite(standby?.duration)&&standbyIndex===i&&standby.duration>bgStarts[i])standby.currentTime=bgStarts[i];},{once:true});return standby;}
let switching=false;
function retire(audio){fade(audio,0).then(()=>{audio.pause();audio.removeAttribute('src');audio.load();musicPlayers.delete(audio);});}
async function choose(i){if(closing)return;if(i===bgIndex&&!switching){select.value=String(i);resumeBg();return;}const req=++bgRequest;switching=true;select.value=String(i);blocked=false;const old=bg, incoming=prepare(i);standby=null;standbyIndex=-1;bg=incoming;bgIndex=i;bgEnding=false;bindBackground(incoming);if(bgPausedByPage||!enabled||occupied()){retire(old);switching=false;prepare(nextIndex());refresh();return;}try{await incoming.play();if(req!==bgRequest||bg!==incoming){retire(old);if(bg!==incoming)retire(incoming);else if(!enabled||occupied())pauseBg();return;}fade(incoming,1);retire(old);}catch{retire(old);if(bg===incoming&&req===bgRequest){blocked=true;refresh();}}finally{if(bg===incoming){switching=false;prepare(nextIndex());refresh();}}}
function setBackgroundEnabled(value){
  bgPausedByPage=false;
  blocked=false;
  enabled=Boolean(value);
  enabled?resumeBg():pauseBg();
  refresh();
}
toggle.addEventListener('click',()=>{
  setBackgroundEnabled(!enabled||bgPausedByPage||(blocked&&!occupied()));
});
select.addEventListener('change',()=>{bgPausedByPage=false;choose(Number(select.value));});
document.querySelectorAll('.postscript-funds [data-background]').forEach(button => {
  button.addEventListener('click', () => open(button));
});
window.adriBgControl={getAudio:()=>bg,isPlaying:()=>enabled&&!occupied()&&!bg.paused&&!bg.ended&&!bg.error,isBlocked:()=>blocked,setEnabled:setBackgroundEnabled,choose(i){close(false);bgPausedByPage=false;enabled=true;choose(i);}};
function nextBackground(){if(!closing&&!bgPausedByPage&&!switching&&bgIndex===Number(select.value)){choose(nextIndex());}}
function bindBackground(deck){musicPlayers.add(deck);for(const ev of ['play','playing','pause','waiting','ended','timeupdate','loadedmetadata','durationchange','seeking','seeked','error'])deck.addEventListener(ev,()=>{if(deck===bg)document.dispatchEvent(new Event('adri-bg-update'));});deck.addEventListener('loadedmetadata',()=>{if(deck!==bg)return;const start=bgStarts[bgIndex];if(Number.isFinite(deck.duration)&&deck.duration>start&&Math.abs(deck.currentTime-start)>.5)deck.currentTime=start;});deck.addEventListener('timeupdate',()=>{if(deck!==bg||deck.paused||!enabled||occupied()||switching)return;const end=Math.min(bgEnds[bgIndex],Number.isFinite(deck.duration)?deck.duration:Infinity);if(end-deck.currentTime<=FADE_MS/1000)nextBackground();});deck.addEventListener('ended',()=>{if(deck===bg&&enabled&&!occupied())nextBackground();});deck.addEventListener('error',()=>{if(deck===bg)refresh();});}
bindBackground(bg);prepare(nextIndex());
// Retry in the browser's gesture handler when autoplay needs user interaction.
function retryBackground(event){
  if(event.target.closest?.('#background-music-toggle,#background-music-select,.song-play,#fusion-mini,.postscript-funds'))return;
  if(enabled&&!occupied()&&bg.paused)resumeBg();
}
for(const type of ['pointerup','touchend','click','keydown']){
  document.addEventListener(type,retryBackground,{capture:true,passive:true});
}
let outgoing=null;function flushOutgoing(){if(outgoing){retire(outgoing);outgoing=null;}}function close(resume=true,hold=false){flushOutgoing();if(!active){if(resume)resumeBg();return;}const old=active;active=null;old.panel.replaceChildren();old.panel.hidden=true;if(old.button.hasAttribute('data-background'))old.button.setAttribute('aria-pressed','false');else{old.button.setAttribute('aria-expanded','false');old.button.textContent=old.label;}if(hold)outgoing=old.audio;else retire(old.audio);if(resume)resumeBg();}
function open(button){if(closing)return;if(active?.button===button){close();return;}close(false,true);const panel=document.getElementById(button.getAttribute('aria-controls'));const audio=document.createElement('audio');musicPlayers.add(audio);if(button.hasAttribute('data-end') && button.dataset.full!=='true')audio.dataset.musicFragment='true';audio.controls=false;audio.preload='auto';setLevel(audio,0);audio.muted=false;audio.setAttribute('aria-label','Reproductor de audio');const pdIndex = button.dataset.background;
const start = pdIndex === undefined ? Number(button.dataset.start)||0 : bgStarts[pdIndex];
const file = pdIndex === undefined ? button.dataset.audio||songs[button.dataset.video] : files[pdIndex];
if (pdIndex !== undefined) audio.dataset.postscript = pdIndex;
audio.src=file+(start?'#t='+start:'');if(pdIndex===undefined)panel.classList.add('audio-only');const state={button,panel,audio,label:button.textContent,wantsPlay:true,ending:false};active=state;panel.hidden=false;panel.append(audio);if(pdIndex!==undefined)button.setAttribute('aria-pressed','true');else{button.setAttribute('aria-expanded','true');button.textContent='Cerrar reproductor';}const notice=document.createElement('p');notice.className='audio-notice';notice.hidden=true;notice.textContent=pdIndex===undefined?'No se ha podido cargar el audio. Puedes utilizar el enlace de YouTube.':'No se ha podido cargar la canción.';panel.append(notice);
const finish=button.dataset.end===undefined?Infinity:Number(button.dataset.end);
let limit=finish,clipFinished=false;
audio.adriPlaying=()=>active===state&&state.wantsPlay&&!audio.paused&&!audio.ended&&!audio.error;
audio.adriSeek=position=>{if(active!==state)return;limit=Infinity;clipFinished=false;state.ending=false;audio.currentTime=position;if(state.wantsPlay&&!audio.paused)fade(audio,1);};
audio.adriPlay=()=>{if(closing||active!==state)return Promise.resolve();cancelFade(audio);if(clipFinished||audio.currentTime>=limit){limit=Infinity;clipFinished=false;}if(audio.ended){limit=Infinity;audio.currentTime=0;}state.wantsPlay=true;state.ending=false;audio.muted=false;if(!audio.paused){pauseBg();flushOutgoing();fade(audio,1);return Promise.resolve();}return audio.play().then(()=>{if(active===state&&state.wantsPlay&&!closing&&!audio.paused)fade(audio,1);}).catch(err=>{if(active===state&&audio.paused){state.wantsPlay=false;resumeBg();}throw err;});};
function stop(){if(active!==state||(!audio.paused&&!audio.ended&&!audio.error))return;flushOutgoing();cancelFade(audio);setLevel(audio,0);state.wantsPlay=false;if(!closing)resumeBg();}
audio.adriPause=()=>{if(active!==state)return;state.wantsPlay=false;resumeBg();fade(audio,0).then(ok=>{if(ok&&!state.wantsPlay)audio.pause();});};
audio.addEventListener('play',()=>{if(active!==state||audio.paused||closing)return;state.wantsPlay=true;state.ending=false;if(clipFinished||audio.currentTime>=limit){limit=Infinity;clipFinished=false;}});audio.addEventListener('playing',()=>{if(active!==state||audio.paused||closing||!state.wantsPlay)return;if(pdIndex===undefined)bgPausedByPage=false;flushOutgoing();pauseBg();if(!state.ending)fade(audio,1);});audio.addEventListener('timeupdate',()=>{
 if(active!==state||audio.paused||audio.seeking||!state.wantsPlay)return;
 const effectiveEnd=Math.min(limit,Number.isFinite(audio.duration)?audio.duration:Infinity);
 if(!Number.isFinite(effectiveEnd))return;
 const remaining=effectiveEnd-audio.currentTime;
 if(remaining<=0){cancelFade(audio);setLevel(audio,0);clipFinished=true;state.wantsPlay=false;audio.pause();audio.currentTime=effectiveEnd;return;}
 if(remaining<=FADE_MS/1000&&!state.ending){state.ending=true;fade(audio,0,remaining*1000);state.wantsPlay=false;resumeBg();state.wantsPlay=true;}
});
audio.addEventListener('seeked',()=>{if(active!==state)return;if(!clipFinished&&(audio.currentTime<start-.25||audio.currentTime>limit+.25)){limit=Infinity;state.ending=false;if(!audio.paused&&state.wantsPlay)fade(audio,1);}else if(!audio.paused&&state.wantsPlay&&audio.currentTime<limit-FADE_MS/1000&&state.ending){state.ending=false;fade(audio,1);}});
audio.addEventListener('pause',stop);audio.addEventListener('ended',stop);audio.addEventListener('error',()=>{notice.hidden=false;stop();});audio.addEventListener('loadedmetadata',()=>{if(start&&Math.abs(audio.currentTime-start)>1)audio.currentTime=start;},{once:true});audio.play().catch(err=>{if(err.name!=='AbortError'&&active===state&&audio.paused){flushOutgoing();state.wantsPlay=false;resumeBg();audio.dispatchEvent(new Event('playblocked'));}});}
document.querySelectorAll('.song-play').forEach(button=>{button.addEventListener('click',()=>open(button));const details=button.closest('details');details?.addEventListener('toggle',()=>{if(active?.button===button&&!details.open)close();});});
const revealed=document.getElementById('revealed');if(revealed)new MutationObserver(()=>{if(revealed.hidden)close();}).observe(revealed,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('cg-audio-open',()=>{cgOpen=true;close(false);pauseBg();});document.addEventListener('cg-audio-close',()=>{cgOpen=false;resumeBg();});document.addEventListener('yt-modal-open',()=>{ytOpen=true;close(false);pauseBg(true);});
document.addEventListener('yt-modal-close',()=>{ytOpen=false;resumeBg();});
function silenceAll(){
  closing=true;
  bgPausedByPage=true;
  blocked=false;
  ++bgRequest;
  if(active)active.wantsPlay=false;
  for(const audio of musicPlayers){
    cancelFade(audio);
    setLevel(audio,0);
    audio.pause();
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
refresh();resumeBg();
})();
