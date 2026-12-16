for (const row of document.querySelectorAll('#playlist .tracktop')) {
  const artwork = row.querySelector('.cover-art img');
  if (!artwork) continue;
  const thumbnail = document.createElement('img');
  thumbnail.className = 'sleeve-cover';
  thumbnail.src = artwork.src;
  thumbnail.alt = '';
  row.append(thumbnail);
}
