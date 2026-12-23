// Local-first portfolio. The same chapters and exhibits are available in both editions.
(() => {
  'use strict';
  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const hero=$('main.hero'),pages=$('#pages'),body=document.body;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const music=window.skylarkAudio, clamp=x=>Math.min(1,Math.max(0,x));
  const current=()=>body.dataset.page;
  const num=i=>String(i+1).padStart(2,'0');
  const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const bio=$('[data-go=bio]',hero);
  const chapters=[
    {title:'日常里的我',en:'Off stage',headline:'你好，我是周恩泽。',copy:`
       <p>网上的我叫 <strong>ZNZSKYLARK</strong>。平时喜欢打游戏、看动画，也喜欢写点东西。偶尔会因为一句台词，去留意说这句话的人。</p>
       <p>唱片封面上的是我的站宠<strong>小雀惠</strong>。她说自己不怕打雷，可每次一下雨，耳机里的音乐就特别响。</p>
       <p>想听听她在放什么？点一首歌，再翻去下一页，声音会跟着你走。</p>`,
     next:'一起听歌',jump:'sound'},
    {title:'学习与实习',en:'In progress',headline:'从苏州到杜克大学',copy:`
       <dl class="years">
       <dt>2022.09 — 2026.06</dt><dd><b>西交利物浦大学</b> · 信息与计算科学本科</dd>
       <dt>2025.06 — 2025.08</dt><dd><b>苏州百智通</b> · 助理工程师实习<br>我把课程字幕按知识点拆开，生成笔记和分年龄摘要，让学生能从笔记跳回对应的视频片段。</dd>
       <dt>2026.08 — 至今</dt><dd><b>杜克大学</b> · 电子与计算机工程硕士在读<br>方向是机器学习与人工智能，预计 2028 年 5 月毕业。</dd></dl>`,
     next:'翻看作品',jump:'work'},
    {title:'配音和表演',en:'Between the lines',headline:'一句话，两次开场。',copy:`
       <p>我喜欢配音和表演。比如「你来了」，短短三个字，想象一下门后的人是谁，读法就会变。</p>
       <p><strong>第一次，意外。</strong> 你以为他不会来。门响了，抬头，最后一个字带一点疑问。</p>
       <p><strong>第二次，等了很久。</strong> 这回脚步声一近，你已经知道是谁。先松一口气，再说出来。</p>
       <p>写毕业设计时，我也在琢磨这个瞬间。一个人听到熟悉的声音，往往还没来得及说话，表情就变了。</p>`,
     next:'看虚拟人毕业设计',jump:'character'}
  ];
  const projects=[
   {slug:'character',title:'语音驱动 3D 虚拟人',type:'毕业设计',time:'2025.09 — 2026.04',role:'虚拟人交互、表情控制与口型同步',tools:'Unity · C# · OVRLipSync · TTS',
    image:'../v3/assets/voice.webp',caption:'动漫方向概念插画 · 非模型实拍',line:'在她开口之前，先让表情有回应。',
    parts:[
     ['等她开口的几秒钟','对着虚拟人说完一句话，最漫长的是接下来那几秒。回答还在合成，屏幕里的她也一直没有表情。能不能让她先笑一下，再说话？','我在 Unity 里搭了一套交互原型，把文字或语音输入、模型回答、语音合成和面部动画串起来，试着把等待的时间留给表演。'],
     ['让表情先到，口型再跟上','模型返回回答和情绪后，调度脚本立刻把情绪交给面部控制器。语音在另一边继续合成，等声音出来，OVRLipSync 再根据音频驱动口型。','我用愉悦度、唤醒度和支配感三个数值控制表情的变化。这样，即使都是高兴，轻轻一笑和兴奋地回应也能有所区别。'],
     ['表情平均早了 2.35 秒','在毕设原型的异步测试里，从输入到触发表情平均约 2.09 秒，到开始播放语音约 4.44 秒。两次触发之间，相差约 2.35 秒。','语音合成本身仍然需要等待。日志能告诉我反应提前了多少，至于这段停顿看起来是否自然，还需要让更多人试过才能判断。']
    ]},
   {slug:'storm',title:'Persona Storm',type:'Game Jam',time:'2024.09',role:'玩法策划、事件程序、界面及声音',tools:'Unity · C# · UI · Audio',
    image:'../v2/posters/storm.svg',caption:'双面具概念海报 · 非游戏截图',line:'今天的决定，明天换一个人格来承担。',
    parts:[
     ['谁来过明天？','五种人格共用一个人的生活，每天轮换一次主导权。面试、安排下午和晚上的待办、深夜购物，一次次选择会改写余额和人格数值。','这是一次限时合作开发。我参与了玩法策划和程序开发，负责部分事件逻辑，也参与了界面、音乐和音效制作。'],
     ['如果主持人拿你开玩笑','在脱口秀事件里，可以用冷幽默回击，也可以低头沉默。前者让 Barbara 增加 8 点，后者让 Cathy 增加 8 点，还会让 Dorothy 减少 4 点。','同一段对话，四个分支。图里每一行都是事件文件中一组真实的数值变化，点开可以对照。'],
     ['为什么不能只照顾一个人格？','开局时，每个人格都是 50 点。一天结束，接班的主人格如果低于 10 或高于 90，就会触发坏结局。','假如 Barbara 已经有 84 点，回击会把她推到 92。这一次，她的数值涨得最多。可如果明天由她主导，风暴就到了。']
    ]},
   {slug:'workbench',title:'Comfy Workbench',type:'创作工具',time:'2026',role:'工作流设计与本地工具开发',tools:'Python · FastAPI · ComfyUI · MCP',
    image:'../v3/assets/bench.webp',caption:'原版创作面板 · 示例输入与线条版画',line:'从满意的一张图，找回生成它的那次尝试。',repo:'comfy-workbench',
    parts:[
     ['那张图是怎么画出来的？','连续改图时，一张图的提示、种子和尺寸很容易散落在不同窗口。等到想复现它，往往只剩下最后一张图。','我把本地 ComfyUI 的工作流接进一个工具，让每次尝试都有自己的记录。挑选结果时，可以把参数和图放在一起看。'],
     ['三种入口，一份任务记录','网页适合边看边改。批量执行可以用命令行，也可以把任务文件放到监听目录，由工具自动接收。','三条路径共用 Python 核心。回看某次任务时，可以沿着记录检查工作流、输入参数、版本和结果。'],
     ['比较两轮结果','想调整构图时，先回看上一轮的工作流与输入，保留相同的种子和尺寸，只改变对画面构图的描述，再把两张结果并排看。','工具能留下每轮尝试的依据。最后要选哪一张，仍然需要人看画面、看细节。']
    ]},
   {slug:'dialogue',title:'论文变成一场对谈',type:'音频研究',time:'2025.06 — 2025.11',role:'文章改写、多声部语音合成与质检',tools:'Python · GPT-4o · ElevenLabs',
    image:'../v4/assets/dialogue.svg',caption:'多声部对话 · 本页排印示意',line:'把一段难读的结论拆成提问和回答。',repo:'',
    parts:[
     ['读论文时，谁来追问？','一段文字读到一半，听众可能已经有了疑问。做这项暑期研究时，我想把这些问题写进台本，让另一个说话人接着问。','我用语言模型把文章改写成多视角对话，再按说话人分配声音，分段合成并检查。'],
     ['从段落到两个声部','先切分文章并提取关键内容，再把观点分给不同的说话人。生成台本后，每句都要有明确的说话人，才能交给对应的声音去合成。','示例把一句「模型在测试集上表现更好」拆成一问一答。追问的重点是两次测试是否可比。'],
     ['一句接得上，整篇才听得下去','在较长的对话里，需要检查角色有没有突然改变立场、摘要有没有漏掉原文的限定条件，以及切分处有没有生硬停顿。','我把需要反复调整的设置整理成可配置参数。公式、图表一类高度依赖版面的内容，仍需要先做额外处理。']
    ]}
  ];
  const routes=['home','bio','work','detail','sound'];
  const link=(key,txt)=>'<button class="more" data-go="'+key+'">'+txt+' <span>↗</span></button>';
  const tabs=(attr,labels)=>labels.map((n,i)=>'<button data-'+attr+'="'+i+'">'+n+'</button>').join('');
  pages.innerHTML=`
    <nav class="bar" aria-label="站内导航">
      <button data-home><span aria-hidden="true">←</span> 首页</button>
      <button data-go="bio">自述</button>
      <button data-go="work">作品</button>
      <button data-go="sound">听歌</button>
      <button data-sound aria-pressed="false"><span class="equalizer" aria-hidden="true"><i></i><i></i><i></i></span><span data-sound-label></span></button>
    </nav>
    <section data-view="bio" aria-label="个人自述" hidden>
     <div class="spread story">
      <div class="diary">
        <div class="chapter-art" data-art="0">
          <span class="signature">Skylark</span><span class="halo"></span>
          <img data-hui src="assets/hui-a.webp" alt="站宠小雀惠">
          <span class="postscript">Hui &amp; Skylark</span>
        </div>
        <div class="chapter-art" data-art="1" hidden>
          <figure class="postcard"><img src="../v1/assets/sky.png" alt="蓝天与云"><figcaption>Suzhou　→　Duke</figcaption></figure>
          <span class="postscript">2022 — 2028</span>
        </div>
        <div class="chapter-art excerpt" data-art="2" hidden>
          <span>台词练习　/　两种读法</span>
          <b>你来了<span>？</span></b><b>你来了<span>。</span></b>
          <span>同一句台词，两种心情</span>
        </div>
      </div>
      <article class="story-copy">
        <div class="tabs" aria-label="选择自述章节">${tabs('chapter',chapters.map(c=>c.title))}</div>
        <div class="words" aria-live="polite"></div>
        <footer><a href="https://github.com/znzky04" target="_blank" rel="noopener">GitHub ↗</a><a href="mailto:hello@example.invalid">给我写信 ↗</a></footer>
      </article>
     </div>
    </section>
    <section data-view="work" aria-label="作品目录" hidden>
      <div class="catalogue">
        <div class="catalogue-head"><h2>作品选集</h2><i>Selected Works</i></div>
        <div class="shelf">
          <figure class="preview" aria-hidden="true">${projects.map((p,i)=>'<img width="800" height="800" data-cover="'+i+'" alt="" src="'+p.image+'">').join('')}</figure>
          <div class="index">${projects.map((p,i)=>`<button data-project="${i}">
          <img alt="" src="${p.image}"><span class="serial">${num(i)}</span>
          <span class="listing"><strong>${p.title}</strong><span>${p.line}</span></span>
          <span class="genre">${p.type}</span><span class="out">↗</span></button>`).join('')}</div>
        </div>
      </div>
    </section>
    <section data-view="detail" aria-label="作品详解" hidden>
      <article class="spread study">
        <div class="case-art"><figure><button data-zoom aria-label="放大图版"></button><figcaption></figcaption></figure></div>
        <div class="case-copy">
          <div class="meta"></div><h2></h2>
          <div class="tabs">${tabs('part',['作品缘起','制作过程','回看与取舍'])}</div>
          <div class="narrative" aria-live="polite"></div>
          <footer><button data-go="work">← 作品目录</button><button data-next>下一件作品 →</button></footer>
        </div>
      </article>
    </section>
    <section data-view="sound" aria-label="个人选曲" hidden>
     <div class="spread listening">
       <div class="listening-art">
         <span class="signature">Side A</span>
         <div class="lp"></div><img data-hui src="assets/hui-a.webp" alt="戴耳机的小雀惠">
         <div class="aside-note"><i>From Skylark</i><p></p><button data-bookmark></button></div>
       </div>
       <article class="player">
         <span class="meta" data-edition></span><h2>分你一边耳机</h2>
         <div class="queue"></div>
         <div class="playhead"><span data-elapsed>0:00</span><input type="range" min="0" max="1000" step="1" value="0" data-seek aria-label="播放位置"><progress max="1" value="0"></progress><span data-length></span></div>
         <div class="controls">
           <button data-step="-1" aria-label="上一首">←</button>
           <button data-listen aria-label="播放"></button>
           <button data-step="1" aria-label="下一首">→</button>
           <label>音量 <input type="range" data-volume min="0" max="100" value="45" aria-label="音量"></label>
         </div>
       </article>
     </div>
    </section>
    <svg class="seam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" stroke-width="4" stroke="currentColor" fill="none"/></svg>
    <dialog aria-label="放大图版"><div class="enlargement"></div><button data-close>关闭 ×</button></dialog>`;
  const edgeLight=$('.seam path'),views=$$('[data-view]'),back=$('[data-home]'),modal=$('dialog');
  let chapter=0,project=0,part=0,origin=bio,progress=0,raf=0,hand,animating=false;
  body.dataset.page='home';window.revealProgress=0;
  pages.hidden=pages.inert=true;
  pages.setAttribute('aria-hidden','true');
  const animate=node=>{
    if(!still.matches&&current()!=='home')node.animate([{opacity:.4,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'});
  };
  function setTabs(key,n){
    for(const button of $$('[data-'+key+']',pages))button.setAttribute('aria-pressed',String(+button.dataset[key]===n));
  }
  function story(i){
    chapter=i;
    const c=chapters[i];
    setTabs('chapter',i);
    for(const a of $$('[data-art]'))a.hidden=+a.dataset.art!==i;
    $('.words').innerHTML=`<span class="rubric">${num(i)} &nbsp; / &nbsp; ${c.en}</span><h2>${c.headline}</h2>${c.copy}${link(c.jump,c.next)}`;
    animate($('.words'));animate($('[data-art="'+i+'"]'));
  }
  function preview(i){
    for(const cover of $$('[data-cover]'))cover.classList.toggle('selected',i===+cover.dataset.cover);
    for(const item of $$('[data-project]'))item.classList.toggle('selected',i===+item.dataset.project);
  }
  for(const el of $$('[data-project]')){
    for(const event of ['pointerenter','focus'])el.addEventListener(event,()=>preview(+el.dataset.project));
  }

  const plate=(tone,title,markup,credit)=>`<div class="plate ${tone}">
    <small>${title}</small>${markup}<small>${credit}</small></div>`;
  const events=[
    ['冷幽默回击',-6,8,0,0,0],['低头沉默',8,-5,-4,0,0],
    ['认真回答',-6,-6,0,0,8],['生气指责',-6,-6,10,0,-4]];
  const storm=plate('choices','Persona Storm　 /　 Talk Show',
    `<b>四种回答，五种变化</b><div class="stats"><span></span>${['Cathy','Barbara','Dorothy','Edith','Florence'].map(n=>'<em>'+n+'</em>').join('')}
     ${events.map(([label,...changes])=>'<span>'+label+'</span>'+changes.map(n=>'<i class="'+(n>0?'plus':n<0?'minus':'nil')+'">'+(n>0?'+':'')+n+'</i>').join('')).join('')}</div>`,
    '01 — 04　/　每行代表一次选择');
  const boards=[
    [['../v4/assets/unity.webp','Unity 工程截图 · 调度、音频和面部组件'],['../v4/assets/pad.webp','Unity 工程截图 · PAD 情绪参数与形变映射']],
    [[storm,'脱口秀 · 据原游戏事件配置重绘'],
     [plate('range','Persona Storm　 /　 Barbara',
      '<b>84 → <em>92</em></b><div class="ruler"><span>10</span><span>50</span><span>90</span><i></i></div><p>回击 +8　/　超过上限 2 点</p>','NEXT DAY　 /　 风暴来临'),'轮换判定 · 假设情境，按实际规则计算']],
    [['../v4/assets/editor.webp','Comfy Workbench 原版表单 · 示例输入'],
     [plate('recipe','Comfy Workbench　 /　 A & B',
      '<b>只换一个变量</b><p>Anima Standard　·　832 × 1216<br>Seed　3467</p><div><em>A</em> 夜空中央，一朵玻璃花。</div><div><em>B</em> 右下角一朵玻璃花，左上留白。</div>','固定工作流、尺寸与种子'),'参数对照示意 · 两组构图提示词']],
    [[plate('script','Dialogue　 /　 01',
      '<p>原句　模型在测试集上表现更好。</p><div><em>A</em> 新模型的分数更高了。</div><div><em>B</em> 两次用的是同一份测试集吗？</div><div><em>A</em> 得先核对这一点，才能比较。</div>','Speaker A　 /　 Speaker B'),'双人台本 · 为说明方法编写的例句'],
     [plate('script','Dialogue　 /　 02',
      '<b>哪一句要保留？</b><div><s>准确率提高了。</s></div><div><em>在这组测试样本上，</em><br>准确率提高了。</div>','校听　 /　 检查适用范围'),'改写示例 · 给结论补回限定条件']]
  ];
  const timing=`<button class="timing" data-replay aria-label="按原型平均用时重播表情和语音的时间差">
    <span>0 s　输入</span><span>2.09 s　表情</span><span>4.44 s　语音</span>
    <i></i><b>重播时序 →</b>
  </button>`;
  let replay;
  function runTiming(){
    replay?.cancel();
    const line=$('.timing i');
    if(!line||still.matches)return;
    replay=line.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:4444});
    const labels=$$('.timing span');
    for(const [i,t] of [[1,2092],[2,4444]]){
      labels[i].getAnimations().forEach(a=>a.cancel());
      labels[i].animate([{opacity:.4},{opacity:1}],{delay:t,duration:190,fill:'backwards'});
    }
  }
  function detail(i,j){
    project=i;part=j;
    const p=projects[i],[head,first,second]=p.parts[j];
    const [art,caption]=j?boards[i][j-1]:[p.image,p.caption];
    setTabs('part',j);
    $('.case-copy .meta').textContent=num(i)+'　/　'+p.type+'　 ·　'+p.time;
    $('.case-copy h2').textContent=p.title;
    $('.narrative').innerHTML=`<h3>${head}</h3><p>${first}</p><p>${second}</p>
      ${i===0&&j===2?timing:''}
      <div class="credits"><span>${p.role}</span><span>${p.tools}</span>
      ${p.repo?'<a href="https://github.com/znzky04/'+p.repo+'" rel="noopener" target="_blank">查看源码 ↗</a>':''}</div>`;
    $('[data-zoom]').innerHTML=art.startsWith('<')?art:'<img alt="'+caption+'" src="'+art+'">';
    $('[data-zoom]').setAttribute('aria-label','放大图版 · '+caption);
    $('.case-art figcaption').textContent=caption;
    if(i===0&&j===2){
      if(still.matches){
        $('.timing').disabled=true;
        $('.timing b').textContent='原型平均用时';
      }else runTiming();
    }
    window.mountExhibit(i,j,events);
    animate($('.narrative'));animate($('.case-art figure'));
  }
  const queue=$('.queue'),bookmark=$('[data-bookmark]'),seek=$('[data-seek]'),volume=$('[data-volume]');
  const scoreNotes=['这段配乐来自第一轮的《折光》，在夜曲里重新响起。','这段旋律写给第一版首页，后来也收进了这张日光盘。','这是第一轮《午后磁带》的旋律，留给幕间休息的几分钟。'];
  let library,clock;
  function meter(){
    const {duration,time:pos}=music;
    $('[data-elapsed]').textContent=time(pos);
    const fraction=clamp(pos/duration);
    seek.value=Math.round(fraction*1000);
    seek.style.setProperty('--fill',fraction*100+'%');
    seek.setAttribute('aria-valuetext',time(pos)+' / '+time(duration));
    $('.playhead progress').value=fraction;
  }
  function sync(){
    const {tracks,index,playing,local}=music,track=tracks[index];
    if(library!==tracks){
      library=tracks;
      queue.innerHTML=tracks.map((t,i)=>`<button data-song="${i}"><span>${num(i)}</span><b>${t.name}</b>${t.bookmark?'<i>书签 '+time(t.bookmark.at)+'</i>':''}<span>${time(t.duration)}</span></button>`).join('');
      $('[data-edition]').textContent=local?'Skylark’s Picks　 /　 个人选曲':'Original Scores　 /　 网页配乐';
      seek.hidden=!local;$('.playhead progress').hidden=local;
    }
    queue.children[index].lastElementChild.textContent=time(track.duration);
    setTabs('song',index);
    for(const t of $$('[data-track]'))t.textContent=track.name;
    const action=playing?'暂停':'播放';
    for(const btn of $$('[data-sound]')){
      btn.setAttribute('aria-pressed',String(playing));
      $('[data-sound-label]',btn).textContent=action+(local?'音乐':'配乐');
    }
    $('[data-listen]').setAttribute('aria-label',action+' '+track.name);
    $('[data-listen]').setAttribute('aria-pressed',String(playing));
    $('[data-length]').textContent=time(track.duration);
    volume.value=Math.round(music.volume*100);
    volume.style.setProperty('--fill',volume.value+'%');
    $('.aside-note p').textContent=track.bookmark?.note||(local?'选自我个人网站的六首背景音乐。换一首，或让它陪你读完这一页。':scoreNotes[index]);
    bookmark.hidden=!track.bookmark;
    if(track.bookmark)bookmark.textContent='从 '+time(track.bookmark.at)+' 开始听  →';
    clearInterval(clock);
    if(current()==='sound'&&playing)clock=setInterval(meter,250);
    meter();
  }
  seek.addEventListener('input',()=>music.seek(music.duration*seek.value/1000));
  volume.addEventListener('input',()=>music.setVolume(volume.value/100));
  document.addEventListener('musicchange',sync);
  sync();

  const act=()=>Number($('[data-act-btn][aria-selected=true]')?.dataset.actBtn||0);
  const section=view=>$('[data-view="'+view+'"]');
  function prepare(view,n=act(),j=0){
    if(view==='bio')story(n);
    if(view==='detail')detail(n,j);
    if(view==='work')preview(project);
    pages.hidden=false;
    for(const v of views)v.hidden=v.dataset.view!==view;
    for(const b of $$('.bar [data-go]')) {
      if(b.dataset.go===(view==='detail'?'work':view))b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    }
    section(view).scrollTop=0;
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

  function remember(){
    if(window!==window.top)return;
    let hash=current();
    if(hash==='detail')hash='work/'+projects[project].slug+'/'+(part+1);
    if(hash==='bio')hash+='/'+(chapter+1);
    if(location.hash!=='#'+hash)history.pushState(null,'','#'+hash);
  }
  function enter(view,source,n,j,record=true){
    if(!routes.includes(view)||view==='home')return;
    const previous=current();
    if(previous==='home')origin=source||bio;
    if(modal.open)modal.close();
    if(previous===view&&view==='bio')story(n??chapter);
    else if(previous===view&&view==='detail'&&project===n)detail(n,j??0);
    else prepare(view,n,j);
    body.dataset.page=view;
    pages.inert=false;pages.setAttribute('aria-hidden','false');
    hero.inert=true;
    if(previous==='home'||progress<1){back.focus({preventScroll:true});finish(1)}
    else if(previous!==view||source?.hasAttribute('data-next')){
      animate(section(view));
      if(!$('.bar').contains(document.activeElement))back.focus({preventScroll:true});
    }
    if(record)remember();
    sync();
  }
  function leave(record=true){
    if(modal.open)modal.close();
    if(current()==='home')return;
    hero.style.visibility='';
    body.dataset.page='home';
    hero.inert=false;
    origin.focus({preventScroll:true});
    pages.inert=true;pages.setAttribute('aria-hidden','true');
    if(record)remember();
    finish(0);sync();
  }
  function restore(){
    const [view,id,f]=location.hash.slice(1).split('/');
    const i=projects.findIndex(p=>p.slug===id);
    if(view==='work'&&i!==-1)enter('detail',null,i,['1','2','3'].includes(f)?+f-1:0,false);
    else if(view==='bio')enter('bio',null,['1','2','3'].includes(id)?+id-1:0,0,false);
    else if(view==='sound'||view==='work')enter(view,null,0,0,false);
    else leave(false);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const d=b.dataset;
    if('home' in d)leave();
    else if(d.go==='character')enter('detail',b,0);
    else if(d.go)enter(d.go,b,hero.contains(b)?act():chapter);
    else if('chapter' in d)enter('bio',b,+d.chapter);
    else if('project' in d)enter('detail',b,+d.project);
    else if('part' in d)enter('detail',b,project,+d.part);
    else if('next' in d)enter('detail',b,(project+1)%projects.length);
    else if('replay' in d)runTiming();
    else if('zoom' in d){
      $('.enlargement').replaceChildren(b.firstElementChild.cloneNode(true));
      modal.showModal();
    }else if('close' in d)modal.close();
    else if('song' in d)music.index===+d.song?music.toggle():music.select(+d.song);
    else if('step' in d)music.step(+d.step);
    else if('bookmark' in d){
      music.seek(music.tracks[music.index].bookmark.at);
      if(!music.playing)music.toggle();
    }
    else if('listen' in d||'sound' in d||'disc' in d)music.toggle();
  });
  modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
  function move(dir){
    const shift=i=>(i+dir+3)%3;
    switch(current()){
      case 'home':
        if(hero.hasAttribute('data-act'))$('[data-act-btn="'+shift(act())+'"]').click();
        else $('[data-chapter="'+shift(Number(document.activeElement.dataset.chapter??(dir>0?-1:0)))+'"]',hero).focus();
        break;
      case 'bio':enter('bio',null,shift(chapter));break;
      case 'work':{
        const i=Number($('.index .selected').dataset.project);
        $('[data-project="'+((i+dir+4)%4)+'"]').focus();break;
      }
      case 'detail':enter('detail',null,project,shift(part));break;
      case 'sound':music.step(dir);
    }
  }
  window.addEventListener('keydown',e=>{
    if(modal.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input')&&e.key!=='Escape')return;
    if(e.key==='Escape'){
      if(current()==='detail')enter('work');
      else leave();
    }else if(e.key==='ArrowDown'&&current()==='home')enter('bio');
    else if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();move(e.key==='ArrowRight'?1:-1);
    }
  });
  if(window===window.top){
    window.addEventListener('popstate',restore);
    if(location.hash)restore();
  }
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
    if(e.type==='pointerup'&&axis==='x'&&Math.abs(dx)>42)move(Math.sign(dx));
    if(e.type==='pointerup'&&axis==='y'&&dy>Math.min(80,innerHeight*.135))enter('bio');
    else if(progress>0)finish(0);
    else pages.hidden=true;
  }
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,release);

})();
