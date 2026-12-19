'use strict';
const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const ui = Object.fromEntries(['level','score','lives','overlay','message','hint','start','pause'].map(id => [id,document.getElementById(id)]));
const W = 960, H = 480, FLOOR = 410, STEP = 1/120;
const keys = {left:false,right:false,jump:false};
let state = 'ready', level = 0, score = 0, lives = 3, world, player, camera = 0, jumpQueued = false, clock = 0;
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
  world = {width:l.width,solids,stars,balls,flag:l.width-95};
  resetPlayer();
}
function resetPlayer() {
  player={x:65,y:FLOOR-36,w:26,h:36,vx:0,vy:0,ground:false,face:1,coyote:0};
  camera=0; jumpQueued=false;
}
function hud() {ui.level.textContent='Nível '+(level+1)+' · '+levelNames[level];ui.score.textContent='★ '+score;ui.lives.textContent='Vidas '+lives;}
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
  if(jumpQueued && p.coyote>0) {p.vy=-650;p.ground=false;p.coyote=0;}
  jumpQueued=false;
  if(!keys.jump && p.vy < -250) p.vy=-250;
  p.vy=Math.min(850,p.vy+1500*dt);
  p.x+=p.vx*dt;
  for(const s of world.solids) if(p.x<s.x+s.w && p.x+p.w>s.x && p.y<s.y+s.h && p.y+p.h>s.y) {
    if(p.vx>0) p.x=s.x-p.w; else if(p.vx<0) p.x=s.x+s.w;
    p.vx=0;
  }
  p.x=Math.max(0,Math.min(world.width-p.w,p.x));
  p.y+=p.vy*dt;p.ground=false;
  for(const s of world.solids) if(p.x<s.x+s.w && p.x+p.w>s.x && p.y<s.y+s.h && p.y+p.h>s.y) {
    if(p.vy>0){p.y=s.y-p.h;p.ground=true;} else if(p.vy<0) p.y=s.y+s.h;
    p.vy=0;
  }
  for(const star of world.stars) if(!star.taken && Math.abs(p.x+p.w/2-star.x)<23 && Math.abs(p.y+p.h/2-star.y)<29) {star.taken=true;score++;hud();}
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
    rect(0,190,W,220,'#52668c');
    for(let row=0;row<5;row++){
      rect(0,198+row*32,W,4,'#8192b0');
      for(let i=-1;i<45;i++){
        const x=i*24-(scroll%24);
        circle(x,189+row*32,4,['#e7b997','#d5d9ec','#dc7669','#83b5dc'][(i+48+row)%4]);
      }
    }
    // Three seats in the stadium stand.
    for(let j=0;j<3;j++){
      const sx=355+j*78-Math.sin(camera*.003)*35;
      rect(sx+7,283,50,45,'#263b68');
      rect(sx+5,245,54,49,'#b52f38');
      rect(sx+10,250,44,35,'#ef4e48');
      rect(sx,287,65,12,'#ff7461');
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
function ronaldo(p,bob) {
  ctx.save();ctx.translate(Math.round(p.x+p.w/2),Math.round(p.y+bob));ctx.scale(p.face,1);
  // Stylized Portugal kit, dark swept hair and number 7.
  rect(-10,15,20,13,'#c92837');rect(-10,16,5,12,'#25754c');
  rect(-13,17,4,10,'#d99a68');rect(10,17,4,10,'#d99a68');
  rect(-9,27,18,5,'#26384c');rect(-8,32,6,4,'#d99a68');rect(3,32,6,4,'#d99a68');
  rect(-10,35,9,3,'#ecf0f3');rect(2,35,10,3,'#ecf0f3');
  rect(-10,1,21,15,'#dfa574');rect(-12,1,4,11,'#cc8b5d');
  rect(-11,-5,22,7,'#252537');rect(-9,-8,17,5,'#252537');rect(6,-6,7,5,'#252537');
  rect(4,4,3,3,'#29283a');rect(7,11,4,2,'#9b6348');
  ctx.fillStyle='#fff5d8';ctx.font='bold 9px system-ui';ctx.textAlign='center';ctx.fillText('7',2,26);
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
    for(let x=Math.max(s.x+10,Math.floor(camera/32)*32);x<s.x+s.w-5 && x<camera+W;x+=32) {
      rect(x,s.y+22,8,4,underwater?'#4b8fa1':stadium?'#8793a7':'#a87554');
      rect(x+12,s.y+36,5,4,underwater?'#254760':stadium?'#394b64':'#694633');
    }
  }
  for(const s of world.stars) if(!s.taken && s.x>camera-20 && s.x<camera+W+20) {
    starShape(s.x,s.y+Math.sin(clock*4+s.x)*2,12,'#b16d28');starShape(s.x,s.y-2+Math.sin(clock*4+s.x)*2,10,'#ffe16a');
  }
  rect(world.flag,FLOOR-105,5,105,'#35445c');
  ctx.fillStyle='#ffbc4c';ctx.beginPath();ctx.moveTo(world.flag+5,FLOOR-104);ctx.lineTo(world.flag+57,FLOOR-88);ctx.lineTo(world.flag+5,FLOOR-72);ctx.fill();
  for(const ball of world.balls) if(ball.x>camera-20 && ball.x<camera+W+20) football(ball);
  const p=player, bob=p.ground && Math.abs(p.vx)>30 ? Math.sin(clock*20)*2 : 0;
  ronaldo(p,bob);
  ctx.restore();
}
build();hud();
let last=0,acc=0;
function frame(t) {
  if(!last) last=t;
  const elapsed=Math.min(.05,(t-last)/1000);last=t;clock+=elapsed;
  if(state==='playing'){acc+=elapsed;while(acc>=STEP && state==='playing'){update(STEP);acc-=STEP;}}
  else acc=0;
  draw();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
