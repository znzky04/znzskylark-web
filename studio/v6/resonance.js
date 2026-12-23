// The three threads pass behind the sleeve. Layout follows the actual record,
 // including on portrait screens where the player sits below the artwork.
(() => {
  'use strict';
  const hero = document.querySelector('main.hero'), canvas = document.querySelector('#resonance');
  const stage = hero.querySelector('.stage'), ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let w,h,cx,cy,r, frame, last=0, tx=0, ty=0, x=0, y=0;
  function resize(){
    const scale = Math.min(1.6,devicePixelRatio);
    w = hero.clientWidth; h = hero.clientHeight;
    cx = stage.offsetLeft; cy = stage.offsetTop; r=stage.offsetWidth*.46;
    canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    restart();
  }
  function paint(now){
    const quiet=still.matches;
    if(!quiet){
      frame=requestAnimationFrame(paint);
      if(now-last<32) return;
    }
    last=now;
    x = quiet?0:x+(tx-x)*.09;
    y = quiet?0:y+(ty-y)*.09;
    const t=quiet?0:now*.001, audio=window.skylarkAudio;
    const intensity=quiet || !audio.playing ? 0 : .23+.77*audio.level;
    ctx.clearRect(0,0,w,h);
    // A thin scattering of warm light, concentrated around the record.
    for(let j=0;j<54;j++){
      const p=j*2.39996, orbit=r*(1.05+.88*(j%19)/19);
      const u=cx+Math.cos(p)*orbit*1.33+7*Math.sin(.31*t+p)+x*6;
      const v=cy+Math.sin(p)*orbit*.68+6*Math.sin(.23*t-p)+y*7;
      const a=.18+.14*Math.cos(.54*t+p*3)+.1*intensity;
      ctx.fillStyle='rgba(253,199,129,'+a+')';
      ctx.beginPath();ctx.arc(u,v,j%9===0?1.2:.68,0,Math.PI*2);ctx.fill();
    }
    // A single pair of Bezier spans per thread. Keep the lower text field free.
    const span=Math.min(r*1.26,w*.35);
    for(let j=-1;j<=1;j++){
      const phase=t*.38+j*1.5;
      const warp=r*(.06*Math.sin(phase)+y*.08+intensity*.04*Math.cos(phase*4));
      const bend=span*(.9+.1*x);
      const y0=cy+r*(-.3+j*.25), y1=cy+r*(.05+j*.16);
      const g=ctx.createLinearGradient(0,0,w,0);
      const ink=j===0?'235,75,50':'243,185,100';
      for(const [stop,weight] of [[0,.04],[.17,.23],[.5,.09],[.82,.24],[1,.03]])
        g.addColorStop(stop,'rgba('+ink+','+weight*(.92+intensity*.55)+')');
      ctx.strokeStyle=g;ctx.lineWidth=j===0?1.2:.88;
      ctx.beginPath();ctx.moveTo(-4,y0);
      ctx.bezierCurveTo(cx-bend*1.13,y0-r*.46+warp,cx-bend,cy+r*.66+warp,cx,cy+r*.08);
      ctx.bezierCurveTo(cx+bend*.95,cy-r*.72-warp,cx+bend*1.16,y1+r*.54-warp,w+4,y1);
      ctx.stroke();
    }
  }
  function restart(){
    cancelAnimationFrame(frame);
    if(document.hidden || hero.style.visibility==='hidden' || document.querySelector('dialog[open]'))return;
    last=0;paint(performance.now());
  }
  hero.addEventListener('pointermove',e=>{tx=2*e.clientX/w-1;ty=2*e.clientY/h-1},{passive:true});
  hero.addEventListener('pointerleave',()=>{tx=ty=0});
  hero.addEventListener('coverchange',restart);
  still.addEventListener('change',restart);
  document.addEventListener('visibilitychange',restart);
  const observer=new ResizeObserver(resize);
  observer.observe(hero);observer.observe(stage);resize();
})();
