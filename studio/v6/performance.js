// Exposure sheet shared by the video encoder, the online player and its frame fallback.
(() => {
  'use strict';
  const fps=30;
  // An unnumbered drawing is exposed for one frame. Round cumulative time only.
  function score(line){
    let at=0;
    return line.split(/\s+/).map(token=>{
      const [name,count]=token.split(':'),start=Math.round(1000*at/fps);
      at+=Number(count||1);
      return [name,Math.round(1000*at/fps)-start];
    });
  }
  const poses={
    hop:score('b0:3 soft:2 dip:2 load:2 sink:5 rise:3 pop:4 b2:7 pop:3 rise:2 ready:2 dip:2 load:3 soft:3 b0:2'),
    wave:score('b0:3 arc1 mid1 arc2 mid2 arc3 salute4 arc4 mid6 mid3 arc5 salute2 mid4 arc6 salute3:3 arc6 mid4 salute2 arc5 mid3 mid6 arc7:2 mid6 mid3W salute2W mid4W:3 salute2W mid3W mid6 arc4 salute4 arc3 mid2 arc2 mid1 arc1:2 b0:3'),
    drag:score('hang:5 right1:2 driftR:2 right3:2 trailingR:6 right3 driftR right1 hang:2 left1 driftL left3 trailingL:7 left3:2 driftL:2 left1:2 hang:14'),
    land:score('hang:5 ready:2 soft:2 dip:2 soft:2 ready:2 b0:2'),
    idle:score('b0:73 low:2 shut:3 low b0:109 low shut:2 low b0:5 shut:2 low'),
    groove:score('b0:2 midA:2 midB:2 midC:2 ear:5 beat0:4 rock:8 b4:22 rock:10 beat0:4 ear:2 midC:2 midB:2 midA b0:2'),
    walk:score('b0:2 midA:3 midB:4 joy:6 midC:8 joy:8 midC:5 midC:7 joy:6 midB:4 midA:4 b0:3'),
    peek:score('b0:2 midA:3 midB:3 joy:3 secret:4 peek1:9 peek1:6 peek2:13 peek2:5 midC:3 midB:3 midA:6 b0:2'),
    nap:score('b0:9 low:5 rubB:5 rubC:3 rubC:3 rubC:5 rubB:4 shut:28 low:7 shut:26 low:6 b0:5 shut:3 b0:2'),
  };
  const lengths=Object.fromEntries(Object.entries(poses).map(([key,list])=>[key,list.reduce((sum,[,ms])=>sum+ms,0)]));
  const quiet={idle:'b0',hop:'b2',wave:'mid4',groove:'beat0',walk:'midC',peek:'peek2',nap:'shut',drag:'hang',land:'ready'};
  function hit(audio){
    const ticks=window.skylarkAccents?.[audio.index]||[],now=audio.time*50;
    let a=0,b=ticks.length;
    while(a<b){const m=(a+b)>>1;if(ticks[m]<=now)a=m+1;else b=m}
    return a>0&&now-ticks[a-1]<4;
  }
  function cel(list,at){
    for(const [name,hold] of list){at-=hold;if(at<0)return name}
    return list.at(-1)[0];
  }
  const clamp=x=>Math.max(-1,Math.min(1,x));
  const trails=['trailingL','left3','driftL','left1','hang','right1','driftR','right3','trailingR'];
  const head={rise:42,pop:25,b2:15};
  const launch=poses.hop.slice(0,poses.hop.findIndex(([name])=>name==='rise')).reduce((s,[,ms])=>s+ms,0);
  const flight=poses.hop.reduce((s,[n,ms])=>s+(n in head?ms:0),0);
  // The whole drawing travels on a single arc. Shadows stay attached to the stage.
  function travel(mode,at,name,sway=0,vertical=0){
    if(mode==='hop'&&name in head){
      const t=Math.max(0,Math.min(1,(at-launch)/flight)),height=4*t*(1-t);
      return {x:0,y:54-49*height-head[name],ground:1-.64*height};
    }
    if(mode==='drag'){
      const pickup=Math.max(0,1-at/100);
      return {x:sway*11,y:vertical*8*(1-pickup*pickup),ground:0};
    }
    if(mode==='land'){
      const t=Math.min(1,at/142);
      return {x:sway*11*(1-t)**2,y:vertical*8*(1-t),ground:Math.min(1,at/240)};
    }
    return {x:0,y:0,ground:1};
  }
  window.huiPerformance=(draw,root,reduce,projector)=>{
    const face=root.querySelector('#pet-face');
    let mode='idle',elapsed=0,beatTime=0,hovered=0,breath=0,music=0;
    let vx=0,vy=0,age=0,sway=0,vertical=0,look=0,wink=0;
    function pull(x,y,ms){
      if(mode!=='drag'||reduce.matches)return;
      const interval=Math.max(5,Math.min(ms,90));
      vx=clamp(-x*360/interval);
      vy=clamp(-y*235/interval);
      age=0;
    }
    function play(name){
      if(name!=='land'||mode!=='drag')sway=vertical=0;
      vx=vy=age=0;
      mode=name;elapsed=0;hovered=0;wink=0;
      root.dataset.motion=name;
      projector?.begin(name);
    }
    // A continuous phase spans blinks and movie changes. Anchor at the shoes.
    // Listening adds a soft downbeat without switching unrelated drawings.
    function posture(dt,auto,gaze){
      const audio=window.skylarkAudio;
      const listening=auto&&audio.playing&&mode==='idle';
      breath+=dt*.001;
      look+=((mode==='idle'?gaze:0)-look)*(1-Math.exp(-dt/165));
      music+=(Number(listening)-music)*(1-Math.exp(-dt/200));
      if(listening){
        beatTime+=dt;
        if((beatTime>330&&hit(audio))||beatTime>670)beatTime=0;
      }else beatTime=0;
      const pulse=beatTime<355?Math.sin(Math.PI*beatTime/355)**2:0;
      const accent=music*pulse;
      const breathing=.5-.5*Math.cos(breath*Math.PI/2.8);
      const tilt=look*1.65+Math.sin(breath*1.18)*.47+music*Math.sin(breath*4.1)*1.9;
      const lag=mode==='drag'?sway:mode==='land'?sway*Math.max(0,1-elapsed/172):0;
      face.style.setProperty('--posture','rotate('+(tilt-lag*3.25).toFixed(3)+'deg) scaleY('+(1+breathing*.012-accent*.021).toFixed(4)+')');
    }
    function frame(seconds,hover,auto,gaze=0){
      if(!draw)return;
      const dt=seconds*1000;
      if(!projector?.preparing(dt))elapsed+=dt;
      if(mode!=='drag'&&elapsed>=lengths[mode]){
        if(mode==='idle')elapsed%=lengths[mode];
        else play('idle');
      }
      let name=cel(poses[mode],elapsed),sample;
      if(reduce.matches){
        name=quiet[mode];face.style.removeProperty('--posture');
      }else{
        if(mode==='drag'){
          if(age>58)vx=vy=0;
          age+=dt;
          const blend=1-Math.exp(-dt/73);
          sway+=(vx-sway)*blend;
          vertical+=(vy-vertical)*blend;
          // The pickup comes first. Sample the 25-position turn by velocity,
          // independent of how many display refreshes fit in a mouse event.
          const reach=clamp((elapsed-68)/96);
          sample=elapsed<68?25+Math.min(5,Math.floor(elapsed*6/68)):12+Math.round(sway*12*reach);
          name=trails[4+Math.round(sway*4)];
        }else if(mode==='land'){
          const release=Math.min(1,elapsed/142);
          sample=release<1?12+Math.round(12*sway*(1-release)**2):36+Math.floor((elapsed-142)/31);
          if(sample>=48)sample=undefined;
          if(release<1)name=trails[4+Math.round(4*sway*(1-release)**2)];
        }else if(mode==='idle'){
          hovered=hover?hovered+dt:0;
          wink=Math.max(0,Math.min(1,wink+(hovered>140&&hovered<625?dt:-dt)/102));
          if(wink>0){
            name='wink';
            if(wink<1)sample=31+Math.floor(5*wink);
          }
        }
        posture(dt,auto,gaze);
      }
      const {x,y,ground}=reduce.matches?{x:0,y:0,ground:mode==='drag'?0:1}:travel(mode,elapsed,name,sway,vertical);
      const film=projector?.show(mode,elapsed);
      if(film!==true)draw(name,x,y,film??sample);
      root.style.setProperty('--ground',ground);
    }
    return {play,frame,pull,get motion(){return mode}};
  };
  Object.assign(window.huiPerformance,{sequences:poses,travel,cel,trails,fps,lengths});
})();
