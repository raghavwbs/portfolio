{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// footer year: always the current one in London
const london = opts => new Date().toLocaleString('en-GB', {timeZone: 'Europe/London', ...opts});
document.querySelectorAll('[data-year]').forEach(y => { y.textContent = london({year: 'numeric'}); });

// mobile menu
const menu = document.getElementById('menu');
const menuBtn = document.querySelector('[data-menu=open]');
const setMenu = (open, refocus) => {
  menu.classList.toggle('open', open);
  document.body.style.overflow = open ? 'hidden' : '';
  menuBtn.setAttribute('aria-expanded', open);
  if (open) menu.querySelector('[data-menu=close]').focus({preventScroll: true}); else if (refocus) menuBtn.focus({preventScroll: true});
};
if (menu && menuBtn) {
  document.querySelectorAll('[data-menu]').forEach(b => b.addEventListener('click', () => setMenu(b.dataset.menu === 'open', true)));
  menu.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false, true); });
}

// hero particles: white dots in 3D, drift up, tilt toward the cursor
const cv = document.querySelector('.hero canvas');
if (cv && !reduce) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, k = 1, tx = 0, ty = 0, rx = 0, ry = 0, dots = [];
  const size = () => {
    const r = devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0);
    const n = W < 760 ? 80 : 170;
    k = Math.max(1, Math.min(innerWidth / 1440, innerHeight / 680));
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
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, (0.6 + (z + 1) * 0.6) * k, 0, 6.283); ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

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

// videos here are for watching, not saving: no right-click or long-press menu on them
addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.vid, .player-in')) e.preventDefault(); });

// one video with a big play button. Used by the homepage player and the pages in /watch
const setUpFilm = box => {
  const film = box.querySelector('video'), big = box.querySelector('.big');
  const controls = () => { big.hidden = true; film.controls = true; };
  big.addEventListener('click', () => { film.play().then(() => { controls(); film.focus({preventScroll: true}); }).catch(controls); });
  film.addEventListener('ended', () => { film.controls = false; big.hidden = false; });
  return {film, big};
};
const solo = document.querySelector('.watch .player-in');
if (solo) setUpFilm(solo);

// share button: copies the video's own link, raghavg.me/watch/{data-share}. Phones get their share sheet instead
const shareButton = clip => {
  const b = document.createElement('button'), name = () => clip() ? clip().getAttribute('aria-label').replace(/^Open (the )?/, '') : 'this video';
  b.type = 'button'; b.className = 'share';
  b.innerHTML = '<span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="lk" d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/><path class="ok" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  let t;
  const say = (text, done) => { b.firstChild.textContent = text; b.setAttribute('aria-label', done ? text : 'Copy link: ' + name()); b.classList.toggle('done', done); };
  const copy = async url => {
    try { await navigator.clipboard.writeText(url); } catch (x) {
      const f = document.createElement('textarea'); f.value = url; f.style.cssText = 'position:fixed;opacity:0';
      b.after(f); f.select(); const ok = document.execCommand('copy'); f.remove(); b.focus({preventScroll: true});
      if (!ok) throw x;
    }
  };
  b.addEventListener('click', async () => {
    const url = 'https://raghavg.me/watch/' + clip().dataset.share;
    if (navigator.share && matchMedia('(hover: none)').matches) {
      try { return await navigator.share({title: name(), url}); } catch (x) { if (x.name === 'AbortError') return; }
    }
    clearTimeout(t);
    try { await copy(url); say('Link copied', true); } catch (x) { say(url.slice(8), true); } // can't copy: show the link
    t = setTimeout(() => say('Copy link', false), 2000);
  });
  say('Copy link', false);
  return b;
};

