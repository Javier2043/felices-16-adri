// Start loading both faces while the guide is visible, before measuring the paper.
if (document.fonts) {
  for (const heading of document.querySelectorAll('#playlist .intro h1, #playlist .intro h2')) {
    const style = getComputedStyle(heading);
    const font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ');
    document.fonts.load(font, heading.textContent).catch(() => {});
  }
}

function animarSobre(cover, panel) {
  const envelope = cover.querySelector('.envelope');
  const paper = envelope.querySelector('.envelope-letter');
  const headings = [...panel.querySelectorAll('.intro h1, .intro h2')];
  const effects = [];
  const labels = [];
  const animations = [];
  let releasePaper;

  function dispatch(type) {
    document.dispatchEvent(new Event(type));
  }

  function reveal() {
    cover.hidden = true;
    cover.classList.remove('physical-opening', 'envelope-transferring', 'key-complete');
    envelope.style.removeProperty('--envelope-rest');
    for (const property of ['position', 'left', 'top', 'width', 'height', 'margin', 'z-index']) {
      cover.style.removeProperty(property);
    }
    panel.hidden = false;
    panel.inert = false;
    panel.classList.remove('envelope-arriving');
    headings[0].classList.remove('ink-writing');
    window.scrollTo(0, 0);
    headings[0].focus({ preventScroll: true });
    dispatch('adri-envelope-opened');
  }

  function animate(element, frames, options) {
    const animation = element.animate(frames, options);
    animations.push(animation);
    return animation.finished;
  }

  // Use the playlist's live typography throughout extraction and flight.
  function printTitle() {
    const group = document.createElement('div');
    group.className = 'paper-title';
    group.setAttribute('aria-hidden','true');
    paper.append(group);
    for (const heading of headings) {
      const style = getComputedStyle(heading);
      const line = document.createElement('div');
      line.className = 'envelope-flight-label';
      const ink = heading.querySelector('.birthday-ink');
      if(ink)line.append(ink.cloneNode(true));
      else line.textContent = heading.textContent;
      for (const key of ['fontFamily','fontSize','fontWeight','fontStyle','lineHeight',
        'letterSpacing','color','textShadow','textTransform','gap']) line.style[key] = style[key];
      if (heading.matches('h2')) {
        const rule = getComputedStyle(heading,'::before');
        line.style.marginTop = style.marginTop;
        line.style.setProperty('--rule-width',rule.width);
        line.style.setProperty('--rule-fill',rule.backgroundImage);
        line.classList.add('paper-greeting');
      }
      group.append(line);
    }
    const scale = Math.min((paper.clientWidth-22)/group.offsetWidth,
      (paper.clientHeight-20)/group.offsetHeight);
    group.style.transform = 'translate(-50%,-50%) scale('+scale+')';
    return group;
  }

  function flyHeading(line, origin, heading, options) {
    const destination = heading.getBoundingClientRect();
    const x = origin.left + origin.width / 2 - destination.left - destination.width / 2;
    const y = origin.top + origin.height / 2 - destination.top - destination.height / 2;
    Object.assign(line.style, {
      left: destination.left + 'px', top: destination.top + 'px',
      width: destination.width + 'px', margin: '0'
    });
    document.body.append(line);
    labels.push(line);
    const scale = origin.height / line.getBoundingClientRect().height;
    return animate(line, [
      {transform:'translate('+x+'px,'+y+'px) scale('+scale+')'},
      {transform:'translate(0,0) scale(1)'}
    ], options);
  }

  dispatch('adri-envelope-begin');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !paper.getAnimations || !paper.animate) {
    dispatch('adri-wax-open');
    reveal();
    return;
  }

  const flecks = [];
  function scatterGold() {
    const count = document.documentElement.classList.contains('light-fx') ? 6 : 16;
    for (let i=0; i<count; i++) {
      const fleck = document.createElement('i');
      fleck.className = 'wax-fleck';
      fleck.setAttribute('aria-hidden','true');
      fleck.style.width = fleck.style.height = (1.5 + i%3 * .65) + 'px';
      envelope.append(fleck);
      flecks.push(fleck);
      const angle = i * 2.4;
      const x = Math.cos(angle) * (48 + i%5 * 13);
      const y = Math.sin(angle) * 55 - 32;
      animate(fleck, [
        {opacity:0,transform:'translate(0,0) scale(.3)'},
        {opacity:1,offset:.18,transform:'translate('+x*.45+'px,'+y*.52+'px) rotate(60deg)'},
        {opacity:.78,offset:.54,transform:'translate('+x*.88+'px,'+y+'px) rotate(150deg)'},
        {opacity:0,transform:'translate('+x+'px,'+(y+42)+'px) rotate(240deg) scale(.3)'}
      ],{duration:940+i%4*130,delay:i%4*30,fill:'both'}).then(()=>fleck.remove(),()=>fleck.remove());
    }
  }

  const rest = getComputedStyle(envelope).transform;
  envelope.style.setProperty('--envelope-rest', rest === 'none' ? 'translateY(0)' : rest);
  cover.classList.add('physical-opening');
  const timing = getComputedStyle(cover);
  const waxDelay = parseFloat(timing.getPropertyValue('--envelope-wax-at'));
  const paperDelay = parseFloat(timing.getPropertyValue('--envelope-paper-at'));
  effects.push(setTimeout(() => { dispatch('adri-wax-open'); scatterGold(); }, waxDelay));

  (async () => {
    try {
      const title = printTitle();
      const extraction = paper.getAnimations().find(animation => animation.animationName === 'envelope-extract');
      if (!extraction) return;
      effects.push(setTimeout(() => {
        dispatch('adri-envelope-paper');
        releasePaper = flexionarPapel(paper, extraction);
      }, paperDelay));
      await extraction.finished;

      const lines = [...title.children];
      const origins = lines.map(line => line.getBoundingClientRect());
      const coverRect = cover.getBoundingClientRect();
      Object.assign(cover.style, {
        position: 'fixed', left: coverRect.left + 'px', top: coverRect.top + 'px',
        width: coverRect.width + 'px', height: coverRect.height + 'px', margin: '0', zIndex: '90'
      });
      panel.inert = true;
      panel.classList.add('envelope-arriving');
      panel.hidden = false;
      window.scrollTo(0, 0);

      const options = { duration: 1120, easing: 'cubic-bezier(.32,.08,.20,1)', fill: 'both' };
      cover.classList.add('envelope-transferring');
      await Promise.all([
        animate(cover, [{ opacity: 1 }, { opacity: 0 }], options),
        animate(panel, [{ opacity: 0 }, { opacity: 0, offset: .14 }, { opacity: 1 }], options),
        ...headings.map((heading, i) => flyHeading(lines[i], origins[i], heading, options))
      ]);
    } finally {
      effects.forEach(timer => clearTimeout(timer));
      flecks.forEach(fleck => fleck.remove());
      releasePaper?.();
      paper.querySelector('.paper-title')?.remove();
      labels.forEach(label => label.remove());
      animations.forEach(animation => animation.cancel());
      reveal();
    }
  })().catch(error => console.warn('Se abrió el sobre con la transición simplificada.', error));
}
