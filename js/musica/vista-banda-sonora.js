const nearCover = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const img = entry.target;
    nearCover.unobserve(img);
    img.loading = 'eager';
    img.decode?.().catch(() => {});
  }
}, {rootMargin:'500px 0px'}) : null;
for (const row of document.querySelectorAll('#playlist .tracktop')) {
  const artwork = row.querySelector('.cover-art img');
  if (!artwork) continue;
  const thumbnail = document.createElement('img');
  thumbnail.className = 'sleeve-cover';
  thumbnail.decoding = 'async';
  thumbnail.loading = artwork.loading;
  thumbnail.width = thumbnail.height = 80;
  thumbnail.style.height = 'auto';
  thumbnail.src = artwork.src;
  thumbnail.alt = '';
  row.append(thumbnail);
  nearCover?.observe(thumbnail);
}
