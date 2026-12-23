// Build the public player from the original three scores, omitting all private file handling.
// Render only the requested piece, so scrubbing works even between beats.
const fs=require('node:fs'),path=require('node:path');
module.exports=function buildPlayer(){
  const source=fs.readFileSync(path.join(__dirname,'../v4/audio.js'),'utf8').replace(/\r\n/g,'\n');
  const score=source.slice(source.indexOf('  const db ='),source.indexOf('    const start = ctx.currentTime'));
  if(!score.includes('function measure(')||!score.endsWith('    init();\n'))throw Error('Check v4 score boundary');
  return '('+player.toString().replace('/* score */',()=>score+
    '    master.gain.value=.88;\n    for(let n=0;n<bars;n++) measure(n,n*bar);\n  }')+')();\n';
};
function player(){
  'use strict';
  const {t}=window.edition,bars=16;
  const tracks=[
    {name:t('折光','Refraction'),scene:'prism',bar:2.52,review:t('听低音落下的地方。三拍、三拍，再留两拍给回声。','Follow the bass in groups of three, three and two.')},
    {name:t('云雀来信','Skylark'),scene:'sky',bar:3.42,review:t('戴上耳机，能听见两声鸟鸣，一左一右。','Listen for two little bird calls, one on each side.')},
    {name:t('午后磁带','Afternoon Tape'),scene:'tape',bar:3.24,review:t('留了一点磁带的底噪。鼓刷进来的时候，琴声也轻了。','A little tape hiss under the brushed drums and soft keys.')}
  ].map(track=>({...track,duration:track.bar*bars}));
  let audio,gain,node,index=0,volume=.45,playing=false,at=0,started=0,revision=0,error='';
  const clamp=(n,limit)=>Math.min(limit,Math.max(0,n));
  function render(piece){
    const ctx=new OfflineAudioContext(2,Math.ceil(piece.duration*32000),32000);
    /* score */
    orchestra(piece);
    return ctx.startRendering().then(buffer=>{
      for(let i=0;i<buffer.numberOfChannels;i++){
        const data=buffer.getChannelData(i);
        for(let n=1;n<=9600;n++)data[data.length-n]*=n/9600;
      }
      return buffer;
    });
  }
  const buffers=new Map();
  const position=()=>clamp(node?audio.currentTime-started:at,tracks[index].duration);
  function notify(){
    document.body.classList.toggle('playing',playing);
    document.dispatchEvent(new Event('musicchange'));
  }
  function stop(){
    revision++;playing=false;at=position();
    if(node){node.onended=null;node.stop();node.disconnect();node=null}
  }
  function pause(){
    if(!playing)return;
    stop();audio?.suspend().catch(()=>{});notify();
  }
  async function resume(){
    if(playing||document.hidden)return;
    const token=++revision,piece=tracks[index];
    error='';playing=true;notify();
    try{
      if(!audio){
        audio=new AudioContext();gain=audio.createGain();gain.gain.value=volume;gain.connect(audio.destination);
      }
      await audio.resume();
      if(token!==revision)return;
      if(!buffers.has(piece))buffers.set(piece,render(piece));
      const buffer=await buffers.get(piece);
      if(token!==revision)return;
      node=audio.createBufferSource();
      node.buffer=buffer;node.connect(gain);
      if(at>=piece.duration)at=0;
      node.onended=()=>{if(token===revision)step(1)};
      started=audio.currentTime-at;node.start(0,at);
    }catch{
      if(token!==revision)return;
      buffers.delete(piece);stop();error=t('点播放再试一次。','Press play to retry.');notify();
    }
  }
  function select(n,autoplay=true){
    if(!Number.isInteger(n))return;
    stop();at=0;error='';
    index=((n%tracks.length)+tracks.length)%tracks.length;
    if(autoplay&&!document.hidden)return resume();
    notify();
  }
  function step(delta){if(Number.isInteger(delta))return select(index+delta)}
  function seek(seconds){
    if(!Number.isFinite(seconds))return;
    const restart=playing;
    stop();at=clamp(seconds,tracks[index].duration);
    if(restart)return resume();
    notify();
  }
  function setVolume(n){
    if(!Number.isFinite(n))return;
    volume=clamp(n,1);
    if(gain)gain.gain.setTargetAtTime(volume,audio.currentTime,.015);
    notify();
  }
  window.skylarkAudio={
    tracks,local:false,level:0,select,step,seek,setVolume,pause,toggle:()=>playing?pause():resume(),
    get playing(){return playing},get index(){return index},get time(){return position()},
    get volume(){return volume},get duration(){return tracks[index].duration},get error(){return error}
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  window.addEventListener('pagehide',pause);
  notify();
}
