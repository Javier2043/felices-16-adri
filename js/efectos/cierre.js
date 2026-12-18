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
  q('#cover .envelope').insertAdjacentHTML('beforeend','<span aria-hidden="true" class="gilt-edge"></span>');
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
      const shade=arm.cloneNode(false);
      shade.setAttribute('class','arm-penumbra');
      shade.setAttribute('stroke','#180917');
      shade.setAttribute('stroke-width','10');
      arm.parentNode.prepend(shade);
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
  scene.autofocus=true;
  scene.setAttribute('aria-label','La última canción para Adri');
  party.before(scene);
  scene.append(party);
  const opener=q('#cg-surprise-button');
  const original=opener.textContent;
  opener.setAttribute('aria-haspopup','dialog');
  opener.setAttribute('aria-controls',scene.id);
  const control=q('#cg-music');
  const inline=document.createElement('div');
  inline.className='inline-finale';
  inline.hidden=true;
  scene.after(inline);
  function mount(modal){
    const from=modal?inline:scene,to=modal?scene:inline;
    from.removeAttribute('id');
    to.id='adri-cinema';
    inline.hidden=modal;
    to.prepend(party);
    if(!modal)party.dispatchEvent(new Event('sky-ready'));
  }
  function syncPlay(){
    const playing=party.classList.contains('party-playing');
    const label=playing?'Pausar la canción':'Reanudar la canción';
    control.setAttribute('aria-label',label);
    control.title=label;
  }
  new MutationObserver(syncPlay).observe(party,{attributes:true,attributeFilter:['class']});
  syncPlay();

  const sky=document.createElement('div');
  sky.className='heart-stage';
  sky.setAttribute('aria-hidden','true');
  const shape=q('#cg-heart').getAttribute('d');
  const stars=[[160,234],[49,128],[72,24],[160,71],[248,24],[271,128]];
  // Use the same six coordinates for the animation and the small closing emblem.
  const points=stars.map(([x,y],i)=>{
    const dx=(x-160)*100/360, dy=(y-130)*100/284;
    return `<span class="star-home" style="--sx:${dx.toFixed(3)}%;--sy:${dy.toFixed(3)}%;--order:${i}"><i class="north-star"></i></span>`;
  }).join('');
  const emblem=`<svg class="memory-mark" viewBox="0 0 320 260" aria-hidden="true">
    <path d="${shape}" pathLength="1" stroke="currentColor" stroke-width="3.3" fill="none"/>
    ${stars.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="#ffdfa1"/>`).join('')}
  </svg>`;
  // A single, static layer of fine gold flecks opens with the three pulses.
  const dust=Array.from({length:54},(_,i)=>{
    const r=39+(i*31%88),a=i*2.39996;
    return `<circle cx="${(130+r*Math.cos(a)).toFixed(1)}" cy="${(130+r*Math.sin(a)).toFixed(1)}" r="${i%7===0?1.1:.58}" opacity="${.28+.09*(i%7)}"/>`;
  }).join('');
  sky.innerHTML=`<svg class="sky-drawing" viewBox="-20 -12 360 284" focusable="false">
    <defs>
      <linearGradient id="warm-thread" x1="0%" y1="0%" x2="95%" y2="68%">
        <stop stop-color="#b8744e"/><stop offset=".29" stop-color="#fff3c7"/><stop offset=".64" stop-color="#d69656"/><stop offset="1" stop-color="#ffe2ac"/>
      </linearGradient>
      <radialGradient id="wine-heart"><stop stop-color="#fa8762" stop-opacity=".14"/><stop offset="1" stop-color="#dc4857" stop-opacity=".025"/></radialGradient>
    </defs>
    <g class="sky-lines" fill="none" stroke="url(#warm-thread)">
      <path d="${shape}" pathLength="1" class="heart-thread" stroke-width="1.3" fill="url(#wine-heart)"/>
      <path d="${shape}" pathLength="1" class="heart-echo" transform="translate(160 130) scale(1.055) translate(-160 -130)" stroke-width=".65"/>
      <path d="${shape}" pathLength="1" class="light-run" stroke="#fff9dc" stroke-linecap="round" stroke-width="2.8"/>
    </g>
    <g class="adri-script" transform="translate(94 95)" fill="none" stroke="#ffe8b7" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <path pathLength="1" d="M0 49 C19 58 45 4 55 6 C60 9 27 72 56 48 M16 40 Q39 34 61 36"/>
      <path pathLength="1" d="M73 40 C69 27 47 57 59 57 C70 57 100 1 91 5 C86 6 62 57 74 57 C80 57 96 34 91 33 C86 33 90 43 103 34 C95 42 100 51 115 36 C97 68 123 55 135 41 M119 26 l1 -2"/>
      <path pathLength="1" d="M29 70 Q74 60 112 66"/>
    </g></svg>
    <div class="six-lights">${points}</div>
    <div class="ember">
      <svg class="ember-dust" viewBox="0 0 260 260" fill="#ffdda0" focusable="false">${dust}</svg>
      <i></i><i></i><i></i>
      <span class="last-spark">
        <svg viewBox="0 0 100 100" focusable="false">
          <path d="M50 29 C36 0 3 6 6 34 C7 51 35 74 50 89 C65 74 93 51 94 34 C97 6 64 0 50 29Z" fill="none" stroke="#ffefbb" stroke-width=".85"/>
          <path d="M11 33 Q11 14 29 15" fill="none" stroke="#fffae2" stroke-linecap="round" stroke-width="2"/>
        </svg>
      </span>
    </div>`;
  party.insertBefore(sky,party.querySelector('.party-player'));
  const end=document.createElement('section');
  end.id='last-scene';
  end.hidden=true;
  end.setAttribute('aria-labelledby','last-line');
  end.innerHTML='<div class="final-card">'+emblem+'<div class="final-date" aria-hidden="true">07 · 01 · 2027</div><p id="last-line"><span>Si volviera a nacer,</span> <span>volvería a querer conocerte&nbsp;<svg aria-hidden="true" class="ink-heart" viewBox="0 0 42 39"><path pathLength="1" d="M19 35C14 29 1 17 4 9C7 1 16 6 19 15C24 0 40 0 38 12C37 20 24 29 17 36"/></svg></span></p>'+signature+
    '<div class="final-seal" aria-hidden="true"></div></div><nav><button type="button" class="watch-again">Repetir despedida</button><button type="button" class="back-home">Volver a la web</button></nav>';
  scene.append(end);
  const replay=end.querySelector('.watch-again'), back=end.querySelector('.back-home');
  const nav=end.querySelector('nav');
  // Keep the intro, the gathering and the signature on one pausable clock.
  const html=document.documentElement;
  let timer=0, deadline=0, remaining=0, pending=null;
  let started=false, leaving=false, savedY=0;
  function clearStage(){
    clearTimeout(timer);
    pending=null;
    remaining=0;
  }
  function schedule(ms,action){
    clearTimeout(timer);
    pending=action;
    remaining=ms;
    if(document.hidden){scene.classList.add('held');return;}
    deadline=performance.now()+ms;
    timer=setTimeout(()=>{
      pending=null;
      if(scene.open && !leaving)action();
    },ms);
  }
  document.addEventListener('visibilitychange',()=>{
    if(!scene.open || leaving)return;
    scene.classList.toggle('held',document.hidden);
    if(!pending)return;
    if(document.hidden){
      clearTimeout(timer);
      remaining=Math.max(1,deadline-performance.now());
    }else schedule(remaining,pending);
  });
  function show(){
    if(!end.hidden)return;
    nav.hidden=true;
    end.querySelector('.final-seal').textContent=q('#cover').classList.contains('birthday-seal')?'16':'A';
    end.hidden=false;
    end.setAttribute('open','');
    party.inert=true;
    scene.classList.add('signed');
    end.tabIndex=-1;
    end.focus({preventScroll:true});
    schedule(reduce.matches?0:6700,()=>{nav.hidden=false;});
  }
  function resetEnd(){
    clearStage();
    scene.classList.remove('signed','held');
    nav.hidden=true;
    end.hidden=true;
    end.removeAttribute('open');
    party.inert=false;
  }
  // Cross through the same dark frame on replay and on return to the inline card.
  const veil=document.createElement('div');
  veil.className='cinema-return-veil';
  veil.setAttribute('aria-hidden','true');
  function depart(repeat){
    if(leaving || !scene.open)return;
    clearStage();
    leaving=true;
    function finish(animate){
      if(repeat && !party.hidden){
        leaving=false;
        restart();
        if(animate)scene.animate([{opacity:0},{opacity:1}],{duration:640,easing:'ease-out'});
      }else{
        // Cover the native dialog close before the browser restores focus and scroll.
        if(animate)document.body.append(veil);
        scene.close();
      }
    }
    if(reduce.matches || !scene.animate){finish(false);return;}
    const fade=scene.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-in',fill:'forwards'});
    fade.onfinish=()=>{fade.cancel();finish(true);};
  }
  function exit(){ depart(false); }
  scene.addEventListener('close',()=>{
    leaving=false;
    resetEnd();
    html.classList.remove('in-cinema');
    document.body.style.removeProperty('--cinema-scroll');
    opener.textContent=party.hidden?original:started?'✧ Repetir despedida':'✧ Volver al final';
    if(!party.hidden){
      party.classList.remove('afterglow','showing-ending');
      mount(false);
      opener.focus({preventScroll:true});
      inline.scrollIntoView({block:'center',behavior:'instant'});
    }else window.scrollTo({top:savedY,behavior:'instant'});
    if(veil.isConnected){
      const fade=veil.animate([{opacity:1},{opacity:0}],{duration:540,easing:'ease-out',fill:'both'});
      fade.onfinish=()=>{veil.remove();fade.cancel();};
    }
  });
  scene.addEventListener('cancel',e=>{e.preventDefault();if(!end.hidden && !nav.hidden)exit();});
  scene.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
  scene.addEventListener('touchmove',e=>{
    if(!e.target.closest('input[type="range"]') && e.touches.length===1)e.preventDefault();
  },{passive:false});
  scene.addEventListener('keydown',e=>{
    if(!e.target.matches('input') && ['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key))e.preventDefault();
  });
  back.onclick=exit;
  function restart(){
    if(leaving)return;
    resetEnd();
    if(party.classList.contains('showing-ending')){
      // Reset only on replay. A first visit should not force synchronous layout.
      party.classList.add('reset-ending');
      party.classList.remove('afterglow','showing-ending');
      void party.offsetWidth;
      party.classList.remove('reset-ending');
    }
    started=false;
    party.dispatchEvent(new Event('sky-ready'));
    scene.focus({preventScroll:true});
    // Draw the six stars and the name while the song starts.
    schedule(reduce.matches?1600:6100,()=>party.dispatchEvent(new Event('adri-finale')));
  }
  replay.onclick=()=>depart(true);
  document.addEventListener('adri-final-surprise-opened',()=>{
    if(scene.open)return;
    savedY=scrollY;
    if(!light()){
      const origin=opener.getBoundingClientRect();
      scene.style.setProperty('--source-x',(origin.left+origin.width/2)+'px');
      scene.style.setProperty('--source-y',(origin.top+origin.height/2)+'px');
    }

    document.body.style.setProperty('--cinema-scroll',-savedY+'px');
    html.classList.add('in-cinema');
    if(!inline.hidden)mount(true);
    scene.showModal();
    restart();
  });
  party.addEventListener('adri-finale',()=>{
    if(started)return;
    started=true;
    if(!scene.open){opener.textContent='✧ Repetir despedida';return;}
    if(leaving)return;
    party.classList.add('afterglow','showing-ending');
    schedule(reduce.matches?4000:13400,show);
  });
  new MutationObserver(()=>{
    if(!party.hidden)return;
    clearStage();
    started=false;
    party.classList.remove('afterglow','showing-ending');
    if(!inline.hidden)mount(true);
    opener.textContent=original;
    if(scene.open)exit();
  }).observe(party,{attributes:true,attributeFilter:['hidden']});
})();