// work reel: repeats the clips until the row is wider than the screen, then loops without a seam.
// Clips load just before they come into view and only play while they are on screen.
const reel = document.querySelector('.reel');
if (reel) {
  const track = reel.querySelector('.track'), set = track.querySelector('.set');
  const unit = () => Math.max(1, Math.min(innerWidth / 1440, innerHeight / 680)); // same as --u in site.css
  const speed = () => 43 * unit(); // px a second
  const phone = matchMedia('(max-width: 760px)').matches; // phones get 15 second cuts, about a fifth of the data
  const saver = navigator.connection && navigator.connection.saveData; // data saver on: stills only
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (!e.isIntersecting) { v.pause(); delete v.dataset.on; return; }
    if (saver) return;
    if (!v.src) {
      if (!phone) v.addEventListener('loadedmetadata', () => { v.currentTime = +v.dataset.start || 0; }, {once: true});
      v.src = phone ? v.dataset.src.replace('/reel/', '/reel/m/') : v.dataset.src;
    }
    if (!reduce && !reel.classList.contains('held')) v.play().catch(() => {});
    v.dataset.on = '1';
  }), {rootMargin: '100px 240px'});
  const watch = el => el.querySelectorAll('video').forEach(v => { v.muted = true; io.observe(v); });
  watch(set);
  const addShare = el => { el.querySelectorAll('.share').forEach(b => b.remove()); el.querySelectorAll('.vid').forEach(v => v.after(shareButton(() => v))); };
  addShare(set);
  if (!reduce) {
    const fill = () => {
      const w = set.getBoundingClientRect().width, need = Math.ceil(innerWidth / w) + 1;
      while (track.children.length < need) {
        const c = set.cloneNode(true); c.setAttribute('aria-hidden', 'true');
        c.querySelectorAll('video').forEach(v => v.removeAttribute('src'));
        addShare(c); c.querySelectorAll('button').forEach(b => { b.tabIndex = -1; });
        track.append(c); watch(c);
      }
      track.style.setProperty('--w', w + 'px');
      track.style.setProperty('--dur', w / speed() + 's');
    };
    fill(); addEventListener('resize', fill);
  }

  // touch: swipe the row either way. It glides to a stop, then carries on by itself
  const view = reel.querySelector('.view');
  let drag = null, glide = 0, swiped = 0;
  const move = px => {
    const a = track.getAnimations()[0]; if (!a) return;
    const len = set.getBoundingClientRect().width / speed() * 1000;
    a.currentTime = (((a.currentTime - px / speed() * 1000) % len) + len) % len;
  };
  view.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || reduce || !e.isPrimary) return;
    cancelAnimationFrame(glide); reel.classList.add('swipe');
    drag = {x0: e.clientX, x: e.clientX, t: e.timeStamp, v: 0, on: false};
  });
  view.addEventListener('pointermove', e => {
    if (!drag || !e.isPrimary) return;
    if (!drag.on) {
      if (Math.abs(e.clientX - drag.x0) < 8) return;
      drag.on = true; drag.x = e.clientX; view.setPointerCapture(e.pointerId);
    }
    const dx = e.clientX - drag.x, dt = Math.max(1, e.timeStamp - drag.t);
    move(dx); drag.v = drag.v * 0.6 + dx / dt * 0.4; drag.x = e.clientX; drag.t = e.timeStamp;
  });
  const drop = e => {
    if (!drag || !e.isPrimary) return;
    let v = e.timeStamp - drag.t > 80 ? 0 : drag.v, last = performance.now();
    if (drag.on) swiped = last;
    drag = null;
    const step = now => {
      const dt = Math.min(40, now - last); last = now;
      move(v * dt); v *= Math.pow(0.994, dt);
      if (Math.abs(v) > 0.05) glide = requestAnimationFrame(step); else reel.classList.remove('swipe');
    };
    glide = requestAnimationFrame(step);
  };
  view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);

  // keyboard: bring the focused clip into view, the loop is paused by then
  set.addEventListener('focusin', e => {
    const clip = e.target.closest('.clip'), a = track.getAnimations()[0];
    if (!clip || !a || !e.target.matches(':focus-visible')) return;
    reel.querySelector('.view').scrollLeft = 0;
    a.currentTime = Math.max(0, clip.offsetLeft - set.offsetLeft - 140 * unit()) / speed() * 1000;
  });

  // player: a clip pops out of the row, waits for play, then plays with sound
  const dlg = document.getElementById('player'), box = dlg.querySelector('.player-in');
  const {film, big} = setUpFilm(box);
  let from = null, byKey = false;
  dlg.querySelector('.x').before(shareButton(() => from));
  reel.addEventListener('click', e => {
    const b = e.target.closest('.vid'); if (!b || performance.now() - swiped < 350) return;
    from = b; byKey = e.detail === 0;
    reel.classList.add('held'); track.querySelectorAll('video').forEach(v => v.pause());
    film.controls = false; film.poster = b.querySelector('video').poster; film.src = b.dataset.full;
    big.hidden = false; dlg.setAttribute('aria-label', b.getAttribute('aria-label').replace(/^Open (the )?/, ''));
    document.body.style.overflow = 'hidden'; dlg.showModal(); big.focus({preventScroll: true});
    if (reduce) return;
    const r = b.getBoundingClientRect(), t = box.getBoundingClientRect(), s = r.width / t.width;
    box.animate([{transform: `translate(${r.left + r.width / 2 - t.left - t.width / 2}px,${r.top + r.height / 2 - t.top - t.height / 2}px) scale(${s})`}, {transform: 'none'}], {duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)'});
  });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.x')) dlg.close(); });
  dlg.addEventListener('close', () => {
    film.pause(); film.removeAttribute('src'); film.load();
    document.body.style.overflow = ''; reel.classList.remove('held');
    if (from && !byKey) from.blur();
    if (!reduce) track.querySelectorAll('video[data-on]').forEach(v => v.play().catch(() => {}));
  });
}

