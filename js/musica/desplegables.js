(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const folding = new Set();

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
      const sleeve = summary.querySelector('.sleeve-cover');
      if (!deck || !sleeve || !deck.animate || reduce.matches) return;
      if (flight && flight.playState !== 'finished') {
        const remaining = open ? flight.effect.getTiming().duration - flight.currentTime : flight.currentTime;
        flight.updatePlaybackRate((open ? 1 : -1) * Math.max(.05, remaining / duration));
        return;
      }
      flight?.cancel();
      const a = sleeve.getBoundingClientRect();
      const b = deck.getBoundingClientRect();
      if (!a.width || !b.width) return;
      const dx = a.left + a.width / 2 - b.left - b.width / 2;
      const dy = a.top + a.height / 2 - b.top - b.height / 2;
      const drop = summary.getBoundingClientRect().bottom - b.top - b.height * .08;
      const start = Math.min(.76, a.width / b.width * .72);
      // Travel below the title, preserving the tilt and rotation of the record.
      const frames = Array.from({length: 33}, (_, i) => {
        const t = i / 32;
        const x = t * t * (3 - 2 * t);
        const arc = Math.sin(Math.PI * t) ** .82;
        return {
          translate: (dx * (1 - x)) + 'px ' + (dy * (1 - x) + drop * arc) + 'px',
          scale: String(start + (1 - start) * x - .13 * arc),
          rotate: (-7 * arc) + 'deg',
          opacity: Math.min(1, t * 5)
        };
      });
      const anim = deck.animate(frames, {duration, easing:'cubic-bezier(.32,.23,.68,.77)', fill:'both'});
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
