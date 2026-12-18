(() => {
  const dialog = document.getElementById('pdf-dialog');
  const viewport = document.getElementById('letter-pages');
  if (!dialog || !viewport) return;

  const pages = [...viewport.querySelectorAll('.letter-page')];
  if (!pages.length) return;
  const images = pages.map(page => page.querySelector('img'));
  const desktop = matchMedia('(min-width: 760px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const zoomButton = document.getElementById('letter-zoom');
  const modeButton = document.getElementById('letter-mode');
  const resumeButton = document.getElementById('letter-resume');
  const storageKey = 'adri-carta-marcapaginas';
  const content = window.adriCartaContenido;
  const hasTranscript = Array.isArray(content) && content.length === pages.length - 1
    && content.every(page => Array.isArray(page) && page.length > 0);
  const paperTexture = new Image();
  paperTexture.src = 'assets/imagenes/texturas/algodon-fino.webp';

  const stage = document.createElement('div');
  stage.className = 'book-stage';
  viewport.append(stage);
  stage.append(...pages);
  const canvas = document.createElement('canvas');
  canvas.className = 'book-curl';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  stage.append(canvas);
  const ctx = canvas.getContext('2d');

  const nav = document.createElement('div');
  nav.className = 'letter-nav';
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Navegación de la carta');
  nav.innerHTML = '<button type="button" class="btn outline" aria-label="Página anterior">‹ Anterior</button><div class="letter-nav-center"><span class="letter-nav-status" aria-live="polite"></span><div class="letter-dots" role="group" aria-label="Páginas de la carta"></div></div><button type="button" class="btn outline" aria-label="Página siguiente">Siguiente ›</button>';
  const [prev, center, next] = nav.children;
  const [status, dotsWrap] = center.children;
  const dots = pages.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.dataset.page = String(i);
    dot.className = i === 0 ? 'letter-dot letter-dot-cover' : 'letter-dot';
    dot.setAttribute('aria-label', i === 0 ? 'Ir a la cubierta' : `Ir a la página ${i}`);
    dot.title = i === 0 ? 'Cubierta' : `Página ${i}`;
    dot.addEventListener('click', () => {
      if (turning) return;
      if (spread() && index > 0 && i > 0 && first(i) === first(index)) return;
      if (Math.abs(index - i) > 1) settle(i);
      else turn(i);
    });
    dotsWrap.append(dot);
    return dot;
  });
  viewport.after(nav);
  const hint = document.createElement('p');
  hint.className = 'letter-nav-hint';
  hint.textContent = 'Desliza la hoja o usa las flechas para pasar de página';
  nav.after(hint);

  let index = 0;
  let lastPageReached = false;
  let turning = null;
  let gesture = null;
  let frame = 0;
  const warmed = new WeakSet();
  function warmPages(page) {
    if (!dialog.open) return;
    const start = first(page);
    const end = start + (spread() ? 3 : 1);
    images.slice(Math.max(0, start - 1), end + 1).forEach(image => {
      if (!image || warmed.has(image)) return;
      image.loading = 'eager';
      warmed.add(image);
      image.decode?.().catch(() => warmed.delete(image));
    });
  }
  let zoomed = false;
  let reading = false;
  const lastKey = 'adri-last-read';
  let lastRead = 0;
  try {
    const n = Number(localStorage.getItem(lastKey));
    if (Number.isInteger(n) && n > 0 && n < pages.length) lastRead = n;
  } catch {}
  const resumeLast = document.createElement('button');
  resumeLast.type = 'button';
  resumeLast.className = 'btn outline';
  resumeLast.hidden = true;
  resumeButton?.after(resumeLast);
  resumeLast.onclick = () => { if (!turning && lastRead) settle(lastRead); };
  let saved = 0;
  try {
    const stored = Number(localStorage.getItem(storageKey));
    if (Number.isInteger(stored) && stored > 0 && stored < pages.length) saved = stored;
  } catch {}

  const fragmentLabels = new Map([...document.querySelectorAll('.song-play[aria-controls]')].map(button => [
    button.getAttribute('aria-controls'),
    [button.closest('.track').querySelector('h3')?.textContent.trim(), button.textContent.match(/\(([^)]+)\)/)?.[1]].filter(Boolean).join(' · ')
  ]));

  function makeHeart() {
    const heart = document.createElement('span');
    heart.className = 'letter-heart';
    heart.setAttribute('aria-hidden', 'true');
    heart.innerHTML = '<svg viewBox="0 0 42 37" fill="none"><path pathLength="1" d="M21 33C18 31 4 22 4 13c0-9 10-12 17-3 6-9 18-7 17 2-1 8-11 17-17 21Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return heart;
  }

  function appendNotes(target, keys) {
    if (!keys?.length) return;
    const notes = document.createElement('span');
    notes.className = 'letter-notes';
    for (const id of keys) {
      if (!fragmentLabels.has(id)) continue;
      const note = document.createElement('button');
      const label = 'Escuchar ' + fragmentLabels.get(id);
      note.type = 'button';
      note.className = 'letter-note';
      note.dataset.letterFragment = id;
      note.setAttribute('aria-pressed', 'false');
      note.setAttribute('aria-label', label);
      note.title = label;
      note.textContent = '♪';
      notes.append(note);
    }
    target.append(notes);
  }

  const songFragments = {
    'fragment-player-7-1': {
      phrases: ["sé que en ti puedo encontrar, esa voz que me abriga si el tiempo va mal, todo es perfecto si estás."],
      boxes: [
        { page: 1, top: 32.07, height: 1.72, left: 41.28, width: 48.06 },
        { page: 1, top: 33.79, height: 1.72, left: 9.74, width: 37.59 }
      ]
    },
    'fragment-player-1-1': {
      phrases: ["Conozco tu historia, tu amor, tu forma de ser, cuando te conocí supe que no te iba a olvidar, hay miles de millones y te sé reconocer."],
      boxes: [
        { page: 1, top: 33.79, height: 1.72, left: 47.84, width: 39.94 },
        { page: 1, top: 35.52, height: 1.72, left: 9.74, width: 76.41 }
      ]
    },
    'fragment-player-10-1': {
      bold: true,
      phrases: ["aunque adviertan al soldado, si está enamorado en guerra morirá."],
      boxes: [
        { page: 1, top: 56.6, height: 1.72, left: 36.97, width: 50.73 },
        { page: 1, top: 58.32, height: 1.72, left: 9.74, width: 6.26 }
      ]
    },
    'fragment-player-10-2': {
      bold: true,
      phrases: ["que eres experto en robarle latidos a mí corazón."],
      boxes: [
        { page: 2, top: 13.72, height: 1.72, left: 53.71, width: 34.92 },
        { page: 2, top: 15.44, height: 1.72, left: 9.74, width: 7.6 }
      ]
    },
    'fragment-player-8-1': {
      phrases: ["quiero pasar los días contigo, quiero casarme contigo, viajar el mundo contigo, poco más yo puedo pedir."],
      boxes: [
        { page: 1, top: 69.37, height: 1.72, left: 43.23, width: 40.35 },
        { page: 1, top: 71.09, height: 1.72, left: 9.74, width: 52.36 }
      ]
    },
    'fragment-player-2-1': {
      phrases: ["Todos tenemos una persona que deja marca casi sin ganas, y que solamente con una muestra de cariño cambian tu forma de ver el mundo."],
      boxes: [
        { page: 1, top: 78.69, height: 1.72, left: 78.15, width: 5.14 },
        { page: 1, top: 80.41, height: 1.72, left: 9.74, width: 79.7 },
        { page: 1, top: 82.14, height: 1.72, left: 9.74, width: 36.66 }
      ]
    },
    'fragment-player-2-4': {
      phrases: ["Gracias por hacerme brillar, porque al lado tuyo todo en la vida mejora."],
      boxes: [
        { page: 2, top: 17.88, height: 1.72, left: 49.8, width: 37.69 },
        { page: 2, top: 19.6, height: 1.72, left: 9.74, width: 24.44 }
      ]
    },
    'fragment-player-7-2': {
      phrases: ["siento que bailo por primera vez, eres el arte que endulza mi piel."],
      boxes: [
        { page: 2, top: 23.04, height: 1.72, left: 76.82, width: 9.24 },
        { page: 2, top: 24.77, height: 1.72, left: 9.74, width: 47.45 }
      ]
    },
    'fragment-player-9-1': {
      phrases: ["Y si esta vida no es para estar contigo, prefiero empezar de cero a estar con alguien distinto a tu cara, a tu pelo, a tu baile, a tu forma de amar, a tu forma de hablarme."],
      boxes: [
        { page: 2, top: 30.65, height: 1.72, left: 9.74, width: 73.84 },
        { page: 2, top: 32.37, height: 1.72, left: 9.74, width: 71.88 }
      ]
    },
    'fragment-player-3-2': {
      phrases: ["No se por dónde empezar a olvidar a alguien, no sé cómo terminar de querer a alguien."],
      boxes: [
        { page: 2, top: 43.41, height: 1.72, left: 18.06, width: 68.91 },
        { page: 2, top: 45.14, height: 1.72, left: 9.74, width: 6.98 }
      ]
    },
    'fragment-player-2-2': {
      phrases: ["Hoy en día me paro en frente del espejo, y sigo viendo tus ojos cada vez que miro a los míos, estaré aquí si necesitas que te quieran, cuando te fallen tus brazos recuerda que están los míos."],
      boxes: [
        { page: 2, top: 46.86, height: 1.72, left: 23.4, width: 63.36 },
        { page: 2, top: 48.58, height: 1.72, left: 9.74, width: 77.12 },
        { page: 2, top: 50.3, height: 1.72, left: 9.74, width: 25.47 }
      ]
    },
    'fragment-player-4-1': {
      phrases: ["Contigo bailaré aunque me tropiece, aunque se me pase el tiempo hasta no saber lo que digo", "conmigo llora si te apetece, cuenta tus estupideces. Adri, soy todo oídos."],
      boxes: [
        { page: 2, top: 53.75, height: 1.72, left: 34.3, width: 51.55 },
        { page: 2, top: 55.47, height: 1.72, left: 9.74, width: 78.36 },
        { page: 2, top: 57.19, height: 1.72, left: 9.74, width: 47.75 }
      ]
    },
    'fragment-player-2-3': {
      phrases: ["Y si un día tienes ganas de hablar conmigo, por favor, nunca te escondas, la vida da vueltas y vueltas, y vueltas como una rotonda, confío en la suerte, el destino y que hay algo ahí arriba que tiene memoria."],
      boxes: [
        { page: 2, top: 60.64, height: 1.72, left: 35.53, width: 53.39 },
        { page: 2, top: 62.36, height: 1.72, left: 9.74, width: 78.87 },
        { page: 2, top: 64.08, height: 1.72, left: 9.74, width: 48.16 }
      ]
    },
    'fragment-player-5-1': {
      phrases: ["tiene un cañón de alegría disparando en los ojos. Y todo aquel que le mira se llena de amor. Es el ángel de la guarda para los demonios, juro que no exagero, todo es corazón. Tiene la vida más vida si la tienes cerca. Es el paraguas, no te baila el agua sin más. Tiene la risa que alivia todos los problemas, es esa palabra que escucha cada suspirar. Es una vela encendida porque si hay un día en la oscuridad, vierte un ratito en la herida, por eso es mi amigo para bien y mal."],
      boxes: [
        { page: 3, top: 19.6, height: 1.72, left: 9.74, width: 75.17 },
        { page: 3, top: 21.32, height: 1.72, left: 9.74, width: 77.84 },
        { page: 3, top: 23.04, height: 1.72, left: 9.74, width: 79.19 },
        { page: 3, top: 24.77, height: 1.72, left: 9.74, width: 77.96 },
        { page: 3, top: 26.49, height: 1.72, left: 9.74, width: 78.15 },
        { page: 3, top: 28.21, height: 1.72, left: 9.74, width: 25.16 }
      ]
    },
    'fragment-player-5-2': {
      phrases: ["que bonito es saber que siempre estás ahí, quiero que sepas que voy a cuidar de ti, qué bonito es querer y poder confiar. Afortunado yo por tener tu amistad."],
      boxes: [
        { page: 3, top: 30.65, height: 1.72, left: 20.74, width: 68.59 },
        { page: 3, top: 32.37, height: 1.72, left: 9.74, width: 69.41 }
      ]
    },
    'fragment-player-6-1': {
      phrases: ["siempre que te veo solo pienso Joder. Que te diría de todo, de todo y no digo nada. Que se ha quedado un buen día, ya ves tú qué chorrada. Si no tengo el valor para soltarlo a la cara. ¿Cómo te explico yo a ti?"],
      boxes: [
        { page: 4, top: 12.71, height: 1.72, left: 20.73, width: 67.87 },
        { page: 4, top: 14.43, height: 1.72, left: 9.74, width: 76.91 },
        { page: 4, top: 16.15, height: 1.72, left: 9.74, width: 38.0 }
      ]
    },
    'fragment-player-6-5': {
      phrases: ["Que solo intento decir que por ti, de repente. La cabeza me va a más de doscientos veinte. Y solo hablo de ti, me lo dice la gente. Y no lo puedo evitar. Que solo intento explicar, si no lo has entendido.", "Que me muero por ti desde que te he conocido.", "Y no te puedo engañar, ya no tiene remedio. No me gustas, que no. Que no me encantas, te quiero"],
      boxes: [
        { page: 4, top: 16.15, height: 1.72, left: 48.25, width: 42.0 },
        { page: 4, top: 17.88, height: 1.72, left: 9.74, width: 77.54 },
        { page: 4, top: 19.6, height: 1.72, left: 9.74, width: 79.58 },
        { page: 4, top: 21.32, height: 1.72, left: 9.74, width: 17.35 },
        { page: 4, top: 24.77, height: 1.72, left: 29.77, width: 59.04 },
        { page: 4, top: 26.49, height: 1.72, left: 9.74, width: 26.91 }
      ]
    },
    'fragment-player-6-2': {
      phrases: ["Solo puedo dormir cuando duermo contigo."],
      boxes: [
        { page: 4, top: 21.32, height: 1.72, left: 27.61, width: 38.49 }
      ]
    },
    'fragment-player-6-4': {
      phrases: ["Y solo quiero gritar. Que no me gustas, me encantas."],
      boxes: [
        { page: 4, top: 21.32, height: 1.72, left: 66.62, width: 21.56 },
        { page: 4, top: 23.04, height: 1.72, left: 9.74, width: 24.65 }
      ]
    },
    'fragment-player-6-3': {
      phrases: ["Ten cuidado, cariño, tienes magia en los ojos. Si me puedo morir si me miras así."],
      boxes: [
        { page: 4, top: 23.04, height: 1.72, left: 34.9, width: 51.86 },
        { page: 4, top: 24.77, height: 1.72, left: 9.74, width: 19.01 }
      ]
    }
  };

  function appendParagraphText(target, texto) {
    const matches = [];
    for (const [id, data] of Object.entries(songFragments)) {
      for (const phrase of data.phrases) {
        let pos = 0;
        while ((pos = texto.indexOf(phrase, pos)) !== -1) {
          matches.push({ start: pos, end: pos + phrase.length, id, phrase });
          pos += phrase.length;
        }
      }
    }
    matches.sort((a, b) => a.start - b.start);
    let cursor = 0;
    for (const m of matches) {
      if (m.start < cursor) continue;
      if (m.start > cursor) target.append(document.createTextNode(texto.slice(cursor, m.start)));
      const span = document.createElement(songFragments[m.id].bold ? 'strong' : 'span');
      span.className = 'letter-song-phrase';
      span.dataset.songPhrase = m.id;
      span.textContent = m.phrase;
      target.append(span);
      cursor = m.end;
    }
    if (cursor < texto.length) target.append(document.createTextNode(texto.slice(cursor)));
  }

  function mountManuscriptMarks(pageEl, pageNumber) {
    for (const [id, data] of Object.entries(songFragments)) {
      for (const box of data.boxes) {
        if (box.page !== pageNumber) continue;
        const mark = document.createElement('span');
        mark.className = 'letter-manuscript-mark';
        mark.dataset.songPhrase = id;
        mark.setAttribute('aria-hidden', 'true');
        mark.style.setProperty('--mark-top', box.top + '%');
        mark.style.setProperty('--mark-height', box.height + '%');
        mark.style.setProperty('--mark-left', box.left + '%');
        mark.style.setProperty('--mark-width', box.width + '%');
        pageEl.append(mark);
      }
    }
  }

  const ribbons = pages.slice(1).map((page, offset) => {
    const pageNumber = offset + 1;
    const ribbon = document.createElement('button');
    ribbon.type = 'button';
    ribbon.className = 'letter-bookmark';
    ribbon.innerHTML = '<svg aria-hidden="true" width="13" height="17" viewBox="0 0 13 17" fill="none"><path d="M3 3h7v10l-3.5-2.8L3 13Z" stroke="currentColor" stroke-linejoin="round"/></svg>';
    ribbon.addEventListener('click', () => {
      saved = saved === pageNumber ? 0 : pageNumber;
      try {
        if (saved) localStorage.setItem(storageKey, String(saved));
        else localStorage.removeItem(storageKey);
      } catch {}
      updateControls();
    });
    page.append(ribbon);
    mountManuscriptMarks(page, pageNumber);
    if (!hasTranscript) return ribbon;

    const transcript = document.createElement('div');
    transcript.className = 'letter-transcript';
    for (const paragraph of content[offset]) {
      const text = document.createElement('p');
      text.className = 'letter-paragraph';
      appendParagraphText(text, paragraph.texto);
      if (paragraph.firma) text.append(makeHeart());
      appendNotes(text, paragraph.pistas);
      transcript.append(text);

      if (paragraph.firma || paragraph.pistas?.length) {
        const margin = document.createElement('span');
        margin.className = 'letter-margin';
        margin.style.setProperty('--letter-margin-top', paragraph.top + '%');
        if (paragraph.firma) {
          margin.classList.add('letter-margin-signature');
          margin.append(makeHeart());
        }
        appendNotes(margin, paragraph.pistas);
        page.append(margin);
      }
    }
    page.append(transcript);
    return ribbon;
  });

  // Keep the margin buttons beside their paragraphs, reserving room for later groups.
  if ('ResizeObserver' in window) {
    const fitNotes = new ResizeObserver(entries => {
      for (const {target, contentRect} of entries) {
        const height = contentRect.height;
        if (!height) continue;
        const groups = [...target.querySelectorAll('.letter-margin:not(.letter-margin-signature)')];
        const notes = groups.map(group => group.querySelectorAll('.letter-note'));
        let remaining = notes.reduce((sum, list) => sum + list.length, 0);
        if (!remaining) continue;
        const pitch = Math.min(29, (height - 6) / remaining);
        let next = 3;
        groups.forEach((group, i) => {
          const desired = parseFloat(group.style.getPropertyValue('--letter-margin-top')) * height / 100;
          const top = Math.max(next, Math.min(desired, height - 3 - remaining * pitch));
          group.style.top = top + 'px';
          for (const note of notes[i]) {
            note.style.width = note.style.height = (pitch - 2) + 'px';
          }
          remaining -= notes[i].length;
          next = top + notes[i].length * pitch;
        });
      }
    });
    pages.slice(1).forEach(page => fitNotes.observe(page));
  }

  const signatureObserver = new IntersectionObserver(entries => {
    const visible = entries.find(entry => entry.isIntersecting && dialog.open);
    if (!visible) return;
    signatureObserver.disconnect();
    visible.target.querySelector('path').animate(
      [{strokeDashoffset: 1}, {strokeDashoffset: 0}],
      {duration: 2100, easing: 'ease-in-out'}
    );
  }, {root: viewport, threshold: .6});
  viewport.querySelectorAll('.letter-heart').forEach(heart => signatureObserver.observe(heart));

  for (const source of document.querySelectorAll('.track .song-play:not([data-full])')) {
    const id = source.getAttribute('aria-controls');
    const pageIndex = pages.findIndex(page => page.querySelector('.letter-transcript [data-song-phrase="' + id + '"], .letter-transcript [data-letter-fragment="' + id + '"]'));
    if (pageIndex < 0) continue;
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'btn outline moment phrase-return';
    link.textContent = 'Volver a esta frase';
    link.onclick = () => {
      dialog.showModal();
      setReading(true);
      settle(pageIndex);
      const paragraph = pages[pageIndex].querySelector('[data-song-phrase="' + id + '"]')?.closest('.letter-paragraph')
        || pages[pageIndex].querySelector('.letter-paragraph [data-letter-fragment="' + id + '"]').closest('.letter-paragraph');
      paragraph.tabIndex = -1;
      paragraph.focus({preventScroll:true});
      paragraph.scrollIntoView({block:'center'});
      paragraph.classList.add('ink-return');
      setTimeout(() => paragraph.classList.remove('ink-return'), 3200);
    };
    source.closest('.music-actions').append(link);
  }

  function spread() {
    return desktop.matches && !reading && !zoomed;
  }

  function first(page) {
    return spread() && page > 0 ? page - (page + 1) % 2 : page;
  }

  function neighbor(direction) {
    if (direction > 0) return index === 0 ? 1 : first(index) + (spread() ? 2 : 1);
    return Math.max(0, first(index) - (spread() ? 2 : 1));
  }

  function display(page, visible = [first(page), ...(spread() && page > 0 ? [first(page) + 1] : [])]) {
    warmPages(page);
    stage.classList.toggle('book-spread', spread() && page > 0);
    pages.forEach((element, i) => { element.hidden = !visible.includes(i); });
  }

  function updateControls() {
    status.textContent = index === 0 ? 'Cubierta' : spread()
      ? `Páginas ${first(index)} y ${first(index) + 1} de ${pages.length - 1}`
      : `Página ${index} de ${pages.length - 1}`;
    next.textContent = index === 0 ? 'Abrir ›' : 'Siguiente ›';
    stage.classList.toggle('cover-closed', index === 0);
    prev.disabled = Boolean(turning) || index === 0;
    next.disabled = Boolean(turning) || neighbor(1) >= pages.length;
    zoomButton.hidden = index === 0 || reading;
    zoomButton.disabled = Boolean(turning);
    if (modeButton) {
      modeButton.hidden = index === 0 || !hasTranscript;
      modeButton.disabled = Boolean(turning);
    }
    resumeLast.hidden = index !== 0 || !lastRead || lastRead === saved;
    resumeLast.disabled = Boolean(turning);
    resumeLast.textContent = 'Seguir en la página ' + lastRead;
    if (resumeButton) {
      resumeButton.hidden = index !== 0 || !saved;
      resumeButton.disabled = Boolean(turning);
      resumeButton.textContent = `Retomar en la página ${saved}`;
    }
    const visiblePages = index === 0 ? [0] : (spread() ? [first(index), first(index) + 1] : [index]);
    dots.forEach((dot, i) => {
      const active = visiblePages.includes(i);
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-current', active ? 'page' : 'false');
      dot.disabled = Boolean(turning);
    });
    ribbons.forEach((ribbon, offset) => {
      const marked = saved === offset + 1;
      ribbon.setAttribute('aria-pressed', String(marked));
      ribbon.setAttribute('aria-label', `${marked ? 'Quitar' : 'Poner'} marcapáginas en la página ${offset + 1}`);
      ribbon.title = marked ? 'Quitar marcapáginas' : 'Guardar esta página';
    });
  }

  let zoomFactor=1, baseWidth=0;
  function setZoom(active, factor=1.7, width=stage.offsetWidth) {
    if(active && !zoomed) baseWidth=width/(stage.classList.contains('book-spread')?2:1);
    zoomFactor=active?factor:1;
    if (active) viewport.style.setProperty('--letter-zoom-width', Math.round(baseWidth * zoomFactor) + 'px');
    else viewport.style.removeProperty('--letter-zoom-width');
    zoomed = active;
    viewport.classList.toggle('letter-zoomed', active);
    zoomButton.setAttribute('aria-pressed', String(active));
    zoomButton.textContent = active ? 'Tamaño normal' : 'Ampliar';
    hint.textContent = active
      ? 'Desliza para leer. Usa los botones para pasar de página.'
      : 'Desliza la hoja o usa las flechas para pasar de página';
    viewport.scrollTo(0, 0);
    display(index);
    updateControls();
    dialog.dispatchEvent(new Event('adri-letter-view'));
  }

  function settle(destination) {
    cancelAnimationFrame(frame);
    frame = 0;
    turning = null;
    gesture = null;
    canvas.hidden = true;
    if (destination !== index) viewport.scrollTo(0, 0);
    const step = Math.sign(destination-index);
    index = destination;
    viewport.dataset.page=String(index);
    const fraction=index/Math.max(1,pages.length-1);
    stage.style.setProperty('--bound-left',(5+fraction*7)+'px');
    stage.style.setProperty('--bound-right',(12-fraction*7)+'px');
    if(step && index && dialog.open && !reducedMotion.matches && !document.documentElement.classList.contains('light-fx')){
      ribbons[index-1]?.animate?.([0,7,-3.6,1.45,-.5,0].map(angle=>({rotate:angle*Math.sign(step)+'deg',easing:'ease-in-out'})),
        {duration:860});
    }
    if (dialog.open && index > 0 && index !== lastRead) {
      lastRead = index;
      try { localStorage.setItem(lastKey, String(index)); } catch {}
    }
    if (index === 0 && zoomed) setZoom(false);
    display(index);
    updateControls();
    dialog.dispatchEvent(new Event('adri-letter-view'));
    if (dialog.open && !lastPageReached && !pages[pages.length - 1].hidden) {
      lastPageReached = true;
      document.dispatchEvent(new Event('adri-letter-last-page'));
    }
  }

  function canTurn(destination) {
    return !turning && destination >= 0 && destination < pages.length && destination !== index;
  }

  // Reuse two small textures for the moving leaf. The settled page keeps its original image.
  const face = document.createElement('canvas');
  const back = document.createElement('canvas');
  function prepareLeaf(image, width, height, cover) {
    for (const layer of [face, back]) {
      if (layer.width !== width) layer.width = width;
      if (layer.height !== height) layer.height = height;
    }
    const front = face.getContext('2d'), rear = back.getContext('2d');
    if (!front || !rear) return false;
    front.fillStyle = '#faf2e3';
    front.fillRect(0, 0, width, height);
    front.drawImage(image, 0, 0, width, height);
    rear.fillStyle = cover ? '#713147' : '#f7ecda';
    rear.fillRect(0, 0, width, height);
    if (!cover) {
      if (paperTexture.naturalWidth) rear.drawImage(paperTexture, 0, 0, width, height);
      rear.globalAlpha = .075;
      rear.drawImage(face, 0, 0);
      rear.globalAlpha = 1;
    }
    return true;
  }

  function begin(destination) {
    warmPages(destination);
    const forward = destination > index;
    const spreadTurn = spread() && index > 0 && destination > 0;
    const source = spreadTurn ? first(forward ? index : destination) + 1 : forward ? index : destination;
    const image = images[source];
    const reverseImage = spreadTurn ? images[first(forward ? destination : index)] : null;
    if (!ctx || !image?.naturalWidth) return false;
    const rect = stage.getBoundingClientRect();
    const pageRect = pages[source].getBoundingClientRect();
    const width = stage.classList.contains('book-spread') ? rect.width / 2 : pageRect.width || rect.width;
    const height = rect.height;
    if (!width || !height) return false;

    const single = !desktop.matches;
    const inset = single ? Math.min(.95, Math.max(.08, (rect.left - viewport.getBoundingClientRect().left + 4) / width)) : 1.1;
    const span = single ? 1.1 + inset : 2.25;
    const tall = single ? 1.22 : 1.4;
    const ratio = Math.min(devicePixelRatio || 1, single ? 1.25 : 1.5,
      Math.sqrt((single ? 460000 : 1100000) / (span * tall * width * height)));
    const canvasWidth = Math.round(width * span * ratio);
    const canvasHeight = Math.round(height * tall * ratio);
    if (single && !prepareLeaf(image, Math.round(width * ratio), Math.round(height * ratio), source === 0)) return false;
    canvas.style.left = single ? -inset * width + 'px' : '';
    canvas.style.width = single ? span * width + 'px' : '';
    canvas.style.top = single ? '-11%' : '';
    canvas.style.height = single ? '122%' : '';
    if (canvas.width !== canvasWidth) canvas.width = canvasWidth;
    if (canvas.height !== canvasHeight) canvas.height = canvasHeight;

    const strips = single ? 36 : Math.min(36, Math.max(22, Math.round(width / 11)));
    const grip = gesture ? Math.max(-1, Math.min(1, 2 * (gesture.y - rect.top) / height - 1)) : .34;
    turning = {
      grip, initialGrip:grip, strips, edges:new Float32Array(strips+1), rises:new Float32Array(strips+1),
      forward, destination, image, reverseImage, width, height, ratio, single, inset, progress: 0,
      cover: source === 0,
      verticalLift: Math.min(40, Math.max(8, (viewport.clientHeight - height) / 2 - 2)),
      paper: !single && source > 0 && paperTexture.naturalWidth ? ctx.createPattern(paperTexture, 'repeat') : null
    };
    if (spreadTurn) {
      display(index, forward ? [first(index), first(destination) + 1] : [first(destination), first(index) + 1]);
    } else {
      display(forward ? destination : index);
    }
    canvas.style.setProperty('--curl-width', width + 'px');
    canvas.hidden = false;
    paint();
    updateControls();
    return true;
  }

  function paint() {
    const { forward, image, reverseImage, width, height, ratio, progress, cover, strips, verticalLift, paper } = turning;
    const { single, inset, grip, edges, rises } = turning;
    const rotation = (forward ? progress : 1 - progress) * (single ? (cover ? .58 : .76) : 1);
    const angle = Math.PI * rotation;
    const lift = Math.sin(angle);
    const curl = lift * (cover ? .08 : 2.26);
    const strength = Math.sin(Math.PI * progress);
    const perspective = width * 4.3;
    const stripWidth = width / strips;
    const sourceWidth = image.naturalWidth / strips;
    const sourceHeight = image.naturalHeight;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(ratio, 0, 0, ratio, width * inset * ratio, height * (single ? .11 : .2) * ratio);

    // Project the curved sheet once. The silhouette also locates the cast shadow.
    let x = 0, depth = 0, crest = 0, farEdge = 0;
    const bend = cover || !single ? 0 : grip * strength * Math.min(height * .034, 16, verticalLift * .45);
    const arch = Math.min(verticalLift, height * .1) - Math.abs(bend);
    for (let i = 1; i <= strips; i++) {
      const u = (i - .5) / strips;
      const theta = angle + curl * (u - .5 + .24 * u * (1 - u));
      x += Math.cos(theta) * stripWidth;
      depth += Math.sin(theta) * stripWidth;
      edges[i] = x * perspective / (perspective - depth);
      rises[i] = -arch * depth / width;
      if (edges[i] > edges[crest]) crest = i;
      farEdge = Math.min(farEdge, edges[i]);
    }
    const ridge = edges[crest];
    if (strength > .005) {
      const edgeX = single || rotation < .5 ? ridge : farEdge;
      const direction = edgeX < 0 ? -1 : 1;
      const reach = direction * width * (.042 + .35 * lift);
      const shade = ctx.createLinearGradient(edgeX - reach * .05, height/2, edgeX + reach, height/2 + bend*.36);
      shade.addColorStop(0, '#391d10');
      shade.addColorStop(.09, '#44200fbe');
      shade.addColorStop(.28, '#4c281672');
      shade.addColorStop(.65, '#60391c25');
      shade.addColorStop(1, '#60391c00');
      ctx.globalAlpha = strength * .43;
      ctx.fillStyle = shade;
      ctx.fillRect(edgeX, 0, direction * width - edgeX, height);
      ctx.globalAlpha = 1;
    }

    const reverse = single ? null : ctx.createLinearGradient(-width, 0, width * .12, 0);
    reverse?.addColorStop(0, cover ? '#672b40' : '#fff8e67d');
    reverse?.addColorStop(.64, cover ? '#834858' : '#e3ccae38');
    reverse?.addColorStop(1, cover ? '#593141' : '#876c4d72');

    let left = 0, top = 0;
    const sliceWidth = face.width / strips;
    let mirrored = false;
    for (let i = 0; i < strips; i++) {
      const right = edges[i+1];
      const nextTop = rises[i+1];
      const strip = right - left;
      const cosine = Math.min(1, Math.abs(strip)/stripWidth);
      if (single) {
        if (left < -inset * width && right <= left) break;
        if (Math.abs(strip) > .035) {
          const y = (top + nextTop) * .5;
          const skew = bend * ((i + .5) / strips) ** 2;
          const w = Math.abs(strip) + .65;
          const h = height - 2 * y;
          const flip = strip < 0;
          if (mirrored !== flip) {
            ctx.scale(-1, 1);
            mirrored = flip;
          }
          ctx.drawImage(flip ? back : face, i * sliceWidth, 0, sliceWidth, face.height,
            flip ? -left : left, y + skew, w, h);
        }
      } else if (Math.abs(strip) > .05) {
        const front = strip > 0;
        const edge = Math.sign(strip) * .85;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.lineTo(right + edge, nextTop);
        ctx.lineTo(right + edge, height - nextTop);
        ctx.lineTo(left, height - top);
        ctx.closePath();
        ctx.clip();

        if (front) {
          ctx.transform((strip + edge) / sourceWidth, (nextTop - top) / sourceWidth, 0,
            (height - top - nextTop) / sourceHeight, left, top);
          ctx.drawImage(image, i * sourceWidth, 0, sourceWidth, sourceHeight, 0, 0, sourceWidth, sourceHeight);
          ctx.fillStyle = `rgba(64,39,23,${(1 - Math.abs(cosine)) * .22})`;
          ctx.fillRect(0, 0, sourceWidth, sourceHeight);
          ctx.fillStyle = `rgba(255,244,218,${lift * Math.max(0, cosine) * .10})`;
          ctx.fillRect(0, 0, sourceWidth, sourceHeight);
        } else {
          // Fade the back of the sheet as it settles behind the spine.
          ctx.globalAlpha = reverseImage ? 1 : Math.min(1, (1 - rotation) / .16);
          if (!cover) {
            ctx.fillStyle = paper || '#f7ecda';
            ctx.fillRect(right + edge, nextTop, -strip - edge + .6, height - nextTop * 2);
          }
          if (!cover && !reverseImage && lift > .04) {
            // Light through a turning sheet: the ink on its front appears mirrored.
            ctx.save();
            ctx.globalAlpha *= .095 * lift;
            ctx.globalCompositeOperation = 'multiply';
            ctx.translate(left, top);
            ctx.scale(-1, 1);
            ctx.drawImage(image, i * sourceWidth, 0, sourceWidth, sourceHeight,
              0, 0, -strip - edge, height - top - nextTop);
            ctx.restore();
          }
          ctx.fillStyle = reverse;
          ctx.fillRect(right + edge, nextTop, -strip - edge + .6, height - nextTop * 2);
          if (reverseImage?.naturalWidth) {
            const slice = reverseImage.naturalWidth / strips;
            ctx.drawImage(reverseImage, (strips - 1 - i) * slice, 0, slice, reverseImage.naturalHeight,
              right + edge, nextTop, -strip - edge, height - top - nextTop);
            ctx.fillStyle = `rgba(64,39,23,${(1 - Math.abs(cosine)) * .24})`;
            ctx.fillRect(right + edge, nextTop, -strip - edge, height - top - nextTop);
          }
        }
        ctx.restore();
      }
      left = right;
      top = nextTop;
    }
    // One continuous wash across the paper avoids stripes between adjacent slices.
    if (single && strength > .005 && ridge > 1) {
      ctx.setTransform(ratio, 0, 0, ratio, width * inset * ratio, height * .11 * ratio);
      ctx.beginPath();
      ctx.moveTo(0,0);
      for (let i=1; i<=crest; i++) ctx.lineTo(edges[i], rises[i] + bend*(i/strips)**2);
      for (let i=crest; i>=0; i--) ctx.lineTo(edges[i], height - rises[i] + bend*(i/strips)**2);
      ctx.closePath();
      const gloss = ctx.createLinearGradient(0,0,ridge,0);
      gloss.addColorStop(0,'#41211054');
      gloss.addColorStop(.24,'#93522808');
      gloss.addColorStop(.47 + rotation * .25,'#fffaf24d');
      gloss.addColorStop(.88,'#74401c29');
      gloss.addColorStop(.98,'#44231155');
      gloss.addColorStop(1,'#fff1c859');
      ctx.fillStyle = gloss;
      ctx.globalAlpha = strength;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function playSound() {
    document.dispatchEvent(new Event('adri-page-turn'));
  }

  function finish(commit) {
    cancelAnimationFrame(frame);
    const current = turning;
    const end = commit ? 1 : 0;
    const destination = commit ? current.destination : index;
    if (commit) playSound();
    const from = current.progress;
    const duration = Math.max(150, Math.abs(end - from) * (current.cover ? 850 : 710));
    const dragged = from > 0;
    let start;
    function tick(now) {
      start ??= now;
      const t = Math.min(1, (now - start) / duration);
      const eased = dragged ? 1 - (1 - t) ** 2 : t * t * (3 - 2 * t);
      current.progress = from + (end - from) * eased;
      if (t === 1) {
        settle(destination);
        return;
      }
      paint();
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  function turn(destination) {
    if (!canTurn(destination)) return;
    if (reducedMotion.matches || zoomed || reading || !begin(destination)) {
      playSound();
      settle(destination);
      return;
    }
    finish(true);
  }

  prev.addEventListener('click', () => turn(neighbor(-1)));
  next.addEventListener('click', () => turn(neighbor(1)));
  resumeButton?.addEventListener('click', () => {
    turn(saved);
    viewport.focus({ preventScroll: true });
  });
  function setReading(active) {
    if (zoomed) setZoom(false);
    reading = active;
    viewport.classList.toggle('letter-reading', active);
    modeButton.setAttribute('aria-pressed', String(active));
    modeButton.textContent = active ? 'Volver al libro' : 'Modo lectura';
    hint.hidden = active;
    viewport.scrollTo(0, 0);
    settle(index);
  }
  modeButton?.addEventListener('click', () => setReading(!reading));
  zoomButton.addEventListener('click', () => {
    if (!turning && index > 0) setZoom(!zoomed);
  });
  stage.addEventListener('pointerdown', event => {
    if (pinch || reading || zoomed || turning || event.target.closest('button') || !event.isPrimary || event.button !== 0) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, direction: 0 };
  });
  stage.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.direction) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        gesture = null;
        return;
      }
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const direction = dx < 0 ? 1 : -1;
      if (!canTurn(neighbor(direction))) {
        gesture = null;
        return;
      }
      gesture.direction = direction;
      stage.setPointerCapture(event.pointerId);
      if (!reducedMotion.matches) begin(neighbor(direction));
    }
    if (!turning) return;
    turning.grip=Math.max(-1,Math.min(1,turning.initialGrip+2*dy/turning.height));
    turning.progress = Math.max(0, Math.min(.95, -gesture.direction * dx / turning.width));
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; paint(); });
  });

  function release(event, cancel) {
    if (gesture?.id !== event.pointerId) return;
    const { direction, x } = gesture;
    gesture = null;
    const commit = direction && !cancel && -direction * (event.clientX - x) > Math.min(62, stage.clientWidth * .19);
    if (turning) finish(commit);
    else if (commit) turn(neighbor(direction));
  }

  stage.addEventListener('pointerup', event => release(event, false));
  stage.addEventListener('pointercancel', event => release(event, true));
  stage.addEventListener('lostpointercapture', event => {
    if (event.target === stage) release(event, true);
  });
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (zoomed && viewport.contains(event.target)) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turn(neighbor(event.key === 'ArrowRight' ? 1 : -1));
  });
  document.getElementById('read-letter')?.addEventListener('click', () => {
    if (reading) setReading(false);
    settle(0);
    viewport.scrollTop = 0;
    warmPages(0);
  });
  dialog.addEventListener('close', () => {
    lastPageReached = false;
    if (zoomed) setZoom(false);
    settle(index);
  });
  let pinch=null, zoomFrame=0;
  const separation = ([a,b]) => Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  function paintZoom(){
    zoomFrame=0;
    if(!pinch)return;
    const {factor,x,y,u,v}=pinch;
    if(factor<=1.015){
      if(zoomed)setZoom(false);
      return;
    }
    if(!zoomed)setZoom(true,factor,pinch.width);
    else {
      zoomFactor=factor;
      viewport.style.setProperty('--letter-zoom-width',Math.round(baseWidth*factor)+'px');
    }
    const box=stage.getBoundingClientRect();
    viewport.scrollLeft+=box.left+u*box.width-x;
    viewport.scrollTop+=box.top+v*box.height-y;
  }
  function stopPinch(){
    if(zoomFrame){cancelAnimationFrame(zoomFrame);paintZoom();}
    pinch=null;
  }
  function syncLayout(){
    stopPinch();
    if(zoomed)setZoom(false);
    settle(index);
  }
  dialog.addEventListener('close',()=>{cancelAnimationFrame(zoomFrame);zoomFrame=0;pinch=null;});
  viewport.addEventListener('touchstart', event=>{
    if(event.touches.length!==2||reading||!index||(turning&&!gesture))return;
    if(gesture)settle(index);
    const [a,b]=event.touches, rect=stage.getBoundingClientRect();
    const x=(a.clientX+b.clientX)/2, y=(a.clientY+b.clientY)/2;
    const spreadView=stage.classList.contains('book-spread');
    const pageWidth=rect.width/(spreadView?2:1);
    const right=spreadView && x>rect.left+pageWidth;
    const page=spreadView?Math.min(pages.length-1,first(index)+Number(right)):index;
    pinch={x,y,width:rect.width,page,origin:zoomFactor,factor:zoomFactor,
      distance:Math.max(1,separation(event.touches)),
      u:Math.max(0,Math.min(1,(x-rect.left)/pageWidth-Number(right))),
      v:Math.max(0,Math.min(1,(y-rect.top)/rect.height))};
  },{passive:true});
  viewport.addEventListener('touchmove',event=>{
    if(!pinch||event.touches.length!==2)return;
    if(event.cancelable)event.preventDefault();
    const [a,b]=event.touches;
    pinch.x=(a.clientX+b.clientX)/2;
    pinch.y=(a.clientY+b.clientY)/2;
    pinch.factor=Math.max(1,Math.min(3.5,pinch.origin*separation(event.touches)/pinch.distance));
    if(pinch.factor>1.015 && index!==pinch.page)index=pinch.page;
    if(!zoomFrame)zoomFrame=requestAnimationFrame(paintZoom);
  },{passive:false});
  for(const type of ['touchend','touchcancel']) viewport.addEventListener(type,stopPinch,{passive:true});
  window.addEventListener('orientationchange',syncLayout);
  if (desktop.addEventListener) desktop.addEventListener('change', syncLayout);
  else desktop.addListener(syncLayout);
  dialog.addEventListener('resume-letter',e=>{
    if(dialog.open && Number.isInteger(e.detail) && pages[e.detail])settle(e.detail);
  });
  settle(0);
  viewport.classList.add('flip-ready');
})();
