// Every study keeps the same model, test picker and run controls. Only the
// composition of the start screen and its direct manipulation change.
const webbenchStudies = {
  folio:    { title: 40, setup: setupFolio },
  orbit:    { title: 68, setup: setupOrbit },
  sentence: { title: 56, setup: setupSentence },
  proof:    { title: 38, setup: setupProof },
  tide:     { title: 64, setup: setupTide },
  index:    { title: 32, setup: setupIndex },
  dial:     { title: 72, setup: setupDial },
  reel:     { title: 31, setup: setupReel },
};

const providerNames = { meta: 'Meta', qwen: 'Qwen', google: 'Google' };

function webbenchStudy(root, models, tests, groups, choose, selectTests) {
  const study = webbenchStudies[root.dataset.design];
  root.style.setProperty('--hero', study.title + 'px');
  const find = selector => root.querySelector(selector);
  const home = find('.wb-home');
  const heading = find('h1');
  const launch = find('.launch');
  const modelButton = find('[data-action="models"]');
  const testButton = find('[data-action="tests"]');
  const disclosure = find('.disclosure');
  disclosure.textContent = 'Simulated preview · No download required';
  const stage = document.createElement('div');
  stage.className = 'stage';
  home.classList.add('study');
  home.replaceChildren(heading, stage, launch, disclosure);
  const render = study.setup({ root, home, heading, stage, launch, modelButton, testButton, disclosure,
    models, tests, groups, choose, selectTests, find });
  let last = -1;
  return {
    update(model, ids) {
      render(model, ids, last >= 0 && last !== model);
      last = model;
    },
  };
}

function studyTransition(element, dx = 0, dy = 6) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  element.animate([
    { opacity: .16, transform: 'translate(' + dx + 'px,' + dy + 'px)' },
    { opacity: 1, transform: 'none' },
  ], { duration: 380, easing: 'cubic-bezier(.15,.78,.18,1)' });
}

function studyArrows(subject) {
  const arrow = (label, glyph) => '<button class="round" aria-label="' + label + ' ' +
    subject + '" data-icon="' + glyph + '"></button>';
  return arrow('Previous', 'back') + arrow('Next', 'right');
}

function setupFolio({ root, heading, stage, models, choose, find }) {
  heading.textContent = 'Choose a model';
  const families = ['meta', 'qwen', 'google'].map(provider => models.findIndex(item => item.provider === provider));
  const remembered = families.slice();
  const prints = families.map((n, i) => {
    const button = document.createElement('button');
    button.className = 'print model-form';
    button.innerHTML = '<canvas aria-hidden="true"></canvas><span>' +
      webbenchMark(models[n].provider) + models[n].name + '<i data-icon="check"></i></span>';
    button.addEventListener('click', () => choose(remembered[i]));
    stage.append(button);
    return button;
  });
  const paint = webbenchArt(root, prints.map((print, i) => [print.querySelector('canvas'), paintPrint, families[i]]));
  return model => {
    const family = models[model].provider;
    const index = families.findIndex(n => models[n].provider === family);
    remembered[index] = model;
    prints.forEach((print, i) => print.setAttribute('aria-pressed', i === index));
    paint(families[index]);
    find('.wb-model-name').textContent = models[model].size + ' parameters';
  };
}

function setupOrbit({ root, home, stage, launch, heading, modelButton, disclosure, models, choose, find }) {
  stage.innerHTML = '<canvas aria-hidden="true"></canvas>';
  const panel = document.createElement('div');
  panel.className = 'orbit-panel';
  const turn = document.createElement('div');
  turn.className = 'orbit-turn';
  turn.innerHTML = studyArrows('model') + '<span aria-live="polite"></span>';
  panel.append(modelButton, heading, turn, launch, disclosure);
  home.prepend(panel);
  heading.setAttribute('aria-live', 'polite');
  let current = 0, direction = 1;
  const canvas = find('.stage canvas');
  const draw = webbenchArt(root, [[canvas, paintOrbit]]);
  function step(delta) {
    direction = delta;
    choose((current + delta + models.length) % models.length);
  }
  turn.querySelectorAll('button').forEach((button, i) => button.onclick = () => step(i ? 1 : -1));
  let start;
  canvas.addEventListener('pointerdown', e => {
    start = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup', e => {
    if (Math.abs(e.clientX - start) >= 36) step(e.clientX < start ? 1 : -1);
  });
  return (model, ids, changed) => {
    current = model;
    const { name, size, provider } = models[model];
    find('.wb-model-name').textContent = providerNames[provider];
    heading.innerHTML = name + '<span>' + size + ' parameters</span>';
    turn.querySelector('span').textContent = (current + 1) + ' / ' + models.length;
    draw(model);
    if (changed) {
      studyTransition(canvas, 26 * direction, 0);
      studyTransition(heading, 0, 6 * direction);
    }
  };
}

