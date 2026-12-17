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

  const end=document.createElement('dialog');
  end.id='last-scene';
  end.setAttribute('aria-labelledby','last-line');
  end.innerHTML='<div><p id="last-line">Y si pudiera volver al principio, volvería a elegirte.</p>'+signature+
    '</div><button type="button" autofocus>Volver a la web</button>';
  document.body.append(end);
  let fading;
  function returnToPage(){
    if(fading)return;
    if(reduce.matches || !end.animate){end.close();return;}
    fading=end.animate([{opacity:getComputedStyle(end).opacity},{opacity:0}],{duration:420,easing:'ease-out',fill:'forwards'});
    fading.onfinish=()=>end.close();
  }
  end.querySelector('button').onclick=returnToPage;
  end.addEventListener('cancel',e=>{e.preventDefault();returnToPage();});
  end.addEventListener('close',()=>{fading?.cancel();fading=null;});
  const replay=document.createElement('button');
  replay.type='button';
  replay.className='cg-secondary open-ending';
  replay.textContent='Ver despedida';
  replay.hidden=true;
  party.querySelector('.party-player').append(replay);
  let timer,started=false,running=false;
  function finishSequence(){
    running=false;
    party.classList.remove('showing-ending');
    replay.textContent='Repetir despedida';
  }
  function show(){
    clearTimeout(timer);
    finishSequence();
    if(!party.hidden && !document.hidden && !document.querySelector('dialog[open]'))end.showModal();
  }
  replay.onclick=()=>{
    if(running){show();return;}
    // Restart only the visual sequence, leaving the player and its position intact.
    party.classList.add('reset-ending');
    party.classList.remove('afterglow');
    void party.offsetWidth;
    party.classList.remove('reset-ending');
    started=false;
    party.scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'});
    party.dispatchEvent(new Event('adri-finale'));
  };
  party.addEventListener('adri-finale',()=>{
    if(started)return;
    started=running=true;
    party.classList.add('showing-ending');
    replay.textContent='Ir a la firma';
    replay.hidden=false;
    const inView=()=>{const r=party.getBoundingClientRect();return r.top<innerHeight && r.bottom>0;};
    if(document.hidden){finishSequence();return;}
    timer=setTimeout(()=>{
      if(inView())show();
      else finishSequence();
    },reduce.matches?3000:13400);
  });
  new MutationObserver(()=>{
    if(!party.hidden)return;
    clearTimeout(timer);finishSequence();started=false;replay.hidden=true;
    if(end.open)end.close();
  }).observe(party,{attributes:true,attributeFilter:['hidden']});
})();
