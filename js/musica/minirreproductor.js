(()=>{
const $=s=>document.querySelector(s), panel=$('#revealed'), tracks=[...document.querySelectorAll('.track')];
if(!panel||!tracks.length)return;

const dust=document.createElement('div');dust.id='fusion-dust';dust.setAttribute('aria-hidden','true');
for(let i=0;i<7;i++){const star=document.createElement('i');star.textContent=i%3?'·':'✦';star.style.cssText=`left:${(i*37+9)%100}%;top:${(i*23+4)%100}%;font-size:${10+i%4*3}px;animation-delay:-${i%9}s`;dust.append(star);}document.body.prepend(dust);
const mini=document.createElement('aside');mini.id='fusion-mini';mini.hidden=true;mini.setAttribute('aria-label','Reproductor de canciones');mini.innerHTML='<img decoding="async" alt=""><div id="fusion-mini-info"><button type="button" id="fusion-mini-title" aria-expanded="false" aria-controls="mini-transport mini-seek"></button><span id="fusion-mini-time"></span></div><div class="fusion-transport" id="mini-transport"><button class="fusion-button" type="button" data-action="prev" aria-label="Canción anterior">‹</button><button class="fusion-button" type="button" data-action="play" aria-label="Pausar o reproducir">Ⅱ</button><button class="fusion-button" type="button" data-action="next" aria-label="Canción siguiente">›</button><button class="fusion-button" type="button" data-action="close" aria-label="Cerrar reproductor">×</button><button class="fusion-button" type="button" data-action="mute" aria-label="Silenciar">♪</button></div><div class="fusion-seek" id="mini-seek"><input type="range" min="0" max="100" step="0.1" value="0" aria-label="Posición de reproducción"><span class="fusion-message" role="status"></span></div>';document.body.append(mini);
let current=null;const seek=mini.querySelector("input"),message=mini.querySelector(".fusion-message");let dragging=false;
const fold = document.createElement('button');
fold.type = 'button';
fold.className = 'mini-fold';
fold.setAttribute('aria-expanded', 'false');
fold.setAttribute('aria-controls', 'mini-transport mini-seek');
fold.setAttribute('aria-label', 'Controles del reproductor');
fold.textContent = '⌃';
mini.append(fold);
function setMiniExpanded(expanded) {
  mini.classList.toggle('expanded', expanded);
  fold.setAttribute('aria-expanded', String(expanded));
  miniTitle.setAttribute('aria-expanded', String(expanded));
  fold.textContent = expanded ? '⌄' : '⌃';
}
function toggleMini() { setMiniExpanded(!mini.classList.contains('expanded')); }
fold.onclick = toggleMini;
mini.addEventListener('click', event => {
  if (matchMedia('(max-width: 640px)').matches && !event.target.closest('#fusion-mini-title') && event.target.closest('img,#fusion-mini-info')) toggleMini();
});
const miniImg=mini.querySelector('img'),miniTitle=$('#fusion-mini-title'),miniTime=$('#fusion-mini-time'),miniPlay=mini.querySelector('[data-action="play"]'),miniMute=mini.querySelector('[data-action="mute"]');
miniTitle.onclick = toggleMini;
const trackAngles = new WeakMap();
const miniAngles = new WeakMap();
const trackRefs = new WeakMap();
const coastingTracks = new Map();
const visibleTracks = new Set();
const hasIO = 'IntersectionObserver' in window;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const RECORD_SPEED = 200; // 33 1/3 RPM, degrees per second
if (hasIO) {
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        visibleTracks.add(entry.target);
        applyDiscAngle(entry.target, trackAngles.get(entry.target) || 0, true);
      } else {
        visibleTracks.delete(entry.target);
      }
    }
  }, { rootMargin: '120px 0px' });
  tracks.forEach(t => io.observe(t));
} else {
  tracks.forEach(t => visibleTracks.add(t));
}
let vinylTrack = null, ytTrack = null, vinylPlaying = false, vinylAngle = 0, miniAngle = 0, vinylSpeed = 0, vinylSweep = 0, vinylTargetSweep = 0, vinylRaf = 0, vinylLast = 0, lastMuted = null;
const pdTracks = {
  2: { title: 'Interstellar X Experience (Tony Ann - The Interstellar Experience)', cover: 'assets/imagenes/portadas/fondo-3.jpg' },
  3: { title: 'Jamie Duffy - Solas', cover: 'assets/imagenes/portadas/fondo-4.jpg' },
  0: { title: 'Kanye West - Runaway (EPIC)｜Dreaming Piano cover', cover: 'assets/imagenes/portadas/fondo-5.jpg' },
  7: { title: 'Sia - Snowman', cover: 'assets/imagenes/portadas/fondo-7.jpg' }
};
const pdOrder = [2, 3, 0, 7];
let pdIndex = null, pdMiniAngle = 0;
function pdSpinning() {
  return pdIndex !== null && !panel.hidden && !mini.hidden && current?.adriPlaying() && !current.paused;
}

