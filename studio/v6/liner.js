// The optional collection is kept separate from the printable résumé.
(() => {
  const {en,t}=window.edition;
  const player=window.skylarkAudio;
  const publicEdition=!player.local;
  const firstTrack=player.tracks[0].name;
  const hero=document.querySelector('main.hero');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const book=document.createElement('dialog');
  book.className='liner';
  book.setAttribute('aria-labelledby','liner-title');
  const stories=[
    {label:t('游戏','Games'),en:'Player one',title:t('我喜欢的游戏','Games I love'),
      picks:t(['LOL','格斗游戏','共斗游戏','二次元游戏'],['LoL','Fighting games','Co-op action games','Anime-style games']),
      jump:'storm',action:t('看我和队友做的 Game Jam 游戏','See our game jam project')},
    {label:t('动画','Anime'),en:'After school',title:t('我爱看的题材','Anime I enjoy'),
      picks:t(['日常','恋爱喜剧','异世界','战斗'],['Slice of life','Romantic comedy','Isekai','Action']),
      jump:'panelroam',action:t('翻翻我和同学做的动漫杂志','Explore our anime catalogue')},
    {label:t('音乐','Music'),en:'On repeat',title:t('我喜爱的音乐类型','My favorite music genres'),
      picks:t(['流行','爵士','游戏配乐','动漫配乐'],['Pop','Jazz','Game soundtracks','Anime soundtracks']),
      jump:'sound',action:publicEdition?t('去听三首配乐','All 3 tracks'):t('去听六首选曲','All 6 tracks')}
  ];
  // Normalized mono RMS in 216 equal windows of site-theme.mp3, clockwise from twelve.
  const levels=[1,1,2,3,3,2,3,4,4,7,6,5,8,8,12,11,10,12,14,15,17,16,23,34,18,5,2,2,3,4,3,2,1,1,29,34,33,25,35,38,44,45,48,45,47,75,77,77,79,71,73,77,77,74,76,72,77,76,83,76,67,71,80,73,60,47,70,73,91,95,90,91,78,87,97,95,97,78,95,78,92,90,87,76,80,89,85,93,75,67,12,87,58,51,84,62,51,64,57,55,62,61,55,72,60,62,90,72,85,23,23,7,79,77,73,77,69,74,74,76,74,75,68,81,77,72,74,70,76,75,70,54,62,75,91,97,89,94,86,85,91,88,100,91,91,88,84,89,83,83,71,94,83,93,84,77,66,39,26,25,26,36,46,25,24,24,43,63,84,84,83,82,84,75,71,70,22,29,38,93,93,97,82,86,85,98,91,96,90,94,87,80,91,81,81,86,90,87,85,91,74,36,25,32,28,31,27,13,9,5,2,1,0,0,0,0];
  // Refraction uses 16 bars of eight beats grouped 3 + 3 + 2.
  const marks=publicEdition?Array.from({length:16*8},(_,i)=>[78,12,12,48,12,12,48,12][i%8]):levels;
  const rays=marks.map((v,i)=>'<path transform="rotate('+(360*i/marks.length)+' 200 200)" d="M200 103v-'+(2+.72*v)+'"/>').join('');
  book.innerHTML=`
    <section class="insert">
      <div class="in-print">
        <div class="in-art" data-artwork="0"><img alt="" src="assets/arcade.svg"></div>
        <div class="in-art" data-artwork="1" hidden><img alt="" src="assets/after-school.svg"></div>
        <div class="in-art" data-artwork="2" hidden>
          <svg viewBox="0 0 400 400" aria-hidden="true" class="in-grooves">
            <circle cx="200" cy="200" r="183" opacity=".65"/>
            <circle cx="200" cy="200" r="96"/><circle cx="200" cy="200" r="88" opacity=".65"/>
            <g stroke-width="1.9">${rays}</g>
            <g class="in-needle"><path d="M200 113V11" stroke="#fff3cd" stroke-width="3"/><circle cx="200" cy="11" r="5" fill="currentColor"/></g>
          </svg>
          <div class="in-centre"><small>SKYLARK</small><em>${firstTrack}</em><span>${t('第一首','Track 01')}</span></div>
        </div>
        <div class="in-stamp" aria-hidden="true">Skylark</div>
        <div class="in-id"></div>
      </div>
      <article class="in-page">
        <header><h2 id="liner-title">${t('个人收藏','Favorites')}</h2><button class="in-close" aria-label="${t('合上内页','Close')}" autofocus>×</button></header>
        <div class="in-leaves" aria-live="polite">
          ${stories.map(s=>`
            <div class="in-body" inert>
              <div class="in-copy"><em>${s.en}</em><h3>${s.title}</h3>
                <ol>${s.picks.map(title=>'<li>'+title+'</li>').join('')}</ol>
              </div>
              <div class="in-operation">
                ${s.jump==='sound'?'<button class="in-listen"></button>':''}
                <button class="in-action">${s.action}</button>
              </div>
              ${s.jump==='sound'?'<small class="in-note" role="status"></small>':''}
            </div>`).join('')}
        </div>
        <nav aria-label="${t('选择收藏','Browse favorites')}">${stories.map(({label},i)=>'<button data-leaf="'+i+'"><i>0'+(i+1)+'</i>'+label+'</button>').join('')}</nav>
      </article>
    </section>`;
  document.body.append(book);
  const get=s=>book.querySelector(s);
  const tabs=[...book.querySelectorAll('[data-leaf]')];
  const leaves=[...book.querySelectorAll('.in-body')],dial=get('.in-needle');
  const musicAction=get('.in-listen');
  const atCollection=()=>['#liner','#collection'].includes(location.hash);
  const biography=document.querySelector('[data-view="bio"]');
  let leaf=0,from,ticker;
  function music(){
    clearInterval(ticker);
    if(!book.open||leaf!==2)return;
    const here=player.index===0;
    musicAction.textContent=here&&player.error?t('重试播放','Retry'):here&&player.playing?t('暂停这首歌','Pause'):(here&&player.time>0?t('继续听 ','Resume '):t('听听 ','Play '))+firstTrack;
    get('.in-note').textContent=here&&player.error?player.error:'';
    function update(){dial.setAttribute('transform','rotate('+(here?360*player.time/player.duration:0)+' 200 200)')}
    update();
    if(here&&player.playing&&!reduce.matches)ticker=setInterval(update,250);
  }
  function openLeaf(i){
    leaf=(i+stories.length)%stories.length;
    const state=history.state;
    if(state?.collection?.leaf!==leaf)history.replaceState({...state,collection:{...state?.collection,leaf}},'');
    leaves.forEach((el,i)=>el.inert=i!==leaf);
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===leaf)));
    for(const el of book.querySelectorAll('[data-artwork]'))el.hidden=+el.dataset.artwork!==leaf;
    book.dataset.leaf=leaf;book.scrollTop=0;
    get('.in-id').textContent=['Arcade  /  01','Film  /  02',firstTrack+'  /  03'][leaf];
    music();
    if(!reduce.matches)leaves[leaf].querySelector('.in-copy').animate([{opacity:0,transform:'translateX(9px)'},{opacity:1,transform:'none'}],{duration:350});
  }
  musicAction.onclick=()=>player.index===0?player.toggle():player.select(0);
  for(const b of tabs)b.addEventListener('click',()=>openLeaf(+b.dataset.leaf));
  book.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
    e.preventDefault();openLeaf(leaf+(e.key==='ArrowRight'?1:-1));tabs[leaf].focus({preventScroll:true});
  });
  get('.in-close').onclick=()=>dismiss();
  book.onclick=e=>{if(e.target===book)dismiss()};
  book.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  function restore(){
    if(!atCollection()){
      if(book.open)dismiss();
      return;
    }
    const state=history.state?.collection;
    if(book.open){openLeaf(state?.leaf??0);return}
    from=document.body.dataset.page==='bio'
      ?biography.querySelector(state?.cta?'[data-go="collection"]':'[data-liner]')
      :hero.querySelector('[data-liner]');
    if(state?.scroll!=null)biography.scrollTop=state.scroll;
    book.showModal();openLeaf(state?.leaf??0);
    hero.dispatchEvent(new Event('coverchange'));
  }
  function open(trigger){
    if(book.open)return;
    const collection={from:location.hash,cta:trigger.matches('[data-go="collection"]'),scroll:biography.scrollTop,leaf:0};
    history.pushState({collection},'','#collection');
    restore();
  }
  window.collection={open};
  // The native close event is queued. Resolve the action now so a rapid
  // back / forward / Escape cannot process a previous dialog's close twice.
  function dismiss(slug){
    if(!book.open)return;
    book.close();
    clearInterval(ticker);
    const trigger=from;from=null;
    if(slug)window.skylarkVisit(slug,trigger);
    else{
      if(atCollection()){
        // A shared link has no in-site opener to go back to.
        if(history.state?.collection?.from!=null)history.back();
        else history.replaceState(null,'','#home');
      }
      trigger?.focus({preventScroll:true});
    }
    hero.dispatchEvent(new Event('coverchange'));
  }
  leaves.forEach((el,i)=>el.querySelector('.in-action').onclick=()=>dismiss(stories[i].jump));
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('[data-liner]');
    if(trigger)open(trigger);
  });
  document.addEventListener('musicchange',music);
  reduce.addEventListener('change',music);
  window.addEventListener('popstate',restore);
  window.addEventListener('pagehide',()=>clearInterval(ticker));
  window.addEventListener('pageshow',music);
  restore();
})();
