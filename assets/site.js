{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// mobile menu
const menu = document.getElementById('menu');
document.querySelectorAll('[data-menu]').forEach(b => b.addEventListener('click', () => {
  const open = b.dataset.menu === 'open';
  menu.classList.toggle('open', open);
  document.body.style.overflow = open ? 'hidden' : '';
}));
menu && menu.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); document.body.style.overflow = ''; }));

// hero particles: white dots in 3D, drift up, tilt toward the cursor
const cv = document.querySelector('.hero canvas');
if (cv && !reduce) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, tx = 0, ty = 0, rx = 0, ry = 0, dots = [];
  const size = () => {
    const r = devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0);
    const n = W < 760 ? 80 : 170;
    dots = Array.from({length: n}, () => ({x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() * 2 - 1, s: Math.random() * 0.0006 + 0.0002}));
  };
  const ro = new ResizeObserver(size); ro.observe(cv);
  addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - 0.5) * 0.5; ty = (e.clientY / innerHeight - 0.5) * 0.5; });
  const tick = () => {
    rx += (tx - rx) * 0.04; ry += (ty - ry) * 0.04;
    ctx.clearRect(0, 0, W, H);
    for (const d of dots) {
      d.y -= d.s; if (d.y < -1) d.y = 1;
      const cy = Math.cos(rx), sy = Math.sin(rx), cx = Math.cos(ry), sx = Math.sin(ry);
      let x = d.x * cy - d.z * sy, z = d.x * sy + d.z * cy;
      let y = d.y * cx - z * sx; z = d.y * sx + z * cx;
      const p = 1.6 / (2.4 - z);
      const px = W / 2 + x * W * 0.55 * p, py = H / 2 + y * H * 0.6 * p;
      ctx.globalAlpha = 0.15 + (z + 1) * 0.25;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 0.6 + (z + 1) * 0.6, 0, 6.283); ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// service tiles: tap to show the one-liner on phones
document.querySelectorAll('.tile').forEach(t => t.addEventListener('click', () => {
  const was = t.classList.contains('open');
  document.querySelectorAll('.tile.open').forEach(o => o.classList.remove('open'));
  if (!was) t.classList.add('open');
}));

// testimonials: pinned on wide screens, one quote at a time, bars fill with scroll
const tst = document.querySelector('.tst');
if (tst) {
  const figs = [...tst.querySelectorAll('figure')], bars = [...tst.querySelectorAll('.bars button')];
  const show = i => figs.forEach((f, k) => { f.style.opacity = k === i ? 1 : 0; f.setAttribute('aria-hidden', k !== i); });
  const wide = matchMedia('(min-width: 900px)');
  const mode = () => {
    const pin = wide.matches && !reduce && figs.length > 1;
    tst.classList.toggle('pin', pin); tst.classList.toggle('stack', !pin);
    if (pin) onScroll(); else figs.forEach(f => { f.style.opacity = 1; f.removeAttribute('aria-hidden'); });
  };
  const onScroll = () => {
    if (!tst.classList.contains('pin')) return;
    const r = tst.getBoundingClientRect(), total = tst.offsetHeight - innerHeight;
    const p = Math.min(Math.max(-r.top / total, 0), 0.9999), seg = 1 / figs.length, i = Math.floor(p / seg);
    show(i); bars.forEach((b, k) => b.style.setProperty('--p', (k < i ? 100 : k === i ? ((p - i * seg) / seg) * 100 : 0) + '%'));
  };
  bars.forEach((b, k) => b.addEventListener('click', () => {
    if (!tst.classList.contains('pin')) return;
    const total = tst.offsetHeight - innerHeight;
    scrollTo({top: tst.offsetTop + total * (k + 0.5) / figs.length, behavior: reduce ? 'auto' : 'smooth'});
  }));
  addEventListener('scroll', onScroll, {passive: true});
  wide.addEventListener('change', mode); mode();
}

// selected work rail (phones): previous / next and arrow keys
const rail = document.querySelector('.sw .grid3');
if (rail) {
  const step = dir => rail.scrollBy({left: dir * 302, behavior: reduce ? 'auto' : 'smooth'});
  document.querySelectorAll('[data-rail]').forEach(b => b.addEventListener('click', () => step(+b.dataset.rail)));
  rail.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
}

// work filters, kept in the hash (#paid-social, #seo, #branding, #video)
const chips = [...document.querySelectorAll('.chip')];
if (chips.length) {
  const cards = [...document.querySelectorAll('.wgrid .card')], count = document.getElementById('count');
  const apply = f => {
    let n = 0;
    chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.f === f));
    cards.forEach(c => { const on = f === 'all' || c.dataset.cat === f; c.hidden = !on; if (on) n++; });
    count.textContent = n + (n === 1 ? ' project' : ' projects');
  };
  const fromHash = () => { const h = location.hash.slice(1); apply(chips.some(c => c.dataset.f === h) ? h : 'all'); };
  chips.forEach(c => c.addEventListener('click', () => {
    apply(c.dataset.f);
    try { history.replaceState(null, '', c.dataset.f === 'all' ? location.pathname : '#' + c.dataset.f); } catch (e) {}
  }));
  addEventListener('hashchange', fromHash); fromHash();
}
}
