// Public reading never opens the draft database. Only the writing desk does.
(() => {
  'use strict';
  const {t}=window.edition;
  const base='https://znzskylark.150-109-198-209.sslip.io/notes';
  const categories={life:t('生活','Life'),study:t('学习','Study'),games:t('游戏','Games'),anime:t('动漫','Anime'),messages:t('留言','Messages')};
  const secret=t('我眼中的我','Through my eyes');
  const bookmarkKey='znzskylark:larkie-bookmark:v1';
  let host,confirmed=false,version=0,robots;
  const el=(tag,cls,label)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(label!=null)e.textContent=label;
    return e;
  };
  function button(label,run,cls=''){
    const b=el('button',cls,label);
    b.type='button';b.onclick=run;return b;
  }
  function original(url,label){
    const a=el('a','nt-external',label+' ↗');
    a.href=(live?'/notes':base)+url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function writer(suffix,label){
    const a=el('a','nt-write',label);
    const language=t('','?lang=en');
    a.href=live?'./desk.html'+language+'#/notes'+suffix:new URL('/'+language+'#notes'+suffix,base).href;
    return a;
  }
  const path=p=>'/'+p.category+'/'+encodeURIComponent(p.slug);
  const markable=p=>Object.hasOwn(categories,p.category)&&p.category!=='messages';
  function mark(){
    try{return JSON.parse(localStorage.getItem(bookmarkKey))}catch{return null}
  }
  function save(value){
    try{
      if(value)localStorage.setItem(bookmarkKey,JSON.stringify(value));
      else localStorage.removeItem(bookmarkKey);
      return true;
    }catch{return false}
  }
  function guard(enable){
    if(enable&&!robots){
      robots=el('meta');robots.name='robots';robots.content='noindex,nofollow';
      document.head.append(robots);
    }else if(!enable){robots?.remove();robots=null;confirmed=false;delete window.nocturneReflections}
  }
  // Sort after collecting every page. Keep the original reading order within
  // the unpinned group, even when returning to it after removing a pin.
  const byPin=(a,b)=>(b.pinnedAt||'').localeCompare(a.pinnedAt||'');
  // Only single-entry requests include the pairing cookie.
  const live=window.skylarkPublic===true;
  let pending;
  async function published(special,category,slug,signal){
    const endpoint='/api/private-notes/public/posts';
    async function get(scope,cursor,id){
      const query=new URLSearchParams({category:scope});
      if(cursor)query.set('cursor',cursor);
      const response=await fetch(endpoint+(id?'/'+encodeURIComponent(id):'')+'?'+query,{
        signal,credentials:id?'same-origin':'omit',redirect:'error',cache:'no-store',headers:{Accept:'application/json'}
      });
      if(!response.ok||!response.headers.get('content-type')?.startsWith('application/json'))throw Error('Journal not connected');
      return response.json();
    }
    const rows=[],seen=new Set();
    let cursor=null;
    do{
      const page=await get(special?'reflections':'journal',cursor);
      if(!Array.isArray(page.posts))throw Error('Invalid index');
      for(const post of page.posts){
        const {id,category:kind,slug:key,title,plainText,updatedAt}=post;
        if(!(special?kind==='reflections':Object.hasOwn(categories,kind))||id!==key||
          typeof key!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(key)||typeof title!=='string'||
          typeof plainText!=='string'||typeof updatedAt!=='string'||!Number.isFinite(Date.parse(updatedAt)))continue;
        rows.push({id,category:kind,slug:key,title,plainText,date:updatedAt.slice(0,10),source:'public',pinnedAt:post.pinnedAt});
      }
      cursor=page.nextCursor;
      if(cursor&&(!/^[1-9]\d{0,17}$/.test(cursor)||seen.has(cursor)))throw Error('Invalid cursor');
      seen.add(cursor);
    }while(cursor);
    const entry=slug&&rows.find(p=>p.category===category&&p.slug===slug);
    if(entry){
      const {post,canDelete,canPin}=await get(category,null,entry.id);
      if(post?.id!==entry.id||post.category!==entry.category||post.content?.type!=='doc')throw Error('Invalid article');
      Object.assign(entry,{title:post.title,content:post.content,rev:post.rev,date:post.updatedAt.slice(0,10),
        pinnedAt:post.pinnedAt,canPin:canPin===true&&Number.isSafeInteger(post.rev)&&post.rev>0,
        canDelete:canDelete===true&&Number.isSafeInteger(post.rev)&&post.rev>0});
    }
    return special?rows:rows.sort((a,b)=>b.date.localeCompare(a.date));
  }
  function read(special){
    const name=special?'nocturneReflections':'nocturnePosts';
    if(Array.isArray(window[name]))return Promise.resolve(window[name]);
    return new Promise((resolve,reject)=>{
      const s=el('script');
      s.src=special?'notes-data/reflections.js':'notes-data/public.js';
      s.onerror=()=>{s.remove();reject(Error('No local edition'))};
      s.onload=()=>{
        s.remove();
        const data=window[name];
        if(special&&!confirmed)delete window[name];
        if(Array.isArray(data))resolve(data);else reject(Error('Missing notes'));
      };
      document.head.append(s);
    });
  }
  function go(suffix=''){
    if(location.hash!=='#notes'+suffix)history.pushState(null,'','#notes'+suffix);
    open(host);
  }
  function gate(box){
    const copy=el('div','nt-gate');
    copy.append(el('i','nt-kicker','Side B  /  Reflections'),el('h2','',secret),
      el('p','',t('你好，你能点进这里大概率是碰巧看到了而感到好奇才点进来的，这里的话都是我平时无法说出口，无法自己表达出来但是又做不到一直憋在心里的一些真心话，所以记录在这里。','Hi. You probably stumbled across this page and clicked out of curiosity. I write here because there are things I feel deeply but can’t say out loud. I never quite know how to put them into words, and I can’t keep holding them in.')),
      el('p','',t('如果你不认识我，不期待了解到日常生活中我的真实想法，这些东西不建议观看，对你不会有任何帮助；','If you don’t know me and have no particular interest in what goes through my mind from day to day, I’d suggest skipping these entries. I don’t think you’ll get anything out of them.')),
      el('p','',t('如果你认识我并且愿意看到较为丑陋，脆弱的我，你可以尝试看看，你也许会对我产生很多不一样的看法，无论怎么样，这些文字写的都是当时的我，不一定是现在的我，请你酌情斟酌真正的我是什么样的，我没有资格尝试约束你的任何行为，你可自作评判，感谢你看到这里，起码你有一瞬间对我产生了一丝好奇。','If you know me and you’re willing to see the uglier, more vulnerable parts of me, you could give them a read. You might see me quite differently afterwards. Whatever you think, these words reflect who I was when I wrote them. I may have changed since then. Please keep that in mind as you decide for yourself who I really am. I have no right to tell you what to do. You’re free to make up your own mind. Thank you for reading this far. Even if it was only for a moment, you were curious about me.')),
      button(t('继续读','Continue reading'),()=>{confirmed=true;open(host)},'nt-primary'),
      button(t('回到记录空间','Back to journal'),()=>go()));
    box.append(copy);
  }
  function shelf(box,rows,special,category,q){
    const head=el('header','nt-head'),title=el('div');
    title.append(el('i','nt-kicker',special?'Side B  /  Reflections':'Side B  /  Journal'),
      el('h2','',special?secret:t('记录空间','Journal')));
    head.append(title);
    const tools=el('div','nt-tools');
    if(special)tools.append(button(t('← 回到记录空间','← Back to journal'),()=>go()));
    const desk=writer('/author',t('留言与站主配对','Messages & pairing'));
    tools.append(desk);
    const compose=category==='messages'?'?category=messages':special?'?category=reflections':category?'?category='+category:'';
    const message=writer('/new?category=messages',t('给我留言','Leave a message'));
    if(!special)tools.append(message);
    if(live&&category!=='messages'){
      fetch('/api/private-notes/session',{credentials:'same-origin',cache:'no-store',redirect:'error',signal:pending.signal})
        .then(r=>r.ok?r.json():null).then(session=>{
          if(session?.paired!==true||!tools.isConnected)return;
          desk.textContent=t('写作台','Writing desk');
          message.remove();
          tools.append(writer('/new'+compose,t('写草稿','New draft')));
        }).catch(()=>{ /* Reading stays available without a session. */ });
    }
    head.append(tools);box.append(head);
    const controls=el('div','nt-controls'),filters=el('nav','nt-filters');
    const field=el('input','nt-search');field.type='search';field.value=q;
    field.placeholder=t('搜索标题或正文','Search titles and text');field.setAttribute('aria-label',field.placeholder);
    const list=el('div','nt-index');
    const url=()=>{
      const p=new URLSearchParams();
      if(category&&!special)p.set('category',category);
      if(field.value.trim())p.set('q',field.value.trim());
      return (special?'/reflections':'')+(p.size?'?'+p:'');
    };
    function draw(){
      list.replaceChildren();
      for(const item of filters.children)item.setAttribute('aria-pressed',String(category===item.dataset.filter));
      const term=field.value.trim().toLowerCase();
      const matched=rows.filter(p=>!p.legacyOnly&&(!category||p.category===category)&&(!term||(p.title+'\n'+p.plainText).toLowerCase().includes(term)));
      let group;
      for(const p of matched.sort(byPin)){
        const stamp=p.pinnedAt?'pinned':p.date.slice(0,4);
        if(group!==stamp){
          group=stamp;
          list.append(p.pinnedAt?el('h3','nt-kicker nt-pinned',t('置顶','Pinned')):el('h3','nt-year',group));
        }
        const b=button('',()=>go(path(p)+url().replace(/^\/reflections/,'')),'nt-row');
        if(p.pinnedAt)b.dataset.pinned='true';
        const left=el('span','nt-date',(p.pinnedAt?p.date:p.date.slice(5)).replaceAll('-','.'));
        if(!special)left.append(el('small','',categories[p.category]));
        const body=el('span','nt-entry');
        body.append(el('strong','',p.title),el('span','',p.summary||p.plainText.slice(0,130)));
        b.append(left,body,el('i','','↗'));list.append(b);
      }
      if(!matched.length)list.append(el('p','nt-empty',term?t('没有找到匹配的文字。','No matching entries.'):category==='messages'?t('这里还没有留言。','No messages yet.'):t('这一页还没有公开记录。','No published entries here yet.')));
    }
    if(!special){
      for(const [id,label] of Object.entries({'':t('全部','All'),...categories})){
        const b=button(label,()=>{category=id;go(url())});
        b.dataset.filter=id;filters.append(b);
      }
      controls.append(filters);
    }
    controls.append(field);box.append(controls);
    field.oninput=()=>{history.replaceState(null,'','#notes'+url());draw()};
    if(!special){
      const side=el('div','nt-side');
      side.append(button(secret+' ↗',()=>go('/reflections'),'nt-reflections'));
      const last=mark(),p=rows.find(p=>markable(p)&&'/notes'+path(p)===last?.path);
      if(p){
        side.append(button(t('继续读 · ','Resume · ')+p.title,()=>go(path(p)+'?passage='+last.passage),'nt-resume'),
          button(t('移除书签','Remove bookmark'),()=>{if(save(null))open(host)},'nt-clear'));
      }
      box.append(side);
    }
    box.append(list);draw();
    const tail=el('footer','nt-foot');
    tail.append(original(special?'/reflections':'',t('查看原站','Original site')));
    box.append(tail);
  }
  function article(box,p,rows,special,params){
    const back=special?'/reflections':'';
    const focus=params.get('passage');
    params.delete('passage');
    const suffix=params.size?'?'+params:'';
    const article=el('article','nt-reader');
    const bar=el('header','nt-tools');
    bar.append(button('← '+(special?secret:t('记录空间','Journal')),()=>go(back+suffix)));
    // The editor and the service still verify the actual permission.
    let canEdit=p.canDelete||p.canPin;
    if(p.source==='public'&&p.category==='messages'&&!canEdit){
      try{canEdit=!!localStorage.getItem('znzskylark:post-edit:'+p.id)}catch{}
    }
    if(p.source==='public'&&canEdit)bar.append(writer(path(p)+'/edit',t('编辑这篇','Edit entry')));
    if(live&&p.canPin){
      const status=el('div','nt-status');
      status.setAttribute('role','status');
      const label=()=>p.pinnedAt?t('取消置顶','Unpin'):t('置顶','Pin');
      const pin=button(label(),async()=>{
        if(pin.disabled)return;
        pin.disabled=true;
        status.textContent='';
        try{
          const {setEntryPin}=await import('./writer.js');
          p.pinnedAt=await setEntryPin(p.slug,!p.pinnedAt,p.rev);
          if(!article.isConnected){refresh();return}
          pin.textContent=label();
          status.textContent=p.pinnedAt?t('已置顶','Pinned'):t('已取消置顶','Unpinned');
          drawPager();
        }catch(error){
          status.textContent=error?.name==='Error'?error.message:t('请刷新后检查置顶状态。','Refresh to check the pin.');
        }finally{pin.disabled=false}
      },'nt-pin-entry');
      bar.append(pin);
      article.append(status);
    }
    if(live&&p.source==='public'&&p.canDelete){
      const feedback=el('div','nt-status');
      feedback.setAttribute('role','status');
      const label=t('删除','Delete');
      const remove=button(label,async()=>{
        if(remove.disabled||!window.confirm(t(
          '从新旧两站删除公开记录「'+p.title+'」？私稿和图片会保留。',
          'Delete “'+p.title+'” from both sites? A private draft and its images will be kept.'
        )))return;
        remove.disabled=true;remove.textContent=t('正在删除…','Deleting…');
        feedback.textContent='';
        try{
          const {removePublishedEntry}=await import('./writer.js');
          const result=await removePublishedEntry(p);
          if(mark()?.path==='/notes'+path(p))save(null);
          if(!article.isConnected)return;
          history.replaceState(null,'','#notes'+back+suffix);
          await open(host);
          const head=host?.querySelector('.nt-head');
          if(head){feedback.textContent=result;head.after(feedback)}
        }catch(error){
          feedback.textContent=error?.name==='Error'?error.message:t('删除未确认，请刷新后检查。','Deletion not confirmed. Refresh to check.');
          remove.disabled=false;remove.textContent=label;
        }
      },'nt-delete');
      remove.title=t('删除公开记录','Delete public entry');
      bar.append(remove);
      article.append(feedback);
    }
    article.prepend(bar);
    article.append(el('i','nt-kicker',p.date.replaceAll('-',' . ')+'   /   '+(special?secret:categories[p.category])),el('h2','',p.title));
    const body=el('div','nt-body');
    body.lang='zh-CN';body.append(window.renderNote(p));article.append(body);
    let target;
    if(markable(p)){
      const passages=[...body.querySelectorAll('p')].filter(node=>node.textContent.trim());
      const status=el('div','nt-status');status.setAttribute('role','status');
      function update(){
        const current=mark();
        for(const [i,node] of passages.entries()){
          const active=current?.path==='/notes'+path(p)&&current.passage===i;
          node.classList.toggle('nt-marked',active);
          node.lastElementChild.setAttribute('aria-pressed',String(active));
          node.lastElementChild.title=active?t('移除书签','Remove bookmark'):t('从这段续读','Bookmark this paragraph');
        }
      }
      for(const [i,node] of passages.entries()){
        const excerpt=node.textContent.trim().slice(0,72);
        const b=button('',()=>{
          const remove=node.classList.contains('nt-marked');
          const ok=save(remove?null:{path:'/notes'+path(p),title:p.title,passage:i,excerpt});
          update();status.textContent=ok?(remove?t('已移除书签','Bookmark removed'):t('已在这段留下书签','Paragraph bookmarked')):t('浏览器无法保存书签','Storage unavailable');
        },'nt-pin');
        b.setAttribute('aria-label',t('第 '+(i+1)+' 段书签','Bookmark paragraph '+(i+1)));
        node.id='larkie-passage-'+(i+1);node.append(b);
        if(focus===String(i))target=node;
      }
      update();article.append(status);
    }
    const sequence=rows.filter(n=>!n.legacyOnly&&(!params.get('category')||n.category===params.get('category'))&&(!params.get('q')||(n.title+'\n'+n.plainText).toLowerCase().includes(params.get('q').toLowerCase())));
    const foot=el('footer','nt-foot');
    function drawPager(){
      const ordered=sequence.slice().sort(byPin),i=ordered.indexOf(p);
      foot.replaceChildren();
      for(const dir of [-1,1]){
        const n=ordered[i+dir];
        if(i>=0&&n)foot.append(button((dir<0?t('← 上一篇','← Previous'):t('下一篇 →','Next →'))+'  '+n.title,()=>go(path(n)+suffix)));
      }
    }
    drawPager();
    article.append(foot);box.append(article);
    if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'center'}));
  }
  async function open(section,refresh=false){
    pending?.abort();
    const serial=++version;
    host=section;
    const route=location.hash.slice(6),[trail,query]=route.split('?');
    if(live&&/^\/(?:author|new|(?:study|anime|games|life|messages|reflections)\/[a-f0-9-]{36}\/edit)$/.test(trail)){
      location.replace(writer(route,'').href);
      return;
    }
    const [_,cat,slug]=trail.split('/');
    const params=new URLSearchParams(query);
    const special=cat==='reflections'||(!cat&&params.get('category')==='reflections');
    if(special)params.delete('category');
    const category=special?'reflections':[cat,params.get('category')].find(c=>Object.hasOwn(categories,c))||'';
    guard(special);
    const box=el('div','nt-page');
    if(!refresh){host.replaceChildren(box);host.scrollTop=0}
    if(special&&!confirmed){gate(box);return}
    const loading=el('p','nt-empty',t('正在翻页…','Opening…'));box.append(loading);
    const controller=pending=new AbortController();
    const timer=setTimeout(()=>controller.abort(),9000);
    try{
      const rows=live?await published(special,category,slug,controller.signal):await read(special);
      if(serial!==version)return;
      loading.remove();
      if(slug){
        const p=rows.find(p=>p.category===cat&&encodeURIComponent(p.slug)===slug);
        if(p)article(box,p,rows,special,params);
        else box.append(el('p','nt-empty',live?t('这篇记录暂未公开。','This entry is currently unavailable.'):t('这篇记录不在当前存档中。','Entry unavailable in this copy.')),button(t('回到记录空间','Back to journal'),()=>go()));
      }else shelf(box,rows,special,category,params.get('q')||'');
    }catch{
      if(serial===version){
        const link=original(special?'/reflections':'',t('打开原站','Visit original'));
        if(live){
          const panel=el('div','nt-gate');
          panel.append(el('i','nt-kicker','Side B  /  Journal'),el('h2','',special?secret:t('记录空间','Journal')),
            el('p','',t('手记暂时没能加载。你可以到原站读文章、写留言，或留在这里重试。','The journal could not load. Visit the original site to read and leave a message, or try again here.')),
            writer('/author',t('留言与站主配对','Messages & pairing')),link,button(t('重新加载','Try again'),()=>open(host),'nt-retry'));
          box.replaceChildren(panel);
        }else box.replaceChildren(el('p','nt-empty',t('本地存档不可用。','Local copy unavailable.')),link);
      }
    }finally{clearTimeout(timer)}
    if(serial===version){
      if(refresh){
        if(location.hash.slice(6)!==route)return;
        const top=host.scrollTop;
        const input=host.querySelector('.nt-search'),focused=input&&input===document.activeElement;
        const start=input?.selectionStart,end=input?.selectionEnd;
        host.replaceChildren(box);host.scrollTop=top;
        if(focused){
          const next=box.querySelector('.nt-search');
          next?.focus({preventScroll:true});next?.setSelectionRange(start,end);
        }
      }
      window.dispatchEvent(new Event('resize'));
    }
  }
  // Returning from the other edition must not leave a withdrawn article on screen.
  function refresh(){
    if(!live||document.hidden||document.body.dataset.page!=='notes'||!host?.querySelector('.nt-head,.nt-reader,.nt-retry'))return;
    open(host,true);
  }
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',event=>{if(event.persisted)refresh()});
  window.addEventListener('online',refresh);
  function close(){pending?.abort();version++;guard(false);host?.replaceChildren()}
  window.nocturneJournal={open,close};
})();
