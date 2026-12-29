// Each design owns its canvas and playback clock. Idle comparison panes
// render a single still frame until the visitor interacts with them.
function webbenchArt(root, surfaces) {
  const home = root.querySelector('.wb-home');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  let visible = false, active = !root.closest('[data-variant]');
  let frame, last = 0, time = 0, dark, model = 0, wave = 0;
  const layers = surfaces.map(([canvas, paint, index]) => ({
    canvas, paint, index, ctx: canvas.getContext('2d'),
  }));

  function paintFrame() {
    for (const { ctx, canvas, paint, index } of layers) {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) continue;
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      paint(ctx, w, h, time, index ?? (paint === paintHorizon ? wave : model), dark, pointer);
      ctx.restore();
    }
  }

  function tick(now) {
    if (now - last >= 32) {
      time += Math.min(now - last, 60) / 1000;
      last = now;
      wave += (model - wave) * .1;
      pointer.x += (target.x - pointer.x) * .085;
      pointer.y += (target.y - pointer.y) * .085;
      paintFrame();
    }
    frame = requestAnimationFrame(tick);
  }
  function updateMotion() {
    cancelAnimationFrame(frame);
    if (!reduced.matches && visible && active && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const red = getComputedStyle(root).backgroundColor.match(/[0-9]+/);
    dark = red && Number(red[0]) < 128;
    for (const {canvas, ctx} of layers) {
      const ratio = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    paintFrame();
  }
  function activate() {
    if (!active) {
      active = true;
      updateMotion();
    }
  }
  home.addEventListener('pointermove', event => {
    const rect = home.getBoundingClientRect();
    target.x = 2 * (event.clientX - rect.left) / rect.width - 1;
    target.y = 2 * (event.clientY - rect.top) / rect.height - 1;
    activate();
  });
  home.addEventListener('pointerleave', () => { target.x = target.y = 0; });
  home.addEventListener('focusin', activate);
  home.addEventListener('pointerdown', activate);
  const observer = new ResizeObserver(resize);
  layers.forEach(layer => observer.observe(layer.canvas));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible && root.closest('[data-variant]')) active = false;
    updateMotion();
  }).observe(home);
  document.addEventListener('visibilitychange', updateMotion);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', resize);
  reduced.addEventListener('change', updateMotion);
  return index => {
    model = index;
    if (reduced.matches || !active) wave = model;
    resize();
  };
}

function webbenchLanding(root, models, tests) {
  const find = selector => root.querySelector(selector);
  const design = root.dataset.design;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let updateArt;
  let lastModel = -1;
  let cards = [], position = 0;
  const article = find('article');

  if (design === 'horizon') {
    updateArt = webbenchArt(root, [[find('.landscape'), paintHorizon]]);
  } else if (design === 'gallery') {
    find('h1').textContent = 'Choose a model';
    find('.subtitle').textContent = 'Put a local model to the test in your browser.';
    const layers = models.map((item, index) => {
      const button = document.createElement('button');
      button.dataset.action = 'model';
      button.dataset.value = index;
      button.className = 'model-form';
      button.innerHTML = '<canvas aria-hidden="true"></canvas><span class="caption">' +
        item.name + ' <span>' + item.size + '</span></span>';
      find('.forms').append(button);
      return [button.firstElementChild, paintForm, index];
    });
    updateArt = webbenchArt(root, layers);
  } else if (design === 'notebook') {
    find('h1').textContent = 'Test a local model';
    find('.subtitle').textContent = 'Explore the questions, then watch the model work through them.';
  } else {
    updateArt = webbenchArt(root, [[find('.sculpture'), knotRenderer()]]);
  }

  function populate() {
    const test = cards[position];
    find('.topic').textContent = test.name;
    find('.ordinal').textContent = (position + 1) + ' / ' + cards.length;
    find('.figure').innerHTML = webbenchEvidence({ test }, false);
    find('article h3').textContent = test.question;
    find('article p').textContent = test.context;
    find('.page-turn').hidden = cards.length < 2;
  }

  function turn(direction) {
    if (cards.length < 2) return;
    position = (position + direction + cards.length) % cards.length;
    if (motion) {
      const page = article.cloneNode(true);
      page.setAttribute('aria-hidden', 'true');
      page.removeAttribute('aria-live');
      page.classList.add('outgoing');
      find('.deck').append(page);
      const tilt = -direction * 7;
      page.animate([
        { transform: 'translateX(0) rotate(0)', opacity: 1 },
        { transform: 'translateX(' + (-direction * 22) + '%) rotate(' + tilt + 'deg)', opacity: 0 },
      ], { duration: 280, easing: 'cubic-bezier(.25,.67,.27,1)', fill: 'forwards' }).onfinish = () => page.remove();
      article.animate([
        { transform: 'translateY(8px) scale(.96) rotate(' + (direction * 3) + 'deg)' },
        { transform: 'none' },
      ], { duration: 390, easing: 'cubic-bezier(.18,.8,.17,1)' });
    }
    populate();
  }

  function update(model, ids) {
    updateArt?.(model);
    if (design === 'gallery') {
      find('.forms').querySelectorAll('button').forEach((button, n) => {
        button.setAttribute('aria-pressed', String(n === model));
      });
    }
    if (design === 'notebook') {
      const current = cards[position];
      cards = tests.filter(test => ids.includes(test.id));
      position = Math.max(0, cards.indexOf(current));
      populate();
    }
    if (lastModel >= 0 && lastModel !== model && motion) {
      const target = design === 'knot' ? find('.sculpture') : find('.wb-model-name');
      target.animate([{ opacity: .2, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
        { duration: 360, easing: 'ease-out' });
    }
    lastModel = model;
  }
  return { turn, update };
}
