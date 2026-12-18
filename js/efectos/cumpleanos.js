(()=>{
const panel=document.getElementById('revealed'),cover=document.getElementById('cover');
const tracks=[...panel.querySelectorAll('.track')];
// Associate existing paragraphs with the existing timestamp buttons, without editing any text.
const maps=new Map();
for(const track of tracks){let pending=[],entries=[];for(const node of track.querySelectorAll('.phrase-final,.song-play')){if(node.matches('.phrase-final'))pending.push(node);else{if(!node.dataset.full)entries.push({time:Number(node.dataset.start)||0,end:node.dataset.end===undefined?Infinity:Number(node.dataset.end),phrases:pending});pending=[];}}entries.sort((a,b)=>a.time-b.time);entries.forEach((entry,i)=>{const words=entry.phrases.reduce((n,p)=>n+p.textContent.trim().split(/\s+/).filter(Boolean).length,0);const next=entries[i+1]?.time??Infinity;if(!Number.isFinite(entry.end))entry.end=Math.min(next,entry.time+Math.max(4,words/2.5));});maps.set(track,entries);const eq=document.createElement('span');eq.className='music-eq';eq.hidden=true;eq.setAttribute('aria-hidden','true');for(let i=0;i<5;i++)eq.append(document.createElement('i'));track.querySelector('h3')?.append(eq);}

// Follow the existing cue intervals. Individual words are estimated within each cue.
function shadeCue(entry,lit,time){
  if(lit && !entry.words){
    entry.words=[];
    for(const phrase of entry.phrases){
      const walker=document.createTreeWalker(phrase,NodeFilter.SHOW_TEXT);
      const nodes=[];
      while(walker.nextNode())nodes.push(walker.currentNode);
      for(const node of nodes){
        const fragment=document.createDocumentFragment();
        for(const token of node.data.split(/(\s+)/)){
          if(!token.trim()){fragment.append(token);continue;}
          const word=document.createElement('span');
          word.className='cue-word';
          word.textContent=token;
          entry.words.push(word);
          fragment.append(word);
        }
        node.replaceWith(fragment);
      }
    }
  }
  if(!entry.words)return;
  const count=lit?Math.min(entry.words.length,1+Math.floor(entry.words.length*(time-entry.time)/(entry.end-entry.time))):0;
  if(count===entry.count)return;
  const previous=entry.count||0;
  entry.count=count;
  for(let i=Math.min(previous,count);i<Math.max(previous,count);i++)
    entry.words[i].classList.toggle('sung',i<count);
}
let previousTrack;
function sync(){
  const audio=panel.querySelector('.song-player audio');
  const track=audio?.closest('.track');
  const playing=!!audio&&!audio.paused&&!audio.ended&&!audio.error&&!audio.seeking&&audio.readyState>=3;
  const current=playing?track:null;
  function paint(t,active){
    if(!maps.has(t))return;
    const eq=t.querySelector('.music-eq');
    if(eq && eq.hidden===active)eq.hidden=!active;
    for(const entry of maps.get(t)){
      const lit=active && audio.currentTime>=entry.time && audio.currentTime<entry.end;
      shadeCue(entry,lit,audio?.currentTime);
      if(!!entry.lit===lit)continue;
      entry.lit=lit;
      for(const phrase of entry.phrases)phrase.classList.toggle('music-highlight',lit);
    }
  }
  if(previousTrack!==current)paint(previousTrack,false);
  paint(current,true);
  previousTrack=current;
}
for(const event of ['playing','play','pause','ended','timeupdate','seeked','seeking','loadeddata','canplay','error','waiting','stalled'])panel.addEventListener(event,sync,true);
new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'?r.target===panel||r.target.matches('.song-player'):Array.from(r.addedNodes).concat(Array.from(r.removedNodes)).some(n=>n.nodeType===1&&(n.matches('audio,.song-player')||n.querySelector('audio,.song-player')))))sync();}).observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
// Soft synthesized paper and wax sounds; no external assets or changes to the music players.
let soundContext;
function prepareSound() {
  if (!window.adriBgControl?.isEnabled()) return null;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  try {
    soundContext ??= new AudioContext();
    if (soundContext.state === 'suspended') soundContext.resume().catch(() => {});
    return soundContext;
  } catch {
    return null;
  }
}

function sound(kind) {
  const ctx = prepareSound();
  if (!ctx) return;
  const wax = kind === 'wax';
  const envelope = kind === 'envelope';
  const duration = wax ? .12 : envelope ? .43 : .28;
  const count = Math.ceil(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, count, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let grain = 0;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    grain = grain * .75 + (Math.random() * 2 - 1) * .25;
    const shape = wax
      ? .78 * Math.exp(-t * 44) + (t > .22 ? .43 * Math.exp(-(t - .22) * 55) : 0)
      : Math.sin(Math.PI * t) ** 1.5 * (.64 + .36 * Math.sin(t * (envelope ? 49 : 35)) ** 2);
    data[i] = grain * shape;
  }
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = wax ? 1200 : envelope ? 1560 : 1700;
  filter.Q.value = wax ? 1.1 : .85;
  gain.gain.value = wax ? .19 : envelope ? .14 : .12;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

document.addEventListener('adri-envelope-begin', prepareSound);
document.addEventListener('adri-wax-open', () => sound('wax'));
document.addEventListener('adri-envelope-paper', () => sound('envelope'));
document.addEventListener('adri-page-turn', () => sound('paper'));
// Reveal on first entry, without leaving any content hidden if animations are unavailable.
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);if(entry.target.animate)entry.target.animate([{opacity:.72,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'ease-out'});}},{threshold:.08});for(const el of panel.querySelectorAll('.back-wrap'))observer.observe(el);}
// Special welcome only during the birthday in mainland Spain, once per page visit.
const greeting=document.getElementById('birthday-greeting');let celebrated=false;
function celebrate(){const now=Date.now();if(celebrated||now<birthdayStart||now>=birthdayEnd||greeting.hidden||cover.hidden)return;celebrated=true;greeting.classList.add('birthday-arrival');for(let i=0;i<10;i++){const star=document.createElement('span');star.className='birthday-glint';star.textContent='✦';star.setAttribute('aria-hidden','true');star.style.left=(5+i*10)+'%';star.style.top=(35+(i%3)*20)+'%';star.style.animationDelay=(i%5)*.12+'s';greeting.append(star);setTimeout(()=>star.remove(),3600);}}
new MutationObserver(celebrate).observe(greeting,{attributes:true,attributeFilter:['hidden']});new MutationObserver(celebrate).observe(cover,{attributes:true,attributeFilter:['hidden']});celebrate();
})();
