// Dichroic paper. One pleated sheet, lit by a ring of virtual softboxes.
(() => {
  'use strict';
  let canvas = document.getElementById('prism');
  if (!canvas) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const state = { x: 0, y: 0, t: 0, level: 0, fold: 0 };
  let visible = true, raf = 0, previous = 0, tx = 0, ty = 0;
  const clamp = v => Math.max(0, Math.min(v, 1));
  const vertex = `
    precision highp float;
    attribute vec2 uv;
    uniform vec2 cursor;
    uniform float t, amp, fold, aspect;
    varying vec3 position, normal;
    varying vec2 st;

    mat2 rot(float angle) {
      float c = cos(angle), s = sin(angle);
      return mat2(c, s, -s, c);
    }
    const float PI=3.14159265;

    vec3 sheet(float u, float v) {
      float k = v * 2. - 1.;
      float p = u * PI;
      float a = (u - .455) * 6.93 - .02 + .48 * sin(p * 2.5 + .252*t)
        + .32 * cos(t*.47 + p*1.8) + .211 * cursor.y + .2*amp + .7*fold;
      float y = .26 * sin(p*2.39 - .63 + .18*sin(t*.4)) + .044*cos(t*.5+p);
      float z = .25 * cos(p*1.57 + .42 + .21*sin(t*.3));
      float r = (.483 + .16*sin(p*2.34-.38) + .142*cos(p*3.5))
        * (1. + .1 * sin(p*2.7 + t*.46) + .1*amp);
      float crest = abs(fract(11.*v+.5)-.5) * 2.;
      vec2 w = vec2(k, (.5-crest)*.083 + k*k*.44 + .082*sin(2.7*p+4.*k));
      w = rot(a) * (w*r);
      vec3 point = vec3(2.19*(u-.43) + .19*k*sin(2.*p+.2) - .1*k*k,
        y+w.x, z+w.y);
      point.xz = rot(.14*cursor.x + .08*sin(t*.41))*point.xz;
      point.yz = rot(.096*cursor.y)*point.yz;
      float mobile = 1. - smoothstep(.65,1.32,aspect);
      point.xy = rot(.37 + .91*mobile + fold*.65) * point.xy;
      return point;
    }

    void main(){
      st=uv;
      vec3 pos=sheet(uv.x,uv.y);
      vec3 du=sheet(uv.x+.0004,uv.y)-sheet(uv.x-.0004,uv.y);
      vec3 dv=sheet(uv.x,uv.y+.0004)-sheet(uv.x,uv.y-.0004);
      position=pos;
      normal=normalize(cross(du,dv));
      float mobile=1.-smoothstep(.68,1.32,aspect);
      float scale=min(1.015,aspect*.706)*(1.+.39*mobile);
      pos.y *= .79 + .29*mobile;
      // Short phones need space for the biography beneath the ribbon.
      float room = 1. - smoothstep(.94,1.12,aspect);
      pos.y *= mix(1.,clamp(.41/aspect,.57,1.),room);
      pos.x *= mix(1.,clamp(.48/aspect,.81,1.),room);
      pos.y -= .026;
      pos.x *= 1.036 - .145*mobile;
      gl_Position=vec4(pos.xy*scale/vec2(aspect,1.) * vec2(1.-.27*fold,1.-fold), -pos.z*.56, 1.-.17*pos.z);
    }
  `;
  const fragment = `
    precision highp float;
    varying vec3 position, normal;
    varying vec2 st;
    uniform float t, amp, fold;
    float sat(float v) {return clamp(v,0.,1.);}
    vec3 tint(float a) {
      vec3 violet=vec3(.33,.008,.85);
      vec3 magenta=vec3(1.,.008,.42);
      vec3 orange=vec3(1.,.24,.035);
      vec3 lemon=vec3(1.,.98,.14);
      vec3 mint=vec3(.068,1.,.742);
      vec3 blue=vec3(.07,.22,1.);
      vec3 c=mix(violet,magenta,smoothstep(-.10,.19,a));
      c=mix(c,orange,smoothstep(.25,.42,a));
      c=mix(c,lemon,smoothstep(.42,.57,a));
      c=mix(c,mint,smoothstep(.57,.68,a));
      c=mix(c,blue,smoothstep(.68,.91,a));
      return mix(c,magenta,smoothstep(.98,1.18,a));
    }
    float softbox(float d, float w){
      d /= w;
      return 1./(1.+d*d);
    }
    void main(){
      vec3 eye = normalize(vec3(-position.x,-position.y,5.88-position.z));
      vec3 n = normalize(normal);
      if(dot(eye,n)<0.) n=-n;
      float fr=1.-sat(dot(n,eye));
      vec3 ray = reflect(-eye,n);
      float p=st.x, v=st.y;
      float angle=.05*sin(1.1*t+position.x*2.)+amp*.05;
      float ridge=abs(fract(11.*v+.5)-.5)*2.;
      float index=p*1.117-.094 + .081*ray.y + .168*(v-.5) + .076*cos(6.51*p+t*.39) + .26*fr;
      vec3 ink=tint(index);
      vec3 light=tint(index-.163);
      float ring = dot(ray, normalize(vec3(-.41,.93,.62)))+.22*position.x+angle;
      float side = dot(ray, normalize(vec3(.52,-.48,.61)))+.18*position.z;
      float reflected=softbox(ring-.18,.15)+.66*softbox(side+.44,.074);
      float lamp=softbox(ring-.18,.021)+.67*softbox(side+.44,.012);
      float reflection=.094+.83*pow(sat(.45*ray.y-.42*ray.x+.44),1.5);
      float soft=reflection+.43*reflected+.16*position.z;
      float shadow=mix(1.,.52,gl_FrontFacing?1.-ridge:ridge);
      vec3 c=ink*(soft+.135)*shadow + .31*light*reflected;
      c+=.46*(ink+.52)*lamp;
      c+=.62*pow(fr,4.)*vec3(.66,.89,1.);
      c+=.62*softbox(ridge-.02,.029)*(.3+ink);
      c+=.22*softbox(ridge-.985,.03)*light;
      float rim = min(min(v,1.-v),min(p,1.-p));
      c+=vec3(.63,.71,.95)*softbox(rim,.0018);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float gloss=.028*sin(89.*v+22.*p);
      c += (grain-.5)*.068 + gloss*softbox(ring-.25,.265);
      c = mix(c,sqrt(max(c,vec3(.0))),.088);
      c*=vec3(.999,.94,.99);
      gl_FragColor=vec4(c,1.);
    }
  `;

  function renderer(gl) {
    const program = gl.createProgram();
    for(const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const attr=gl.getAttribLocation(program,'uv');
    const [aspect,clock,cursor,amp,fold]=['aspect','t','cursor','amp','fold'].map(s=>gl.getUniformLocation(program,s));
    const nx=200, ny=154;
    const vertices=new Float32Array((nx+1)*(ny+1)*2);
    const indices=new Uint16Array(nx*ny*6);
    let i=0, j=0;
    for(let y=0;y<=ny;y++) for(let x=0;x<=nx;x++){
      vertices[i++]=x/nx; vertices[i++]=y/ny;
      if(y===ny||x===nx) continue;
      const a=y*(nx+1)+x, c=a+nx+1;
      indices[j++]=a; indices[j++]=a+1; indices[j++]=c;
      indices[j++]=c; indices[j++]=a+1; indices[j++]=c+1;
    }
    const bind=(type, array)=>{
      gl.bindBuffer(type,gl.createBuffer());
      gl.bufferData(type,array,gl.STATIC_DRAW);
    };
    bind(gl.ARRAY_BUFFER,vertices);
    bind(gl.ELEMENT_ARRAY_BUFFER,indices);
    gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    gl.enableVertexAttribArray(attr);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
    return () => {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      if(state.fold>=1) return;
      gl.uniform1f(aspect,canvas.width/canvas.height);
      gl.uniform1f(clock,state.t);
      gl.uniform2f(cursor,state.x,state.y);
      gl.uniform1f(amp,state.level);
      gl.uniform1f(fold,state.fold);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    }
  }

  // A light, fully local fallback for browsers without WebGL.
  function ribbon(ctx) {
    const gradient=(x0,y0,x1,y1,colors)=>{
      const ramp=ctx.createLinearGradient(x0,y0,x1,y1);
      colors.forEach(([stop,color])=>ramp.addColorStop(stop,color));
      return ramp;
    };
    return () => {
      const {width:w,height:h}=canvas;
      ctx.clearRect(0,0,w,h);
      if (state.fold>=1) return;
      const m=clamp((1.32-w/h)/.67);
      const scale=Math.min(w/1300,h/737)*(1+.76*m)*(1+.04*state.level);
      ctx.save();
      ctx.translate(w*.5,h*.5);
      ctx.scale(scale,scale*(1-state.fold)*(w<h ? Math.min(1,Math.max(.57,.41*h/w)) : 1));
      ctx.rotate(-.98*m+.05*Math.sin(state.t*.58)+.08*state.y);
      const shift=Math.sin(state.t*.63)*21+state.x*17;
      const edge=(k,back)=>{
        const curl=k*shift;
        const a=[-480+211*k,-59+312*k], b=[-243+38*k,-98+140*k+curl],
          c=[284+20*k,42+102*k-curl], d=[372+62*k,-259+128*k];
        const ab=[-428+182*k,72+42*k], ba=[-247+10*k,110-46*k];
        const bc=[-202+96*k,-363+363*k+curl], cb=[166-12*k,99+40*k-curl];
        const cd=[377+29*k,-8+70*k], dc=[226+127*k,-213+63*k];
        if(!back) {
          ctx.moveTo(...a);
          ctx.bezierCurveTo(...ab,...ba,...b);
          ctx.bezierCurveTo(...bc,...cb,...c);
          ctx.bezierCurveTo(...cd,...dc,...d);
        } else {
          ctx.lineTo(...d);
          ctx.bezierCurveTo(...dc,...cd,...c);
          ctx.bezierCurveTo(...cb,...bc,...b);
          ctx.bezierCurveTo(...ba,...ab,...a);
        }
      };
      for(let i=0;i<22;i++) {
        const k=i/22, x=(k-.5)*170+shift;
        const ink=gradient(-433+x,0,490+x,15,[
          [0,'#f955cf'],[.15,'#450a79'],[.29,'#fb087d'],[.43,'#8f0939'],
          [.6,'#ff6929'],[.73,'#ffed60'],[.79,'#32edd2'],[.87,'#2346fc'],[1,'#b306ec']]);
        ctx.beginPath();
        edge(k,false);
        edge(k+1/22,true);
        ctx.closePath();
        ctx.fillStyle=ink;
        ctx.fill();
        if (i%2===0) {
          ctx.fillStyle='rgba(20,0,50,.44)';
          ctx.fill();
        }
        ctx.beginPath();
        edge(k,false);
        ctx.lineWidth=i%2===0?1.4:.9;
        ctx.strokeStyle=i%2===0?'rgba(255,247,238,.69)':'rgba(31,0,51,.45)';
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true});
  function setup() {
    if(gl) {
      try {
        canvas.dataset.renderer='webgl';
        return renderer(gl);
      } catch {
        // A canvas bound to WebGL cannot switch to a 2D context.
        const next=canvas.cloneNode(false);
        canvas.replaceWith(next);
        canvas=next;
      }
    }
    canvas.dataset.renderer='2d';
    return ribbon(canvas.getContext('2d'));
  }
  let draw=setup();
  const resize=()=>{
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio,2,Math.sqrt(3400000/(width*height)));
    canvas.width=Math.round(width*dpr);
    canvas.height=Math.round(height*dpr);
    draw();
  };
  const run=()=>{
    cancelAnimationFrame(raf);
    if(document.hidden||!visible||canvas.dataset.renderer==='lost'||reduced.matches||state.fold>=1) return;
    previous=performance.now();
    raf=requestAnimationFrame(loop);
  };
  function loop(now) {
    const elapsed=now-previous;
    if(elapsed>=1000/50) {
      previous=now;
      const dt=Math.min(.08,elapsed*.001);
      state.t+=dt;
      state.level+=(clamp(Number(window.skylarkAudio?.level)||0)-state.level)*dt*9;
      state.x+=(tx-state.x)*dt*4;
      state.y+=(ty-state.y)*dt*4;
      draw();
    }
    raf=requestAnimationFrame(loop);
  }
  window.addEventListener('pointermove',e=>{
    tx=clamp(e.clientX/innerWidth)*2-1;
    ty=clamp(e.clientY/innerHeight)*2-1;
  },{passive:true});
  window.addEventListener('pointerout',e=>{if(!e.relatedTarget)tx=ty=0;});
  const resizeObserver=new ResizeObserver(resize);
  const intersectionObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run()});
  function observe() {
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    resizeObserver.observe(canvas);
    intersectionObserver.observe(canvas);
  }
  if(canvas.dataset.renderer==='webgl'){
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();
      canvas.dataset.renderer='lost';
      run();
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      draw=setup();
      observe();
      resize();
      run();
    });
  }
  document.addEventListener('visibilitychange',run);
  reduced.addEventListener('change',run);
  observe();
  window.skylarkPrism={fold(value) {
    const next=clamp(Number(value)||0);
    if(next===state.fold)return;
    const wasClosed=state.fold>=1;
    state.fold=next;
    draw();
    if (wasClosed||next>=1) run();
  }};
  resize();
  run();
})();

