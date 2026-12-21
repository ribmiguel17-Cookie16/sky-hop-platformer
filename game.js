'use strict';
const canvas = document.getElementById('screen');
let ctx = canvas.getContext('2d');
const ui = Object.fromEntries(['level','score','lives','overlay','message','hint','start','pause'].map(id => [id,document.getElementById(id)]));
const W = 960, H = 480, FLOOR = 410, STEP = 1/120;
const keys = {left:false,right:false,jump:false};
let state = 'ready', level = 0, score = 0, lives = 3, world, player, camera = 0, jumpQueued = false, clock = 0;
const animals = ['dog','cat','bird','dolphin','hamster','banana','star','bloodStar','poop','rat','shooting','glasses','chicken','square','kiwi','crab','apple','prisoner','bandit','book','basketball','basketPlayer','goldCoin','pillow','pinkRabbit','cityPerson',...giftEvent.keys];
const shopPrices={glasses:1000,chicken:900,square:1400,kiwi:1000,book:700,basketball:1000,basketPlayer:1500,goldCoin:1300,pillow:800,pinkRabbit:0,cityPerson:1000,
  ...Object.fromEntries(giftEvent.keys.map(k=>[k,k==='santa'?1600:1000]))};
const shopNames={glasses:'Óculos',chicken:'Galinha amarela',square:'Quadro',kiwi:'Kiwi',book:'Livro',basketball:'Bola de Basquetebol',basketPlayer:'Jogador de Basquetebol',goldCoin:'Moeda de Ouro',pillow:'Almofada',pinkRabbit:'Coelho Rosa',cityPerson:'Pessoa da Cidade',...giftEvent.names};
function ownsShop(kind){return giftEvent.keys.includes(kind)?giftEvent.owns(kind):!!purchases[kind];}
let purchases={glasses:false,chicken:false,square:false,kiwi:false,book:false,basketball:false,basketPlayer:false,goldCoin:false,pillow:false,pinkRabbit:false,cityPerson:false}, spentStars=0, resumeAfterShop=false;
function newRabbitMissions(){return {accepted:false,stars:0,level20:false,survived:false,cleanLevel:null};}
let rabbitMissions=newRabbitMissions();
function updateRabbitMissions(){
  if(rabbitMissions.accepted && level>=20) rabbitMissions.level20=true;
  if(rabbitMissions.accepted && !purchases.pinkRabbit && rabbitMissions.level20 && rabbitMissions.stars>=300 && rabbitMissions.survived){
    purchases.pinkRabbit=true;refreshChoices();notify('Coelho Rosa desbloqueado! Escolhe-o na Loja ou no Vestuário.');
  }
  renderRabbitMissions();
}
function renderRabbitMissions(){
  const panel=document.getElementById('rabbit-missions'),list=document.getElementById('rabbit-mission-list');
  list.replaceChildren();panel.hidden=!rabbitMissions.accepted || purchases.pinkRabbit;
  if(panel.hidden) return;
  const tasks=[];
  if(!rabbitMissions.level20) tasks.push('Chegar ao nível 20');
  if(rabbitMissions.stars<300) tasks.push('Apanhar estrelas · '+rabbitMissions.stars+'/300');
  if(!rabbitMissions.survived) tasks.push('Terminar um nível sem perder vidas');
  for(const task of tasks){const item=document.createElement('li');item.textContent=task;list.append(item);}
}
function enterRabbitLevel(){
  if(rabbitMissions.accepted){rabbitMissions.cleanLevel=level;updateRabbitMissions();}
}
function loseRabbitLife(){if(rabbitMissions.accepted) rabbitMissions.cleanLevel=null;}
function finishRabbitLevel(){
  if(rabbitMissions.accepted && rabbitMissions.cleanLevel===level){rabbitMissions.survived=true;rabbitMissions.cleanLevel=null;updateRabbitMissions();}
}
let animal = 'dog', swimCooldown = 0, resumeAfterCloset = false;
let dolphinUnlocked = false, hamsterUnlocked = false, bananaUnlocked = false, starUnlocked = false, poopUnlocked = false, ratUnlocked = false, shootingUnlocked = false;
let noticeTimer, giantTime = 0, digestTime = 0, intestineTime = 0, oceanTime = 0, beachTime = 0, levelTime = 0, bananaTimer = 0, invulnerable = 0;
let crabUnlocked=false, appleUnlocked=false, prisonerUnlocked=false, transitionTime=0, trashTimer=0, trashObjects=[];
let banditUnlocked=false,bloodUnlocked=false,chase=null;
let court=null;
const DANCE_SECONDS=1.7;
let pausedFrom='playing', dance={step:0,hits:0,misses:0,remaining:DANCE_SECONDS,feedback:0,direction:'right',last:'',policeTime:0};
const danceDirections=['right','left','up','down'];
const danceSymbols={right:'→',left:'←',up:'↑',down:'↓'};
const danceLabels={right:'Direita',left:'Esquerda',up:'Cima',down:'Baixo'};
let fallingBananas = [], runName = '', runId = '', menuResume = false;
const levelNames = ['Terra','Estádio','Fundo do mar','Casota do hamster','Boca do gigante','Estômago','Sanita','Cano','Lata no oceano','Praia','Colina de lixo','Estrada','Dentro da maçã','Duelo de dança','Prisão','Esgoto','Corredor da polícia','Passeio','Estádio de basquetebol','Cestos','Saída do estádio','Rua','Cidade'];
const layouts = [
  {width:3400,gaps:[[690,805],[1480,1600],[2350,2470]], ledges:[[340,325,145],[520,270,120],[910,315,155],[1150,265,150],[1340,330,105],[1710,320,150],[1950,265,150],[2180,320,125],[2580,320,160],[2820,270,150],[3060,325,130]]},
  {width:3900,gaps:[[580,700],[1210,1350],[1980,2120],[2780,2920],[3350,3480]], ledges:[[300,320,130],[460,265,100],[790,325,145],[1010,270,150],[1390,320,155],[1650,265,145],[1840,325,100],[2220,320,160],[2470,260,150],[2650,325,100],[3000,320,150],[3170,270,120],[3560,320,150]]},
  {width:4300,gaps:[[620,755],[1300,1450],[2100,2250],[2820,2970],[3520,3670]], ledges:[[260,325,130],[450,270,140],[820,325,140],[1040,270,140],[1180,340,90],[1510,320,140],[1740,260,150],[1950,325,110],[2300,320,150],[2520,260,140],[2700,325,90],[3030,320,145],[3250,265,140],[3390,335,100],[3730,320,145],[3970,270,140]]},
  {width:3800,gaps:[[740,860],[1510,1650],[2370,2500],[3100,3240]], ledges:[[250,325,145],[490,270,145],[900,320,150],[1150,265,150],[1350,330,110],[1710,320,145],[1940,265,150],[2170,320,140],[2550,320,145],[2790,270,150],[2960,330,105],[3300,320,150],[3530,270,140]]},
  {width:4000,gaps:[[680,810],[1430,1570],[2200,2340],[3000,3150],[3530,3660]], ledges:[[260,325,145],[460,270,145],[850,320,150],[1080,265,150],[1270,330,115],[1620,320,145],[1860,265,150],[2080,325,105],[2390,320,145],[2630,270,150],[2840,325,110],[3200,320,150],[3420,270,110],[3700,320,150]]},
  {width:3200,gaps:[],ledges:[[290,330,150],[580,275,145],[890,325,150],[1200,270,155],[1510,325,150],[1810,270,150],[2120,325,150],[2420,270,150],[2720,325,150]]},
  {width:3700,gaps:[[680,810],[1420,1560],[2210,2350],[2940,3080]],ledges:[[260,325,145],[460,270,145],[850,320,150],[1080,265,150],[1270,330,115],[1620,320,145],[1860,265,150],[2080,325,105],[2390,320,145],[2630,270,150],[2840,325,110],[3130,320,150],[3370,270,150]]},
  {width:3900,gaps:[[650,780],[1370,1510],[2110,2250],[2820,2970],[3430,3570]],ledges:[[260,325,145],[450,270,145],[820,320,150],[1040,265,145],[1220,330,110],[1550,320,145],[1780,265,150],[1990,325,105],[2290,320,145],[2520,270,150],[2710,325,110],[3010,320,145],[3230,270,150],[3610,320,145]]},
  {width:3400,gaps:[[560,710],[1130,1290],[1730,1890],[2330,2490],[2850,3000]],ledges:[[240,320,110],[410,265,95],[750,320,115],[960,270,100],[1320,320,115],[1530,265,100],[1920,320,110],[2150,265,105],[2520,320,115],[2730,270,100],[3030,320,115],[3230,270,100]]},
  {width:4000,gaps:[[680,810],[1450,1590],[2300,2440],[3120,3270]],ledges:[[250,325,145],[460,270,145],[850,320,150],[1080,265,150],[1290,330,110],[1630,320,145],[1870,265,150],[2100,320,110],[2490,320,145],[2730,270,150],[2960,325,110],[3320,320,145],[3560,270,150],[3760,325,120]]},
  {width:3400,gaps:[],ledges:[]},
  {width:4100,gaps:[[900,1020],[2080,2210],[3210,3340]],ledges:[[280,325,145],[520,270,140],[1090,325,150],[1340,270,145],[1610,320,145],[2290,325,150],[2550,270,145],[2820,320,150],[3420,325,150],[3680,270,145]]},
  {width:4000,gaps:[[760,880],[1510,1650],[2390,2530],[3180,3310]],ledges:[[260,325,145],[480,270,145],[920,320,145],[1150,265,145],[1350,325,110],[1700,320,150],[1950,265,150],[2160,325,115],[2580,320,150],[2820,265,150],[3020,325,115],[3360,320,150],[3600,270,145],[3800,325,100]]},
  {width:960,gaps:[],ledges:[]},
  {width:4100,gaps:[[790,920],[1580,1720],[2390,2530],[3250,3390]],ledges:[[260,325,145],[480,270,145],[960,320,145],[1190,265,145],[1410,325,110],[1770,320,145],[2000,265,145],[2200,325,110],[2580,320,145],[2810,265,145],[3020,325,110],[3440,320,145],[3670,265,145],[3890,325,100]]},
  {width:3600,gaps:[[820,950],[1670,1810],[2580,2720]],ledges:[[260,325,145],[510,270,145],[990,320,145],[1240,270,145],[1460,325,110],[1850,320,145],[2100,265,145],[2330,325,110],[2760,320,145],[3010,265,145],[3280,320,145]]},
  {width:3600,gaps:[],ledges:[[290,325,145],[550,270,145],[840,320,145],[1120,265,145],[1410,320,145],[1700,270,145],[2000,320,145],[2290,265,145],[2590,320,145],[2880,270,145],[3180,320,145]]},
  {width:4000,gaps:[[770,900],[1510,1650],[2390,2520],[3180,3320]],ledges:[[260,325,145],[480,270,145],[940,320,145],[1180,265,145],[1360,325,110],[1690,320,145],[1930,265,150],[2160,325,115],[2560,320,145],[2800,265,145],[3020,325,115],[3360,320,145],[3590,265,145],[3820,325,100]]},
  {width:4100,gaps:[[760,900],[1550,1690],[2390,2530],[3260,3400]],ledges:[[250,325,145],[480,270,145],[940,320,145],[1180,265,145],[1390,325,110],[1740,320,145],[1980,265,145],[2200,325,110],[2570,320,145],[2810,265,145],[3030,325,110],[3440,320,145],[3680,265,145],[3890,325,100]]},
  {width:960,gaps:[],ledges:[]},
  {width:2500,gaps:[],ledges:[[450,325,145],[850,280,145],[1250,325,145],[1650,280,145],[2050,325,145]]},
  {width:8000,gaps:[[900,1020],[1860,1990],[2880,3010],[3920,4050],[5040,5170],[6120,6250],[7120,7250]],ledges:[[280,325,145],[520,270,145],[1080,320,145],[1320,265,145],[1570,325,110],[2050,320,145],[2290,265,145],[2500,325,110],[3070,320,145],[3310,265,145],[3550,325,145],[4110,320,145],[4350,265,145],[4600,320,145],[4800,270,145],[5230,320,145],[5470,265,145],[5700,320,145],[6310,320,145],[6550,265,145],[6800,320,145],[7310,320,145],[7570,265,145]]},
  {width:4100,gaps:[[760,900],[1550,1690],[2390,2530],[3260,3400]],ledges:[[250,325,145],[480,270,145],[940,320,145],[1180,265,145],[1390,325,110],[1740,320,145],[1980,265,145],[2200,325,110],[2570,320,145],[2810,265,145],[3030,325,110],[3440,320,145],[3680,265,145],[3890,325,100]]}
];
function rampY(x){return FLOOR-Math.round(Math.max(0,Math.min(1,(x-220)/2800))*145);}
function build() {
  const l = layouts[level];
  const solids = [];
  let x = 0;
  if(level===10){
    for(let px=0;px<l.width;px+=40){const y=rampY(px);solids.push({x:px,y,w:Math.min(40,l.width-px),h:H+120-y});}
  } else {
    for (const [a,b] of l.gaps) {solids.push({x,y:FLOOR,w:a-x,h:100}); x=b;}
    solids.push({x,y:FLOOR,w:l.width-x,h:100});
  }
  for (const [px,y,w] of l.ledges) solids.push({x:px,y,w,h:20});
  const stars = [];
  for (const [px,y,w] of l.ledges) for (let i=0;i<3;i++) stars.push({x:px+22+i*(w-44)/2,y:y-25,taken:false});
  for (let px=90;![13,19].includes(level) && px<l.width-110;px+=105) {
    if (!l.gaps.some(([a,b])=>px>a-35 && px<b+35)) stars.push({x:px,y:(level===10?rampY(px):FLOOR)-30,taken:false});
  }
  const balls = [];
  for (let bx=420; ![13,19,20,21].includes(level) && bx<l.width-160; bx+=level===14?680:340) {
    if (!l.gaps.some(([a,b])=>bx>a-85 && bx<b+85))
      balls.push({x:bx,home:bx,y:FLOOR-16,range:32,phase:bx*.01});
  }
  const special=level===2 && !dolphinUnlocked ? {x:1810,y:220,taken:false,kind:'dolphin'}
    :level===6 && !poopUnlocked ? {x:1935,y:223,taken:false,kind:'poop'}
    :level===12 && !appleUnlocked ? {x:2025,y:233,taken:false,kind:'apple'}
    :level===17 && !banditUnlocked ? {x:2005,y:233,taken:false,kind:'bandit'} : null;
  world = {width:l.width,solids,stars,balls,special,flag:l.width-95};
  resetPlayer();
}
function resetPlayer() {
  player={x:65,y:FLOOR-36,w:26,h:36,vx:0,vy:0,ground:false,face:1,coyote:0};
  camera=0; jumpQueued=false;swimCooldown=0;
}
function resetLevelExtras(){levelTime=0;bananaTimer=0;invulnerable=0;fallingBananas=[];trashTimer=0;trashObjects=[];}
function balance(){return Math.max(0,score-spentStars);}
function hud() {ui.level.textContent=(level===15?'Nível 16 · Parte 1':level===16?'Nível 16 · Parte 2':'Nível '+(level>=17?level:level+1))+' · '+levelNames[level];ui.score.textContent='★ '+balance();ui.score.title='Estrelas disponíveis · Total recolhido: '+score;ui.lives.textContent=level===19 && court?'Cestos '+court.hits+'/10 · Falhas '+court.misses+'/10':level===21 && chase?'Tempo '+Math.ceil(chase.remaining)+' s · Vidas '+lives:'Vidas '+lives;}
function notify(message) {
  const notice=document.getElementById('notice');
  notice.textContent=message;notice.classList.add('visible');
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.classList.remove('visible'),4500);
}
function unlockDolphin() {
  dolphinUnlocked=true;animal='dolphin';
  refreshChoices();notify('Golfinho desbloqueado! Já podes jogar com ele.');
}
function unlockApple(){
  appleUnlocked=true;animal='apple';refreshChoices();
  notify('Maçã desbloqueada! Já podes escolhê-la no Vestuário.');
}
function unlockBandit(){
  banditUnlocked=true;animal='bandit';refreshChoices();
  notify('Bandido de Rua desbloqueado! Já podes escolhê-lo no Vestuário.');
}
function unlockHamster() {
  hamsterUnlocked=true;animal='hamster';
  refreshChoices();
}
function unlockBanana() {
  if(bananaUnlocked) return;
  bananaUnlocked=true;animal='banana';refreshChoices();
  notify('Banana desbloqueada! Escolhe-a no Vestuário quando quiseres.');
}
function checkStarUnlock() {
  if(score>=100 && !starUnlocked) {
    starUnlocked=true;refreshChoices();notify('100 estrelas! A personagem estrela está no Vestuário.');
  }
  if(score>=1000 && !shootingUnlocked) {
    shootingUnlocked=true;refreshChoices();notify('1000 estrelas! Desbloqueaste a estrela cadente roxa e azul.');
  }
  if(score>=10000 && !bloodUnlocked){
    bloodUnlocked=true;refreshChoices();notify('10000 estrelas! Desbloqueaste a Estrela de Sangue.');
  }
}
function unlockPoop() {
  poopUnlocked=true;animal='poop';refreshChoices();
  notify('Cócó desbloqueado! Já podes escolhê-lo no Vestuário.');
}
function unlockRat() {
  if(ratUnlocked) return;
  ratUnlocked=true;animal='rat';refreshChoices();
  notify('Rato desbloqueado! Já podes escolhê-lo no Vestuário.');
}
function overlay(title,hint,button) {
  document.getElementById('route-options').hidden=true;ui.start.hidden=false;
  ui.message.textContent=title;ui.hint.textContent=hint;ui.start.textContent=button;ui.overlay.hidden=false;
}
function showRoute(){
  state='route';overlay('Escolhe o caminho','Os dois caminhos levam ao passeio do nível 17.','');
  document.getElementById('route-options').hidden=false;ui.start.hidden=true;
}
function chooseRoute(target){
  if(state!=='route' || ![15,16].includes(target)) return;
  level=target;build();resetLevelExtras();clearKeys();state='playing';enterRabbitLevel();
  document.getElementById('route-options').hidden=true;ui.start.hidden=false;
  ui.overlay.hidden=true;hud();recordCheckpoint();
}
function begin() {
  if (state==='over' || state==='won' || state==='ready') {openGameMenu('new');return;}
  if(state==='danceLost'){startDance();return;}
  if(state==='courtLost'){startCourt();return;}
  if(state==='chaseLost'){resetPlayer();enterRabbitLevel();startChase();return;}
  if(state==='paused'){
    state=pausedFrom;ui.overlay.hidden=true;ui.pause.textContent='Pausa';syncDanceUI();return;
  }
  const advancing=state==='next';
  if (advancing) {
    level=level===15 || level===16?17:level+1;build();resetLevelExtras();enterRabbitLevel();
    if(level===13){startDance();recordCheckpoint();return;}
    if(level===19){startCourt();recordCheckpoint();return;}
    if(level===21){lives=Math.max(lives,3);startChase();}
  }
  state='playing';ui.overlay.hidden=true;ui.pause.textContent='Pausa';hud();
  if(advancing) recordCheckpoint();
}
function pause() {
  if (state==='playing' || state==='dance' || state==='hoops') {pausedFrom=state;state='paused';clearKeys();syncDanceUI();overlay('Em pausa','Continua quando quiseres.','Continuar');ui.pause.textContent='Continuar';}
  else if (state==='paused') begin();
}
function clearKeys(){keys.left=keys.right=keys.jump=false;jumpQueued=false;}
function setKey(key,down) {
  if (key==='jump' && down && !keys.jump) jumpQueued=true;
  keys[key]=down;
}
const map = {ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',KeyW:'jump',ArrowUp:'jump'};
window.addEventListener('keydown',e=>{
  if(document.getElementById('closet').open || document.getElementById('save-dialog').open || document.getElementById('shop-dialog').open || document.getElementById('gift-dialog').open || document.getElementById('levels-dialog').open) return;
  if(state==='playing' && level===22 && e.code==='KeyE' && nearCityButton()){e.preventDefault();if(!e.repeat) finishCityLevel();return;}
  if(state==='dance' && danceKeys[e.code]){
    e.preventDefault();if(!e.repeat) answerDance(danceKeys[e.code]);return;
  }
  if(state==='hoops' && e.code==='Space'){
    e.preventDefault();if(!e.repeat) shootCourt();return;
  }
  if (map[e.code]) {if(state==='playing' || state==='hoops'){e.preventDefault();setKey(map[e.code],true);}}
  if (e.code==='KeyP' && !e.repeat) pause();
});
window.addEventListener('keyup',e=>{if(map[e.code]) setKey(map[e.code],false);});
window.addEventListener('blur',()=>{clearKeys();if(state==='playing' || state==='dance' || state==='hoops') pause();});
document.querySelectorAll('[data-key]').forEach(btn=>{
  btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);if(state==='playing' || state==='hoops') setKey(btn.dataset.key,true);});
  for (const event of ['pointerup','pointercancel','lostpointercapture']) btn.addEventListener(event,()=>setKey(btn.dataset.key,false));
});
ui.start.addEventListener('click',begin);ui.pause.addEventListener('click',pause);
const gameSurface=document.getElementById('game'),fullscreenButton=document.getElementById('fullscreen');
let expandedView=false, fallbackView=false;
function nativeFullscreen(){return document.fullscreenElement || document.webkitFullscreenElement;}
function setExpandedView(active,fallback=false){
  expandedView=active;fallbackView=active && fallback;
  gameSurface.classList.toggle('is-fullscreen',active);
  gameSurface.classList.toggle('fullscreen-fallback',fallbackView);
  fullscreenButton.textContent=active?'Sair da tela cheia':'Tela cheia';
  fullscreenButton.setAttribute('aria-pressed',String(active));
}
async function toggleFullscreen(){
  if(expandedView){
    if(nativeFullscreen()){
      try{await (document.exitFullscreen || document.webkitExitFullscreen).call(document);}catch{}
    }
    setExpandedView(false);return;
  }
  const request=gameSurface.requestFullscreen || gameSurface.webkitRequestFullscreen;
  if(request){
    try{await request.call(gameSurface);setExpandedView(true);return;}catch{}
  }
  setExpandedView(true,true);
}
fullscreenButton.addEventListener('click',toggleFullscreen);
for(const event of ['fullscreenchange','webkitfullscreenchange']){
  document.addEventListener(event,()=>{
    if(nativeFullscreen()===gameSurface) setExpandedView(true);
    else if(!fallbackView) setExpandedView(false);
  });
}
window.addEventListener('keydown',e=>{
  if(e.code==='Escape' && fallbackView){e.preventDefault();setExpandedView(false);}
});
function update(dt) {
  const p=player;
  if(level===21 && chase){
    chase.remaining=Math.max(0,chase.remaining-dt);chase.front=Math.max(chase.front+125*dt,p.x-520);
    const second=Math.ceil(chase.remaining);
    if(second!==chase.lastSecond){chase.lastSecond=second;hud();}
    if(chase.remaining<=0 || p.x<chase.front+18){
      state='chaseLost';clearKeys();
      overlay('Fim da ronda',chase.remaining<=0?'O tempo acabou.':'A multidão alcançou-te.','Repetir nível 21');return;
    }
  }
  if(level===10){
    trashTimer-=dt;
    if(trashTimer<=0 && p.x>140){
      const x=Math.min(world.width-35,p.x+270+Math.random()*180);
      trashObjects.push({x,y:-35,vy:65,vx:0,angle:0,kind:Math.floor(Math.random()*4)});
      trashTimer=1.05+Math.random()*.4;
    }
    for(const o of trashObjects){
      const ground=rampY(o.x);
      if(o.y+16<ground && !o.rolling){o.vy+=380*dt;o.y+=o.vy*dt;}
      if(o.y+16>=ground || o.rolling){
        o.rolling=true;o.y=ground-16;o.vx=Math.max(-340,o.vx-220*dt);o.x+=o.vx*dt;o.angle+=o.vx*dt/16;
      }
      if(Math.abs(p.x+13-o.x)<27 && p.y<o.y+15 && p.y+p.h>o.y-15){
        resetPlayer();trashObjects=[];trashTimer=1.5;clearKeys();
        notify('Atenção ao lixo! Volta a subir a rampa.');return;
      }
    }
    trashObjects=trashObjects.filter(o=>o.x>-40);
  }
  if(level===5) {
    levelTime+=dt;bananaTimer-=dt;invulnerable=Math.max(0,invulnerable-dt);
    if(bananaTimer<=0) {
      fallingBananas.push({x:Math.max(20,Math.min(world.width-20,p.x+13+(Math.random()-.45)*460)),y:-28,vy:85,angle:Math.random()*2,spin:(Math.random()-.5)*3});
      bananaTimer=.65;
    }
    for(const b of fallingBananas) {
      b.vy=Math.min(410,b.vy+260*dt);b.y+=b.vy*dt;b.angle+=b.spin*dt;
      if(invulnerable<=0 && Math.abs(p.x+13-b.x)<22 && p.y<b.y+15 && p.y+p.h>b.y-15) {
        lives--;loseRabbitLife();hud();invulnerable=1.6;b.y=H+100;
        if(lives<=0){state='over';clearKeys();overlay('Fim do jogo','Podes começar uma nova partida.','Novo jogo');return;}
      }
    }
    fallingBananas=fallingBananas.filter(b=>b.y<H+70 && b.x>camera-100 && b.x<camera+W+300);
  }
  const dir=Number(keys.right)-Number(keys.left);
  if(dir) p.face=dir;
  const slippery=level===8;
  const target=dir*(slippery?350:285), accel=(slippery?(dir?700:260):(dir?1800:2200))*dt;
  p.vx+=Math.max(-accel,Math.min(accel,target-p.vx));
  if(p.ground) p.coyote=.09; else p.coyote=Math.max(0,p.coyote-dt);
  if(level===2) {
    swimCooldown=Math.max(0,swimCooldown-dt);
    if((jumpQueued || keys.jump) && swimCooldown<=0) {
      p.vy=-265;p.ground=false;p.coyote=0;swimCooldown=.30;
    }
    p.vy=Math.min(190,p.vy+330*dt);
  } else {
    if(jumpQueued && p.coyote>0) {p.vy=-650;p.ground=false;p.coyote=0;}
    if(!keys.jump && p.vy < -250) p.vy=-250;
    p.vy=Math.min(850,p.vy+1500*dt);
  }
  jumpQueued=false;
  p.x+=p.vx*dt;
  for(const s of world.solids) if(p.x<s.x+s.w && p.x+p.w>s.x && p.y<s.y+s.h && p.y+p.h>s.y) {
    if(level===10 && p.ground && p.y+p.h-s.y<=8 && p.y+p.h>=s.y){p.y=s.y-p.h;continue;}
    if(p.vx>0) p.x=s.x-p.w; else if(p.vx<0) p.x=s.x+s.w;
    p.vx=0;
  }
  p.x=Math.max(0,Math.min(world.width-p.w,p.x));
  p.y+=p.vy*dt;p.ground=false;
  if(level===2 && p.y<24){p.y=24;p.vy=Math.max(0,p.vy);}
  for(const s of world.solids) if(p.x<s.x+s.w && p.x+p.w>s.x && p.y<s.y+s.h && p.y+p.h>s.y) {
    if(p.vy>0){p.y=s.y-p.h;p.ground=true;} else if(p.vy<0) p.y=s.y+s.h;
    p.vy=0;
  }
  for(const star of world.stars) if(!star.taken && Math.abs(p.x+p.w/2-star.x)<23 && Math.abs(p.y+p.h/2-star.y)<29) {
    star.taken=true;score++;if(rabbitMissions.accepted && !purchases.pinkRabbit){rabbitMissions.stars=Math.min(300,rabbitMissions.stars+1);updateRabbitMissions();}gameAudio.star();hud();checkStarUnlock();
  }
  const special=world.special;
  if(special && !special.taken && Math.abs(p.x+p.w/2-special.x)<32 && Math.abs(p.y+p.h/2-special.y)<34) {
    special.taken=true;gameAudio.star();if(special.kind==='poop') unlockPoop(); else if(special.kind==='apple') unlockApple(); else if(special.kind==='bandit') unlockBandit(); else unlockDolphin();
  }
  for(const ball of level===5 || level===8 || level===10?[]:world.balls) {
    ball.x=ball.home+Math.sin(clock*(level===11?2.7:1.7)+ball.phase)*(level===11?65:ball.range);
    if(level===7) {
      if(Math.abs(p.x+p.w/2-ball.x)<25 && p.y<ball.y+14 && p.y+p.h>ball.y-14) unlockRat();
      continue;
    }
    if(Math.abs(p.x+p.w/2-ball.x)<(level===11 || level===16?37:level===17?29:23) && p.y<ball.y+14 && p.y+p.h>(level===17?FLOOR-58:ball.y-14)) {
      lives--;loseRabbitLife();hud();clearKeys();
      if(lives<=0){state='over';overlay('Fim do jogo','Recomeça a aventura.','Jogar outra vez');}
      else {resetPlayer();enterRabbitLevel();}
      return;
    }
  }
  if(p.y>H+90) {
    lives--;loseRabbitLife();hud();clearKeys();
    if(lives<=0){state='over';overlay('Fim do jogo','Recomeça a aventura.','Jogar outra vez');}
    else {resetPlayer();enterRabbitLevel();}
  } else if(p.x+p.w>=world.flag) {
    if(level===22) return;
    clearKeys();finishRabbitLevel();
    if(level===20){state='streetExit';transitionTime=0;ui.overlay.hidden=true;}
    else if(level===21){state='helicopter';transitionTime=0;ui.overlay.hidden=true;}
    else if(level===17){state='arena';transitionTime=0;ui.overlay.hidden=true;}
    else if(level===18){state='courtArrival';transitionTime=0;ui.overlay.hidden=true;}
    else if(level===14){showRoute();}
    else if(level===15 || level===16){state='merge';transitionTime=0;ui.overlay.hidden=true;}
    else if(level===9){
      crabUnlocked=true;animal='crab';lives=Math.max(lives,3);refreshChoices();hud();
      state='bin';transitionTime=0;ui.overlay.hidden=true;
    }
    else if(level===12){state='lion';transitionTime=0;ui.overlay.hidden=true;}
    else if(level===11){state='apple';transitionTime=0;ui.overlay.hidden=true;}
    else if(level===10){state='road';transitionTime=0;ui.overlay.hidden=true;}
    else if(level===3){unlockHamster();state='giant';giantTime=0;ui.overlay.hidden=true;}
    else if(level===4){state='digest';digestTime=0;ui.overlay.hidden=true;}
    else if(level===5){unlockBanana();state='intestine';intestineTime=0;ui.overlay.hidden=true;}
    else if(level===7){unlockRat();state='ocean';oceanTime=0;ui.overlay.hidden=true;}
    else if(level===8){state='beach';beachTime=0;ui.overlay.hidden=true;}
    else if(level===layouts.length-1){state='won';overlay('Conseguiste!','Estrelas recolhidas: '+score,'Jogar outra vez');}
    else {state='next';overlay('Nível concluído!','Estrelas recolhidas: '+score,'Próximo nível');}
  }
  const goal=Math.max(0,Math.min(world.width-W,p.x-300));
  camera+=(goal-camera)*Math.min(1,dt*9);
}
function startChase(){
  chase={remaining:120,front:-240,lastSecond:120};
  state='playing';ui.overlay.hidden=true;ui.pause.textContent='Pausa';clearKeys();hud();
}
function nearCityButton(){return level===22 && player && player.x+player.w>=world.flag-70;}
function finishCityLevel(){
  if(state!=='playing' || !nearCityButton()) return;
  finishRabbitLevel();clearKeys();state='won';overlay('Nível 22 concluído!','Chegaste ao botão da cidade. Estrelas recolhidas: '+score,'Jogar outra vez');
}
function startCourt(){
  court={x:250,y:FLOOR,vy:0,ground:true,face:1,time:0,shot:null,hits:0,misses:0,feedback:'',feedbackTime:0};
  state='hoops';ui.overlay.hidden=true;ui.pause.textContent='Pausa';clearKeys();hud();
}
function courtDefender(){
  const t=court.time;
  return {x:640+Math.sin(t*2.2)*28,y:FLOOR-Math.max(0,Math.sin(t*3.1))*105};
}
function shootCourt(){
  if(state!=='hoops' || !court || court.shot || court.feedbackTime>0) return;
  const jump=FLOOR-court.y;
  court.shot={x:court.x+12,y:court.y-27,startX:court.x+12,startY:court.y-27,
    target:760+Math.sin(court.time*5)*(jump>12?4:24),u:0};
}
function updateCourt(dt){
  if(!court) return;
  const c=court;c.time+=dt;c.feedbackTime=Math.max(0,c.feedbackTime-dt);
  const dir=Number(keys.right)-Number(keys.left);
  if(dir) c.face=dir;
  c.x=Math.max(80,Math.min(525,c.x+dir*235*dt));
  if(jumpQueued && c.ground){c.vy=-570;c.ground=false;}
  jumpQueued=false;
  c.vy+=1450*dt;c.y+=c.vy*dt;
  if(c.y>=FLOOR){c.y=FLOOR;c.vy=0;c.ground=true;}
  const shot=c.shot;
  if(!shot) return;
  shot.u=Math.min(1,shot.u+dt/.95);
  const u=shot.u;
  shot.x=shot.startX+(shot.target-shot.startX)*u;
  shot.y=shot.startY+(220-shot.startY)*u-4*26*u*(1-u);
  const defender=courtDefender();
  const blocked=u>.15 && u<.96 && Math.abs(shot.x-defender.x)<23 && shot.y>defender.y-82 && shot.y<defender.y-22;
  if(blocked || u>=1){
    const scored=!blocked && Math.abs(shot.target-760)<17;
    if(scored){c.hits++;gameAudio.star();} else c.misses++;
    c.feedback=scored?'Cesto!':blocked?'Bloqueado!':'Falhou!';
    c.feedbackTime=.6;c.shot=null;hud();
    if(c.hits>=10){finishRabbitLevel();state='next';clearKeys();overlay('Vitória no basquetebol!','Acertaste 10 cestos.','Entrar no nível 20');}
    else if(c.misses>=10){state='courtLost';clearKeys();overlay('Fim da ronda','Falhaste 10 lançamentos. Podes repetir.','Repetir desafio');}
  }
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function starShape(x,y,r,c) {
  ctx.fillStyle=c;ctx.beginPath();
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5, rad=i%2?r*.48:r;const xx=x+Math.cos(a)*rad,yy=y+Math.sin(a)*rad;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}
  ctx.closePath();ctx.fill();
}
function polygon(points,color) {
  ctx.fillStyle=color;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fill();
}
function hamsterRoom() {
  const wall=ctx.createLinearGradient(0,0,0,H);
  wall.addColorStop(0,'#e8c894');wall.addColorStop(1,'#b78655');
  ctx.fillStyle=wall;ctx.fillRect(0,0,W,H);
  for(let i=-1;i<20;i++) {
    const x=i*58-(camera*.16%58);
    rect(x,0,5,390,'#ad885f77');rect(x+5,0,2,390,'#f8deb377');
  }
  rect(0,45,W,9,'#b18c64');rect(0,340,W,13,'#9b704d');
  for(let i=-1;i<7;i++) {
    const x=i*245-(camera*.32%245);
    oval(x+70,391,100,14,'#e4c18b');
    for(let j=0;j<12;j++) {
      const xx=x+j*14, yy=372+(j*13%21);
      curve([xx,yy,xx+3,yy-3,xx+7,yy+2,xx+10,yy-1],j%2?'#f3d9a1':'#cfa56e',3);
    }
  }
  const x=220-(camera*.25%600);
  for(let n=0;n<3;n++) {
    const cx=x+n*600;
    ctx.save();ctx.translate(cx,230);
    ctx.strokeStyle='#916b46';ctx.lineWidth=12;ctx.beginPath();ctx.arc(0,0,91,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='#f0c482';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,89,0,Math.PI*2);ctx.stroke();
    ctx.rotate(clock*.45);
    for(let j=0;j<10;j++){ctx.rotate(Math.PI/5);rect(-3,0,6,85,'#d7a367');}
    circle(0,0,12,'#946541');ctx.restore();
    const hx=cx+180;
    rect(hx,287,145,86,'#bd8652');
    polygon([[hx-13,289],[hx+72,224],[hx+158,289]],'#98623d');
    oval(hx+72,349,25,32,'#61452f');
    rect(hx+8,297,129,4,'#dba970');
  }
}
function stomachRoom() {
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#823d57');g.addColorStop(.55,'#a24d65');g.addColorStop(1,'#612d48');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(let i=-1;i<10;i++){
    const x=i*150-(camera*.22%150);
    curve([x-55,0,x+85,100,x-70,185,x+30,285],'#71364f',22);
    curve([x-45,0,x+95,100,x-60,185,x+40,285],'#be6c7d',5);
    oval(x+45,324,74,28,'#893c55',-.2);
  }
  for(let i=0;i<24;i++){
    const x=((i*113-camera*.2)%W+W)%W, y=((i*67-clock*12)%H+H)%H;
    ctx.strokeStyle='#e99ca477';ctx.lineWidth=1.5;ctx.beginPath();
    ctx.arc(x,y,3+i%5,0,Math.PI*2);ctx.stroke();
  }
  oval(480,435,650,40,'#b55d6e');
}
function toiletRoom() {
  const wall=ctx.createLinearGradient(0,0,0,H);
  wall.addColorStop(0,'#b9dbe5');wall.addColorStop(1,'#e3eff0');
  ctx.fillStyle=wall;ctx.fillRect(0,0,W,H);
  for(let i=-1;i<13;i++){
    const x=i*90-(camera*.16%90);
    rect(x,0,3,365,'#94b9c9');rect(x+4,0,2,365,'#edf6f5');
  }
  for(let y=60;y<365;y+=75) rect(0,y,W,3,'#9cc1cf');
  for(let i=-1;i<4;i++){
    const x=i*470-(camera*.28%470);
    rect(x+18,133,102,112,'#c9dce1');rect(x+23,128,92,9,'#f5f8f2');
    rect(x+28,145,13,6,'#91aebc');
    oval(x+150,242,94,22,'#adc6ce');oval(x+150,234,91,19,'#f5f8f2');
    oval(x+150,233,70,12,'#72bcd2');oval(x+157,231,51,6,'#a2d9e2');
    polygon([[x+75,247],[x+223,247],[x+195,291],[x+177,305],[x+181,333],[x+114,333],[x+122,301],[x+96,286]],'#cbdde1');
    curve([x+87,254,x+108,280,x+120,285,x+137,290],'#eff7f3',5);
  }
  rect(0,363,W,47,'#9bbdc9');
  for(let i=-1;i<15;i++) rect(i*75-(camera*.4%75),363,3,47,'#759daa');
}
function pipeRoom() {
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#304d55');g.addColorStop(.28,'#739b98');g.addColorStop(.65,'#527978');g.addColorStop(1,'#304b54');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(let i=-1;i<6;i++) {
    const x=i*265-(camera*.27%265);
    ctx.strokeStyle='#314f56';ctx.lineWidth=15;ctx.beginPath();
    ctx.ellipse(x,240,30,260,0,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='#9bb7ad';ctx.lineWidth=4;ctx.beginPath();
    ctx.ellipse(x+8,240,30,260,0,0,Math.PI*2);ctx.stroke();
    oval(x+120,365,90,9,'#83c2b255');
    for(let j=0;j<4;j++) circle(x+80+j*26,345+Math.sin(j*2+clock)*8,3,'#b4d7c499');
  }
}
function canRoom() {
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#536878');g.addColorStop(.22,'#b7c8ce');g.addColorStop(.55,'#8ba4b1');g.addColorStop(1,'#526a7c');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(let y=42;y<380;y+=55) {
    curve([-20,y,240,y+15,700,y+15,980,y],'#526f80',8);
    curve([-20,y-5,240,y+10,700,y+10,980,y-5],'#d2dfe0',3);
  }
  for(let i=-1;i<5;i++){
    const x=i*300-(camera*.2%300);
    oval(x+145,180,69,32,'#597b90');oval(x+145,180,62,25,'#57a8ca');
    curve([x+100,182,x+130,173,x+160,190,x+190,178],'#bce3ed',3);
  }
}
function beachRoom() {
  const sea=ctx.createLinearGradient(0,0,0,285);
  sea.addColorStop(0,'#287fa9');sea.addColorStop(.7,'#4eafcd');sea.addColorStop(1,'#79c9cb');
  ctx.fillStyle=sea;ctx.fillRect(0,0,W,H);
  const sand=ctx.createLinearGradient(0,268,0,H);
  sand.addColorStop(0,'#d9b37c');sand.addColorStop(.45,'#e5c28a');sand.addColorStop(1,'#cda36c');
  ctx.fillStyle=sand;ctx.fillRect(0,268,W,H-268);
  for(let i=-1;i<12;i++){
    const x=i*110-(camera*.35%110),y=24+(i+12)%5*46;
    curve([x,y,x+12,y-4,x+25,y+4,x+42,y],'#8bcbd5',2);
  }
  for(let i=-1;i<12;i++){
    const x=i*100-(camera*.4%100);
    curve([x,268,x+25,260,x+60,277,x+100,268],'#a0d4c7',6);
  }
  for(let i=-1;i<12;i++){
    const x=i*105-(camera*.45%105);
    oval(x,310+((i+12)%4)*24,5,2,'#b9996b');
  }
}
function crab(t) {
  const wave=Math.sin(t*10)*2;
  for(let i=0;i<3;i++){
    curve([-9,25,-14,25+i*2,-17,29+i*2,-19,30+i*2],'#ba4d35',2.5);
    curve([9,25,14,25+i*2,17,29+i*2,19,30+i*2],'#ba4d35',2.5);
  }
  curve([-9,22,-16,20,-17,13+wave,-18,11+wave],'#e66b42',3);
  curve([9,22,16,20,17,13-wave,18,11-wave],'#e66b42',3);
  oval(-18,10+wave,5,4,'#e86d42');oval(18,10-wave,5,4,'#e86d42');
  oval(0,23,13,9,'#e56842');oval(0,26,10,5,'#f28a59');
  circle(-5,15,4,'#fff0d6');circle(5,15,4,'#fff0d6');
  circle(-4,15,1.8,'#39323b');circle(6,15,1.8,'#39323b');
}
function beachScene() {
  const t=Math.min(1,beachTime/5.5);
  beachRoom();
  // The child lifts the can and tosses it into the bin.
  const cx=460, lift=Math.min(1,t/.42);
  oval(cx,421,48,8,'#ae906b66');
  curve([cx-12,341,cx-15,366,cx-16,394,cx-18,414],'#436887',13);
  curve([cx+12,341,cx+15,366,cx+16,394,cx+18,414],'#436887',13);
  oval(cx-19,417,13,5,'#35445b');oval(cx+19,417,13,5,'#35445b');
  oval(cx,307,28,43,'#ea9754');oval(cx,258,24,27,'#dfa574');
  oval(cx,239,25,13,'#67473d');circle(cx+8,257,2.5,'#392c30');
  const handX=530+lift*9,handY=355-lift*102;
  curve([cx+18,292,cx+45,310,cx+55,handY,handX,handY],'#dfa574',12);
  curve([cx-18,292,cx-32,310,cx-35,332,cx-32,345],'#dfa574',12);
  rect(760,310,67,103,'#4d8c83');oval(793,310,35,9,'#336c66');
  rect(769,322,5,77,'#78ada1');
  const toss=Math.max(0,Math.min(1,(t-.42)/.38));
  const canX=t<.42?570+(handX-570)*lift:handX+(793-handX)*toss;
  const canY=t<.42?385+(handY-385)*lift:handY+(307-handY)*toss-Math.sin(toss*Math.PI)*95;
  if(toss<1){
    ctx.save();ctx.translate(canX,canY);ctx.rotate(toss*5);
    rect(-8,-13,16,26,'#9bb2bf');oval(0,-13,8,3,'#dce7e7');oval(0,13,8,3,'#718b98');ctx.restore();
  }
  const fall=Math.max(0,Math.min(1,(t-.72)/.28));
  const px=t<.72?canX:canX+(210-canX)*fall,py=t<.72?canY:canY+(405-canY)*fall*fall;
  ctx.save();ctx.translate(px,py);ctx.scale(.8,.8);drawAnimal(animal,0,-18,1,clock);ctx.restore();
  ctx.fillStyle='#25435a';ctx.font='bold 22px system-ui';ctx.textAlign='left';
  ctx.fillText('De volta à praia',24,35);
}
function binArt(){
  polygon([[-44,0],[44,0],[36,91],[-35,91]],'#456859');
  polygon([[-38,6],[36,6],[29,84],[-29,84]],'#628875');
  for(let i=-22;i<=22;i+=15) rect(i,15,4,58,'#789b86');
  oval(0,0,47,10,'#354f43');oval(0,-2,40,6,'#253b34');
  circle(-27,91,7,'#35433d');circle(27,91,7,'#35433d');
}
function transitionScene(){
  const t=Math.min(1,transitionTime/4.5);
  if(state==='bin'){
    rect(0,0,W,H,'#a9d8e6');rect(0,410,W,70,'#e1bd83');
    circle(805,65,30,'#fff0bb');
    const cx=400;
    curve([cx-12,341,cx-15,366,cx-16,394,cx-18,414],'#436887',13);
    curve([cx+12,341,cx+15,366,cx+16,394,cx+18,414],'#436887',13);
    oval(cx-19,417,13,5,'#35445b');oval(cx+19,417,13,5,'#35445b');
    oval(cx,307,28,43,'#ea9754');oval(cx,258,24,27,'#dfa574');
    oval(cx,239,25,13,'#67473d');circle(cx+8,257,2.5,'#392c30');
    const lift=Math.min(1,t/.35), toss=Math.max(0,Math.min(1,(t-.35)/.48));
    const hx=470+12*lift,hy=385-115*lift;
    curve([cx+18,292,cx+45,310,cx+55,hy,hx,hy],'#dfa574',12);
    curve([cx-18,292,cx-32,310,cx-35,332,cx-32,345],'#dfa574',12);
    ctx.save();ctx.translate(760,323);binArt();ctx.restore();
    const px=t<.35?450+(hx-450)*lift:hx+(760-hx)*toss;
    const py=t<.35?396+(hy-396)*lift:hy+(323-hy)*toss-Math.sin(toss*Math.PI)*90;
    if(toss<1){
      ctx.save();ctx.translate(px,py);ctx.rotate(toss*4);drawAnimal(animal,0,-18,1,clock);ctx.restore();
    }
    ctx.fillStyle='#28465a';ctx.font='bold 22px system-ui';ctx.textAlign='left';
    ctx.fillText('Caranguejo desbloqueado! Vidas recuperadas!',24,35);
  } else {
    rect(0,0,W,H,'#a7d4e4');rect(0,395,W,85,'#596779');
    for(let i=0;i<12;i++) rect(i*90-15,442,44,5,'#eee0a1');
    const fall=Math.min(1,t/.65),roll=Math.max(0,(t-.6)/.4);
    ctx.save();ctx.translate(350,120+fall*180);ctx.rotate(fall*Math.PI/2);binArt();ctx.restore();
    ctx.save();ctx.translate(370+roll*300,315+fall*80);ctx.rotate(roll*Math.PI*4);
    drawAnimal(animal,0,-18,1,clock);ctx.restore();
    ctx.fillStyle='#28465a';ctx.font='bold 22px system-ui';ctx.textAlign='left';ctx.fillText('A caminho da estrada!',24,35);
  }
}
function oceanScene() {
  const t=Math.min(1,oceanTime/4.5);
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#a8def1');g.addColorStop(.48,'#77c5e0');g.addColorStop(.49,'#278eb9');g.addColorStop(1,'#15537f');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(let i=0;i<5;i++) curve([-30,240+i*48,200,225+i*48,650,255+i*48,990,240+i*48],'#a2e3ec88',3);
  oval(720,293,100,23,'#45697e');rect(620,248,200,45,'#9bb2bf');
  oval(720,248,100,23,'#d4e0df');oval(720,247,58,14,'#547385');
  const x=100+620*t, y=75+173*t*t;
  ctx.save();ctx.translate(x,y);ctx.scale(1.3,1.3);drawAnimal(animal,0,-18,1,clock);ctx.restore();
  ctx.fillStyle='#153f59';ctx.font='bold 22px system-ui';ctx.textAlign='left';
  ctx.fillText('Do cano para o oceano',24,35);
  ctx.fillStyle='#eefaff';ctx.fillText('A entrar na lata',650,345);
}
function ratArt(t) {
  curve([-9,26,-20,32,-25,19,-28,24],'#be8790',2.5);
  oval(-2,24,12,8,'#777684');oval(7,20,9,7,'#858491');
  circle(3,14,5,'#777684');circle(3,14,3,'#d49c9f');
  oval(14,22,6,3,'#b9a2a3');circle(19,21,2,'#bb7884');
  circle(11,18,1.8,'#242634');
  oval(-7,32+Math.sin(t*14),4,2,'#d19c9e');oval(7,32-Math.sin(t*14),4,2,'#d19c9e');
}
function poopArt() {
  oval(-7,34,5,3,'#633c28');oval(7,34,5,3,'#633c28');
  oval(0,25,15,8,'#875035');oval(0,18,12,8,'#a66b42');
  oval(1,11,8,7,'#b77949');
  ctx.fillStyle='#b77949';ctx.beginPath();ctx.moveTo(-5,9);
  ctx.quadraticCurveTo(5,5,1,-2);ctx.quadraticCurveTo(13,4,6,12);ctx.fill();
  curve([-11,22,-5,25,5,25,11,22],'#71432c',1.5);
  oval(-4,16,2,3,'#302b29');oval(5,16,2,3,'#302b29');
  curve([-3,21,0,24,3,24,6,21],'#4c3028',1.5);
}
function bananaArt() {
  ctx.fillStyle='#ffdc43';ctx.beginPath();ctx.moveTo(-12,4);
  ctx.bezierCurveTo(-18,20,-7,31,9,27);
  ctx.bezierCurveTo(16,25,20,20,20,15);
  ctx.bezierCurveTo(6,23,-4,17,-8,3);ctx.closePath();ctx.fill();
  curve([-9,7,-9,16,-3,22,10,23],'#f4b52b',2);
  polygon([[-13,5],[-14,-1],[-9,-3],[-7,4]],'#8f7435');
}
function mouthRoom() {
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#81384b');g.addColorStop(.55,'#5b263e');g.addColorStop(1,'#a74b60');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  oval(480,350,620,85,'#ba5d6e');
  curve([-40,330,180,270,650,290,1000,330],'#d97885',7);
  for(let i=-1;i<12;i++){
    const x=i*100-(camera*.3%100), y=18+Math.cos(i*1.7)*7;
    oval(x+40,y+20,37,35,'#c7b7a3');
    oval(x+40,y+15,33,32,'#f6ead1');
    oval(x+30,y+4,13,9,'#fff5df');
  }
  for(let i=-1;i<9;i++){
    const x=i*135-(camera*.42%135), y=48;
    if((i+10)%3===0) {
      curve([x,y,x+12,82,x-7,114,x+4,145],'#bce3e1aa',3);
      oval(x+4,147,4,7,'#c9efebaa');
    }
    oval(x+50,245+Math.sin(i)*25,13,4,'#d4ebdf77',-.2);
    oval(x+47,243+Math.sin(i)*25,5,1.5,'#ffffffaa');
    const fx=x+30,fy=300+Math.sin(i*2)*16;
    polygon([[fx,fy],[fx+10,fy-5],[fx+16,fy+2],[fx+4,fy+6]],['#e9b55b','#99bb65','#e6ce93'][(i+10)%3]);
  }
}
function rubbishArt(kind){
  if(kind===0){
    polygon([[-13,-7],[-8,-12],[9,-11],[15,-4],[12,9],[-11,10]],'#53644c');
    polygon([[-10,-6],[-5,-10],[8,-8],[11,4],[-8,6]],'#77866a');
    polygon([[-5,-11],[-8,-16],[1,-14],[5,-17],[5,-10]],'#435542');
  } else if(kind===1){
    ctx.save();ctx.rotate(.25);rect(-9,-12,18,24,'#7696a2');rect(-7,-8,14,15,'#cd684d');
    oval(0,-12,9,3,'#c7d7da');oval(0,12,9,3,'#536e7b');ctx.restore();
  } else if(kind===2){
    polygon([[-6,-15],[3,-15],[4,-9],[9,-5],[10,12],[-9,12],[-10,-5],[-5,-9]],'#60a7aa');
    rect(-6,-17,10,4,'#466e86');rect(-8,0,16,6,'#a6d8cc');
  } else {
    polygon([[-15,-8],[-3,-13],[13,-9],[15,9],[-8,13],[-15,5]],'#b99060');
    curve([-12,-4,-5,-1,4,-8,11,-4],'#e1c298',2);
  }
}
function carArt(t){
  oval(0,35,34,4,'#1b243855');
  polygon([[-31,18],[-18,7],[7,7],[22,19],[32,22],[33,31],[-33,31]],'#b94638');
  polygon([[-27,17],[-16,9],[5,9],[17,19]],'#ef6e50');
  polygon([[-15,10],[-5,10],[-5,18],[-23,18]],'#9acdd9');
  polygon([[-2,10],[4,10],[14,18],[-2,18]],'#a9dce4');
  rect(-31,23,61,6,'#e75b43');rect(25,21,6,4,'#ffe9a3');
  for(const x of [-21,21]){
    circle(x,31,7,'#253144');circle(x,31,3.5,'#a6b6bd');
  }
}
function rubbishRoom(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#88bdcf');g.addColorStop(1,'#e2d6a5');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(let i=-1;i<8;i++){
    const x=i*190-(camera*.18%190),y=55+((i+8)%3)*23;
    oval(x,y,36,13,'#e1e9d8');oval(x+24,y-6,29,18,'#e9eddf');
  }
  for(let i=-1;i<9;i++){
    const x=i*155-(camera*.25%155);
    polygon([[x-100,410],[x-24,235+(i%2)*20],[x+65,280],[x+135,410]],'#71847c');
    polygon([[x-75,365],[x-24,235+(i%2)*20],[x+18,273],[x-4,291]],'#87998a');
    for(let j=0;j<6;j++){
      const xx=x-62+j*23,yy=310+(j*19%62);
      ctx.save();ctx.translate(xx,yy);ctx.rotate(j*.8);ctx.scale(.65,.65);rubbishArt(j%4);ctx.restore();
    }
  }
}
function roadRoom(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#77b9e6');g.addColorStop(1,'#f1d7a4');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  circle(780,65,32,'#fff0bb');
  for(let i=-1;i<13;i++){
    const x=i*100-(camera*.2%100),h=75+((i+15)*37%110);
    rect(x,365-h,70,h,'#788da3');
    for(let j=0;j<4;j++) for(let k=0;k<3;k++) rect(x+10+k*18,375-h+j*22,9,10,'#b7d5d9');
  }
  rect(0,365,W,45,'#9baf9c');
  for(let i=-1;i<12;i++){
    const x=i*105-(camera*.5%105);
    rect(x,375,5,35,'#52677a');rect(x-9,373,23,4,'#52677a');
  }
}
function policeCorridor(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#526476');g.addColorStop(.5,'#9babb4');g.addColorStop(1,'#667889');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  rect(0,0,W,30,'#485a6b');rect(0,290,W,7,'#667b8b');
  for(let i=-1;i<6;i++){
    const x=i*250-camera*.32%250;
    rect(x,33,8,257,'#718491');rect(x+35,47,135,9,'#d7e9e9');
    rect(x+32,95,145,86,'#617888');rect(x+38,101,133,74,'#76a8bb');
    rect(x+101,101,5,74,'#617888');rect(x+38,137,133,4,'#617888');
    rect(x+25,228,174,7,'#d1b56c');
  }
}
function streetRoom(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#83c8ed');g.addColorStop(1,'#f8dbac');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(let i=-1;i<7;i++){
    const x=i*190-camera*.24%190,h=155+((i+7)*37%65);
    rect(x,310-h,166,h,'#8299a9');rect(x+5,315-h,156,h-5,'#a2b3bb');
    for(let r=0;r<4;r++) for(let c=0;c<5;c++) rect(x+13+c*29,325-h+r*28,17,17,'#cee2e2');
  }
  rect(0,310,W,100,'#a5a9a4');rect(0,395,W,15,'#737d80');
  for(let x=-65; x<W; x+=65){const xx=x-camera*.7%65;rect(xx,312,2,82,'#87928e');rect(xx,350,65,2,'#87928e');}
  rect(0,410,W,70,'#596779');
  for(let x=-100;x<W;x+=100) rect(x-camera*.8%100,448,48,4,'#eee0a1');
}
function basketballArt(x=0,y=0,r=16){
  circle(x,y,r,'#693b29');circle(x,y,r-1.6,'#e78335');oval(x-r*.28,y-r*.38,r*.36,r*.2,'#f3a05b',-.4);
  curve([x-r*.93,y,x-r*.3,y-r*.22,x+r*.3,y+r*.22,x+r*.93,y],'#713e2c',1.7);
  curve([x,y-r*.94,x-r*.22,y-r*.3,x+r*.22,y+r*.3,x,y+r*.94],'#713e2c',1.7);
  curve([x-r*.71,y-r*.63,x-r*.1,y-r*.42,x+r*.1,y+r*.42,x+r*.71,y+r*.63],'#713e2c',1.4);
}
function basketPlayerArt(t=0){
  const step=Math.sin(t*11)*2;
  curve([-5,25,-5,29,-6,32+step,-8,35+step],'#69402d',5);
  curve([5,25,5,29,6,32-step,8,35-step],'#69402d',5);
  oval(-8,35+step,5,2.4,'#653d9c');oval(8,35-step,5,2.4,'#653d9c');
  rect(-9,21,18,8,'#e8bc31');rect(-9,26,18,3,'#7545a5');
  curve([-8,13,-12,16,-12,20,-13,23],'#69402d',5);
  curve([8,13,12,16,12,20,13,23],'#69402d',5);
  polygon([[-8,11],[-4,12],[4,12],[8,11],[9,22],[-9,22]],'#f0c538');
  rect(-9,19,18,3,'#7545a5');rect(-7,12,2,7,'#7545a5');rect(5,12,2,7,'#7545a5');
  oval(0,6,8.5,9,'#69402d');rect(-8,0,16,4,'#f0c538');rect(-8,2,16,1.5,'#7545a5');
  circle(-3,6,1.3,'#342c32');circle(3,6,1.3,'#342c32');
  curve([-3,10,-1,12,1,12,3,10],'#56382e',1.2);
}
function basketArenaRoom(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#394e70');g.addColorStop(.55,'#829bb8');g.addColorStop(1,'#b48452');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  rect(0,0,W,48,'#344861');
  for(let i=-1;i<8;i++){
    const x=i*170-camera*.12%170;
    curve([x,43,x+35,5,x+95,5,x+170,43],'#768ba3',6);
    rect(x+55,43,60,8,'#ffe6a2');
  }
  for(let row=0;row<5;row++){
    const y=95+row*40,offset=camera*.3,first=Math.floor(offset/30);
    rect(0,y+32,W,6,'#61728a');
    for(let i=-1;i<34;i++){
      const x=i*30-offset%30,id=first+i+1000+row*7;
      rect(x+2,y+7,25,24,'#784a9c');rect(x+5,y+9,19,18,'#9b69b8');
      if(id%5!==0){
        oval(x+14,y+23,9,8,['#e2a04f','#557fa8','#b85c76','#6eab99'][id%4]);
        circle(x+14,y+10,5.8,['#d8a07b','#976443','#e7b996','#76513d'][id%4]);
      }
    }
  }
  const wood=ctx.createLinearGradient(0,295,0,H);
  wood.addColorStop(0,'#d7a563');wood.addColorStop(1,'#b7773f');ctx.fillStyle=wood;ctx.fillRect(0,295,W,H-295);
  for(let y=305;y<H;y+=22){
    rect(0,y,W,2,'#a56d3d');
    for(let x=(y%3)*45;x<W;x+=135) rect(x,y,2,21,'#b78148');
  }
  curve([-20,375,250,355,700,355,980,375],'#f4dfad',4);
}
function fanStands(){
  rect(0,0,W,H,'#425777');rect(0,0,W,30,'#344861');
  for(let row=0;row<8;row++){
    const y=34+row*43;
    rect(0,y+35,W,5,'#62718a');
    for(let i=0;i<34;i++){
      const x=i*30,id=i+row*34;
      rect(x+2,y+5,25,29,'#79539b');
      if(id%6!==0){
        oval(x+14,y+24,10,9,['#dca44b','#517fa8','#b45f78','#6b9f88'][id%4]);
        circle(x+14,y+10,6,['#d8a07b','#976443','#e7b996','#76513d'][id%4]);
      }
    }
  }
  rect(0,390,W,90,'#8e775f');rect(0,390,W,5,'#c7ab82');
}
function civilianArt(t=0,variant=0,scale=1){
  const skin=['#dca47c','#9e6949','#bd835d','#754c39'][variant%4];
  const shirt=['#527ea0','#b66d50','#718f64','#8f6eaa','#bd9151'][variant%5];
  const hair=['#342e32','#6c4938','#b28a5b','#44404a'][variant%4];
  const step=Math.sin(t*7+variant)*2;
  curve([-5,23,-5,28,-6,32,-8,35+step],'#43566b',5);
  curve([5,23,5,28,6,32,8,35-step],'#43566b',5);
  oval(0,19,10,9,shirt);
  curve([-8,15,-11,19,-12,22,-11,25],skin,4);
  curve([8,15,11,19,12,22,11,25],skin,4);
  oval(0,7,8,9,skin);oval(0,0,8,4,hair);
  circle(-3,6,1.2,'#44343a');circle(3,6,1.2,'#44343a');
}
function cityPersonArt(t=0){
  const skin='#b97956',step=Math.sin(t*9)*2;
  oval(-5,29+step,3.8,6,skin);oval(5,29-step,3.8,6,skin);
  oval(-6,35+step,5,2.4,'#303a48');oval(6,35-step,5,2.4,'#303a48');
  rect(-9,21,8,7,'#202632');rect(1,21,8,7,'#202632');
  oval(-10,18,3.5,7,skin,-.18);oval(10,18,3.5,7,skin,.18);
  polygon([[-7,12],[-12,16],[-9,19],[-7,18],[-8,23],[8,23],[7,18],[9,19],[12,16],[7,12]],'#f6f7fa');
  oval(0,7,8,9,skin);oval(0,0,8,4,'#42343a');
  circle(-3,6,1.2,'#352c30');circle(3,6,1.2,'#352c30');
  curve([-3,10,-1,12,1,12,3,10],'#774b3d',1.2);
}
function crowdStreetRoom(){
  streetRoom();
  for(let row=0;row<2;row++) for(let i=-1;i<25;i++){
    const x=i*48-(camera*(row ? .42 : .28)%48),id=i+30+row*25;
    ctx.save();ctx.translate(x,270+row*22);ctx.scale(.7+row*.16,.7+row*.16);
    civilianArt(clock*.4,id);ctx.restore();
  }
}
function chaseDestruction(){
  if(!chase) return;
  const front=chase.front;
  if(front>camera){
    const width=Math.min(W+100,front-camera);
    rect(camera,0,width,H,'#645f61');
    for(let x=Math.max(camera,front-220);x<front+35;x+=28){
      const id=Math.floor(x/28),y=330+Math.sin(id*2)*28;
      polygon([[x-12,y],[x,y-15],[x+14,y-6],[x+12,y+13]],['#827678','#9b8982','#6f686b'][Math.abs(id)%3]);
    }
  }
  for(let i=0;i<3;i++){
    const x=front+35+i*115;
    if(x<camera-100 || x>camera+W+100) continue;
    ctx.save();ctx.translate(x,FLOOR-210-i*24);ctx.scale(5.8+i*.65,5.8+i*.65);
    civilianArt(clock*.6,i+2);ctx.restore();
  }
}
function streetExitScene(){
  crowdStreetRoom();
  const t=Math.min(1,transitionTime/3.5);
  rect(80,125,95,185,'#506478');rect(87,132,81,178,'#7896a4');rect(148,224,10,5,'#e1c47b');
  drawAnimal(animal,130+t*250,360,1,clock);
  ctx.fillStyle='#263a50';ctx.font='bold 22px system-ui';ctx.textAlign='left';ctx.fillText('A rua do nível 21!',24,30);
}
function helicopterScene(){
  crowdStreetRoom();
  const t=Math.min(1,transitionTime/4),x=540,y=280;
  rect(x-155,y+10,165,14,'#536e82');polygon([[x-165,y+9],[x-190,y-36],[x-172,y-34],[x-140,y+11]],'#58788c');
  oval(x+42,y+10,105,47,'#446275');oval(x+42,y+4,102,43,'#76a0b2');
  polygon([[x+58,y-30],[x+101,y-24],[x+135,y+1],[x+65,y+1]],'#254b65');
  polygon([[x+65,y-25],[x+99,y-19],[x+120,y-3],[x+68,y-3]],'#a7dce5');
  rect(x-22,y-24,67,62,'#344e61');rect(x-17,y-19,57,51,'#263b4b');
  rect(x-2,y-46,8,18,'#43596b');rect(x-72,y-49,150,4,'#263b4b');
  curve([x-43,y+43,x-40,y+54,x+66,y+54,x+84,y+43],'#344e61',5);
  const px=110+(x-5-110)*Math.min(1,t*1.35);
  if(t<.82) drawAnimal(animal,px,360,1,clock);
  ctx.fillStyle='#263a50';ctx.font='bold 22px system-ui';ctx.textAlign='left';ctx.fillText('A entrar no helicóptero',24,30);
}
function basketHoop(x=760,y=220){
  rect(x+28,y-50,7,130,'#566779');rect(x+1,y-55,47,50,'#677e94');
  rect(x+5,y-51,39,42,'#c6d5dc');rect(x+12,y-36,23,20,'#a47757');
  rect(x+15,y-33,17,14,'#c6d5dc');
  curve([x-18,y,x-9,y+7,x+9,y+7,x+19,y],'#df6635',4);
  for(let i=0;i<5;i++){
    const xx=x-16+i*8;curve([xx,y+3,xx+2,y+12,x+(xx-x)*.55,y+20,x+(xx-x)*.55,y+27],'#e8d9bc',1.5);
  }
  curve([x-10,y+19,x-4,y+22,x+5,y+22,x+10,y+19],'#e8d9bc',1.5);
}
function courtScene(){
  fanStands();basketHoop();
  if(!court) return;
  const d=courtDefender();
  ctx.save();ctx.translate(d.x,d.y-79);ctx.scale(2.2,2.2);basketPlayerArt(clock);ctx.restore();
  ctx.save();ctx.translate(court.x,court.y-47);ctx.scale(1.3,1.3);drawAnimal(animal,0,0,court.face,clock);ctx.restore();
  if(court.shot) basketballArt(court.shot.x,court.shot.y,12);
  else basketballArt(court.x+court.face*20,court.y-30,10);
  if(court.feedbackTime>0){
    ctx.fillStyle=court.feedback==='Cesto!'?'#17663d':'#813c36';ctx.font='bold 30px system-ui';ctx.textAlign='center';
    ctx.fillText(court.feedback,480,100);
  }
  ctx.fillStyle='#20344b';ctx.font='bold 18px system-ui';ctx.textAlign='left';
  ctx.fillText('↑ Saltar  ·  Espaço Atirar',20,27);
}
function basketTransition(){
  basketArenaRoom();
  const t=Math.min(1,transitionTime/4);
  if(state==='courtArrival'){
    const y=110+250*t*t;
    ctx.save();ctx.translate(300+t*70,y);ctx.rotate((1-t)*.25);drawAnimal(animal,0,0,1,clock);ctx.restore();
  }else{
    rect(15,100,100,195,'#53677f');rect(22,107,86,188,'#a9c8d3');
    ctx.save();ctx.translate(65+t*300,360);drawAnimal(animal,0,0,1,clock);ctx.restore();
  }
}
function streetArrival(){
  sidewalkScene();
  const t=Math.min(1,transitionTime/2.8);
  if(level===16){
    rect(95,150,82,160,'#536879');rect(102,157,68,153,'#7994a5');
    rect(151,230,9,5,'#e1c47b');
  }else{
    oval(135,373,49,12,'#40535c');oval(135,371,39,7,'#253b43');
    for(let i=0;i<4;i++) rect(107+i*15,367,3,8,'#71818a');
  }
  const x=level===16?137+t*245:135+t*245;
  const y=level===15?360-Math.sin(Math.min(1,t*3)*Math.PI)*40:360;
  drawAnimal(animal,x,y,1,clock);
  ctx.fillStyle='#263a50';ctx.font='bold 22px system-ui';ctx.textAlign='left';
  ctx.fillText('A caminho do passeio!',24,36);
}
function banditArt(t=0){
  const step=Math.sin(t*9)*2;
  curve([-6,24,-6,28,-7,32+step,-9,35+step],'#272b35',7);
  curve([6,24,6,28,7,32-step,9,35-step],'#272b35',7);
  oval(-9,35+step,5,2,'#1d2430');oval(9,35-step,5,2,'#1d2430');
  oval(0,18,12,10,'#e9edf0');rect(-10,22,20,4,'#cbd2d7');
  curve([-10,15,-14,17,-15,21,-14,25],'#d2d9de',6);
  curve([10,15,14,17,15,21,14,25],'#d2d9de',6);
  circle(-14,26,3,'#c88e68');circle(14,26,3,'#c88e68');
  oval(0,6,9,10,'#dba57e');circle(-3,5,1.5,'#41333a');circle(3,5,1.5,'#41333a');
  curve([-5,1,-3,0,-1,1,0,2],'#6b4d40',1.6);curve([5,1,3,0,1,1,0,2],'#6b4d40',1.6);
  curve([-3,11,-1,10,1,10,3,11],'#825548',1.2);
}
function bookArt(t=0){
  const step=Math.sin(t*12)*2;
  curve([-6,25,-6,29,-8,32+step,-10,35+step],'#762a32',3);
  curve([6,25,6,29,8,32-step,10,35-step],'#762a32',3);
  rect(-13,1,26,27,'#8e2632');rect(-10,3,23,22,'#d94649');
  rect(-9,4,2,20,'#f27770');rect(-8,25,20,2,'#e7d8bd');
  circle(-2,12,1.7,'#54242d');circle(6,12,1.7,'#54242d');
  curve([-2,18,0,21,4,21,6,18],'#752630',1.5);
}
function appleArt(){
  curve([0,5,-2,0,1,-3,3,-5],'#68472b',3);
  oval(8,-2,7,3.5,'#5c9e45',-.35);
  oval(-6,15,10,12,'#b52e35',-.2);oval(6,15,10,12,'#c63c3d',.2);
  oval(0,20,13,10,'#dc4946');oval(-9,11,3,5,'#f28a77',.35);
  oval(-4,15,2,2.7,'#402c34');oval(5,15,2,2.7,'#402c34');
  curve([-4,22,-1,25,3,25,6,21],'#752c34',1.8);
}
function wormArt(t){
  for(let i=0;i<7;i++){
    const x=-19+i*6,y=25+Math.sin(t*7-i*.8)*3;
    circle(x,y,6,i%2?'#e78791':'#d96f80');
  }
  oval(17,19,8,9,'#ee939b');
  circle(19,16,2,'#593747');circle(19.5,15.4,.7,'#fff5eb');
  curve([18,23,20,25,23,23,24,22],'#914958',1.4);
}
function appleRoom(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#e8a56f');g.addColorStop(.55,'#f6d69d');g.addColorStop(1,'#d89459');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(let i=-1;i<9;i++){
    const x=i*150-(camera*.22%150),y=100+Math.sin(i*2)*30;
    oval(x,y+100,47,150,'#f7dca799',-.25);
    curve([x-36,390,x+25,260,x-12,130,x+38,0],'#e9b87988',5);
    for(let j=0;j<4;j++) oval(x-18+j*13,150+j*48,3,6,'#dba46b',.5);
  }
  const core=480-(camera*.13%1100);
  oval(core,240,66,300,'#e2af73aa',-.12);
  for(const yy of [135,245]){
    oval(core-12,yy,13,26,'#744631',-.35);
    oval(core+17,yy+18,10,22,'#89543a',.35);
  }
  for(let i=-1;i<8;i++){
    const x=i*170-(camera*.36%170);
    curve([x,405,x+28,362,x+20,345,x+40,325],'#e6b278',4);
  }
}
function appleTransition(){
  const t=Math.min(1,transitionTime/4.5);
  rect(0,0,W,H,'#a7d4e4');rect(0,395,W,85,'#596779');
  for(let i=0;i<12;i++) rect(i*90-15,442,44,5,'#eee0a1');
  const fall=Math.min(1,t/.48),zoom=Math.max(0,(t-.48)/.52);
  if(zoom<.65){
    ctx.save();ctx.translate(480,365);drawAnimal(animal,0,-18,1,clock);ctx.restore();
  }
  ctx.save();ctx.translate(480,(-120+fall*370));ctx.scale(7+zoom*25,7+zoom*25);
  appleArt();ctx.restore();
  if(zoom>.7){ctx.globalAlpha=(zoom-.7)/.3;appleRoom();ctx.globalAlpha=1;}
  ctx.fillStyle='#28465a';ctx.font='bold 22px system-ui';ctx.textAlign='left';ctx.fillText('Dentro da maçã!',24,35);
}
const danceKeys={ArrowRight:'right',ArrowLeft:'left',ArrowUp:'up',ArrowDown:'down'};
function startDance(){
  dance={step:0,hits:0,misses:0,remaining:DANCE_SECONDS,feedback:0,direction:'right',last:'',policeTime:0};
  state='dance';ui.overlay.hidden=true;ui.pause.textContent='Pausa';clearKeys();nextDanceDirection();hud();syncDanceUI();
}
function nextDanceDirection(){
  const choices=danceDirections.filter(d=>d!==dance.direction);
  dance.direction=choices[Math.floor(Math.random()*choices.length)];
  dance.remaining=DANCE_SECONDS;dance.feedback=0;dance.last='';syncDanceUI();
}
function syncDanceUI(){
  const panel=document.getElementById('dance-panel');
  panel.hidden=state!=='dance';
  if(state!=='dance') return;
  document.getElementById('dance-count').textContent='Passo '+Math.min(20,dance.step+1)+'/20 · Acertos '+dance.hits+'/11 · Falhas '+dance.misses+'/11';
  document.getElementById('dance-arrow').textContent=dance.feedback>0?dance.last:danceSymbols[dance.direction];
  document.getElementById('dance-timer').style.width=(dance.remaining/DANCE_SECONDS*100)+'%';
  document.getElementById('dance-clock').textContent=dance.feedback>0?'':Math.max(0,dance.remaining).toFixed(1)+' s';
}
function answerDance(direction){
  if(state!=='dance' || dance.feedback>0) return;
  const correct=direction===dance.direction;
  dance.step++;if(correct) dance.hits++;else dance.misses++;
  dance.last=correct?'✓':'✗';dance.feedback=.55;
  syncDanceUI();
}
function tickDance(dt){
  if(dance.hits>=9) dance.policeTime+=dt;
  if(dance.feedback>0){
    dance.feedback-=dt;
    if(dance.feedback<=0){
      if(dance.hits>=11){finishRabbitLevel();state='arrest';transitionTime=0;syncDanceUI();ui.overlay.hidden=true;}
      else if(dance.misses>=11){state='danceLost';syncDanceUI();overlay('O leão ganhou esta ronda','Falhaste 11 passos. Podes repetir o duelo.','Repetir dança');}
      else nextDanceDirection();
    }
  } else {
    dance.remaining=Math.max(0,dance.remaining-dt);
    if(dance.remaining<=0) answerDance('timeout');
  }
  syncDanceUI();
}
function sidewalkScene(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#83c8ed');g.addColorStop(1,'#f8dbac');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  circle(818,66,32,'#fff0bb');
  for(let i=0;i<8;i++){
    const x=i*135-20,h=125+(i*37%85);
    rect(x,310-h,119,h,'#7e94a8');rect(x+5,315-h,109,h-5,'#9bafba');
    for(let r=0;r<4;r++) for(let c=0;c<4;c++) rect(x+13+c*25,325-h+r*28,13,16,'#cbe1df');
  }
  rect(0,310,W,100,'#a5a9a4');rect(0,395,W,15,'#737d80');
  for(let x=0;x<W;x+=65){rect(x,312,2,82,'#87928e');rect(x,349,65,2,'#87928e');}
  rect(0,410,W,70,'#596779');
  for(let x=0;x<W;x+=100) rect(x,448,48,4,'#eee0a1');
}
function lionArt(x,y,scale,t,pose=null){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  const sway=Math.sin(t*5)*5;
  curve([35,55,70,53,64,27,79,25],'#ad7438',7);oval(79,24,7,10,'#985020');
  oval(0,79,54,9,'#66757566');
  const kick=pose?pose.kick:0,side=pose?pose.side:0,reach=pose?pose.reach:0;
  oval(-25,63,13,21,'#c98836',-kick*side*.3);oval(25,63,13,21,'#c98836',kick*side*.3);
  oval(-27+sway*.3-kick*(side<0?13:0),79+sway-kick*7,19,8,'#e5ac59');
  oval(27-sway*.3+kick*(side>0?13:0),79-sway-kick*7,19,8,'#e5ac59');
  oval(0,40,39,34,'#d99542');oval(0,43,23,25,'#f1c778');
  oval(-42-reach*12,39+sway-reach*21,10,23,'#d99542',-.5-reach);
  oval(42+reach*12,39-sway-reach*21,10,23,'#d99542',.5+reach);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;oval(Math.cos(a)*37,Math.sin(a)*36-3,13,15,i%2?'#a95f27':'#ba7130',a);
  }
  oval(0,-3,34,32,'#e7aa55');circle(-26,-26,9,'#d18b3b');circle(26,-26,9,'#d18b3b');
  oval(0,9,23,15,'#f4cf85');oval(-12,-7,4,6,'#54392b');oval(12,-7,4,6,'#54392b');
  curve([-20,-17,-17,-18,-12,-14,-7,-13],'#70421f',3);
  curve([20,-17,17,-18,12,-14,7,-13],'#70421f',3);
  oval(0,3,7,4,'#69412e');oval(0,16,13,7,'#71392d');
  polygon([[-10,11],[-5,12],[-8,19]],'#fff3d4');polygon([[10,11],[5,12],[8,19]],'#fff3d4');
  rect(-4,11,8,3,'#fff3d4');
  ctx.restore();
}
function officerArt(x,y,scale=1,t=0){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  const step=Math.sin(t*7)*3;
  curve([-5,25,-5,29,-6,32,-8,35+step],'#334865',5);
  curve([5,25,5,29,6,32,8,35-step],'#334865',5);
  oval(-8,35+step,5,2,'#263649');oval(8,35-step,5,2,'#263649');
  oval(0,19,10,10,'#43648c');rect(-8,23,16,3,'#2c425c');
  curve([-9,16,-12,20,-11,23,-12,26],'#43648c',4);
  curve([9,16,12,20,11,23,12,26],'#43648c',4);
  circle(0,8,8,'#d6a17b');oval(0,1,10,3,'#304b72');rect(-7,-3,14,4,'#43648c');
  circle(3,8,1.3,'#40352f');circle(-3,17,2,'#edc86a');ctx.restore();
}
function policeCar(x,y,t){
  ctx.save();ctx.translate(x,y);
  polygon([[-58,12],[-39,-13],[9,-13],[36,9],[58,15],[60,35],[-60,35]],'#596875');
  polygon([[-54,10],[-36,-10],[7,-10],[30,10]],'#a5c4d2');
  rect(-5,-10,5,21,'#596875');rect(-57,15,113,13,'#83909a');
  rect(-56,24,112,5,'#465663');rect(45,17,11,5,'#ffecb6');
  for(const xx of [-37,37]){circle(xx,35,10,'#263442');circle(xx,35,5,'#a4b1b8');}
  rect(-26,-19,25,6,Math.sin(t*12)>0?'#ff3e42':'#a32f3d');
  rect(0,-19,25,6,Math.sin(t*12)>0?'#315da7':'#369cff');
  ctx.restore();
}
function policeArt(){
  for(let i=0;i<2;i++){
    const x=820+i*65;
    curve([x-7,356,x-7,371,x-9,388,x-11,398],'#334865',8);
    curve([x+7,356,x+7,371,x+9,388,x+11,398],'#334865',8);
    oval(x,340,19,26,'#43648c');circle(x,310,15,'#d6a17b');
    oval(x,297,19,6,'#304b72');rect(x-12,288,24,10,'#43648c');
    circle(x+5,309,2,'#40352f');
  }
}
function danceMotion(){
  const beat=dance.feedback>0 && dance.last==='✓'
    ? Math.sin(Math.PI*(1-Math.max(0,dance.feedback)/.55))
    : .22*(1+Math.sin(clock*6))/2;
  const side=dance.direction==='left'?-1:dance.direction==='right'?1:0;
  const up=dance.direction==='up',down=dance.direction==='down';
  return {
    x:side*25*beat,y:up?-27*beat:down?7*beat:0,
    tilt:side*.25*beat, squash:down?1-.19*beat:1,
    side,kick:beat*(side?1:.35),reach:up?beat:side?beat*.65:0
  };
}
function danceScene(){
  sidewalkScene();
  const t=clock*3, move=danceMotion();
  ctx.save();ctx.translate(565+move.x*1.4,400+move.y);ctx.rotate(move.tilt);
  ctx.scale(1,move.squash);ctx.translate(0,-123);
  lionArt(0,0,1.55,t,move);ctx.restore();
  if(state==='dance' || state==='paused' || state==='danceLost' || state==='won'){
    ctx.save();ctx.translate(290+move.x,405+move.y);ctx.rotate(move.tilt);
    ctx.scale(1.7,1.7*move.squash);drawAnimal(animal,0,-36,1,clock*2);ctx.restore();
  }
  if(dance.hits>=9){
    const arrival=Math.min(1,dance.policeTime/1.1),cx=1040-arrival*305;
    policeCar(cx,390,clock);
    const exit=Math.max(0,Math.min(1,(dance.policeTime-1.1)/1.2));
    if(exit>0){
      officerArt(cx-25-exit*55,350-exit*3,1.45,clock);
      officerArt(cx+15-exit*35,350-exit*3,1.45,clock+.3);
    }
    ctx.fillStyle='#243b54';ctx.font='bold 17px system-ui';ctx.textAlign='right';ctx.fillText('A polícia chegou!',W-20,28);
  }
}
function lionTransition(){
  sidewalkScene();
  const t=Math.min(1,transitionTime/3.5);
  ctx.save();ctx.translate(70-t*130,345);ctx.scale(3.2,3.2);appleArt();ctx.restore();
  ctx.save();ctx.translate(105+t*185,360);drawAnimal(animal,0,-18,1,clock);ctx.restore();
  lionArt(1050-t*485,320,1.55,clock*3);
  ctx.fillStyle='#263a50';ctx.font='bold 24px system-ui';ctx.textAlign='left';ctx.fillText('Um leão gigante desafia-te para dançar!',24,36);
}
const hairColors=['#854ac4','#359b55','#387dd4','#795039','#242431','#f4f1e8','#e6cb35','#ef83b5','#d8b27b','#d5a12b','#c63b39','#e77826'];
function prisonerArt(t=0,number='0936',hair=null){
  const step=Math.sin(t*12)*2;
  curve([-5,23,-5,28,-6,32,-8,35+step],'#e87725',6);
  curve([5,23,5,28,6,32,8,35-step],'#e87725',6);
  oval(-8,35+step,5,2,'#374253');oval(8,35-step,5,2,'#374253');
  oval(0,19,10,9,'#f08932');
  curve([-9,15,-12,19,-12,23,-11,25],'#e87925',5);
  curve([9,15,12,19,12,23,11,25],'#e87925',5);
  circle(-11,26,2.7,'#c98e69');circle(11,26,2.7,'#c98e69');
  if(hair && hair.length==='long'){
    oval(0,12,11,15,hair.color);
    oval(-9,17,3.5,10,hair.color);oval(9,17,3.5,10,hair.color);
  }
  oval(0,7,9,10,'#dca47b');
  if(hair){
    oval(0,0,9,5,hair.color);
    if(hair.length==='long'){
      curve([-8,2,-10,5,-10,12,-9,17],hair.color,3);
      curve([8,2,10,5,10,12,9,17],hair.color,3);
    }else{
      polygon([[-8,2],[-5,6],[0,2],[4,5],[8,1]],hair.color);
    }
  }
  circle(-3,6,1.4,'#42343a');circle(3,6,1.4,'#42343a');
  curve([-3,11,-1,13,1,13,3,11],'#8a5347',1.2);
  if(number){
    rect(-7,16,14,7,'#f7b36a');ctx.fillStyle='#573829';ctx.font='bold 5px system-ui';
    ctx.textAlign='center';ctx.fillText(number,0,21);
  }
}
function cellBars(x,y,w,h){
  rect(x,y,w,5,'#576675');rect(x,y+h-5,w,5,'#576675');
  for(let xx=x+5;xx<x+w;xx+=18){rect(xx,y,5,h,'#667785');rect(xx,y,1,h,'#b1bcc2');}
}
function arrestScene(){
  const t=Math.min(1,transitionTime/6.5);
  if(t<.35){
    sidewalkScene();policeCar(740,390,clock);
    lionArt(555,320,1.55,clock*2);
    ctx.save();ctx.translate(290,360);drawAnimal(animal,0,-18,1,clock);ctx.restore();
    officerArt(390+t*80,345,1.5,clock);officerArt(650-t*80,345,1.5,clock+.3);
  } else {
    rect(0,0,W,H,'#a9b5bd');rect(0,355,W,125,'#727f8a');
    rect(28,85,420,290,'#758594');rect(512,85,420,290,'#758594');
    rect(42,100,392,258,'#91a0a9');rect(526,100,392,258,'#91a0a9');
    const enter=Math.min(1,(t-.35)/.48);
    ctx.save();ctx.translate(160+enter*75,310);drawAnimal(animal,0,-18,1,clock);ctx.restore();
    lionArt(610+enter*115,265,1.1,clock);
    officerArt(90+enter*50,285,1.5,clock);officerArt(550+enter*35,285,1.5,clock+.3);
    if(enter>.7){cellBars(28,85,420,290);cellBars(512,85,420,290);}
    ctx.fillStyle='#263c50';ctx.font='bold 20px system-ui';ctx.textAlign='center';
    ctx.fillText('Cela 0936',238,72);ctx.fillText('Cela do leão',722,72);
  }
}
function prisonRoom(){
  rect(0,0,W,H,'#a9b5bd');rect(0,0,W,30,'#778694');
  const cellWidth=270;
  for(let n=1;n<=15;n++){
    const x=(n-1)*cellWidth-camera;
    if(x>W || x+cellWidth<0) continue;
    const number=String(n).padStart(4,'0');
    rect(x+5,49,260,260,'#637583');rect(x+12,58,246,242,'#91a0a7');
    rect(x+20,258,220,21,'#687985');rect(x+21,252,217,8,'#bdc9cb');
    if(n===8){
      lionArt(x+135,177,.88,clock);
    }else if(![3,6,11,14].includes(n)){
      const hair=[5,10,13].includes(n)?null:{length:n%2?'long':'short',color:hairColors[(n-1)%hairColors.length]};
      ctx.save();ctx.translate(x+135,190);ctx.scale(1.9,1.9);
      prisonerArt(clock*.2,number,hair);ctx.restore();
    }
    cellBars(x+5,49,260,260);
    ctx.fillStyle='#34495c';ctx.font='bold 15px system-ui';ctx.textAlign='center';
    ctx.fillText('Sela '+number,x+135,43);
  }
  rect(0,310,W,100,'#87949a');
  for(let i=0;i<15;i++){
    const x=i*280-camera*.75;
    if(x>W || x+280<0) continue;
    rect(x+28,334,195,9,'#c49b6a');rect(x+42,344,6,42,'#536572');rect(x+202,344,6,42,'#536572');
    for(let j=0;j<2;j++){
      const id=i*2+j;
      const hair=id%7===6?null:{length:Math.floor(id/hairColors.length)%2?'long':'short',color:hairColors[id%hairColors.length]};
      ctx.save();ctx.translate(x+65+j*110,301);ctx.scale(1.25,1.25);prisonerArt(clock*.2,'',hair);ctx.restore();
      oval(x+65+j*110,336,13,3,'#e1d8b8');
    }
  }
  const officerX=((clock*18-camera*.45)%1150+1150)%1150-80;
  officerArt(officerX,293,1.15,clock);
  rect(12,82,92,22,'#42586a');
  ctx.fillStyle='#e3ecec';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillText('Cantina',58,98);
  rect(0,0,W,5,'#d3dee0');
}
function backdrop() {
  if(level===19){fanStands();return;}
  if(level===20){basketArenaRoom();return;}
  if(level===21){crowdStreetRoom();return;}
  if(level===22){streetRoom();return;}
  if(level===18){basketArenaRoom();return;}
  if(level===15){pipeRoom();return;}
  if(level===16){policeCorridor();return;}
  if(level===17){streetRoom();return;}
  if(level===14){prisonRoom();return;}
  if(level===12){appleRoom();return;}
  if(level===10){rubbishRoom();return;}
  if(level===11){roadRoom();return;}
  if(level===3){hamsterRoom();return;}
  if(level===4){mouthRoom();return;}
  if(level===5){stomachRoom();return;}
  if(level===6){toiletRoom();return;}
  if(level===7){pipeRoom();return;}
  if(level===8){canRoom();return;}
  if(level===9){beachRoom();return;}
  const palettes=[['#68bde7','#dcf4d0'],['#587bc2','#ffcf9c'],['#147aaf','#063c71']];
  const [top,bottom]=palettes[level];
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,top);sky.addColorStop(1,bottom);ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  const glow=ctx.createRadialGradient(level===0?780:480,45,5,level===0?780:480,45,310);
  glow.addColorStop(0,level===2?'#b9f4ff55':'#fff4c666');glow.addColorStop(1,'#ffffff00');
  ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  const scroll=camera*.18;
  if(level===0) {
    circle(780,70,34,'#fff0bb');
    for(let i=-1;i<8;i++){
      const x=i*190-scroll%190;
      polygon([[x-90,370],[x+40,185+(i%2)*22],[x+200,370]],'#7ea5ad');
      polygon([[x-15,260],[x+40,185+(i%2)*22],[x+95,260],[x+40,240]],'#d2e7df');
    }
    for(let i=-1;i<7;i++){
      const x=i*210-(camera*.28%210),y=68+((i+8)%3)*34;
      circle(x,y,17,'#ffffffaa');circle(x+20,y-8,23,'#ffffffaa');circle(x+43,y,16,'#ffffffaa');rect(x,y,44,12,'#ffffffaa');
    }
    for(let i=-1;i<10;i++){
      const x=i*140-(camera*.35%140);
      rect(x,310,7,70,'#80543f');circle(x+3,307,23,'#468a62');circle(x-10,318,17,'#559d68');
    }
  } else if(level===1) {
    rect(0,160,W,250,'#52668c');
    for(let row=0;row<5;row++){
      const y=164+row*43, offset=camera*.3, first=Math.floor(offset/36);
      rect(0,y+35,W,5,'#8192b0');
      for(let i=-1;i<29;i++){
        const x=i*36-offset%36, id=first+i+1000, palette=(id+row*3);
        rect(x+3,y+3,28,25,'#b52f38');rect(x+6,y+5,22,19,'#ef4e48');
        if((id+row*2)%5!==0) {
          oval(x+17,y+24,10,9,['#4678ae','#f3a448','#65a387','#b682ba'][palette%4]);
          const skin=['#e7b997','#ac7656','#d39870','#79513e'][palette%4];
          circle(x+17,y+11,6,skin);
          oval(x+17,y+6,6,3,['#47352c','#272b36','#74513b'][palette%3]);
        }
        rect(x+2,y+30,30,5,'#ff7461');
      }
    }
    for(let i=-1;i<5;i++){
      const x=i*260-(camera*.12%260);
      rect(x,35,5,153,'#445579');rect(x-25,30,58,14,'#34466b');
      for(let j=0;j<5;j++) rect(x-20+j*10,33,7,7,'#fff3c9');
    }
  } else {
    for(let i=-1;i<7;i++){
      const x=i*200-(camera*.12%200);
      polygon([[x,0],[x+28,0],[x+160,350],[x+80,350]],'#8ee9ff16');
    }
    rect(0,0,W,5,'#8bddeb');
    for(let i=-1;i<12;i++){
      const x=i*100-(camera*.32%100);
      rect(x,365,7,45,'#55bba9');rect(x-14,348,6,26,'#55bba9');rect(x-14,365,17,5,'#55bba9');
      rect(x+15,340,6,35,'#55bba9');rect(x+3,365,18,5,'#55bba9');
    }
    for(let i=0;i<34;i++){
      const x=((i*137-camera*.24)%W+W)%W,y=((i*79-clock*(10+i%5*3))%H+H)%H;
      ctx.strokeStyle='#a1edff88';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,3+i%4,0,Math.PI*2);ctx.stroke();
    }
  }
  if(level===0) {
    for(let i=-1;i<12;i++){
      const x=i*102-(camera*.46%102),y=348+Math.sin(i*2)*8;
      oval(x,y+15,28,5,'#426f5b55');
      oval(x,y,19,10,'#4e9668');oval(x-8,y-6,13,12,'#66ab76');oval(x+7,y-9,11,11,'#79b784');
      for(let j=0;j<3;j++) circle(x-10+j*10,y+12,2,['#ffe28a','#f99ba1','#e6e9a1'][j]);
    }
  } else if(level===1) {
    rect(680,87,142,54,'#314361');rect(685,92,132,44,'#1d334d');
    ctx.fillStyle='#9ef0d3';ctx.font='bold 14px system-ui';ctx.textAlign='center';
    ctx.fillText("PET'S STADIUM",751,111);ctx.font='11px system-ui';ctx.fillText('02  •  03',751,128);
  } else {
    for(let i=-1;i<7;i++){
      const x=i*180-(camera*.4%180),y=130+Math.sin(i*2)*45;
      ctx.save();ctx.translate(x,y);
      oval(0,0,14,6,'#72d7c999');polygon([[-11,0],[-22,-7],[-22,7]],'#72d7c999');
      circle(8,-1,1.3,'#174972');ctx.restore();
    }
    for(let i=-1;i<9;i++){
      const x=i*135-(camera*.5%135);
      curve([x,394,x-18,370,x+9,351,x-4,328],'#ee8b9b',5);
      curve([x,380,x+15,365,x+18,350,x+17,343],'#f4a1ad',4);
    }
  }
}
function football(ball) {
  ctx.save();ctx.translate(ball.x,ball.y);ctx.rotate(clock*1.7+ball.phase);
  circle(0,0,16,'#26334a');circle(0,0,14,'#f5f4e9');
  const pent=(x,y,r)=>polygon(Array.from({length:5},(_,i)=>[x+Math.cos(i*Math.PI*2/5-Math.PI/2)*r,y+Math.sin(i*Math.PI*2/5-Math.PI/2)*r]),'#26334a');
  pent(0,0,6);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5-Math.PI/2,x=Math.cos(a)*12,y=Math.sin(a)*12;
    ctx.strokeStyle='#637080';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x,y);ctx.stroke();pent(x,y,4);
  }
  ctx.restore();
}
function oval(x,y,rx,ry,color,angle=0) {
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
}
function curve(points,color,width) {
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(points[0],points[1]);ctx.bezierCurveTo(...points.slice(2));ctx.stroke();
}
function santaArt(t){
  const step=Math.sin(t*12)*2;
  curve([-5,25,-5,29,-7,32+step,-9,35+step],'#a52e38',6);
  curve([5,25,5,29,7,32-step,9,35-step],'#a52e38',6);
  oval(-9,35+step,5,2,'#303643');oval(9,35-step,5,2,'#303643');
  oval(0,20,11,10,'#c73541');rect(-10,22,20,3,'#493541');rect(-2,22,4,3,'#e6be65');
  curve([-9,16,-12,19,-13,22,-12,25],'#c73541',5);
  curve([9,16,12,19,13,22,12,25],'#c73541',5);
  oval(-12,25,3,3,'#f1e9d8');oval(12,25,3,3,'#f1e9d8');
  oval(0,9,9,9,'#dda17c');oval(0,15,8,7,'#eee8df');
  circle(-3,7,1.3,'#49323a');circle(3,7,1.3,'#49323a');
  polygon([[-9,2],[-5,-6],[5,-5],[11,1]],'#c73541');
  rect(-9,1,18,4,'#f2eadc');circle(10,0,3,'#f2eadc');
}
function drawAnimal(kind,x,y,face,t) {
  ctx.save();ctx.translate(x,y);ctx.scale(face,1);
  const step=Math.sin(t*12)*1.5;
  if(kind==='basketball'){
    basketballArt(0,20,16);
  } else if(kind==='basketPlayer'){
    basketPlayerArt(t);
  } else if(kind==='worm'){
    ctx.translate(0,-5);wormArt(t);
  } else if(kind==='football'){
    football({x:0,y:20,phase:0});
  } else if(kind==='redcar'){
    carArt(t);
  } else if(kind==='policecar'){
    ctx.translate(0,14);ctx.scale(.48,.48);policeCar(0,0,t);
  } else if(kind==='officer'){
    officerArt(0,0,1,t);
  } else if(kind==='santa'){
    santaArt(t);
  } else if(kind==='lion'){
    lionArt(0,13,.27,t);
  } else if(kind==='bandit'){
    banditArt(t);
  } else if(kind==='book'){
    bookArt(t);
  } else if(kind==='goldCoin'){
    curve([-6,26,-6,30,-8,34,-11,35],'#a46b1d',3);
    curve([6,26,6,30,8,34,11,35],'#a46b1d',3);
    oval(0,14,16,15,'#a86b19');oval(-1,13,14.5,14,'#f9c843');
    oval(-1,13,11.5,11,'#d99a22');oval(-1,13,10,9.5,'#ffdb68');
    curve([-10,8,-7,3,0,2,5,5],'#fff0ad',2);
    oval(-5,12,1.6,2.2,'#68451c');oval(3,12,1.6,2.2,'#68451c');
    curve([-4,17,-2,20,1,20,4,17],'#68451c',1.5);
  } else if(kind==='pillow'){
    curve([-6,26,-6,30,-8,34,-11,35],'#8194ac',3);
    curve([6,26,6,30,8,34,11,35],'#8194ac',3);
    polygon([[-18,1],[-10,3],[10,3],[18,1],[16,10],[16,21],[18,28],[9,26],[-9,26],[-18,28],[-16,19],[-16,9]],'#a9bbcf');
    oval(0,14,16,12,'#e5edf5');oval(-1,12,14,10,'#ffffff');
    curve([-15,6,-13,9,-13,19,-15,23],'#b8c8d8',1.2);
    curve([15,6,13,9,13,19,15,23],'#b8c8d8',1.2);
    oval(-5,12,1.7,2.3,'#354558');oval(5,12,1.7,2.3,'#354558');
    curve([-4,17,-2,20,2,20,4,17],'#354558',1.5);
  } else if(kind==='pinkRabbit'){
    oval(-7,28+step,6,7,'#dc79a7',-.3);oval(7,28-step,6,7,'#dc79a7',.3);
    oval(-10,34+step,7,3.5,'#f3a5c9');oval(10,34-step,7,3.5,'#f3a5c9');
    oval(-7,0,4.7,14,'#dc79a7',-.19);oval(7,-1,4.7,15,'#dc79a7',.19);
    oval(-7,-1,2.4,10,'#ffc4df',-.19);oval(7,-2,2.4,11,'#ffc4df',.19);
    oval(0,20,12,12,'#e989b4');oval(0,12,13,11,'#f5a1c8');
    oval(-12,23,4,5,'#dc79a7');oval(12,23,4,5,'#dc79a7');
    oval(-5,11,1.8,2.6,'#55354b');oval(5,11,1.8,2.6,'#55354b');
    oval(0,15,2.2,1.5,'#c45b8b');curve([-3,18,-1,20,1,20,3,18],'#854965',1.4);
    oval(-9,16,2.5,1.5,'#e57fa9');oval(9,16,2.5,1.5,'#e57fa9');
  } else if(kind==='cityPerson'){
    cityPersonArt(t);
  } else if(kind==='prisoner'){
    prisonerArt(t);
  } else if(kind==='apple'){
    curve([-6,26,-6,30,-8,34,-10,35],'#823b37',3);
    curve([6,26,6,30,8,34,10,35],'#823b37',3);
    appleArt();
  } else if(kind==='crab'){
    curve([-7,26,-8,30,-12,33,-15,34],'#b54d36',3);
    curve([7,26,8,30,12,33,15,34],'#b54d36',3);
    ctx.translate(0,4);crab(t);
  } else if(kind==='dog') {
    curve([-9,25,-18,24,-15,14,-19,16],'#252b37',4);
    oval(-3,25,11,8,'#272d39');oval(4,25,6,7,'#f4f1e7');
    oval(-8,32+step,3,5,'#303644');oval(6,32-step,3,5,'#e5e3db');
    oval(-7,35+step,4,2,'#f4f1e7');oval(7,35-step,4,2,'#f4f1e7');
    oval(3,10,10,10,'#f4f1e7');oval(-3,10,5,10,'#252b37',-.22);
    oval(10,14,7,5,'#fff9ec');oval(15,12,3,2.5,'#202632');
    oval(7,8,2,2.5,'#202632');oval(7.7,7.3,.7,.7,'white');
    curve([-4,19,0,21,5,21,9,19],'#269c9b',2.5);oval(6,22,2,2.5,'#efbf48');
  } else if(kind==='cat') {
    curve([-9,26,-22,27,-19,12,-15,12],'#202330',4);
    oval(-2,25,10,9,'#292c39');
    oval(-8,32+step,3,5,'#222532');oval(5,32-step,3,5,'#222532');
    polygon([[-7,6],[-8,-4],[0,2]],'#252835');polygon([[5,2],[13,-4],[12,7]],'#252835');
    polygon([[-6,3],[-6,-1],[-2,3]],'#916477');polygon([[8,3],[11,-1],[10,4]],'#916477');
    oval(3,10,11,10,'#303340');oval(0,8,2.5,2,'#e4d35c');oval(8,8,2.5,2,'#e4d35c');
    oval(0,8,.7,1.8,'#1b2029');oval(8,8,.7,1.8,'#1b2029');
    oval(5,13,2,1.5,'#cf8290');
    curve([0,14,-3,13,-5,13,-8,13],'#a0a6b0',.8);
    curve([9,14,12,13,14,13,17,13],'#a0a6b0',.8);
  } else if(kind==='bird') {
    polygon([[-10,23],[-19,18],[-15,28],[-8,29]],'#e4a724');
    oval(-1,23,12,11,'#f7c83d');oval(2,26,8,7,'#ffe58a');
    oval(4,10,10,10,'#ffda4b');polygon([[0,2],[2,-3],[5,1],[9,-1],[8,4]],'#f7c83d');
    polygon([[12,10],[19,13],[12,16]],'#ef882c');
    oval(8,8,2,2.7,'#292b35');oval(8.7,7.2,.7,.7,'white');
    oval(-5,23,8,4,'#eaaa24',Math.sin(t*10)*.5);
    curve([-4,32,-4,34,-5,35,-7,35],'#d98626',2);
    curve([5,32,5,34,5,35,3,35],'#d98626',2);
  } else if(kind==='dolphin') {
    polygon([[-12,21],[-22,14],[-20,22],[-24,26],[-12,26]],'#3986b2');
    polygon([[-4,17],[0,6],[5,18]],'#3986b2');
    oval(0,22,17,9,'#66b9db',-.12);oval(3,26,13,5,'#c7eaf0',-.1);
    oval(15,21,8,4,'#80c9df');oval(10,18,2,2.4,'#263646');
    oval(10.6,17.4,.7,.7,'white');
    polygon([[-2,24],[4,25],[-3,34]],'#3689b2');
  } else if(kind==='hamster') {
    oval(-7,34,5,3,'#b67c53');oval(7,34,5,3,'#b67c53');
    oval(-1,25,12,11,'#cc9058');oval(2,27,8,8,'#f4d5a5');
    circle(-5,3,5,'#ad724c');circle(10,4,5,'#ad724c');
    circle(-5,3,2.7,'#e8a7a0');circle(10,4,2.7,'#e8a7a0');
    oval(3,12,12,10,'#dc9d60');oval(8,16,8,6,'#f4d5a5');
    oval(-3,16,6,6,'#f7ddb7');oval(9,8,2,2.5,'#292633');
    oval(9.7,7.3,.7,.7,'white');oval(14,13,2.5,2,'#a96465');
    oval(11,19,2,2,'#fff5dc');
  } else if(kind==='banana') {
    curve([-4,25,-5,30,-6,32,-8,35],'#b78b2b',3);
    curve([5,25,7,30,7,32,8,35],'#b78b2b',3);
    oval(-9,36,5,2.5,'#c49328');oval(10,36,5,2.5,'#c49328');
    bananaArt();
    oval(0,16,2,3,'#49362d');oval(8,18,2,3,'#49362d');
    curve([1,22,3,25,6,25,8,23],'#80552d',1.5);
  } else if(kind==='bloodStar') {
    starShape(0,18,18,'#701626');starShape(0,16,15,'#c92b40');
    starShape(0,16,9,'#a51e36');oval(-4,14,1.8,2.5,'#4c1725');oval(4,14,1.8,2.5,'#4c1725');
    curve([-4,21,-1,24,2,24,5,20],'#591a29',1.5);
  } else if(kind==='star') {
    starShape(0,16,19,'#b77a21');starShape(0,14,18,'#ffdb50');
    oval(-5,12,2,3,'#49362d');oval(5,12,2,3,'#49362d');
    curve([-4,19,-1,22,2,22,5,19],'#80552d',1.8);
    curve([-5,28,-6,32,-7,34,-9,35],'#d49529',3);
    curve([5,28,6,32,7,34,9,35],'#d49529',3);
  } else if(kind==='poop') {
    poopArt();
  } else if(kind==='rat') {
    ratArt(t);
  } else if(kind==='shooting') {
    polygon([[-27,29],[-8,10],[4,24],[-14,34]],'#6656c8');
    polygon([[-25,27],[-7,12],[-2,23]],'#8f8af5');
    curve([-24,32,-17,27,-15,22,-10,20],'#70d6ff',2.5);
    starShape(3,17,18,'#6350b7');starShape(3,15,17,'#81c9ff');
    oval(-2,13,2,3,'#3b3677');oval(8,13,2,3,'#3b3677');
    curve([-1,20,2,23,5,23,8,19],'#4f4194',1.8);
    curve([-2,29,-3,32,-5,34,-7,35],'#6558c6',3);
    curve([7,29,8,32,10,34,11,35],'#6558c6',3);
  } else if(kind==='glasses') {
    curve([-7,25,-8,29,-9,32,-11,35],'#445675',3);
    curve([7,25,8,29,9,32,11,35],'#445675',3);
    curve([-16,18,-19,15,-18,11,-14,10],'#253951',2.5);
    curve([16,18,19,15,18,11,14,10],'#253951',2.5);
    for(const x of [-9,9]) {
      oval(x,20,8.5,7,'#253951');oval(x,20,6.3,4.8,'#8dcbe2');
      curve([x-4,19,x-2,17,x+1,16,x+3,17],'#e1f7ff',1.5);
    }
    curve([-2,19,-1,17,1,17,2,19],'#253951',2.5);
  } else if(kind==='chicken') {
    curve([-5,27,-5,31,-6,34,-9,35],'#d3892a',3);
    curve([6,27,6,31,8,34,10,35],'#d3892a',3);
    polygon([[-10,22],[-19,15],[-16,26],[-8,29]],'#e3a926');
    oval(0,23,13,10,'#f4c735');oval(2,25,8,6,'#ffe58b');
    oval(5,11,10,10,'#ffda48');
    for(const x of [1,6,10]) oval(x,2,3,4,'#e86143');
    polygon([[13,12],[20,15],[13,17]],'#e28c28');
    oval(12,19,3,4,'#e86143');oval(8,9,2,2.7,'#33313a');
    oval(-4,23,8,4,'#e6ad28');
  } else if(kind==='kiwi') {
    curve([-7,26,-7,30,-9,34,-11,35],'#805539',3);
    curve([7,26,7,30,9,34,11,35],'#805539',3);
    oval(0,15,16,15,'#895638');
    oval(0,14,14.5,13.5,'#b27b48');
    oval(0,14,12.5,11.5,'#75ae39');
    oval(0,14,10.5,9.5,'#a4d54d');
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      oval(Math.cos(a)*8,14+Math.sin(a)*7,1,1.4,'#405329');
    }
    oval(0,14,5.5,5,'#e1ed9a');
    oval(-2.5,13,1.2,1.8,'#39472b');oval(2.5,13,1.2,1.8,'#39472b');
    curve([-2,17,-1,19,1,19,2,17],'#536035',1.2);
  } else if(kind==='square') {
    curve([-7,27,-7,31,-8,34,-11,35],'#694a35',3);
    curve([7,27,7,31,8,34,11,35],'#694a35',3);
    rect(-16,0,32,29,'#8b613d');rect(-13,3,26,23,'#f0cf8b');
    rect(-11,5,22,19,'#91b9cd');oval(-5,12,2,3,'#354558');oval(5,12,2,3,'#354558');
    curve([-5,18,-2,22,2,22,5,18],'#354558',1.8);
  }
  ctx.restore();
}
function giantScene() {
  const t=Math.min(1,giantTime/3.2), ease=t*t*(3-2*t);
  const bg=ctx.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#e7cb9e');bg.addColorStop(1,'#a87554');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const fx=900-340*Math.min(1,t*2);
  oval(fx+95,225,230,270,'#b77752');
  oval(fx+93,210,220,260,'#e9ad82');
  oval(fx+82,15,222,72,'#59403a');
  oval(fx+5,126,37,43,'#fff4e3');oval(fx+94,126,37,43,'#fff4e3');
  oval(fx-6,132,13,22,'#4c4542');oval(fx+83,132,13,22,'#4c4542');
  oval(fx+34,173,29,25,'#d69169');
  const open=Math.min(1,Math.max(0,(t-.12)*5))*Math.min(1,Math.max(.15,(1-t)*5));
  oval(fx+38,246,79,12+56*open,'#b45f64');
  oval(fx+38,244,67,7+48*open,'#63384a');
  if(open>.35) {
    oval(fx+38,275,45,13*open,'#dd8290');
    for(let i=0;i<5;i++) rect(fx-13+i*20,204,17,12*open,'#fff0d4');
  }
  if(t<.78) {
    const progress=Math.min(1,Math.max(0,(t-.22)/.56));
    const px=130+(fx+38-130)*progress, py=340+(242-340)*progress;
    const scale=3*(1-progress)+.2;
    ctx.save();ctx.translate(px,py);ctx.scale(scale,scale);
    drawAnimal('hamster',0,-18,1,clock);ctx.restore();
  }
  ctx.fillStyle='#322b36';ctx.font='bold 22px system-ui';ctx.textAlign='left';
  ctx.fillText('Hamster desbloqueado!',24,38);
  if(t>.80){ctx.fillStyle='rgba(75,35,52,'+Math.min(1,(t-.8)*5)+')';ctx.fillRect(0,0,W,H);}
}
function digestScene() {
  const t=Math.min(1,digestTime/4.5);
  const bg=ctx.createLinearGradient(0,0,W,H);
  bg.addColorStop(0,'#f8d7c3');bg.addColorStop(1,'#d58c9b');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const path=[170,95,320,75,370,135,430,200];
  const tube=[430,200,470,245,485,300,550,337];
  curve(path,'#a85669',62);curve(path,'#e59aa3',48);
  curve(tube,'#a85669',62);curve(tube,'#e59aa3',48);
  oval(630,351,92,70,'#a85669',-.28);oval(630,347,80,60,'#e59aa3',-.28);
  curve([553,338,575,300,640,300,676,326],'#f4b5b4',5);
  function point(a,u) {
    const v=1-u;
    return [v*v*v*a[0]+3*v*v*u*a[2]+3*v*u*u*a[4]+u*u*u*a[6],
      v*v*v*a[1]+3*v*v*u*a[3]+3*v*u*u*a[5]+u*u*u*a[7]];
  }
  const pos=t<.3?point(path,t/.3):t<.75?point(tube,(t-.3)/.45):[550+(t-.75)*320,337+(t-.75)*40];
  ctx.save();ctx.translate(pos[0],pos[1]);ctx.scale(.8,.8);
  drawAnimal(animal,0,-18,1,clock);ctx.restore();
  ctx.fillStyle='#65344a';ctx.font='bold 20px system-ui';ctx.textAlign='left';
  ctx.fillText('A caminho do estômago',24,35);
  ctx.font='bold 16px system-ui';ctx.fillText('Faringe',255,150);
  ctx.fillText('Esófago',405,285);ctx.fillText('Estômago',655,435);
}
function intestineScene() {
  const t=Math.min(1,intestineTime/6);
  const bg=ctx.createLinearGradient(0,0,W,H);
  bg.addColorStop(0,'#f8d7c3');bg.addColorStop(1,'#c98e9f');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const small=[130,115,300,90,120,180,285,175];
  const coil=[285,175,380,195,120,230,290,245];
  const large=[290,245,440,280,530,155,520,260];
  const exit=[520,260,540,350,630,290,665,352];
  for(const path of [small,coil]) {curve(path,'#a85e70',39);curve(path,'#e99da5',29);}
  for(const path of [large,exit]) {curve(path,'#96536a',52);curve(path,'#d98997',39);}
  oval(665,355,13,9,'#865269');
  oval(812,407,83,18,'#b8cbd0');oval(812,397,81,18,'#f5f8f2');
  oval(812,396,60,10,'#72bcd2');
  polygon([[747,410],[875,410],[849,444],[772,444]],'#cbdde1');
  function point(a,u) {
    const v=1-u;
    return [v*v*v*a[0]+3*v*v*u*a[2]+3*v*u*u*a[4]+u*u*u*a[6],
      v*v*v*a[1]+3*v*v*u*a[3]+3*v*u*u*a[5]+u*u*u*a[7]];
  }
  const paths=[small,coil,large,exit], progress=Math.min(3.999,t*4.6);
  const pos=t>.87?[665+(t-.87)/.13*147,352+(t-.87)/.13*44]:point(paths[Math.floor(progress)],progress%1);
  ctx.save();ctx.translate(pos[0],pos[1]);ctx.scale(.7,.7);
  drawAnimal(animal,0,-18,1,clock);ctx.restore();
  ctx.fillStyle='#65344a';ctx.font='bold 21px system-ui';ctx.textAlign='left';
  ctx.fillText('A caminho da sanita',24,35);ctx.font='bold 16px system-ui';
  ctx.fillText('Intestino delgado',75,82);ctx.fillText('Intestino grosso',370,142);
  ctx.fillText('Ânus',650,331);ctx.fillText('Sanita',790,462);
}
function intestineScene() {
  const t=Math.min(1,intestineTime/6);
  const bg=ctx.createLinearGradient(0,0,W,H);
  bg.addColorStop(0,'#f8d7c3');bg.addColorStop(1,'#c98e9f');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const paths=[
    [130,115,300,90,120,180,285,175],
    [285,175,380,195,120,230,290,245],
    [290,245,440,280,530,155,520,260],
    [520,260,540,350,630,290,665,352]
  ];
  paths.forEach((path,i)=>{
    curve(path,i<2?'#a85e70':'#96536a',i<2?39:52);
    curve(path,i<2?'#e99da5':'#d98997',i<2?29:39);
  });
  oval(665,355,13,9,'#865269');
  oval(812,407,83,18,'#b8cbd0');oval(812,397,81,18,'#f5f8f2');
  oval(812,396,60,10,'#72bcd2');
  polygon([[747,410],[875,410],[849,444],[772,444]],'#cbdde1');
  function point(a,u) {
    const v=1-u;
    return [v*v*v*a[0]+3*v*v*u*a[2]+3*v*u*u*a[4]+u*u*u*a[6],
      v*v*v*a[1]+3*v*v*u*a[3]+3*v*u*u*a[5]+u*u*u*a[7]];
  }
  const progress=Math.min(3.999,t/.87*4);
  const pos=t>.87?[665+(t-.87)/.13*147,352+(t-.87)/.13*44]:point(paths[Math.floor(progress)],progress%1);
  ctx.save();ctx.translate(pos[0],pos[1]);ctx.scale(.7,.7);
  drawAnimal(animal,0,-18,1,clock);ctx.restore();
  ctx.fillStyle='#65344a';ctx.font='bold 21px system-ui';ctx.textAlign='left';
  ctx.fillText('A caminho da sanita',24,35);ctx.font='bold 16px system-ui';
  ctx.fillText('Intestino delgado',75,82);ctx.fillText('Intestino grosso',370,142);
  ctx.fillText('Ânus',650,331);ctx.fillText('Sanita',790,462);
}
function draw() {
  if(state==='helicopter'){helicopterScene();return;}
  if(state==='streetExit'){streetExitScene();return;}
  if(state==='arena' || state==='courtArrival'){basketTransition();return;}
  if(level===19){courtScene();return;}
  if(state==='merge'){streetArrival();return;}
  if(state==='arrest'){arrestScene();return;}
  if(state==='lion'){lionTransition();return;}
  if(level===13){danceScene();return;}
  if(state==='apple'){appleTransition();return;}
  if(state==='bin' || state==='road'){transitionScene();return;}
  if(state==='giant'){giantScene();return;}
  if(state==='digest'){digestScene();return;}
  if(state==='intestine'){intestineScene();return;}
  if(state==='ocean'){oceanScene();return;}
  if(state==='beach'){beachScene();return;}
  backdrop();
  ctx.save();ctx.translate(-Math.round(camera),0);
  for(const s of world.solids) {
    if(s.x+s.w<camera || s.x>camera+W) continue;
    const underwater=level===2, stadium=level===1, cage=level===3, mouth=level===4, toilet=level===6, metal=level===7 || level===8 || level===11, sand=level===9;
    if(level===18 || level===20){
      rect(s.x,s.y,s.w,s.h,'#9b6337');rect(s.x,s.y,s.w,9,'#d7a563');rect(s.x,s.y,s.w,3,'#f3d9a6');
      for(let x=Math.max(s.x,Math.floor(camera/60)*60);x<s.x+s.w && x<camera+W;x+=60) rect(x,s.y+10,2,23,'#b67b45');
      continue;
    }
    if(level>=15){
      const top=level===15?'#789b94':level===16?'#8a9eaa':'#a5a9a4';
      const base=level===15?'#405e61':level===16?'#526676':'#737d80';
      rect(s.x,s.y,s.w,s.h,base);rect(s.x,s.y,s.w,9,top);rect(s.x,s.y,s.w,3,'#c0c9c4');
      for(let x=Math.max(s.x,Math.floor(camera/42)*42);x<s.x+s.w && x<camera+W;x+=42){
        rect(x,s.y+12,2,25,base);rect(x+3,s.y+14,34,2,top);
      }
      continue;
    }
    if(level===14){
      rect(s.x,s.y,s.w,s.h,'#667782');rect(s.x,s.y,s.w,10,'#9aa7ad');rect(s.x,s.y,s.w,3,'#c7d1d2');
      for(let x=Math.max(s.x,Math.floor(camera/40)*40);x<s.x+s.w && x<camera+W;x+=40){
        rect(x,s.y+12,2,25,'#53636f');rect(x+5,s.y+20,25,2,'#82929a');
      }
      continue;
    }
    if(level===12){
      rect(s.x,s.y,s.w,s.h,'#bc794d');rect(s.x,s.y+8,s.w,8,'#dc9c62');
      rect(s.x,s.y,s.w,8,'#f3c985');rect(s.x,s.y,s.w,3,'#ffe0a2');
      for(let x=Math.max(s.x,Math.floor(camera/28)*28);x<s.x+s.w && x<camera+W;x+=28){
        oval(x+7,s.y+24,6,3,'#d7985d',.25);oval(x+19,s.y+39,4,3,'#a96543');
      }
      continue;
    }
    if(level===10){
      rect(s.x,s.y,s.w,s.h,'#677765');rect(s.x,s.y,s.w,5,'#9aa48a');
      for(let x=s.x+8;x<s.x+s.w;x+=19){
        const n=Math.floor(x/19);
        polygon([[x-5,s.y+19],[x+2,s.y+12],[x+9,s.y+20],[x+2,s.y+27]],['#89947e','#a38462','#53674f','#849699'][n%4]);
        rect(x,s.y+37,8,5,'#4e6155');
      }
      continue;
    }
    if(level===11){
      rect(s.x,s.y,s.w,s.h,'#46546a');rect(s.x,s.y,s.w,10,'#596779');
      rect(s.x,s.y,s.w,3,'#9ca8b1');
      for(let x=Math.max(s.x,Math.floor(camera/90)*90);x+42<s.x+s.w && x<camera+W;x+=90)
        rect(x+8,s.y+5,42,3,'#f1df99');
      continue;
    }
    rect(s.x,s.y,s.w,s.h,sand?'#c49a62':metal?'#78929d':toilet?'#b9d1da':mouth?'#a84f68':cage?'#b18453':underwater?'#315b79':stadium?'#52637a':'#80543f');
    rect(s.x,s.y+10,s.w,5,sand?'#d6ae74':metal?'#a4bac2':toilet?'#dce9ea':mouth?'#ce7181':cage?'#d6a86e':underwater?'#447e94':stadium?'#728298':'#a96e48');
    rect(s.x,s.y,s.w,10,sand?'#e5c28a':metal?'#b8cbd0':toilet?'#edf6f3':mouth?'#d77688':cage?'#dfb97d':underwater?'#31a6a4':stadium?'#318d54':'#3f9f70');
    rect(s.x,s.y,s.w,3,sand?'#f4d8a1':metal?'#e4f0ef':toilet?'#ffffff':mouth?'#efa0aa':cage?'#f2d394':underwater?'#72dfcb':stadium?'#8be28b':'#83d89a');
    ctx.fillStyle='#10233b22';ctx.fillRect(s.x,s.y+15,s.w,4);
    for(let x=Math.max(s.x+10,Math.floor(camera/32)*32);x<s.x+s.w-5 && x<camera+W;x+=32) {
      rect(x,s.y+22,8,4,metal?'#a9bfc4':toilet?'#d8e6e8':mouth?'#c86d80':cage?'#d5a36d':underwater?'#4b8fa1':stadium?'#8793a7':'#a87554');
      rect(x+12,s.y+36,5,4,metal?'#526e7b':toilet?'#9ebbc6':mouth?'#873c55':cage?'#8e653e':underwater?'#254760':stadium?'#394b64':'#694633');
      if(sand) oval(x+5,s.y+6,5,1.5,'#c6a575');
      if(!stadium && !cage && !mouth && !toilet && !metal && !sand && s.y<420) {
        oval(x+5,s.y+5,7,2,underwater?'#63cabc':'#65b97a');
        if(!underwater) {
          curve([x,s.y+3,x-1,s.y-2,x-3,s.y-4,x-4,s.y-6],'#62bb7c',1.5);
          curve([x,s.y+3,x+1,s.y-2,x+3,s.y-4,x+4,s.y-5],'#85d294',1.5);
        }
      }
    }
  }
  for(const s of world.stars) if(!s.taken && s.x>camera-20 && s.x<camera+W+20) {
    const r=12;
    starShape(s.x,s.y+Math.sin(clock*4+s.x)*2,r,'#b16d28');starShape(s.x,s.y-2+Math.sin(clock*4+s.x)*2,r-2,'#ffe16a');
  }
  if(world.special && !world.special.taken) {
    const s=world.special, y=s.y+Math.sin(clock*3)*4;
    const brown=s.kind==='poop';
    const halo=ctx.createRadialGradient(s.x,y,4,s.x,y,38);
    halo.addColorStop(0,brown?'#dbad7faa':'#ffffffaa');halo.addColorStop(1,'#ffffff00');
    circle(s.x,y,38,halo);
    starShape(s.x,y+2,21,brown?'#573923':'#647482');starShape(s.x,y,19,brown?'#b47a45':'#f8f8f5');
    starShape(s.x,y,11,brown?'#80502d':'#b4bcc4');
    ctx.fillStyle='#ffffff';ctx.font='bold 12px system-ui';ctx.textAlign='center';
    ctx.fillText(s.kind==='bandit'?'Bandido de Rua':s.kind==='apple'?'Maçã':brown?'Cócó':'Golfinho',s.x,y-29);
  }
  const flagY=level===10?rampY(world.flag):FLOOR;
  if(level===22){
    rect(world.flag-8,FLOOR-38,42,38,'#43566b');rect(world.flag-3,FLOOR-34,32,19,'#b74550');
    rect(world.flag+2,FLOOR-32,22,12,'#f27673');
  }else if(level===20){
    rect(world.flag-10,FLOOR-110,68,110,'#43566b');rect(world.flag-4,FLOOR-104,56,104,'#7995a6');
    rect(world.flag+38,FLOOR-52,8,5,'#e1c47b');
  }else if(level!==16){
    rect(world.flag,flagY-105,5,105,'#35445c');
    ctx.fillStyle='#ffbc4c';ctx.beginPath();ctx.moveTo(world.flag+5,flagY-104);ctx.lineTo(world.flag+57,flagY-88);ctx.lineTo(world.flag+5,flagY-72);ctx.fill();
  }
  if(level===16){
    rect(world.flag-10,FLOOR-95,54,95,'#405466');rect(world.flag-5,FLOOR-90,44,90,'#7894a4');
    rect(world.flag+26,FLOOR-49,7,5,'#e1c47b');
  }
  if(level!==5 && level!==8 && level!==10) for(const ball of world.balls) if(ball.x>camera-40 && ball.x<camera+W+40) {
    if(level===18) basketballArt(ball.x,ball.y,16);
    else if(level===7 || level===15) drawAnimal('rat',ball.x,FLOOR-36,Math.cos(clock*1.7+ball.phase)>0?1:-1,clock);
    else if(level===9) {ctx.save();ctx.translate(ball.x,FLOOR-36);crab(clock);ctx.restore();}
    else if(level===11){ctx.save();ctx.translate(ball.x,FLOOR-36);carArt(clock);ctx.restore();}
    else if(level===12){ctx.save();ctx.translate(ball.x,FLOOR-36);if(Math.cos(clock*1.7+ball.phase)<0)ctx.scale(-1,1);wormArt(clock);ctx.restore();}
    else if(level===14) officerArt(ball.x,FLOOR-36,1,clock);
    else if(level===16){ctx.save();ctx.translate(ball.x,FLOOR-25);ctx.scale(.65,.65);policeCar(0,0,clock);ctx.restore();}
    else if(level===17){ctx.save();ctx.translate(ball.x,FLOOR-59);ctx.scale(1.65,1.65);banditArt(clock);ctx.restore();}
    else if(level===22) cityPersonAt(ball.x,FLOOR-36,clock);
    else football(ball);
  }
  if(level===10) for(const o of trashObjects){
    ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.angle);rubbishArt(o.kind);ctx.restore();
  }
  if(level===5) for(const b of fallingBananas) {
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.angle);ctx.scale(.9,.9);
    ctx.translate(0,-14);bananaArt();ctx.restore();
  }
  if(level===21) chaseDestruction();
  const p=player, bob=p.ground && Math.abs(p.vx)>30 ? Math.sin(clock*20)*1.5 : 0;
  if(level===2 && state==='playing' && (keys.jump || p.vy<0)) {
    for(let i=0;i<4;i++){
      const age=(clock*1.6+i*.25)%1;
      ctx.strokeStyle='#c2f4ff99';ctx.lineWidth=1.5;ctx.beginPath();
      ctx.arc(p.x+p.w/2-p.face*(14+age*28),p.y+21-age*20,2+age*2,0,Math.PI*2);ctx.stroke();
    }
  }
  if(p.ground) oval(p.x+p.w/2,p.y+p.h+1,13,3,'#18243b44');
  if(invulnerable<=0 || Math.floor(invulnerable*12)%2===0)
    drawAnimal(animal,p.x+p.w/2,p.y+bob,p.face,clock);
  ctx.restore();
}
function cityPersonAt(x,y,t){ctx.save();ctx.translate(x,y);cityPersonArt(t);ctx.restore();}
const saveDialog=document.getElementById('save-dialog');
const nameForm=document.getElementById('name-form');
const saveList=document.getElementById('save-list');
const nameInput=document.getElementById('save-name');
const saveStatus=document.getElementById('save-status');
let menuView='new';
const saveKey='pets-hobby-saves-v1';
const checkpointKey='pets-hobby-checkpoints-v1';
const RABBIT_REVISION=2;
function migrateRabbitData(data){
  if(!data || data.rabbitRevision===RABBIT_REVISION) return data;
  const migrated={...data,rabbitRevision:RABBIT_REVISION};
  if(data.purchases?.pinkRabbit){
    migrated.purchases={...data.purchases,pinkRabbit:false};
    migrated.rabbitMissions=newRabbitMissions();
    if(data.animal==='pinkRabbit') migrated.animal='dog';
  }
  return migrated;
}
function migrateRabbitStorage(){
  try{
    const saves=readSaves();
    if(saves.some(s=>s.rabbitRevision!==RABBIT_REVISION)) localStorage.setItem(saveKey,JSON.stringify(saves.map(migrateRabbitData)));
    const checkpoints=readCheckpoints();let changed=false;
    for(const entries of Object.values(checkpoints)) for(const [n,data] of Object.entries(entries)){
      if(data.rabbitRevision!==RABBIT_REVISION){entries[n]=migrateRabbitData(data);changed=true;}
    }
    if(changed) writeCheckpoints(checkpoints);
  }catch{}
}
function readCheckpoints(){
  try{return JSON.parse(localStorage.getItem(checkpointKey)||'{}')||{};}catch{return {};}
}
function writeCheckpoints(data){try{localStorage.setItem(checkpointKey,JSON.stringify(data));}catch{}}
function recordCheckpoint(){
  if(!runId) return;
  const all=readCheckpoints();all[runId]??={};
  all[runId][level]=snapshot();writeCheckpoints(all);
}
function seedCheckpoints(){
  if(!runId) return;
  const all=readCheckpoints();
  if(all[runId] && Object.keys(all[runId]).length) return;
  const base=snapshot(),entries={};
  for(let n=0;n<=level;n++){
    const entry={...base,level:n,state:n===13?'dance':n===19?'hoops':'playing',
      player:{x:65,y:FLOOR-36,w:26,h:36,vx:0,vy:0,ground:false,face:1,coyote:0},
      camera:0,clock:0,stars:[],balls:[],special:null,fallingBananas:[],trashObjects:[],
      levelTime:0,bananaTimer:0,invulnerable:0,transitionTime:0,trashTimer:0,
      dance:{step:0,hits:0,misses:0,remaining:DANCE_SECONDS,feedback:0,direction:'right',last:'',policeTime:0},
      chase:n===21?{remaining:120,front:-240,lastSecond:120}:null,
      court:n===19?{x:250,y:FLOOR,vy:0,ground:true,face:1,time:0,shot:null,hits:0,misses:0,feedback:'',feedbackTime:0}:null};
    entries[n]=entry;
  }
  all[runId]=entries;writeCheckpoints(all);
}
const levelsDialog=document.getElementById('levels-dialog');
let resumeAfterLevels=false;
function showLevels(){
  const list=document.getElementById('levels-list');list.replaceChildren();
  const entries=runId?(readCheckpoints()[runId]||{}):{};
  for(let n=0;n<layouts.length;n++){
    const button=document.createElement('button');button.type='button';
    const title=n===15?'Nível 16 · Parte 1':n===16?'Nível 16 · Parte 2':'Nível '+(n>=17?n:n+1);
    button.textContent=title+' · '+levelNames[n];button.disabled=!entries[n] && n!==0;
    if(button.disabled) button.textContent+=' · Bloqueado';
    button.addEventListener('click',()=>selectLevel(n));list.append(button);
  }
  levelsDialog.showModal();
}
function selectLevel(n){
  const entry=runId?readCheckpoints()[runId]?.[n]:null;
  if(!entry && n!==0) return;
  resumeAfterLevels=false;levelsDialog.close();
  if(!entry){startNewRun('A minha aventura');return;}
  const current=snapshot(),unlocks={...entry.unlocks},owned={...entry.purchases};
  for(const [k,v] of Object.entries(current.unlocks||{})) if(v) unlocks[k]=true;
  for(const [k,v] of Object.entries(current.purchases||{})) if(v) owned[k]=true;
  const data={...entry,rabbitRevision:RABBIT_REVISION,id:runId,name:runName,unlocks,purchases:owned,rabbitMissions:{...rabbitMissions,cleanLevel:entry.player?.x<=70?n:null},
    score:Math.max(entry.score,current.score),spentStars:Math.max(entry.spentStars||0,current.spentStars||0),
    animal:current.animal};
  loadRun(data);
}
function readSaves() {
  const raw=localStorage.getItem(saveKey);
  if(!raw) return [];
  const data=JSON.parse(raw);
  if(!Array.isArray(data)) throw new Error('Dados inválidos');
  return data;
}
function newId(){return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);}
function updateRunLabel() {
  document.getElementById('current-game').textContent=runId?'A jogar · '+runName:'Sem partida';
  document.getElementById('save-game').disabled=!runId;
}
function openGameMenu(view) {
  menuResume=state==='playing' || state==='dance' || state==='hoops';
  if(menuResume) pause();
  if(!saveDialog.open) saveDialog.showModal();
  showMenu(view);
}
function showMenu(view) {
  menuView=view;saveStatus.textContent='';
  nameForm.hidden=view==='list';saveList.hidden=view!=='list';
  document.getElementById('save-title').textContent=view==='new'?'Novo jogo':view==='save'?'Guardar jogo':'Jogos salvos';
  if(view==='list'){renderSaves();return;}
  if(view==='save' && !runId){showMenu('list');saveStatus.textContent='Começa um jogo antes de guardar.';return;}
  nameInput.value=view==='save'?runName:'A minha aventura';
  document.getElementById('name-help').textContent=view==='new'
    ?'Começa no nível 1. Os animais futuros ficam bloqueados. Os jogos guardados mantêm-se.'
    :'Escolhe um nome para esta partida. Guardar novamente atualiza esta partida.';
  document.getElementById('confirm-name').textContent=view==='new'?'Começar jogo':'Guardar';
  nameInput.focus();nameInput.select();
}
function startNewRun(name) {
  runId=newId();runName=name;level=0;score=0;lives=3;
  dolphinUnlocked=hamsterUnlocked=bananaUnlocked=starUnlocked=poopUnlocked=ratUnlocked=shootingUnlocked=crabUnlocked=appleUnlocked=prisonerUnlocked=banditUnlocked=bloodUnlocked=false;animal='dog';chase=null;
  purchases={glasses:false,chicken:false,square:false,kiwi:false,book:false,basketball:false,basketPlayer:false,goldCoin:false,pillow:false,pinkRabbit:false,cityPerson:false};spentStars=0;court=null;rabbitMissions=newRabbitMissions();renderRabbitMissions();
  resetLevelExtras();build();clearKeys();refreshChoices();
  state='playing';ui.overlay.hidden=true;ui.pause.textContent='Pausa';hud();updateRunLabel();recordCheckpoint();
}
function snapshot() {
  return {
    version:1,rabbitRevision:RABBIT_REVISION,id:runId,name:runName,updated:Date.now(),level,score,lives,animal,spentStars,purchases:{...purchases},rabbitMissions:{...rabbitMissions},
    unlocks:{dolphin:dolphinUnlocked,hamster:hamsterUnlocked,banana:bananaUnlocked,star:starUnlocked,blood:bloodUnlocked,poop:poopUnlocked,rat:ratUnlocked,shooting:shootingUnlocked,crab:crabUnlocked,apple:appleUnlocked,prisoner:prisonerUnlocked,bandit:banditUnlocked},
    state:state==='paused'?pausedFrom:state,player:{...player},camera,clock,dance:{...dance},court:court?{...court,shot:court.shot?{...court.shot}:null}:null,chase:chase?{...chase}:null,
    stars:world.stars.map(s=>s.taken),balls:world.balls.map(b=>b.x),
    special:world.special?{...world.special}:null,
    fallingBananas:fallingBananas.map(b=>({...b})),levelTime,bananaTimer,invulnerable,swimCooldown,giantTime,digestTime,intestineTime,oceanTime,beachTime,
    transitionTime,trashTimer,trashObjects:trashObjects.map(o=>({...o})),
    overlay:{title:ui.message.textContent,hint:ui.hint.textContent,button:ui.start.textContent}
  };
}
function saveRun(name) {
  try {
    const saves=readSaves();
    runName=name;
    const data=snapshot(), index=saves.findIndex(s=>s.id===runId);
    if(index<0) saves.push(data); else saves[index]=data;
    localStorage.setItem(saveKey,JSON.stringify(saves));
    updateRunLabel();showMenu('list');saveStatus.textContent='Jogo guardado neste navegador.';
  } catch {saveStatus.textContent='Não foi possível guardar. Verifica o armazenamento do navegador.';}
}
function loadRun(data) {
  data=migrateRabbitData(data);
  if(!data || data.version!==1 || !Number.isInteger(data.level) || !layouts[data.level] ||
    !data.player || !Array.isArray(data.stars) || !['playing','next','route','merge','giant','digest','intestine','ocean','beach','bin','road','apple','lion','dance','danceLost','arrest','arena','courtArrival','hoops','courtLost','streetExit','chaseLost','helicopter','engine','engineStarting','over','won'].includes(data.state)) {
    saveStatus.textContent='Este jogo guardado não pode ser aberto.';return;
  }
  runId=data.id;runName=data.name;level=data.level;score=data.score;lives=data.lives;
  purchases={glasses:!!data.purchases?.glasses,chicken:!!data.purchases?.chicken,square:!!data.purchases?.square,kiwi:!!data.purchases?.kiwi,book:!!data.purchases?.book,basketball:!!data.purchases?.basketball,basketPlayer:!!data.purchases?.basketPlayer,goldCoin:!!data.purchases?.goldCoin,pillow:!!data.purchases?.pillow,pinkRabbit:!!data.purchases?.pinkRabbit};
  purchases.cityPerson=!!data.purchases?.cityPerson;
  rabbitMissions={...newRabbitMissions(),...data.rabbitMissions};
  spentStars=Number.isFinite(data.spentStars)?Math.max(0,Math.min(score,data.spentStars)):0;
  dolphinUnlocked=!!data.unlocks?.dolphin;hamsterUnlocked=!!data.unlocks?.hamster;
  bananaUnlocked=!!data.unlocks?.banana || level>5 ||
    (level===5 && ['intestine','next','won'].includes(data.state));
  starUnlocked=!!data.unlocks?.star || score>=100;
  bloodUnlocked=!!data.unlocks?.blood || score>=10000;
  poopUnlocked=!!data.unlocks?.poop;
  ratUnlocked=!!data.unlocks?.rat;
  shootingUnlocked=!!data.unlocks?.shooting || score>=1000;
  crabUnlocked=!!data.unlocks?.crab || level>9;
  appleUnlocked=!!data.unlocks?.apple;
  prisonerUnlocked=!!data.unlocks?.prisoner || level>13;
  banditUnlocked=!!data.unlocks?.bandit;
  animal=animals.includes(data.animal)?data.animal:'dog';
  if((animal==='dolphin'&&!dolphinUnlocked)||(animal==='hamster'&&!hamsterUnlocked)||(animal==='banana'&&!bananaUnlocked)||(animal==='star'&&!starUnlocked)||(animal==='bloodStar'&&!bloodUnlocked)||(animal==='poop'&&!poopUnlocked)||(animal==='rat'&&!ratUnlocked)||(animal==='shooting'&&!shootingUnlocked)||(animal==='crab'&&!crabUnlocked)||(animal==='apple'&&!appleUnlocked)||(animal==='prisoner'&&!prisonerUnlocked)||(animal==='bandit'&&!banditUnlocked)) animal='dog';
  if(Object.hasOwn(shopPrices,animal) && !ownsShop(animal)) animal='dog';
  build();player={...data.player};camera=data.camera;clock=data.clock;
  world.stars.forEach((s,i)=>s.taken=!!data.stars[i]);
  world.balls.forEach((b,i)=>{if(Number.isFinite(data.balls?.[i])) b.x=data.balls[i];});
  if(world.special && data.special) world.special={...data.special};
  fallingBananas=Array.isArray(data.fallingBananas)?data.fallingBananas.map(b=>({...b})):[];
  levelTime=data.levelTime||0;bananaTimer=data.bananaTimer||0;invulnerable=data.invulnerable||0;
  swimCooldown=data.swimCooldown||0;giantTime=data.giantTime||0;digestTime=data.digestTime||0;intestineTime=data.intestineTime||0;oceanTime=data.oceanTime||0;beachTime=data.beachTime||0;
  transitionTime=data.transitionTime||0;trashTimer=data.trashTimer||0;
  dance=data.dance?{...data.dance}:{step:0,hits:0,misses:0,remaining:DANCE_SECONDS,feedback:0,direction:'right',last:'',policeTime:0};
  dance.remaining=Math.max(0,Math.min(DANCE_SECONDS,dance.remaining));
  court=data.court?{...data.court,shot:data.court.shot?{...data.court.shot}:null}:null;
  chase=data.chase?{...data.chase}:null;
  trashObjects=Array.isArray(data.trashObjects)?data.trashObjects.map(o=>({...o})):[];
  state=data.state;clearKeys();updateRabbitMissions();refreshChoices();hud();updateRunLabel();
  if(level===22 && (state==='engine' || state==='engineStarting' || (state==='won' && data.overlay?.title==='Motor ligado!'))){
    state='playing';resetPlayer();enterRabbitLevel();
  }
  if(state==='won' && level===5){state='intestine';intestineTime=0;}
  if(state==='won' && level===6){state='next';overlay('Nível concluído!','Entra no cano.','Entrar no nível 8');}
  if(state==='won' && level===8){state='beach';beachTime=0;}
  if(state==='won' && level===9){
    crabUnlocked=true;animal='crab';lives=Math.max(3,lives);state='bin';transitionTime=0;refreshChoices();hud();
  }
  if(state==='won' && level===11){state='apple';transitionTime=0;}
  if(state==='won' && level===12){state='lion';transitionTime=0;}
  if(state==='won' && level===13){state='arrest';transitionTime=0;}
  if(state==='won' && level===17){state='arena';transitionTime=0;}
  if(state==='won' && level===19){state='next';data={...data,overlay:{title:'Vitória no basquetebol!',hint:'Segue para a saída do estádio.',button:'Entrar no nível 20'}};}
  if(state==='won' && level===21){state='helicopter';transitionTime=0;}
  if(level===21 && !chase) chase={remaining:120,front:-240,lastSecond:120};
  if(state==='route' || (state==='won' && level===14)){showRoute();}
  else if(state==='next'||state==='over'||state==='won'||state==='danceLost') {
    const o=data.overlay||{};overlay(o.title||'Partida',o.hint||'',o.button||'Continuar');
  } else ui.overlay.hidden=true;
  ui.pause.textContent='Pausa';menuResume=false;syncDanceUI();saveDialog.close();seedCheckpoints();return true;
}
function confirmRestart(data) {
  nameForm.hidden=true;saveList.hidden=false;saveList.replaceChildren();saveStatus.textContent='';
  document.getElementById('save-title').textContent='Reiniciar jogo';
  const text=document.createElement('p');
  text.textContent='Reiniciar "'+data.name+'" no nível 1? Manténs as personagens e as estrelas disponíveis. O progresso guardado desta partida será substituído.';
  const confirm=document.createElement('button');confirm.type='button';confirm.textContent='Confirmar reinício';
  confirm.addEventListener('click',()=>{
    if(!loadRun(data)) return;
    level=0;lives=3;clock=0;resetLevelExtras();build();clearKeys();
    state='playing';enterRabbitLevel();ui.overlay.hidden=true;hud();refreshChoices();
    const checkpoints=readCheckpoints();delete checkpoints[runId];writeCheckpoints(checkpoints);recordCheckpoint();
    try {
      const saves=readSaves(), index=saves.findIndex(s=>s.id===runId);
      if(index<0) throw new Error('Partida inexistente');
      saves[index]=snapshot();localStorage.setItem(saveKey,JSON.stringify(saves));
      notify('Jogo reiniciado. Os animais e as estrelas foram mantidos.');
    } catch {notify('Jogo reiniciado. Guarda novamente para atualizar a partida.');}
  });
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancelar';
  cancel.addEventListener('click',()=>showMenu('list'));
  saveList.append(text,confirm,cancel);
}
function renderSaves() {
  saveList.replaceChildren();
  let saves;
  try{saves=readSaves();}catch{saveStatus.textContent='Não foi possível ler os jogos guardados.';return;}
  if(!saves.length){const p=document.createElement('p');p.textContent='Ainda não tens jogos guardados.';saveList.append(p);return;}
  for(const data of saves.slice().sort((a,b)=>b.updated-a.updated)) {
    const row=document.createElement('div');row.className='save-row';
    const info=document.createElement('div'), title=document.createElement('strong'), detail=document.createElement('small');
    title.textContent=data.name;detail.textContent='Nível '+(data.level>=17?data.level:data.level===15||data.level===16?16:data.level+1)+' · '+new Date(data.updated).toLocaleString('pt-PT');
    info.append(title,detail);
    const actions=document.createElement('div');actions.className='save-actions';
    const button=document.createElement('button');button.textContent='Continuar';button.type='button';
    button.addEventListener('click',()=>loadRun(data));
    const restart=document.createElement('button');restart.textContent='Reiniciar';restart.type='button';
    restart.addEventListener('click',()=>confirmRestart(data));
    actions.append(button,restart);row.append(info,actions);saveList.append(row);
  }
}
document.getElementById('new-game').addEventListener('click',()=>openGameMenu('new'));
document.getElementById('save-game').addEventListener('click',()=>openGameMenu('save'));
document.getElementById('saved-games').addEventListener('click',()=>openGameMenu('list'));
document.getElementById('close-save').addEventListener('click',()=>saveDialog.close());
document.querySelectorAll('[data-menu]').forEach(b=>b.addEventListener('click',()=>showMenu(b.dataset.menu)));
nameForm.addEventListener('submit',e=>{
  e.preventDefault();const name=nameInput.value.trim();if(!name){nameInput.focus();return;}
  if(menuView==='new'){menuResume=false;startNewRun(name);saveDialog.close();}
  else if(menuView==='save') saveRun(name);
});
saveDialog.addEventListener('close',()=>{
  if(menuResume && state==='paused') begin();
  menuResume=false;
});
const closet=document.getElementById('closet');
const choices=[...document.querySelectorAll('[data-animal]')];
function refreshChoices() {
  for(const button of choices) {
    const kind=button.dataset.animal;
    button.setAttribute('aria-pressed',String(kind===animal));
    if(kind==='dolphin') {
      button.disabled=!dolphinUnlocked;
      button.querySelector('span').textContent=dolphinUnlocked?'Golfinho':'Golfinho · bloqueado';
      button.title=dolphinUnlocked?'Golfinho':'Encontra a estrela especial no nível 3';
    }
    if(kind==='hamster') {
      button.disabled=!hamsterUnlocked;
      button.querySelector('span').textContent=hamsterUnlocked?'Hamster':'Hamster · bloqueado';
      button.title=hamsterUnlocked?'Hamster':'Termina o nível 4';
    }
    if(kind==='banana') {
      button.disabled=!bananaUnlocked;
      button.querySelector('span').textContent=bananaUnlocked?'Banana':'Banana · bloqueada';
      button.title=bananaUnlocked?'Banana':'Termina o nível 6';
    }
    if(kind==='star') {
      button.disabled=!starUnlocked;
      button.querySelector('span').textContent=starUnlocked?'Estrela':'Estrela · 100 estrelas';
      button.title=starUnlocked?'Estrela':'Recolhe 100 estrelas';
    }
    if(kind==='bloodStar'){
      button.disabled=!bloodUnlocked;
      button.querySelector('span').textContent=bloodUnlocked?'Estrela de Sangue':'Estrela de Sangue · 10000 estrelas';
      button.title=bloodUnlocked?'Estrela de Sangue':'Recolhe 10000 estrelas';
    }
    if(kind==='poop') {
      button.disabled=!poopUnlocked;
      button.querySelector('span').textContent=poopUnlocked?'Cócó':'Cócó · estrela castanha';
      button.title=poopUnlocked?'Cócó':'Encontra a estrela castanha no nível 7';
    }
    if(kind==='rat') {
      button.disabled=!ratUnlocked;
      button.querySelector('span').textContent=ratUnlocked?'Rato':'Rato · nível 8';
      button.title=ratUnlocked?'Rato':'Encontra um rato ou termina o nível 8';
    }
    if(kind==='crab'){
      button.disabled=!crabUnlocked;
      button.querySelector('span').textContent=crabUnlocked?'Caranguejo':'Caranguejo · nível 10';
      button.title=crabUnlocked?'Caranguejo':'Termina o nível 10';
    }
    if(kind==='apple'){
      button.disabled=!appleUnlocked;
      button.querySelector('span').textContent=appleUnlocked?'Maçã':'Maçã · estrela do nível 13';
      button.title=appleUnlocked?'Maçã':'Apanha a estrela especial no nível 13';
    }
    if(kind==='prisoner'){
      button.disabled=!prisonerUnlocked;
      button.querySelector('span').textContent=prisonerUnlocked?'Prisioneiro 0936':'Prisioneiro 0936 · nível 15';
      button.title=prisonerUnlocked?'Prisioneiro 0936':'Vence o duelo de dança';
    }
    if(kind==='bandit'){
      button.disabled=!banditUnlocked;
      button.querySelector('span').textContent=banditUnlocked?'Bandido de Rua':'Bandido de Rua · nível 17';
      button.title=banditUnlocked?'Bandido de Rua':'Apanha a estrela do nível 17';
    }
    if(kind==='shooting') {
      button.disabled=!shootingUnlocked;
      button.querySelector('span').textContent=shootingUnlocked?'Estrela cadente':'Estrela cadente · 1000';
      button.title=shootingUnlocked?'Estrela cadente':'Recolhe 1000 estrelas';
    }
    if(Object.hasOwn(shopPrices,kind)) {
      const owned=ownsShop(kind),gift=giftEvent.keys.includes(kind);
      button.disabled=!owned;
      button.querySelector('span').textContent=shopNames[kind]+(owned?'':gift && giftEvent.houseOpen()?' · Presentes':' · Loja');
      button.title=owned?shopNames[kind]:gift && giftEvent.houseOpen()?'Casa dos Presentes':'Compra na Loja';
    }
    const preview=button.querySelector('canvas'), original=ctx;
    ctx=preview.getContext('2d');
    ctx.clearRect(0,0,preview.width,preview.height);
    ctx.save();ctx.translate(58,kind==='pinkRabbit'?28:12);ctx.scale(kind==='pinkRabbit'?1.45:1.7,kind==='pinkRabbit'?1.45:1.7);
    drawAnimal(kind,0,0,1,0);ctx.restore();ctx=original;
  }
}
document.getElementById('wardrobe').addEventListener('click',()=>{
  resumeAfterCloset=state==='playing' || state==='dance' || state==='hoops';
  if(resumeAfterCloset) pause();
  closet.showModal();refreshChoices();
});
document.getElementById('close-closet').addEventListener('click',()=>closet.close());
closet.addEventListener('close',()=>{
  if(resumeAfterCloset && state==='paused') begin();
  resumeAfterCloset=false;
});
for(const button of choices) button.addEventListener('click',()=>{
  if(button.disabled) return;
  animal=button.dataset.animal;
  refreshChoices();closet.close();
});
const shopDialog=document.getElementById('shop-dialog');
const shopButtons=[...document.querySelectorAll('[data-shop]')];
function refreshShop() {
  document.getElementById('shop-balance').textContent='Disponíveis: '+balance()+' estrelas · Total recolhido: '+score;
  for(const button of shopButtons) {
    const kind=button.dataset.shop, owned=ownsShop(kind);
    button.hidden=giftEvent.keys.includes(kind) && giftEvent.houseOpen();
    button.disabled=!runId || (!owned && balance()<shopPrices[kind]);
    button.querySelector('small').textContent=owned?'Selecionar':balance()<shopPrices[kind]?'Faltam '+(shopPrices[kind]-balance()):'Comprar';
    if(kind==='pinkRabbit' && !owned){button.disabled=!runId || rabbitMissions.accepted;button.querySelector('small').textContent=rabbitMissions.accepted?'Missões em curso':'Aceitar missões';}
    const preview=button.querySelector('canvas'), original=ctx;
    ctx=preview.getContext('2d');ctx.clearRect(0,0,preview.width,preview.height);
    ctx.save();ctx.translate(58,kind==='pinkRabbit'?28:12);ctx.scale(kind==='pinkRabbit'?1.45:1.7,kind==='pinkRabbit'?1.45:1.7);
    drawAnimal(kind,0,0,1,0);ctx.restore();ctx=original;
  }
}
document.getElementById('shop').addEventListener('click',()=>{
  resumeAfterShop=state==='playing' || state==='dance' || state==='hoops';
  if(resumeAfterShop) pause();
  document.getElementById('shop-status').textContent='';
  refreshShop();shopDialog.showModal();
});
document.getElementById('close-shop').addEventListener('click',()=>shopDialog.close());
shopDialog.addEventListener('close',()=>{
  if(resumeAfterShop && state==='paused') begin();
  resumeAfterShop=false;
});
for(const button of shopButtons) button.addEventListener('click',()=>{
  const kind=button.dataset.shop;
  if(!runId || !Object.hasOwn(shopPrices,kind)) return;
  if(ownsShop(kind)) {
    animal=kind;refreshChoices();shopDialog.close();return;
  }
  if(kind==='pinkRabbit'){
    if(rabbitMissions.accepted) return;
    rabbitMissions={...newRabbitMissions(),accepted:true,level20:!!readCheckpoints()[runId]?.[20]};
    if(state==='paused' && pausedFrom==='playing' && player.x<=70) rabbitMissions.cleanLevel=level;
    updateRabbitMissions();refreshShop();
    document.getElementById('shop-status').textContent='Missões aceites! O progresso aparece no ecrã do jogo.';return;
  }
  if(giftEvent.keys.includes(kind) && giftEvent.houseOpen()) return;
  if(balance()<shopPrices[kind]) return;
  if(giftEvent.keys.includes(kind)){
    if(!giftEvent.buy(kind)) return;
  }else purchases[kind]=true;
  spentStars+=shopPrices[kind];
  refreshChoices();hud();refreshShop();
  document.getElementById('shop-status').textContent=shopNames[kind]+' comprado! Carrega em Selecionar para jogar com a personagem.';
});
const giftDialog=document.getElementById('gift-dialog');
const giftHouseButton=document.getElementById('gift-house');
const giftItems=document.getElementById('gift-items');
let resumeAfterGifts=false, houseWasOpen=giftEvent.houseOpen();
const giftRows=giftEvent.keys.map((_,index)=>{
  const button=document.createElement('button');button.type='button';button.className='choice gift-item';
  const preview=document.createElement('canvas');preview.width=120;preview.height=90;preview.setAttribute('aria-hidden','true');
  const label=document.createElement('span'),action=document.createElement('small');
  button.append(preview,label,action);giftItems.append(button);
  button.addEventListener('click',()=>{
    const kind=giftEvent.open(index);
    if(!kind) return;
    gameAudio.star();refreshChoices();refreshShop();renderGiftHouse();
    document.getElementById('gift-status').textContent=giftEvent.names[kind]+' já está disponível no Vestuário!';
  });
  return {index,button,preview,label,action};
});
function renderGiftHouse(){
  const remaining=giftEvent.remaining(),allOwned=giftEvent.keys.every(k=>giftEvent.owns(k));
  const seconds=Math.ceil(remaining/1000);
  document.getElementById('gift-countdown').textContent=allOwned?'Já abriste os 7 presentes.'
    :seconds>0?'Próximo presente em '+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
    :'Podes abrir um presente agora.';
  for(const row of giftRows){
    const {index,button,preview,label,action}=row,kind=giftEvent.order()[index],owned=giftEvent.owns(kind);
    button.disabled=owned || remaining>0 || !giftEvent.houseOpen();
    label.textContent='Presente '+(index+1)+(owned?' · '+giftEvent.names[kind]:'');
    action.textContent=owned?'Resgatado':'Abrir';
    const original=ctx;ctx=preview.getContext('2d');ctx.clearRect(0,0,120,90);
    ctx.save();ctx.translate(60,12);
    if(owned){ctx.scale(1.7,1.7);drawAnimal(kind,0,0,1,0);}
    else {
      rect(-27,22,54,43,['#c44450','#37957d','#496fbc'][index%3]);
      rect(-30,16,60,12,['#e65b65','#4bb498','#6287d5'][index%3]);
      rect(-5,16,10,49,'#f1c96b');oval(-10,11,11,6,'#f1c96b',.4);oval(10,11,11,6,'#f1c96b',-.4);
    }
    ctx.restore();ctx=original;
  }
}
giftHouseButton.addEventListener('click',()=>{
  if(!giftEvent.houseOpen()) return;
  resumeAfterGifts=state==='playing' || state==='dance' || state==='hoops';
  if(resumeAfterGifts) pause();
  document.getElementById('gift-status').textContent='';renderGiftHouse();giftDialog.showModal();
});
document.getElementById('close-gifts').addEventListener('click',()=>giftDialog.close());
giftDialog.addEventListener('close',()=>{
  if(resumeAfterGifts && state==='paused') begin();
  resumeAfterGifts=false;
});
function syncGiftAvailability(){
  const open=giftEvent.houseOpen();
  giftHouseButton.hidden=!open;
  if(open!==houseWasOpen){
    houseWasOpen=open;refreshChoices();refreshShop();
    if(!open && giftDialog.open) giftDialog.close();
  }
  if(giftDialog.open) renderGiftHouse();
}
window.addEventListener('storage',()=>{
  refreshChoices();refreshShop();if(giftDialog.open) renderGiftHouse();
});
syncGiftAvailability();setInterval(syncGiftAvailability,1000);
document.getElementById('levels').addEventListener('click',()=>{
  resumeAfterLevels=state==='playing' || state==='dance' || state==='hoops';
  if(resumeAfterLevels) pause();
  showLevels();
});
document.getElementById('close-levels').addEventListener('click',()=>levelsDialog.close());
levelsDialog.addEventListener('close',()=>{
  if(resumeAfterLevels && state==='paused') begin();
  resumeAfterLevels=false;
});
document.querySelectorAll('[data-dance]').forEach(button=>button.addEventListener('click',()=>answerDance(button.dataset.dance)));
document.querySelectorAll('[data-route]').forEach(button=>button.addEventListener('click',()=>chooseRoute(Number(button.dataset.route))));
document.getElementById('court-shoot').addEventListener('click',shootCourt);
document.getElementById('city-finish').addEventListener('click',finishCityLevel);
migrateRabbitStorage();renderRabbitMissions();refreshChoices();build();hud();updateRunLabel();syncDanceUI();
let last=0,acc=0;
function frame(t) {
  if(!last) last=t;
  const elapsed=Math.min(.05,(t-last)/1000);last=t;clock+=elapsed;
  gameAudio.setActive(['playing','dance','hoops','giant','digest','intestine','ocean','beach','bin','road','apple','lion','arrest','merge','arena','courtArrival','streetExit'].includes(state) && !saveDialog.open);
  document.getElementById('court-shoot').hidden=state!=='hoops';
  document.getElementById('city-finish').hidden=state!=='playing' || !nearCityButton();
  if(state==='helicopter' && !saveDialog.open){
    transitionTime+=elapsed;
    if(transitionTime>=4){state='next';overlay('Nível 22 · Cidade','O helicóptero aterrou na cidade. Evita as pessoas e chega ao botão final.','Entrar na cidade');}
  }
  if(state==='streetExit' && !saveDialog.open){
    transitionTime+=elapsed;
    if(transitionTime>=3.5){
      state='next';overlay('Nível 21 · Rua','Tens 2 minutos para chegar ao fim. A multidão aproxima-se por trás!','Correr para a rua');
    }
  }
  if((state==='arena' || state==='courtArrival') && !saveDialog.open){
    transitionTime+=elapsed;
    if(transitionTime>=4){
      const courtNext=state==='courtArrival';state='next';
      if(courtNext) overlay('Nível 19 · Campo de basquetebol','Salta com ↑ e atira com Espaço. Marca 10 cestos antes de falhares 10.','Jogar basquetebol');
      else overlay('Nível 18 · Estádio de basquetebol','Evita as bolas no estádio coberto.','Entrar no estádio');
    }
  }
  if(state==='merge' && !document.getElementById('save-dialog').open){
    transitionTime+=elapsed;
    if(transitionTime>=2.8){
      state='next';overlay('Nível 17 · Passeio','Os caminhos voltam a juntar-se no passeio. Apanha a estrela do Bandido de Rua.','Ir para o passeio');
    }
  }
  if(state==='dance') tickDance(elapsed);
  if(state==='arrest' && !document.getElementById('save-dialog').open){
    transitionTime+=elapsed;
    if(transitionTime>=6.5){
      prisonerUnlocked=true;animal='prisoner';refreshChoices();state='next';
      overlay('Prisioneiro 0936 desbloqueada!','A polícia levou-vos para celas diferentes. Explora a prisão e evita os polícias.','Entrar no nível 15');
    }
  }
  if(state==='lion' && !document.getElementById('save-dialog').open){
    transitionTime+=elapsed;
    if(transitionTime>=3.5){
      state='next';overlay('Nível 14 · Duelo de dança','Segue as setas. Acerta 11 passos para vencer o leão.','Dançar');
    }
  }
  if((state==='bin' || state==='road' || state==='apple') && !document.getElementById('save-dialog').open){
    transitionTime+=elapsed;
    if(transitionTime>=4.5){
      const toRoad=state==='road',toApple=state==='apple';state='next';
      if(toApple) overlay('Nível 13 · Dentro da maçã','Evita as minhocas e apanha a estrela da maçã.','Entrar na maçã');
      else if(toRoad) overlay('Nível 12 · Estrada','Desvia-te dos carros.','Entrar na estrada');
      else overlay('Nível 11 · Colina de lixo','Sobe a rampa e evita o lixo que rola.','Subir a colina');
    }
  }
  if(state==='giant' && !document.getElementById('save-dialog').open) {
    giantTime+=elapsed;
    if(giantTime>=3.2) {
      state='next';
      overlay('Hamster desbloqueado!','O gigante levou-te ao nível 5.','Entrar no nível 5');
    }
  }
  if(state==='digest' && !document.getElementById('save-dialog').open) {
    digestTime+=elapsed;
    if(digestTime>=4.5) {
      state='next';overlay('Nível 6 · Estômago','Evita as bananas que caem.','Entrar no nível 6');
    }
  }
  if(state==='intestine' && !document.getElementById('save-dialog').open) {
    intestineTime+=elapsed;
    if(intestineTime>=6) {
      state='next';overlay('Nível 7 · Sanita','Encontra a estrela castanha para desbloquear uma personagem.','Entrar no nível 7');
    }
  }
  if(state==='ocean' && !document.getElementById('save-dialog').open) {
    oceanTime+=elapsed;
    if(oceanTime>=4.5) {
      state='next';overlay('Nível 9 · Lata no oceano','O metal é escorregadio. Abranda antes das bordas.','Entrar na lata');
    }
  }
  if(state==='beach' && !document.getElementById('save-dialog').open) {
    beachTime+=elapsed;
    if(beachTime>=5.5) {
      state='next';overlay('Nível 10 · Praia','Evita os caranguejos.','Entrar na praia');
    }
  }
  if(state==='playing' || state==='hoops'){
    acc+=elapsed;while(acc>=STEP && (state==='playing' || state==='hoops')){
      if(state==='hoops') updateCourt(STEP);else update(STEP);acc-=STEP;
    }
  }
  else acc=0;
  draw();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
