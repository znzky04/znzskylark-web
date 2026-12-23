// Three miniature studies. Every sound is synthesized here, without recordings.
(() => {
  'use strict';
  const durations = [4.7, 5, 5.6];
  const hz = note => 440 * 2 ** ((note - 69) / 12);
  let ctx, noise, active, complete = false;
  const clamp = value => Math.max(0, Math.min(1, value));
  const gain = (value, out) => {
    const n = ctx.createGain();
    n.gain.value = value;
    n.connect(out);
    return n;
  };
  const path = (param, start, points) => {
    param.setValueAtTime(points[0][1], start + points[0][0]);
    for (const [t,v] of points.slice(1)) param.linearRampToValueAtTime(v, start + t);
  };

  function score(index, bus, start) {
    const side = pan => {
      const n = ctx.createStereoPanner();
      n.pan.value = pan;
      n.connect(bus);
      return n;
    };
    const tone = (kind, dest, time, len, notes) => {
      const osc = ctx.createOscillator();
      osc.type = kind;
      path(osc.frequency, time, notes);
      osc.connect(dest);
      osc.start(time);
      osc.stop(time + len);
      return osc;
    };
    const filter = (dest, q, time, freqs) => {
      const n = ctx.createBiquadFilter();
      n.type = 'bandpass';
      n.Q.value = q;
      path(n.frequency, time, freqs);
      n.connect(dest);
      return n;
    };
    const air = (dest, time, len) => {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      src.connect(dest);
      src.start(time);
      src.stop(time + len);
    };
    const strike = (dest, at, len, f, amp, end = f, kind = 'sine') => {
      const t = start + at, n = gain(0,dest);
      n.gain.setValueAtTime(0,t);
      n.gain.linearRampToValueAtTime(amp,t+.007);
      n.gain.exponentialRampToValueAtTime(.0001,t+len);
      tone(kind,n,t,len,[[0,f],[len*.27,end],[len,end]]);
    };

    if (index === 0) {
      // Pitched glottal buzz and a trace of breath through four moving formants.
      const vowels = [
        [.08,1.05, [155,201,187,165], [780,1180,2540,3520]],
        [1.31,1.16,[178,163,175,214], [485, 870,2440,3420]],
        [2.71,1.52,[197,252,234,192], [305,2170,3030,3590]]
      ];
      for (const [at,len,pitch,formants] of vowels) {
        const t = start+at, amp = gain(0,bus), throat = ctx.createGain();
        path(amp.gain,t,[[0,0],[.055,.46],[.17,.82],[.4,.71],[len*.68,.78],[len-.1,.36],[len,0]]);
        const osc = tone('sawtooth',throat,t,len,[[0,pitch[0]],[.21,pitch[1]],[len*.69,pitch[2]],[len,pitch[3]]]);
        tone('sine',gain(2.15,osc.frequency),t,len,[[0,5.3]]);
        air(gain(.064,throat),t,len);
        formants.forEach((freq,k) => {
          const band = filter(gain([.82,.69,.59,.27][k],amp),[3.6,6.3,9,12][k],t,
            [[0,freq*.84],[.15,freq],[len*.73,freq*1.018],[len,freq*.91]]);
          throat.connect(band);
        });
      }
    } else if (index === 1) {
      // Select, commit, event. A warm chime gives way to a storm and metal strike.
      const left = side(-.26), right = side(.26);
      strike(left,.1,.27,620,.23,878);
      strike(right,.181,.56,1318,.132);
      strike(left,.184,.21,2636,.046);
      strike(bus,1.24,.43,302,.177,151,'triangle');
      [69,73,76,81].forEach((key,i) => {
        strike(i%2?right:left,1.235+.089*i,.95,hz(key),.159);
        strike(bus,1.235+.089*i,.29,hz(key+12),.055);
      });
      const whoosh = gain(0,bus), t = start+2.53;
      path(whoosh.gain,t,[[0,0],[.32,.073],[.57,.31],[.63,.079],[1.74,0]]);
      air(filter(whoosh,1.4,t,[[0,240],[.6,3390],[.77,953],[1.75,110]]),t,1.75);
      strike(bus,3.124,1.54,141,.37,49);
      strike(bus,3.123,.36,332,.15,54,'triangle');
      [57,58,64,69].forEach((key,i) => strike(i%2?left:right,3.13+.018*i,1.58,hz(key)*1.08,.072,hz(key),'triangle'));
      [1792,2509,3610,4777].forEach((f,i) => strike(i%2?right:left,3.18+.041*i,1.19,f,.041));
    } else {
      // Reed on the left, ringing mallets on the right. The reply borrows the question's last note.
      const reed = side(-.37), bell = side(.37);
      for (const [at,key,len] of [[.10,62,.235],[.365,66,.225],[.61,69,.215],[.85,71,.47],[2.69,66,.23],[2.96,69,.19],[3.19,73,.4]]) {
        const t = start+at, n = gain(0,reed);
        path(n.gain,t,[[0,0],[.037,.18],[len*.53,.134],[len-.04,.1],[len,0]]);
        const f = hz(key);
        for (const [partial,weight] of [[1,1],[2,.073],[3,.24],[5,.077]]) {
          tone('sine',gain(weight,n),t,len,[[0,f*partial*.973],[.044,f*partial],[len,f*partial*1.003]]);
        }
        air(filter(gain(.084,n),3,t,[[0,1620]]),t,len);
      }
      for (const [at,key] of [[1.386,71],[1.656,69],[1.923,66],[2.191,64],[3.64,73],[3.91,71],[4.18,69],[4.47,62]]) {
        const f=hz(key);
        strike(bell,at,1.08,f,.24);
        strike(bell,at,.72,f*2.007,.086);
        strike(bell,at,.267,f*4.09,.045);
      }
    }
  }

  function stop() {
    const job = active;
    active = null;
    complete = false;
    if (!job?.master) return;
    job.marker.onended = null;
    job.master.gain.setTargetAtTime(0,ctx.currentTime,.004);
    setTimeout(() => {
      job.master.disconnect();
      if (!active && ctx.state === 'running') ctx.suspend().catch(() => {});
    },32);
  }

  async function play(index, onEnd) {
    if (!Number.isInteger(index) || !durations[index]) throw new RangeError('Unknown cue');
    if (document.hidden) throw new Error('Page is not visible');
    stop();
    const job = active = {duration:durations[index]};
    try {
      if (!ctx || ctx.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext;
        ctx = new Audio();
        noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i=0; i<samples.length; i++) samples[i] = 2*Math.random()-1;
      }
      await ctx.resume();
      if (active !== job) return;
      const meter = job.meter = ctx.createAnalyser();
      meter.fftSize = 1024;
      job.samples = new Float32Array(meter.fftSize);
      meter.connect(ctx.destination);
      const marker = job.marker = ctx.createBufferSource();
      const master = job.master = gain(.83,meter);
      const bus = gain(1,master);
      for (const [delay,pan] of [[.069,.49],[.113,-.49]]) {
        const tap = ctx.createDelay(), stereo = ctx.createStereoPanner();
        tap.delayTime.value = delay;
        stereo.pan.value = pan;
        bus.connect(tap);
        tap.connect(stereo);
        stereo.connect(gain(.094,master));
      }
      const at = job.start = ctx.currentTime+.024;
      score(index,bus,at);
      marker.buffer = ctx.createBuffer(1,1,ctx.sampleRate);
      marker.connect(master);
      marker.onended = () => {
        if (job !== active) return;
        stop();
        complete = true;
        onEnd?.();
      };
      marker.start(at + job.duration);
    } catch (error) {
      if (job === active) stop();
      throw error;
    }
  }

  function level() {
    if (!active?.meter) return 0;
    const {meter,samples} = active;
    meter.getFloatTimeDomainData(samples);
    let squares = 0;
    for (const n of samples) squares += n*n;
    return clamp(5*Math.sqrt(squares/samples.length));
  }
  function progress() {
    if (!active?.meter) return complete ? 1 : 0;
    return clamp((ctx.currentTime-active.start)/active.duration);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide',stop);
  window.cues = {play,stop,level,progress};
})();
