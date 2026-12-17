const flexionarPapel = (() => {
  const texture = new Image();
  texture.src = 'assets/imagenes/texturas/algodon-fino.webp';

  return function flexionarPapel(paper, extraction) {
    const width = paper.offsetWidth;
    const height = paper.offsetHeight;
    if (!texture.complete || !texture.naturalWidth || !width || !height) return;

    const atlas = document.createElement('canvas');
    const sheet = document.createElement('canvas');
    const source = atlas.getContext('2d');
    const target = sheet.getContext('2d');
    if (!source || !target) return;

    const scale = Math.min(devicePixelRatio || 1, 2);
    const pad = 8;
    atlas.width = Math.ceil(width * scale);
    atlas.height = Math.ceil(height * scale);
    sheet.width = Math.ceil((width + 2 * pad) * scale);
    sheet.height = Math.ceil((height + 2 * pad) * scale);
    sheet.className = 'envelope-flex-surface';
    sheet.setAttribute('aria-hidden', 'true');
    Object.assign(sheet.style, {
      width: (width + 2 * pad) + 'px',
      height: (height + 2 * pad) + 'px'
    });

    source.scale(scale, scale);
    source.beginPath();
    if (source.roundRect) source.roundRect(0, 0, width, height, 2);
    else source.rect(0, 0, width, height);
    source.clip();
    source.drawImage(texture, 0, 0, width, height);
    const density = source.createLinearGradient(0, 0, width, height);
    density.addColorStop(0, '#fffaf082');
    density.addColorStop(.52, '#fff9ee22');
    density.addColorStop(1, '#a783512b');
    source.fillStyle = density;
    source.fillRect(0, 0, width, height);
    source.strokeStyle = '#9b764c68';
    source.strokeRect(.5, .5, width - 1, height - 1);
    source.strokeStyle = '#fffdf294';
    source.strokeRect(1.5, 1.5, width - 3, height - 3);

    source.textAlign = 'center';
    source.textBaseline = 'middle';
    for (const line of paper.querySelectorAll('.envelope-name, small')) {
      const style = getComputedStyle(line);
      source.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ');
      source.fillStyle = style.color;
      source.fillText(line.textContent, width / 2, line.offsetTop + line.offsetHeight / 2);
    }

    const { delay, duration } = extraction.effect.getTiming();
    const bands = 23;
    let frame;
    let mounted = false;

    function clean() {
      cancelAnimationFrame(frame);
      paper.classList.remove('envelope-flexing');
      sheet.remove();
    }

    function render() {
      const progress = (Number(extraction.currentTime) - delay) / duration;
      if (progress >= .77 || extraction.playState === 'idle') {
        clean();
        return;
      }
      if (progress > .06) {
        const tension = Math.sin(Math.PI * Math.min(1, (progress - .06) / .71));
        if (!mounted) {
          paper.append(sheet);
          paper.classList.add('envelope-flexing');
          mounted = true;
        }
        target.setTransform(scale, 0, 0, scale, pad * scale, pad * scale);
        target.clearRect(-pad, -pad, width + 2 * pad, height + 2 * pad);
        for (let i = 0; i < bands; i++) {
          const v = i / bands;
          const next = (i + 1) / bands;
          const flex = (1 - v) ** 2 * tension;
          const y = v * height - flex * height * .063;
          const bottom = next * height - (1 - next) ** 2 * tension * height * .057;
          const x = flex * width * .034;
          const bandWidth = width * (1 - flex * .026);
          const bandHeight = bottom - y + .45;
          target.drawImage(atlas, 0, atlas.height * v, atlas.width, atlas.height / bands, x, y, bandWidth, bandHeight);
          target.fillStyle = `rgba(99,64,33,${tension * .12 * Math.sin(v * Math.PI)})`;
          target.fillRect(x, y, bandWidth, bandHeight);
        }
      }
      frame = requestAnimationFrame(render);
    }

    frame = requestAnimationFrame(render);
    return clean;
  };
})();
