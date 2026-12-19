'use strict';
const canvas = document.getElementById('screen');
let ctx = canvas.getContext('2d');
const ui = Object.fromEntries(['level','score','lives','overlay','message','hint','start','pause'].map(id => [id,document.getElementById(id)]));
const W = 960, H = 480, FLOOR = 410, STEP = 1/120;
const keys = {left:false,right:false,jump:false};
let state = 'ready', level = 0, score = 0, lives = 3, world, player, camera = 0, jumpQueued = false, clock = 0;
const animals = ['dog','cat','bird','dolphin'];
let animal = 'dog', swimCooldown = 0, resumeAfterCloset = false;
let dolphinUnlocked = false, noticeTimer;
try {dolphinUnlocked=localStorage.getItem('pets-hobby-dolphin')==='yes';} catch {}
try {const saved=localStorage.getItem('sky-hop-animal');if(animals.includes(saved)) animal=saved;} catch {}
if(animal==='dolphin' && !dolphinUnlocked) animal='dog';
const levelNames = ['Terra','Estádio','Fundo do mar'];
const layouts = [
  {width:3400,gaps:[[690,805],[1480,1600],[2350,2470]], ledges:[[340,325,145],[520,270,120],[910,315,155],[1150,265,150],[1340,330,105],[1710,320,150],[1950,265,150],[2180,320,125],[2580,320,160],[2820,270,150],[3060,325,130]]},
  {width:3900,gaps:[[580,700],[1210,1350],[1980,2120],[2780,2920],[3350,3480]], ledges:[[300,320,130],[460,265,100],[790,325,145],[1010,270,150],[1390,320,155],[1650,265,145],[1840,325,100],[2220,320,160],[2470,260,150],[2650,325,100],[3000,320,150],[3170,270,120],[3560,320,150]]},
  {width:4300,gaps:[[620,755],[1300,1450],[2100,2250],[2820,2970],[3520,3670]], ledges:[[260,325,130],[450,270,140],[820,325,140],[1040,270,140],[1180,340,90],[1510,320,140],[1740,260,150],[1950,325,110],[2300,320,150],[2520,260,140],[2700,325,90],[3030,320,145],[3250,265,140],[3390,335,100],[3730,320,145],[3970,270,140]]}
];
function build() {
  const l = layouts[level];
  const solids = [];
  let x = 0;
  for (const [a,b] of l.gaps) {solids.push({x,y:FLOOR,w:a-x,h:100}); x=b;}
  solids.push({x,y:FLOOR,w:l.width-x,h:100});
  for (const [px,y,w] of l.ledges) solids.push({x:px,y,w,h:20});
  const stars = [];
  for (const [px,y,w] of l.ledges) for (let i=0;i<3;i++) stars.push({x:px+22+i*(w-44)/2,y:y-25,taken:false});
  for (let px=90;px<l.width-110;px+=105) {
    if (!l.gaps.some(([a,b])=>px>a-35 && px<b+35)) stars.push({x:px,y:FLOOR-30,taken:false});
  }
  const balls = [];
  for (let bx=420; bx<l.width-160; bx+=340) {
    if (!l.gaps.some(([a,b])=>bx>a-85 && bx<b+85))
      balls.push({x:bx,home:bx,y:FLOOR-16,range:32,phase:bx*.01});
  }
  const special=level===2 && !dolphinUnlocked ? {x:1810,y:220,taken:false} : null;
  world = {width:l.width,solids,stars,balls,special,flag:l.width-95};
  resetPlayer();
}
function resetPlayer() {
  player={x:65,y:FLOOR-36,w:26,h:36,vx:0,vy:0,ground:false,face:1,coyote:0};
  camera=0; jumpQueued=false;swimCooldown=0;
}
function hud() {ui.level.textContent='Nível '+(level+1)+' · '+levelNames[level];ui.score.textContent='★ '+score;ui.lives.textContent='Vidas '+lives;}
function notify(message) {
  const notice=document.getElementById('notice');
  notice.textContent=message;notice.classList.add('visible');
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.classList.remove('visible'),4500);
}
function unlockDolphin() {
  dolphinUnlocked=true;animal='dolphin';
  try {localStorage.setItem('pets-hobby-dolphin','yes');localStorage.setItem('sky-hop-animal',animal);} catch {}
  refreshChoices();notify('Golfinho desbloqueado! Já podes jogar com ele.');
}
function overlay(title,hint,button) {
  ui.message.textContent=title;ui.hint.textContent=hint;ui.start.textContent=button;ui.overlay.hidden=false;
}
function begin() {
  if (state==='over' || state==='won' || state==='ready') {level=0;score=0;lives=3;build();}
  else if (state==='next') {level++;build();}
  state='playing';ui.overlay.hidden=true;ui.pause.textContent='Pausa';hud();
}
function pause() {
  if (state==='playing') {state='paused';clearKeys();overlay('Em pausa','Continua quando quiseres.','Continuar');ui.pause.textContent='Continuar';}
  else if (state==='paused') begin();
}
function clearKeys(){keys.left=keys.right=keys.jump=false;jumpQueued=false;}
function setKey(key,down) {
  if (key==='jump' && down && !keys.jump) jumpQueued=true;
  keys[key]=down;
}
const map = {ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',KeyW:'jump',ArrowUp:'jump'};
window.addEventListener('keydown',e=>{
  if(document.getElementById('closet').open) return;
  if (map[e.code]) {if(state==='playing'){e.preventDefault();setKey(map[e.code],true);}}
  if (e.code==='KeyP' && !e.repeat) pause();
});
window.addEventListener('keyup',e=>{if(map[e.code]) setKey(map[e.code],false);});
window.addEventListener('blur',()=>{clearKeys();if(state==='playing') pause();});
document.querySelectorAll('[data-key]').forEach(btn=>{
  btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);if(state==='playing') setKey(btn.dataset.key,true);});
  for (const event of ['pointerup','pointercancel','lostpointercapture']) btn.addEventListener(event,()=>setKey(btn.dataset.key,false));
});
ui.start.addEventListener('click',begin);ui.pause.addEventListener('click',pause);
function update(dt) {
  const p=player;
  const dir=Number(keys.right)-Number(keys.left);
  if(dir) p.face=dir;
  const target=dir*285, accel=(dir?1800:2200)*dt;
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
  for(const star of world.stars) if(!star.taken && Math.abs(p.x+p.w/2-star.x)<23 && Math.abs(p.y+p.h/2-star.y)<29) {star.taken=true;score++;hud();}
  const special=world.special;
  if(special && !special.taken && Math.abs(p.x+p.w/2-special.x)<32 && Math.abs(p.y+p.h/2-special.y)<34) {
    special.taken=true;unlockDolphin();
  }
  for(const ball of world.balls) {
    ball.x=ball.home+Math.sin(clock*1.7+ball.phase)*ball.range;
    if(Math.abs(p.x+p.w/2-ball.x)<23 && p.y<ball.y+14 && p.y+p.h>ball.y-14) {
      lives--;hud();clearKeys();
      if(lives<=0){state='over';overlay('Fim do jogo','Recomeça a aventura.','Jogar outra vez');}
      else resetPlayer();
      return;
    }
  }
  if(p.y>H+90) {
    lives--;hud();clearKeys();
    if(lives<=0){state='over';overlay('Fim do jogo','Recomeça a aventura.','Jogar outra vez');}
    else resetPlayer();
  } else if(p.x+p.w>=world.flag) {
    clearKeys();
    if(level===layouts.length-1){state='won';overlay('Conseguiste!','Estrelas recolhidas: '+score,'Jogar outra vez');}
    else {state='next';overlay('Nível concluído!','Estrelas recolhidas: '+score,'Próximo nível');}
  }
  const goal=Math.max(0,Math.min(world.width-W,p.x-300));
  camera+=(goal-camera)*Math.min(1,dt*9);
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
function backdrop() {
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
function drawAnimal(kind,x,y,face,t) {
  ctx.save();ctx.translate(x,y);ctx.scale(face,1);
  const step=Math.sin(t*12)*1.5;
  if(kind==='dog') {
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
  }
  ctx.restore();
}
function draw() {
  backdrop();
  ctx.save();ctx.translate(-Math.round(camera),0);
  for(const s of world.solids) {
    if(s.x+s.w<camera || s.x>camera+W) continue;
    const underwater=level===2, stadium=level===1;
    rect(s.x,s.y,s.w,s.h,underwater?'#315b79':stadium?'#52637a':'#80543f');
    rect(s.x,s.y+10,s.w,5,underwater?'#447e94':stadium?'#728298':'#a96e48');
    rect(s.x,s.y,s.w,10,underwater?'#31a6a4':stadium?'#318d54':'#3f9f70');
    rect(s.x,s.y,s.w,3,underwater?'#72dfcb':stadium?'#8be28b':'#83d89a');
    ctx.fillStyle='#10233b22';ctx.fillRect(s.x,s.y+15,s.w,4);
    for(let x=Math.max(s.x+10,Math.floor(camera/32)*32);x<s.x+s.w-5 && x<camera+W;x+=32) {
      rect(x,s.y+22,8,4,underwater?'#4b8fa1':stadium?'#8793a7':'#a87554');
      rect(x+12,s.y+36,5,4,underwater?'#254760':stadium?'#394b64':'#694633');
      if(!stadium && s.y<420) {
        oval(x+5,s.y+5,7,2,underwater?'#63cabc':'#65b97a');
        if(!underwater) {
          curve([x,s.y+3,x-1,s.y-2,x-3,s.y-4,x-4,s.y-6],'#62bb7c',1.5);
          curve([x,s.y+3,x+1,s.y-2,x+3,s.y-4,x+4,s.y-5],'#85d294',1.5);
        }
      }
    }
  }
  for(const s of world.stars) if(!s.taken && s.x>camera-20 && s.x<camera+W+20) {
    starShape(s.x,s.y+Math.sin(clock*4+s.x)*2,12,'#b16d28');starShape(s.x,s.y-2+Math.sin(clock*4+s.x)*2,10,'#ffe16a');
  }
  if(world.special && !world.special.taken) {
    const s=world.special, y=s.y+Math.sin(clock*3)*4;
    const halo=ctx.createRadialGradient(s.x,y,4,s.x,y,38);
    halo.addColorStop(0,'#ffffffaa');halo.addColorStop(1,'#ffffff00');
    circle(s.x,y,38,halo);
    starShape(s.x,y+2,21,'#647482');starShape(s.x,y,19,'#f8f8f5');
    starShape(s.x,y,11,'#b4bcc4');
    ctx.fillStyle='#ffffff';ctx.font='bold 12px system-ui';ctx.textAlign='center';
    ctx.fillText('Golfinho',s.x,y-29);
  }
  rect(world.flag,FLOOR-105,5,105,'#35445c');
  ctx.fillStyle='#ffbc4c';ctx.beginPath();ctx.moveTo(world.flag+5,FLOOR-104);ctx.lineTo(world.flag+57,FLOOR-88);ctx.lineTo(world.flag+5,FLOOR-72);ctx.fill();
  for(const ball of world.balls) if(ball.x>camera-20 && ball.x<camera+W+20) football(ball);
  const p=player, bob=p.ground && Math.abs(p.vx)>30 ? Math.sin(clock*20)*1.5 : 0;
  if(level===2 && state==='playing' && (keys.jump || p.vy<0)) {
    for(let i=0;i<4;i++){
      const age=(clock*1.6+i*.25)%1;
      ctx.strokeStyle='#c2f4ff99';ctx.lineWidth=1.5;ctx.beginPath();
      ctx.arc(p.x+p.w/2-p.face*(14+age*28),p.y+21-age*20,2+age*2,0,Math.PI*2);ctx.stroke();
    }
  }
  if(p.ground) oval(p.x+p.w/2,p.y+p.h+1,13,3,'#18243b44');
  drawAnimal(animal,p.x+p.w/2,p.y+bob,p.face,clock);
  ctx.restore();
}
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
    const preview=button.querySelector('canvas'), original=ctx;
    ctx=preview.getContext('2d');
    ctx.clearRect(0,0,preview.width,preview.height);
    ctx.save();ctx.translate(58,12);ctx.scale(1.7,1.7);
    drawAnimal(kind,0,0,1,0);ctx.restore();ctx=original;
  }
}
document.getElementById('wardrobe').addEventListener('click',()=>{
  resumeAfterCloset=state==='playing';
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
  try {localStorage.setItem('sky-hop-animal',animal);} catch {}
  refreshChoices();closet.close();
});
refreshChoices();build();hud();
let last=0,acc=0;
function frame(t) {
  if(!last) last=t;
  const elapsed=Math.min(.05,(t-last)/1000);last=t;clock+=elapsed;
  if(state==='playing'){acc+=elapsed;while(acc>=STEP && state==='playing'){update(STEP);acc-=STEP;}}
  else acc=0;
  draw();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
