// Three miniature scores. Each row contains a bass note and four upper voices.
(() => {
  'use strict';
  const scene = document.body.dataset.scene;
  const sky = scene === 'sky', tape = scene === 'tape';
  const bar = sky ? 3.42 : tape ? 3.24 : 2.52;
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
  if (!Object.hasOwn(scores,scene)) return;
  const Context = window.AudioContext || window.webkitAudioContext;
  const switches = document.querySelectorAll('button[data-sound],button[data-reprise]');
  const db = n => 10 ** (n/20);
  const hz = note => 440 * 2 ** ((note-69)/12);
  let ctx, mix, master, meter, waves, noise, timer, suspendTimer;
  let playing = false, revision = 0, cursor = 0, next = 0, lastAccent = -1;
  let amount = 0, sampled = -1;
  const bins = new Float32Array(1024);

  function init() {
    ctx = new Context();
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
      const hiss = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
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
  function schedule() {
    const t = ctx.currentTime;
    if(next < t) next = t+.025;
    if(next < t+.48) {
      measure(cursor++,next);
      next += bar;
    }
  }
  function update(on, unsupported=false) {
    playing = on;
    document.body.classList.toggle('playing',on);
    switches.forEach(button => {
      button.setAttribute('aria-pressed',String(on));
      const label = button.querySelector('[data-sound-label]');
      const word = unsupported ? '声音不可用' : on ? button.dataset.on : button.dataset.off;
      if (label && word) label.textContent = word;
      if (unsupported) button.disabled = true;
    });
  }
  function pause(immediate=false) {
    if (!playing && !suspendTimer) return;
    revision++;
    clearInterval(timer);
    clearTimeout(suspendTimer);
    suspendTimer=0;
    update(false);
    amount=0;
    if (!ctx || !master) return;
    master.gain.setTargetAtTime(0,ctx.currentTime,.024);
    function suspend() {
      suspendTimer=0;
      if (!playing && ctx.state!=='closed') ctx.suspend().catch(()=>{});
    }
    if (immediate) suspend();
    else suspendTimer=setTimeout(suspend,160);
  }
  async function toggle() {
    if (playing) return pause();
    if (document.hidden) return;
    clearTimeout(suspendTimer);
    suspendTimer=0;
    const ticket = ++revision;
    update(true);
    try {
      if (!ctx) init();
      await ctx.resume();
      if (ticket !== revision) return;
      master.gain.setTargetAtTime(.88,ctx.currentTime,.065);
      schedule();
      timer=setInterval(schedule,160);
    } catch {
      if (ticket===revision) {
        pause(true);
        update(false,true);
      }
    }
  }
  window.skylarkAudio = {
    get level() {
      if(!playing || !meter || ctx.state!=='running') return 0;
      if(ctx.currentTime-sampled > .014) {
        meter.getFloatTimeDomainData(bins);
        const rms = Math.sqrt(bins.reduce((sum,v)=>sum+v*v,0)/bins.length);
        amount += (Math.min(1,rms*9)-amount)*(rms*9>amount ? .61 : .23);
        sampled = ctx.currentTime;
      }
      return amount;
    },
    accent(x=.5) {
      if(!playing || !ctx || ctx.state!=='running' || !Number.isFinite(x)) return;
      const t=ctx.currentTime;
      if(t-lastAccent < .17) return;
      lastAccent=t;
      x=Math.max(0,Math.min(1,x));
      const scale = sky ? [66,69,71,74,76,78,81] : tape ? [60,62,65,67,69,72,74] : [63,65,68,70,72,75,77];
      play(scale[Math.round(x*6)],t+.006,'key',sky ? 1.6 : .85,-26,x*1.3-.65);
    }
  };
  update(false,!Context);
  switches.forEach(button=>button.addEventListener('click',toggle));
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause(true)});
  window.addEventListener('pagehide',()=>pause(true));
})();
