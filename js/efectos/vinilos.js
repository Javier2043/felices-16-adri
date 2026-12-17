(()=>{
const cover=document.getElementById('cover'),panel=document.getElementById('revealed'),envelope=cover.querySelector('.envelope');
for(const side of ['left','right']){const piece=document.createElement('span');piece.className='wax-piece '+side;piece.setAttribute('aria-hidden','true');piece.textContent='A';envelope.append(piece);}
let deckIndex=0;
for(const disc of panel.querySelectorAll('.record.cover-art')){
 const id='vinyl-metal-'+(++deckIndex);
 const deck=document.createElement('div');deck.className='vinyl-deck';disc.before(deck);deck.append(disc);
 deck.insertAdjacentHTML('beforeend',`<span class="vinyl-sheen" aria-hidden="true"></span><span class="vinyl-led" aria-hidden="true"></span><svg class="tonearm" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}-arm" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#fff5df"/><stop offset=".32" stop-color="#b5ac9e"/><stop offset=".56" stop-color="#f6eddb"/><stop offset="1" stop-color="#8b806e"/></linearGradient><radialGradient id="${id}-pivot" cx=".35" cy=".28"><stop stop-color="#77736f"/><stop offset=".48" stop-color="#292728"/><stop offset="1" stop-color="#111113"/></radialGradient><linearGradient id="${id}-brass" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#f7dfad"/><stop offset=".42" stop-color="#a9844f"/><stop offset=".75" stop-color="#d1ac69"/><stop offset="1" stop-color="#63482a"/></linearGradient></defs><circle cx="85" cy="14" r="8.5" fill="url(#${id}-pivot)" stroke="url(#${id}-brass)" stroke-width="1.5"/><g class="arm-moving"><g class="arm-wobble"><path class="arm-shadow-path" d="M85 14 L78 44 Q77 48 73 51 L65 58" fill="none" stroke="rgba(10,5,8,0.52)" stroke-width="7" stroke-linecap="round"/><path d="M85 14 L78 44 Q77 48 73 51 L65 58" fill="none" stroke="#2d2024" stroke-width="6" stroke-linecap="round"/><path d="M85 14 L78 44 Q77 48 73 51 L65 58" fill="none" stroke="url(#${id}-arm)" stroke-width="2.8" stroke-linecap="round"/><rect x="59" y="53" width="11" height="7" rx="1.6" fill="url(#${id}-brass)" stroke="#d4bb87" stroke-width=".8" transform="rotate(-42 64.5 56.5)"/><circle cx="62" cy="59" r="1.4" fill="#ffe7b8"/><circle cx="85" cy="14" r="3.2" fill="url(#${id}-arm)"/></g></g></svg>`);
}
function write(el){if(!el)return;el.classList.remove('ink-writing');el.classList.add('ink-writing');}
write(cover.querySelector('.cover-name'));

new MutationObserver(()=>{if(!cover.hidden)write(cover.querySelector('.cover-name'));}).observe(cover,{attributes:true,attributeFilter:['hidden']});
})();
