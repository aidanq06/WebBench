function hasDarkPaper(root) {
  const red = getComputedStyle(root).backgroundColor.match(/[0-9]+/);
  return red && Number(red[0]) < 128;
}

// Each design owns its canvas and playback clock. Idle comparison panes
// render a single still frame until the visitor interacts with them.
function webbenchArt(root, surfaces) {
  const home = root.querySelector('.wb-home');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const target = { x: 0, y: 0 };
  let visible = false, active = !root.closest('[data-variant]');
  let frame, last = 0, dark, model = 0;
  const layers = surfaces.map(([canvas, paint, index]) => ({
    canvas, paint, index, ctx: canvas.getContext('2d'),
    time: 0, speed: 0, pointer: { x: 0, y: 0 },
  }));

  function paintFrame(delta = 0) {
    for (const layer of layers) {
      const { ctx, canvas, paint, index, pointer } = layer;
      const engaged = index == null || canvas.parentElement.matches(':hover, :focus-within');
      const speed = engaged ? 1 : model === index ? .55 : 0;
      layer.speed += (speed - layer.speed) * .16;
      if (delta && !speed && layer.speed < .01) continue;
      layer.time += delta * layer.speed;
      pointer.x += ((engaged ? target.x : 0) - pointer.x) * .09;
      pointer.y += ((engaged ? target.y : 0) - pointer.y) * .09;
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) continue;
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      paint(ctx, w, h, layer.time, index ?? model, dark, pointer);
      ctx.restore();
    }
  }

  function tick(now) {
    if (now - last >= 32) {
      paintFrame(Math.min(now - last, 60) / 1000);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function updateMotion() {
    cancelAnimationFrame(frame);
    if (!reduced.matches && visible && active && !document.hidden && !home.parentElement.inert) {
      frame = requestAnimationFrame(tick);
    }
  }
  function resize() {
    dark = hasDarkPaper(root);
    for (const {canvas, ctx} of layers) {
      const ratio = Math.min(2, devicePixelRatio || 1);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = width;
        canvas.height = height;
      }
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
    const rect = (event.target.closest('.model-form') || home).getBoundingClientRect();
    target.x = 2 * (event.clientX - rect.left) / rect.width - 1;
    target.y = 2 * (event.clientY - rect.top) / rect.height - 1;
    activate();
  });
  home.addEventListener('pointerleave', () => { target.x = target.y = 0; });
  home.addEventListener('focusin', activate);
  home.addEventListener('pointerdown', activate);
  const observer = new ResizeObserver(resize);
  layers.forEach(layer => observer.observe(layer.canvas));
  new MutationObserver(updateMotion).observe(home.parentElement, { attributes: true, attributeFilter: ['inert'] });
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
  const paintModel = design === 'knot' ? knotRenderer() : paintForm;

  if (design === 'gallery') {
    find('h1').textContent = 'Choose a model';
    find('.subtitle').textContent = 'Watch it solve problems in your browser.';
    const layers = models.map((item, index) => {
      const label = document.createElement('label');
      label.className = 'model-form cursor-interaction';
      label.innerHTML = '<input type="radio" class="cursor-interaction" name="' + root.id + '-model" value="' + index + '">' +
        '<canvas aria-hidden="true"></canvas><span class="caption">' +
        webbenchMark(item.provider) + item.name + ' <span>' + item.size + '</span></span>';
      find('.forms').append(label);
      return [label.querySelector('canvas'), paintForm, index];
    });
    updateArt = webbenchArt(root, layers);
  } else if (design === 'notebook') {
    find('h1').textContent = 'Test a local model';
    find('.subtitle').textContent = 'Explore the questions, then watch the model work through them.';
  } else {
    updateArt = webbenchArt(root, [[find('.sculpture'), paintModel]]);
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
      find('.forms').querySelectorAll('input').forEach((input, n) => {
        input.checked = n === model;
      });
    }
    if (design === 'notebook') {
      const current = cards[position];
      cards = tests.filter(test => ids.includes(test.id));
      position = Math.max(0, cards.indexOf(current));
      populate();
    }
    if (design !== 'gallery' && lastModel >= 0 && lastModel !== model && motion) {
      const target = design === 'knot' ? find('.sculpture') : find('.wb-model-name');
      target.animate([{ opacity: .2, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
        { duration: 360, easing: 'ease-out' });
    }
    lastModel = model;
  }
  function thumbnail(canvas, model) {
    // Redraw from the same parametric form so the model stays recognizable
    // after the gallery leaves the screen, even on high-density displays.
    const size = 144;
    canvas.width = canvas.height = size;
    paintModel(canvas.getContext('2d'), size, size, 0, model, hasDarkPaper(root), { x: 0, y: 0 });
  }
  return { turn, update, thumbnail };
}
