// The public edition synthesizes three scores. Only ?music=local opens media files.
(() => {
  'use strict';
  const bars = 16;
  const pieces = [
    {name:'折光', scene:'prism', bar:2.52},
    {name:'云雀来信', scene:'sky', bar:3.42},
    {name:'午后磁带', scene:'tape', bar:3.24}
  ].map(track=>({...track,duration:track.bar*bars}));
  const collection = [
    {name:'Cosmetic', file:'site-theme.mp3', duration:257,
      bookmark:{at:70,note:'来，戴这边耳机。从这一句开始听。'}},
    {name:'若能触及群星', file:'unwritten-in-the-stars-instrumental.mp3', duration:186,
      bookmark:{at:42,note:'给你留了这一小段。听完这句，再把耳机还我。'}},
    {name:'Lulala! Lululala!', file:'lulala-instrumental.ogg', duration:214},
    {name:'当飞鸟划过天空', file:'birds-cross-the-sky.ogg', duration:128},
    {name:'故风吟游之地', file:'land-of-wandering-winds.ogg', duration:118},
    {name:'原色', file:'primary-colors-instrumental.ogg', duration:224}
  ];
  const opening = {nocturne:0,letter:1,theatre:2}[document.body.dataset.design] ?? 0;
  let local = new URLSearchParams(location.search).get('music')==='local';
  let index = local ? 0 : opening;
  let playing = false, volume = .45, revision = 0;
  let media, pendingSeek, synth, ctx, clock;
  const tracks = ()=>local ? collection : pieces;
  const clamp = (n,limit)=>Math.min(limit,Math.max(0,n));
  const db = n => 10 ** (n/20);
  const hz = note => 440 * 2 ** ((note-69)/12);
  const scores = {
    sky: [ // D major, two groups of three
      [43,54,59,62,69], [45,55,59,64,69], [42,52,57,62,66], [47,54,57,62,66],
      [40,55,59,62,66], [42,54,57,61,64], [43,54,57,59,62], [45,52,57,59,62]
    ],
    tape: [ // F major, brushed swing
      [41,52,57,60,67], [45,55,58,61,64], [38,53,57,60,64], [43,53,57,59,64],
      [43,53,58,62,69], [36,52,58,62,69], [41,52,57,60,67], [36,52,57,58,62]
    ],
    prism: [ // F minor, 3 + 3 + 2
      [41,53,60,63,67], [37,53,56,60,63], [44,55,60,63,70], [39,55,58,65,67],
      [41,53,56,60,67], [37,53,56,63,68], [34,53,56,61,65], [39,55,58,63,65]
    ]
  };
  // Unplayed positions are rests. Sky uses sixths of a bar, tape uses swung
  // eighths, and the last score uses straight eighths.
  const lines = {
    sky: [
      [78,76,74,71], [73,,,69,71,76], [74,,,69,,66], [71,73,74,78],
      [79,,78,76,,71], [73,,69,66], [69,,71,74,76,78], [76,,,,69,73]
    ],
    tape: [
      [72,,,69,,67], [,,64,67,70,,73], [72,,,69,,,,65], [,64,67,,,69,71],
      [69,,,65,62], [,,,62,64,,67], [69,,72,,74,72], [,,67,64,,62,60]
    ],
    prism: [
      [72,,79,75,,,72,68], [,,75,,,72,68], [70,,,72,,75,79], [77,,75,70],
      [72,,,75,,79,80], [79,,75,,,72,68], [65,,68,72,,77], [75,,,70,,67]
    ]
  };

  // One isolated mix per selection, using the three original v1 scores.
  function orchestra({scene,bar,duration}) {
    const sky = scene==='sky', tape = scene==='tape';
    const bins = new Float32Array(1024);
    let mix, master, meter, waves, noise, hiss;
    let cursor=0, sampled=-1, amount=0;

    function init() {
      const gain = level => {
        const g = ctx.createGain();
        g.gain.value = db(level);
        return g;
      };
      mix = gain(0);
      master = gain(-100);
      meter = ctx.createAnalyser();
      meter.fftSize = bins.length;
      mix.connect(master).connect(meter).connect(ctx.destination);
      // A short stereo room, with an early reflection in each ear.
      const room = ctx.createConvolver();
      const length = Math.floor((sky ? 2.6 : tape ? .92 : 1.9) * ctx.sampleRate);
      const impulse = ctx.createBuffer(2,length,ctx.sampleRate);
      for (let s = 0; s < 2; s++) {
        const samples = impulse.getChannelData(s);
        for (let i = 0; i < length; i++) {
          samples[i] = (Math.random()*2-1) * (1-i/length)**3;
        }
        samples[Math.floor(ctx.sampleRate*(.027+s*.014))] += 5;
      }
      room.buffer = impulse;
      mix.connect(room).connect(gain(sky ? -8 : -13)).connect(master);
      if (!tape) {
        const echo = ctx.createDelay();
        echo.delayTime.value = sky ? bar/6 : bar*3/16;
        mix.connect(echo).connect(gain(sky ? -21 : -13)).connect(master);
      }
      const wave = coeff => ctx.createPeriodicWave(new Float32Array(coeff.length),new Float32Array(coeff));
      waves = {
        bass: wave([0,1,.22,.12,.04]),
        pad: wave([0,1,.17,.07,.034,.012]),
        key: wave(tape ? [0,1,.19,.07,.04] : sky ? [0,1,.23,.05,.08,.023] : [0,1,.32,.16,.12,.03,.03])
      };
      if (tape) {
        noise = ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
        const n = noise.getChannelData(0);
        for(let i=0; i<n.length; i++) n[i] = Math.random()*2-1;
        const filter = ctx.createBiquadFilter();
        hiss = ctx.createBufferSource();
        hiss.buffer = noise;
        hiss.loop = true;
        filter.frequency.value = 4000;
        hiss.connect(filter).connect(gain(-51)).connect(mix);
        hiss.start();
      }
    }

    function voice(source, time, length, peak, attack, pan, filter) {
      const volume = ctx.createGain();
      volume.gain.setValueAtTime(0,time);
      volume.gain.linearRampToValueAtTime(db(peak),time+attack);
      volume.gain.exponentialRampToValueAtTime(db(peak-34),time+length*.9);
      volume.gain.linearRampToValueAtTime(0,time+length);
      if (filter) source.connect(filter).connect(volume);
      else source.connect(volume);
      if (pan && ctx.createStereoPanner) {
        const pos = ctx.createStereoPanner();
        pos.pan.value = pan;
        volume.connect(pos).connect(mix);
      } else volume.connect(mix);
      source.start(time);
      source.stop(time+length);
    }

    function play(note, t, type, duration, gain, pan=0) {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(waves[type]);
      osc.frequency.value = hz(note);
      const pad = type==='pad';
      if (tape || pad) {
        const cents = tape ? 5 : 2.5;
        for(let i=0; i<=8; i++)
          osc.detune.linearRampToValueAtTime(cents*Math.sin(t*3+i*1.5), t+duration*i/8);
      }
      if (tape && type==='key') {
        // A damped tine strike brightens only the leading edge of each piano note.
        const tine = ctx.createOscillator(), depth = ctx.createGain();
        tine.frequency.value = hz(note)*2.003;
        depth.gain.setValueAtTime(hz(note)*.42,t);
        depth.gain.exponentialRampToValueAtTime(.01,t+.5);
        tine.connect(depth).connect(osc.frequency);
        tine.start(t);
        tine.stop(t+.51);
      }
      voice(osc,t,duration,gain,pad ? duration*.26 : type==='bass' ? .033 : .009,pan);
    }

    function call(t,pan) {
      [0,.16,.255].forEach((offset,i) => {
        const o = ctx.createOscillator(), at = t+offset;
        o.frequency.setValueAtTime(1540+i*110,at);
        o.frequency.exponentialRampToValueAtTime(2380+i*70,at+.035);
        o.frequency.exponentialRampToValueAtTime(1770-i*40,at+.089);
        voice(o,at,.107,-41-i,.025,pan);
      });
    }

    function drum(t,strong) {
      const brush = ctx.createBufferSource(), bp = ctx.createBiquadFilter();
      brush.buffer = noise;
      bp.type = 'bandpass';
      bp.frequency.value = strong ? 1650 : 5400;
      voice(brush,t,strong ? .27 : .14,strong ? -23 : -33,.009,.26,bp);
    }

    function measure(n,t) {
      const i = n%8, cycle = Math.floor(n/8);
      const [bass,...chord] = scores[scene][i];
      const beat = j => t+bar*(j+(tape && j%2 ? .21 : 0))/(sky ? 6 : 8);
      play(bass,t,'bass',bar*.95,-19);
      chord.forEach((key,k) => {
        play(key,t+.028*k,'pad',bar*1.42,-28, (k-1.5)*.38);
      });
      if (tape) {
        play(bass+7,beat(4),'bass',bar*.46,-22);
        for(const j of [0,3,5]) {
          chord.forEach((key,k)=>play(key,beat(j)+k*.016,'key',j ? 1.2 : 2.2,j ? -33 : -30,-.33));
        }
        for(const j of [1,2,3,5,6,7]) drum(beat(j), j===2 || j===6);
      } else {
        for(const j of (sky ? [0,1,2,4,5] : [0,3,6])) {
          play(chord[(j+i+cycle)%4],beat(j),'key',sky ? 1.55 : .56,-26,-.45);
        }
        if (sky && (i===1 || i===6)) call(beat(i===1 ? 1 : 4),i===1 ? .65 : -.55);
      }
      lines[scene][i].forEach((note,j) => {
        if (cycle%2 && j>3 && i%2) return;
        const length = sky ? 2.4 : tape ? 1.7 : j%3 ? .4 : 1.3;
        play(note,beat(j)+.023,'key',length,j%3 ? -24 : -21,.23);
      });
    }

    init();
    const start = ctx.currentTime+.025;
    const elapsed = ()=>clamp(ctx.currentTime-start,duration);
    function setGain(){
      master.gain.setTargetAtTime(volume*.88,ctx.currentTime,.03);
    }
    setGain();
    return {
      elapsed, setGain,
      schedule(){
        const t=ctx.currentTime;
        if(t>=start+duration) return false;
        while(cursor<bars && start+cursor*bar<t+.48){
          const at=start+cursor*bar;
          if(at+bar>t) measure(cursor,Math.max(at,t+.004));
          cursor++;
        }
        return true;
      },
      level(){
        if(ctx.state!=='running' || !volume) return 0;
        if(ctx.currentTime-sampled>.014){
          meter.getFloatTimeDomainData(bins);
          const rms = Math.sqrt(bins.reduce((sum,v)=>sum+v*v,0)/bins.length);
          amount += (Math.min(1,rms*9)-amount)*(rms*9>amount ? .61 : .23);
          sampled = ctx.currentTime;
        }
        return amount;
      },
      dispose(){
        hiss?.stop();
        master.gain.setTargetAtTime(0,ctx.currentTime,.006);
        setTimeout(()=>meter.disconnect(),45);
      }
    };
  }

  function notify(){
    document.body.classList.toggle('playing',playing);
    document.dispatchEvent(new Event('musicchange'));
  }
  function stopClock(){
    revision++;
    playing=false;
    clearInterval(clock);
    media?.pause();
    if(ctx && ctx.state!=='closed') ctx.suspend().catch(()=>{});
  }
  function pause(){
    if(!playing) return;
    stopClock();
    notify();
  }
  function fallback(audio){
    if(media!==audio) return;
    local=false;
    select(opening,playing);
  }
  function loadTrack(){
    // A file: media element must keep its native output. Routing it through
    // createMediaElementSource would mute it in Chromium's local-file sandbox.
    const audio=media=new Audio();
    const track=collection[index];
    audio.preload='metadata';
    audio.volume=volume;
    audio.onloadedmetadata=()=>{
      if(audio!==media) return;
      if(Number.isFinite(audio.duration) && audio.duration>0) track.duration=audio.duration;
      if(pendingSeek!==undefined){
        audio.currentTime=clamp(pendingSeek,track.duration);
        pendingSeek=undefined;
      }
      notify();
    };
    audio.onerror=()=>fallback(audio);
    audio.onended=()=>{
      if(media===audio && playing && audio.ended) step(1);
    };
    audio.src='collection/'+track.file;
  }
  async function resume(){
    if(document.hidden || playing) return;
    const token=++revision;
    playing=true;
    notify();
    if(token!==revision) return;
    try{
      if(local){
        await media.play();
      }else{
        const Context=window.AudioContext || window.webkitAudioContext;
        if(!ctx) ctx=new Context();
        await ctx.resume();
        if(token!==revision) return;
        if(!synth) synth=orchestra(pieces[index]);
        const tick=()=>{
          if(token===revision && !synth.schedule()) step(1);
        };
        clock=setInterval(tick,100);
        tick();
      }
    }catch(error){
      if(token!==revision) return;
      if(local && error.name==='NotSupportedError') fallback(media);
      else pause();
    }
  }
  function select(n,autoplay=true){
    if(!Number.isInteger(n)) return;
    stopClock();
    if(media){
      media.onended=media.onerror=media.onloadedmetadata=null;
      media.removeAttribute('src');
      media.load();
      media=undefined;
      pendingSeek=undefined;
    }
    synth?.dispose();
    synth=undefined;
    const count=tracks().length;
    index=((n%count)+count)%count;
    if(local) loadTrack();
    if(autoplay && !document.hidden) return resume();
    notify();
  }
  function step(delta){
    if(Number.isInteger(delta)) return select(index+delta);
  }
  function seek(seconds){
    if(!media || !Number.isFinite(seconds)) return;
    const time=clamp(seconds,collection[index].duration);
    if(media.readyState===0) pendingSeek=time;
    else media.currentTime=time;
    notify();
  }
  function setVolume(n){
    if(!Number.isFinite(n)) return;
    volume=clamp(n,1);
    if(media) media.volume=volume;
    synth?.setGain();
    notify();
  }

  window.skylarkAudio = {
    get tracks(){return tracks()},
    get index(){return index},
    get playing(){return playing},
    get local(){return local},
    get time(){return media ? (pendingSeek ?? media.currentTime) : (synth?.elapsed() ?? 0)},
    get duration(){return tracks()[index].duration},
    get level(){return playing && synth ? synth.level() : 0},
    get volume(){return volume},
    setVolume,seek,select,step,pause,
    toggle(){return playing ? pause() : resume()}
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()});
  window.addEventListener('pagehide',pause);
  if(local) loadTrack();
  notify();
})();
