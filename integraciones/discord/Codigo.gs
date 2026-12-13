function doGet() {
  return ContentService.createTextOutput('Servicio de avisos disponible.');
}

function doPost(e) {
  function responder(texto) {
    return ContentService.createTextOutput(texto);
  }

  var parametros = e && e.parameter ? e.parameter : {};
  var evento = parametros.evento;
  var eventos = {
    visita: { mensaje: '👀 Alguien entró en la web', clave: 'ULTIMA_VISITA' },
    sobre_abierto: { mensaje: '💌 Alguien abrió el sobre', clave: 'ULTIMO_AVISO' },
    acertijo_resuelto: { mensaje: '🔑 Alguien resolvió el acertijo de entrada', clave: 'ULTIMO_ACERTIJO' },
    ultima_pagina: { mensaje: '📖 Alguien llegó a la última página de la carta', clave: 'ULTIMA_PAGINA' },
    constelacion_completada: { mensaje: '⭐ Alguien completó la constelación', clave: 'ULTIMA_CONSTELACION' },
    sorpresa_abierta: { mensaje: '🎁 Alguien abrió la sorpresa final', clave: 'ULTIMA_SORPRESA' },
    enlace_playlist_pulsado: { mensaje: '🎵 Alguien pulsó el enlace a la lista de YouTube', clave: 'ULTIMO_ENLACE_PLAYLIST', limite: 120 },
    boton_pulsado: { mensaje: '🔘 Alguien pulsó', clave: 'ULTIMO_BOTON', limite: 120 }
  };
  if (!Object.prototype.hasOwnProperty.call(eventos, evento)) {
    return responder('Evento desconocido');
  }
  var avisoConfigurado = eventos[evento];

  var propiedades = PropertiesService.getScriptProperties();
  var webhook = propiedades.getProperty('DISCORD_WEBHOOK_URL');
  if (!webhook) return responder('Falta configurar el webhook');

  var aviso = parametros.aviso;
  if ((aviso || evento === 'boton_pulsado') && !/^[a-f0-9]{24}$/.test(aviso)) {
    return responder('Aviso invalido');
  }

  var clave = avisoConfigurado.clave;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return responder('Espera unos segundos');

  try {
    var ahora = Date.now();
    var cache = CacheService.getScriptCache();
    var claveMinuto = evento + '-minuto:' + Math.floor(ahora / 60000);
    var totalMinuto = Number(cache.get(claveMinuto) || 0);
    var claveAviso = aviso ? evento + ':' + aviso : null;
    if (claveAviso && cache.get(claveAviso)) return responder('Aviso repetido');
    if (totalMinuto >= (avisoConfigurado.limite || 12)) return responder('Demasiados avisos seguidos');

    // Older versions of the page still send events without an id.
    if (!aviso) {
      var ultimoAviso = Number(propiedades.getProperty(clave) || 0);
      if (ahora - ultimoAviso < 60000) return responder('Aviso reciente');
    }

    var hora = Utilities.formatDate(
      new Date(ahora), 'Europe/Madrid', 'dd/MM/yyyy HH:mm'
    );
    var mensaje = avisoConfigurado.mensaje;
    if (evento === 'boton_pulsado') {
      var etiqueta = String(parametros.boton || '').replace(/[\x00-\x1F\x7F`]+/g, ' ').trim().slice(0, 100);
      mensaje += ' `' + (etiqueta || 'Botón') + '`';
    }
    var confirmar = webhook.indexOf('?') >= 0 ? '&wait=true' : '?wait=true';
    var solicitud = {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      payload: JSON.stringify({
        content: mensaje + ' el ' + hora + ' (hora peninsular).',
        allowed_mentions: { parse: [] }
      })
    };
    var respuestaDiscord = UrlFetchApp.fetch(webhook + confirmar, solicitud);
    if (respuestaDiscord.getResponseCode() === 429) {
      var espera = Number(JSON.parse(respuestaDiscord.getContentText()).retry_after);
      if (espera > 0 && espera <= 3) {
        Utilities.sleep(Math.ceil(espera * 1000));
        respuestaDiscord = UrlFetchApp.fetch(webhook + confirmar, solicitud);
      }
    }
    var estadoDiscord = respuestaDiscord.getResponseCode();
    if (estadoDiscord < 200 || estadoDiscord >= 300) return responder('Discord no pudo guardar el aviso');

    cache.put(claveMinuto, String(totalMinuto + 1), 120);
    if (claveAviso) cache.put(claveAviso, 'enviado', 600);
    else propiedades.setProperty(clave, String(ahora));
    return responder('Aviso enviado');
  } finally {
    lock.releaseLock();
  }
}