function setupSentence({ heading, stage, modelButton, testButton }) {
  const line = document.createElement('span');
  line.append('with ', modelButton);
  heading.replaceChildren('Run ', testButton, line);
  stage.innerHTML = '<svg viewBox="0 0 124 68" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round">' +
    '<path d="M6 56C35 58 44 -12 27 18C8 56 81 48 74 11C70 -11 22 71 63 57C86 49 103 14 88 17C74 19 66 58 116 33" stroke-width="2.1"/>' +
    '<path d="M108 32L118 32L113 41" stroke-width="2.3"/></svg>';
  return (model, ids, changed) => {
    if (changed) studyTransition(modelButton);
    const name = testButton.querySelector('.wb-test-count');
    name.textContent = name.textContent.toLowerCase();
  };
}

function setupProof({ heading, stage, groups, tests, selectTests }) {
  heading.textContent = 'What should we test?';
  const buttons = groups.map((group, i) => {
    const subset = tests.filter(item => item.group === group).map(item => item.id);
    const button = document.createElement('button');
    button.innerHTML = studySketch(i) + '<span>' + group + '</span><small></small>';
    button.addEventListener('click', () => {
      const ids = selection.filter(id => !subset.includes(id));
      if (!subset.every(id => selection.includes(id))) ids.push(...subset);
      selectTests(ids);
    });
    stage.append(button);
    return { button, subset };
  });
  let selection;
  return (model, ids) => {
    selection = ids;
    for (const { button, subset } of buttons) {
      const count = subset.filter(id => ids.includes(id)).length;
      button.setAttribute('aria-pressed', count === subset.length ? 'true' : count ? 'mixed' : 'false');
      button.disabled = count === ids.length && count === subset.length;
      button.querySelector('small').textContent = count + ' of ' + subset.length;
    }
  };
}

function setupTide({ root, stage, heading }) {
  heading.innerHTML = 'Benchmark<br>local AI';
  stage.innerHTML = '<canvas aria-hidden="true"></canvas>';
  const draw = webbenchArt(root, [[stage.firstElementChild, paintTide]]);
  return model => draw(model);
}

function setupIndex({ stage, heading, models, choose, find }) {
  heading.textContent = 'Model index';
  stage.innerHTML = '<label><span data-icon="search"></span><input type="search" placeholder="Find a model" aria-label="Find a model"></label>' +
    '<div class="catalog"></div><p role="status" hidden>No matching models</p>';
  const list = find('.catalog');
  const input = find('input[type="search"]');
  const run = find('[data-action="start"]');
  const entries = models.map(({ name, provider, size }, n) => {
    const button = document.createElement('button');
    button.innerHTML = webbenchMark(provider) + name + '<span>' + size + '</span><i data-icon="check"></i>';
    button.onclick = () => {
      choose(n);
      input.value = '';
      filter();
    };
    list.append(button);
    return { button, text: (providerNames[provider] + name + size).toLowerCase().replaceAll(' ', '') };
  });
  const empty = find('.stage p');
  function filter() {
    const query = input.value.toLowerCase().replaceAll(' ', '');
    for (const { button, text } of entries) button.hidden = !text.includes(query);
    empty.hidden = entries.some(entry => !entry.button.hidden);
    run.disabled = !entries.some(entry => !entry.button.hidden && entry.button.getAttribute('aria-pressed') === 'true');
  }
  input.addEventListener('input', filter);
  input.addEventListener('keydown', event => {
    const first = entries.find(entry => !entry.button.hidden)?.button;
    if (event.key === 'ArrowDown') { event.preventDefault(); first?.focus(); }
    if (event.key === 'Enter') { first?.click(); first?.focus(); }
  });
  return model => {
    entries.forEach(({ button }, i) => button.setAttribute('aria-pressed', i === model));
    filter();
  };
}

