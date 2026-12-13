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

  function avisar(evento, aviso = crearIdAviso()) {
    const body = new URLSearchParams({ evento, aviso });
    const reintentar = () => enviar(body).catch(error => {
      console.warn('No se pudo solicitar el aviso de Discord.', error);
    });
    enviar(body).catch(() => {
      if (navigator.onLine) setTimeout(reintentar, 1000);
      else window.addEventListener('online', reintentar, { once: true });
    });
  }

  document.addEventListener('adri-envelope-opened', () => avisar('sobre_abierto'));
  document.addEventListener('adri-entry-riddle-solved', () => avisar('acertijo_resuelto'));
  document.addEventListener('adri-letter-last-page', () => avisar('ultima_pagina'));
  document.addEventListener('adri-constellation-completed', () => avisar('constelacion_completada'));
  document.addEventListener('adri-final-surprise-opened', () => avisar('sorpresa_abierta'));
  document.querySelector('.letter-playlist-link')?.addEventListener('click', () => avisar('enlace_playlist_pulsado'));
  avisar('visita', idDeVisita());
})();
