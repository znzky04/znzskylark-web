// The guide lives outside #pages and #hui-pet. A non-modal sleeve keeps the actual
// frame animation visible and prevents the site's arrow shortcuts entering the editor.
(() => {
  'use strict';
  if(location.protocol==='file:')return;
  const {en,t}=window.edition;
  const projectNames=new Map(window.skylarkCatalogue.projects.map(p=>[p.slug,p.title]));
  const pages={
    home:['A · 01',t('唱片封面','Cover')],
    'bio/1':['A · 02',t('日常里的我','About Enze')],
    'bio/2':['A · 03',t('求学经历','Education')],
    'bio/3':['A · 04',t('写在页边','In the margins')],
    work:['B · 01',t('作品选集','Work')],
    resume:['B · 02',t('一页简历','Résumé')],
    sound:['B · 03',t('听歌','Music')],
    notes:['B · 04',t('记录空间','Journal')]
  };
  for(const [id,name] of projectNames)for(let i=1;i<=3;i++)pages['work/'+id+'/'+i]=['B · 0'+i,name];
  function here(){
    // Never include a journal path, post ID, search string or any page contents.
    const view=document.body.dataset.page;
    if(view==='notes')return 'notes';
    const hash=location.hash.slice(1);
    if(Object.hasOwn(pages,hash))return hash;
    if(view==='bio')return 'bio/1';
    if(view==='detail'&&projectNames.has(hash.split('/')[1]))return 'work/'+hash.split('/')[1]+'/1';
    return Object.hasOwn(pages,view)?view:'home';
  }
  const player=window.skylarkAudio;
  const edition=player.local?'a':'p';
  const trackIndex=key=>{
    if(typeof key!=='string'||!/^play\/[ap][1-6]$/.test(key)||key[5]!==edition)return -1;
    const n=Number(key[6])-1;
    return player.tracks[n]?n:-1;
  };
  const valid=key=>typeof key==='string'&&(Object.hasOwn(pages,key)||/^collection(?:\/[123])?$/.test(key)
    ||['studio','versions','legacy'].includes(key)||trackIndex(key)>=0);
  const el=(tag,cls,label)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(label!=null)e.textContent=label;
    return e;
  };
  const compact=matchMedia('(max-width: 640px)');
  const touch=matchMedia('(pointer: coarse)');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const vv=window.visualViewport;
  const clamp=(x,l,r)=>Math.max(l,Math.min(x,r));
  const start=t(['他为什么做这个网站？','惠，你怎么看小云雀？','给我挑一首歌','惠，你起个话题吧'],
                ['Why did he build this site?','What’s your take on Enze?','Pick a song for me','You pick a topic']);
  function prompts(key){
    const thisPage=t('讲讲这一页','Explain this page');
    if(key==='home')return start;
    if(key.startsWith('work/'))return [thisPage,t('它是怎么做的？','How does it work?'),t('换一个作品','Another project')];
    if(key==='work')return t(['哪件最能代表他？','我对声音感兴趣','我喜欢游戏'],['Which one is most representative?','I’m into audio','I like games']);
    if(key==='sound')return t(['这首歌叫什么？','你最偏心哪首？','他喜欢哪类音乐？'],['What song is this?','Your favorite track?','What music does he like?']);
    if(key==='notes')return [thisPage,t('怎么给他留言？','Where can I leave a message?'),t('怎么联系他？','How do I contact him?')];
    if(key==='resume')return [thisPage,t('他实习时做了什么？','What did he do as an intern?'),t('怎么联系他？','How do I contact him?')];
    if(key==='bio/2')return [thisPage,t('他做过哪些研究？','What research did he do?'),t('怎么联系他？','How do I contact him?')];
    return [thisPage,start[1],start[2]];
  }

  window.createHuiGuide=({root,cues,ask,react})=>{
    const panel=el('section');
    panel.id='hui-guide';panel.hidden=true;
    panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');
    panel.setAttribute('aria-labelledby','hg-title');
    panel.innerHTML=`
      <header class="hg-heading">
        <div><span class="hg-side"></span><span class="hg-place"></span>
          <nav class="hg-flip" hidden aria-label="${t('回看对话','Conversation history')}">
            <button class="hg-prev" aria-label="${t('上一问','Previous question')}">←</button>
            <span></span>
            <button class="hg-next" aria-label="${t('下一问','Next question')}">→</button>
          </nav>
        </div>
        <h2 id="hg-title"><i>Megumi</i><span>${t('问问惠','Ask me')}</span></h2>
        <button class="hg-clear" aria-label="${t('清空对话','Clear conversation')}" title="${t('清空对话','Clear conversation')}">
          <svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1.6 7M4 4v6h6"/></svg>
        </button>
        <button class="hg-close" aria-label="${t('收起对话','Close conversation')}" title="Esc">
          <svg viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19"/></svg>
        </button>
      </header>
      <div class="hg-body" role="log" aria-live="polite" aria-relevant="additions" tabindex="0" aria-label="${t('对话','Conversation')}"></div>
      <div class="hg-prompts" role="group" aria-label="${t('可以这样问','Suggested questions')}"></div>
      <label class="hg-cloud" hidden><input type="checkbox" autocomplete="off">
        <span>${t('本次对话允许将当前问题和相关公开资料发给 DeepSeek。请勿填写隐私信息。','Allow DeepSeek to process questions and relevant public excerpts this chat. Keep personal details out.')}</span></label>
      <form class="hg-form">
        <textarea maxlength="240" rows="1" autocomplete="off" spellcheck="false" placeholder="${t('想问我什么？','Ask me something…')}" aria-label="${t('写给惠的问题','Ask Megumi a question')}"></textarea>
        <button type="submit" aria-label="${t('发送','Send')}" disabled>
          <svg viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
        </button>
      </form>`;
    document.body.append(panel);
    const get=s=>panel.querySelector(s);
    const input=get('textarea'),send=get('[type=submit]'),clear=get('.hg-clear');
    const log=get('.hg-body'),choices=get('.hg-prompts'),form=get('form');
    const cloud=get('.hg-cloud'),consent=cloud.querySelector('input');
    let checkedCloud=false;
    async function cloudOption(){
      if(checkedCloud)return;
      checkedCloud=true;
      try{
        const status=await fetch('/api/hui/health',{cache:'no-store',credentials:'omit',redirect:'error',
          referrerPolicy:'no-referrer',signal:AbortSignal.timeout(3500)});
        if(status.ok&&(await status.json()).cloud===true){cloud.hidden=false;position()}
      }catch{ /* A static-only edition has no cloud setting. */ }
    }
    for(const icon of panel.querySelectorAll('svg'))icon.setAttribute('aria-hidden','true');
    const turns=[],flip=get('.hg-flip'),prev=get('.hg-prev'),next=get('.hg-next');
    let pending=null,state={},lastPage='',placement,index=-1;
    function visible(){return !panel.hidden}
    function position(){
      if(!visible()||placement)return;
      placement=requestAnimationFrame(()=>{
        placement=0;
        if(!visible())return;
        const w=vv?.width||innerWidth,h=vv?.height||innerHeight;
        const l=vv?.offsetLeft||0,top=vv?.offsetTop||0;
        const x=root.offsetLeft,y=root.offsetTop,pw=root.offsetWidth,ph=root.offsetHeight;
        const mobile=compact.matches||w<=640;
        const gap=mobile?10:16;
        const reserve=mobile&&h<500?clamp(h-310,0,ph+8):!mobile&&h<500?32:0;
        panel.style.setProperty('--hg-width',Math.floor(w-gap*2)+'px');
        panel.style.setProperty('--hg-height',Math.floor(h-gap*2-reserve)+'px');
        panel.classList.toggle('hg-small',h<500);
        panel.classList.toggle('hg-low',h<335);
        const a=panel.offsetWidth,b=panel.offsetHeight;
        let left,up,shift=0,slide=0,tuck=false;
        if(mobile){
          left=l+(w-a)/2;
          up=top+h-b-gap;
          // Keep her next to the fold when the phone keyboard appears.
          if(y+ph>up+2){
            if(up-top>ph)shift=up-ph-y+3;
            else tuck=true;
          }
        }else{
          const sideSpace=x-l>=a+26||l+w-x-pw>=a+26;
          const above=y-top>=b+26,below=top+h-y-ph>=b+26;
          const sleeve=here()==='home'&&x>l+w*.66&&w>=1050&&h>=b+110;
          if(sleeve){
            left=l+w-Math.round(.044*w)-a;
            up=top+Math.max(78,Math.round(.103*h));
            slide=left-pw-x+10;
            shift=clamp(up+b-.7*ph,top+gap,top+h-ph-gap)-y;
          }else if(above||below||!sideSpace){
            left=clamp(x+pw/2-a/2,l+gap,l+w-a-gap);
            up=above?y-b-12:clamp(y+ph+12,top+gap,top+h-b-gap);
          }else{
            left=x-l>=a+26?x-a-10:x+pw+10;
            up=clamp(y+ph*.7-b*.7,top+gap,top+h-b-gap);
          }
        }
        if(!mobile&&h<500)up=Math.max(up,top+h-b-gap);
        root.classList.toggle('hg-tucked',tuck);
        root.style.translate=shift||slide?Math.round(slide)+'px '+Math.round(shift)+'px':'';
        panel.style.left=Math.round(left)+'px';panel.style.top=Math.round(up)+'px';
        panel.style.transformOrigin=(x+pw/2>left+a/2?'right':'left')+' '+(y>up?'bottom':'top');
      });
    }
    function resize(){
      input.style.height='auto';
      input.style.height=Math.min(input.scrollHeight,72)+'px';
      send.disabled=!!pending||!input.value.trim();
    }
    function suggest(items){
      choices.replaceChildren();
      for(const text of items){
        const b=el('button','',text);
        b.type='button';
        b.onclick=()=>askQuestion(text);
        choices.append(b);
      }
    }
    function stamp(key){
      const [side,label]=pages[key];
      get('.hg-side').textContent='SIDE '+side;
      get('.hg-place').textContent=label;
    }
    function intro(key){
      const greeting=key==='home'?t('嗨，叫我惠就好。','Hi, I’m Megumi.'):t('翻到「'+pages[key][1]+'」了。','We’re on '+pages[key][1]+'.');
      const lead=key==='home'?t('封面上那个我还在摆姿势。趁她没空，先跟我聊两句？',
        'The other me has to hold that pose on the cover. I get to chat with you.'):
        key==='notes'?t('这里我只负责指路，文章和留言我看不到。','I can show you around here, but I can’t read the entries or messages.'):
        key==='sound'?t('你挑一首，我来翻小云雀留在唱片旁边的那句话。','Pick a track and I’ll find the note beside it.'):
        t('有个细节我挺喜欢。想从这一页聊起吗？','There’s a detail here I like. Shall we start with this page?');
      const greetingBlock=el('div','hg-intro');
      greetingBlock.append(el('strong','',greeting),el('p','',lead));
      log.replaceChildren(greetingBlock);panel.classList.add('hg-fresh');
      clear.disabled=true;flip.hidden=true;log.scrollTop=0;suggest(prompts(key));position();
    }
    function close(focus=true){
      if(!visible())return;
      panel.hidden=true;root.style.translate='';root.classList.remove('hg-tucked');
      ask.setAttribute('aria-expanded','false');
      if(focus)cues.focus({preventScroll:true});
    }
    function open(){
      cloudOption();
      const key=here();
      stamp(key);
      if(!log.children.length||panel.classList.contains('hg-fresh'))intro(key);
      else if(key!==lastPage&&!pending)suggest(pagePrompts(key));
      lastPage=key;
      panel.hidden=false;ask.setAttribute('aria-expanded','true');position();
      resize();
      (touch.matches?panel:input).focus({preventScroll:true});
      if(!state.topic&&!pending)react('wave');
    }
    function follow(route){
      if(!valid(route))return;
      // All side effects require a visitor click. Neither chat nor a model
      // can supply a URL, an audio source or an arbitrary player command.
      const song=trackIndex(route);
      if(song>=0){
        if(player.index!==song)player.select(song);
        else if(!player.playing)player.toggle();
        return;
      }
      if(route==='versions'||route==='legacy'){
        const dest=route==='versions'?'https://github.com/znzky04/znzskylark-web#历代个人网站':'/?legacy=1';
        window.open(dest,'_blank','noopener,noreferrer');
        return;
      }
      close();
      if(route==='studio')window.openHui(cues);
      else if(route.startsWith('collection')){
        window.collection.open(cues);
        const leaf=Number(route.split('/')[1]||1)-1;
        document.querySelector('dialog.liner[open] [data-leaf="'+leaf+'"]')?.click();
      }else if(location.hash!=='#'+route)location.hash=route;
    }
    function turn(text,question=false){
      const p=el('p',question?'hg-question':'hg-answer',text);
      log.append(p);
      return p;
    }
    function pagePrompts(key){
      const data=turns[index]?.data;
      return state.preference==='chat'||data?.questions.length===0?[]:prompts(key);
    }
    function show(n){
      if(n<0||n>=turns.length)return;
      index=n;
      const {message,data,page}=turns[n];
      state=data.context;
      log.replaceChildren();turn(message,true);
      const p=turn(data.text);
      if(data.links.length){
        const links=el('span','hg-links');
        for(const link of data.links){
          if(!valid(link.route))continue;
          const a=el('button','',link.label);
          if(trackIndex(link.route)>=0)a.dataset.play=link.route;
          a.onclick=()=>follow(link.route);
          links.append(a);
        }
        p.append(links);
      }
      flip.hidden=turns.length<2;
      prev.disabled=n===0;next.disabled=n===turns.length-1;
      flip.querySelector('span').textContent=String(n+1).padStart(2,'0')+' / '+String(turns.length).padStart(2,'0');
      suggest(page===here()?data.questions:pagePrompts(here()));
      log.scrollTop=0;
      syncTrack();
      // Long pasted questions should not push the entire answer below the fold.
      if(log.firstElementChild.offsetHeight>log.clientHeight*.45)
        log.scrollTop=log.firstElementChild.offsetHeight-Math.min(42,log.clientHeight*.3);
    }
    function syncTrack(){
      for(const button of log.querySelectorAll('[data-play]')){
        const n=trackIndex(button.dataset.play);
        if(n<0)continue;
        const active=player.playing&&player.index===n;
        button.textContent=(active?t('正在播放 ','Playing '):t('播放 ','Play '))+player.tracks[n].name;
        button.disabled=active;
      }
    }
    document.addEventListener('musicchange',syncTrack);
    panel.tabIndex=-1;
    prev.onclick=()=>{show(index-1);if(prev.disabled)next.focus({preventScroll:true})};
    next.onclick=()=>{show(index+1);if(next.disabled)prev.focus({preventScroll:true})};
    async function askQuestion(value){
      const message=value.trim();
      if(!message||pending||message.length>240)return;
      const key=here();
      lastPage=key;stamp(key);
      const allowCloud=!cloud.hidden&&consent.checked;
      const controller=new AbortController();
      pending=controller;
      log.replaceChildren();flip.hidden=true;
      panel.classList.remove('hg-fresh');panel.classList.add('hg-wait');
      position();
      clear.disabled=false;
      if(input.value.trim()===message)input.value='';
      resize();
      if(!touch.matches)input.focus({preventScroll:true});
      else if(document.activeElement===input)input.blur();
      turn(message,true);
      const waiting=turn(t('我翻翻看…','Let me check…'));
      waiting.classList.add('hg-thinking');log.scrollTop=log.scrollHeight;
      const timeout=setTimeout(()=>controller.abort(),11500);
      let busy=false;
      try{
        const response=await fetch('/api/hui/chat',{method:'POST',cache:'no-store',credentials:'omit',
          redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal,
          headers:{'Content-Type':'application/json'},
          // Only a bounded playlist ID and play/pause bit. No title, file,
          // listening history, playback time or other page content.
          body:JSON.stringify({message,page:key,lang:en?'en':'zh',...(allowCloud?{cloud:true}:{}),
            context:{...state,player:(player.playing?edition.toUpperCase():edition)+(player.index+1)}})});
        busy=response.status===429;
        if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error();
        const data=await response.json();
        if(pending!==controller)return;
        if(typeof data.text!=='string'||!Array.isArray(data.links)||!Array.isArray(data.questions)||!data.context)throw Error();
        turns.push({message,data,page:key});
        if(turns.length>12)turns.shift();
        show(turns.length-1);
        if(visible()&&data.cue&&key===here())react(data.cue);
      }catch{
        if(pending!==controller)return;
        waiting.remove();
        const p=turn(busy?t('让我歇一会儿，稍后再问我吧。','Give me a moment, then try again.'):
          t('暂时没能接上。你可以再试一次，或直接去看作品。','I couldn’t connect. Try again or open the projects.'));
        const links=el('span','hg-links'),retry=el('button','',t('再试一次','Try again')),work=el('button','',t('作品选集','Browse work'));
        retry.onclick=()=>askQuestion(message);
        if(index>=0){
          const back=el('button','',t('回到上一问','Back to last question'));
          back.onclick=()=>show(index);links.append(back);
        }
        work.onclick=()=>follow('work');links.append(retry,work);p.append(links);
        log.scrollTop=log.scrollHeight;
      }finally{
        clearTimeout(timeout);
        if(pending===controller){
          pending=null;panel.classList.remove('hg-wait');
          resize();
        }
      }
    }
    clear.onclick=()=>{
      pending?.abort();pending=null;state={};input.value='';turns.length=0;index=-1;consent.checked=false;
      panel.classList.remove('hg-wait');intro(here());resize();
      (touch.matches?panel:input).focus({preventScroll:true});
    };
    get('.hg-close').onclick=()=>close();
    input.addEventListener('input',resize);
    form.onsubmit=e=>{e.preventDefault();askQuestion(input.value)};
    panel.addEventListener('keydown',e=>{
      if(e.isComposing||e.keyCode===229)return;
      if(e.key==='Escape'){e.preventDefault();close()}
      if(e.target===input&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();askQuestion(input.value)}
      if(choices.contains(e.target)&&['ArrowLeft','ArrowRight'].includes(e.key)){
        const buttons=[...choices.children];
        e.preventDefault();
        buttons[(buttons.indexOf(e.target)+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length].focus();
      }
    });
    document.addEventListener('pointerdown',e=>{
      if(visible()&&!panel.contains(e.target))close(false);
    },true);
    document.addEventListener('focusin',e=>{
      if(visible()&&!panel.contains(e.target)&&!root.contains(e.target))close(false);
    });
    window.addEventListener('popstate',()=>close(false));
    window.addEventListener('resize',position);
    vv?.addEventListener('resize',position);
    vv?.addEventListener('scroll',position);
    if(!reduce.matches)panel.classList.add('hg-animate');
    return {open,close,visible,position};
  };
})();
