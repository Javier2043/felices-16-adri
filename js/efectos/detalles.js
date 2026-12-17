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
    el.animate(frames,{duration,easing:'cubic-bezier(.36,.1,.25,1)'});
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
  function immersive(on) {
    dialog.classList.toggle('immersive',on);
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
      for(let i=0;i<9;i++){
        const dot = document.createElement('i');
        dot.className='gold-flake'; dot.setAttribute('aria-hidden','true');
        dot.style.left=target.style.left;dot.style.top=target.style.top;
        sky.append(dot);
        const a=i*Math.PI*2/9;
        const anim=dot.animate([{transform:'translate(0,0)',opacity:1},{transform:'translate('+Math.cos(a)*43+'px,'+Math.sin(a)*43+'px)',opacity:0}],{duration:720,easing:'ease-out'});
        anim.onfinish=anim.oncancel=()=>dot.remove();
      }
    }
  });
  sky.querySelectorAll('.cg-star').forEach(el=>burst.observe(el,{attributes:true,attributeOldValue:true,attributeFilter:['aria-pressed']}));
  const wish=party.querySelector(':scope > p:last-child');
  let outro;
  party.addEventListener('adri-finale',()=>{
    clearTimeout(outro);
    party.classList.add('afterglow');
    write(wish,2300);
    outro=setTimeout(()=>party.classList.remove('afterglow'),6500);
  });
  new MutationObserver(()=>{if(party.hidden){clearTimeout(outro);party.classList.remove('afterglow');}}).observe(party,{attributes:true,attributeFilter:['hidden']});
})();