function setupDial({ heading, stage, models, choose, find, modelButton }) {
  const sizes = [...new Set(models.map(item => item.size))].sort((a, b) => parseFloat(a) - parseFloat(b));
  const scale = document.createElement('div');
  scale.className = 'scale';
  scale.innerHTML = '<div class="ruler" aria-hidden="true"></div><div class="stops"></div>' +
    '<input type="range" min="0" max="' + (sizes.length-1) + '" step="1" aria-label="Model size" class="cursor-interaction">';
  stage.append(scale);
  const dial = scale.querySelector('input');
  for (let i = 0; i <= 60; i++) {
    const tick = document.createElement('i');
    scale.firstElementChild.append(tick);
  }
  const remembered = new Map();
  function move(i) {
    const size = sizes[i];
    choose(remembered.get(size) ?? models.findIndex(item => item.size === size));
  }
  dial.oninput = () => move(Number(dial.value));
  const stops = sizes.map((size, i) => {
    const stop = document.createElement('button');
    stop.textContent = size;
    stop.onclick = () => move(i);
    find('.stops').append(stop);
    return stop;
  });
  stage.prepend(heading);
  stage.append(modelButton);
  return (model, ids, changed) => {
    const { size } = models[model];
    remembered.set(size, model);
    const i = sizes.indexOf(size);
    heading.innerHTML = size + '<span>parameters</span>';
    if (changed) studyTransition(heading);
    dial.value = i;
    dial.setAttribute('aria-valuetext', size + ' parameters');
    scale.style.setProperty('--position', i / (sizes.length - 1));
    stops.forEach((stop, n) => stop.setAttribute('aria-pressed', n === i));
    find('.wb-model-name').textContent = models[model].name;
  };
}

function setupReel({ stage, heading, tests, find, selectTests }) {
  stage.innerHTML = '<div class="reel-front"><div class="reel-diagram" aria-hidden="true"></div>' +
    '<div class="reel-description" aria-live="polite"><span></span><p></p></div></div>' +
    '<div class="reel-track">' + studyArrows('question') + '<div class="frames"></div></div>' +
    '<button class="single-test"></button>';
  const description = find('.reel-description');
  description.querySelector('span').after(heading);
  let current = tests[0], selected = tests;
  const frames = tests.map((test, n) => {
    const button = document.createElement('button');
    button.setAttribute('aria-label', 'Preview ' + test.name);
    button.textContent = String(n + 1).padStart(2, '0');
    button.onclick = () => present(test, true);
    find('.frames').append(button);
    return button;
  });
  const single = find('.single-test');
  single.onclick = () => selectTests(selected.length === 1 ? tests.map(test => test.id) : [current.id]);
  function present(test, animate) {
    current = test;
    description.querySelector('span').textContent = test.name;
    heading.textContent = test.question;
    description.querySelector('p').textContent = test.context;
    find('.reel-diagram').innerHTML = webbenchEvidence({ test }, false);
    frames.forEach((button, i) => {
      button.hidden = !selected.includes(tests[i]);
      button.setAttribute('aria-pressed', tests[i] === current);
    });
    find('.reel-track').hidden = selected.length < 2;
    find('.frames').style.setProperty('--frame-count', selected.length);
    single.textContent = selected.length === 1 ? 'Restore all 12 tests' : 'Use only this test';
    if (animate) studyTransition(find('.reel-front'));
  }
  find('.reel-track').querySelectorAll('.round').forEach((button, i) => {
    button.onclick = () => present(selected[(selected.indexOf(current) + (i ? 1 : -1) + selected.length) % selected.length], true);
  });
  return (model, ids) => {
    selected = tests.filter(test => ids.includes(test.id));
    present(selected.includes(current) ? current : selected[0], false);
  };
}
