(() => {
  const byId = id => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const dialog = byId('pdf-dialog'), pages = byId('letter-pages');
  const cover = byId('cover'), party = byId('cg-party');
  const light = () => reduce.matches || root.classList.contains('light-fx');
  if (navigator.connection?.saveData || navigator.deviceMemory <= 2) root.classList.add('light-fx');
  // Pause only looping decorations, never the reader or opening animations.
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle('fx-rest',!entry.isIntersecting);
    }, {rootMargin:'48px 0px'});
    document.querySelectorAll('#cover,#cg-sky,#cg-party,.vinyl-deck').forEach(el => visibility.observe(el));
  }
  function assess() {
    if (light() || document.hidden) return;
    let last = 0, count = 0, slow = 0;
    function frame(t) {
      if (document.hidden) return;
      if (last && t-last > 30) slow++;
      last = t;
      if (++count < 42) requestAnimationFrame(frame);
      else if (slow > 12) root.classList.add('light-fx');
    }
    requestAnimationFrame(frame);
  }
  document.addEventListener('adri-envelope-opened', assess, {once:true});
  function write(el, duration) {
    if (!el?.animate || reduce.matches) return;
    // A broad feathered edge lets the ink deepen without slicing the letters.
    const soft = CSS.supports('mask-image','linear-gradient(black,transparent)');
    const frames = soft ? ['100% 50%','0% 50%'].map(maskPosition => ({
      maskImage:'linear-gradient(100deg,#000 30%,rgba(0,0,0,.92) 39%,rgba(0,0,0,.42) 50%,rgba(0,0,0,.12) 63%,rgba(0,0,0,.12) 100%)',
      maskSize:'360% 100%',maskRepeat:'no-repeat',maskPosition
    })) : [{opacity:.12},{opacity:1}];
    return el.animate(frames,{duration,easing:'cubic-bezier(.36,.1,.25,1)'});
  }
  const digits = new MutationObserver(records => {
    if (light() || cover.hidden || document.hidden || byId('entry-guide').open) return;
    for (const {target} of records) target.animate?.([
      {transform:'perspective(140px) rotateX(-62deg)',opacity:.45},
      {transform:'perspective(140px) rotateX(0deg)',opacity:1}
    ],{duration:320,easing:'ease-out'});
  });
  cover.querySelectorAll('.countdown-number').forEach(el => digits.observe(el,{childList:true}));
  document.querySelectorAll('#playlist .track').forEach(track => {
    const img = track.querySelector('.cover-art img');
    if (!img) return;
    function tint() {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 8;
        const ctx = c.getContext('2d');
        ctx.drawImage(img,0,0,8,8);
        const data = ctx.getImageData(0,0,8,8).data;
        let sum = 0, rgb = [0,0,0];
        for(let i=0;i<data.length;i+=4) {
          const [r,g,b] = data.subarray(i,i+3);
          const weight = (Math.max(r,g,b)-Math.min(r,g,b)+5)*data[i+3];
          sum += weight;
          rgb.forEach((v,k)=>rgb[k]+=data[i+k]*weight);
        }
        if (sum) track.style.setProperty('--album',rgb.map(v=>Math.round(v/sum)).join(' '));
      } catch {}
    }
    if (img.naturalWidth) tint(); else img.addEventListener('load',tint,{once:true});
  });
  // Preserve the text for assistive technology while the pen follows each stroke.
  function lettering(host, greeting){
    if(!host)return;
    const ns='http://www.w3.org/2000/svg';
    const pen=document.createElementNS(ns,'svg');
    pen.setAttribute('viewBox',greeting?'-10 0 220 54':'0 0 198 54');
    pen.setAttribute('aria-hidden','true');
    pen.classList.add('birthday-ink');
    const paths=[
      'M4 20 C3 5 29 6 46 8 Q54 9 57 4',
      'M36 8 C28 13 27 39 15 44 C8 48 4 41 11 38',
      'M14 28 Q27 21 41 23',
      'M31 38 C40 38 55 24 48 23 C41 21 33 43 44 42 C55 42 79 5 70 4 C64 3 48 43 60 42 Q66 42 77 25 C71 37 71 50 86 33',
      'M80 16 l.6 -1.6',
      'M95 28 C100 18 86 23 84 35 C81 51 109 33 111 25 C113 18 96 24 98 37 C100 50 122 34 127 21 C116 27 136 42 118 42 Q112 42 116 38 Q125 43 139 33',
      'M149 21 Q159 17 166 8 Q158 23 152 43',
      'M193 10 C193 2 182 11 175 22 C160 47 182 49 188 33 C194 18 176 24 171 33'
    ];
    if(greeting){paths.unshift('M-3 15 l.2 -1 M-3 22 L-8 43');paths.push('M207 9 L201 32 M198 41 l.3 -1');}
    let offset=0;
    for(const path of paths){
      const stroke=document.createElementNS(ns,'path');
      stroke.setAttribute('d',path);
      stroke.setAttribute('pathLength','1');
      pen.append(stroke);
      const duration=stroke.getTotalLength()*.0016+.028;
      stroke.style.setProperty('--at',offset+'s');
      stroke.style.setProperty('--duration',duration+'s');
      offset+=duration;
    }
    const label=document.createElement('span');
    label.className='ink-accessible';
    label.textContent=host.textContent;
    host.replaceChildren(label,pen);
  }
  lettering(document.querySelector('#playlist .intro h2'),false);
  lettering(document.querySelector('#birthday-greeting em'),true);
  let lastMeter = 0;
  window.adriMeter = (data, time) => {
    if (reduce.matches || time-lastMeter < (light()?150:75)) return;
    lastMeter = time;
    const eq = document.querySelector('#playlist .music-eq:not([hidden])');
    if (!eq) return;
    const cuts = [1,4,9,18,40,96];
    Array.from(eq.children).forEach((bar,i) => {
      let level = 0;
      for(let n=cuts[i];n<cuts[i+1];n++) level=Math.max(level,data[n]||0);
      bar.style.setProperty('--level',(.12+.88*level/255).toFixed(2));
    });
  };
  const full = document.createElement('button');
  full.type='button';full.className='reading-full';full.setAttribute('aria-controls','letter-pages');
  dialog.querySelector('.dialog-close').before(full);
  let hideTimer;
  function showChrome(){
    clearTimeout(hideTimer);
    dialog.classList.remove('quiet-reader');
    if(dialog.classList.contains('immersive')&&!reduce.matches)
      hideTimer=setTimeout(()=>dialog.classList.add('quiet-reader'),2700);
  }
  let touchPoint;
  pages.addEventListener('pointerdown',e=>{
    touchPoint=e.isPrimary?[e.clientX,e.clientY]:null;
  });
  pages.addEventListener('click',e=>{
    if(!dialog.classList.contains('immersive') || e.target.closest('button,a') || !touchPoint)return;
    if(Math.hypot(e.clientX-touchPoint[0],e.clientY-touchPoint[1])>9)return;
    if(dialog.classList.contains('quiet-reader'))showChrome();
    else {clearTimeout(hideTimer);dialog.classList.add('quiet-reader');}
  });
  dialog.addEventListener('keydown',()=>{showChrome();clearTimeout(hideTimer);});
  dialog.addEventListener('click',e=>{
    if(e.target.closest('.letter-nav,.dialog-head'))showChrome();
  });
  function immersive(on) {
    dialog.classList.toggle('immersive',on);
    showChrome();
    full.textContent = on ? 'Salir' : 'Pantalla completa';
    full.setAttribute('aria-pressed',String(on));
    full.setAttribute('aria-label',on?'Salir de pantalla completa':'Pantalla completa');
  }
  immersive(false);
  full.onclick = () => immersive(!dialog.classList.contains('immersive'));
  dialog.addEventListener('close',()=>immersive(false));
  dialog.addEventListener('cancel',e=>{
    if(dialog.classList.contains('immersive')){e.preventDefault();immersive(false);}
  });
  const status = document.createElement('span');
  status.className='paper-wait';status.setAttribute('role','status');status.hidden=true;
  pages.after(status);
  let wait;
  function refresh() {
    clearTimeout(wait);
    status.hidden=true;
    if (!dialog.open || pages.classList.contains('letter-reading')) return;
    const img = Array.from(pages.querySelectorAll('.letter-page:not([hidden]) img')).find(i=>!i.complete||!i.naturalWidth);
    if(!img) return;
    wait=setTimeout(()=>{
      status.textContent=img.complete?'No se ha podido cargar la hoja':'Cargando hoja…';
      status.hidden=false;
    },350);
  }
  pages.addEventListener('load',refresh,true);
  pages.addEventListener('error',refresh,true);
  dialog.addEventListener('adri-letter-view',refresh);
  dialog.addEventListener('close',refresh);
  const sky = byId('cg-sky');
  const burst = new MutationObserver(records=>{
    if(light()) return;
    for (const {target,oldValue} of records) {
      if(oldValue!=='false'||target.getAttribute('aria-pressed')!=='true')continue;
      // Follow each point of light with two smaller, delayed grains.
      for(let i=0;i<12;i++){
        const dot=document.createElement('i');
        dot.className='gold-flake';
        dot.setAttribute('aria-hidden','true');
        dot.style.left=target.style.left;
        dot.style.top=target.style.top;
        sky.append(dot);
        const a=Math.floor(i/3)*Math.PI/2-.65, lag=i%3;
        const x=Math.cos(a),y=Math.sin(a);
        const anim=dot.animate([
          {transform:'translate(0,0) scale(.5)',opacity:0},
          {transform:'translate('+x*25+'px,'+y*25+'px) scale('+(1.15-lag*.24)+')',opacity:1-lag*.22,offset:.34},
          {transform:'translate('+x*50+'px,'+(y*50+14)+'px) scale(.15)',opacity:0}
        ],{duration:930,delay:lag*65,easing:'ease-out',fill:'both'});
        anim.onfinish=anim.oncancel=()=>dot.remove();
      }
    }
  });
  sky.querySelectorAll('.cg-star').forEach(el=>burst.observe(el,{attributes:true,attributeOldValue:true,attributeFilter:['aria-pressed']}));
  // Only surface waits for visible artwork or a requested player.
  const loading=document.createElement('span');
  loading.className='resource-wait';
  loading.setAttribute('role','status');
  loading.textContent='Cargando…';
  const visibleImages=new Set(), readyFrames=new WeakSet();
  let delay;
  function checkLoading(){
    const modal=document.querySelector('dialog[open]');
    const frame=modal?.querySelector('#yt-video iframe');
    const pending=modal ? frame && !readyFrames.has(frame) :
      [...visibleImages].some(img=>!img.complete) ||
      [...document.querySelectorAll('.song-player audio,#postscript-player audio')].some(audio=>
        !audio.paused && !audio.error && (audio.seeking||audio.readyState<3));
    const host=modal||document.body;
    if(loading.parentNode!==host)loading.remove();
    if(!pending){
      clearTimeout(delay);delay=null;loading.remove();
    }else if(!delay&&!loading.isConnected){
      delay=setTimeout(()=>{delay=null;host.append(loading);checkLoading();},450);
    }
  }
  // The soundtrack script is deferred and creates the thumbnails before DOMContentLoaded.
  document.addEventListener('DOMContentLoaded',()=>{
    for(const image of document.querySelectorAll('img.sleeve-cover')){
      const sleeve=document.createElement('span');
      sleeve.className='sleeve-cover card-stock';
      image.before(sleeve);
      image.classList.remove('sleeve-cover');
      const lip=document.createElement('span');
      lip.className='sleeve-lip';
      lip.setAttribute('aria-hidden','true');
      sleeve.append(image,lip);
    }
    if(!('IntersectionObserver' in window))return;
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting)visibleImages.add(entry.target);
        else visibleImages.delete(entry.target);
      }
      checkLoading();
    });
    document.querySelectorAll('.card-stock img,.cover-art img,#cg-party img').forEach(img=>observer.observe(img));
  },{once:true});
  for(const name of ['load','error','play','playing','waiting','pause','canplay','seeking','seeked','emptied']){
    document.addEventListener(name,e=>{
      if(e.target instanceof HTMLIFrameElement)readyFrames.add(e.target);
      checkLoading();
    },true);
  }
  const changes=new MutationObserver(checkLoading);
  document.querySelectorAll('dialog').forEach(el=>changes.observe(el,{attributes:true,attributeFilter:['open']}));
  document.querySelectorAll('#yt-video,.song-player,#postscript-player').forEach(el=>changes.observe(el,{childList:true}));
  const wish=party.querySelector(':scope > p:last-child');
  let finishInk;
  party.addEventListener('adri-finale',()=>{
    if(party.classList.contains("afterglow"))return;
    finishInk?.cancel();
    party.classList.add('afterglow');
    if(!reduce.matches && wish?.animate){
      finishInk=write(wish,4000);
      finishInk.effect.updateTiming({delay:7850,fill:'backwards'});
    }
  });
  new MutationObserver(()=>{
    if(party.hidden){
      finishInk?.cancel();
      party.classList.remove('afterglow');
    }
  }).observe(party,{attributes:true,attributeFilter:['hidden']});
})();

