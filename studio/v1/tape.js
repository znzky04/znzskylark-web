// The reel flanges move over stationary pools of window light. All coordinates
// below are in the 1536 × 1024 still, before the cover crop.
(() => {
  'use strict';
  const image = document.getElementById('studio');
  const sound = document.querySelector('button[data-sound]');
  if (!image || !sound) return;
  image.draggable = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const playing = () => document.body.classList.contains('playing');
  const layer = document.createElement('div');
  layer.style.cssText = 'position:absolute;pointer-events:none;overflow:hidden';
  const plane = document.createElement('div');
  plane.style.cssText = 'position:absolute;left:0;top:0;width:1536px;height:1024px;transform-origin:0 0';
  layer.append(plane);
  image.after(layer);

  const tau = 2 * Math.PI;
  const limit = (x,a=0,b=1) => Math.max(a,Math.min(x,b));
  let seed = 2817;
  const random = () => (seed = Math.imul(1664525,seed)+1013904223 >>> 0) / 4294967296;
  function surface(width,height,scale=1) {
    const c = document.createElement('canvas');
    c.width = width*scale;
    c.height = height*scale;
    c.style.cssText = 'display:block;position:absolute;left:0;top:0;width:'+width+'px;height:'+height+'px';
    c.setAttribute('aria-hidden','true');
    const g = c.getContext('2d');
    g.scale(scale,scale);
    return g;
  }
  function tint(gradient,stops) {
    for (const [at,col] of stops) gradient.addColorStop(at,col);
    return gradient;
  }
  function circle(g,x,y,r,fill,stroke,width=1) {
    g.beginPath();
    g.arc(x,y,r,0,tau);
    if (fill) { g.fillStyle=fill; g.fill(); }
    if (stroke) { g.lineWidth=width; g.strokeStyle=stroke; g.stroke(); }
  }
  function stroke(g,path,color,width,dx=0,dy=0) {
    g.save();
    g.translate(dx,dy);
    g.lineWidth=width;
    g.strokeStyle=color;
    g.stroke(path);
    g.restore();
  }

  // Both textures have a radial grain. Their specular lobes stay aligned to
  // the window as the machined apertures and their shadows sweep across them.
  function stock(right,oxide) {
    const g=surface(366,366,2);
    g.translate(183,183);
    const colors = oxide ? [
      [0,'#562f20'],[.145,'#532c1c'],[.174,'#754127'],[.19,'#b36532'],
      [.205,'#61301d'],[.29,'#3b2119'],[.47,'#602e1b'],[.627,'#532918'],
      [.671,'#834624'],[.69,'#5f321e'],[.8,'#472417'],[1,'#562f20']
    ] : [
      [0,'#f7d09e'],[.038,'#ecc094'],[.058,'#fff1be'],[.08,'#efbe8d'],
      [.112,'#fff2c5'],[.132,'#edbd92'],[.21,'#dfad87'],[.31,'#d3a381'],
      [.404,'#deb18a'],[.492,'#efc19a'],[.551,'#fbd6a5'],[.568,'#ffe5af'],
      [.604,'#efc498'],[.709,'#e9bc90'],[.731,'#ffdaae'],[.76,'#f2c69a'],
      [.84,'#efbf8d'],[.973,'#f2c596'],[1,'#f7d09e']
    ];
    g.fillStyle=tint(g.createConicGradient(oxide ? -.8 : Math.PI,0,0),colors);
    g.fillRect(-183,-183,366,366);
    for(let i=0;i<1450;i++) {
      const r=8+random()*175, a=random()*tau;
      g.beginPath();
      g.arc(0,0,r,a,a+.17+random()*4.7);
      g.globalAlpha=.018+random()*(oxide ? .067 : .042);
      g.lineWidth=.18+random()*.65;
      g.strokeStyle=random()>.44?'#fffde7':'#652c1f';
      g.stroke();
    }
    g.globalAlpha=1;
    if (oxide) {
      for(let r=56;r<175;r+=2+random()*6) {
        circle(g,0,0,r,null,'rgba(20,10,7,.45)',.4+random()*.62);
        circle(g,0,0,r+.68,null,'rgba(251,180,117,.25)',.43);
      }
      g.fillStyle=tint(g.createRadialGradient(0,0,84,0,0,169),[[0,'#703a1b2f'],[.8,'#44201620'],[1,'#1d110ebe']]);
      g.fillRect(-183,-183,366,366);
    }
    if(right) {
      g.fillStyle=tint(g.createLinearGradient(60,-186,-10,178),[
        [0,oxide?'#0f0b0b57':'#54395149'],[1,oxide?'#100a0a1a':'#63434722']]);
      g.fillRect(-183,-183,366,366);
    }
    return g.canvas;
  }

  const aperture=new Path2D('M-54 -146 Q0 -164 54 -146 Q68 -141 61 -126 L29 -63 Q26 -56 17 -59 Q0 -63 -17 -59 Q-25 -57 -29 -63 L-61 -126 Q-68 -141 -54 -146Z');
  const holes=new Path2D(), shade=new Path2D(), face=new Path2D();
  for(let i=0;i<3;i++) holes.addPath(aperture,new DOMMatrix().rotate(120*i));
  shade.rect(-213,-213,426,426);
  shade.addPath(holes);
  face.arc(0,0,180,0,tau);
  face.moveTo(47,-2);
  face.arc(0,-2,47,0,tau);
  const reels=[269,657].map((x,i)=>({x,metal:stock(i,false),tape:stock(i,true),ratio:i?1.089:1}));
  const g=surface(880,832,Math.min(2,Math.ceil(devicePixelRatio)));
  const dust=surface(1536,1024);
  plane.append(g.canvas,dust.canvas);

  function flange(reel,angle,glint) {
    g.save();
    g.translate(reel.x,308);
    g.scale(1,.989);
    g.clip(face,'evenodd');
    g.drawImage(reel.metal,-183,-183,366,366);
    g.rotate(angle);
    stroke(g,holes,'#ffe2b6',1.48,.63,.62);
    stroke(g,holes,'#57331f',1.4,-.15,-.5);
    g.save();
    g.clip(holes);
    g.rotate(-angle);
    g.drawImage(reel.tape,-183,-183,366,366);
    for(const [dx,dy,alpha] of [[6,11,.32],[4,8,.24],[1,3,.24]]) {
      g.save();
      g.translate(dx,dy);
      g.rotate(angle);
      g.fillStyle='rgba(29,13,10,'+alpha+')';
      g.fill(shade,'evenodd');
      g.restore();
    }
    g.restore();
    g.rotate(-angle);
    // The lock casts a short hard shadow. Its original enamel and knurling
    // remain visible through the center cutout.
    circle(g,6,5,50,'#2d160f75');
    circle(g,0,-2,47,null,'#2e1a13',2.1);
    circle(g,0,-2,48.3,null,'#ffe2b877',.7);
    if(glint>0) {
      const a=g.createRadialGradient(-75,-99,0,-75,-99,190);
      g.fillStyle=tint(a,[[0,'rgba(255,241,176,'+glint*.19+')'],[1,'#ffe3b000']]);
      g.fillRect(-180,-180,360,360);
    }
    g.rotate(angle);
    for(let i=0;i<3;i++) {
      g.rotate(tau/3);
      circle(g,0,55,5.4,'#25150c','#ffebbe',.7);
      circle(g,0,55,3.99,'#b77f52','#44231a',.72);
      circle(g,-.45,54.65,3.05,'#ebbc81');
      g.fillStyle='#402013';
      g.fillRect(-3,54,6,1.8);
      g.fillStyle='#ffedbd';
      g.fillRect(-3,55.86,6,.68);
    }
    g.restore();
  }
  // A low mass needle on a damped spring. Each channel has a slightly
  // different response time, and both read the real output of the score.
  const channels=[{x:374,z:0,v:0,hz:22},{x:547,z:0,v:0,hz:18}];
  const dials=surface(145,74,2);
  dials.translate(72,0);
  dials.fillStyle=tint(dials.createRadialGradient(2,60,0,0,56,85),[
    [0,'#ffe9a2'],[.62,'#ffbf58'],[.85,'#ef9539'],[1,'#a65218']]);
  dials.fillRect(-72,0,145,74);
  dials.fillStyle=tint(dials.createLinearGradient(0,0,0,73),[[0,'#48200187'],[.16,'#66250000'],[.96,'#77531300'],[1,'#8d421066']]);
  dials.fillRect(-72,0,145,74);
  dials.save();
  dials.translate(0,120);
  dials.rotate(-Math.PI/2);
  for(const [a,b,color,n] of [[-.59,.28,'#552e19',1],[.28,.58,'#b63411',2.7]]) {
    dials.beginPath();
    dials.arc(0,0,96,a,b);
    dials.strokeStyle=color;
    dials.lineWidth=n;
    dials.stroke();
  }
  dials.rotate(Math.PI/2-.56);
  dials.font='bold 5.5px monospace';
  dials.textAlign='center';
  const marks=['20','10','7','5','3','1','0','1','3'];
  for(let i=0;i<=16;i++) {
    dials.fillStyle=i>=12?'#ac270c':'#552a16';
    dials.fillRect(-.5,i%2 ? -99 : -102,.95,i%2 ? 5 : 10);
    if(i%2===0) dials.fillText(marks[i/2],0,-105);
    dials.rotate(.07);
  }
  dials.restore();
  dials.fillStyle='#66341c';
  dials.font='bold 8px serif';
  dials.textAlign='center';
  dials.fillText('VU',0,51);
  function needle(ch,level) {
    g.save();
    g.translate(ch.x,617);
    g.beginPath();
    g.rect(-69,0,138,70);
    g.clip();
    g.drawImage(dials.canvas,-72,0,145,74);
    g.fillStyle='rgba(255,241,139,'+level*.25+')';
    g.fillRect(-70,0,140,70);
    g.save();
    g.translate(0,75);
    g.rotate(-.923+1.86*ch.z);
    g.fillStyle='#6d391b70';
    g.fillRect(2.2,-58,1.2,63);
    g.fillStyle='#452310';
    g.fillRect(-.72,-60,1.42,66);
    g.restore();
    circle(g,0,94,28,'#63351c','#441c0d');
    g.restore();
  }

  const triangle=new Path2D('M-5 -7 L7 0 L-5 7 Z');
  function transport(light) {
    g.save();
    g.translate(451,775);
    if(light>0){
      g.globalAlpha=light;
      g.fillStyle='#4821138a';
      g.fillRect(-21,-21,41,8);
      g.fillStyle='#ffd393';
      g.fillRect(-20,-13,39,2);
      g.fillStyle='#54281455';
      g.fillRect(-20,-10,39,31);
      g.globalAlpha=1;
    }
    g.translate(0,5*light);
    g.fillStyle=light>.6?'#ffe9b1':'#442619';
    g.fill(triangle);
    g.restore();
    if(light>0) {
      g.save();
      g.translate(591,774);
      g.globalAlpha=light;
      g.fillStyle=tint(g.createRadialGradient(0,0,0,0,0,40),
        [[0,'#fff1bd'],[.23,'#ff9d45'],[.48,'#ff4a16ca'],[1,'#ff410000']]);
      g.fillRect(-40,-40,80,80);
      g.restore();
    }
  }

  const flecks=Array.from({length:106},()=>({
    x:random()*962,y:random()*965,phase:random()*tau,r:.42+random()**3*1.72,v:3+random()*12
  }));
  function motes(t) {
    dust.clearRect(0,0,1110,1024);
    dust.globalCompositeOperation='lighter';
    for(const fl of flecks){
      const p=fl.phase+t*.51;
      const x=fl.x+Math.sin(p)*22+Math.sin(.22*p)*24;
      const y=(fl.y+t*fl.v)%1065-23;
      const beam=limit(1-Math.abs(x*1.16-y-213)/351);
      dust.globalAlpha=(.1+.47*beam)*(.68+.32*Math.sin(p*2.27));
      circle(dust,x,y,fl.r,'#ffe4a4');
      if(fl.r>1.5) circle(dust,x,y,fl.r*2.25,'#ffb94f32');
    }
    dust.globalAlpha=1;
  }

  let angle=0, speed=0, drag=null, hover=null, light=0, dirty=true;
  const targets=[];
  function target(x,y,w,h,reel) {
    const button=document.createElement('button');
    button.type='button';
    button.style.cssText='position:absolute;pointer-events:auto;user-select:none;background:transparent;border:0;touch-action:none;-webkit-tap-highlight-color:transparent';
    Object.assign(button.style,{
      left:x+'px',top:y+'px',width:w+'px',height:h+'px',borderRadius:reel?'50%':'6px',
      cursor:reel?'grab':'pointer'
    });
    button.setAttribute('aria-label',reel?(reel.x<400?'左':'右')+'卷盘，播放或暂停，拖动拨盘':'录音机播放或暂停');
    button.title=reel?'点击播放或暂停 · 拖动拨盘':'播放或暂停';
    plane.append(button);
    targets.push(button);
    let moved=false;
    button.addEventListener('click',e=>{
      if(e.detail && moved) return;
      sound.click();
    });
    if(!reel) return;
    function polar(e) {
      const r=button.getBoundingClientRect();
      return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2);
    }
    button.addEventListener('pointerenter',()=>{hover=reel;dirty=true;});
    button.addEventListener('pointerleave',()=>{hover=null;dirty=true;});
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0 || drag) return;
      button.setPointerCapture(e.pointerId);
      button.style.cursor='grabbing';
      moved=false;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:polar(e),time:e.timeStamp};
    });
    button.addEventListener('pointermove',e=>{
      if(e.pointerId!==drag?.id) return;
      if(!moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5) return;
      moved=true;
      const a=polar(e), delta=a-drag.a;
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta))/reel.ratio;
      speed=limit(turn*1000/Math.max(6,e.timeStamp-drag.time),-9,9);
      angle+=turn;
      drag.a=a;
      drag.time=e.timeStamp;
      dirty=true;
      if(playing()&&Math.abs(turn)>.014) window.skylarkAudio?.accent((a+Math.PI)/tau);
      if(reduce.matches) draw();
    });
    function release(e) {
      if(e.pointerId!==drag?.id) return;
      if(e.timeStamp-drag.time>100 || reduce.matches) speed=0;
      drag=null;
      button.style.cursor='grab';
      dirty=true;
    }
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',release);
  }
  for(const reel of reels) target(reel.x-181,128,362,360,reel);
  target(302,747,318,65);

  let time=0, last=0, raf=0, visible=true;
  function draw() {
    g.clearRect(0,0,880,832);
    for(const reel of reels) flange(reel,angle*reel.ratio,hover===reel?1:0);
    for(const ch of channels) needle(ch,light);
    transport(light);
    dirty=false;
  }
  function frame(now) {
    if(now-last>=1000/48) {
      const dt=Math.min(.05,(now-last)/1000);
      time+=dt;
      last=now;
      const active=playing();
      const level=active?(window.skylarkAudio?.level||0):0;
      if(!drag) {
        speed+=((active?-1.74:0)-speed)*(1-Math.exp(-dt*(active?5:3.75)));
        if(!active&&Math.abs(speed)<.005) speed=0;
        angle+=speed*dt;
      }
      light+=(Number(active)-light)*(1-Math.exp(-dt*18));
      if(light<.002&&!active) light=0;
      for(const ch of channels) {
        const goal=active?limit(.12+.84*Math.sqrt(level)):0;
        const step=dt/3;
        for(let i=0;i<3;i++) {
          ch.v+=step*((goal-ch.z)*ch.hz*ch.hz-1.32*ch.hz*ch.v);
          ch.z=limit(ch.z+ch.v*step);
        }
      }
      if(active||dirty||speed||light) draw();
      motes(time);
    }
    raf=requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(raf);
    for(const button of targets){
      button.setAttribute('aria-pressed',String(playing()));
      button.disabled=sound.disabled;
    }
    layer.inert=document.body.classList.contains('is-open');
    if(document.hidden||!visible) return;
    if(reduce.matches) {
      light=Number(playing());
      for(const ch of channels) ch.z=light*.58;
      draw();
      motes(0);
    } else {
      dirty=true;
      last=performance.now();
      raf=requestAnimationFrame(frame);
    }
  }
  function fit() {
    const css=getComputedStyle(image);
    const w=parseFloat(css.width), h=parseFloat(css.height);
    const scale=Math.max(w/1536,h/1024);
    Object.assign(layer.style,{left:css.left,top:css.top,width:css.width,height:css.height,
      transformOrigin:css.transformOrigin,transform:css.transform,filter:css.filter});
    plane.style.transform='translateY('+((h-scale*1024)/2)+'px) scale('+scale+')';
  }
  let follow=0;
  function track() {
    cancelAnimationFrame(follow);
    fit();
    if(image.getAnimations().length) follow=requestAnimationFrame(track);
  }
  new ResizeObserver(fit).observe(image);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(image);
  new MutationObserver(()=>{sync();track();}).observe(document.body,{attributes:true,attributeFilter:['class']});
  image.addEventListener('transitionrun',track);
  image.addEventListener('transitionend',fit);
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',sync);
  fit();
  draw();
  sync();
})();
