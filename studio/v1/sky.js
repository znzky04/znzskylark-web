// Wind studies. Wing tips lag the wrist, which lags the shoulder on each stroke.
(() => {
  const canvas=document.getElementById('sky'), c=canvas.getContext('2d');
  if(!c)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {sin,cos,PI,min,max,abs}=Math, tau=PI*2;
  const open=()=>document.body.classList.contains('is-open');
  let w,h,dpr,t=0,beat=0,x=0,y=0,tx=0,ty=0,turn=0,lift=0,last=0,raf;
  let seed=2387;
  const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const motes=Array.from({length:149},()=>[rand(),rand(),rand(),rand()]);
  const sparks=[];
  function paint(p,fill,stroke,width=1) {
    if(typeof p==='string')p=new Path2D(p);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  function grad(x,y,a,b,...colors) {
    const g=c.createLinearGradient(x,y,a,b);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  }
  function dot(x,y,r,color) {
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  }
  function glint(x,y,r,color) {
    c.save();c.translate(x,y);c.scale(r,r);
    paint('M0 -1.45 Q.05 -.05 1 0 Q.05 .05 0 1.45 Q-.05 .05 -1 0 Q-.05 -.05 0 -1.45',color);
    c.restore();
  }

  // Curved feather shaft and two asymmetric vanes.
  function quill(x,y,a,b,width,bow,colors,index) {
    const dx=a-x,dy=b-y,len=Math.hypot(dx,dy);
    c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
    const g=grad(0,0,len,width,...colors);
    const p=new Path2D();
    p.moveTo(0,-width*.52);
    p.bezierCurveTo(len*.28,-width+bow,len*.82,bow-width*.90,len,0);
    p.bezierCurveTo(len*.91,width*.46+bow*.4,len*.55,width+bow*1.18,0,width*.48);
    p.closePath();
    paint(p,g,'#ffffff58',.6);
    const spine=new Path2D();
    spine.moveTo(0,0);spine.bezierCurveTo(len*.26,bow,len*.73,bow,len*.97,0);
    paint(spine,null,'#fffdf5b0',.65);
    if(width>10) {
      c.save(); c.clip(p);
      for(let j=0;j<7;j++) {
        const s=.56+.052*j;
        const q=new Path2D();
        q.moveTo(s*len,3*bow*s*(1-s));
        q.quadraticCurveTo((s+.045)*len,bow*.8,(s+.15)*len,bow+width);
        paint(q,null,j===index%7?'#ffffffa8':'#fffaf644',j===index%7?1.6:.42);
      }
      c.restore();
    }
    c.restore();
  }
  const ice=['#2549c3','#69b8ff','#c4faff','#fffffb'];
  const porcelain=['#3585d8','#94cdfa','#fff2de','#ffffff'];
  const silver=['#1548a8','#b2e7ff','#d8fbff','#fff'];
  const sun=['#ff6343','#ffb940','#fff2ad','#fff8e5'];
  const dusk=['#183997','#517ce9','#b2ecff','#ffe8e2'];
  function wing(far,phase) {
    c.save();
    c.translate(far?35:32,far?7:-12);
    // Projection of the two spans as the bird banks over the viewer.
    if(far)c.transform(.97,.055,-.635,-.80,0,0);
    const force=.75+.25*sin(phase*.38)+lift*.58;
    const flap=sin(phase)*force, wrist=sin(phase-.51)*force, tip=sin(phase-1.13)*force;
    const k=far?-1:1;
    const a=-56+19*flap*k, b=-143+22*wrist+6*flap;
    const twist=tip*39*k;
    const length=-17*tip+12*wrist;
    const wingPath=new Path2D();
    wingPath.moveTo(19,6);
    wingPath.bezierCurveTo(12,-55,a+55,b+19,a,b);
    wingPath.quadraticCurveTo(a-74,b+27,-152+twist*.5,-71);
    wingPath.bezierCurveTo(-106,-14,-104,3,-62,14);
    wingPath.closePath();
    paint(wingPath,grad(0,0,a,b,far?'#3254ca':'#b6eeff','#e2fcff','#fff'));
    // Secondaries follow the elbow and overlap the hand.
    for(let i=0;i<12;i++) {
      const f=i/11;
      const u=-69-f*110+twist*f*.5, v=18+f*(b*.53)-sin(f*PI)*9;
      quill(5+a*f*.91,5+b*f*.84,u,v,16+f*11,-11,far?dusk:f<.2?sun:ice,i);
    }
    const tips=[[-199,-85],[-217,-111],[-242,-135],[-248,-168],[-239,-204],[-222,-235],[-194,-261],[-152,-277],[-103,-265]];
    for(let i=0;i<tips.length;i++){
      const f=i/8, [u,v]=tips[i];
      const endX=u+twist*(.64+.36*f)+a*.36, endY=v+length*(.4+.6*f)+b+143;
      const startX=a-6+f*18, startY=b*(.68+f*.22);
      quill(startX,startY,endX,endY,27-f*8,21-f*45,far?i===8?sun:dusk:i===8?sun:i<3?ice:i%2?silver:porcelain,i);
    }
    for(let i=11;i>=0;i--){
      let f=i/11;
      let fx=-86+f*(a-12)-32*sin(f*PI),fy=-3+f*(b-29);
      quill(3+a*.71*f,b*.73*f,fx+twist*f*.28,fy,15+4*f,-15,far?ice:(i%3===1?silver:porcelain),i);
    }
    const shoulder=new Path2D();
    shoulder.moveTo(18,7);shoulder.bezierCurveTo(12,-55,a+49,b+9,a-12,b-9);
    shoulder.quadraticCurveTo(a-37,b-9,a-67,b-18);
    shoulder.bezierCurveTo(a-35,b+28,-93,-10,-66,8);
    shoulder.quadraticCurveTo(-24,26,18,7);
    paint(shoulder,grad(1,b,a-55,-8,'#fffff8','#fff9e5','#efffff','#7dbbfe'),'#fffdfc',1);
    for(let i=0;i<7;i++) {
      let f=(i+.5)/7;
      quill(-13+a*.72*f,-5+b*.86*f,-62+a*.95*f,-6+b*f,11,8,
        ['#fffefd','#f8fcff','#97c5ffba'],i);
    }
    c.restore();
  }
  function bird() {
    const phase=t*2.15+.36*sin(t*1.4)+lift*.96;
    wing(true,phase);
    // Forked streamers and an amber leading edge.
    const swish=sin(t*1.43-.8)*14;
    for(let i=0;i<9;i++){
      const f=i/8;
      quill(-34,1,-176-84*Math.pow(abs(f*2-1),2),-29+86*f+swish,
        12,17+swish*.7,i===0||i===8?sun:i<3?porcelain:ice,i);
    }
    for(let i=0;i<3;i++){
      let p=new Path2D();p.moveTo(-50,13);
      p.bezierCurveTo(-195,20,-200,78+swish,-326-i*26,56+swish*2+i*11);
      paint(p,null,i===1?'#ffcb3a':'#ffffffbb',i===1?2:.9);
    }
    paint('M-148 12 C-84 -1 -47 -38 23 -30 Q65 -28 85 -39 Q123 -62 148 -33 L165 -28 L146 -20 C125 -16 114 6 79 19 Q16 44 -60 20 Q-93 14 -148 12',
      grad(40,-32,38,36,'#ffffec','#fcffff','#b3eaff','#4583e6'));
    paint('M-120 11 Q-66 1 -36 -14 C-21 4 13 22 53 21 Q18 28 -34 16 L-17 24 Q-62 13 -120 11','#5289e4ad');
    paint('M54 -24 C85 -29 91 -50 128 -44 Q116 -56 86 -45 Q99 -47 109 -54 Q85 -51 54 -24','#fffef1');
    paint('M153 -32 L188 -28 Q173 -22 145 -20 Z','#ef5e22');
    paint('M148 -33 L188 -28 L143 -26 Z','#ffbf19');
    paint('M143 -25 Q169 -24 187 -28',null,'#8c341d',.9);
    paint('M146 -25 Q122 -30 85 -20 Q111 -16 126 -21 Q115 -12 105 -11 Q131 -11 146 -25',
      grad(92,-20,138,-24,'#5a9ff8','#2c57b7','#182e6a'));
    paint('M88 -30 Q119 -40 134 -31 Q120 -35 88 -30','#ffd35e');
    dot(129,-26,5.6,'#fdd77c');dot(129,-26,4.6,'#131e42');dot(130,-27,1.65,'white');
    paint('M129 -12 Q106 6 63 5 Q96 14 129 -12','#fffffc');
    for(let i=0;i<5;i++)quill(86-i*9,5,-8-i*13,19+2*sin(i),4,-3,i===0?sun:porcelain,i);
    wing(false,phase);
  }

  function flow() {
    // Contrails on a single spine. Alternate weights evoke the strings of a harp.
    for(let i=-5;i<=5;i++){
      const p=new Path2D();
      p.moveTo(-1560,50+i*9);
      p.bezierCurveTo(-1110,-126+11*i,-760,163+62*sin(t*.65+i*.31),-495,87+i*8);
      p.bezierCurveTo(-317,37+i*2,-262,114+46*sin(t+i*.19),-77,9);
      const tone=i===0?'#ffb408':i===-2?'#fff99a':i===1?'#ff6d30':'#fffffd7d';
      paint(p,null,tone,i===0?4.3:i===1?2.5:.9);
    }
    for(let i=0;i<148;i++){
      const f=i/148, u=-830+f*660;
      const a=17+sin(f*13-2*t)*6;
      const p=new Path2D();
      const v=83+36*sin(f*4.1-.6)+10*cos(t*.72+f*9);
      const r=(a+beat*36)*(.22+.76*abs(sin(f*14+t*.3)**3))*sin(f*51+t*2)*sin(PI*f);
      p.moveTo(u,v-r);p.lineTo(u,v+r);
      paint(p,null,i%7===0?'#ffcd2e':'#ffffffe0',1.35);
    }
    for(let i=0;i<17;i++){
      let [a,b,k]=motes[i];
      const f=(a+t*.038)%1;
      c.save();c.translate(-775+704*f,40+sin(f*5)*70+(b-.5)*180);
      c.rotate(-.4+sin(t+i)*.45);
      c.scale(.4+k,.4+k);
      paint('M-18 1 Q-5 -7 13 0 Q10 2 2 4 L-1 2 L0 4 Q-6 6 -18 1',i%3?'#ffffffe3':'#ffd538');
      c.restore();
    }
  }
  function draw() {
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    const phone=h>w;
    const s=(phone?min(w/536,h/1120):min(w/1110,h/685))*(1-.21*turn);
    const bx=w*((phone?.57:.718)-turn*.389)+s*(x*(phone?11:24)+sin(t*.52)*(phone?9:17));
    const by=h*((phone?.597:.462)+.045*turn)+s*(y*(phone?15:28)+sin(t*1.06)*13-lift*29+sin(t*2.15)*5);
    for(const [a,b,k,r] of motes) {
      const xx=((a+2-t*.009*(.4+k)+x*k*.018)%1+1)%1*w;
      const yy=(b+2+t*.005+sin(t+r*9)*.008)%1*h;
      c.globalAlpha=(.58+.39*sin(k*22+t*1.5));
      if(k>.938)glint(xx,yy,(3+beat*2)*s,'#ffeda8');
      else dot(xx,yy,(.2+r*1.5)*s,k>.61?'#fff':'#ffcf45');
    }
    c.globalAlpha=1;
    c.save();c.translate(bx,by);c.scale(s,s);
    c.rotate(-.275+.049*sin(t*.84)+y*.048-lift*.135);
    flow();
    for (let i=0;i<9;i++){
      const [a,b,k]=motes[i+22];
      c.save();
      c.translate(-550+a*367+sin(t*.32+i)*26,-126+b*95+12*sin(t+i));
      c.rotate(.4*sin(t*.6+i));
      const f=.4+.55*k;
      const u=8+11*sin(t*3.7+i*1.3);
      c.scale(f,f);
      paint('M-19 '+(-u)+' Q-7 '+(-u*.81)+' 0 -2 Q7 '+(-u)+' 20 '+(-u-3)+' Q9 '+(-u*.53)+' 0 4 Q-7 '+(-u*.58)+' -19 '+(-u),'#ffffffdd');
      c.restore();
    }
    bird();c.restore();
    for(const p of sparks) {
      const age=t-p.t;
      c.globalAlpha=max(0,1-age*1.2);
      glint(p.x+p.dx*age,p.y+p.dy*age+age*age*34,p.r*(1+age),p.r>3?'#ffd74d':'white');
    }
    c.globalAlpha=1;
    while(sparks.length&&t-sparks[0].t>.84)sparks.shift();
  }
  function frame(ms) {
    raf=0;if(document.hidden)return;
    const dt=min(.06,(ms-last)*.001);
    if(dt<.015){raf=requestAnimationFrame(frame);return}
    last=ms;
    if(!reduced.matches) {
      t+=dt; x+=(tx-x)*dt*2.6;y+=(ty-y)*dt*2.6;
      lift*=Math.exp(-dt*1.8);
      turn+=((open()?1:0)-turn)*dt*4;
      beat+=(window.skylarkAudio?.level-beat||-beat)*dt*8;
    }
    draw();
    if(!reduced.matches) raf=requestAnimationFrame(frame);
  }
  function start() {
    cancelAnimationFrame(raf);
    w=canvas.clientWidth;h=canvas.clientHeight;
    dpr=min(2,devicePixelRatio,2600/max(w,h));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    if(reduced.matches){turn=open()?1:0;t=x=y=beat=lift=0;sparks.length=0}
    if(!document.hidden) {draw();if(!reduced.matches) raf=requestAnimationFrame(frame)}
  }
  new ResizeObserver(start).observe(canvas);
  document.addEventListener('visibilitychange',start);
  reduced.addEventListener('change',start);
  new MutationObserver(()=>{if(reduced.matches)start()}).observe(document.body,{attributes:true,attributeFilter:['class']});
  let touch, ripple=0;
  const reveal=()=>document.querySelector('[data-open]').click();
  window.addEventListener('pointermove',e=>{
    if(open()||reduced.matches)return;
    tx=e.clientX/w*2-1;ty=e.clientY/h*2-1;
    if(t-ripple>.05&&!e.target.closest('button')) {
      ripple=t;
      sparks.push({x:e.clientX,y:e.clientY,dx:-rand()*48,dy:-rand()*54,r:1+rand()*2.6,t});
    }
  });
  window.addEventListener('click',e=>{
    if(open()||e.target.closest('aside,button'))return;
    window.skylarkAudio?.accent(e.clientX/w);
    if(reduced.matches)return;
    lift=1;
    for(let i=0;i<16;i++)sparks.push({x:e.clientX,y:e.clientY,dx:(rand()-.5)*240,dy:(rand()-.7)*170,r:1+rand()*5,t});
  });
  window.addEventListener('wheel',e=>{if(!e.ctrlKey&&!open()&&e.deltaY>16)reveal()},{passive:true});
  window.addEventListener('touchstart',e=>{touch=e.touches.length===1&&!open()&&!e.target.closest('button,aside')?e.touches[0]:null},{passive:true});
  window.addEventListener('touchend',e=>{
    if(touch&&!open()&&touch.clientY-e.changedTouches[0].clientY>60&&abs(touch.clientX-e.changedTouches[0].clientX)<70)reveal();
    touch=null;
  });
  start();
})();