function getTrackRefs(track) {
  let refs = trackRefs.get(track);
  if (!refs) {
    refs = {
      disc: track.querySelector('.record.cover-art'),
      armWobble: track.querySelector('.tonearm .arm-wobble'),
      coverSrc: track.querySelector('.cover-art img')?.src || '',
      title: track.querySelector('h3')?.textContent || '',
      lastWobble: 0
    };
    trackRefs.set(track, refs);
  }
  if (!refs.armWobble) refs.armWobble = track.querySelector('.tonearm .arm-wobble');
  return refs;
}

function applyDiscAngle(track, angle, force = false) {
  trackAngles.set(track, angle);
  if (!force && hasIO && !visibleTracks.has(track)) return;
  const refs = getTrackRefs(track);
  const { disc } = refs;
  refs.sheen ||= track.querySelector('.vinyl-sheen');
  if (refs.sheen && !reducedMotion.matches) {
    const phase = angle * Math.PI / 180;
    refs.sheen.style.transform = 'rotate(' + (Math.sin(phase) * 6 + Math.sin(2*phase) * 1.8).toFixed(2) + 'deg)';
  }
  if (disc) disc.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
}

function applyArmWobble(track, deg, force = false) {
  const refs = getTrackRefs(track);
  if (!refs.armWobble) return;
  if (!force && hasIO && !visibleTracks.has(track)) return;
  if (!force && Math.abs(deg - refs.lastWobble) < 0.02) return;
  refs.lastWobble = deg;
  refs.armWobble.style.transform = deg === 0 ? 'rotate(0deg)' : 'rotate(' + deg.toFixed(2) + 'deg)';
}

function applyMiniAngle(track, angle) {
  if (track) miniAngles.set(track, angle);
  if (!mini.hidden && miniImg) miniImg.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
}

function stepVinyl(now) {
  vinylRaf = 0;
  const dt = Math.min(0.05, Math.max(0, (now - vinylLast) / 1000));
  vinylLast = now;

  for (const [oldTrack, state] of coastingTracks) {
    state.speed += (0 - state.speed) * Math.min(1, dt * 2.1);
    if (state.speed < 0.25) {
      coastingTracks.delete(oldTrack);
      applyArmWobble(oldTrack, 0, true);
    } else {
      state.angle = (state.angle + state.speed * dt) % 360;
      state.miniAngle = (state.miniAngle + state.speed * 0.45 * dt) % 360;
      applyDiscAngle(oldTrack, state.angle);
      miniAngles.set(oldTrack, state.miniAngle);
    }
  }

  let activeRunning = false;
  if (vinylTrack) {
    const target = vinylPlaying ? RECORD_SPEED : 0;
    vinylSpeed += (target - vinylSpeed) * Math.min(1, dt * (vinylPlaying ? 2.0 : 1.65));
    if (vinylSpeed >= 0.25 || vinylPlaying) {
      activeRunning = true;
      vinylAngle = (vinylAngle + vinylSpeed * dt) % 360;
      miniAngle = (miniAngle + vinylSpeed * 0.45 * dt) % 360;
      applyDiscAngle(vinylTrack, vinylAngle);
      applyMiniAngle(vinylTrack, miniAngle);
      const sweepGoal = vinylPlaying ? vinylTargetSweep : 0;
      vinylSweep += (sweepGoal - vinylSweep) * Math.min(1, dt * 2.5);
      const breathe = vinylPlaying ? Math.sin(now * 0.00349) * 0.15 * (vinylSpeed / RECORD_SPEED) : 0;
      applyArmWobble(vinylTrack, vinylSweep + breathe);
    } else {
      vinylSpeed = 0;
      vinylSweep = 0;
      applyDiscAngle(vinylTrack, vinylAngle, true);
      applyMiniAngle(vinylTrack, miniAngle);
      applyArmWobble(vinylTrack, 0, true);
    }
  }

  let pdRunning = false;
  if (pdSpinning()) {
    pdRunning = true;
    pdMiniAngle = (pdMiniAngle + RECORD_SPEED * 0.45 * dt) % 360;
    if (miniImg) miniImg.style.transform = 'rotate(' + pdMiniAngle.toFixed(2) + 'deg)';
  }

  if (!document.hidden && !reducedMotion.matches && (activeRunning || coastingTracks.size > 0 || pdRunning)) {
    vinylRaf = requestAnimationFrame(stepVinyl);
  }
}

