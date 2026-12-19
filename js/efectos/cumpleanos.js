(()=>{
const panel=document.getElementById('revealed'),cover=document.getElementById('cover');
const tracks=[...panel.querySelectorAll('.track')];
// Absolute word intervals in centiseconds, aligned to the recordings in this playlist.
// One start/end pair per displayed word. A gap means the underline waits for the voice.
const sungTimes = {
  'fragment-player-7-1':[
    6656,6700,6700,6750,6750,6768,6768,6778,6778,6890,6890,7004,7174,7231,7231,7286,
    7286,7350,7350,7368,7368,7500,7500,7526,7526,7548,7548,7626,7626,7680,7680,7778,
    7840,7912,7912,7970,7970,8096,8096,8121,8121,8218
  ],
  'fragment-player-7-2':[
    9052,9116,9116,9186,9186,9308,9308,9341,9341,9440,9440,9554,9610,9748,9748,9807,
    9807,9888,9888,9922,9922,10048,10048,10070,10070,10132
  ],
  'fragment-player-1-1':[
    2650,2754,2754,2774,2774,2852,2852,2866,2866,2906,2920,2934,2934,2968,2968,3008,
    3008,3060,3060,3096,3096,3130,3130,3202,3202,3246,3246,3262,3262,3282,3282,3302,
    3302,3320,3320,3354,3354,3418,3418,3440,3440,3470,3470,3504,3504,3556,3556,3594,
    3594,3608,3608,3632,3632,3750
  ],
  'fragment-player-10-1':[
    2948,2982,2982,3052,3052,3074,3074,3164,3164,3186,3186,3208,3208,3330,3330,3346,
    3346,3362,3362,3508
  ],
  'fragment-player-10-2':[
    5043,5080,5080,5116,5116,5166,5166,5182,5182,5226,5226,5330,5330,5364,5364,5378,
    5378,5452
  ],
  'fragment-player-8-1':[
    18079,18138,18138,18178,18178,18206,18206,18250,18250,18359,18359,18397,18397,18468,18468,18578,
    18578,18628,18628,18652,18652,18683,18683,18790,18790,18818,18818,18852,18852,18864,18864,18910,
    18910,18978
  ],
  'fragment-player-2-1':[
    998,1026,1026,1048,1048,1078,1078,1108,1108,1126,1126,1142,1142,1164,1164,1194,
    1194,1216,1216,1248,1248,1256,1256,1324,1324,1348,1348,1384,1384,1398,1398,1424,
    1424,1436,1436,1470,1470,1494,1494,1508,1508,1530,1530,1548,1548,1558,1558,1568,
    1568,1586
  ],
  'fragment-player-2-2':[
    7580,7605,7605,7622,7622,7638,7638,7662,7662,7691,7691,7696,7696,7712,7712,7738,
    7738,7802,7802,7820,7820,7888,7888,7910,7910,7930,7930,7956,7956,7978,7978,7994,
    7994,8008,8008,8034,8034,8042,8042,8054,8054,8118,8118,8170,8170,8188,8188,8208,
    8208,8264,8264,8278,8278,8292,8292,8334,8334,8346,8346,8368,8368,8394,8394,8416,
    8416,8446,8446,8490,8490,8502,8502,8520,8520,8538,8538,8588
  ],
  'fragment-player-2-3':[
    12320,12334,12334,12352,12352,12364,12364,12374,12374,12414,12414,12459,12459,12470,12470,12494,
    12494,12556,12556,12578,12578,12618,12618,12638,12638,12678,12678,12790,12790,12806,12806,12834,
    12834,12858,12858,12906,12906,12922,12922,12998,13034,13044,13044,13084,13084,13114,13114,13142,
    13142,13236,13272,13320,13320,13330,13330,13340,13340,13380,13380,13392,13392,13440,13440,13452,
    13452,13462,13462,13476,13476,13500,13500,13516,13516,13556,13556,13582,13582,13618,13618,13724
  ],
  'fragment-player-2-4':[
    14918,14966,14966,15004,15004,15054,15054,15128,15128,15156,15156,15172,15172,15190,15190,15220,
    15220,15246,15246,15266,15266,15280,15280,15308,15308,15418
  ],
  'fragment-player-9-1':[
    3720,3746,3746,3764,3764,3784,3784,3806,3806,3824,3824,3832,3832,3840,3840,3858,
    3858,3908,3908,3944,3944,3974,3974,3998,3998,4024,4024,4032,4032,4040,4040,4062,
    4062,4088,4088,4132,4132,4142,4142,4152,4152,4176,4176,4188,4188,4196,4196,4218,
    4218,4232,4232,4244,4244,4270,4270,4278,4278,4288,4288,4312,4312,4334,4334,4354,
    4354,4370,4370,4380,4380,4402,4402,4424,4424,4482
  ],
  'fragment-player-3-2':[
    7610,7678,7678,7748,7748,7766,7766,7784,7784,7812,7812,7867,7867,7888,7888,7902,
    7902,7948,7962,7990,7990,8004,8004,8030,8030,8060,8060,8102,8102,8134,8134,8166,
    8166,8202
  ],
  'fragment-player-4-1':[
    5093,5195,5210,5338,5344,5366,5366,5394,5394,5466,5508,5580,5580,5612,5612,5634,
    5634,5666,5666,5688,5688,5722,5722,5752,5752,5776,5776,5826,5826,5862,5862,5896,
    5896,5980,5980,6101,6128,6364,6364,6388,6388,6410,6410,6530,6556,6616,6616,6650,
    6650,6760,6786,6804,6804,6828,6828,6868,6868,7068
  ],
  'fragment-player-5-1':[
    1011,1042,1042,1058,1058,1098,1098,1118,1118,1176,1176,1252,1252,1268,1268,1284,
    1284,1344,1528,1548,1548,1570,1570,1610,1610,1628,1628,1642,1642,1684,1684,1710,
    1710,1752,1752,1770,1770,1816,2046,2067,2067,2084,2084,2120,2120,2142,2142,2154,
    2154,2204,2204,2232,2232,2268,2268,2342,2533,2582,2582,2600,2600,2626,2626,2714,
    2714,2734,2734,2762,2762,2828,3040,3089,3089,3114,3114,3152,3152,3178,3178,3218,
    3218,3244,3244,3266,3266,3296,3296,3360,3575,3594,3594,3606,3606,3674,3674,3688,
    3688,3710,3710,3746,3746,3764,3764,3792,3792,3818,3818,3886,4066,4112,4112,4130,
    4130,4182,4182,4196,4196,4240,4240,4268,4268,4318,4318,4384,4580,4600,4600,4624,
    4624,4674,4674,4704,4704,4754,4754,4782,4782,4926,5101,5128,5128,5152,5152,5200,
    5200,5262,5262,5294,5294,5326,5326,5338,5338,5353,5353,5390,5390,5414,5414,5428,
    5428,5518,5606,5646,5646,5654,5654,5711,5711,5724,5724,5731,5731,5784,5784,5803,
    5803,5834,5834,5848,5848,5858,5858,5898,5898,5936,5936,5974,5974,5992,5992,6056
  ],
  'fragment-player-5-2':[
    16500,16508,16508,16568,16568,16652,16652,16730,16730,16762,16762,16816,16816,16912,16912,16982,
    17018,17058,17058,17086,17086,17148,17148,17188,17188,17308,17308,17326,17326,17442,17442,17468,
    17468,17496,17518,17532,17532,17588,17588,17710,17710,17748,17748,17792,17792,17840,17840,18018,
    18060,18146,18146,18220,18220,18332,18332,18358,18358,18396,18396,18624
  ],
  'fragment-player-6-1':[
    1070,1108,1108,1196,1196,1220,1220,1256,1256,1292,1292,1342,1342,1398,1398,1430,
    1430,1456,1456,1520,1520,1540,1540,1580,1580,1602,1602,1634,1634,1654,1654,1670,
    1670,1700,1700,1740,1762,1770,1770,1788,1788,1794,1794,1856,1856,1868,1868,1880,
    1880,1952,1952,1964,1964,1988,1988,2004,2004,2026,2026,2092,2110,2136,2136,2154,
    2154,2192,2192,2206,2206,2242,2242,2298,2298,2360,2360,2376,2376,2388,2388,2426,
    2426,2466,2466,2490,2490,2536,2536,2554,2554,2570,2570,2590
  ],
  'fragment-player-6-5':[
    12286,12322,12322,12354,12354,12412,12412,12466,12466,12514,12514,12544,12544,12566,12580,12586,
    12586,12646,12684,12690,12690,12733,12733,12778,12778,12803,12803,12842,12842,12862,12862,12884,
    12884,12948,12948,12998,13011,13016,13016,13034,13034,13094,13094,13125,13125,13154,13182,13202,
    13202,13224,13224,13252,13252,13282,13282,13320,13344,13358,13358,13376,13376,13390,13390,13422,
    13422,13476,13662,13684,13684,13716,13716,13768,13768,13830,13866,13882,13882,13901,13901,13918,
    13918,13932,13932,14024,14038,14050,14050,14070,14070,14109,14109,14136,14136,14166,14166,14206,
    14206,14238,14238,14262,14262,14291,14291,14368,14368,14378,14378,14392,14392,14410,14410,14440,
    14440,14534,14550,14567,14567,14582,14582,14613,14613,14720,14720,14734,14734,14756,14756,14792,
    14812,14819,14819,14896,15022,15046,15046,15074,15074,15090,15090,15148,15148,15157,15157,15210
  ],
  'fragment-player-6-2':[
    4754,4860,4860,4906,4906,4982,4982,5038,5038,5082,5082,5172
  ],
  'fragment-player-6-4':[
    10603,10627,10627,10654,10654,10700,10700,10808,10932,10964,10964,10988,10988,11010,11010,11058,
    11058,11066,11066,11164
  ],
  'fragment-player-6-3':[
    7135,7210,7210,7294,7316,7396,7396,7424,7424,7476,7476,7488,7488,7504,7504,7554,
    7554,7586,7586,7600,7600,7640,7640,7728,7728,7756,7756,7770,7770,7794,7794,7904,
    7904,7922,7922,7942,7942,7994,7994,8078
  ]
};
const maps=new Map();
for(const track of tracks){
  let pending=[];
  const entries=[];
  for(const node of track.querySelectorAll('.phrase-final,.song-play')){
    if(node.matches('.phrase-final')){pending.push(node);continue;}
    const times=sungTimes[node.getAttribute('aria-controls')];
    if(times && pending.length)entries.push({times,phrases:pending,count:0,lit:false});
    pending=[];
  }
  maps.set(track,entries);
  const eq=document.createElement('span');
  eq.className='music-eq';
  eq.hidden=true;
  eq.setAttribute('aria-hidden','true');
  for(let i=0;i<5;i++)eq.append(document.createElement('i'));
  track.querySelector('h3')?.append(eq);
}

function wrapWords(entry){
  entry.words=[];
  for(const phrase of entry.phrases){
    const walker=document.createTreeWalker(phrase,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    for(const node of nodes){
      const fragment=document.createDocumentFragment();
      for(const token of node.data.split(/(\s+)/)){
        if(!token.trim()){fragment.append(token);continue;}
        const word=document.createElement('span');
        word.className='cue-word';
        word.textContent=token;
        entry.words.push(word);
        fragment.append(word);
      }
      node.replaceWith(fragment);
    }
  }
}

const reducedInk=matchMedia('(prefers-reduced-motion: reduce)');
function paintWords(entry,time){
  const marks=entry.times;
  const lit=time>=marks[0] && time<marks[marks.length-1]+24;
  if(!lit && !entry.lit)return;
  if(lit && !entry.words)wrapWords(entry);
  // A later text edit must not move highlights onto the wrong words.
  if(entry.words.length*2!==marks.length)return;
  if(lit!==entry.lit){
    entry.lit=lit;
    for(const phrase of entry.phrases)phrase.classList.toggle('music-highlight',lit);
  }
  let count=0,high=lit?entry.words.length:0;
  while(count<high){
    const mid=(count+high)>>>1;
    if(marks[2*mid]<=time)count=mid+1;
    else high=mid;
  }
  const old=entry.count;
  if(old!==count){
    if(old)entry.words[old-1].style.removeProperty('--sung-width');
    for(let i=Math.min(old,count);i<Math.max(old,count);i++)
      entry.words[i].classList.toggle('sung',i<count);
    entry.count=count;
    entry.width=null;
  }
  if(!count)return;
  const pos=2*(count-1);
  const width=reducedInk.matches?100:Math.min(100,Math.round(100*(time-marks[pos])/(marks[pos+1]-marks[pos])));
  if(width!==entry.width){
    entry.words[count-1].style.setProperty('--sung-width',width+'%');
    entry.width=width;
  }
}

let source=null,activeTrack=null,frame=0;
function drawInk(){
  frame=0;
  if(!source || document.hidden)return;
  const moving=source.adriPlaying?.()??(!source.paused && !source.ended);
  const running=moving && !source.seeking && !source.error && source.readyState>=3;
  const eq=activeTrack.querySelector('.music-eq');
  if(eq && eq.hidden===running)eq.hidden=!running;
  const time=source.ended || source.error ? -1 : source.currentTime*100;
  let inPhrase=false;
  for(const entry of maps.get(activeTrack)){
    paintWords(entry,time);
    if(time>=entry.times[0]-50 && time<entry.times[entry.times.length-1]+24)inPhrase=true;
  }
  if(running && inPhrase)frame=requestAnimationFrame(drawInk);
}
function sync(){
  cancelAnimationFrame(frame);
  frame=0;
  const audio=panel.querySelector('.song-player audio');
  const track=audio?.closest('.track');
  if(activeTrack && track!==activeTrack){
    const eq=activeTrack.querySelector('.music-eq');
    if(eq)eq.hidden=true;
    for(const entry of maps.get(activeTrack))paintWords(entry,-1);
  }
  activeTrack=maps.has(track)?track:null;
  source=activeTrack?audio:null;
  drawInk();
}
for(const event of ['playing','play','pause','ended','timeupdate','seeked','seeking','loadeddata','canplay','error','waiting','stalled','ratechange'])
  panel.addEventListener(event,e=>{if(e.target instanceof HTMLAudioElement)sync();},true);
document.addEventListener('visibilitychange',sync);
reducedInk.addEventListener?.('change',sync);
new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'?r.target===panel||r.target.matches('.song-player'):Array.from(r.addedNodes).concat(Array.from(r.removedNodes)).some(n=>n.nodeType===1&&(n.matches('audio,.song-player')||n.querySelector('audio,.song-player')))))sync();}).observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
// Soft synthesized paper and wax sounds; no external assets or changes to the music players.
let soundContext;
function prepareSound() {
  if (!window.adriBgControl?.isEnabled()) return null;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  try {
    soundContext ??= new AudioContext();
    if (soundContext.state === 'suspended') soundContext.resume().catch(() => {});
    return soundContext;
  } catch {
    return null;
  }
}

function sound(kind) {
  const ctx = prepareSound();
  if (!ctx) return;
  const wax = kind === 'wax';
  const envelope = kind === 'envelope';
  const duration = wax ? .12 : envelope ? .43 : .28;
  const count = Math.ceil(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, count, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let grain = 0;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    grain = grain * .75 + (Math.random() * 2 - 1) * .25;
    const shape = wax
      ? .78 * Math.exp(-t * 44) + (t > .22 ? .43 * Math.exp(-(t - .22) * 55) : 0)
      : Math.sin(Math.PI * t) ** 1.5 * (.64 + .36 * Math.sin(t * (envelope ? 49 : 35)) ** 2);
    data[i] = grain * shape;
  }
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = wax ? 1200 : envelope ? 1560 : 1700;
  filter.Q.value = wax ? 1.1 : .85;
  gain.gain.value = wax ? .19 : envelope ? .14 : .12;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

document.addEventListener('adri-envelope-begin', prepareSound);
document.addEventListener('adri-wax-open', () => sound('wax'));
document.addEventListener('adri-envelope-paper', () => sound('envelope'));
document.addEventListener('adri-page-turn', () => sound('paper'));
// Reveal on first entry, without leaving any content hidden if animations are unavailable.
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);if(entry.target.animate)entry.target.animate([{opacity:.72,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'ease-out'});}},{threshold:.08});for(const el of panel.querySelectorAll('.back-wrap'))observer.observe(el);}
// Special welcome only during the birthday in mainland Spain, once per page visit.
const greeting=document.getElementById('birthday-greeting');let celebrated=false;
function celebrate(){const now=Date.now();if(celebrated||now<birthdayStart||now>=birthdayEnd||greeting.hidden||cover.hidden)return;celebrated=true;greeting.classList.add('birthday-arrival');for(let i=0;i<10;i++){const star=document.createElement('span');star.className='birthday-glint';star.textContent='✦';star.setAttribute('aria-hidden','true');star.style.left=(5+i*10)+'%';star.style.top=(35+(i%3)*20)+'%';star.style.animationDelay=(i%5)*.12+'s';greeting.append(star);setTimeout(()=>star.remove(),3600);}}
new MutationObserver(celebrate).observe(greeting,{attributes:true,attributeFilter:['hidden']});new MutationObserver(celebrate).observe(cover,{attributes:true,attributeFilter:['hidden']});celebrate();
})();
