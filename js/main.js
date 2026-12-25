(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icon = n => `<svg class="i" aria-hidden="true"><use href="assets/img/icons.svg#${n}"/></svg>`;
  const money = n => n.toLocaleString('en-NG', { minimumFractionDigits: 2 });
  const src = p => `assets/img/${p.img}.webp`;

  /* ---------- Products ---------- */
  const all = [];
  for (const [shelf, list] of Object.entries(NOBO)) list.forEach((p, i) => all.push(Object.assign(p, { id: `${shelf}-${i}`, shelf })));
  const find = id => all.find(p => p.id === id);
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
  const favs = new Set(load('nobo-favs', all.filter(p => p.fav).map(p => p.id)));
  const cart = new Map(load('nobo-cart', []).filter(([id]) => find(id)));

  const photo = p => `<img src="${src(p)}" width="${p.w}" height="${p.h}" alt="" loading="lazy" draggable="false"${p.y ? ` style="align-self:start;margin-top:${p.y}px"` : ''}>`;
  const price = p => `<span class="price">${icon('naira')}${money(p.price)}</span>`;
  const cartDot = p => `<button class="dot dot--cart" type="button" data-add="${p.id}" aria-label="Add ${p.name.replace(/"/g, '&quot;')} to cart">${icon('cart')}</button>`;
  const card = p => `<article class="card" data-id="${p.id}">
    ${p.tag ? `<span class="tag${p.tag === 'Best Sellers' ? ' tag--best' : ''}">${p.tag}</span>` : ''}
    <div class="card__pic">${photo(p)}</div>
    <div class="card__txt"><span>${p.cat}</span><b>${p.name}</b></div>
    <div class="card__end">${price(p)}${cartDot(p)}<button class="dot" type="button" data-fav="${p.id}" aria-pressed="${favs.has(p.id)}" aria-label="Save ${p.name.replace(/"/g, '&quot;')}">${icon('heart')}</button></div>
  </article>`;
  const good = p => `<article class="good" data-id="${p.id}">
    <div class="good__pic">${photo(p)}</div><b>${p.name}</b>${price(p)}
    <button class="add" type="button" data-add="${p.id}">Add to Cart ${icon('cart')}</button>
  </article>`;
  const item = p => `<article class="item" data-id="${p.id}"><span class="tag">Top Item</span>
    <div class="card__pic">${photo(p)}</div>
    <div class="card__txt"><span>${p.cat}</span><b>${p.name}</b></div>
    <div class="card__end">${price(p)}${cartDot(p)}</div></article>`;

  /* What each filter shows. Filters not listed here match on the product name. */
  const rules = {
    'Macbooks': p => /macbook/i.test(p.name),
    'Iphones': p => /iphone/i.test(p.name),
    'Smart Phones': p => /iphone|galaxy/i.test(p.name),
    'Jewelry & Watches': p => p.cat === 'Jewelries',
    'Cameras & Drones': p => p.shelf === 'cameras',
    'Sound & Speakers': p => p.cat === 'Sound & Speakers',
    'Dell': p => /dell|alienware/i.test(p.name),
  };

  /* ---------- Rails: drag, arrows, progress ---------- */
  function rail(el, root) {
    const prev = $('[data-prev]', root), next = $('[data-next]', root), bar = $('.pager__bar i', root);
    const update = () => {
      const max = el.scrollWidth - el.clientWidth, x = Math.min(Math.max(el.scrollLeft, 0), max);
      prev.disabled = x < 4; next.disabled = x > max - 4;
      if (bar) {
        const track = bar.parentNode.clientWidth, w = Math.max(track * Math.min(1, el.clientWidth / el.scrollWidth) * .35, 60);
        bar.style.width = (max < 4 ? track : w) + 'px';
        bar.style.transform = `translateX(${max < 4 ? 0 : (track - w) * x / max}px)`;
      }
    };
    const go = d => {
      const kid = el.firstElementChild; if (!kid) return;
      const step = kid.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0);
      el.scrollBy({ left: d * step * Math.max(1, Math.floor(el.clientWidth / step / 2)), behavior: calm ? 'auto' : 'smooth' });
    };
    prev.onclick = () => go(-1); next.onclick = () => go(1);
    el.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);

    let down = null, vx = 0, last = 0, raf;
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; cancelAnimationFrame(raf); down = { x: e.clientX, left: el.scrollLeft }; last = e.clientX; vx = 0; });
    addEventListener('pointermove', e => {
      if (!down) return;
      if (Math.abs(e.clientX - down.x) > 5) el.classList.add('drag');
      if (!el.classList.contains('drag')) return;
      vx = .7 * vx + .3 * (last - e.clientX); last = e.clientX;
      el.scrollLeft = down.left - (e.clientX - down.x);
    });
    const up = () => {
      if (!down) return; down = null;
      if (!el.classList.contains('drag')) return;
      (function glide() { if (Math.abs(vx) < .5 || calm) return el.classList.remove('drag'); el.scrollLeft += vx; vx *= .94; raf = requestAnimationFrame(glide); })();
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return update;
  }

  $$('[data-strip]').forEach(root => {
    const list = NOBO[root.dataset.strip], el = $('.rail', root), chips = $$('.chip', root);
    const update = rail(el, root);
    const show = (label, move) => {
      let set = label === 'All' ? list : list.filter(rules[label] || (p => p.name.toLowerCase().includes(label.toLowerCase())));
      if (!set.length && root.dataset.strip === 'trending') set = all.filter(rules[label] || (() => false));
      else if (label !== 'All' && root.dataset.strip === 'trending' && rules[label]) set = all.filter(rules[label]);
      set = set.filter((p, i) => set.findIndex(q => q.img === p.img) === i || label === 'All');
      el.classList.toggle('two', label === 'All' && root.dataset.strip === 'trending');
      // The design's first row and second row read left to right, so interleave them for a column-first grid
      const half = Math.ceil(set.length / 2);
      const order = el.classList.contains('two') ? set.map((_, i) => set[(i % 2) * half + (i >> 1)]) : set;
      el.innerHTML = order.length ? order.map(card).join('') : `<div class="none"><b>No ${label} items right now</b>New stock lands often, so check back soon.<br><button class="more" type="button" data-reset>Show everything ${icon('right')}</button></div>`;
      el.scrollLeft = 0; update();
      if (move && !calm && window.gsap) gsap.from(el.children, { y: 24, opacity: 0, duration: .6, stagger: .05, ease: 'power3.out', clearProps: 'all' });
    };
    const pick = c => { chips.forEach(x => x.setAttribute('aria-pressed', x === c)); show(c.textContent.trim(), true); };
    chips.forEach(c => c.onclick = () => pick(c));
    el.addEventListener('click', e => e.target.closest('[data-reset]') && pick(chips[0]));
    $('[data-more]', root).onclick = () => { if (chips[0].getAttribute('aria-pressed') !== 'true') pick(chips[0]); el.scrollTo({ left: el.scrollLeft > el.scrollWidth - el.clientWidth - 10 ? 0 : el.scrollWidth, behavior: calm ? 'auto' : 'smooth' }); };
    show('All');
  });
  $$('[data-shelf]').forEach(root => { $('.grid', root).innerHTML = NOBO[root.dataset.shelf].map(good).join(''); });
  {
    const more = ['computers-1', 'cameras-1', 'perfume-1', 'kids-2'].map(find);
    const el = $('.duo__rail'); el.innerHTML = [...NOBO.top, ...more].map(item).join(''); rail(el, $('.duo'))();
  }

  /* ---------- Toast ---------- */
  const toast = $('.toast'); let tt;
  const say = m => { toast.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2600); };
  $$('[data-copy]').forEach(b => b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); say(`${b.dataset.copy} copied. Use it at checkout.`); }
    catch { say(`Your code is ${b.dataset.copy}`); }
  });
  $$('[data-demo]').forEach(b => b.addEventListener('click', () => say(`${b.dataset.demo} is not open in this preview yet.`)));

  /* ---------- Cart ---------- */
  const drawer = $('.cart'), shade = $('.shade'), listEl = $('.cart__list'); let back;
  function paint(bump) {
    let n = 0, sum = 0, html = '';
    for (const [id, q] of cart) {
      const p = find(id); n += q; sum += q * p.price;
      html += `<li><img src="${src(p)}" alt=""><div><b>${p.name}</b><div class="cart__row">${price(p)}<span class="qty"><button type="button" data-q="-1" data-id="${id}" aria-label="One fewer">−</button><span>${q}</span><button type="button" data-q="1" data-id="${id}" aria-label="One more">+</button></span></div></div></li>`;
    }
    listEl.innerHTML = html || '<li class="cart__empty">Your cart is empty. Add something you like and it will wait for you here.</li>';
    $('.cart__foot').hidden = !n;
    $('[data-total]').textContent = '₦' + money(sum);
    const c = $('[data-count]'); c.textContent = n;
    $('.cartbtn').setAttribute('aria-label', `Cart, ${n} item${n === 1 ? '' : 's'}`);
    if (bump && !calm && window.gsap) gsap.fromTo(c, { scale: 2 }, { scale: 1, duration: .7, ease: 'elastic.out(1,.4)' });
    save('nobo-cart', [...cart]);
  }
  paint();
  let lenis;
  const veil = on => { if (on) { shade.hidden = false; void shade.offsetWidth; shade.classList.add('on'); lenis?.stop(); } else { shade.classList.remove('on'); setTimeout(() => shade.classList.contains('on') || (shade.hidden = true), 400); lenis?.start(); } };
  const openCart = on => {
    drawer.classList.toggle('on', on); drawer.inert = !on; drawer.setAttribute('aria-hidden', !on); veil(on);
    if (on) { back = document.activeElement; $('[data-cart-close]').focus({ preventScroll: true }); } else back?.focus({ preventScroll: true });
  };
  const burger = $('.burger');
  const menu = on => { document.body.classList.toggle('burger-open', on); burger.setAttribute('aria-expanded', on); veil(on); };
  burger.onclick = () => menu(true);
  $('[data-cart-open]').onclick = () => openCart(true);
  $('[data-cart-close]').onclick = () => openCart(false);
  shade.onclick = () => { if (drawer.classList.contains('on')) openCart(false); else menu(false); };

  function fly(btn, id) {
    const img = $('img', btn.closest('[data-id]')); if (!img || calm || !window.gsap) return paint(true);
    const a = img.getBoundingClientRect(), b = $('.cartbtn').getBoundingClientRect(), g = img.cloneNode();
    g.className = 'fly'; g.removeAttribute('loading');
    Object.assign(g.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    document.body.append(g);
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    gsap.timeline({ onComplete() { g.remove(); paint(true); } })
      .to(g, { x: dx, duration: .8, ease: 'power2.in' }, 0)
      .to(g, { y: dy, duration: .8, ease: 'back.in(1.1)' }, 0)
      .to(g, { scale: .12, rotation: 25, duration: .8, ease: 'power2.in' }, 0)
      .to(g, { opacity: 0, duration: .15 }, .68);
  }
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]'), fav = e.target.closest('[data-fav]'), q = e.target.closest('[data-q]');
    if (add) { const id = add.dataset.add; cart.set(id, (cart.get(id) || 0) + 1); fly(add, id); say(`${find(id).name} added to cart`); }
    if (fav) {
      const id = fav.dataset.fav, on = !favs.has(id); on ? favs.add(id) : favs.delete(id);
      fav.setAttribute('aria-pressed', on); save('nobo-favs', [...favs]);
      if (!calm && window.gsap) gsap.fromTo($('.i', fav), { scale: .3 }, { scale: 1, duration: .8, ease: 'elastic.out(1.1,.4)' });
    }
    if (q) {
      const id = q.dataset.id, n = cart.get(id) + +q.dataset.q, d = q.dataset.q;
      n > 0 ? cart.set(id, n) : cart.delete(id); paint(true);
      ($(`[data-q="${d}"][data-id="${id}"]`, listEl) || $('[data-cart-close]')).focus();
    }
  });

  /* ---------- Menus ---------- */
  $('#cats').innerHTML = $$('.cat').map(c => `<li><a href="${c.getAttribute('href')}">${c.lastElementChild.innerHTML.replace('<br>', ' ')}</a></li>`).join('');
  const drops = $$('.drop > button');
  const drop = (b, on) => { b.setAttribute('aria-expanded', on); b.nextElementSibling.hidden = !on; };
  drops.forEach(b => b.onclick = () => { const on = b.getAttribute('aria-expanded') !== 'true'; drops.forEach(x => drop(x, x === b && on)); });
  document.addEventListener('click', e => { if (!e.target.closest('.drop')) drops.forEach(b => drop(b, false)); });
  $('[data-allcats]').onclick = e => { e.stopPropagation(); if (innerWidth <= 760) return menu(true); $('.nav').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); drops.forEach(b => drop(b, b.getAttribute('aria-controls') === 'cats')); };

  /* ---------- Search ---------- */
  const form = $('.search'), input = $('input[type=search]', form), res = $('.results'); let sel = -1;
  const close = () => { res.hidden = true; input.setAttribute('aria-expanded', false); sel = -1; };
  const search = () => {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return close();
    const seen = new Set();
    const hits = all.filter(p => words.every(w => `${p.name} ${p.cat}`.toLowerCase().includes(w)) && !seen.has(p.name + p.img) && seen.add(p.name + p.img)).slice(0, 7);
    res.innerHTML = hits.length ? hits.map(p => `<button type="button" data-go="${p.id}"><img src="${src(p)}" alt=""><span>${p.name}<small>${p.cat}</small></span>${price(p)}</button>`).join('') : '<p>No match. Try “iPhone”, “Canon” or “perfume”.</p>';
    res.hidden = false; input.setAttribute('aria-expanded', true); sel = -1;
  };
  const goTo = id => {
    close(); input.blur();
    const p = find(id), root = document.getElementById(p.shelf === 'top' ? 'delivered' : p.shelf);
    if (root.dataset.strip) { const first = $('.chip', root); if (first.getAttribute('aria-pressed') !== 'true') first.click(); }
    const el = $(`[data-id="${id}"]`, root), box = el.parentNode;
    if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.offsetWidth / 2 });
    const y = el.getBoundingClientRect().top + scrollY - innerHeight / 2 + el.offsetHeight / 2;
    lenis ? lenis.scrollTo(y) : scrollTo({ top: y });
    if (!calm && window.gsap) gsap.fromTo(el, { boxShadow: '0 0 0 3px #11d670', borderRadius: 24 }, { boxShadow: '0 0 0 3px rgba(17,214,112,0)', duration: 1.4, delay: 1.1, clearProps: 'all' });
  };
  input.addEventListener('input', search); input.addEventListener('focus', search);
  input.addEventListener('keydown', e => {
    const b = $$('button', res);
    if (e.key === 'Escape') return close();
    if (!['ArrowDown', 'ArrowUp'].includes(e.key) || !b.length) return;
    e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length;
    b.forEach((x, i) => x.classList.toggle('on', i === sel)); b[sel].scrollIntoView({ block: 'nearest' });
  });
  form.onsubmit = e => { e.preventDefault(); const b = $$('button', res); if (!input.value.trim()) return input.focus(); if (res.hidden) search(); (b[sel] || $('button', res))?.click(); };
  res.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) goTo(b.dataset.go); });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) close(); });
  $('input[type=file]', form).onchange = e => { if (e.target.files.length) say('Photo search is not open in this preview yet.'); e.target.value = ''; };
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    drops.forEach(b => drop(b, false));
    if (drawer.classList.contains('on')) openCart(false);
    if (document.body.classList.contains('burger-open')) menu(false);
  });

  /* ---------- Email ---------- */
  $('.foot__form').onsubmit = e => {
    e.preventDefault(); const i = $('input', e.target), m = $('.foot__msg');
    if (!i.value.trim() || !i.checkValidity()) { m.textContent = 'Enter an email address like name@example.com.'; i.focus(); return; }
    m.textContent = 'Thanks. Sign-up is not connected in this preview, so nothing was saved.'; i.value = '';
  };

  /* ---------- Scroll ---------- */
  const top = $('.top');
  const stuck = () => document.body.classList.toggle('stuck', top.getBoundingClientRect().top <= (innerWidth > 760 ? -13 : 0) && scrollY > 20);
  addEventListener('scroll', stuck, { passive: true }); stuck();

  if (!calm && window.Lenis) {
    lenis = new Lenis({ lerp: .11, prevent: n => n.closest?.('.cart, .results, .nav') });
    if (window.gsap) { gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const t = $(a.getAttribute('href')); if (!t) return;
    e.preventDefault(); if (document.body.classList.contains('burger-open')) menu(false); drops.forEach(b => drop(b, false));
    const y = t.id === 'top' ? 0 : t.getBoundingClientRect().top + scrollY - (innerWidth > 760 ? 100 : 140);
    lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y });
  });

  /* ---------- Motion ---------- */
  if (calm || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (lenis) lenis.on('scroll', ScrollTrigger.update);
  const wide = innerWidth > 760, out = 'expo.out';

  gsap.timeline({ defaults: { ease: out, duration: 1.3 } })
    .from('.hero__img img', { scale: 1.12, transformOrigin: '70% 60%', duration: 2 }, 0)
    .from('.hero h1 span', { yPercent: 60, opacity: 0, stagger: .1 }, .1)
    .from('.hero__copy p', { y: 20, opacity: 0 }, .35)
    .from('.hero__main .btn', { y: 30, opacity: 0, clearProps: 'all' }, .45)
    .from('.shard', { xPercent: -60, yPercent: 20, duration: 1.6 }, .1)
    .from('.hero__side > p, .hero__side h2, .hero__side .btn', { y: 22, opacity: 0, stagger: .07, clearProps: 'all' }, .3)
    .from('.hero__phone', { y: 260, rotation: 10, duration: 1.7 }, .35)
    .from('.perks li', { y: 18, opacity: 0, stagger: .08 }, .6);

  gsap.to('.hero__img', { y: 50, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  if (wide && matchMedia('(hover: hover)').matches) {
    const side = $('.hero__side'), x = gsap.quickTo('.hero__phone', 'xPercent', { duration: .9, ease: 'power3' }), r = gsap.quickTo('.shard', 'x', { duration: 1.2, ease: 'power3' });
    side.addEventListener('pointermove', e => { const b = side.getBoundingClientRect(), k = (e.clientX - b.left) / b.width - .5; x(k * 7); r(k * -26); });
    side.addEventListener('pointerleave', () => { x(0); r(0); });
    $$('.tickets, .banner__art').forEach(el => {
      const parts = [...el.children].map((c, i) => gsap.quickTo(c, 'x', { duration: .8 + i * .15, ease: 'power3' }));
      const box = el.closest('.promo, .banner');
      box.addEventListener('pointermove', e => { const k = e.clientX / innerWidth - .5; parts.forEach((q, i) => q(k * (14 + i * 12))); });
      box.addEventListener('pointerleave', () => parts.forEach(q => q(0)));
    });
  }

  const on = (trigger, start = 'top 82%') => ({ trigger, start, once: true });
  gsap.from('.cat__pic', { scale: .5, opacity: 0, duration: 1.1, stagger: .06, ease: 'back.out(1.6)', clearProps: 'all', scrollTrigger: on('.cats__row', 'top 88%') });
  gsap.from('.cat > span:last-child', { y: 12, opacity: 0, duration: .8, stagger: .06, delay: .2, clearProps: 'all', scrollTrigger: on('.cats__row', 'top 88%') });
  $$('.head h2, .proof > h2').forEach(h => gsap.from(h, { y: 26, opacity: 0, duration: 1, ease: out, scrollTrigger: on(h, 'top 90%') }));
  $$('.strip').forEach(s => {
    gsap.from($$('.chip', s), { x: 30, opacity: 0, duration: .9, stagger: .04, ease: out, clearProps: 'all', scrollTrigger: on($('.chips', s), 'top 90%') });
    gsap.from($$('.card', s), { y: 60, opacity: 0, duration: 1.1, stagger: .05, ease: out, clearProps: 'all', scrollTrigger: on($('.rail', s)) });
  });
  $$('.shelf').forEach(s => {
    const b = $('.banner', s);
    gsap.timeline({ scrollTrigger: on(b), defaults: { ease: out, duration: 1.3 } })
      .from($('.bolt', b), { x: 260, y: -120, duration: 1.5 }, 0)
      .from($$('.banner__copy > *', b), { y: 26, opacity: 0, stagger: .08, clearProps: 'all' }, .1)
      .from($$('.banner__art img', b), { y: 260, stagger: .1, duration: 1.5 }, .15);
    gsap.from($$('.good', s), { y: 50, opacity: 0, duration: 1.1, stagger: .07, ease: out, clearProps: 'all', scrollTrigger: on($('.grid', s), 'top 85%') });
  });

  gsap.timeline({ scrollTrigger: on('.promo'), defaults: { ease: out, duration: 1.3 } })
    .from('.promo .bolt', { x: 260, y: -120, duration: 1.5 }, 0)
    .from('.promo__copy > *', { y: 26, opacity: 0, stagger: .08, clearProps: 'all' }, .1)
    .from('.tk--1 > div', { x: 260, y: 160, rotation: 20, opacity: 0 }, .15)
    .from('.tk--2 > div', { x: 60, y: 200, rotation: -14, opacity: 0 }, .25)
    .from('.tk--3 > div', { x: -120, y: 200, rotation: 24, opacity: 0 }, .35);

  gsap.from('.feat', { y: 70, opacity: 0, duration: 1.2, stagger: .09, ease: out, clearProps: 'all', scrollTrigger: on('.feats') });
  gsap.from('.feat > img', { translate: '0 90px', duration: 1.5, stagger: .09, delay: .15, ease: out, clearProps: 'translate', scrollTrigger: on('.feats') });

  gsap.fromTo('.deliver__pic img', { y: -50 }, { y: 0, ease: 'none', scrollTrigger: { trigger: '.deliver', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.deliver__body > *', { y: 34, opacity: 0, duration: 1.2, stagger: .1, ease: out, clearProps: 'all', scrollTrigger: on('.deliver', 'top 70%') });

  $$('.proof__a, .proof__b').forEach(row => {
    gsap.from([...row.children], { y: 60, opacity: 0, duration: 1.2, stagger: .09, ease: out, clearProps: 'all', scrollTrigger: on(row) });
    gsap.from($$('.say__q', row), { scale: 0, transformOrigin: '0 60%', duration: 1, stagger: .15, delay: .35, ease: 'back.out(2.4)', scrollTrigger: on(row) });
  });

  gsap.timeline({ scrollTrigger: on('.join'), defaults: { ease: 'back.out(1.5)', duration: 1.1 } })
    .from('.jp--1', { x: 85, y: -10, rotation: 20, opacity: 0, clearProps: 'all' }, 0)
    .from('.jp--2', { y: 40, scale: .8, opacity: 0, clearProps: 'all' }, .05)
    .from('.jp--3', { x: -80, y: -10, rotation: -20, opacity: 0, clearProps: 'all' }, 0)
    .from('.join > h2, .join > p', { y: 24, opacity: 0, stagger: .08, ease: out }, .25)
    .from('.join__soc a', { scale: 0, stagger: .07, clearProps: 'all' }, .4);
  gsap.from('.foot', { y: 60, duration: 1.2, ease: out, scrollTrigger: { trigger: '.foot', start: 'top bottom', once: true } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
