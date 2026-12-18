(() => {
  const sky = document.createElement('div');
  sky.className = 'music-stars';
  sky.setAttribute('aria-hidden', 'true');
  const stars = [];
  for (let i = 0; i < 5; i++) {
    const path = document.createElement('span');
    const star = document.createElement('i');
    const halo = document.createElement('span');
    halo.className = 'music-star-halo';
    path.append(halo, star);
    path.classList.toggle('visible', i < 3);
    path.style.setProperty('--drift-duration', (8 + Math.random() * 6) + 's');
    path.style.setProperty('--drift-delay', (-Math.random() * 8) + 's');
    sky.append(path);
    stars.push(path);
  }
  document.body.prepend(sky);

  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const guide = document.getElementById('entry-guide');
  const reader = document.getElementById('pdf-dialog');
  const root = document.documentElement;
  const obscured = () => reader.open || root.classList.contains('in-cinema');
  let changeTimer;
  function scheduleChange() {
    clearTimeout(changeTimer);
    if (document.hidden || quiet.matches || guide.open || obscured()) return;
    changeTimer = setTimeout(() => {
      const count = stars.filter(path => path.classList.contains('visible')).length;
      const add = count === 2 || (count < 5 && Math.random() < .5);
      const candidates = stars.filter(path => path.classList.contains('visible') !== add);
      candidates[Math.floor(Math.random() * candidates.length)].classList.toggle('visible', add);
      scheduleChange();
    }, 3500 + Math.random() * 3500);
  }
  scheduleChange();
  document.addEventListener('visibilitychange', scheduleChange);

  const playing = new Set();
  let analyser, spectrum, previous, frame = 0;
  let mean, deviation, lastAttack, nextBeat, period, lastSample;
  let lastPulse = -Infinity;
  const attacks = [];

  function reset() {
    attacks.length = 0;
    mean = deviation = period = nextBeat = 0;
    lastSample = lastAttack = -Infinity;
    previous?.fill(0);
    delete sky.dataset.bpm;
  }

  // Score possible beat intervals against recent attacks, allowing missing beats.
  function estimatePeriod() {
    let best = 0, bestScore = 0;
    for (let bpm = 60; bpm <= 175; bpm++) {
      const interval = 60000 / bpm;
      let score = 0;
      for (let i = 1; i < attacks.length; i++) {
        for (let j = Math.max(0, i - 4); j < i; j++) {
          const gap = attacks[i] - attacks[j];
          const beats = Math.round(gap / interval);
          if (beats < 1 || beats > 4) continue;
          const error = Math.abs(gap - beats * interval);
          score += Math.max(0, 1 - error / 65) / beats;
        }
      }
      if (score > bestScore) { bestScore = score; best = interval; }
    }
    return bestScore >= 2 ? best : 0;
  }

  function pulse(now) {
    if (now - lastPulse < 330) return;
    lastPulse = now;
    for (const path of stars) {
      if (!path.classList.contains('visible')) continue;
      const halo = path.querySelector('.music-star-halo');
      halo.animate([
        {opacity: 0},
        {opacity: .85, offset: .45},
        {opacity: 0}
      ], {duration: Math.min(650, (period || 440) * .94), easing: 'ease-in-out'});
    }
  }
  function sample(now) {
    frame = requestAnimationFrame(sample);
    if (now - lastSample < 22) return;
    lastSample = now;
    analyser.getByteFrequencyData(spectrum);
    if (window.adriMeter) window.adriMeter(spectrum, now);
    let flux = 0, peak = 0;
    for (let i = 1; i < spectrum.length; i++) {
      const weight = i < 10 ? 3 : 1;
      flux += weight * Math.max(0, spectrum[i] - previous[i]);
      peak = Math.max(peak, spectrum[i]);
    }
    previous.set(spectrum);
    flux /= spectrum.length;
    if (attacks.length && now - lastAttack > 2400) reset();
    if (peak < 9) {
      mean *= .91;
      deviation *= .91;
      return;
    }
    if (flux > Math.max(2, mean + deviation * 1.65) && now - lastAttack > 190) {
      lastAttack = now;
      attacks.push(now);
      if (!period) pulse(now);
      if (attacks.length > 16) attacks.shift();
      if (attacks.length >= 4) {
        const estimate = estimatePeriod();
        if (estimate) {
          if (!period) nextBeat = now;
          period = estimate;
          sky.dataset.bpm = String(Math.round(60000 / period));
          // Correct the phase gently when an attack lands near the predicted beat.
          const offset = now - nextBeat;
          const error = offset - Math.round(offset / period) * period;
          if (Math.abs(error) < 95) nextBeat += error * .35;
        }
      }
    }
    deviation += .09 * (Math.abs(flux - mean) - deviation);
    mean += .09 * (flux - mean);
    if (period && now >= nextBeat) {
      pulse(now);
      nextBeat += (1 + Math.floor((now - nextBeat) / period)) * period;
    }
  }

  function sync() {
    cancelAnimationFrame(frame);
    reset();
    if (playing.size && !document.hidden && !quiet.matches && !guide.open && !obscured()) frame = requestAnimationFrame(sample);
  }

  window.adriEstrellas = {conectar(audio, gain) {
    if (!analyser) {
      analyser = gain.context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = .12;
      spectrum = new Uint8Array(96);
      previous = new Uint8Array(spectrum.length);
    }
    gain.connect(analyser);
    const start = () => { playing.add(audio); sync(); };
    const stop = () => { if (playing.delete(audio)) sync(); };
    audio.addEventListener('playing', start);
    for (const event of ['pause','ended','waiting','emptied','error']) audio.addEventListener(event, stop);
    audio.addEventListener('seeking', reset);
    if (!audio.paused && audio.readyState >= 3) start();
  }};
  document.addEventListener('visibilitychange', sync);
  function refreshMotion() { scheduleChange(); sync(); }
  let covered = obscured();
  const overlays = new MutationObserver(() => {
    if (covered === obscured()) return;
    covered = obscured();
    refreshMotion();
    document.dispatchEvent(new Event('adri-overlay-change'));
  });
  overlays.observe(reader, {attributes:true, attributeFilter:['open']});
  overlays.observe(root, {attributes:true, attributeFilter:['class']});
  quiet.addEventListener?.('change', refreshMotion);
  guide.addEventListener('close', refreshMotion);
})();