(() => {
  const q=s=>document.querySelector(s);
  const panel=q('#revealed'), party=q('#cg-party'), reader=q('#pdf-dialog');
  const tracks=[...panel.querySelectorAll('.track')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mist=document.createElement('span');
  mist.className='sky-glow';
  mist.setAttribute('aria-hidden','true');
  q('#cg-sky').prepend(mist);
  const last=document.createElement('span');
  last.className='last-spark';
  last.setAttribute('aria-hidden','true');
  party.querySelector('.party-kicker').prepend(last);
  party.querySelectorAll('.party-star').forEach((el,i)=>{
    el.style.setProperty('--vanish',((i*17)%30)*.105+'s');
  });

  // One ambient layer follows the current sleeve, including changes between tracks.
  const glow=document.createElement('div');
  glow.className='album-light';
  glow.setAttribute('aria-hidden','true');
  panel.prepend(glow);
  function illuminate(){
    const playing=panel.querySelector('.track.fusion-playing');
    if(playing){
      const tint=playing.style.getPropertyValue('--album')||'139 65 78';
      glow.style.backgroundColor='rgb('+tint+')';
    }
    glow.classList.toggle('illuminated',!!playing);
  }
  const changes=new MutationObserver(illuminate);
  tracks.forEach(t=>changes.observe(t,{attributes:true,attributeFilter:['class']}));
  document.addEventListener('load',e=>{
    if(e.target.matches?.('.fusion-playing .cover-art img'))queueMicrotask(illuminate);
  },true);

  if('IntersectionObserver' in window){
    const scenes=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        scenes.unobserve(entry.target);
        if(!reduced.matches && !document.documentElement.classList.contains('light-fx'))
          entry.target.animate?.([{opacity:.32,translate:'0 10px'},{opacity:1,translate:'0 0'}],
            {duration:620,easing:'ease-out'});
      }
    });
    panel.querySelectorAll('#apartado-cursi,#constellation,.end,.letter-actions').forEach(el=>scenes.observe(el));
  }

  // Restore only on an explicit refresh in the same tab, never on a new visit.
  const key='adri:reading-position:v1';
  const details=[...panel.querySelectorAll('details')];
  const pages=q('#letter-pages');
  function save(){
    try{
      if(panel.hidden||panel.inert){sessionStorage.removeItem(key);return;}
      sessionStorage.setItem(key,JSON.stringify({
        y:document.documentElement.classList.contains('in-cinema')
          ? -parseFloat(document.body.style.getPropertyValue('--cinema-scroll')) || 0 : scrollY,
        open:details.map(el=>el.open),
        page:reader.open?Number(pages.dataset.page):null,
        full:reader.classList.contains('immersive'),reading:pages.classList.contains('letter-reading'),
        top:pages.scrollTop
      }));
    }catch{}
  }
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});
  document.addEventListener('DOMContentLoaded',()=>{
    let saved;
    try{
      if(performance.getEntriesByType('navigation')[0]?.type==='reload')
        saved=JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
    }catch{return;}
    if(!Array.isArray(saved?.open)||!Number.isFinite(saved.y))return;
    q('#entry-guide').close();
    q('#cover').hidden=true;
    q('#discover').setAttribute('aria-expanded','true');
    panel.hidden=false;
    details.forEach((el,i)=>{if(saved.open[i])el.open=true;});
    document.dispatchEvent(new Event('adri-envelope-opened'));
    const reposition=()=>window.scrollTo({top:saved.y,behavior:'instant'});
    reposition();
    if(Number.isInteger(saved.page)){
      q('#read-letter').click();
      reader.dispatchEvent(new CustomEvent('resume-letter',{detail:saved.page}));
      if(saved.reading)q('#letter-mode')?.click();
      if(saved.full)q('.reading-full')?.click();
      pages.scrollTop=saved.top;
    }
    requestAnimationFrame(reposition);
  },{once:true});
})();

