/* ==========================================================================
   Nocturne EZ Opening Splash ("落针 · 天幕回响", Auto 2.8s)
   Zero-dependency drop-in module for znzskylark / Nocturne
   - Runs once per browser session (sessionStorage) on Home view
   - Force replay anytime via URL query: ?splash=1  or  window.NocturneSplash.replay()
   - Respects prefers-reduced-motion, deep-link hashes (#work/#resume/etc.), and SKIP/Esc
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'noc_ez_splash_v1';
  var VINYL_SELECTOR = 'main.hero .stage .album button.vinyl[data-disc]';
  var DURATION_TOTAL = 2.84;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var settleTimer;

  var clamp01 = function (v) { return Math.max(0, Math.min(1, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var easeOutCubic = function (t) { return 1 - Math.pow(1 - clamp01(t), 3); };
  var easeOutExpo = function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t)); };
  var easeInOutCubic = function (t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  var easeInOutQuart = function (t) {
    var x = clamp01(t);
    return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
  };
  var seg = function (t, start, end) { return clamp01((t - start) / (end - start)); };

  function canPlay() {
    return !reduced.matches && (!location.hash || location.hash === '#home') &&
      !document.querySelector('dialog[open], #noc-splash');
  }

  function clearPendingVeil() {
    document.documentElement.classList.remove('noc-sp-pending');
  }

  function runSplash(isManualReplay) {
    var html = document.documentElement;
    if (!canPlay()) return clearPendingVeil();

    // Build overlay DOM
    var root = document.createElement('div');
    root.id = 'noc-splash';
    root.setAttribute('role', 'presentation');
    root.innerHTML = [
      '<div class="noc-sp-curtain noc-sp-curtain-top"></div>',
      '<div class="noc-sp-curtain noc-sp-curtain-bottom"></div>',
      '<canvas class="noc-sp-canvas" aria-hidden="true"></canvas>',
      '<div class="noc-sp-chrome">',
      '  <div class="noc-sp-row">',
      '    <div class="noc-sp-tally">',
      '      <span class="noc-sp-dot"></span>',
      '      <span>SIDE A</span>',
      '    </div>',
      '    <div class="noc-sp-rpm">00.0 RPM</div>',
      '  </div>',
      '  <div class="noc-sp-row">',
      '    <div class="noc-sp-folio">ZNZSKYLARK · 2026</div>',
      '    <button type="button" class="noc-sp-skip" aria-label="跳过开屏动画">SKIP 跳过 ↵</button>',
      '  </div>',
      '</div>',
      '<div class="noc-sp-typo">',
      '  <div class="noc-sp-scrim"></div>',
      '  <div class="noc-sp-lockup">',
      '    <div class="noc-sp-clip">',
      '      <div class="noc-sp-inner noc-sp-eyebrow">',
      '        <span class="noc-sp-dash"></span>',
      '        <span>ENZE ZHOU</span>',
      '        <span class="noc-sp-dash"></span>',
      '      </div>',
      '    </div>',
      '    <div class="noc-sp-clip noc-sp-ez-wrap">',
      '      <div class="noc-sp-inner noc-sp-ez">EZ</div>',
      '    </div>',
      '    <div class="noc-sp-clip noc-sp-quote-wrap">',
      '      <div class="noc-sp-inner noc-sp-quote">“我听到天幕回响，试图为我领航”。</div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    var curtainTop = root.querySelector('.noc-sp-curtain-top');
    var curtainBottom = root.querySelector('.noc-sp-curtain-bottom');
    var canvas = root.querySelector('.noc-sp-canvas');
    var ctx = canvas.getContext('2d');
    if (!ctx) return clearPendingVeil();
    var chrome = root.querySelector('.noc-sp-chrome');
    var dot = root.querySelector('.noc-sp-dot');
    var rpmEl = root.querySelector('.noc-sp-rpm');
    var skipBtn = root.querySelector('.noc-sp-skip');
    var scrim = root.querySelector('.noc-sp-scrim');
    var eyebrow = root.querySelector('.noc-sp-eyebrow');
    var ezEl = root.querySelector('.noc-sp-ez');
    var quoteEl = root.querySelector('.noc-sp-quote');
    if (html.lang === 'en') {
      skipBtn.setAttribute('aria-label', 'Skip opening animation');
      skipBtn.textContent = 'SKIP ↵';
      quoteEl.textContent = document.querySelector('.noc-voice').lastChild.textContent;
    }
    clearTimeout(settleTimer);
    html.classList.add('noc-sp-lock', 'noc-sp-pre');
    html.classList.remove('noc-sp-settled');
    document.body.appendChild(root);
    clearPendingVeil();

    var W = window.innerWidth;
    var H = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var vinyl = document.querySelector(VINYL_SELECTOR);
    var targetVinyl;
    // A projected square's bounding box isn't centred on the spindle.
    var spindle = document.createElement('span');
    spindle.className = 'noc-sp-center';
    spindle.setAttribute('aria-hidden', 'true');
    if (vinyl) vinyl.appendChild(spindle);

    // Deterministic warm floating dust motes
    var motes = [];
    for (var i = 0; i < 32; i++) {
      motes.push({
        x: ((i * 73.13) % 100) / 100,
        y: ((i * 41.77) % 100) / 100,
        r: 0.9 + (i % 4) * 0.45,
        speed: 0.012 + (i % 5) * 0.0045,
        phase: i * 1.37,
        gold: i % 3 !== 0
      });
    }

    function measure() {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      locateVinyl();
    }

    // Follow record.js as it tilts the sleeve. Its rotated square bounds
    // extend past the circular rim, so use the actual diameter for scale.
    function locateVinyl() {
      if (vinyl && vinyl.offsetWidth > 40) {
        var center = spindle.getBoundingClientRect();
        targetVinyl = { cx: center.x, cy: center.y, r: vinyl.offsetWidth * 0.5 };
        return;
      }
      targetVinyl = { cx: W * 0.58, cy: H * 0.46, r: Math.min(W, H) * 0.22 };
    }

    measure();
    window.addEventListener('resize', measure, { passive: true });

    // ------------------------------------------------------------------
    // Canvas Renderers (Vinyl LP, S-Curve Tonearm, Silk Resonance Waves)
    // ------------------------------------------------------------------
    function drawVinyl(cx, cy, r, angle, alpha, shimmer) {
      if (alpha <= 0.005 || r < 4) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);

      // Shadow
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 8, r * 1.03, 0, Math.PI * 2);
      var sh = ctx.createRadialGradient(0, 8, r * 0.65, 0, 8, r * 1.08);
      sh.addColorStop(0, 'rgba(0,0,0,0.7)');
      sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sh;
      ctx.fill();
      ctx.restore();

      // Lacquer body
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      var bodyGrad = ctx.createRadialGradient(0, 0, r * 0.28, 0, 0, r);
      bodyGrad.addColorStop(0, '#141115');
      bodyGrad.addColorStop(0.55, '#0b090c');
      bodyGrad.addColorStop(0.92, '#171316');
      bodyGrad.addColorStop(1, '#2b2224');
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Micro-grooves with realistic 3-track pause gaps
      var gIn = r * 0.37;
      var gOut = r * 0.965;
      var count = Math.max(42, Math.min(96, Math.round(r * 0.42)));
      for (var k = 0; k < count; k++) {
        var frac = k / count;
        var gr = lerp(gIn, gOut, frac);
        var isGap = (frac > 0.31 && frac < 0.335) || (frac > 0.64 && frac < 0.665);
        ctx.beginPath();
        ctx.arc(0, 0, gr, 0, Math.PI * 2);
        ctx.strokeStyle = isGap
          ? 'rgba(232, 192, 116, 0.03)'
          : 'rgba(246, 240, 230, ' + (0.032 + (k % 3 === 0 ? 0.028 : 0.01)) + ')';
        ctx.lineWidth = isGap ? 1.15 : 0.7;
        ctx.stroke();
      }

      // Dual anisotropic specular reflections
      var specAngle = -0.58 + Math.sin(angle * 2) * 0.045;
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.985, 0, Math.PI * 2);
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2, true);
      ctx.clip('evenodd');

      for (var s = 0; s < 2; s++) {
        ctx.save();
        ctx.rotate(specAngle + s * Math.PI);
        var wedge = ctx.createLinearGradient(0, -r * 0.42, 0, r * 0.42);
        var peak = 0.24 + shimmer * 0.16;
        wedge.addColorStop(0, 'rgba(252, 227, 170, 0)');
        wedge.addColorStop(0.38, 'rgba(232, 192, 116, ' + (peak * 0.42).toFixed(3) + ')');
        wedge.addColorStop(0.5, 'rgba(255, 245, 228, ' + peak.toFixed(3) + ')');
        wedge.addColorStop(0.62, 'rgba(219, 44, 44, ' + (peak * 0.34).toFixed(3) + ')');
        wedge.addColorStop(1, 'rgba(252, 227, 170, 0)');
        ctx.fillStyle = wedge;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r * 1.02, -0.44, 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Gold edge rim
      ctx.beginPath();
      ctx.arc(0, 0, r - 0.6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(232, 192, 116, 0.26)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Rotating crimson center pressing label
      ctx.save();
      ctx.rotate(angle);
      var lblR = r * 0.335;
      ctx.beginPath();
      ctx.arc(0, 0, lblR, 0, Math.PI * 2);
      var lblGrad = ctx.createRadialGradient(-lblR * 0.25, -lblR * 0.25, lblR * 0.08, 0, 0, lblR);
      lblGrad.addColorStop(0, '#dc352e');
      lblGrad.addColorStop(0.62, '#a71d22');
      lblGrad.addColorStop(1, '#6f1116');
      ctx.fillStyle = lblGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, lblR * 0.88, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(252, 227, 170, 0.5)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, lblR * 0.42, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(252, 227, 170, 0.26)';
      ctx.lineWidth = 0.65;
      ctx.stroke();

      ctx.fillStyle = 'rgba(252, 227, 170, 0.86)';
      ctx.font = '600 ' + Math.max(7, Math.round(r * 0.072)) + 'px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SKYLARK', 0, -lblR * 0.58);
      ctx.font = '500 ' + Math.max(6, Math.round(r * 0.058)) + 'px "Space Grotesk", sans-serif';
      ctx.fillStyle = 'rgba(246, 240, 230, 0.65)';
      ctx.fillText('SIDE A · 01', 0, lblR * 0.58);

      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, r * 0.052), 0, Math.PI * 2);
      ctx.fillStyle = '#070609';
      ctx.fill();
      ctx.strokeStyle = '#e8c074';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    function drawTonearm(cx, cy, r, prog, alpha) {
      if (alpha <= 0.005) return null;
      var pivotX = cx + r * 1.18;
      var pivotY = cy - r * 0.78;
      var armLen = r * 1.24;
      var currentAngle = lerp(Math.PI * 0.50, Math.PI * 0.615, prog);
      var midX = pivotX + Math.cos(currentAngle - 0.12) * (armLen * 0.58);
      var midY = pivotY + Math.sin(currentAngle - 0.12) * (armLen * 0.58);
      var tipX = pivotX + Math.cos(currentAngle) * armLen;
      var tipY = pivotY + Math.sin(currentAngle) * armLen;

      ctx.save();
      ctx.globalAlpha = alpha;

      // Gimbal housing
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, r * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = '#141013';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 192, 116, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pivotX, pivotY, r * 0.055, 0, Math.PI * 2);
      ctx.fillStyle = '#e8c074';
      ctx.fill();

      // Arm shadow
      ctx.beginPath();
      ctx.moveTo(pivotX + 2, pivotY + 4);
      ctx.quadraticCurveTo(midX + 2, midY + 4, tipX + 2, tipY + 4);
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Brushed gold arm tube
      var armGrad = ctx.createLinearGradient(pivotX, pivotY, tipX, tipY);
      armGrad.addColorStop(0, '#c69a4e');
      armGrad.addColorStop(0.55, '#fce3aa');
      armGrad.addColorStop(1, '#d8a85a');
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.strokeStyle = armGrad;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Headshell aligned tangent to Track 1 groove
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(currentAngle + 0.12);
      ctx.fillStyle = '#1d1619';
      ctx.strokeStyle = '#e8c074';
      ctx.lineWidth = 1.1;
      ctx.fillRect(-6, -4, 13, 8);
      ctx.strokeRect(-6, -4, 13, 8);
      ctx.beginPath();
      ctx.arc(4, 0, 2, 0, Math.PI * 2);
      ctx.fillStyle = prog > 0.92 ? '#ff4a4a' : '#e8c074';
      ctx.fill();
      ctx.restore();

      ctx.restore();
      return { tipX: tipX, tipY: tipY };
    }

    function drawSilkWaves(timeSec, intensity, centerY, originX, spread) {
      if (intensity <= 0.005) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var threads = [
        { amp: 28, freq: 0.009, speed: 2.1, phase: 0.0, color: 'rgba(232, 192, 116, ', w: 1.5, a: 0.56 },
        { amp: 20, freq: 0.013, speed: -1.7, phase: 1.2, color: 'rgba(219, 44, 44, ', w: 1.25, a: 0.52 },
        { amp: 36, freq: 0.007, speed: 1.4, phase: 2.4, color: 'rgba(252, 227, 170, ', w: 1.05, a: 0.36 },
        { amp: 15, freq: 0.016, speed: 2.6, phase: 3.7, color: 'rgba(240, 158, 116, ', w: 1.0, a: 0.42 },
        { amp: 23, freq: 0.011, speed: -2.0, phase: 5.1, color: 'rgba(232, 192, 116, ', w: 0.85, a: 0.28 }
      ];
      var halfSpan = W * 0.62 * spread;
      var startX = Math.max(0, originX - halfSpan);
      var endX = Math.min(W, originX + halfSpan);
      var step = 7;

      for (var t = 0; t < threads.length; t++) {
        var tr = threads[t];
        ctx.beginPath();
        for (var x = startX; x <= endX; x += step) {
          var dist = Math.abs(x - originX) / Math.max(1, halfSpan);
          var env = Math.pow(Math.max(0, 1 - dist * dist), 1.35);
          var y = centerY
            + Math.sin(x * tr.freq + timeSec * tr.speed + tr.phase) * tr.amp * intensity * env
            + Math.cos(x * tr.freq * 0.55 - timeSec * 1.1 + tr.phase) * (tr.amp * 0.35) * intensity * env;
          if (x === startX) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = tr.color + (tr.a * Math.min(1, intensity)).toFixed(3) + ')';
        ctx.lineWidth = tr.w;
        ctx.stroke();
      }
      ctx.restore();
    }

    // ------------------------------------------------------------------
    // Master 2.8s Timeline Loop + Safe Teardown
    // ------------------------------------------------------------------
    var rafId = 0;
    var elapsed = 0;
    var vinylAngle = 0.4;
    var startTs = performance.now();
    var lastTs = startTs;
    var cleaned = false;
    var heroTriggered = false;

    function triggerHeroSettle() {
      if (heroTriggered) return;
      heroTriggered = true;
      html.classList.remove('noc-sp-pre');
      html.classList.add('noc-sp-settled');
      settleTimer = window.setTimeout(function () {
        html.classList.remove('noc-sp-settled');
      }, 1000);
    }

    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(failsafeTimer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('hashchange', cleanup);
      window.removeEventListener('pagehide', cleanup);
      reduced.removeEventListener('change', cleanup);
      spindle.remove();
      if (vinyl) vinyl.style.removeProperty('--sp-record-opacity');
      if (elapsed < DURATION_TOTAL) {
        clearTimeout(settleTimer);
        html.classList.remove('noc-sp-settled');
      }
      html.classList.remove('noc-sp-lock', 'noc-sp-pending', 'noc-sp-pre');
      if (root.parentNode) root.parentNode.removeChild(root);
      if (!isManualReplay) {
        try { window.sessionStorage.setItem(STORAGE_KEY, '1'); } catch (_) {}
      }
    }

    function onKeyDown(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Tab' || e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key.startsWith('Arrow')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.key === 'Tab') skipBtn.focus({preventScroll:true});
        else if (!e.key.startsWith('Arrow')) cleanup();
      }
    }

    skipBtn.addEventListener('click', cleanup);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('hashchange', cleanup);
    window.addEventListener('pagehide', cleanup);
    reduced.addEventListener('change', cleanup);

    // Hard fail-safe watchdog so splash can never hang
    var failsafeTimer = window.setTimeout(cleanup, 4500);

    function tick(ts) {
      if (cleaned) return;
      var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed = Math.max(0, (ts - startTs) / 1000);
      var nowSec = ts / 1000;

      if (elapsed >= 2.08) locateVinyl();

      var cx0 = W * 0.5;
      var cy0 = H * 0.5;
      var baseR = Math.min(W * 0.25, H * 0.28, 225);

      var tallyOn = easeOutCubic(seg(elapsed, 0.06, 0.28));
      var ringDraw = easeOutExpo(seg(elapsed, 0.05, 0.65));
      var rpmRatio = easeOutCubic(seg(elapsed, 0.12, 0.88));
      var vinylAlpha = easeOutCubic(seg(elapsed, 0.16, 0.62));
      var vinylScale = lerp(0.84, 1.0, easeOutExpo(seg(elapsed, 0.16, 0.72)));
      var armAlpha = easeOutCubic(seg(elapsed, 0.30, 0.55)) * (1 - easeOutCubic(seg(elapsed, 1.95, 2.25)));
      var armProg = easeInOutCubic(seg(elapsed, 0.38, 0.90));
      var dropAge = elapsed - 0.90;
      var typoIn = seg(elapsed, 1.02, 1.52);
      var typoOut = easeInOutCubic(seg(elapsed, 1.92, 2.24));
      var revealProg = easeInOutQuart(seg(elapsed, 2.08, DURATION_TOTAL));

      vinylAngle += dt * lerp(0.15, 1.35, rpmRatio);

      // Telemetry updates
      dot.style.opacity = String(tallyOn);
      var rpmVal = 33.333 * rpmRatio;
      rpmEl.textContent = rpmRatio > 0.995 ? '33⅓ RPM' : rpmVal.toFixed(1).padStart(4, '0') + ' RPM';

      // Part curtains with luminous gold seam flash
      var seamAlpha = revealProg > 0.005 ? Math.min(0.68, revealProg * 4.5) * (1 - seg(revealProg, 0.72, 1.0)) : 0;
      curtainTop.style.setProperty('--seam-alpha', seamAlpha.toFixed(3));
      curtainBottom.style.setProperty('--seam-alpha', seamAlpha.toFixed(3));
      var travel = revealProg * 104;
      curtainTop.style.transform = 'translateY(' + (-travel) + '%)';
      curtainBottom.style.transform = 'translateY(' + travel + '%)';
      chrome.style.opacity = String(Math.max(0, 1 - revealProg * 2.2));

      if (revealProg > 0.14) triggerHeroSettle();

      // Canvas Frame
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Ambient warm crimson-gold spotlight
      var glowAlpha = (1 - revealProg) * vinylAlpha;
      if (glowAlpha > 0.01) {
        var glow = ctx.createRadialGradient(cx0, cy0, baseR * 0.2, cx0, cy0, baseR * 2.5);
        glow.addColorStop(0, 'rgba(219, 44, 44, ' + (0.18 * glowAlpha).toFixed(3) + ')');
        glow.addColorStop(0.45, 'rgba(232, 192, 116, ' + (0.08 * glowAlpha).toFixed(3) + ')');
        glow.addColorStop(1, 'rgba(7, 6, 9, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);
      }

      // Gold calibration rings & meridian line
      var ringAlpha = 1 - revealProg * 1.45;
      if (ringDraw > 0.01 && ringAlpha > 0.01) {
        ctx.save();
        var lineHalf = (H * 0.5) * ringDraw;
        ctx.beginPath();
        ctx.moveTo(cx0, cy0 - lineHalf);
        ctx.lineTo(cx0, cy0 + lineHalf);
        ctx.strokeStyle = 'rgba(232, 192, 116, ' + (0.16 * ringAlpha).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();

        [1.22, 1.56, 1.98].forEach(function (mult, idx) {
          var sweep = Math.PI * 2 * clamp01(ringDraw * 1.15 - idx * 0.1);
          if (sweep <= 0) return;
          ctx.beginPath();
          ctx.arc(cx0, cy0, baseR * mult, -Math.PI * 0.5, -Math.PI * 0.5 + sweep);
          ctx.strokeStyle = 'rgba(232, 192, 116, ' + ((0.18 - idx * 0.045) * ringAlpha).toFixed(3) + ')';
          ctx.lineWidth = idx === 0 ? 1 : 0.75;
          ctx.stroke();
        });
        ctx.restore();
      }

      // Floating dust motes
      if (glowAlpha > 0.02) {
        ctx.save();
        for (var m = 0; m < motes.length; m++) {
          var mt = motes[m];
          var mx = mt.x * W + Math.sin(nowSec * 0.7 + mt.phase) * 12;
          var my = ((mt.y - nowSec * mt.speed) % 1 + 1) % 1 * H;
          var tw = 0.4 + 0.6 * Math.sin(nowSec * 2.2 + mt.phase);
          ctx.beginPath();
          ctx.arc(mx, my, mt.r, 0, Math.PI * 2);
          ctx.fillStyle = mt.gold
            ? 'rgba(252, 227, 170, ' + (0.32 * tw * glowAlpha).toFixed(3) + ')'
            : 'rgba(219, 44, 44, ' + (0.28 * tw * glowAlpha).toFixed(3) + ')';
          ctx.fill();
        }
        ctx.restore();
      }

      // Spatial vinyl handoff to live hero vinyl position
      // Align the two spindles before revealing the record under the sleeve.
      var slide = 1 - Math.pow(1 - revealProg, 2);
      var curCx = lerp(cx0, targetVinyl.cx, slide);
      var curCy = lerp(cy0, targetVinyl.cy, slide);
      var curR = lerp(baseR * vinylScale, targetVinyl.r, slide);
      if (vinyl && slide > 0.9) vinyl.style.setProperty('--sp-record-opacity', seg(slide, 0.9, 0.99));
      var shimmer = dropAge >= 0 ? Math.exp(-dropAge * 2.8) * 0.9 : 0;
      var splashVinylAlpha = vinylAlpha * (1 - seg(revealProg, 0.72, 0.98));

      drawVinyl(curCx, curCy, curR, vinylAngle, splashVinylAlpha, shimmer);
      var stylus = drawTonearm(curCx, curCy, curR, armProg, armAlpha * (1 - revealProg));

      // Stylus contact shockwaves + silk resonance threads
      if (dropAge >= 0 && revealProg < 0.96) {
        var sx = stylus ? stylus.tipX : cx0 + baseR * 0.65;
        var sy = stylus ? stylus.tipY : cy0 + baseR * 0.35;

        [0, 0.14, 0.28].forEach(function (offset, idx) {
          var age = dropAge - offset;
          if (age <= 0 || age > 1.35) return;
          var p = easeOutExpo(age / 1.35);
          var a = (1 - p) * (idx === 0 ? 0.78 : 0.45) * (1 - revealProg);
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, lerp(4, Math.max(W, H) * 0.46, p), 0, Math.PI * 2);
          ctx.strokeStyle = idx === 1
            ? 'rgba(219, 44, 44, ' + a.toFixed(3) + ')'
            : 'rgba(252, 227, 170, ' + a.toFixed(3) + ')';
          ctx.lineWidth = idx === 0 ? 1.8 : 1.1;
          ctx.stroke();
          ctx.restore();
        });

        var waveSpread = easeOutExpo(Math.min(1, dropAge / 0.65));
        var waveIntensity = (1.15 * Math.exp(-dropAge * 0.75) + 0.35) * (1 - revealProg);
        drawSilkWaves(nowSec * 1.4, waveIntensity, cy0, sx, waveSpread);
      }

      // Act III Editorial EZ Typography Lockup
      var tIn1 = easeOutExpo(seg(typoIn, 0.0, 0.65));
      var tIn2 = easeOutExpo(seg(typoIn, 0.12, 0.85));
      var tIn3 = easeOutExpo(seg(typoIn, 0.30, 1.0));
      var tExit = 1 - typoOut;

      scrim.style.opacity = String(tIn2 * tExit);
      eyebrow.style.opacity = String(tIn1 * tExit);
      eyebrow.style.transform = 'translateY(' + (lerp(115, 0, tIn1) - typoOut * 45) + '%)';

      ezEl.style.opacity = String(tIn2 * tExit);
      ezEl.style.transform = 'translateY(' + (lerp(115, 0, tIn2) - typoOut * 38) + '%)';
      var tracking = lerp(0.36, 0.16, tIn2);
      ezEl.style.letterSpacing = tracking.toFixed(3) + 'em';
      ezEl.style.paddingLeft = tracking.toFixed(3) + 'em';

      quoteEl.style.opacity = String(tIn3 * tExit);
      quoteEl.style.transform = 'translateY(' + (lerp(115, 0, tIn3) - typoOut * 30) + '%)';

      if (revealProg >= 1) {
        cleanup();
        return;
      }

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
  }

  // Expose manual replay helper for testing
  window.NocturneSplash = {
    replay: function () { runSplash(true); }
  };

  function boot() {
    // The synchronous head script owns the session, force and deep-link rules.
    if (document.documentElement.classList.contains('noc-sp-pending')) runSplash(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
