(function () {
  const q = new URLSearchParams(location.search);
  const d = (q.get('d') || 'hr').toLowerCase();
  const s = q.get('s') || 'overview';
  const theme = q.get('theme') || 'light';
  const chrome = q.get('chrome') !== '0';
  document.body.classList.toggle('shot', !chrome);
  const root = document.getElementById('root');
  const dom = { hr: { name: 'HR', screens: { overview: 'Обзор', funnel: 'Воронка', candidates: 'Кандидаты' } }, dealer: { name: 'Пульт', screens: { overview: 'Пульт', money: 'Деньги', stock: 'Склад' } } };
  if (!window.SCREENS || !window.SCREENS[d] || !window.SCREENS[d][s]) {
    root.innerHTML = '<p style="font:14px sans-serif;padding:24px">Экран не найден: ' + d + '/' + s + '</p>';
    return;
  }
  root.innerHTML = window.SCREENS[d][s]();
  const el = root.querySelector('.cw');
  if (el) el.dataset.theme = theme;
  if (chrome) {
    const bar = document.createElement('div');
    bar.className = 'labbar';
    bar.innerHTML = '<span class="lab-t">домен</span>' +
      Object.keys(dom).map((k) => '<button data-d="' + k + '" class="' + (k === d ? 'on' : '') + '">' + dom[k].name + '</button>').join('') +
      '<span class="sep"></span><span class="lab-t">экран</span>' +
      Object.keys(dom[d].screens).map((k) => '<button data-s="' + k + '" class="' + (k === s ? 'on' : '') + '">' + dom[d].screens[k] + '</button>').join('') +
      '<span class="sep"></span><button data-theme="' + (theme === 'dark' ? 'light' : 'dark') + '">' + (theme === 'dark' ? '☀ светлая' : '☾ тёмная') + '</button>';
    document.body.appendChild(bar);
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const p = new URLSearchParams(location.search);
      if (b.dataset.d) { p.set('d', b.dataset.d); p.set('s', 'overview'); }
      if (b.dataset.s) p.set('s', b.dataset.s);
      if (b.dataset.theme) p.set('theme', b.dataset.theme);
      location.search = p.toString();
    });
  }
})();
