// One playlist for every Nocturne entry, including the old listening link.
(() => {
  'use strict';
  const tracks = [
    {name:'Cosmetic', file:'site-theme.mp3', duration:257.128,
      review:'我喜欢它慢慢热起来的开场，放在首页刚刚好。'},
    {name:'若能触及群星', file:'unwritten-in-the-stars-instrumental.mp3', duration:186,
      review:'漫天星空尽显眼前'},
    {name:'Lulala! Lululala!', file:'lulala-instrumental.ogg', duration:213.878,
      review:'欢快的基调令我欢喜'},
    {name:'当飞鸟划过天空', file:'birds-cross-the-sky.ogg', duration:127.85,
      review:'耳边响起吟游诗人的歌声'},
    {name:'故风吟游之地', file:'land-of-wandering-winds.ogg', duration:117.421,
      review:'仿佛真的进入了中世纪幻想世界里'},
    {name:'原色', file:'primary-colors-instrumental.ogg', duration:223.125,
      review:'难以拒绝的优雅感受'}
  ];
  if(document.documentElement.lang==='en'){
    const reviews=[
      'I like how quietly this one starts and how it gradually warms up.',
      'A sky full of stars unfolds before my eyes.',
      'That upbeat melody makes me smile.',
      'I can hear a bard singing.',
      'It feels like I’ve stepped into a medieval fantasy world.',
      'There’s an elegance to it I can’t resist.'
    ];
    tracks.forEach((track,i)=>track.review=reviews[i]);
  }
  // Reuse the user-activated element across tracks. Keep native output:
  // routing file URLs through a Web Audio media source can silence them.
  const media=new Audio();
  const clamp=(n,limit)=>Math.min(limit,Math.max(0,n));
  let index=0, revision=0, playing=false, pendingSeek, error='';
  media.preload='metadata';
  media.volume=.45;

  function notify(){
    document.body.classList.toggle('playing',playing);
    document.dispatchEvent(new Event('musicchange'));
  }
  function pause(){
    if(!playing)return;
    revision++;
    playing=false;
    media.pause();
    notify();
  }
  function fail(message){
    revision++;
    playing=false;
    error=message;
    media.pause();
    notify();
  }
  function unavailable(){
    fail(document.documentElement.lang==='en'?'Track unavailable. Retry or try the next song.':'这首歌暂时无法播放。请重试或换一首。');
  }
  function loadTrack(){
    error='';
    media.src=(window.skylarkPublic?'/audio/':'../v4/collection/')+tracks[index].file;
    media.load();
  }
  media.onloadedmetadata=()=>{
    const track=tracks[index];
    if(Number.isFinite(media.duration) && media.duration>0)track.duration=media.duration;
    if(pendingSeek!==undefined){
      media.currentTime=clamp(pendingSeek,track.duration);
      pendingSeek=undefined;
    }
    notify();
  };
  media.onerror=()=>{if(media.error)unavailable()};
  media.onpause=()=>{
    if(media.paused && !media.ended && !media.error)pause();
  };
  media.onended=()=>{if(playing && media.ended)step(1)};

  async function resume(){
    if(document.hidden || playing)return;
    if(media.error)loadTrack();
    error='';
    const token=++revision;
    playing=true;
    notify();
    if(token!==revision)return;
    try{
      await media.play();
    }catch(reason){
      // A later pause or selection owns the player now.
      if(token!==revision)return;
      if(reason.name==='NotAllowedError')fail(document.documentElement.lang==='en'?'Playback paused. Press play to retry.':'浏览器暂停了音乐，请点击播放重试。');
      else unavailable();
    }
  }
  function select(n,autoplay=true){
    if(!Number.isInteger(n))return;
    revision++;
    playing=false;
    media.pause();
    pendingSeek=undefined;
    index=((n%tracks.length)+tracks.length)%tracks.length;
    loadTrack();
    if(autoplay && !document.hidden)return resume();
    notify();
  }
  function step(delta){
    if(Number.isInteger(delta))return select(index+delta);
  }
  function seek(seconds){
    if(!Number.isFinite(seconds))return;
    const time=clamp(seconds,tracks[index].duration);
    if(media.readyState===0 || media.error)pendingSeek=time;
    else media.currentTime=time;
    notify();
  }
  function setVolume(n){
    if(!Number.isFinite(n))return;
    media.volume=clamp(n,1);
    notify();
  }

  window.skylarkAudio = {
    tracks,local:true,level:0,
    get index(){return index},
    get playing(){return playing},
    get error(){return error},
    get time(){return pendingSeek ?? media.currentTime},
    get duration(){return tracks[index].duration},
    get volume(){return media.volume},
    setVolume,seek,select,step,pause,
    toggle(){return playing ? pause() : resume()}
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  window.addEventListener('pagehide',pause);
  loadTrack();
  notify();
})();
