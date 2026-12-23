// One readable portfolio, three covers. The wipe reveals a second surface.
// Its geometry is independent of the camera, so none of the sculptures flatten.
(() => {
  'use strict';
  const body=document.body, design=body.dataset.design;
  const hero=document.querySelector('main.hero');
  const art=document.getElementById('art');
  const pages=document.getElementById('pages');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const $=(s,root=document)=>root.querySelector(s);
  const $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
  const clamp=t=>Math.min(1,Math.max(0,t));
  const stick='assets/'+design+'.webp';
  window.artFallback=()=>{
    art.style.background='url("'+stick+'") center / contain no-repeat';
    art.dataset.still='true';
  };
  art.addEventListener('webglcontextrestored',()=>{
    art.style.background='';delete art.dataset.still;
  });
  const letter={
    dawn:['云雀来信','你好，我是周恩泽。<br>也可以叫我 Skylark。','云雀会一边往高处飞，一边唱歌。我喜欢这个画面。放到我的主页上，它也刚好把我对画面和声音的兴趣连在了一起。','玩游戏、看动漫的时候，我会留意配音演员怎么说一句台词。后来做毕业设计，我尝试让程序听出这些细节。一个角色说话时，嘴唇怎么动，什么时候该轻轻点头？'],
    air:['关于声音','只听一句话，<br>能认出一个角色吗？','有时候，一句台词还没说完，就知道是谁在说话了。比起答案本身，我更好奇让人认出那个角色的细节。是声线、停顿，还是开口前的那口气？','所以我试过给论文做多角色对谈，也让虚拟人跟着语音动起来。我想留住喜欢的声音，还想听见它在一场对话里回应我。'],
    mark:['个人志 · 卷首','三个字母，<br>三件我做过的东西。','我叫周恩泽，网名是 ZNZSKYLARK。封面取了开头的三个字母。翻到作品页，会遇见一个学着开口的虚拟角色、一场限时做完的游戏，还有一间本地绘图室。','写代码之外，我也爱游戏、动漫、表演和写作。做游戏时我会琢磨一个按钮该发出什么声音，做绘图工具时，我想让上一幅画的每个参数都有处可找。']
  }[design];
  const tracks={dawn:'云雀来信',air:'折光',mark:'午后磁带'};
  const works=[
    {name:'语音驱动的三维虚拟人',kind:'毕业设计',date:'2025.09 — 2026.04',art:'voice',tint:'#103f64',alt:'声波穿过蓝色点阵面具的概念插画',text:'说「慢」和「看」，嘴唇开始的动作并不一样。我把音素映射到相应的口型，再让声音的韵律影响表情和头部姿态。',how:'我在 Blender 里做了头部模型和表情形变，在 Unity 中接入对话和语音合成，让角色边说边动。',role:'头部建模、表情与实时动画'},
    {name:'Persona Storm',kind:'Game Jam',date:'2024.09',art:'storm',tint:'#691920',alt:'两张剧场面具与红橙色风暴的概念插画',text:'一场限时游戏创作里，我同时做程序和玩法策划。哪一个事件先触发，界面怎样跟上，声音又该在哪一刻响起，都影响玩家对这次操作的理解。',how:'我参与设计核心玩法与事件系统，负责实现核心事件逻辑，也做了游戏界面、音乐和音效。',role:'玩法策划、程序、界面与声音'},
    {name:'Comfy Workbench',kind:'创作工具',date:'2026',art:'ink',tint:'#432361',alt:'紫色星空下层叠的山水画稿概念插画',text:'反复改图时，最怕找到满意的一张，却忘了上一轮到底动过哪些参数。我想把每次尝试都留在图的旁边。',how:'我把本地 ComfyUI 的生成流程接进一个工作台。网页、命令行和文件夹共用同一套 Python 逻辑，方便回看参数、保存版本和比较结果。',role:'工作流设计与本地工具开发'}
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
        <figure class="portrait"><img alt="" src="${stick}"><figcaption class="foil">Enze Zhou</figcaption></figure>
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
          <figcaption><span>作品概念海报</span><span data-period></span></figcaption>
        </figure>
        <div class="work-copy">
          <span class="eyebrow"></span>
          <h2 data-project aria-live="polite"></h2>
          <p data-what></p><p data-how></p><p class="credit"></p>
          <div class="chooser">
            <button data-prev aria-label="上一件作品">←</button>
            <span class="counter"></span>
            <button data-next aria-label="下一件作品">→</button>
          </div>
        </div>
      </div>
    </section>
    <section data-view="sound" hidden aria-labelledby="tape-title">
      <div class="studio-art">
        <img id="studio" src="../v1/assets/tape.png" alt="午后阳光下的开盘录音机">
      </div>
      <div class="studio-copy">
        <span class="eyebrow">本页配乐　/　${tracks[design]}</span>
        <h2 id="tape-title">午后录音室</h2>
        <p>一句话中间停半拍，意思就可能变了。做多角色对话时，我也在琢磨这样的停顿。</p>
        <p>翻开台本，看看我怎么把一篇论文改写成两个人的对谈。</p>
        <div class="studio-keys">${play('乐曲')}<button data-book class="next-link">翻开台本</button></div>
        <span class="studio-hint">点卷盘播放或暂停，播放时拨动卷盘可以加音。</span>
      </div>
      <dialog id="script" aria-labelledby="script-title">
        <div class="book">
          <div class="book-head"><span>声音实验　/　2025</span><button data-shut autofocus>合上台本</button></div>
          <h3 id="script-title">把论文变成一场对谈</h3>
          <small>多角色对话音频生成 · 改写示例</small>
          <p>甲　「这张图说明模型更好了吗？」<br>乙　「先等等。它们用的是同一份测试数据吗？」</p>
          <p>把一个结论拆成一问一答，就有了追问的空间。做这个项目时，我用语言模型把文章改写成多方对谈，给不同说话人安排声音，再分段合成和检查音频。</p>
          <p>对话越长，越要留心每个角色的立场有没有前后矛盾。这里用一段新写的对话示意，播放器里是器乐配乐。</p>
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
  let project=0,origin=bio,progress=0,raf=0,hand,animating=false;
  function displayWork(index){
    project=(index+works.length)%works.length;
    const w=works[project], pic=$('.cover img',pages);
    pic.alt=w.alt;pic.src='posters/'+w.art+'.svg';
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
    if(view!=='bio'&&route)stageArt(0);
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
  // Carry the actual canvas across the two surfaces. A single scalar preserves its
  // silhouette. Only the final few frames blend to the idle, low-power portrait.
  const holder=art.parentElement, portrait=$('.portrait img',pages);
  const controls=$$('button,[data-pick],.dawn-works-line,.mark-toc,.air-works',hero);
  let route;
  function stageArt(t){
    if(pages.dataset.tab!=='bio'||still.matches||t<=0||t>=1){
      if(route){
        holder.append(art);
        art.classList.remove('travelling');
        for(const k of ['width','height','transform','opacity'])art.style.removeProperty(k);
        portrait.style.opacity='';
        route=null;
      }
      return;
    }
    if(!route){
      const source=holder.getBoundingClientRect();
      const frame=portrait.getBoundingClientRect();
      const endScale=Math.min(portrait.clientWidth/source.width,portrait.clientHeight/source.height);
      route={x:source.x,y:source.y,dx:frame.x+frame.width/2-source.x-source.width/2,
        dy:frame.y+frame.height/2-source.y-source.height/2,scale:endScale};
      art.style.width=source.width+'px';
      art.style.height=source.height+'px';
      art.classList.add('travelling');
      body.append(art);
    }
    const u=t*t*(3-2*t),arc=Math.sin(Math.PI*t),r=route;
    const rise=design==='dawn'?-.09:design==='mark'?.035:-.025;
    const scale=1+(r.scale-1)*u-.08*arc;
    const tilt=design==='mark'?-3:design==='dawn'?-7:4;
    art.style.transform='translate3d('+(r.x+u*r.dx)+'px,'+(r.y+u*r.dy+arc*innerHeight*rise)+'px,0) rotate('+(tilt*arc-3*u)+'deg) scale('+scale+')';
    const settle=clamp((t-.86)/.14);
    art.style.opacity=1-settle;
    portrait.style.opacity=settle;
  }
  function wipe(t){
    progress=clamp(t);
    window.revealProgress=progress;
    stageArt(progress);
    hero.style.setProperty('--coverText',clamp(1-progress*3.2));
    pages.style.setProperty('--read',clamp((progress-.5)*3.6));
    pages.style.setProperty('--trim',Math.sin(progress*Math.PI));
    if(!route)art.style.opacity=clamp(1-progress*3.2);
    const edge=100*(1-progress),slant=Math.sin(progress*Math.PI);
    if(design==='air') {
      const inset=50*(1-progress);
      pages.style.clipPath='polygon(0 '+(inset+6*slant)+'%,100% '+(inset-6*slant)+'%,100% '+(100-inset-6*slant)+'%,0 '+(100-inset+6*slant)+'%)';
    } else if(design==='mark'){
      pages.style.clipPath='polygon('+(edge+slant*14)+'% 0,100% 0,100% 100%,'+(edge-slant*14)+'% 100%)';
    } else pages.style.clipPath='polygon(0 '+(edge+slant*11)+'%,100% '+(edge-slant*11)+'%,100% 100%,0 100%)';
    if(progress>=1)pages.style.clipPath='none';
    edgeLight.setAttribute('d',design==='air'?
      'M0 '+(edge*.5+6*slant)+' L100 '+(edge*.5-6*slant)+' M0 '+(100-edge*.5+6*slant)+' L100 '+(100-edge*.5-6*slant):
      design==='mark'?'M'+(edge+slant*14)+' 0 L'+(edge-slant*14)+' 100':
      'M0 '+(edge+slant*11)+' L100 '+(edge-slant*11));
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
    hero.style.visibility='';
    hero.inert=false;
    hero.dispatchEvent(new Event('coverchange'));
    body.dataset.page='home';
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
  const picks=$$('.mark-toc li,.air-works li,.dawn-works-line > span:not(.sep)',hero);
  picks.forEach((el,i)=>{
    el.dataset.pick=i;
    el.setAttribute('role','button');
    el.tabIndex=0;
    const jump=()=>{project=i;enter('work',el)};
    el.addEventListener('click',jump);
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();jump()}});
  });
  window.addEventListener('keydown',e=>{
    if(hand||book.open||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='Escape')leave();
    if(e.key==='ArrowDown'&&current()==='home'&&!hand)enter('bio');
    if(current()==='work'&&['ArrowLeft','ArrowRight'].includes(e.key))displayWork(project+(e.key==='ArrowRight'?1:-1));
  });
  hero.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&e.deltaY>18&&!hand&&!animating&&current()==='home')enter('bio');
  },{passive:true});
  hero.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||animating||current()!=='home'||e.target.closest('button,a'))return;
    hand={id:e.pointerId,y:e.clientY,pick:e.target.closest('[data-pick]'),d:0};
    (hand.pick||hero).setPointerCapture(e.pointerId);
  });
  hero.addEventListener('pointermove',e=>{
    if(e.pointerId!==hand?.id)return;
    hand.d=Math.max(0,hand.y-e.clientY);
    if(hand.d<(hand.pick?12:6)&&!progress)return;
    if(hand.pick&&!hero.hasPointerCapture(e.pointerId))hero.setPointerCapture(e.pointerId);
    if(pages.hidden){
      prepare('bio');
      for(const b of controls)b.inert=true;
    }
    if(!still.matches)wipe(Math.min(.95,hand.d/Math.min(440,innerHeight*.52)));
  });
  function release(e){
    if(e.pointerId!==hand?.id||e.type==='lostpointercapture'&&e.target!==hero)return;
    const {d:distance,pick}=hand;hand=null;
    if(pick&&pages.hidden)return;
    for(const b of controls)b.inert=false;
    if(current()!=='home')return;
    if(e.type==='pointerup'&&distance>Math.min(80,innerHeight*.135))enter('bio');
    else if(progress>0)finish(0);
    else{pages.hidden=true;if(e.type==='pointerup')window.skylarkAudio?.accent(e.clientX/innerWidth)}
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])hero.addEventListener(event,release);

  // The bird leaves a trail of light. In the recording booth, dust crosses the key light.
  if(design==='mark')return;
  const sky=design==='dawn', canvas=document.createElement('canvas');
  canvas.className='glints';canvas.setAttribute('aria-hidden','true');
  hero.prepend(canvas);
  const c=canvas.getContext('2d');
  let w,h,ratio,clock=0,seed=208,fx=0,last=0;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  const particles=Array.from({length:sky?92:166},()=>[rand(),rand(),rand(),rand()]);
  function dust(now){
    if(document.hidden||hero.style.visibility==='hidden')return;
    if(!still.matches)fx=requestAnimationFrame(dust);
    if(!still.matches&&now-last<32)return;
    if(!still.matches)clock+=Math.min(.08,(now-last)*.001);
    const v=still.matches?0:window.skylarkAudio?.level||0;
    last=now;c.clearRect(0,0,w,h);
    const t=clock;
    for(const [x,y,r,phase] of particles){
      const a=(x*1.3+2-t*.009*(.34+phase))%1*w,b=((y-t*.006+Math.sin(t*.56+10*r)*.015)%1+1)%1*h;
      const rad=(r*r*2.1+.35)*Math.min(1.25,w/610+.28);
      c.globalAlpha=(.32+.3*Math.cos(t*1.42+phase*6.28)+v*.29)*(sky?.95:.71);
      c.fillStyle=sky?(r>.92?'#ffd466':'#fffbee'):(phase>.73?'#ff6636':'#ffba61');
      c.beginPath();c.arc(a,b,rad,0,2*Math.PI);c.fill();
      if(r>.96){
        c.beginPath();c.moveTo(a-rad*3,b);c.lineTo(a+rad*3,b);c.moveTo(a,b-rad*4);c.lineTo(a,b+rad*4);
        c.lineWidth=.8;c.strokeStyle=c.fillStyle;c.stroke();
      }
    }
    if(!sky||progress>.29)return;
    const holder=art.getBoundingClientRect();
    const x=holder.x+.22*holder.width,y=holder.y+.6*holder.height;
    const colors=c.createLinearGradient(x,y,Math.max(0,x-.46*w),h*.96);
    colors.addColorStop(0,'#ffffee00');colors.addColorStop(.24,'#ffdf86');colors.addColorStop(.6,'#ffffea9c');colors.addColorStop(1,'#fff7bc00');
    c.strokeStyle=colors;
    const d=w<h?Math.max(w*.57,x*1.8):Math.min(w*.59,holder.width*1.26);
    for(let i=-3;i<=3;i++){
      c.globalAlpha=((i===0?.88:.52)+v*.12)*(1-progress/.29);
      c.lineWidth=(i===0?1.7:.7);
      c.beginPath();c.moveTo(x,y);
      if(w<h)c.bezierCurveTo(x-d*.14,y+h*.105,x-d*.46,y+h*(.17+.012*i),x-d,y+h*(.18+.023*i));
      else c.bezierCurveTo(x-d*.23,y+h*.19,x-d*.57,h*(.92+.026*i+.056*Math.sin(t*.56+i*.37)),x-d,h*(.85+.036*i));
      c.stroke();
    }
    c.globalAlpha=1;
  }
  function wake(){
    cancelAnimationFrame(fx);last=0;
    if(!document.hidden&&hero.style.visibility!=='hidden')fx=requestAnimationFrame(dust);
  }
  function fit(){
    w=hero.clientWidth;h=hero.clientHeight;ratio=Math.min(1.4,devicePixelRatio);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);c.setTransform(ratio,0,0,ratio,0,0);
    wake();
  }
  new ResizeObserver(fit).observe(hero);
  hero.addEventListener('coverchange',wake);
  document.addEventListener('visibilitychange',wake);
  still.addEventListener('change',wake);
  fit();
})();