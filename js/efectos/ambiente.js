(()=>{
const cover=document.getElementById('cover'),panel=document.getElementById('revealed'),end=panel.querySelector('.end'),signature=end.querySelector('.signature');
const stars = document.createElement('div');
stars.className = 'artisan-stars';
stars.setAttribute('aria-hidden', 'true');
document.body.append(stars);
let starTimer;function scheduleStar(){clearTimeout(starTimer);if(document.hidden)return;starTimer=setTimeout(()=>{if(!document.hidden){const star=document.createElement('i');star.className='artisan-star';star.style.left=(5+Math.random()*85)+'%';star.style.top=(5+Math.random()*80)+'%';stars.append(star);setTimeout(()=>star.remove(),2300);}scheduleStar();},1800+Math.random()*2600);}
scheduleStar();document.addEventListener('visibilitychange',scheduleStar);
document.addEventListener('adri-wax-open',()=>{try{navigator.vibrate?.(22);}catch{}});
const visibleTilt=new Set();const tiltEls=[cover.querySelector('.envelope'),...panel.querySelectorAll('.vinyl-deck')];if('IntersectionObserver' in window){const io=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)visibleTilt.add(e.target);else visibleTilt.delete(e.target);}});tiltEls.forEach(el=>io.observe(el));}else tiltEls.forEach(el=>visibleTilt.add(el));let base=null,lastTilt=0;function orientation(e){if(document.body.classList.contains('perf-scrolling')||document.hidden||e.beta==null||e.gamma==null||performance.now()-lastTilt<45)return;lastTilt=performance.now();if(!base)base=[e.beta,e.gamma];const clamp=v=>Math.max(-7,Math.min(7,v));for(const el of visibleTilt){el.style.setProperty('--tilt-x',clamp((e.beta-base[0])*.25)+'deg');el.style.setProperty('--tilt-y',clamp((e.gamma-base[1])*.35)+'deg');}}
function startTilt(){if(!matchMedia('(pointer:coarse)').matches||!window.DeviceOrientationEvent)return;const D=window.DeviceOrientationEvent;if(typeof D.requestPermission==='function'){D.requestPermission().then(v=>{if(v==='granted')window.addEventListener('deviceorientation',orientation,{passive:true});}).catch(()=>{});}else window.addEventListener('deviceorientation',orientation,{passive:true});}
document.getElementById('discover').addEventListener('click',startTilt,{once:true});window.addEventListener('orientationchange',()=>{base=null;});

})();
