// One draggable companion, outside both the page wipe and the portrait studio.
(async () => {
  'use strict';
  const {t}=window.edition;
  const $=s=>document.querySelector(s),body=document.body;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  const key='skylark.hui.11';
  let prefs={};
  try{prefs=JSON.parse(localStorage.getItem(key))||{}}catch{}
  if(!prefs||typeof prefs!=='object'||Array.isArray(prefs))prefs={};
  if(!Number.isFinite(prefs.x)||!Number.isFinite(prefs.y)){delete prefs.x;delete prefs.y}
  function save(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}
  const actions=[
    ['hop',t('蹦一下','Bounce'),'M5 17q7 5 14 0M12 14V3m-5 5 5-5 5 5M4 11v2m16-2v2'],
    ['wave',t('打招呼','Wave'),'M6 18 3 12q0-3 3-1l2 2V5a1.5 1.5 0 0 1 3 0v5-7q1-2 3 0v7-5q2-2 3 0v6-3q3-2 3 1v6q-2 10-14 3Z'],
    ['groove',t('踩节拍','Dance'),'M9 16V6l11-3v11M9 10l11-3M9 16a3.4 2.8 0 1 1-6.8 0A3.4 2.8 0 1 1 9 16m11-2a3.4 2.8 0 1 1-6.8 0A3.4 2.8 0 1 1 20 14'],
    ['walk',t('加油','Cheer'),'M4 5a3 3 0 0 1 6 0v7H4zm0 10h6v1a3 3 0 0 1-6 0zm10-6a3 3 0 0 1 6 0v7h-6zm0 10h6a3 3 0 0 1-6 0Z'],
    ['peek',t('小惊喜','Surprise'),'M2 19h20M5 19v-6a7 7 0 0 1 14 0v6M9 12v2m5-2v2M4 5 2 3m8 0V1'],
    ['nap',t('打个盹','Nap'),'M11 3a9 9 0 1 0 10 11A9 9 0 0 1 11 3zm5 0h5l-5 5h5']
  ];
  const root=document.createElement('aside');
  root.id='hui-pet';root.setAttribute('aria-label',t('站宠惠','Megumi, the site mascot'));
  const label=t('点惠进入试镜间，拖动换位置','Click Megumi for the studio. Drag to move.');
  root.innerHTML=`
    <button id="pet-face" aria-haspopup="dialog" aria-label="${label}">
      <canvas width="420" height="480" aria-hidden="true"></canvas>
    </button>
    <span class="pet-hint" aria-hidden="true">${t('点我试镜 · 拖动换位置','Click for studio · Drag to move')}</span>
    <button id="pet-cues" aria-controls="pet-actions" aria-expanded="false" title="${t('问问惠 · 动作与设置','Ask Megumi · Moves and settings')}" aria-label="${t('问问惠 · 动作与设置','Ask Megumi · Moves and settings')}">
      <svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><circle cx="4" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="16" cy="10" r="1.6"/></svg>
    </button>
    <section hidden id="pet-actions" aria-label="${t('动作与设置','Moves and settings')}">
      <header><i>Megumi</i><span>${t('惠的动作','ON THE RECORD')}</span><button id="pet-close" aria-label="${t('关闭','Close')}">×</button></header>
      <p>${t('点惠进入试镜间 · 拖动或用方向键移动','Click Megumi for the studio. Drag or use arrow keys to move her.')}</p>
      <button id="pet-ask" hidden aria-haspopup="dialog" aria-controls="hui-guide" aria-expanded="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="3"/><path d="M5.5 12A6.5 6.5 0 0 1 12 5.5M18.5 12A6.5 6.5 0 0 1 12 18.5"/></svg>
        <span>${t('问问惠','Ask Megumi')}</span><small>${t('关于他和这个网站','About Enze & the site')}</small><b aria-hidden="true">↗</b>
      </button>
      <div class="pet-steps">${actions.map(([name,title,path])=>`<button data-act="${name}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>${title}</button>`).join('')}</div>
      <footer><button id="pet-random" aria-pressed="${prefs.random!==false}">${t('偶尔动一动','Auto play')}</button><button id="pet-reset">${t('归位','Reset')}</button><button id="pet-hide">${t('收起','Hide')}</button></footer>
    </section>
    <button id="pet-recall" hidden aria-label="${t('叫惠回来','Bring Megumi back')}" title="${t('叫惠回来','Bring Megumi back')}">${t('惠','Megumi')}</button>`;
  body.append(root);
  const face=$('#pet-face'),canvas=face.querySelector('canvas'),cues=$('#pet-cues');
  const menu=$('#pet-actions'),recall=$('#pet-recall'),random=$('#pet-random');
  let sprite;
  try{sprite=await window.createHuiSprite(canvas)}catch{
    face.insertAdjacentHTML('beforeend','<img src="assets/hui-a.webp" alt="" draggable="false">');
  }
  root.dataset.render=sprite?'frames':'still';
  if(!sprite)root.querySelector('.pet-steps').hidden=random.hidden=true;
  const projector=sprite&&window.megumiProjector?.(root,face,reduce);
  const stage=window.huiPerformance(sprite,root,reduce,projector);
  const env={x:0,y:0,w:0,h:0,hover:false,look:0};
  let drag,settling,blocked=false,raf,last=0,next=20,layoutTimer,paused=false,guide;
  function anchor(x,y){
    env.x=clamp(Math.round(x),4,innerWidth-env.w-4);
    env.y=clamp(Math.round(y),4,innerHeight-env.h-4);
    root.classList.toggle('hint-below',env.y<45);
    const mid=env.x+env.w/2;
    root.style.setProperty('--hint-x',(clamp(mid,122,innerWidth-122)-env.x)+'px');
    root.style.left=env.x+'px';root.style.top=env.y+'px';
    guide?.position();
  }
  function remember(){
    prefs.x=env.x/Math.max(1,innerWidth-env.w);
    prefs.y=env.y/Math.max(1,innerHeight-env.h);save();
  }
  // Recalculate obstacles on navigation, scroll and release, never in the animation loop.
  function obstacles(home){
    const host=home?$('.hero'):$('#pages');
    const list=[];
    for(const el of host.querySelectorAll('button, a, input, label, select, [role="button"], summary, .bar, .noc-top, .noc-player, .noc-right, .noc-identity, .noc-foot, .noc-folio, h1, h2, .words, .narrative, .controls, .playhead, .aside-note, .cv-sheet, .resume-head, .nt-reader, .nt-gate')){
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height||r.bottom<=0||r.right<=0||r.left>=innerWidth||r.top>=innerHeight||el.closest('[hidden]'))continue;
      const art=el.matches('.vinyl,.jacket');
      if(art){
        // Use fixed stage geometry. The record itself tilts continuously.
        const a=$('.stage'),w=a.offsetWidth;
        const x=a.offsetLeft-w/2,y=a.offsetTop-a.offsetHeight/2;
        const vinyl=el.matches('.vinyl');
        list.push({l:x+w*(vinyl ? .57 : .065),r:x+w*(vinyl ? .918 : .59),t:y+w*.249,b:y+w*(vinyl ? .683 : .78),art});
        continue;
      }
      const soft=el.matches('.noc-identity,.noc-foot,.noc-folio');
      const pad=3;
      list.push({l:r.left-pad,r:r.right+pad,t:r.top-pad,b:r.bottom+pad,soft,art});
    }
    return list;
  }
  function dock(){
    if(drag||paused)return;
    const W=innerWidth,H=innerHeight,home=body.dataset.page==='home';
    const compact=!home&&(W<1100||H<580);
    const tight=W<700||H<480,hidden=prefs.hide,boxes=obstacles(home);
    let size=hidden?44:tight?clamp(Math.min(.284*W,.26*H),86,120):clamp(Math.min(.14*W,.224*H),114,197);
    if(!home&&!hidden)size*=tight ? .84 : .8;
    const portrait=home&&W<=960&&W<H;
    const inner=home?(tight ? .96 : .846):.99;
    const rail=home&&$(portrait?'.noc-player':'.noc-right').getBoundingClientRect();
    if(portrait&&!hidden&&tight)size=clamp(W-rail.right-10,78,size);
    let best=Infinity,bx,by,bw,bh;
    // A manually chosen corner may be shallower than the default spot beside the player.
    const factors=portrait&&tight&&prefs.x!=null?[1,.81,.65,.54,.48]:[1,.81,.65];
    for(const factor of hidden?[1]:factors){
      const w=Math.round(size*factor),h=hidden?w:Math.round(w*8/7);
      const tx=(prefs.x??inner)*(W-w);
      const restingY=home?rail.top-h+(portrait?(tight?rail.height+4:7):-5):.96*(H-h);
      const ty=prefs.y!=null?prefs.y*(H-h):restingY;
      const xs=[tx,5,W-w-5],ys=[ty,5,H-h-5];
      for(const a of boxes){xs.push(a.l-w-1,a.r+1);ys.push(a.t-h-1,a.b+1)}
      for(const xx of new Set(xs))for(const yy of new Set(ys)){
        const x=Math.round(xx),y=Math.round(yy);
        if(x<4||x>W-w-4||y<4||y>H-h-4)continue;
        let score=Math.hypot(x-tx,y-ty)+(1-factor)*Math.min(W,H)*.8;
        if(score>=best)continue;
        for(const a of boxes){
          const overlap=Math.max(0,Math.min(x+w,a.r)-Math.max(x,a.l))*Math.max(0,Math.min(y+h,a.b)-Math.max(y,a.t));
          if(overlap)score+=(a.soft?(prefs.x==null?170:18):a.art?300:10000)*(1+overlap/(w*h));
          if(score>=best)break;
        }
        if(score<best){best=score;bx=x;by=y;bw=w;bh=h}
      }
      if(best<150)break;
    }
    // In text-heavy views reserve a perch next to the navigation.
    // A usable manual position takes precedence until content scrolls below it.
    const perch=compact&&(prefs.x==null||best>80);
    if(perch){
      const bar=$('.bar').getBoundingClientRect();
      const span=Math.min(90,W-bar.right-4);
      bw=hidden?40:span;bh=hidden?40:Math.min(bar.height-5,span*.92);
      bx=Math.round(bar.right+(W-bar.right-bw)/2);by=(bar.height-bh)/2;
    }
    env.w=bw;env.h=bh;
    root.classList.toggle('perched',perch&&!hidden);
    root.classList.toggle('small',bw<96&&!perch);
    root.style.width=bw+'px';root.style.height=bh+'px';
    anchor(bx,by);
    if(!menu.hidden)placeMenu();
  }
  function placeMenu(){
    const {x,y,w,h}=env,m=menu.offsetWidth,n=menu.offsetHeight;
    if(innerWidth<=600&&innerHeight>=500){
      menu.style.left='8px';
      menu.style.top=(y>innerHeight-n-12&&y>n+12?7:innerHeight-n-7)+'px';
      return;
    }
    if(y>n+18&&innerWidth>=820){
      menu.style.left=clamp(x+w/2-m/2,8,innerWidth-m-8)+'px';
      menu.style.top=y-n-10+'px';return;
    }
    const side=x>=m+18?x-m-10:x+w+m+18<=innerWidth?x+w+10:x+w/2-m/2;
    const top=side<x-m||side>x+w?y+(h-n)/2:y>n+18?y-n-10:y+h+9;
    menu.style.left=clamp(side,8,innerWidth-m-8)+'px';
    menu.style.top=clamp(top,7,innerHeight-n-7)+'px';
  }
  function close(focus=true){
    if(menu.hidden)return;
    menu.hidden=true;cues.setAttribute('aria-expanded','false');
    if(focus)cues.focus({preventScroll:true});
  }
  function roll(){next=16+16*Math.random()}
  function play(name){
    roll();stage.play(name);wake();
  }
  function tick(now){
    raf=0;
    if(paused||prefs.hide)return;
    const elapsed=last?now-last:16;
    // Continuous travel follows the display refresh rate, including takeoff and landing.
    if(elapsed>0){
      const dt=Math.min(.09,elapsed/1000);last=now;
      if(!reduce.matches&&stage.motion==='idle'&&!drag&&!env.hover&&menu.hidden&&prefs.random!==false&&!guide?.visible()){
        next-=dt;
        if(next<0){
          const pool=window.skylarkAudio.playing?['groove','peek','groove','hop']:['nap','peek','hop','wave','walk'];
          stage.play(pool[Math.floor(Math.random()*pool.length)]);roll();
        }
      }
      stage.frame(dt,env.hover&&menu.hidden,prefs.random!==false,menu.hidden?env.look:0);
    }
    if(!reduce.matches||stage.motion!=='idle')raf=requestAnimationFrame(tick);
  }
  function wake(){if(!raf&&!paused&&!prefs.hide){last=0;raf=requestAnimationFrame(tick)}}
  function display(){
    close(false);
    const off=!!prefs.hide;
    root.classList.toggle('away',off);
    face.hidden=cues.hidden=off;recall.hidden=!off;
    dock();play('idle');
  }
  // Avoid fetching all six films when someone just wants to move or hide her.
  function anticipate(e){
    const action=e.target.closest('[data-act]');
    if(action)projector?.warm(action.dataset.act);
  }
  for(const kind of ['pointerover','pointerdown','focusin'])menu.addEventListener(kind,anticipate);
  if(window.createHuiGuide){
    const ask=$('#pet-ask');
    guide=window.createHuiGuide({root,cues,ask,react(name){
      if(!reduce.matches&&!paused&&!drag&&sprite&&!prefs.hide&&actions.some(([id])=>id===name))play(name);
    }});
    ask.hidden=false;
    ask.onclick=()=>{close(false);guide.open()};
  }
  cues.onclick=()=>{
    guide?.close(false);
    if(!menu.hidden)return close();
    menu.hidden=false;cues.setAttribute('aria-expanded','true');placeMenu();roll();
    menu.querySelector(guide?'#pet-ask':sprite?'[data-act]':'#pet-close').focus({preventScroll:true});
  };
  menu.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.act){close();play(b.dataset.act)}
    if(b.id==='pet-close')close();
    if(b===random){
      prefs.random=prefs.random===false;save();roll();random.setAttribute('aria-pressed',String(prefs.random));
    }
    if(b.id==='pet-reset'){
      delete prefs.x;delete prefs.y;save();close();dock();play('idle');
    }
    if(b.id==='pet-hide'){prefs.hide=true;save();display();recall.focus({preventScroll:true})}
  };
  recall.onclick=()=>{prefs.hide=false;save();display();face.focus({preventScroll:true})};
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!cues.contains(e.target))close(false)},true);
  document.addEventListener('focusin',e=>{if(!root.contains(e.target))close(false)});
  root.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='Escape'&&!menu.hidden){e.preventDefault();close();return}
    const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
    if(!dir)return;
    e.preventDefault();
    if(!menu.hidden){
      const choices=[...menu.querySelectorAll('button')].filter(button=>!button.closest('[hidden]'));
      choices[(choices.indexOf(e.target)+(dir[0]||dir[1]*3)+choices.length)%choices.length].focus();
    }else{
      const step=e.shiftKey?48:14;
      anchor(env.x+dir[0]*step,env.y+dir[1]*step);remember();dock();roll();
    }
  });
  face.onclick=e=>{
    if(blocked&&e.detail){blocked=false;return}
    const box=face.getBoundingClientRect();
    play('idle');window.openHui(face);
    const room=$('dialog.hui-room');
    room.style.setProperty('--px',box.left+box.width/2+'px');
    room.style.setProperty('--py',box.top+box.height/2+'px');
    room.classList.add('pet-entrance');
    room.addEventListener('close',()=>room.classList.remove('pet-entrance'),{once:true});
  };
  // Chromium can discard the compatibility click just after a touch drag.
  // Consume a real, stationary tap on either target once, retaining native keyboard clicks.
  for(const button of [face,cues]){
    let tap;
    button.addEventListener('touchstart',e=>{tap=e.touches.length===1?e.touches[0]:null},{passive:true});
    button.addEventListener('touchmove',e=>{
      const p=e.touches[0];
      if(button===face&&e.cancelable)e.preventDefault();
      if(tap&&Math.hypot(p.clientX-tap.clientX,p.clientY-tap.clientY)>=6)tap=null;
    },{passive:false});
    button.addEventListener('touchend',e=>{
      if(!tap||e.touches.length||!e.cancelable)return;
      e.preventDefault();tap=null;
      if(button===cues||!blocked)button.click();
    },{passive:false});
  }
  face.addEventListener('pointerdown',e=>{
    if(drag||!e.isPrimary||e.button!==0)return;
    blocked=false;roll();
    if(settling?.playState==='running'){
      const box=root.getBoundingClientRect();
      settling.cancel();anchor(box.x,box.y);
    }
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:env.x,top:env.y,time:e.timeStamp};
    face.setPointerCapture(e.pointerId);
  });
  document.documentElement.addEventListener('pointerleave',()=>{env.hover=false;env.look=0});
  document.addEventListener('pointermove',e=>{
    if(!drag){
      const dx=e.clientX-env.x-env.w/2,dy=e.clientY-env.y-env.h*.42;
      const distance=Math.hypot(dx,dy);
      env.hover=e.pointerType!=='touch'&&distance<env.w*1.8;
      env.look=e.pointerType==='mouse'?clamp(dx/env.w,-1,1)*clamp(2.5-distance/env.w,0,1):0;
      return;
    }
    if(e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!blocked&&Math.hypot(dx,dy)<6)return;
    if(!blocked){
      blocked=true;env.look=0;play('drag');
    }
    const {x,y,w,h}=env;
    anchor(drag.left+dx,drag.top+dy);
    stage.pull((env.x-x)/w,(env.y-y)/h,e.timeStamp-drag.time);
    drag.time=e.timeStamp;
  },{passive:true});
  function release(e){
    if(!drag||(e.pointerId!=null&&e.pointerId!==drag.id))return;
    const id=drag.id;drag=null;
    if(face.hasPointerCapture(id))face.releasePointerCapture(id);
    if(blocked){
      if(e.type==='pointerup')remember();
      const {x,y}=env;
      dock();play('land');
      if(!reduce.matches&&(x!==env.x||y!==env.y)){
        settling=root.animate([{left:x+'px',top:y+'px'},{left:env.x+'px',top:env.y+'px'}],
          {duration:178,easing:'cubic-bezier(.22,.75,.28,1)'});
      }
    }
    env.hover=false;
  }
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])face.addEventListener(kind,release);
  window.addEventListener('blur',release);
  function layout(){
    clearTimeout(layoutTimer);layoutTimer=setTimeout(dock,95);
  }
  function sync(){
    paused=document.hidden||!!$('dialog[open]');
    if($('dialog[open]'))guide?.close(false);
    if(paused){projector?.stop();cancelAnimationFrame(raf);raf=0;close(false)}
    else {dock();wake();layout()}
  }
  const watch=new MutationObserver(sync);
  watch.observe(body,{subtree:true,attributes:true,attributeFilter:['open','data-page']});
  window.addEventListener('resize',layout);
  $('#pages').addEventListener('click',layout);
  window.addEventListener('hashchange',layout);
  document.addEventListener('scroll',layout,{capture:true,passive:true});
  document.addEventListener('visibilitychange',sync);
  $('.hero').addEventListener('coverchange',sync);
  reduce.addEventListener('change',()=>play(drag&&blocked?'drag':'idle'));
  document.fonts.ready.then(layout);
  display();sync();root.dataset.ready='true';
})();
