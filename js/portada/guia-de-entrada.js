(() => {
  const guide = document.getElementById('entry-guide');
  const steps = guide.querySelector('.entry-guide-steps');
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Cómo leer y escuchar la carta';
  details.append(summary);
  const mobile = matchMedia('(max-width: 700px), (pointer: coarse) and (max-height: 500px)');
  function layoutGuide() {
    if (mobile.matches && !details.isConnected) {
      steps.before(details);
      details.append(steps);
    } else if (!mobile.matches && details.isConnected) {
      details.replaceWith(steps);
    }
  }
  layoutGuide();
  mobile.addEventListener('change', layoutGuide);
  guide.addEventListener('close', () => {
    document.getElementById('discover').focus({ preventScroll: true });
  });
  guide.showModal();
})();