// Let the ribbon fold continuously under a finger. The labelled control remains
// available to keyboard users and to anyone who prefers a single click.
(() => {
  const stage = document.querySelector('.prism-stage');
  const open = stage.querySelector('[data-open]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fold = v => window.skylarkPrism?.fold(v);
  const opened = () => document.body.classList.contains('is-open');
  let hand, frame;
  const finish = (from, to) => {
    cancelAnimationFrame(frame);
    const start = performance.now();
    function step(now) {
      if (opened() !== Boolean(to)) return;
      const t = reduced.matches ? 1 : Math.min(1, (now-start) / 340);
      fold(to + (from-to) * (1-t)**3);
      if (t<1) frame=requestAnimationFrame(step);
    }
    step(start);
  };

  stage.addEventListener('pointerdown', e => {
    if (e.button!==0 || !e.isPrimary || opened() || e.target.closest('button,aside,a')) return;
    cancelAnimationFrame(frame);
    hand = {x:e.clientX,y:e.clientY,id:e.pointerId,f:0};
    stage.setPointerCapture(e.pointerId);
    stage.style.cursor='grabbing';
  });
  stage.addEventListener('pointermove', e => {
    if (!hand || e.pointerId!==hand.id || opened()) return;
    const d=Math.hypot(e.clientX-hand.x,e.clientY-hand.y);
    hand.f=Math.min(.95,Math.max(0,(d-4)/Math.min(252,innerWidth*.44)));
    if(!reduced.matches) fold(hand.f);
    if(d>8) window.skylarkAudio?.accent(hand.f);
  });
  function end(e) {
    if (!hand || hand.id!==e.pointerId) return;
    const {f}=hand;
    stage.style.cursor='';
    hand=null;
    if (opened()) return;
    if (e.type==='pointerup' && f>=.405) {
      open.click();
      if (!reduced.matches) finish(f,1);
    } else {
      if (e.type==='pointerup' && f<.025) window.skylarkAudio?.accent(e.clientX/innerWidth);
      finish(f,0);
    }
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(name,end);
})();
