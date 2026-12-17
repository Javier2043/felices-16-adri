function animarSobre(cover, panel) {
  const envelope = cover.querySelector('.envelope');
  const paper = envelope.querySelector('.envelope-letter');
  const headings = [...panel.querySelectorAll('.intro h1, .intro h2')];
  const paperHeadings = [...paper.querySelectorAll('.envelope-name, small')];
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

  function flyHeading(heading, from, options) {
    const destination = heading.getBoundingClientRect();
    const style = getComputedStyle(heading);
    const label = document.createElement('span');
    label.className = 'envelope-flight-label';
    label.setAttribute('aria-hidden', 'true');
    label.textContent = heading.textContent;
    Object.assign(label.style, {
      left: destination.left + 'px',
      top: destination.top + 'px',
      width: destination.width + 'px',
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontStyle: style.fontStyle,
      fontWeight: style.fontWeight,
      lineHeight: style.lineHeight,
      letterSpacing: style.letterSpacing,
      textAlign: 'center',
      color: style.color
    });
    document.body.append(label);
    labels.push(label);
    const x = from.rect.left + from.rect.width / 2 - destination.left - destination.width / 2;
    const y = from.rect.top + from.rect.height / 2 - destination.top - destination.height / 2;
    const scale = from.fontSize / parseFloat(style.fontSize);
    return animate(label, [
      { transform: `translate(${x}px,${y}px) scale(${scale})` },
      { transform: 'translate(0,0) scale(1)' }
    ], options);
  }

  dispatch('adri-envelope-begin');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !paper.getAnimations || !paper.animate) {
    dispatch('adri-wax-open');
    reveal();
    return;
  }

  const rest = getComputedStyle(envelope).transform;
  envelope.style.setProperty('--envelope-rest', rest === 'none' ? 'translateY(0)' : rest);
  cover.classList.add('physical-opening');
  const timing = getComputedStyle(cover);
  const waxDelay = parseFloat(timing.getPropertyValue('--envelope-wax-at'));
  const paperDelay = parseFloat(timing.getPropertyValue('--envelope-paper-at'));
  effects.push(setTimeout(() => dispatch('adri-wax-open'), waxDelay));

  (async () => {
    try {
      const extraction = paper.getAnimations().find(animation => animation.animationName === 'envelope-extract');
      if (!extraction) return;
      effects.push(setTimeout(() => {
        dispatch('adri-envelope-paper');
        releasePaper = flexionarPapel(paper, extraction);
      }, paperDelay));
      await extraction.finished;

      const origins = paperHeadings.map(element => ({
        rect: element.getBoundingClientRect(),
        fontSize: parseFloat(getComputedStyle(element).fontSize)
      }));
      const coverRect = cover.getBoundingClientRect();
      Object.assign(cover.style, {
        position: 'fixed', left: coverRect.left + 'px', top: coverRect.top + 'px',
        width: coverRect.width + 'px', height: coverRect.height + 'px', margin: '0', zIndex: '90'
      });
      panel.inert = true;
      panel.classList.add('envelope-arriving');
      panel.hidden = false;
      window.scrollTo(0, 0);

      const options = { duration: 970, easing: 'cubic-bezier(.27,.75,.30,1)', fill: 'both' };
      cover.classList.add('envelope-transferring');
      await Promise.all([
        animate(cover, [{ opacity: 1 }, { opacity: 0 }], options),
        animate(panel, [{ opacity: 0 }, { opacity: 1 }], options),
        ...headings.map((heading, i) => flyHeading(heading, origins[i], options))
      ]);
    } finally {
      effects.forEach(timer => clearTimeout(timer));
      releasePaper?.();
      labels.forEach(label => label.remove());
      animations.forEach(animation => animation.cancel());
      reveal();
    }
  })().catch(error => console.warn('Se abrió el sobre con la transición simplificada.', error));
}
