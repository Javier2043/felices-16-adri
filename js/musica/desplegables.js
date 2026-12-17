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

    let motion = null;
    let targetOpen = details.open;

    function settle(open) {
      motion?.cancel();
      motion = null;
      details.open = open;
      targetOpen = open;
      content.style.removeProperty('height');
      mark(details, false);
    }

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
        ? Math.min(480, 195 + Math.sqrt(distance) * 9)
        : Math.min(280, 145 + Math.sqrt(distance) * 7);
      const easing = opening ? 'cubic-bezier(.28,.18,.25,1)' : 'cubic-bezier(.24,.68,.26,1)';
      const animation = content.animate(
        [{ height: from + 'px', opacity }, { height: to + 'px', opacity: Number(opening) }],
        { duration, easing, fill: 'forwards' }
      );
      motion = animation;
      animation.onfinish = () => {
        if (motion === animation) settle(opening);
      };
    });

    details.addEventListener('toggle', () => {
      if (!details.open && motion) settle(false);
    });
  }
})();
