// Only the proofing desk can switch the artwork. No page reload or audio restart.
(() => {
  const names = {a:'侧马尾与红耳机', b:'蓝挑染与棒球外套', c:'短狼尾与格裙', d:'长卷发与奶油针织'};
  function change(key) {
    if (!Object.hasOwn(names,key)) key = 'a';
    document.body.dataset.hui = key;
    for (const image of document.querySelectorAll('img[data-hui]')) {
      image.src = 'assets/hui-' + key + '.webp';
      image.alt = '小雀惠 · ' + names[key];
      image.draggable = false;
    }
  }
  change(new URLSearchParams(location.search).get('hui'));
  if (window === parent) return;
  window.addEventListener('message', e => {
    if (e.source === parent && e.data?.type === 'skylark-hui') change(e.data.key);
  });
  parent.postMessage({type:'skylark-ready'},'*');
})();
