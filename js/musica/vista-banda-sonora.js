const soundtrackChoices = document.querySelectorAll('.soundtrack-choice input');
function selectSoundtrack(value) {
  document.documentElement.classList.toggle('contraportada', value === 'contraportada');
  for (const choice of soundtrackChoices) choice.checked = choice.value === value;
}
for (const choice of soundtrackChoices) {
  choice.addEventListener('change', () => selectSoundtrack(choice.value));
}
for (const row of document.querySelectorAll('#playlist .tracktop')) {
  const artwork = row.querySelector('.cover-art img');
  if (!artwork) continue;
  const thumbnail = document.createElement('img');
  thumbnail.className = 'sleeve-cover';
  thumbnail.src = artwork.src;
  thumbnail.alt = '';
  row.append(thumbnail);
}
window.addEventListener('pageshow', () => {
  selectSoundtrack(document.querySelector('#cover .soundtrack-choice input:checked').value);
});
