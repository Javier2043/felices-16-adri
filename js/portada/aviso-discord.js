(() => {
  const endpoint = 'https://script.google.com/macros/s/AKfycbyttnvhFfKKvoYYoVLJhb_A3J9VWtzgFUEXqt9h8JXVQm1njs3r6LMhaEnhcq7iFcbXKg/exec';

  function enviar(body) {
    return fetch(endpoint, {
      method: 'POST',
      mode: 'no-cors',
      body,
      keepalive: true
    });
  }

  function crearIdAviso() {
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  function idDeVisita() {
    const clave = 'adri-aviso-visita';
    const ahora = Date.now();
    const id = crearIdAviso();
    try {
      const visita = JSON.parse(sessionStorage.getItem(clave));
      if (visita && ahora >= visita.hora && ahora - visita.hora < 10000) {
        return visita.id;
      }
      sessionStorage.setItem(clave, JSON.stringify({ id, hora: ahora }));
    } catch {
      // Si el navegador bloquea el almacenamiento, se puede enviar el aviso igualmente.
    }
    return id;
  }

  function avisar(evento, aviso = crearIdAviso(), boton) {
    const body = new URLSearchParams({ evento, aviso });
    if (boton) body.set('boton', boton);
    const reintentar = () => enviar(body).catch(error => {
      console.warn('No se pudo solicitar el aviso de Discord.', error);
    });
    enviar(body).catch(() => {
      if (navigator.onLine) setTimeout(reintentar, 1000);
      else window.addEventListener('online', reintentar, { once: true });
    });
  }

  function registrarPulsacion(boton) {
    if (boton.matches('.letter-playlist-link')) {
      avisar('enlace_playlist_pulsado');
      return;
    }

    const etiqueta = boton.getAttribute('aria-label')?.trim() || boton.textContent.trim()
      || boton.getAttribute('title')?.trim() || boton.id || 'Botón';
    avisar('boton_pulsado', crearIdAviso(), etiqueta.replace(/\s+/g, ' ').trim().slice(0, 100));
  }

  document.addEventListener('click', event => {
    if (!event.isTrusted) return;
    const boton = event.target.closest?.('button, [role="button"], summary, a.btn, input[type="button"], input[type="submit"], input[type="reset"]');
    if (boton) registrarPulsacion(boton);
  }, { capture: true });

  document.addEventListener('keydown', event => {
    if (!event.isTrusted || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
    const sobre = event.target.closest?.('.envelope[role="button"]');
    if (sobre) registrarPulsacion(sobre);
  }, { capture: true });

  document.addEventListener('adri-envelope-opened', () => avisar('sobre_abierto'));
  document.addEventListener('adri-entry-riddle-solved', () => avisar('acertijo_resuelto'));
  document.addEventListener('adri-letter-last-page', () => avisar('ultima_pagina'));
  document.addEventListener('adri-constellation-completed', () => avisar('constelacion_completada'));
  document.addEventListener('adri-final-surprise-opened', () => avisar('sorpresa_abierta'));
  avisar('visita', idDeVisita());
})();