// my time in London, whatever time zone the visitor is in. Checked every second, so it is right after a laptop wakes up
const now = document.getElementById('now');
if (now) {
  const clock = now.querySelector('time');
  const tick = () => {
    const t = london({hour: '2-digit', minute: '2-digit'}), h = parseInt(t, 10);
    if (clock.textContent !== t) { clock.textContent = t; now.classList.toggle('up', h >= 8 && h < 23); } // green dot 8am to 11pm
    setTimeout(tick, 1000 - Date.now() % 1000);
  };
  tick(); now.hidden = false;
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

// booking widget: free slots from Google Calendar via the Apps Script web app
const bk = document.getElementById('book');
// emails contact@raghavg.me through Web3Forms. data-mail is the public form key, not a secret.
// Not sent from the Apps Script: Zoho blocks mail Google sends as contact@raghavg.me to itself
const sendMail = async (subject, fields) => {
  const r = await fetch('https://api.web3forms.com/submit', {method: 'POST', keepalive: true, headers: {'Content-Type': 'application/json', Accept: 'application/json'},
    body: JSON.stringify({access_key: bk.dataset.mail, subject, from_name: 'raghavg.me', ...fields})});
  if (!r.ok || !(await r.json()).success) throw new Error('mail');
};
if (bk && bk.dataset.api) {
  const api = bk.dataset.api, $ = id => document.getElementById(id);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London';
  const dayKey = d => d.toLocaleDateString('en-CA', {timeZone: tz});
  const fmtTime = d => d.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit', timeZone: tz});
  const fmtDay = d => d.toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: tz});
  // opening hours in London time, 1 = Monday. Keep the same as HOURS in tools/booking/Code.gs
  const hours = {1: [17, 21], 2: [19, 21], 3: [19, 21], 4: [19, 21], 5: [17, 21], 6: [9, 17]};
  const ldn = new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const isOpen = d => {
    const p = Object.fromEntries(ldn.formatToParts(d).map(x => [x.type, x.value]));
    const h = hours[['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1], t = +p.hour + p.minute / 60;
    return !!h && t >= h[0] && t + 0.5 <= h[1]; // calls are 30 min
  };
  let byDay = {}, months = [], mi = 0, pickedDay = null, pickedSlot = null;
  const show = (el, on) => { el.hidden = !on; };
  const load = async () => {
    const r = await fetch(api + '?action=slots', {cache: 'no-store'});
    const j = await r.json();
    if (!j.ok) throw new Error('slots');
    byDay = {};
    j.slots.map(s => new Date(s)).filter(isOpen).forEach(d => { (byDay[dayKey(d)] = byDay[dayKey(d)] || []).push(d); });
    const keys = Object.keys(byDay).sort();
    months = [...new Set(keys.map(k => k.slice(0, 7)))];
    if (!months.length) months = [dayKey(new Date()).slice(0, 7)];
    mi = Math.min(mi, months.length - 1);
    if (pickedDay && !byDay[pickedDay]) pickedDay = null;
    renderMonth(); renderSlots();
  };
  const renderMonth = () => {
    const [y, m] = months[mi].split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1)), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    $('bk-mlabel').textContent = first.toLocaleDateString('en-GB', {month: 'long', year: 'numeric', timeZone: 'UTC'});
    $('bk-prev').disabled = mi === 0; $('bk-next').disabled = mi >= months.length - 1;
    const lead = (first.getUTCDay() + 6) % 7, cells = [];
    for (let i = 0; i < lead; i++) cells.push('<span></span>');
    for (let d = 1; d <= days; d++) {
      const k = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push(byDay[k] ? `<button type="button" data-day="${k}" aria-pressed="${k === pickedDay}" aria-label="${k}">${d}</button>` : `<span>${d}</span>`);
    }
    $('bk-days').innerHTML = cells.join('');
  };
  const renderSlots = () => {
    const list = pickedDay ? byDay[pickedDay] : null;
    $('bk-dlabel').textContent = list ? fmtDay(list[0]) : (Object.keys(byDay).length ? 'Pick a day' : 'No free times in the next three weeks');
    $('bk-times').innerHTML = list ? list.map(d => `<button type="button" data-t="${d.toISOString()}" aria-pressed="${pickedSlot && pickedSlot.getTime() === d.getTime()}">${fmtTime(d)}</button>`).join('') : '<p>Times show in your time zone.</p>';
  };
  $('bk-prev').addEventListener('click', () => { if (mi > 0) { mi--; renderMonth(); } });
  $('bk-next').addEventListener('click', () => { if (mi < months.length - 1) { mi++; renderMonth(); } });
  $('bk-days').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pickedDay = b.dataset.day; pickedSlot = null; renderMonth(); renderSlots(); bk.querySelector('.bk-slots').scrollIntoView({block: 'nearest', behavior: reduce ? 'auto' : 'smooth'}); });
  $('bk-times').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    pickedSlot = new Date(b.dataset.t); renderSlots();
    $('bk-pick').textContent = `${fmtDay(pickedSlot)}, ${fmtTime(pickedSlot)} (${tz.replace(/_/g, ' ')})`;
    show($('bk-form'), true); $('bk-err').textContent = '';
    $('bk-form').scrollIntoView({block: 'nearest', behavior: reduce ? 'auto' : 'smooth'});
    $('bk-form').elements.name.focus({preventScroll: true});
  });
  $('bk-back').addEventListener('click', () => { pickedSlot = null; show($('bk-form'), false); renderSlots(); });
  $('bk-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, err = $('bk-err'), btn = $('bk-submit');
    const name = f.elements.name.value.trim(), email = f.elements.email.value.trim();
    if (!name) { err.textContent = 'Add your name.'; f.elements.name.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = 'Check your email address.'; f.elements.email.focus(); return; }
    const note = f.elements.note.value.trim();
    if (note.length < 10) { err.textContent = 'Tell me a little bit about the project.'; f.elements.note.focus(); return; }
    err.textContent = ''; btn.disabled = true; btn.textContent = 'Booking…';
    try {
      const r = await fetch(api, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify({start: pickedSlot.toISOString(), name, email, note, website: f.elements.website.value})});
      const j = await r.json();
      if (j.ok) {
        show(bk.querySelector('.bk-grid'), false); show(f, false); show($('bk-done'), true);
        $('bk-done-text').textContent = `${fmtDay(pickedSlot)} at ${fmtTime(pickedSlot)}. The calendar invite with the Google Meet link is on its way to ${email}.`;
        if (j.meet) { $('bk-meet').href = j.meet; show($('bk-meet'), true); }
        if (!f.elements.website.value) { // alert for Raghav, the booking is already in the calendar if this fails
          const when = pickedSlot.toLocaleString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London'});
          sendMail(`New intro call: ${name}, ${when}`, {name, email, replyto: email, 'Call time (London)': when, 'Google Meet': j.meet || 'See the calendar event', 'Project details': note}).catch(() => {});
        }
        return;
      }
      err.textContent = {taken: 'That time just went. Pick another one.', limit: 'You already have a call booked. Check your inbox for the invite.', invalid: 'Check your name and email.', note: 'Tell me a little bit about the project.'}[j.error] || 'Something went wrong. Use the booking page link below.';
      if (j.error === 'taken') { pickedSlot = null; show(f, false); await load(); }
    } catch (x) {
      err.textContent = 'Something went wrong. Use the booking page link below.';
    } finally {
      btn.disabled = false; btn.innerHTML = 'Confirm booking <span class="ar">→</span>';
    }
  });
  $('bk-tz').textContent = tz.replace(/_/g, ' ');
  bk.classList.add('loading');
  load().then(() => { bk.classList.add('live'); show(bk.querySelector('.bk-live'), true); }).catch(() => {}).finally(() => bk.classList.remove('loading'));
}

