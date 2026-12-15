(() => {
  'use strict';

  const page = document.documentElement;
  const $ = selector => document.querySelector(selector);
  page.classList.add('reader-ready');

  function theme(dark) {
    page.dataset.theme = dark ? 'dark' : 'light';
    $('#theme').textContent = dark ? 'Light mode' : 'Dark mode';
    document.dispatchEvent(new Event('readingchange'));
  }
  let saved;
  try { saved = localStorage.getItem('qrc-theme'); } catch {}
  theme(saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  $('#theme').onclick = () => {
    theme(page.dataset.theme !== 'dark');
    try { localStorage.setItem('qrc-theme', page.dataset.theme); } catch {}
  };
  $('#font').onclick = e => {
    const large = document.body.classList.toggle('large');
    e.currentTarget.setAttribute('aria-pressed', String(large));
    e.currentTarget.setAttribute('aria-label', large ? 'Restore reading text size' : 'Increase reading text size');
    document.dispatchEvent(new Event('readingchange'));
  };
  $('#print').onclick = () => window.print();
})();
