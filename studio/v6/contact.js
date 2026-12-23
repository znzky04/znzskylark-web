// Demo values only. See the live biography for contact information.
(() => {
  const {t}=window.edition;
  const wechat='demo_only';
  window.skylarkContact=`<a href="mailto:hello@example.invalid">hello@example.invalid</a>
    <a href="tel:+8600000000000">000 0000 0000</a>
    <button type="button" data-wechat title="${t('复制微信号','Copy WeChat ID')}" aria-live="polite">${t('微信','WeChat')} ${wechat}</button>`;
  document.addEventListener('click',async event=>{
    const button=event.target.closest('[data-wechat]');
    if(!button||button.dataset.copied)return;
    try{
      await navigator.clipboard.writeText(wechat);
      const label=button.textContent;
      button.dataset.copied='yes';
      button.textContent=t('微信号已复制','WeChat ID copied');
      setTimeout(()=>{button.textContent=label;delete button.dataset.copied},1600);
    }catch{
      window.prompt(t('请复制微信号','Copy this WeChat ID'),wechat);
    }
  });
})();
