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

  function getAudio() {
    return document.getElementById(fragment)?.querySelector('audio');
  }

  function update() {
    const audio = getAudio();
    const playing = Boolean(audio?.adriPlaying());
    player.hidden = !dialog.open || !audio;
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
      for (const event of ['play', 'playing', 'pause', 'ended']) opened?.addEventListener(event, update);
      for (const event of ['error', 'playblocked']) opened?.addEventListener(event, () => showError(opened));
    }
    update();
  }

  dialog.addEventListener('click', event => {
    const note = event.target.closest('.letter-note[data-letter-fragment]');
    if (!note) return;
    requestedBy = note;
    useFragment(note.dataset.letterFragment);
  });
  dialog.addEventListener('adri-letter-view', update);
  new MutationObserver(update).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  play.addEventListener('click', () => useFragment(fragment));
  close.addEventListener('click', () => {
    if (getAudio()) sources.get(fragment).click();
    sourceObserver.disconnect();
    fragment = '';
    update();
    if (requestedBy?.getClientRects().length) requestedBy.focus();
    else dialog.querySelector('.dialog-close').focus();
  });
})();
