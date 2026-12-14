(() => {
  const guide = document.getElementById('entry-guide');
  guide.addEventListener('close', () => {
    document.getElementById('discover').focus({ preventScroll: true });
  });
  guide.showModal();
})();
