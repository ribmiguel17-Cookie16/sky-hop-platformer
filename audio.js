'use strict';
const gameAudio=(()=>{
  const AudioContextClass=window.AudioContext || window.webkitAudioContext;
  let context=null,master=null,music=null,effects=null,noise=null;
  let enabled=true,active=false,timer=null,nextTime=0,step=0;
  try{enabled=localStorage.getItem('pets-hobby-sound')!=='off';}catch{}
  const chords=[[50,53,57,62],[46,50,53,58],[53,57,60,65],[48,52,55,60],
    [50,53,57,62],[46,50,53,58],[53,57,60,65],[48,52,55,60]];
  const melody=[
    [74,0,77,76,74,0,69,72],[70,0,74,72,70,0,65,69],
    [72,0,77,76,72,0,69,72],[67,0,72,71,67,0,64,67],
    [74,77,81,79,77,74,72,69],[70,74,77,76,74,70,69,65],
    [72,77,81,79,77,76,72,69],[67,72,76,74,72,67,69,72]
  ];
  const hz=n=>440*Math.pow(2,(n-69)/12);
  function initialize(){
    if(context || !AudioContextClass) return;
    try{
      context=new AudioContextClass();
      master=context.createGain();master.gain.value=.65;
      const compressor=context.createDynamicsCompressor();
      master.connect(compressor);compressor.connect(context.destination);
      music=context.createGain();music.gain.value=0;music.connect(master);
      effects=context.createGain();effects.gain.value=.8;effects.connect(master);
      noise=context.createBuffer(1,context.sampleRate*.25,context.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    }catch{context=null;}
  }
  function unlock(){
    if(!enabled) return;
    initialize();
    if(context && context.state==='suspended') context.resume().then(sync).catch(()=>{});
    else sync();
  }
  function tone(bus,type,freq,time,duration,volume,attack=.015,cutoff=0,endFreq=0){
    const osc=context.createOscillator(),gain=context.createGain();
    osc.type=type;osc.frequency.setValueAtTime(freq,time);
    if(endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq,time+duration);
    gain.gain.setValueAtTime(.0001,time);
    gain.gain.exponentialRampToValueAtTime(volume,time+Math.min(attack,duration*.4));
    gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
    if(cutoff){
      const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=cutoff;
      osc.connect(filter);filter.connect(gain);osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect();};
    }else{
      osc.connect(gain);osc.onended=()=>{osc.disconnect();gain.disconnect();};
    }
    gain.connect(bus);osc.start(time);osc.stop(time+duration+.01);
  }
  function percussion(time,kind){
    if(kind==='kick'){tone(music,'sine',135,time,.19,.55,.008,0,42);return;}
    const src=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
    src.buffer=noise;filter.type='highpass';filter.frequency.value=kind==='snare'?1400:6800;
    const length=kind==='snare'?.13:.045;
    gain.gain.setValueAtTime(kind==='snare'?.22:.075,time);
    gain.gain.exponentialRampToValueAtTime(.0001,time+length);
    src.connect(filter);filter.connect(gain);gain.connect(music);
    src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
    src.start(time);src.stop(time+length);
  }
  function schedule(){
    if(!context || !enabled || !active || context.state!=='running') return;
    const now=context.currentTime, eighth=60/112/2;
    if(nextTime<now) nextTime=now+.04;
    while(nextTime<now+.12){
      const bar=Math.floor(step/8)%chords.length,beat=step%8,chord=chords[bar],t=nextTime;
      if(beat===0 || beat===4){
        for(const n of chord.slice(0,3)) tone(music,'triangle',hz(n),t,eighth*3.7,.065,.09,1400);
      }
      if(beat%2===0) tone(music,'triangle',hz(chord[0]-12+(beat===4?12:0)),t,eighth*1.65,.23,.015,700);
      const arpeggio=chord[[0,2,1,3,2,1,2,3][beat]];
      tone(music,'triangle',hz(arpeggio+12),t,eighth*.85,.055,.01,2200);
      const lead=melody[bar][beat];
      if(lead){
        tone(music,'sawtooth',hz(lead),t,eighth*1.35,.10,.045,1800);
        tone(music,'triangle',hz(lead),t,eighth*1.3,.07,.025);
      }
      if(beat===0 || beat===4 || beat===6) percussion(t,'kick');
      if(beat===2 || beat===6) percussion(t,'snare');
      percussion(t,'hat');
      nextTime+=eighth;step=(step+1)%(chords.length*8);
    }
  }
  function sync(){
    if(!context || !music) return;
    const shouldPlay=enabled && active && !document.hidden && context.state==='running';
    const now=context.currentTime;
    if(shouldPlay && timer===null){
      music.gain.cancelScheduledValues(now);music.gain.setTargetAtTime(.7,now,.04);
      nextTime=now+.04;schedule();timer=setInterval(schedule,25);
    }else if(!shouldPlay && timer!==null){
      clearInterval(timer);timer=null;
      music.gain.cancelScheduledValues(now);music.gain.setTargetAtTime(0,now,.025);
    }
  }
  function setActive(value){if(active!==value){active=value;sync();}}
  function star(){
    if(!enabled || !context || context.state!=='running') return;
    const t=context.currentTime+.005;
    for(const [i,n] of [86,90,93].entries()){
      tone(effects,'sine',hz(n),t+i*.055,.23,.19,.008);
      tone(effects,'triangle',hz(n)*2,t+i*.055,.16,.045,.008);
    }
  }
  function updateButton(){
    const button=document.getElementById('sound');
    button.textContent=enabled?'Som ligado':'Som desligado';
    button.setAttribute('aria-pressed',String(enabled));
    if(!AudioContextClass){button.textContent='Som indisponível';button.disabled=true;}
  }
  function toggle(){
    enabled=!enabled;
    try{localStorage.setItem('pets-hobby-sound',enabled?'on':'off');}catch{}
    if(context && effects) effects.gain.setTargetAtTime(enabled?.8:0,context.currentTime,.015);
    if(enabled) unlock();else sync();
    updateButton();
  }
  document.addEventListener('pointerdown',unlock,{capture:true});
  document.addEventListener('keydown',unlock,{capture:true});
  document.addEventListener('click',unlock,{capture:true});
  document.addEventListener('visibilitychange',sync);
  document.getElementById('sound').addEventListener('click',toggle);
  updateButton();
  return {setActive,star};
})();
