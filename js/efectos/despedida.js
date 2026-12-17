(()=>{
const panel=document.getElementById('revealed'),end=panel.querySelector('.end');
const elements=[end.querySelector('h2'),end.querySelector(':scope > p'),end.querySelector('.signature')];
let timers=[];let active=false;
const parts=elements.map(el=>{
 const text=el.textContent;el.setAttribute('aria-label',text);el.classList.add('finale-ink');
 const measure=document.createElement('span');measure.className='ink-measure';measure.setAttribute('aria-hidden','true');measure.textContent=text;
 const live=document.createElement('span');live.className='ink-live';live.setAttribute('aria-hidden','true');
 const chars=[];for(const word of text.split(/(\s+)/)){if(!word)continue;if(/^\s+$/.test(word)){live.append(document.createTextNode(word));continue;}const w=document.createElement('span');w.className='ink-word';for(const letter of Array.from(word)){const c=document.createElement('span');c.className='ink-char';c.textContent=letter;w.append(c);chars.push(c);}live.append(w);}
 el.replaceChildren(measure,live);return chars;
});
const allChars=parts.flat();function reset(){if(!active&&!timers.length)return;timers.forEach(clearTimeout);timers=[];active=false;allChars.forEach(c=>c.classList.remove('ink-visible'));}
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
quiet.addEventListener?.('change',()=>{reset();schedule();});
function play(){if(active||panel.hidden)return;active=true;
 if(quiet.matches){allChars.forEach(c=>c.classList.add('ink-visible'));return;}
 let delay=80;parts.forEach((chars,i)=>{for(const c of chars){timers.push(setTimeout(()=>c.classList.add('ink-visible'),delay));delay+=i===0?48:i===1?23:155;}delay+=i===2?0:180;});}
// Observe only the actual greeting, not the much taller secret-game section.
function check(){if(panel.hidden){reset();return;}const first=elements[0].getBoundingClientRect(),last=elements[2].getBoundingClientRect(),h=window.innerHeight;if(first.top<h*.88&&last.bottom>h*.12){play();}else if(first.top>=h||last.bottom<=0){if(active)reset();}}
let pending=false;function schedule(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;check();});}}
window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);new MutationObserver(schedule).observe(panel,{attributes:true,attributeFilter:['hidden']});schedule();
})();
