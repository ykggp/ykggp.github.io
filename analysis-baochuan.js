(() => {
  const tabs = [...document.querySelectorAll('[data-version]')];
  const download = document.getElementById('review-download');
  function select(version, updateUrl = false) {
    const full = version === 'full';
    for (const tab of tabs) {
      const selected = tab.dataset.version === (full ? 'full' : 'brief');
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    }
    download.href = full ? './assets/baochuan-review-full.docx' : './assets/baochuan-review.docx';
    download.textContent = full ? '下载详细版 Word ↗' : '下载精简版 Word ↗';
    document.title = '《宝船》宣发复盘 · ' + (full ? '详细版' : '精简版');
    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.set('version', full ? 'full' : 'brief');
      history.pushState(null, '', url);
      window.scrollTo({top: 0, behavior: 'instant'});
    }
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab.dataset.version, true));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const target = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1) : tabs[1 - index];
      target.focus();
      select(target.dataset.version, true);
    });
  });
  const restore = () => select(new URLSearchParams(location.search).get('version'));
  window.addEventListener('popstate', restore);
  restore();
})();
