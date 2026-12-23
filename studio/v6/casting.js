(() => {
  'use strict';
  const $=s=>document.querySelector(s),body=document.body;
  const {en,t}=window.edition;
  if(en){
    document.title='Megumi · ZNZSKYLARK';
    $('#leave').textContent='← Back';
    $('nav').setAttribute('aria-label','Choose a view');
    $('nav [data-series="portrait"]').textContent='Portraits';
    $('nav [data-series="cover"]').textContent='Cover';
    $('.takes').setAttribute('aria-label','Choose a portrait');
    const greeting='I’m Megumi, Enze’s site mascot.';
    $('.story p').textContent=$('.hello').textContent=greeting;
    $('#smile').textContent='Wink';
    $('.mark span').textContent='Side B';
    $('h1').textContent='Megumi';
  }
  const still=$('#still'),art=$('#art');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const cover='assets/hui-a.webp',takes=[...document.querySelectorAll('[data-take]')];
  const portraits=[
    [t('我在听','All ears'),t('惠向前探身，托着脸颊笑了起来。','Megumi leans in, chin in hand.'),'assets/hui-af.webp'],
    [t('靠近一点','A little closer'),t('惠歪着头，抬手轻轻扶住耳机。','Megumi tilts her head and adjusts her headphones.'),'assets/hui-bf.webp'],
    [t('回头见','See you'),t('惠捻着一缕金发，回头望向镜头。','Megumi looks back, twirling a lock of hair.'),'assets/hui-cf.webp']
  ];
  takes.forEach((el,i)=>el.setAttribute('aria-label','ABC'[i]+' · '+portraits[i][0]));
  const models=[
    ['assets/hui/mesh.local.js','HUI_D_MESH'],
    ['assets/hui-b/mesh.local.js','HUI_B_MESH'],
    ['assets/hui-c/mesh.local.js','HUI_C_MESH']
  ].map(([src,key],i)=>{
    const surface=i?$('canvas').cloneNode(false):$('canvas');
    surface.dataset.model=i;
    surface.addEventListener('webglcontextlost',()=>fallback(i));
    return {src,key,surface};
  });
  let index=0,onCover=false,canvas=$('canvas'),close=false,running=!media.matches,disposed=false;
  let frame,stamp=0,clock=0,wink=null,dx=0,dy=0,mx=0,my=0,eyeX=0,eyeY=0,sway=0;
  const limit=n=>Math.min(1,Math.max(-1,n));
  const resetPointer=()=>{dx=dy=0};
  function back(){
    if(parent!==window)parent.postMessage({type:'skylark-close'},'*');
    else location.href=en?'nocturne.html?lang=en':'nocturne.html';
  }
  function zoom(value){
    close=value;body.classList.toggle('close',value);
    $('#zoom').textContent=value?(onCover?t('看全身','Full view'):t('看半身','Portrait')):t('看近景','Zoom in');
    art.setAttribute('aria-label',$('#zoom').textContent);
    controls();
  }
  function controls(){
    const {renderer,failed}=models[index];
    const active=!onCover&&!!renderer&&!failed;
    canvas.hidden=!active;still.hidden=active;
    $('#motion').hidden=$('#smile').hidden=!active;
    $('#motion').textContent=running?t('暂停动作','Pause'):t('开始动作','Play');
    $('#status').textContent=onCover?t('唱片封面','Cover'):failed?t('静态立绘','Still'):!active?t('准备试镜','Loading'):running?t('动态试镜','Live'):t('动作已暂停','Paused');
    $('#title').textContent=onCover?t('迎风','Headwind'):portraits[index][0];
    const hint=matchMedia('(pointer:coarse)').matches?t('轻拖画面，左右滑动换一张。','Drag or swipe to switch.'):t('移动指针看她的视线，点头像换一张。','Move the pointer or choose a portrait.');
    $('#note').textContent=onCover?t('白袜、格裙，跑起来就藏不住的蓝色发梢。','Blue streaks trail behind her as she runs.'):
      failed||!running?portraits[index][1]:
      close?t('换一张立绘，也能接着看近景。','Pick another close-up.'):hint;
  }
  function fallback(i){
    const slot=models[i];
    slot.failed=true;slot.renderer?.destroy();slot.renderer=null;
    if(i===index){cancelAnimationFrame(frame);controls()}
  }
  // Eyes lead, the head follows, loose hair settles last.
  function draw(now){
    const {renderer}=models[index];
    if(onCover||!renderer||document.hidden)return;
    const dt=stamp?Math.min(.06,Math.max(0,(now-stamp)/1000)):.03;
    if(dt<.027){frame=requestAnimationFrame(draw);return}
    stamp=now;
    if(running)clock+=dt;
    const t=clock;
    const ease=speed=>1-Math.exp(-dt*speed);
    if(running){
      eyeX+=(dx-eyeX)*ease(16);eyeY+=(dy-eyeY)*ease(16);
      mx+=(dx-mx)*ease(6);my+=(dy-my)*ease(6);
      sway+=(mx-sway)*ease(3);
    }
    const action=wink===null?1:Math.max(0,Math.min(1,(now-wink)/730));
    if(action>=1)wink=null;
    const smile=wink===null?0:Math.sin(Math.PI*action);
    const blink=!running?1:Math.min(1,Math.abs(t%5.67-2.82)*7.9,Math.abs(t%9.47-6.97)*9.5);
    try{
      renderer.render({
        ParamBreath:(1-Math.cos(t*1.71))*.45,
        ParamAngleX:4.6*mx+.81*Math.sin(t*.73),
        ParamAngleY:my*2.8+.55*Math.sin(t*1.41)-smile*.45,
        ParamAngleZ:-1.55*mx+.55*Math.sin(.86*t)+.78*smile,
        ParamEyeBallX:eyeX*.59,ParamEyeBallY:eyeY*.44,
        ParamEyeLOpen:blink,ParamEyeROpen:Math.min(blink,Math.max(0,1-smile*1.42)),
        ParamMouthForm:.12+.72*smile,ParamMouthOpenY:.16+.61*smile,
        ParamHairSwayX:.82*Math.sin(t*1.49)+.52*sway,
        ParamHairBackSway:2.58*Math.sin(t*1.31)+1.52*sway
      });
    }catch{return fallback(index)}
    if(running||wink!==null)frame=requestAnimationFrame(draw);
  }
  function restart(){
    cancelAnimationFrame(frame);stamp=0;controls();
    draw(performance.now());
  }
  // Decode each mesh only on first selection. A late load must never replace another take.
  function loadModel(i){
    const slot=models[i];
    if(slot.loading||slot.failed)return;
    slot.loading=new Promise((ok,bad)=>{
      const script=document.createElement('script');
      script.src=slot.src;script.onload=ok;script.onerror=bad;
      document.head.append(script);
    }).then(()=>{
      const model=window[slot.key];
      if(model?.canvas.width!==slot.surface.width||model.canvas.height!==slot.surface.height)
        throw Error('Unexpected portrait size');
      return window.createHuiRenderer(slot.surface,model);
    }).then(instance=>{
      if(disposed||slot.failed)return instance.destroy();
      slot.renderer=instance;
      if(index===i&&!onCover)restart();
    }).catch(()=>fallback(i));
  }
  function select(mode,choice=index){
    const keepClose=close&&!onCover&&mode==='portrait';
    index=(choice+takes.length)%takes.length;
    onCover=mode==='cover';
    if(canvas!==models[index].surface){
      canvas.replaceWith(models[index].surface);
      canvas=models[index].surface;
    }
    body.dataset.series=mode;body.dataset.which=index;
    for(const b of document.querySelectorAll('nav button'))
      b.setAttribute('aria-pressed',String(b.dataset.series===mode));
    takes.forEach((b,i)=>b.setAttribute('aria-pressed',String(!onCover&&index===i)));
    const [title,desc,src]=portraits[index];
    still.src=onCover?cover:src;
    still.alt=onCover?t('唱片封面上的惠正迎风跑来','Megumi running into the wind'):desc;
    $('#other').src=onCover?src:cover;
    $('#flip').setAttribute('aria-label',onCover?t('回到立绘 · ','Portrait · ')+title:t('切换到唱片封面','See album cover'));
    wink=null;zoom(!!keepClose);resetPointer();restart();
    if(!onCover)loadModel(index);
    if(!media.matches)art.animate([{opacity:.45,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:300,easing:'ease-out'});
  }
  function turn(dir){
    const focus=document.activeElement,change=focus.matches('[data-take],#motion,#smile');
    select('portrait',onCover?index:index+dir);
    if(change)takes[index].focus({preventScroll:true});
  }
  takes.forEach((b,i)=>b.onclick=()=>select('portrait',i));
  for(const b of document.querySelectorAll('nav button'))b.onclick=()=>select(b.dataset.series);
  $('#leave').onclick=back;$('#flip').onclick=()=>select(onCover?'portrait':'cover');
  $('#zoom').onclick=()=>zoom(!close);
  $('#motion').onclick=()=>{running=!running;wink=null;restart()};
  $('#smile').onclick=()=>{
    wink=performance.now();
    if(!media.matches)$('#flip').animate([{rotate:'0deg'},{rotate:'-9deg'},{rotate:'4deg'},{rotate:'0deg'}],{duration:690});
    restart();
  };
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.key==='Escape'){e.preventDefault();back()}
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
  });
  let start,drag=false;
  art.onpointerdown=e=>{if(!e.isPrimary)return;start=[e.clientX,e.clientY,e.pointerId];drag=false};
  art.onclick=e=>{if(!drag||!e.detail)zoom(!close);drag=false};
  document.addEventListener('pointermove',e=>{
    if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)drag=true;
    if(onCover||!running)return;
    dx=limit(2.6*e.clientX/innerWidth-1.3);
    dy=limit(.98-2.5*e.clientY/innerHeight);
  },{passive:true});
  for(const type of ['pointerup','pointercancel'])document.addEventListener(type,e=>{
    if(start&&e.pointerId===start[2]){
      const x=e.clientX-start[0],y=e.clientY-start[1];
      if(type==='pointerup'&&e.pointerType==='touch'&&Math.abs(x)>54&&Math.abs(x)>Math.abs(y)*1.6){
        drag=true;turn(x<0?1:-1);
      }
      start=null;
    }
    if(e.pointerType==='touch')resetPointer();
  });
  document.documentElement.addEventListener('pointerleave',resetPointer);
  media.addEventListener('change',()=>{running=!media.matches;wink=null;restart()});
  document.addEventListener('visibilitychange',restart);
  window.addEventListener('pagehide',e=>{if(!e.persisted){disposed=true;cancelAnimationFrame(frame);models.forEach(slot=>slot.renderer?.destroy())}});
  select(location.hash==='#q'?'cover':'portrait',location.hash==='#a'?0:location.hash==='#b'?1:2);
})();
