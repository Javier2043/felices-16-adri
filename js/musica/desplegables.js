(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const folding = new Set();

  // Measure the layout position without the previous frame's visual offset.
  const cards = Array.from(document.querySelectorAll('#playlist .track'), card => {
    card.style.animation = 'none';
    return {card, details:card.querySelector('details'), shift:0, opacity:1};
  });
  const panel = document.getElementById('revealed');
  const nearby = new Set(cards);
  let frame = 0;
  if ('IntersectionObserver' in window) {
    const byCard = new Map(cards.map(state => [state.card,state]));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const state = byCard.get(entry.target);
        if (entry.isIntersecting) nearby.add(state);
        else if (!state.entry) nearby.delete(state);
      }
      refreshCards();
    }, {rootMargin:'240px 0px'});
    cards.forEach(({card}) => observer.observe(card));
  }
  function refreshCards() {
    if (!frame && !panel.hidden && nearby.size) frame = requestAnimationFrame(paintCards);
  }
  function paintCards() {
    frame = 0;
    const height = document.documentElement.clientHeight;
    const active = cards.filter(state => nearby.has(state));
    const boxes = active.map(({card}) => card.getBoundingClientRect());
    let order = 0;
    active.forEach((state, i) => {
      const {card, shift} = state;
      const box = boxes[i];
      if (!box.height) return;
      if (state.entry?.playState === 'finished') state.entry = null;
      if (state.entry) {
        if (!reduce.matches && !card.matches(':focus-within') && !window.scrollY) return;
        state.entry.cancel();
        state.entry = null;
        refreshCards();
        return;
      }
      const top = box.top - shift;
      // The sticky heading needs an opaque backing only when text passes underneath.
      const pinned = state.details.open && top < -8;
      if (state.pinned !== pinned) {
        state.pinned = pinned;
        card.classList.toggle('heading-pinned', pinned);
      }
      const bottom = height - top - box.height;
      const visible = box.height + Math.min(top, bottom);
      const range = Math.min(155, height * .27, box.height * .92);
      const t = reduce.matches || card.matches(':focus-within') && document.activeElement.matches(':focus-visible')
        ? 1 : Math.max(0, Math.min(1, visible / range));
      const opacity = t * t * (3 - 2 * t);
      const offset = (bottom < top ? 1 : -1) * Math.min(42, range * .36) * (1 - opacity);
      if (!state.ready) {
        state.ready = true;
        if (opacity === 1 && !reduce.matches && card.animate) {
          state.entry = card.animate([
            {opacity:0,transform:'translateY(34px)'}, {opacity:1,transform:'none'}
          ], {duration:560,delay:Math.min(order++,5)*55,easing:'cubic-bezier(.22,.65,.3,1)',fill:'backwards'});
        }
      }
      if (state.opacity === opacity && state.shift === offset) return;
      state.shift = offset;
      state.opacity = opacity;
      card.style.opacity = opacity === 1 ? '' : String(opacity);
      card.style.transform = offset ? 'translate3d(0,' + offset + 'px,0)' : '';
    });
  }
  panel.addEventListener('toggle', refreshCards, true);
  window.addEventListener('scroll', refreshCards, {passive:true});
  window.addEventListener('resize', refreshCards);
  document.addEventListener('focusin', refreshCards);
  document.addEventListener('focusout', refreshCards);
  function refreshAll() {
    cards.forEach(({card}) => { card.style.opacity = card.style.transform = ""; });
    cards.forEach(state => {state.shift = 0; state.opacity = -1;});
    refreshCards();
  }
  document.addEventListener('adri-envelope-opened', refreshCards);
  document.addEventListener('visibilitychange', refreshCards);
  reduce.addEventListener?.('change', refreshAll);
  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(refreshCards);
    cards.forEach(({card}) => resize.observe(card));
    resize.observe(document.body);
  }
  refreshCards();

  function mark(details, active) {
    details.classList.toggle('song-folding-active', active);
    if (active) folding.add(details);
    else folding.delete(details);
    document.body.classList.toggle('song-folding', folding.size > 0);
  }

  for (const details of document.querySelectorAll('.track details')) {
    const summary = details.querySelector('summary');
    const list = details.querySelector('ol');
    if (!summary || !list) continue;

    const content = document.createElement('div');
    content.className = 'song-fold-content';
    list.before(content);
    content.append(list);

    const deck = summary.querySelector('.vinyl-deck');
    let flight = null;
    function moveDeck(open, duration) {
      if (!deck || !deck.animate || reduce.matches) return;
      if (flight && flight.playState !== 'finished') {
        const remaining = open ? flight.effect.getTiming().duration - flight.currentTime : flight.currentTime;
        flight.updatePlaybackRate((open ? 1 : -1) * Math.max(.05, remaining / duration));
        return;
      }
      flight?.cancel();
      // Keep the arm, disc and tilt independent of the short horizontal slide.
      const frames = [
        { translate:'16px 0', opacity:0, scale:'.94' },
        { translate:'0px 0', opacity:1, scale:'1' }
      ];
      const anim = deck.animate(frames, {
        duration, easing:'cubic-bezier(.36,.12,.26,1)', fill:'both'
      });
      if (!open) {
        anim.currentTime = duration;
        anim.playbackRate = -1;
      }
      flight = anim;
      anim.onfinish = () => {
        if (flight === anim && anim.playbackRate > 0) {
          anim.cancel();
          flight = null;
        }
      };
    }

    let motion = null;
    let targetOpen = details.open;

    function settle(open) {
      motion?.cancel();
      motion = null;
      if (!open) {
        flight?.cancel();
        flight = null;
      }
      if (details.open !== open) details.open = open;
      targetOpen = open;
      content.style.removeProperty('height');
      mark(details, false);
    }

    details.foldSong = open => {
      if ((motion ? targetOpen : details.open) !== open) summary.click();
    };

    summary.addEventListener('click', event => {
      if (!content.animate || reduce.matches) {
        if (motion) settle(targetOpen);
        return;
      }

      event.preventDefault();
      const opening = motion ? !targetOpen : !details.open;
      const from = details.open ? content.getBoundingClientRect().height : 0;
      const opacity = motion ? Number(getComputedStyle(content).opacity) : Number(details.open);
      motion?.cancel();
      targetOpen = opening;
      mark(details, true);

      let to = 0;
      if (opening) {
        details.open = true;
        content.style.removeProperty('height');
        to = content.getBoundingClientRect().height;
      }

      const distance = Math.abs(to - from);
      if (distance < 1) {
        settle(opening);
        return;
      }

      content.style.height = from + 'px';
      const duration = opening
        ? Math.min(590, 245 + Math.sqrt(distance) * 11)
        : Math.min(390, 240 + Math.sqrt(distance) * 6);
      const easing = opening ? 'cubic-bezier(.33,.08,.28,1)' : 'cubic-bezier(.24,.68,.26,1)';
      moveDeck(opening, duration);
      const animation = content.animate(
        [{ height: from + 'px', opacity }, { height: to + 'px', opacity: Number(opening) }],
        { duration, easing, fill: 'forwards' }
      );
      motion = animation;
      animation.onfinish = () => {
        if (motion === animation) settle(opening);
      };
    });

    // Start programmatic openings before the browser paints the open state.
    new MutationObserver(() => {
      if (!details.open && (motion || flight)) settle(false);
      else if (details.open && !motion && !flight) moveDeck(true, 550);
    }).observe(details, {attributes:true, attributeFilter:['open']});
  }
})();
