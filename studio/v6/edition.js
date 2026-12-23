// Query-based links keep both editions available over file:// without a server.
(() => {
  const url=new URL(location.href);
  const en=url.searchParams.get('lang')==='en';
  const t=(zh,english)=>en?english:zh;
  window.edition={en,t};
  document.documentElement.lang=t('zh-CN','en');
  if(!document.querySelector('.noc-top'))return;
  const find=s=>document.querySelector(s);
  if(en){
    document.title='Enze Zhou · ZNZSKYLARK';
    const title=document.querySelector('meta[property="og:title"]');
    if(title)title.content=document.title;
    const description='Enze Zhou’s portfolio of AI, games and sound projects, résumé, favorites and journal.';
    for(const meta of document.querySelectorAll('meta[name=description], meta[property="og:description"]'))meta.content=description;
    const labels={
      '.noc-tag':'Enze Zhou · Portfolio', '.notes-link':'Journal',
      '.noc-nav [data-go="hui"]':'Megumi', '.noc-nav [data-go="resume"]':'CV',
      '.noc-nav [data-go="sound"]':'Music', '[data-language]':'中文',
      '.noc-latin':'周恩泽','h1':'Enze Zhou',
      '.noc-track-kicker':'Track','.noc-index-zh':'About · 03',
      '.noc-cue span:last-child':'Scroll to read my story'
    };
    for(const [key,value] of Object.entries(labels))find(key).textContent=value;
    find('.noc-edu').innerHTML='<span>Duke University<span class="sep">/</span>MEng in ECE</span><span class="noc-edu-sub"><span class="long-edu">Information and Computing Science · </span>BSc, XJTLU</span>';
    find('.noc-voice').innerHTML='I love games, anime and all kinds of beautiful sounds.<br>I am hearing the echoes trying to guide me.';
    find('.noc-nav [data-go="work"]').firstChild.data='Work';
    find('.noc-cta span').textContent='About me';
    find('.liner-link').lastChild.data='Favorites';
    find('[data-language]').setAttribute('aria-label','切换为中文');
    for(const [s,label] of Object.entries({'.noc-nav':'Site navigation','.noc-nav [data-go="hui"]':'Meet Megumi','.noc-player':'Tracks','.noc-identity':'About Enze','.noc-right':'About chapters','[data-step="-1"]':'Previous track','[data-step="1"]':'Next track'}))find(s).setAttribute('aria-label',label);
  }
  // Only a language switch hands off playback. A fresh visit always starts paused.
  const key='skylark:handoff';
  document.addEventListener('click',e=>{
    if(!e.target.closest('[data-language]'))return;
    const audio=window.skylarkAudio, next=new URL(location.href);
    if(en)next.searchParams.delete('lang');else next.searchParams.set('lang','en');
    try{
      sessionStorage.setItem(key,JSON.stringify({to:next.href,stamp:Date.now(),track:audio.index,at:audio.time,playing:audio.playing,volume:audio.volume,station:find('.journey').dataset.station}));
    }catch{/* Visiting with storage disabled still supports both languages. */}
    location.replace(next.href);
  });
  window.addEventListener('DOMContentLoaded',()=>{
    if(parent!==window)parent.postMessage({type:'skylark-edition',en},'*');
    let state;
    try{state=JSON.parse(sessionStorage.getItem(key));sessionStorage.removeItem(key)}catch{return}
    if(!state||state.to!==location.href||Date.now()-state.stamp>15000)return;
    const audio=window.skylarkAudio;
    if(state.station==='1')find('.journey [data-stop="1"]').click();
    audio.setVolume(state.volume);
    audio.select(state.track,false);
    audio.seek(state.at);
    if(state.playing)audio.toggle();
  });
})();