// contact form: emails contact@raghavg.me. If that fails, offers the message as a ready email
const mf = document.getElementById('msg-form');
if (mf && bk) {
  const $ = id => document.getElementById(id), err = $('msg-err'), btn = $('msg-submit'), el = mf.elements;
  mf.addEventListener('input', () => { $('msg-mail').hidden = true; err.textContent = ''; });
  mf.addEventListener('submit', async e => {
    e.preventDefault();
    const name = el.name.value.trim(), email = el.email.value.trim(), note = el.note.value.trim();
    const bad = (f, t) => { err.textContent = t; f.focus(); };
    if (!name) return bad(el.name, 'Add your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return bad(el.email, 'Check your email address.');
    if (note.length < 10) return bad(el.note, 'Tell me a little bit about the project.');
    err.textContent = ''; $('msg-mail').hidden = true; btn.disabled = true; btn.textContent = 'Sending…';
    try {
      if (!el.website.value) await sendMail('Contact Form - ' + name, {name, email, replyto: email, 'Project details': note}); // bots fill the hidden field
      mf.closest('details').hidden = true; $('msg-done').hidden = false; $('msg-done').focus();
    } catch (x) {
      $('msg-link').href = 'mailto:contact@raghavg.me?subject=' + encodeURIComponent('Contact Form - ' + name) +
        '&body=' + encodeURIComponent(`Name: ${name}\r\nEmail: ${email}\r\n\r\nProject details:\r\n${note}`);
      $('msg-mail').hidden = false;
    } finally {
      btn.disabled = false; btn.innerHTML = 'Send <span class="ar">→</span>';
    }
  });
}
}
