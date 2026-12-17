(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const folding = new Set();

  // Reveal each card once without changing its layout or waiting for images.
  if ('IntersectionObserver' in window && Element.prototype.animate && !reduce.matches) {
    const cards = document.querySelectorAll('#playlist .track');
    const pending = new Set(cards);
    const active = new Map();
    function show(card, immediate, delay = 0) {
      if (immediate) active.get(card)?.cancel();
      if (!pending.delete(card)) return;
      observer.unobserve(card);
      card.style.removeProperty('opacity');
      if (immediate || reduce.matches) return;
      const anim = card.animate([
        {opacity:0, transform:'translateY(16px)'},
        {opacity:1, transform:'translateY(0)'}
      ], {duration:485, delay, easing:'cubic-bezier(.22,.65,.3,1)', fill:'backwards'});
      active.set(card, anim);
      anim.onfinish = anim.oncancel = () => active.delete(card);
    }
    const observer = new IntersectionObserver(entries => {
      let count = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting || !pending.has(entry.target)) continue;
        show(entry.target, false, Math.min(4, count++) * 65);
      }
    }, {threshold:0});
    for (const card of cards) {
      card.style.animation = 'none';
      card.style.opacity = '0';
      observer.observe(card);
      const revealNow = () => show(card, true);
      card.addEventListener('focusin', revealNow, {once:true});
      card.addEventListener('click', revealNow, {once:true, capture:true});
    }
    reduce.addEventListener?.('change', () => {
      if (reduce.matches) cards.forEach(card => show(card, true));
    });
  }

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
      if (opening) {
        for (const other of document.querySelectorAll('#playlist .track details[open]')) {
          if (other !== details) other.foldSong?.(false);
        }
      }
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
