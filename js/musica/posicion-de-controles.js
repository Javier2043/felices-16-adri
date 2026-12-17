(() => {
  const mini = document.getElementById('fusion-mini');
  const background = document.getElementById('background-music-controls');
  if (!mini || !background) return;

  const disclosure = document.getElementById('background-music-disclosure');
  const mobile = matchMedia('(max-width: 600px)');
  const root = document.documentElement;

  function sync() {
    if (!mini.hidden) {
      root.style.setProperty('--song-bar-height', mini.getBoundingClientRect().height + 'px');
    }
    root.style.setProperty('--background-bar-height', background.getBoundingClientRect().height + 'px');
  }

  function setExpanded(expanded) {
    disclosure.setAttribute('aria-expanded', String(expanded));
    sync();
  }

  disclosure.addEventListener('click', () => {
    setExpanded(disclosure.getAttribute('aria-expanded') === 'false');
  });
  background.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !mobile.matches || disclosure.getAttribute('aria-expanded') !== 'true') return;
    event.preventDefault();
    setExpanded(false);
    disclosure.focus();
  });
  mobile.addEventListener('change', () => {
    if (!mobile.matches) setExpanded(false);
  });

  const observer = new ResizeObserver(sync);
  observer.observe(mini);
  observer.observe(background);
  new MutationObserver(sync).observe(mini, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('resize', sync);
  sync();

  const revealed = document.getElementById('revealed');
  if (revealed) {
    const tools = document.createElement('aside');
    tools.id = 'quick-nav-tools';
    tools.setAttribute('aria-label', 'Accesos rápidos');
    tools.hidden = true;
    const collapseBtn = document.createElement('button');
    collapseBtn.type = 'button';
    collapseBtn.id = 'quick-collapse-tracks';
    collapseBtn.textContent = 'Plegar pistas';
    collapseBtn.hidden = true;
    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.id = 'quick-scroll-top';
    topBtn.textContent = '↑ Arriba';
    topBtn.hidden = true;
    tools.append(collapseBtn, topBtn);
    document.body.append(tools);

    let aboveThreshold = false;
    function syncTools() {
      if (revealed.hidden) {
        tools.hidden = true;
        return;
      }
      const openDetails = [...revealed.querySelectorAll('.track details[open]')];
      const showCollapse = openDetails.length > 0;
      const showTop = aboveThreshold = window.scrollY > 260;
      collapseBtn.hidden = !showCollapse;
      if (showCollapse) collapseBtn.textContent = openDetails.length > 1 ? `Plegar (${openDetails.length})` : 'Plegar pista';
      topBtn.hidden = !showTop;
      tools.hidden = !showCollapse && !showTop;
    }

    collapseBtn.addEventListener('click', () => {
      revealed.querySelectorAll('.track details[open]').forEach(d => { if (d.foldSong) d.foldSong(false); else d.open = false; });
      syncTools();
    });
    topBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });

    window.addEventListener('scroll', () => {
      if (!revealed.hidden && (window.scrollY > 260) !== aboveThreshold) syncTools();
    }, { passive: true });
    document.addEventListener('toggle', syncTools, true);
    new MutationObserver(syncTools).observe(revealed, { attributes: true, attributeFilter: ['hidden'] });
    syncTools();
  }
})();
