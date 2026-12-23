// Nocturne, chapter II. site.js rebuilds .words when the chapter changes.
(() => {
  'use strict';
  const sheet = document.querySelector('#pages .journey[data-art="1"]');
  const words = sheet?.closest('.story')?.querySelector('.words');
  if (!words) return;

  const {en,t}=window.edition;
  const stops=en?['XJTLU · BSc','Duke · MEng']:['西浦本科','杜克硕士'];
  const labels=en?['Central Building, XJTLU','Duke Chapel']:['西交利物浦大学中心楼','杜克大学教堂'];
  sheet.innerHTML = `
    <div class="journey-print" aria-hidden="true">
      <img class="journey-sky" loading="lazy" src="assets/journey-dusk.svg" alt="" draggable="false">
      <img class="journey-west" loading="lazy" src="assets/journey-xjtlu.svg" alt="" draggable="false">
      <img class="journey-east" loading="lazy" src="assets/journey-duke.svg" alt="" draggable="false">
    </div>
    <div class="journey-track" role="group" aria-label="${t("切换校园","Choose a campus")}">
      <i aria-hidden="true"></i>
      ${stops.map((s, i) => '<button type="button" data-stop="' + i + '">' + s + '</button>').join('')}
    </div>
    <div class="journey-title">XJTLU <span>→</span> Duke</div>
    <span class="journey-description" role="status"></span>`;

  const controls = [...sheet.querySelectorAll('button')];
  const description = sheet.querySelector('.journey-description');
  let entries = [], active = 0;

  function show(index) {
    active = (index + stops.length) % stops.length;
    sheet.dataset.station = active;
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
    entries.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
    if (description.textContent !== labels[active]) description.textContent = labels[active];
  }

  function move(e, group) {
    const offset = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!offset || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    show(group.indexOf(e.target) + offset);
    group[active].focus({ preventScroll: group === controls });
  }

  function bindDates() {
    entries = [];
    const dates = words.querySelectorAll('.years dt');
    if (dates.length !== stops.length || sheet.hidden) return;
    dates.forEach((term, i) => {
      const date = document.createElement('button');
      date.type = 'button';
      date.textContent = term.textContent;
      date.setAttribute('aria-label', date.textContent + ' · ' + stops[i]);
      term.replaceChildren(date);
      term.classList.add('journey-date');
      const choose = (e) => {
        e.stopPropagation();
        if (document.getSelection()?.isCollapsed === false) return;
        show(i);
        // On portrait phones the selected illustration can be above the viewport.
        const view = sheet.closest('[data-view]');
        if (sheet.getBoundingClientRect().top < view.getBoundingClientRect().top - 12) {
          view.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        }
      };
      date.addEventListener('keydown', e => move(e, entries));
      date.addEventListener('click', choose);
      term.nextElementSibling?.addEventListener('click', choose);
      entries.push(date);
    });
    show(active);
  }
  new MutationObserver(bindDates).observe(words, { childList: true });
  bindDates();
  if (!entries.length) show(active);

  let drag, suppressClick = false;
  sheet.addEventListener('keydown', e => move(e, controls));
  sheet.addEventListener('click', e => {
    e.stopPropagation();
    if (suppressClick && e.detail) return;
    const button = e.target.closest('[data-stop]');
    if (button) show(Number(button.dataset.stop));
    else if (e.target.closest('.journey-west')) show(0);
    else if (e.target.closest('.journey-east')) show(1);
  });
  sheet.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    suppressClick = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  sheet.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id || suppressClick) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) > Math.max(12, Math.abs(dy) * 1.3)) {
      suppressClick = true;
      sheet.setPointerCapture(e.pointerId);
    }
  });
  // Stop horizontal momentum from swallowing the next tap. Keep vertical scrolling native.
  sheet.addEventListener('touchmove', e => {
    if (drag && suppressClick && e.touches.length === 1 && e.cancelable) e.preventDefault();
  }, { passive: false });
  sheet.addEventListener('pointerup', e => {
    if (e.pointerId !== drag?.id) return;
    const dx = drag.x - e.clientX;
    if (Math.abs(dx) > Math.max(32, 1.3 * Math.abs(drag.y - e.clientY))) {
      suppressClick = true;
      show(active + Math.sign(dx));
    }
    drag = null;
  });
  sheet.addEventListener('pointercancel', () => { drag = null; });
})();
