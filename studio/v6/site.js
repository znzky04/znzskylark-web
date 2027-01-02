// Local-first portfolio. Chapters and exhibits stay in the same audio session.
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
  const {en,t}=window.edition;
  const publicEdition=!music.local;
  const chapters=[
    {title:t('日常里的我','Hello'),en:'Off stage',headline:t('你好，我是周恩泽。','Hi, I’m Enze.'),
     copy:en?`
       <p>I go by <strong>小云雀ky</strong> online. I play games, watch anime and tinker with dev tools. Sometimes I jot down a few thoughts about everyday life.</p>
       <p>I love creating voices and illustrations with AI. I’ve always wanted to bring a favorite character to life in conversation. I want them to listen to me and reply with something only they would say, in a voice that feels just right.</p>
       <p>Meet Megumi, the site mascot I designed with AI art tools.${publicEdition?'':' I picked six of my favorite mellow tracks to play in the background.'}</p>`:`
       <p>网上的我叫 <strong>小云雀ky</strong>。平时喜欢打游戏、看动画，摆弄一些“脚手架”，偶尔也写点东西，记录一下生活感悟。</p>
       <p>我比较喜爱ai创作，尤其是ai声音以及ai绘画。我想要喜欢的角色能听我说话，还能接上对应人设才会说的对话，配上合适的声音。做一个能对话的完美虚拟形象一直是我的目标。</p>
       <p>旁边的形象叫惠，是我AI绘画做出来的站宠形象。${publicEdition?'':'我挑了六首背景音乐，都是我比较喜欢的舒缓的音乐。'}</p>`,
     next:t('翻翻我的收藏','Browse my favorites'),jump:'collection'},
    {title:t('求学经历','Education'),en:'Education',headline:t('从西浦到杜克大学','From XJTLU to Duke'),
     copy:en?`
      <dl class="years">
       <dt>2022.09 — 2026.06</dt><dd><b>Xi’an Jiaotong-Liverpool University</b><br>BSc in Information and Computing Science. I worked on audio source separation and built a voice-driven 3D character for my final project.</dd>
       <dt>2026.08 — Present</dt><dd><b>Duke University</b><br>MEng in Electrical and Computer Engineering, focusing on machine learning and AI. Expected May 2028.</dd>
      </dl>`:`
      <dl class="years">
       <dt>2022.09 — 2026.06</dt><dd><b>西交利物浦大学</b> · 信息与计算科学本科<br>从暑研时尝试分离混在一起的声音，到毕业时把合成的声音交给一个 3D 角色。</dd>
       <dt>2026.08 — 至今</dt><dd><b>杜克大学</b> · 电子与计算机工程硕士在读<br>方向为机器学习与人工智能，预计 2028 年 5 月毕业。</dd>
      </dl>`,
     next:t('查看一页简历','View my résumé'),jump:'resume'},
    window.skylarkMargins.chapter
  ];
  for(const b of hero.querySelectorAll('[data-chapter]'))$('.name',b).textContent=chapters[+b.dataset.chapter].title;
  const {projects,partLabels,events,boards,timing}=window.skylarkCatalogue;
  const routes=['home','bio','work','detail','sound','resume','notes'];
  const link=(key,txt)=>'<button class="more" data-go="'+key+'">'+txt+' <span>↗</span></button>';
  const tabs=(attr,labels)=>labels.map((n,i)=>'<button data-'+attr+'="'+i+'">'+n+'</button>').join('');
  pages.innerHTML=`
    <nav class="bar" aria-label="${t('站内导航','Site navigation')}">
      <button data-home><span aria-hidden="true">←</span> ${t('首页','Home')}</button>
      <button data-go="bio">${t('自述','About')}</button>
      <button data-go="work">${t('作品','Work')}</button>
      <button data-go="resume">${t("简历","CV")}</button>
      <button data-go="notes">${t('记录','Notes')}</button>
      <button data-go="sound">${t('听歌','Music')}</button>
      <button data-language aria-label="${t('Switch to English','切换为中文')}">${t('EN','中文')}</button>
      <button data-sound aria-pressed="false"><span class="equalizer" aria-hidden="true"><i></i><i></i><i></i></span><span data-sound-label></span></button>
    </nav>
    <section data-view="notes" aria-label="${t('记录空间','Journal')}" hidden></section>
    <section data-view="bio" aria-label="${t('个人自述','About me')}" hidden>
     <div class="spread story">
      <div class="diary">
        <div class="chapter-art" data-art="0">
          <span class="signature">Skylark</span><span class="halo"></span>
          <img data-hui loading="lazy" decoding="async" src="assets/hui-af.webp" alt="${t('托着腮的惠','Megumi, chin in hand')}">
          <span class="postscript">Megumi &amp; Skylark</span>
        </div>
        <div class="chapter-art journey" data-art="1" hidden></div>
        <div class="chapter-art margins" data-art="2" hidden>${window.skylarkMargins.art}</div>
      </div>
      <article class="story-copy">
        <div class="tabs" aria-label="${t('选择自述章节','Biography chapters')}">${tabs('chapter',chapters.map(c=>c.title))}</div>
        <div class="words" aria-live="polite"></div>
        <footer><a href="https://github.com/znzky04" target="_blank" rel="noopener">GitHub ↗</a><button data-liner>${t('个人收藏','Favorites')} ↗</button>
          <address class="bio-contact">${window.skylarkContact}</address>
        </footer>
      </article>
     </div>
    </section>
    <section data-view="work" aria-label="${t('作品目录','All work')}" hidden>
      <div class="catalogue">
        <div class="catalogue-head"><h2>${t('作品选集','Selected work')}</h2><i>${t('Selected Works','Portfolio')}</i></div>
        <div class="shelf">
          <figure class="preview" aria-hidden="true">${projects.map((p,i)=>'<img loading="lazy" decoding="async" width="800" height="800" data-cover="'+i+'" alt="" src="'+p.image+'">').join('')}</figure>
          <div class="index">${projects.map((p,i)=>`<button data-project="${i}">
          <img loading="lazy" decoding="async" alt="" src="${p.image}"><span class="serial">${num(i)}</span>
          <span class="listing"><strong>${p.title}${p.status?'<small class="work-status"> · '+p.status+'</small>':''}</strong><span>${p.line}</span></span>
          <span class="genre">${p.type}</span><span class="out">↗</span></button>`).join('')}</div>
        </div>
      </div>
    </section>
    <section data-view="detail" aria-label="${t('作品详解','Project details')}" hidden>
      <article class="spread study">
        <div class="case-art"><figure><button data-zoom aria-label="${t('放大图版','Enlarge')}"></button><figcaption></figcaption></figure></div>
        <div class="case-copy">
          <div class="meta"></div><h2></h2>
          <div class="tabs" aria-label="${t('选择作品章节','Project chapters')}">${tabs('part',partLabels)}</div>
          <div class="narrative" aria-live="polite"></div>
          <footer><button data-go="work">← ${t('作品目录','All work')}</button><button data-next>${t('下一件作品','Next project')} →</button></footer>
        </div>
      </article>
    </section>
    <section data-view="sound" aria-label="${publicEdition?t('本站配乐','Site music'):t('个人选曲','Playlist')}" hidden>
     <div class="spread listening">
       <div class="listening-art">
         <span class="signature">Side A</span>
         <div class="lp"></div><img data-hui loading="lazy" decoding="async" src="assets/hui-bf.webp" alt="${t('戴耳机的惠','Megumi with headphones')}">
         <div class="aside-note"><i>From Skylark</i><p role="status"></p></div>
       </div>
       <article class="player">
         <span class="meta" data-edition></span><h2>${t('分你一边耳机','Share my headphones')}</h2>
         <div class="queue"></div>
         <div class="playhead"><span data-elapsed>0:00</span><input type="range" min="0" max="1000" step="1" value="0" data-seek aria-label="${t('播放位置','Track position')}"><span data-length></span></div>
         <div class="controls">
           <button data-step="-1" aria-label="${t('上一首','Previous track')}">←</button>
           <button data-listen aria-label="${t('播放','Play')}"></button>
           <button data-step="1" aria-label="${t('下一首','Next track')}">→</button>
           <label>${t('音量','Volume')} <input type="range" data-volume min="0" max="100" value="45" aria-label="${t('音量','Volume')}"></label>
         </div>
       </article>
     </div>
    </section>
    <section data-view="resume" aria-label="${t('简历','Résumé')}" hidden>${window.renderResume(projects)}</section>
    <svg class="seam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" stroke-width="4" stroke="currentColor" fill="none"/></svg>
    <dialog aria-label="${t('放大图版','Enlarge')}"><div class="enlargement"></div><button data-close>${t("关闭","Close")} ×</button></dialog>`;
  const edgeLight=$('.seam path'),views=$$('[data-view]'),back=$('[data-home]'),modal=$('dialog',pages);
  const dialogOpen=()=>!!$('dialog[open]');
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
    const more=c.href?`<a class="more" href="${c.href}">${c.next} <span>↗</span></a>`:link(c.jump,c.next);
    $('.words').innerHTML=`<span class="rubric">${num(i)} &nbsp; / &nbsp; ${c.en}</span><h2>${c.headline}</h2>${c.copy}${more}`;
    animate($('.words'));animate($('[data-art="'+i+'"]'));
  }
  function preview(i){
    for(const cover of $$('[data-cover]'))cover.classList.toggle('selected',i===+cover.dataset.cover);
    for(const item of $$('[data-project]'))item.classList.toggle('selected',i===+item.dataset.project);
  }
  for(const el of $$('[data-project]')){
    for(const event of ['pointerenter','focus'])el.addEventListener(event,()=>preview(+el.dataset.project));
  }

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
    const labels=p.tabs||partLabels;
    $$('[data-part]',pages).forEach((button,k)=>button.textContent=labels[k]);
    setTabs('part',j);
    $('.case-copy .meta').textContent=num(i)+'　/　'+p.type+'　 ·　'+p.time;
    $('.case-copy h2').textContent=p.title;
    $('.narrative').innerHTML=`<h3>${head}</h3><p>${first}</p><p>${second}</p>
      ${i===0&&j===2?timing:''}
      <div class="credits"><span>${p.role}</span><span>${p.tools}</span>
      ${p.repo?'<a href="https://github.com/znzky04/'+p.repo+'" rel="noopener" target="_blank">'+t("旧版仓库","Earlier version")+' ↗</a>':''}</div>`;
    $('[data-zoom]').innerHTML=art.startsWith('<')?art:'<img alt="'+caption+'" src="'+art+'">';
    $('[data-zoom]').setAttribute('aria-label',t('放大图版 · ','Enlarge · ')+caption);
    $('.case-art figcaption').textContent=caption;
    if(i===0&&j===2){
      if(still.matches){
        $('.timing').disabled=true;
        $('.timing b').textContent=t('原型平均用时','Prototype average');
      }else runTiming();
    }
    window.mountExhibit(i,j,events);
    animate($('.narrative'));animate($('.case-art figure'));
  }
  const queue=$('.queue'),seek=$('[data-seek]'),volume=$('[data-volume]');
  let library,clock;
  function meter(){
    const {duration,time:pos}=music;
    $('[data-elapsed]').textContent=time(pos);
    const fraction=clamp(pos/duration);
    seek.value=Math.round(fraction*1000);
    seek.style.setProperty('--fill',fraction*100+'%');
    seek.setAttribute('aria-valuetext',time(pos)+' / '+time(duration));
  }
  function sync(){
    const {tracks,index,playing}=music,track=tracks[index];
    if(library!==tracks){
      library=tracks;
      queue.innerHTML=tracks.map((t,i)=>`<button data-song="${i}"><span>${num(i)}</span><b>${t.name}</b><span>${time(t.duration)}</span></button>`).join('');
      $('[data-edition]').textContent=publicEdition?t('Site Music　 /　 本站配乐','Site Music'):t('Skylark’s Picks　 /　 个人选曲','Skylark’s Picks');
    }
    queue.children[index].lastElementChild.textContent=time(track.duration);
    setTabs('song',index);
    for(const label of $$('[data-track]'))label.textContent=music.error?t('曲目不可用','Unavailable'):track.name;
    const action=playing?t('暂停','Pause'):t('播放','Play');
    for(const btn of $$('[data-sound]')){
      btn.setAttribute('aria-pressed',String(playing));
      const label=music.error?t('重试音乐','Retry'):action+t('音乐',' music');
      $('[data-sound-label]',btn).textContent=label;
      btn.setAttribute('aria-label',label);
    }
    $('[data-listen]').setAttribute('aria-label',(music.error?t('重试','Retry'):action)+' '+track.name);
    $('[data-listen]').setAttribute('aria-pressed',String(playing));
    $('[data-length]').textContent=time(track.duration);
    volume.value=Math.round(music.volume*100);
    volume.style.setProperty('--fill',volume.value+'%');
    $('.aside-note p').textContent=music.error||track.review;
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

  // popstate already points to the destination. Keep the outgoing entry's
  // key until we have read its panel, including when traversing forward.
  const positions=new Map();
  let entry=null,serial=0;
  const newEntry=()=>performance.timeOrigin+'-'+(++serial);
  const atCollection=()=>['#collection','#liner'].includes(location.hash);
  function savePosition(source){
    if(!entry)return;
    const panel=section(current()),button=source||document.activeElement;
    positions.delete(entry);
    positions.set(entry,{top:panel.scrollTop,opener:panel.contains(button)?button:null});
    if(positions.size>64)positions.delete(positions.keys().next().value);
    entry=null;
  }
  function trackPosition(view,record){
    // The journal and favorites manage their own history and focus.
    if(view==='notes'||atCollection())return;
    entry=history.state?.skylarkEntry;
    if(!entry){
      entry=newEntry();
      history.replaceState({...history.state,skylarkEntry:entry},'');
    }
    const saved=!record&&positions.get(entry);
    if(!saved)return;
    // Chapter scripts finish rebuilding the dates after this callback. Until
    // then the panel can be shorter and clamp a saved position near the end.
    const panel=section(view),key=entry;
    requestAnimationFrame(()=>{
      if(entry===key)panel.scrollTop=saved.top;
    });
    // The biography rebuilds its chapter link on every visit.
    const opener=saved.opener?.matches('.more')?$('.words .more',panel):saved.opener;
    if(panel.contains(opener))opener.focus({preventScroll:true});
  }
  function remember(){
    let hash=current();
    if(hash==='detail')hash='work/'+projects[project].slug+'/'+(part+1);
    if(hash==='bio')hash+='/'+(chapter+1);
    if(location.hash!=='#'+hash)history.pushState({skylarkEntry:newEntry()},'','#'+hash);
  }
  function enter(view,source,n,j,record=true){
    if(!routes.includes(view)||view==='home')return;
    const previous=current();
    savePosition(source);
    if(previous==='home')origin=source||bio;
    if(modal.open)modal.close();
    // Returning from Favorites should retain both the reading position and its opener.
    const sameChapter=previous===view&&(view==='bio'&&chapter===n||view==='detail'&&project===n&&part===(j??0));
    if(!sameChapter)prepare(view,n,j);
    body.dataset.page=view;
    pages.inert=false;pages.setAttribute('aria-hidden','false');
    hero.inert=true;
    if(previous==='home'||progress<1){back.focus({preventScroll:true});finish(1)}
    else if(previous!==view||source?.hasAttribute('data-next')){
      animate(section(view));
      if(!$('.bar').contains(document.activeElement))back.focus({preventScroll:true});
    }
    if(record)remember();
    if(view==='notes')window.nocturneJournal.open(section(view));
    else if(previous==='notes')window.nocturneJournal.close();
    sync();
    trackPosition(view,record);
  }
  window.skylarkVisit=(slug,source)=>{
    const index=projects.findIndex(p=>p.slug===slug);
    if(index>=0)enter('detail',source,index);
    else if(slug==='sound')enter('sound',source);
  };
  function leave(record=true){
    if(modal.open)modal.close();
    if(current()==='home')return;
    savePosition();
    if(current()==='notes')window.nocturneJournal.close();
    hero.style.visibility='';
    body.dataset.page='home';
    hero.inert=false;
    origin.focus({preventScroll:true});
    pages.inert=true;pages.setAttribute('aria-hidden','true');
    if(record)remember();
    finish(0);sync();
  }
  function restore(){
    const hash=atCollection()?history.state?.collection?.from||'#home':location.hash;
    const [view,id,f]=hash.slice(1).split('/');
    const i=projects.findIndex(p=>p.slug===id);
    if(view==='work'&&i!==-1)enter('detail',null,i,['1','2','3'].includes(f)?+f-1:0,false);
    else if(view==='bio')enter('bio',null,['1','2','3'].includes(id)?+id-1:0,0,false);
    else if(view.split('?')[0]==='notes')enter('notes',null,0,0,false);
    else if(view==='sound'||view==='work'||view==='resume')enter(view,null,0,0,false);
    else leave(false);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.closest('dialog')&&!modal.contains(b))return;
    const d=b.dataset;
    if('home' in d)leave();
    else if(d.go==='hui')window.openHui(b);
    else if(d.go==='collection')window.collection.open(b);
    else if('resumeWork' in d)enter('detail',b,projects.findIndex(p=>p.slug===d.resumeWork));
    else if('printResume' in d)window.print();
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
        $('[data-project="'+((i+dir+projects.length)%projects.length)+'"]').focus();break;
      }
      case 'detail':enter('detail',null,project,shift(part));break;
      case 'sound':
        music.step(dir);
        if(queue.contains(document.activeElement))queue.children[music.index].focus();
        break;
    }
  }
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||dialogOpen()||e.target.closest('dialog,#hui-guide')||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input')&&e.key!=='Escape')return;
    if(e.key==='Escape'){
      if(current()==='detail')enter('work');
      else leave();
    }else if(e.key==='ArrowDown'&&current()==='home')enter('bio');
    else if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();move(e.key==='ArrowRight'?1:-1);
    }
  });
  window.addEventListener('popstate',restore);
  if(location.hash)restore();
  hero.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&e.deltaY>18&&!hand&&!animating&&current()==='home'&&!dialogOpen())enter('bio');
  },{passive:true});
  // Capture only after a drag. Ordinary taps retain their native click and focus.
  let blockedUntil=0;
  hero.addEventListener('click',e=>{
    if(e.detail&&performance.now()<blockedUntil){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  hero.addEventListener('pointerdown',e=>{
    blockedUntil=0;
    if(!e.isPrimary||e.button!==0||animating||current()!=='home'||dialogOpen())return;
    hand={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
  });
  window.addEventListener('pointermove',e=>{
    if(e.pointerId!==hand?.id||dialogOpen())return;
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
    if(!axis||current()!=='home'||dialogOpen())return;
    blockedUntil=performance.now()+350;
    if(e.type==='pointerup'&&axis==='x'&&Math.abs(dx)>42)move(Math.sign(dx));
    if(e.type==='pointerup'&&axis==='y'&&dy>Math.min(80,innerHeight*.135))enter('bio');
    else if(progress>0)finish(0);
    else pages.hidden=true;
  }
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,release);

})();
