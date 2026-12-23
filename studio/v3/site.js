// The three covers share one reading surface, catalogue and sound desk.
(() => {
  'use strict';
  const body=document.body, design=body.dataset.design;
  const hero=document.querySelector('main.hero');
  const pages=document.getElementById('pages');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const $=(s,root=document)=>root.querySelector(s);
  const $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
  const clamp=t=>Math.min(1,Math.max(0,t));
  const letter=[
    '写在作品之前',
    '你好，我是周恩泽。<br>也可以叫我 Skylark。',
    '看动画时，我常常会去听一句台词里很短的停顿。换个地方停，角色的心情好像也跟着变了。这大概是我喜欢配音和表演的原因。',
    '做毕业设计时，我把这个问题带到了屏幕上。声音里的哪一点变化，应该让一个角色抬头，或者稍微笑一下？'
  ];
  const tracks={scene:'云雀来信',reel:'折光',folio:'午后磁带'};
  const works=[
    {name:'语音驱动 3D 虚拟人',kind:'毕业设计',date:'2025.09 — 2026.04',art:'assets/voice.webp',caption:'动漫角色概念图',tint:'#103f64',alt:'雨夜霓虹灯下，一位银发动漫角色回过头来',text:'让动漫角色说「慢」和「看」，嘴唇开始的动作并不一样。我把音素映射到相应的口型，再让声音的韵律影响表情和头部姿态。',how:'我在 Blender 里做了头部模型和表情形变，在 Unity 中接入对话和语音合成，让角色边说边动。',role:'头部建模、表情与实时动画'},
    {name:'Persona Storm',kind:'Game Jam',date:'2024.09',art:'../v2/posters/storm.svg',caption:'游戏概念海报',tint:'#691920',alt:'两张剧场面具与红橙色风暴的概念插画',text:'一场限时游戏创作里，我同时做程序和玩法策划。哪一个事件先触发，界面怎样跟上，声音又该在哪一刻响起，都影响玩家对这次操作的理解。',how:'我参与设计核心玩法与事件系统，负责实现核心事件逻辑，也参与了界面、音乐和音效的制作。',role:'玩法策划、程序、界面与声音'},
    {name:'Comfy Workbench',kind:'创作工具',date:'2026',art:'assets/bench.webp',caption:'原版创作面板 · 示例输入',tint:'#12416e',alt:'Comfy Workbench 创作面板和四芒星线条版画',text:'反复改图时，最怕找到满意的一张，却忘了上一轮到底动过哪些参数。我想把每次尝试都留在图的旁边。',how:'我把本地 ComfyUI 的生成流程接进一个工作台。网页、命令行和文件夹共用同一套 Python 逻辑，方便回看参数、保存版本和比较结果。',role:'工作流设计与本地工具开发'}
  ];
  const play=(extra='')=>'<button type="button" class="play" data-reprise data-on="暂停'+extra+'" data-off="播放'+extra+'" aria-pressed="false"><span data-sound-label>播放'+extra+'</span></button>';
  pages.innerHTML=`
    <nav class="folio-nav" aria-label="站内导航">
      <button data-home>首页</button>
      <button data-go="bio">自述</button>
      <button data-go="work">作品</button>
      <button data-go="sound">录音室</button>
      ${play('配乐')}
    </nav>
    <article data-view="bio" hidden aria-labelledby="story">
      <div class="letter">
        <figure class="portrait"><img alt=""><figcaption class="foil">Enze Zhou</figcaption></figure>
        <div class="prose">
          <span class="eyebrow">${letter[0]}</span>
          <h2 id="story">${letter[1]}</h2>
          <p>${letter[2]}</p>
          <p>我本科在<strong>西交利物浦大学</strong>读信息与计算科学，现在在<strong>杜克大学</strong>读电子与计算机工程硕士，关注机器学习与人工智能。</p>
          <p>${letter[3]}</p>
          <div class="sign"><span class="foil">Skylark</span><button class="next-link" data-go="work">看我的作品</button></div>
        </div>
      </div>
    </article>
    <section data-view="work" hidden aria-label="作品选集">
      <div class="portfolio">
        <figure class="cover">
          <img width="800" height="800" alt="">
          <figcaption><span data-caption></span><span data-period></span></figcaption>
        </figure>
        <div class="work-copy">
          <span class="eyebrow"></span>
          <h2 data-project aria-live="polite"></h2>
          <p data-what></p><p data-how></p><p class="credit"></p>
          <div class="chooser">
            <button data-prev aria-label="上一件作品">←</button>
            <span class="counter"></span>
            <button data-next aria-label="下一件作品">→</button><button class="next-link" data-related></button>
          </div>
        </div>
      </div>
    </section>
    <section data-view="sound" hidden aria-labelledby="tape-title">
      <div class="studio-art">
        <img id="studio" src="../v1/assets/tape.png" alt="午后阳光下的开盘录音机">
      </div>
      <div class="studio-copy">
        <span class="eyebrow">Skylark　/　声音手记</span>
        <h2 id="tape-title">午后录音室</h2>
        <div class="cue-list" role="group" aria-label="选择声音手记">
          <button data-cue="0">01　角色</button>
          <button data-cue="1">02　游戏</button>
          <button data-cue="2">03　对谈</button>
        </div>
        <div class="cue-text" aria-live="polite"><h3></h3><p></p></div>
        <div class="studio-keys">
          <button data-listen aria-pressed="false"><span data-label></span>
            <span class="wave" aria-hidden="true"></span>
          </button>
          <button data-book class="next-link">翻开台本</button>
        </div>
        <span class="studio-hint">本页合成示范，非本人录音或项目原声。<br>点卷盘听《${tracks[design]}》，播放时可拨动卷盘加音。</span>
      </div>
      <dialog id="script" aria-labelledby="script-title">
        <div class="book">
          <div class="book-head"><span>午后录音室　/　声音手记</span><button data-shut autofocus>合上台本</button></div>
          <h3 id="script-title"></h3>
          <small></small><p data-lines></p><p data-note></p>
          <button class="next-link" data-source></button>
        </div>
      </dialog>
    </section>`;
  pages.insertAdjacentHTML('beforeend','<svg class="seam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" stroke-width="4" stroke="currentColor" fill="none"/></svg>');
  const edgeLight=$('.seam path',pages);
  const book=$('#script');
  const views=$$('[data-view]',pages);
  const back=$('[data-home]',pages);
  const current=()=>body.dataset.page;
  const bio=$('[data-go=bio]',hero);
  let project=+hero.dataset.active,origin=bio,progress=0,raf=0,hand,animating=false;

  const notes=[
    ['一句话，从嘴唇开始','做虚拟人的时候，我先让嘴形跟上发音，再试着让角色跟着语气抬头。听听这三个元音，哪一个最像在微笑？',
     '毕业设计 · 口型练习','啊　下颌打开。\n哦　嘴唇向前收圆。\n咿　嘴角轻轻向两侧拉开。',
     '说话时，嘴形和语气可以分开处理。我在 Blender 里做表情形变，再在 Unity 里把音素接到对应的口型，把韵律接到表情和头部动作。这里用合成元音示意嘴形的变化。','4.7'],
    ['按下去，风暴来了','做 Persona Storm 时，我既写事件逻辑，也参与界面和音效制作。把画面关掉，光听声音，能听出哪一步触发了事件吗？',
     'Persona Storm · 音效分镜','选中　一个很短的亮音。\n确认　几颗音依次上行。\n事件　风声卷进来，金属声落下。',
     '选中和确认离得很近，短音可以告诉玩家光标刚刚移动，较完整的音型再告诉他选择已经生效。这组声音是为这里重新设计的例子。','5.0'],
    ['把论文读成两个人的对话','我做过一个把文章改成多人对谈的项目。这里让两件乐器分别当提问者和回答者。听听后一句是从哪里接上来的。',
     '多角色对话音频生成 · 改写示例','甲　「这张图说明模型更好了吗？」\n乙　「先等等，它们用的是同一份测试数据吗？」',
     '我用语言模型把文章改写成多方对谈，给不同说话人安排声音，再分段合成和检查音频。这次用簧管和钟琴来演示轮到谁说话，后一件乐器从前一句的尾音接起。','5.6']
  ];
  const listen=$('[data-listen]'),wave=$('.wave'),sound=$('[data-sound]');
  const related=$('[data-related]'),source=$('[data-source]');
  let cue=0,run=0,listening=false,tick=0;
  for(let n=0;n<36;n++){
    const bar=document.createElement('i');
    bar.style.height=Math.round(15+75*Math.abs(Math.sin(n*.27)*Math.cos(n*1.2)))+'%';
    wave.append(bar);
  }
  function paintProgress(value){
    Array.from(wave.children).forEach((bar,i)=>bar.classList.toggle("heard",i<36*value));
  }
  function resetSound(ended=false){
    run++;cancelAnimationFrame(tick);listening=false;
    if(!ended)window.cues?.stop();
    listen.setAttribute('aria-pressed','false');
    $('[data-label]').textContent=(ended?'重听':'试听')+' '+notes[cue][5]+' s';
    paintProgress(ended?1:0);
    wave.style.transform='';
  }
  function showNote(i){
    cue=i;
    resetSound();
    const n=notes[i];
    $$('[data-cue]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    for(const [sel,k] of [['.cue-text h3',0],['.cue-text p',1],['#script-title',0],['.book small',2],['[data-lines]',3],['[data-note]',4]])$(sel).textContent=n[k];
    source.textContent=i===2?'读我的自述':'查看这件作品';
  }
  $$('[data-cue]').forEach(b=>b.onclick=()=>showNote(+b.dataset.cue));
  $$('[data-sound],[data-reprise]').forEach(b=>b.addEventListener('click',()=>resetSound()));
  listen.onclick=async()=>{
    if(listening)return resetSound();
    if(body.classList.contains('playing'))sound.click();
    const step=++run;
    listening=true;
    listen.setAttribute('aria-pressed','true');
    $('[data-label]').textContent='停止试听';
    try{
      await window.cues.play(cue,()=>{if(step===run)resetSound(true)});
      const draw=()=>{
        if(step!==run)return;
        paintProgress(window.cues.progress());
        if(!still.matches)wave.style.transform='scaleY('+(.8+window.cues.level())+')';
        tick=requestAnimationFrame(draw);
      };
      draw();
    }catch{
      if(step===run){resetSound();$('[data-label]').textContent='重试播放'}
    }
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)resetSound()});
  showNote(0);
  related.onclick=()=>{showNote(project);enter('sound')};
  source.onclick=()=>{
    book.close();
    if(cue===2)enter('bio');
    else{select(cue);enter('work')}
  };

  const picks=$$('[data-pick]',hero);
  const focusArt=$('.stage,.scene-frame-wrap,.folio-fan',hero);
  function select(i){
    project=(i+works.length)%works.length;
    const w=works[project];
    hero.dataset.active=String(project);
    $('[data-current-title]',hero).textContent=w.name;
    picks.forEach((b,j)=>{if(project===j)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
    focusArt.setAttribute('aria-label','查看作品 · '+w.name);
    $('.portrait img').src=w.art;
    hero.dispatchEvent(new CustomEvent('selection',{detail:project}));
  }
  select(project);
  function displayWork(index){
    select(index);
    related.hidden=project===2;
    related.textContent=project===0?'试听口型':'试听音效';
    const w=works[project], pic=$('.cover img',pages);
    pic.alt=w.alt;pic.src=w.art;$('[data-caption]').textContent=w.caption;
    pages.style.setProperty('--glow',w.tint);
    for(const [sel,value] of [['[data-period]',w.date],['.work-copy .eyebrow',w.kind],['[data-project]',w.name],['[data-what]',w.text],['[data-how]',w.how],['.credit',w.role],['.counter','0'+(project+1)+' / 03']]){
      $(sel,pages).textContent=value;
    }
    if(!still.matches&&current()==='work'){
      pic.animate([{opacity:.38,transform:'translateX(14px)'},{opacity:1,transform:'none'}],{duration:440,easing:'ease-out'});
      $('[data-project]',pages).animate([{opacity:.3},{opacity:1}],{duration:425});
    }
  }
  function prepare(view){
    if(view!=='sound')resetSound();
    pages.dataset.tab=view;
    for(const sheet of views){
      sheet.hidden=sheet.dataset.view!==view;
      if(!sheet.hidden)sheet.scrollTop=0;
    }
    for(const link of $$('.folio-nav [data-go]',pages)){
      if(link.dataset.go===view)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    if(view==='work')displayWork(project);
    pages.hidden=false;
  }
  function wipe(t){
    progress=clamp(t);
    window.revealProgress=progress;
    const edge=50*(1-progress),slant=Math.sin(progress*Math.PI),a=edge+6*slant,b=edge-6*slant;
    pages.style.setProperty('--read',clamp((progress-.13)*2.3));
    pages.style.setProperty('--trim',slant);
    hero.classList.toggle('opening',progress>0);
    hero.style.filter=slant>.01?'brightness('+(1-.46*slant)+')':'';
    pages.style.clipPath=progress===1?'none':'polygon(0 '+a+'%,100% '+b+'%,100% '+(100-a)+'%,0 '+(100-b)+'%)';
    edgeLight.setAttribute('d','M0 '+a+' L100 '+b+' M0 '+(100-b)+' L100 '+(100-a));
    edgeLight.style.opacity=slant;
  }
  function finish(to){
    cancelAnimationFrame(raf);
    const t0=performance.now(),from=progress;
    const duration=still.matches?0:Math.max(150,Math.abs(from-to)*720);
    animating=true;
    function frame(now){
      const k=duration?clamp((now-t0)/duration):1;
      wipe(from+(to-from)*(1-(1-k)**3));
      if(k<1){raf=requestAnimationFrame(frame);return}
      animating=false;
      pages.hidden=!to;
      hero.style.visibility=to?'hidden':'';
      hero.dispatchEvent(new Event('coverchange'));
    }
    frame(t0);
  }
  function enter(view,source){
    if(!views.some(v=>v.dataset.view===view))return;
    const fromHome=current()==='home';
    if(fromHome)origin=source||bio;
    prepare(view);
    body.dataset.page=view;
    pages.inert=false;
    pages.setAttribute('aria-hidden','false');
    hero.inert=true;
    if(fromHome||progress<1){back.focus({preventScroll:true});finish(1)}
    else {
      const section=$('[data-view="'+view+'"]',pages);
      if(!still.matches)section.animate([{opacity:.55},{opacity:1}],{duration:330});
      if(!$('.folio-nav',pages).contains(document.activeElement))back.focus({preventScroll:true});
    }
  }
  function leave(){
    if(book.open){book.close();return}
    if(current()==='home')return;
    resetSound();
    hero.style.visibility='';
    hero.inert=false;
    hero.dispatchEvent(new Event('coverchange'));
    body.dataset.page='home';
    if(origin.matches('[data-pick]'))origin=picks[project];
    origin.focus({preventScroll:true});
    pages.inert=true;
    pages.setAttribute('aria-hidden','true');
    finish(0);
  }
  body.dataset.page='home';
  pages.hidden=pages.inert=true;
  pages.setAttribute('aria-hidden','true');
  window.revealProgress=0;
  $$('[data-go]').forEach(b=>b.addEventListener('click',()=>enter(b.dataset.go,b)));
  back.addEventListener('click',leave);
  $('[data-next]').addEventListener('click',()=>displayWork(project+1));
  $('[data-prev]').addEventListener('click',()=>displayWork(project-1));
  $('[data-book]').addEventListener('click',()=>{book.showModal();book.scrollTop=0});
  $('[data-shut]').addEventListener('click',()=>book.close());
  book.addEventListener('click',e=>{if(e.target===book)book.close()});
  picks.forEach((el,i)=>{
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!hand&&current()==='home')select(i)});
    el.addEventListener('focus',()=>{if(el.matches(':focus-visible')&&current()==='home')select(i)});
    el.addEventListener('click',()=>{select(i);enter('work',el)});
  });
  $$('[data-cycle]',hero).forEach(b=>b.onclick=()=>select(project+Number(b.dataset.cycle)));
  $$('img',focusArt).forEach(pic=>pic.draggable=false);
  focusArt.setAttribute('role','button');
  focusArt.tabIndex=0;
  focusArt.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();enter('work',focusArt)}
  });
  focusArt.addEventListener('click',e=>{
    const plate=e.target.closest('.folio-plate');
    if(plate&&+plate.dataset.layer!==project){select(+plate.dataset.layer);return}
    enter('work',focusArt);
  });
  window.addEventListener('keydown',e=>{
    if(hand||book.open||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='Escape')leave();
    if(e.key==='ArrowDown'&&current()==='home')enter('bio');
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      const d=e.key==='ArrowRight'?1:-1;
      if(current()==='work')displayWork(project+d);
      if(current()==='home'){
        select(project+d);
        if(picks.includes(document.activeElement))picks[project].focus();
      }
      if(current()==='sound'){
        showNote((cue+d+3)%3);
        if(document.activeElement.matches('[data-cue]'))$('[data-cue][aria-pressed=true]').focus();
      }
    }
  });
  hero.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&e.deltaY>18&&!hand&&!animating&&current()==='home')enter('bio');
  },{passive:true});
  // Capture only after a drag. Ordinary taps retain their native click and focus.
  let blockedUntil=0;
  hero.addEventListener('click',e=>{
    if(e.detail&&performance.now()<blockedUntil){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  hero.addEventListener('pointerdown',e=>{
    blockedUntil=0;
    if(!e.isPrimary||e.button!==0||animating||current()!=='home')return;
    hand={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
  });
  window.addEventListener('pointermove',e=>{
    if(e.pointerId!==hand?.id)return;
    hand.dy=hand.y-e.clientY;hand.dx=hand.x-e.clientX;
    if(!hand.axis){
      if(Math.max(Math.abs(hand.dx),Math.abs(hand.dy))<10)return;
      hand.axis=Math.abs(hand.dx)>Math.abs(hand.dy)?'x':'y';
      hero.setPointerCapture(e.pointerId);
    }
    if(hand.axis==='x'||(hand.dy<=0&&pages.hidden))return;
    if(pages.hidden)prepare('bio');
    if(!still.matches)wipe(Math.min(.95,hand.dy/Math.min(440,innerHeight*.52)));
  });
  function release(e){
    if(e.pointerId!==hand?.id)return;
    const {axis,dx,dy}=hand;hand=null;
    if(!axis||current()!=='home')return;
    blockedUntil=performance.now()+350;
    if(e.type==='pointerup'&&axis==='x'&&Math.abs(dx)>42)select(project+Math.sign(dx));
    if(e.type==='pointerup'&&axis==='y'&&dy>Math.min(80,innerHeight*.135))enter('bio');
    else if(progress>0)finish(0);
    else pages.hidden=true;
  }
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,release);

  // Rain lives within the portrait's frame. On the dark edition the same
  // light field falls behind the type, leaving each project's printed art intact.
  if(design==='folio')return;
  const rain=design==='scene',layer=rain?$('.scene-window'):hero;
  const fx=document.createElement('canvas');
  fx.setAttribute('aria-hidden','true');
  fx.className='light-field';
  layer.append(fx);
  const c=fx.getContext('2d');
  let seed=2991;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const points=Array.from({length:rain?95:151},()=>[random(),random(),random(),random()]);
  let frame,last=0,t=0,width,height;
  function lights(now){
    if(still.matches||document.hidden||hero.style.visibility==='hidden'||(rain&&project!==0))return;
    frame=requestAnimationFrame(lights);
    if(now-last<32)return;
    t+=Math.min(.075,(now-last)/1000);last=now;
    c.clearRect(0,0,width,height);
    const power=window.skylarkAudio?.level||0;
    for(const [x,y,rate,offset] of points){
      const phase=offset*6.283;
      if(rain){
        const v=(y+t*(.45+rate*.68))%1.1-.08;
        const px=((1+x-v*.135)%1)*width,py=v*height;
        const dy=(.009+.034*offset)*height;
        c.globalAlpha=.04+.18*offset;
        c.lineWidth=.5+rate*.9;
        c.strokeStyle=px>width*.62?'#ffcbef':'#b7f8ff';
        c.beginPath();c.moveTo(px,py);c.lineTo(px-dy*.135,py+dy);c.stroke();
      }else{
        const px=(x+.012*Math.sin(t+phase))*width,py=((y+1-(t*.009*(.55+rate))%1)%1)*height;
        const r=(.34+rate**3*1.85)*Math.min(1,width/790+.25);
        c.globalAlpha=.33+.26*Math.cos(t*1.85+phase)+.3*power;
        c.fillStyle=rate>.65?'#ffcd83':'#fa7848';
        c.beginPath();c.arc(px,py,r,0,6.29);c.fill();
      }
    }
  }
  function start(){
    cancelAnimationFrame(frame);
    c.clearRect(0,0,width,height);
    last=0;lights(performance.now());
  }
  new ResizeObserver(()=>{
    const scale=Math.min(1.5,devicePixelRatio);
    width=layer.clientWidth;height=layer.clientHeight;
    fx.width=Math.ceil(width*scale);fx.height=Math.ceil(height*scale);
    c.setTransform(scale,0,0,scale,0,0);start();
  }).observe(layer);
  if(rain)hero.addEventListener('selection',start);
  document.addEventListener('visibilitychange',start);
  hero.addEventListener('coverchange',start);
  still.addEventListener('change',start);
})();