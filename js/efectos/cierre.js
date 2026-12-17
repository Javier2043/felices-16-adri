(() => {
  const q = s => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const light = () => reduce.matches || document.documentElement.classList.contains('light-fx');
  const party = q('#cg-party'), reader = q('#pdf-dialog'), pages = q('#letter-pages');
  const vibrate = ms => {
    if(!reduce.matches && !document.hidden && navigator.userActivation?.hasBeenActive)
      navigator.vibrate?.(ms);
  };
  const signature = `<svg class="javi-ink" viewBox="0 0 142 62" role="img" aria-label="Javi">
    <path pathLength="1" d="M12 17 Q14 6 59 7 Q69 7 72 3 M53 7 C45 18 42 57 21 57 C2 57 8 38 53 30"/>
    <path pathLength="1" d="M69 25 C63 12 44 43 55 42 Q62 41 71 23 C66 36 62 52 83 23 C80 43 82 48 94 32 Q101 21 96 23 C92 29 99 34 110 23 Q95 53 129 32 M113 16 l1 -2"/>
    <path pathLength="1" d="M39 54 Q78 43 136 48"/>
  </svg>`;
  const ink=document.createElement('span');
  ink.className='page-signature';
  ink.innerHTML=signature;
  reader.querySelector('.dialog-head strong').append(ink);
  const quietInk=ink.cloneNode(true);
  quietInk.className='quiet-signature';
  reader.append(quietInk);
  const last=[...pages.querySelectorAll('.letter-page')].pop();
  function sign(){quietInk.hidden=ink.hidden=!reader.open || !last || last.hidden;}
  reader.addEventListener('adri-letter-view',sign);
  reader.addEventListener('close',sign);
  sign();

  const openingLight=document.createElement('span');
  openingLight.className='opening-light';
  openingLight.setAttribute('aria-hidden','true');
  q('#cover').prepend(openingLight);
  let folding;
  function closeReader(e){
    if(reduce.matches || !reader.open || !pages.animate)return;
    if(e.type==='cancel' && reader.classList.contains('immersive'))return;
    if(e.type==='click' && e.target!==reader && !e.target.closest('.dialog-close'))return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(folding)return;
    const book=pages.querySelector('.book-stage');
    if(!book || book.classList.contains('cover-closed')){reader.close();return;}
    const source=book.querySelector('.book-cover-page img');
    const stage=book.getBoundingClientRect(), viewport=pages.getBoundingClientRect();
    const spread=book.classList.contains('book-spread');
    const height=Math.min(stage.height,viewport.height);
    const width=Math.min(stage.width/(spread?2:1),height*.7077,viewport.width);
    const bounds=reader.getBoundingClientRect();
    const fit=pages.matches('.letter-reading,.letter-zoomed');
    const left=fit?viewport.left+(viewport.width-width)/2:stage.left+(spread?stage.width/2:0);
    const top=fit?viewport.top+(viewport.height-width/.7077)/2:stage.top;
    const lid=source.cloneNode(false);
    lid.className='closing-cover';
    lid.alt='';
    lid.setAttribute('aria-hidden','true');
    Object.assign(lid.style,{
      width:width+'px',height:(width/.7077)+'px',
      left:(left-bounds.left-reader.clientLeft)+'px',
      top:(top-bounds.top-reader.clientTop)+'px'
    });
    reader.append(lid);
    reader.classList.add('folding-book');
    const timing={duration:720,fill:'forwards',easing:'cubic-bezier(.27,.04,.22,1)'};
    const leaves=book.animate([
      {opacity:1},{opacity:1,offset:.48},{opacity:0,offset:.9},{opacity:0}
    ],timing);
    folding=lid.animate([
      {transform:'perspective(1250px) rotateY(-89deg)',opacity:.15},
      {transform:'perspective(1250px) rotateY(-64deg)',opacity:1,offset:.24},
      {transform:'perspective(1250px) rotateY(-3deg)',opacity:1,offset:.73},
      {transform:'perspective(1250px) rotateY(0deg) translateX('+(spread?'-50%':'0')+')',opacity:1}
    ],timing);
    folding.dispose=()=>{lid.remove();leaves.cancel();};
    document.dispatchEvent(new Event('adri-page-turn'));
    folding.onfinish=()=>{if(reader.open)reader.close();};
  }
  reader.addEventListener('click',closeReader,true);
  reader.addEventListener('cancel',closeReader,true);
  reader.addEventListener('close',()=>{
    const old=folding;folding=null;
    reader.classList.remove('folding-book');
    if(old){
      const cleanup=()=>{old.dispose();old.cancel();reader.removeEventListener('adri-letter-view',cleanup);};
      reader.addEventListener('adri-letter-view',cleanup,{once:true});
      setTimeout(cleanup,240);
    }
  });

  document.addEventListener('adri-wax-open',()=>vibrate(10));
  document.addEventListener('adri-envelope-paper',()=>{
    if(light())return;
    const glow=document.createElement('span');
    glow.className='paper-flash';
    q('#cover .envelope').append(glow);
    glow.animate([{opacity:0,scale:'.55'},{opacity:.78,offset:.45},{opacity:0,scale:'1.2'}],
      {duration:1250}).onfinish=()=>glow.remove();
  });

  const key='adri:listened:v1';
  let heard=new Set();
  try{heard=new Set(JSON.parse(localStorage.getItem(key)||'[]'));}catch{}
  function heardTrack(t){
    if(t.querySelector('.heard-mark'))return;
    const badge=document.createElement('span');
    badge.className='heard-mark';
    badge.setAttribute('aria-label','Escuchada');
    badge.title='Escuchada';
    badge.textContent='✓';
    t.querySelector('.number')?.append(badge);
  }
  const id=t=>t.querySelector('.cover-art img')?.getAttribute('src');
  for(const t of document.querySelectorAll('#playlist .track')){
    if(heard.has(id(t)))heardTrack(t);
    const arm=t.querySelector('.arm-wobble path:nth-child(3)');
    if(arm){
      const reflection=arm.cloneNode(false);
      reflection.setAttribute('stroke','#fff8dd');
      reflection.setAttribute('stroke-width','1.25');
      reflection.setAttribute('class','metal-glint');
      arm.after(reflection);
    }
  }
  document.addEventListener('playing',e=>{
    const t=e.target.closest?.('.track');
    if(!t || !id(t) || heard.has(id(t)))return;
    heard.add(id(t));heardTrack(t);
    try{localStorage.setItem(key,JSON.stringify([...heard]));}catch{}
  },true);
  document.addEventListener('click',e=>{
    if(light())return;
    const play=e.target.closest('.song-play,#cg-music');
    if(play){
      const ripple=document.createElement('i');
      ripple.className='play-ring';
      ripple.setAttribute('aria-hidden','true');
      play.append(ripple);
      ripple.animate([{scale:'.5',opacity:.8},{scale:'1.8',opacity:0}],
        {duration:560,easing:'ease-out'}).onfinish=()=>ripple.remove();
    }
    if(e.target.closest('#quick-scroll-top')){
      const top=q('#playlist .intro');
      const arrive=()=>{if(scrollY<20)top.animate([{opacity:.55},{opacity:1}],{duration:570});};
      document.addEventListener('scrollend',arrive,{once:true});
      setTimeout(()=>document.removeEventListener('scrollend',arrive),2400);
    }
  },true);

  const constellation=q('#constellation');
  let done=constellation.classList.contains('complete');
  new MutationObserver(()=>{
    const complete=constellation.classList.contains('complete');
    if(complete&&!done){
      vibrate(14);
      if(!light()){
        [...q('#cg-letters').children].forEach((el,i)=>el.animate([
          {scale:'1'},{scale:'1.12',boxShadow:'0 0 16px #f7ce86',color:'#fff'},
          {scale:'1'}],{delay:650+i*145,duration:620}));
      }
    }
    done=complete;
  }).observe(constellation,{attributes:true,attributeFilter:['class']});

  // One modal for the whole sequence. Keep the existing player and its event handlers.
  const scene=document.createElement('dialog');
  scene.id='adri-cinema';
  scene.setAttribute('aria-label','La última canción para Adri');
  party.before(scene);
  scene.append(party);
  const opener=q('#cg-surprise-button');
  const original=opener.textContent;
  opener.setAttribute('aria-haspopup','dialog');
  opener.setAttribute('aria-controls',scene.id);
  const control=q('#cg-music');
  const outside=document.createElement('button');
  outside.id='outside-play';
  outside.type='button';
  outside.hidden=true;
  outside.className='cg-secondary';
  opener.after(outside);
  outside.onclick=()=>control.click();
  function syncPlay(){
    const playing=party.classList.contains('party-playing');
    outside.textContent=playing?'Pausar la canción':'Reanudar la canción';
    control.setAttribute('aria-label',outside.textContent);
    control.title=outside.textContent;
  }
  new MutationObserver(syncPlay).observe(party,{attributes:true,attributeFilter:['class']});
  syncPlay();

  const fallback=document.createElement('button');
  fallback.type='button';
  fallback.id='quiet-ending';
  fallback.textContent='Ver la despedida sin música';
  fallback.onclick=()=>party.dispatchEvent(new Event('adri-finale'));
  party.querySelector('.party-player').append(fallback);
  const sky=document.createElement('div');
  sky.className='heart-stage';
  sky.setAttribute('aria-hidden','true');
  const shape=q('#cg-heart').getAttribute('d');
  const stars=[[160,234],[49,128],[72,24],[160,71],[248,24],[271,128]];
  const points=stars.map(([x,y],i)=>`<g transform="translate(${x} ${y})">
    <g class="star-home" style="--dx:${160-x}px;--dy:${130-y}px;--order:${i}">
      <g class="north-star"><circle r="15" fill="url(#glint-halo)"/>
      <path d="M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12" fill="#ffefbf"/>
      <circle r="1.85" fill="white"/></g>
    </g></g>`).join('');
  sky.innerHTML=`<svg viewBox="-20 -12 360 284" focusable="false">
    <defs>
      <linearGradient id="warm-thread" x1="0%" y1="0%" x2="95%" y2="68%">
        <stop stop-color="#a95c41"/><stop offset=".29" stop-color="#ffeac1"/><stop offset=".65" stop-color="#d39654"/><stop offset="1" stop-color="#ffdaa0"/>
      </linearGradient>
      <radialGradient id="glint-halo"><stop stop-color="#fff5c9"/><stop offset=".23" stop-color="#ffc367" stop-opacity=".6"/><stop offset="1" stop-color="#dd722f" stop-opacity="0"/></radialGradient>
      <radialGradient id="wine-heart"><stop stop-color="#d14857" stop-opacity=".21"/><stop offset="1" stop-color="#d14857" stop-opacity=".035"/></radialGradient>
    </defs>
    <g class="sky-lines" fill="none" stroke="url(#warm-thread)">
      <path d="${shape}" pathLength="1" class="heart-thread" stroke-width="1.2" fill="url(#wine-heart)"/>
      <path d="${shape}" pathLength="1" class="heart-echo" transform="translate(160 130) scale(1.055) translate(-160 -130)" stroke-width=".6"/>
      <path d="${shape}" pathLength="1" class="light-run" stroke="#fff4dd" stroke-linecap="round" stroke-width="1.7"/>
    </g>
    ${points}
    <g class="adri-script" transform="translate(94 95)" fill="none" stroke="#ffe8b7" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <path pathLength="1" d="M0 49 C19 58 45 4 55 6 C60 9 27 72 56 48 M16 40 Q39 34 61 36"/>
      <path pathLength="1" d="M73 40 C69 27 47 57 59 57 C70 57 100 1 91 5 C86 6 62 57 74 57 C80 57 96 34 91 33 C86 33 90 43 103 34 C95 42 100 51 115 36 C97 68 123 55 135 41 M119 26 l1 -2"/>
      <path pathLength="1" d="M29 70 Q74 60 112 66"/>
    </g></svg>
    <div class="ember"><i></i><i></i><i></i></div>`;
  party.insertBefore(sky,party.querySelector('.party-player'));
  sky.querySelector('.ember').append(party.querySelector('.last-spark'));
  const close=document.createElement('button');
  close.type='button';close.className='exit-cinema';close.autofocus=true;
  close.setAttribute('aria-label','Salir del final');
  close.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 5L19 19M5 19L19 5" stroke="currentColor" fill="none" stroke-width="1.5"/></svg>';
  scene.append(close);
  const skip=document.createElement('button');
  skip.type='button';skip.className='cinema-skip';skip.textContent='Ir a la firma';
  scene.append(skip);
  const end=document.createElement('section');
  end.id='last-scene';
  end.hidden=true;
  end.setAttribute('aria-labelledby','last-line');
  end.innerHTML='<div><div class="final-date" aria-hidden="true">07 · 01 · 2027</div><p id="last-line">Y si pudiera volver al principio, volvería a elegirte.</p>'+signature+
    '</div><nav><button type="button" class="watch-again">Repetir despedida</button><button type="button" class="back-home">Volver a la web</button></nav>';
  scene.append(end);
  const replay=end.querySelector('.watch-again'), back=end.querySelector('.back-home');
  let timer,started=false,leaving=false,savedY=0;
  let deadline=0,remaining=0,openerTop=0;
  const html=document.documentElement;
  function show(){
    clearTimeout(timer);
    remaining=0;
    if(!scene.open || leaving || !end.hidden)return;
    end.hidden=false;
    end.setAttribute('open','');
    party.inert=true;
    skip.hidden=true;
    close.hidden=true;
    scene.classList.add('signed');
    end.tabIndex=-1;
    end.focus({preventScroll:true});
  }
  function schedule(ms){
    clearTimeout(timer);
    remaining=ms;
    if(document.hidden)return;
    deadline=performance.now()+ms;
    timer=setTimeout(show,ms);
  }
  document.addEventListener('visibilitychange',()=>{
    if(!scene.open || !remaining)return;
    if(document.hidden){
      clearTimeout(timer);
      remaining=Math.max(1,deadline-performance.now());
      scene.classList.add('held');
    }else{
      scene.classList.remove('held');
      schedule(remaining);
    }
  });
  function resetEnd(){
    scene.classList.remove('signed','held');
    end.hidden=true;
    end.removeAttribute('open');
    party.inert=false;
    close.hidden=false;
    skip.hidden=true;
  }
  function exit(){
    if(leaving || !scene.open)return;
    clearTimeout(timer);
    remaining=0;
    leaving=true;
    if(reduce.matches || !scene.animate){scene.close();return;}
    const fade=scene.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-in',fill:'forwards'});
    fade.onfinish=()=>{scene.close();fade.cancel();};
  }
  scene.addEventListener('close',()=>{
    clearTimeout(timer);
    remaining=0;
    leaving=false;
    resetEnd();
    html.classList.remove('in-cinema');
    document.body.style.removeProperty('--cinema-scroll');
    opener.textContent=party.hidden?original:started?'✧ Repetir despedida':'✧ Volver al final';
    outside.hidden=party.hidden || !q('#cg-file-label').hidden;
    if(!opener.closest('[hidden]'))opener.focus({preventScroll:true});
    const visible=opener.getClientRects().length>0;
    const target=visible?scrollY+opener.getBoundingClientRect().top-Math.min(openerTop,innerHeight-115):savedY;
    window.scrollTo({top:target,behavior:'instant'});
  });
  scene.addEventListener('cancel',e=>{e.preventDefault();exit();});
  scene.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
  scene.addEventListener('touchmove',e=>{
    if(!e.target.closest('input[type="range"]') && e.touches.length===1)e.preventDefault();
  },{passive:false});
  scene.addEventListener('keydown',e=>{
    if(!e.target.matches('input') && ['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key))e.preventDefault();
  });
  close.onclick=back.onclick=exit;
  skip.onclick=show;
  function restart(){
    if(leaving)return;
    resetEnd();
    started=false;
    party.classList.add('reset-ending');
    party.classList.remove('afterglow','showing-ending');
    void party.offsetWidth;
    party.classList.remove('reset-ending');
    scene.focus({preventScroll:true});
    party.dispatchEvent(new Event('adri-finale'));
  }
  replay.onclick=restart;
  document.addEventListener('adri-final-surprise-opened',()=>{
    if(scene.open)return;
    savedY=scrollY;
    openerTop=opener.getBoundingClientRect().top;
    document.body.style.setProperty('--cinema-scroll',-savedY+'px');
    html.classList.add('in-cinema');
    resetEnd();
    scene.showModal();
    scene.tabIndex=-1;
    scene.focus({preventScroll:true});
    if(party.classList.contains('afterglow'))restart();
  });
  party.addEventListener('adri-finale',()=>{
    if(started)return;
    started=true;
    if(!scene.open){opener.textContent='✧ Repetir despedida';return;}
    if(leaving)return;
    party.classList.add('showing-ending');
    skip.hidden=false;
    schedule(reduce.matches?4000:13400);
  });
  new MutationObserver(()=>{
    if(!party.hidden)return;
    clearTimeout(timer);
    started=false;
    party.classList.remove('showing-ending');
    outside.hidden=true;
    opener.textContent=original;
    if(scene.open)exit();
  }).observe(party,{attributes:true,attributeFilter:['hidden']});
})();
