(()=>{
const cover=document.getElementById('cover'),panel=document.getElementById('revealed'),end=panel.querySelector('.end'),signature=end.querySelector('.signature');
const stars = document.createElement('div');
stars.className = 'artisan-stars';
stars.setAttribute('aria-hidden', 'true');
document.body.append(stars);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const guide=document.getElementById('entry-guide');
const readerOverlay=document.getElementById('pdf-dialog');
function resting(){return document.hidden || reduce.matches || guide.open || readerOverlay.open || document.documentElement.classList.contains("in-cinema") || document.documentElement.classList.contains('light-fx');}
let starTimer;function scheduleStar(){clearTimeout(starTimer);if(resting())return;starTimer=setTimeout(()=>{if(!resting()){const star=document.createElement('i');star.className='artisan-star';star.style.left=(5+Math.random()*85)+'%';star.style.top=(5+Math.random()*80)+'%';stars.append(star);setTimeout(()=>star.remove(),2300);}scheduleStar();},1800+Math.random()*2600);}
document.addEventListener('adri-overlay-change',scheduleStar);
scheduleStar();document.addEventListener('visibilitychange',scheduleStar);
reduce.addEventListener?.('change',scheduleStar);
guide.addEventListener('close',scheduleStar);
function tactile(ms){if(!reduce.matches && matchMedia('(pointer:coarse)').matches){try{navigator.vibrate?.(ms);}catch{}}}
document.addEventListener('adri-wax-open',()=>tactile(22));
document.addEventListener('adri-page-turn',()=>tactile(8));
const visibleTilt=new Set();const tiltEls=[cover.querySelector('.envelope'),...panel.querySelectorAll('.vinyl-deck')];if('IntersectionObserver' in window){const io=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)visibleTilt.add(e.target);else visibleTilt.delete(e.target);}});tiltEls.forEach(el=>io.observe(el));}else tiltEls.forEach(el=>visibleTilt.add(el));let base=null,lastTilt=0;function orientation(e){if(!visibleTilt.size||resting()||document.body.classList.contains('perf-scrolling')||document.hidden||e.beta==null||e.gamma==null||performance.now()-lastTilt<45)return;lastTilt=performance.now();if(!base)base=[e.beta,e.gamma];const clamp=v=>Math.max(-7,Math.min(7,v));for(const el of visibleTilt){if(el.classList.contains('envelope')){el.style.setProperty('--cast-x',clamp((e.gamma-base[1])*.35)+'px');el.style.setProperty('--cast-y',clamp((e.beta-base[0])*.25)+'px');}el.style.setProperty('--tilt-x',clamp((e.beta-base[0])*.25)+'deg');el.style.setProperty('--tilt-y',clamp((e.gamma-base[1])*.35)+'deg');}}
function startTilt() {
  const sensor = window.DeviceOrientationEvent;
  if (reduce.matches || !matchMedia('(pointer:coarse)').matches || !sensor || typeof sensor.requestPermission === 'function') return;
  window.addEventListener('deviceorientation', orientation, {passive: true});
}
document.getElementById('entry-guide').addEventListener('close',startTilt,{once:true});window.addEventListener('orientationchange',()=>{base=null;});

})();
