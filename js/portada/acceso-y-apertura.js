const birthdayStart = Date.parse('2027-01-07T00:00:00+01:00');
const birthdayEnd = Date.parse('2027-01-08T00:00:00+01:00');
let riddleUnlocked = false;
document.getElementById('discover').addEventListener('click',function(){
 const cover=document.getElementById('cover');
 if(cover.hidden||cover.classList.contains('physical-opening'))return;
 if(!riddleUnlocked){const dialog=document.getElementById('entry-riddle');if(!dialog.open){dialog.showModal();document.getElementById('riddle-title').focus();}return;}
 riddleUnlocked=false;
 this.setAttribute('aria-expanded','true');this.disabled=true;
 animarSobre(cover,document.getElementById('revealed'));
});