function ensureVinylSpin() {
  if (document.hidden || reducedMotion.matches || vinylRaf || (!vinylPlaying && vinylSpeed <= 0 && coastingTracks.size === 0 && !pdSpinning())) return;
  vinylLast = performance.now();
  vinylRaf = requestAnimationFrame(stepVinyl);
}

function updateVinyl(track, audio) {
  const activeTrack = track || ytTrack;
  if (vinylTrack !== activeTrack) {
    if (vinylTrack) {
      vinylTrack.classList.remove('vinyl-engaged', 'fusion-playing');
      applyArmWobble(vinylTrack, 0, true);
      if (vinylSpeed > 0.25) {
        coastingTracks.set(vinylTrack, { angle: vinylAngle, miniAngle, speed: vinylSpeed });
      } else {
        applyDiscAngle(vinylTrack, vinylAngle, true);
        miniAngles.set(vinylTrack, miniAngle);
      }
    }
    vinylTrack = activeTrack;
    if (activeTrack && coastingTracks.has(activeTrack)) {
      const resumed = coastingTracks.get(activeTrack);
      coastingTracks.delete(activeTrack);
      vinylAngle = resumed.angle;
      miniAngle = resumed.miniAngle;
      vinylSpeed = resumed.speed;
    } else {
      vinylAngle = activeTrack ? (trackAngles.get(activeTrack) || 0) : 0;
      miniAngle = activeTrack ? (miniAngles.get(activeTrack) || 0) : 0;
      vinylSpeed = 0;
    }
    vinylSweep = 0;
    activeTrack?.classList.add('vinyl-engaged');
    if (activeTrack) applyMiniAngle(activeTrack, miniAngle);
  }
  if (!activeTrack) {
    vinylPlaying = false;
    if (coastingTracks.size > 0) ensureVinylSpin();
    return;
  }

  let progress = 0.12;
  let playing = false;
  if (audio && track) {
    progress = Number.isFinite(audio.duration) && audio.duration > 0
      ? Math.max(0, Math.min(1, audio.currentTime / audio.duration))
      : 0;
    playing = !audio.paused && !audio.ended && !audio.error && (audio.adriPlaying?.() ?? true);
  } else if (ytTrack === activeTrack) {
    playing = true;
  }

  // Match the groove radius as the stylus travels on its pivot arc.
  vinylTargetSweep = 18 * progress + .55 * Math.sin(progress * Math.PI);
  vinylPlaying = playing;
  activeTrack.classList.toggle('fusion-playing', playing);
  mini.classList.toggle('is-playing', playing);
  if (reducedMotion.matches) applyArmWobble(activeTrack, playing ? vinylTargetSweep : 0, true);
  else if (playing || vinylSpeed > 0 || coastingTracks.size > 0) ensureVinylSpin();
}
function fmt(n){n=Math.floor(Number(n)||0);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function update(){
  const audio = panel.querySelector('.song-player audio, #postscript-player audio');
  if (current !== audio) {
    message.textContent = '';
    if (!audio) setMiniExpanded(false);
  }
  current = audio;
  pdIndex = audio?.dataset.postscript === undefined ? null : Number(audio.dataset.postscript);
  const card = audio?.closest('.track');
  mini.hidden = !audio || panel.hidden;
  document.body.classList.toggle('fusion-mini-open', !mini.hidden);
  updateVinyl(mini.hidden ? null : card, audio);
  if (mini.hidden) return;
  const refs = card ? getTrackRefs(card) : pdTracks[pdIndex];
  const cover = card ? refs.coverSrc : refs.cover;
  if (miniImg.getAttribute('src') !== cover) miniImg.src = cover;
  if (card) applyMiniAngle(card,miniAngle);
  else {
    miniImg.style.transform = 'rotate(' + pdMiniAngle.toFixed(2) + 'deg)';
    mini.classList.toggle('is-playing', Boolean(pdSpinning()));
    if (pdSpinning()) ensureVinylSpin();
  }
  if (miniTitle.textContent !== refs.title) {
    miniTitle.textContent = refs.title;
  }
  const value=fmt(audio.currentTime)+(Number.isFinite(audio.duration)?' / '+fmt(audio.duration):'');if(miniTime.textContent!==value)miniTime.textContent=value;const isPlaying=audio.adriPlaying?audio.adriPlaying():!audio.paused,label=isPlaying?'Ⅱ':'▶';if(miniPlay.textContent!==label){miniPlay.textContent=label;miniPlay.setAttribute('aria-label',isPlaying?'Pausar':'Reproducir');}if(lastMuted!==audio.muted){lastMuted=audio.muted;miniMute.textContent=audio.muted?'🔇':'♪';miniMute.setAttribute('aria-label',audio.muted?'Activar sonido':'Silenciar');miniMute.setAttribute('aria-pressed',String(audio.muted));}seek.disabled=!Number.isFinite(audio.duration)||audio.duration<=0;if(!dragging&&!seek.disabled)seek.value=100*audio.currentTime/audio.duration;}
for(const ev of ['play','playing','pause','waiting','ended','timeupdate','loadedmetadata','durationchange','seeking','seeked','error','playblocked'])panel.addEventListener(ev,update,true);
new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'?r.target===panel||r.target.matches('.song-player'):Array.from(r.addedNodes).concat(Array.from(r.removedNodes)).some(n=>n.nodeType===1&&(n.matches('audio,.song-player')||n.querySelector('audio,.song-player')))))update();}).observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
mini.addEventListener('click',e=>{const action=e.target.dataset.action;if(!current||!action)return;const card=current.closest('.track');if(action==='play'){if(current.adriPlaying?!current.adriPlaying():current.paused){current.muted=false;message.textContent='';(current.adriPlay?current.adriPlay():current.play()).catch(()=>{message.textContent='Pulsa reproducir para activar el sonido.';});}else if(current.adriPause)current.adriPause();else current.pause();}else if(action==='mute'){current.muted=!current.muted;}else if(action==='close'){if(card)card.querySelector('.song-play[aria-expanded="true"]')?.click();else panel.querySelector('.postscript-funds [aria-pressed="true"]')?.click();}else if(pdIndex!==null){
  const pos=pdOrder.indexOf(pdIndex);
  const next=pdOrder[(pos+(action==='next'?1:-1)+pdOrder.length)%pdOrder.length];
  panel.querySelector('.postscript-funds [data-background="'+next+'"]').click();
}else{const i=tracks.indexOf(card)+(action==='next'?1:-1);const target=tracks[(i+tracks.length)%tracks.length];const details=target.querySelector('details');if(details)details.open=true;target.querySelector('.song-play')?.click();}update();});
seek.addEventListener('pointerdown',()=>dragging=true);seek.addEventListener('input',()=>{if(current&&Number.isFinite(current.duration)){const position=Number(seek.value)/100*current.duration;if(current.adriSeek)current.adriSeek(position);else current.currentTime=position;}});seek.addEventListener('change',()=>{dragging=false;update();});seek.addEventListener('pointercancel',()=>{dragging=false;update();});panel.addEventListener('playblocked',()=>{message.textContent='Pulsa reproducir para activar el sonido.';},true);panel.addEventListener('playing',()=>{message.textContent='';},true);
document.addEventListener('yt-modal-open',e=>{pdIndex=null;ytTrack=e.detail?.track||null;update();});
document.addEventListener('yt-modal-close',()=>{ytTrack=null;update();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(vinylRaf);vinylRaf=0;}else{update();ensureVinylSpin();}});
if(reducedMotion.addEventListener)reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){cancelAnimationFrame(vinylRaf);vinylRaf=0;}update();});
document.addEventListener('cg-audio-open',()=>{if(pdIndex!==null){pdIndex=null;update();}});
update();
})();
