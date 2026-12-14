(() => {
  const dialog = document.getElementById('pdf-dialog');
  const player = document.getElementById('letter-audio-player');
  const title = document.getElementById('letter-audio-title');
  const play = document.getElementById('letter-audio-play');
  const close = document.getElementById('letter-audio-close');
  const status = document.getElementById('letter-audio-status');
  if (!dialog || !player || !title || !play || !close || !status) return;
  const sources = new Map([...document.querySelectorAll('.song-play[aria-controls]')].map(button => [
    button.getAttribute('aria-controls'), button
  ]));
  const sourceObserver = new MutationObserver(update);
  let fragment = '';
  let requestedBy;
  const viewport = document.getElementById('letter-pages');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let strokes = [];
  let totalWidth = 0;

  function drawUnderline() {
    const audio = getAudio();
    const source = sources.get(fragment);
    if (!audio || !source) return;
    const start = Number(source.dataset.start) || 0;
    const end = Number(source.dataset.end) || audio.duration;
    if (!(end > start)) return;
    let remaining = totalWidth * Math.min(1, Math.max(0, (audio.currentTime - start) / (end - start)));
    for (const { line, width } of strokes) {
      line.style.transform = 'scaleX(' + Math.min(1, Math.max(0, remaining / width)) + ')';
      remaining -= width;
    }
  }

  function positionUnderline(scroll = false) {
    strokes.forEach(({ line }) => line.remove());
    strokes = [];
    totalWidth = 0;
    if (!dialog.open || !fragment || !getAudio()) return;
    const reading = viewport.classList.contains('letter-reading');
    const selector = reading ? '.letter-song-phrase' : '.letter-manuscript-mark';
    let first;
    for (const phrase of viewport.querySelectorAll(selector + '[data-song-phrase="' + fragment + '"]')) {
      const parent = reading ? phrase.closest('.letter-transcript') : phrase;
      const origin = parent.getBoundingClientRect();
      for (const rect of phrase.getClientRects()) {
        if (!rect.width || !rect.height) continue;
        first ??= rect;
        const line = document.createElement('i');
        line.className = 'letter-honey-line';
        line.setAttribute('aria-hidden', 'true');
        line.style.left = rect.left - origin.left + 'px';
        line.style.top = rect.bottom - origin.top - 2 + 'px';
        line.style.width = rect.width + 'px';
        parent.append(line);
        strokes.push({line, width: rect.width});
        totalWidth += rect.width;
      }
    }
    drawUnderline();
    if (scroll && first) {
      viewport.scrollBy({top: first.top - viewport.getBoundingClientRect().top - viewport.clientHeight * .35,
        behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    }
  }

  function getAudio() {
    return document.getElementById(fragment)?.querySelector('audio');
  }

  function update() {
    const audio = getAudio();
    const playing = Boolean(audio?.adriPlaying());
    player.hidden = !dialog.open || !audio;
    if (player.hidden && strokes.length) positionUnderline();
    play.textContent = playing ? 'Pausar' : 'Reproducir';
    dialog.querySelectorAll('.letter-note[data-letter-fragment]').forEach(note => {
      note.setAttribute('aria-pressed', String(playing && note.dataset.letterFragment === fragment));
    });
    dialog.querySelectorAll('[data-song-phrase]').forEach(el => {
      el.classList.toggle('is-song-active', playing && el.dataset.songPhrase === fragment);
    });
  }

  function showError(audio) {
    if (getAudio() !== audio) return;
    status.hidden = false;
    status.textContent = 'No se pudo reproducir. Puedes volver a intentarlo.';
    update();
  }

  function useFragment(id) {
    const source = sources.get(id);
    if (!source) return;
    const audio = id === fragment ? getAudio() : null;
    status.hidden = true;
    if (audio?.adriPlaying()) {
      audio.adriPause();
    } else if (audio && !audio.error && !audio.ended &&
      (source.dataset.end === undefined || audio.currentTime < Number(source.dataset.end))) {
      audio.adriPlay().catch(() => showError(audio));
    } else {
      fragment = id;
      title.textContent = source.closest('.track').querySelector('h3').textContent.trim();
      const panel = document.getElementById(id);
      const current = panel.querySelector('audio');
      if (current && !current.adriPlaying()) source.click();
      if (!panel.querySelector('audio')) source.click();
      sourceObserver.disconnect();
      sourceObserver.observe(panel, { childList: true });
      const opened = getAudio();
      opened?.addEventListener('timeupdate', drawUnderline);
      for (const event of ['play', 'playing', 'pause', 'ended']) opened?.addEventListener(event, update);
      for (const event of ['error', 'playblocked']) opened?.addEventListener(event, () => showError(opened));
    }
    update();
  }

  dialog.addEventListener('click', event => {
    const note = event.target.closest('.letter-note[data-letter-fragment]');
    if (!note) return;
    requestedBy = note;
    const starting = fragment !== note.dataset.letterFragment || !getAudio()?.adriPlaying();
    useFragment(note.dataset.letterFragment);
    if (starting) positionUnderline(true);
  });
  dialog.addEventListener('adri-letter-view', () => { update(); positionUnderline(); });
  new ResizeObserver(() => positionUnderline()).observe(viewport);
  new MutationObserver(update).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  play.addEventListener('click', () => useFragment(fragment));
  close.addEventListener('click', () => {
    if (getAudio()) sources.get(fragment).click();
    sourceObserver.disconnect();
    fragment = '';
    positionUnderline();
    update();
    if (requestedBy?.getClientRects().length) requestedBy.focus();
    else dialog.querySelector('.dialog-close').focus();
  });
})();
