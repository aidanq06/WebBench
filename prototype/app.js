const previewSetups = { ...window.openai?.widgetState?.privateContent?.designs };

function mountWebbench(root) {
  const find = selector => root.querySelector(selector);
  const action = name => find('[data-action="' + name + '"]');
  find('.wb-inference').id = root.id + '-inference';
  action('trace').setAttribute('aria-controls', find('.wb-inference').id);
  find('.wb-dialog-title').id = root.id + '-dialog-title';
  find('.sheet').setAttribute('aria-labelledby', find('.wb-dialog-title').id);
  const tests = webbenchCases();
  const all = tests.map(test => test.id);
  const { models, groups, createRun } = webbenchDemo(tests);
  const layout = root.dataset.design;
  const study = webbenchStudies[layout];
  const landing = study
    ? webbenchStudy(root, models, tests, groups, n => commands.model(n), selectTests)
    : webbenchLanding(root, models, tests);
  const modelName = index => models[index].name + ' ' + models[index].size;
  const countLabel = n => n + (n === 1 ? ' test' : ' tests');
  const glyphs = {
    search: 'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14m5 12 6 6',
    info: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18Zm0 8v5m0-9v.5',
    tune: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    down: 'm6 9 6 6 6-6',
    right: 'M4 12h16m-7-7 7 7-7 7',
    back: 'M20 12H4m7 7-7-7 7-7',
    history: 'M3 11a9 9 0 1 1 2.5 7M3 4v7h7m2-4v5l3 2',
    refresh: 'M3 11a9 9 0 1 1 2.5 7M3 4v7h7',
    theme: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18Z',
    flask: 'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3m-6 12h8',
    close: 'm6 6 12 12M6 18 18 6',
    check: 'm5 12 4 4L19 6',
    pass: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18Zm-4 9 3 3 5-6',
    fail: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18Zm-3 6 6 6m-6 0 6-6',
    spark: 'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
    pause: 'M8 5v14m8-14v14',
    play: 'M6 4v16l13-8Z',
    open: 'm9 6 6 6-6 6',
  };
  function icon(name) {
    const half = name === 'theme' ? '<path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z"/>' : '';
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + glyphs[name] + '"/>' + half + '</svg>';
  }
  root.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });

  let model = 0;
  let selected = all.slice();
  let history = [];
  let theme = '';
  let page = 'home';
  let run, index, elapsed, graded, interval, returnFocus;
  let reviewing = false;
  let paused = false;
  const shade = find('.wb-shade');
  const body = find('.wb-dialog-body');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function updateThumbnail() {
    if (page === 'home') return;
    const byline = find('.wb-' + page + ' .byline');
    if (study) byline.firstElementChild.outerHTML = webbenchMark(models[run.modelIndex].provider);
    else landing.thumbnail(byline.firstElementChild, run.modelIndex);
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateThumbnail);

  function updateSetup() {
    find('.wb-model-mark').innerHTML = webbenchMark(models[model].provider);
    find('.wb-model-name').textContent = modelName(model);
    find('.wb-test-count').textContent = (selected.length === all.length ? 'All ' : '') + countLabel(selected.length);
    action('models').setAttribute('aria-label', 'Choose model, ' + modelName(model));
    action('tests').setAttribute('aria-label', 'Choose benchmarks, ' + countLabel(selected.length) + ' selected');
    root.style.colorScheme = theme;
    landing.update(model, selected);
    updateThumbnail();
  }

  function save() {
    previewSetups[layout] = { model, selected, history, theme };
    window.openai?.setWidgetState?.({
      modelContent: { model: modelName(model), benchmarks: selected, design: layout },
      privateContent: { designs: previewSetups },
    })?.catch(() => {});
  }

  function validSetup(item) {
    return Number.isInteger(item?.model) && models[item.model] &&
      Array.isArray(item.selected) && item.selected.length && item.selected.every(id => all.includes(id));
  }

  function restore(state) {
    const data = state?.privateContent?.designs?.[layout];
    if (validSetup(data)) {
      model = data.model;
      selected = Array.from(new Set(data.selected));
      history = Array.isArray(data.history) ? data.history.filter(validSetup).slice(0, 5) : [];
      theme = ['light', 'dark'].includes(data.theme) ? data.theme : '';
    }
    if (data) previewSetups[layout] = data;
    updateSetup();
  }

  function show(name) {
    clearInterval(interval);
    const previous = page;
    page = name;
    for (const id of ['home', 'run', 'results']) find('.wb-' + id).hidden = id !== name;
    if (name === 'home') updateSetup();
    else if (name !== previous) updateThumbnail();
    if (name !== previous && !reduceMotion.matches) {
      find('.wb-' + name).animate([
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'none' },
      ], { duration: 320, easing: 'cubic-bezier(.15,.72,.17,1)' });
    }
  }

  function closeSheet() {
    if (shade.hidden) return;
    shade.hidden = true;
    find('.wb-shell').inert = false;
    returnFocus?.focus({ preventScroll: true });
  }

  function sheet(title, html, wide = false) {
    returnFocus = document.activeElement;
    find('.wb-dialog-title').textContent = title;
    find('.sheet').classList.toggle('wide', wide);
    body.innerHTML = html;
    shade.hidden = false;
    find('.wb-shell').inert = true;
    action('close').focus({ preventScroll: true });
  }

  function option(event, n, name, aside, checked = false) {
    return '<button class="option cursor-interaction" data-action="' + event + '" data-value="' + n + '"' +
      (checked ? ' aria-pressed="true"' : '') + '>' + name + '<span class="trailing">' + aside + '</span></button>';
  }

  function showModels() {
    const choices = models.map((item, n) => option('model', n, webbenchMark(item.provider) + modelName(n),
      n === model ? icon('check') : '', n === model)).join('');
    sheet('Choose a model', choices +
      '<p class="note">The number in billions (B) describes model size. This preview uses scripted responses for every model.</p>');
  }

  function showTests() {
    const list = groups.map(group => {
      const items = tests.filter(test => test.group === group).map(test =>
        '<label class="check cursor-interaction"><input class="cursor-interaction" type="checkbox" value="' + test.id + '"' +
        (selected.includes(test.id) ? ' checked' : '') + '>' + test.name + '</label>');
      return '<div><h3>' + group + '</h3>' + items.join('') + '</div>';
    });
    sheet('Choose benchmarks', '<div class="options">' + list.join('') + '</div>' +
      '<div class="row"><button class="plain cursor-interaction" data-action="all"></button>' +
      '<button class="primary cursor-interaction" data-action="apply"></button></div>', true);
    checkCount();
  }
  const checked = () => Array.from(body.querySelectorAll('input:checked'), input => input.value);
  function checkCount() {
    const count = checked().length;
    action('apply').textContent = 'Use ' + countLabel(count);
    action('apply').disabled = !count;
    action('all').textContent = count === tests.length ? 'Clear all' : 'Select all';
  }
  body.addEventListener('change', event => {
    if (event.target.type === 'checkbox') checkCount();
  });

  function showHistory() {
    const entries = history.map((item, n) => option('restore', n, webbenchMark(models[item.model].provider) + modelName(item.model),
      '<span class="subtle">' + countLabel(item.selected.length) + '</span>' + icon('open')));
    sheet('Run history', entries.length ? entries.join('') + '<p class="note">Last five completed simulations, newest first.</p>'
      : '<p>Your completed sample runs will appear here.</p>');
  }

  function about() {
    sheet('How it works', find('.grading-example').innerHTML);
  }

  function verify() {
    const revealed = find('.rooms-demo').classList.toggle('verified');
    action('verify').textContent = revealed ? 'Reset' : 'Check answer';
    find('.why').textContent = revealed
      ? 'Incorrect. The first sentence places Mary in the bathroom.'
      : find('.grading-example').content.querySelector('.why').textContent;
  }

  function status(result) {
    return result.correct ? '<span class="status yes">' + icon('pass') + 'Correct</span>'
      : '<span class="status no">' + icon('fail') + 'Incorrect</span>';
  }
  function listTests() {
    const options = run.results.map((result, n) => option('jump', n, result.test.name,
      run.seen.has(n) ? icon(result.correct ? 'pass' : 'fail') : icon('open'), n === index));
    sheet('Tests in this run', '<div class="option-list">' + options.join('') + '</div>', options.length > 6);
  }

  function start(review = false) {
    run = createRun(model, selected);
    run.seen = new Set();
    reviewing = review;
    paused = false;
    if (review) {
      run.results.forEach((_, n) => run.seen.add(n));
      results();
    } else {
      present(0);
    }
  }

  function present(n) {
    show('run');
    index = n;
    elapsed = 0;
    graded = false;
    const item = run.results[n];
    const test = item.test;
    find('.wb-name').textContent = test.name;
    find('.wb-position').textContent = (n + 1) + ' of ' + run.results.length;
    find('.steps').innerHTML = run.results.map((_, j) =>
      '<span class="' + (n === j ? 'current' : run.seen.has(j) ? 'done' : '') + '"></span>').join('');
    find('.wb-question').textContent = test.question;
    find('.wb-context').textContent = test.context;
    find('.wb-context').classList.toggle('code', test.id === 'code');
    find('.evidence').innerHTML = webbenchEvidence(item, false);
    find('.wb-who').textContent = modelName(run.modelIndex);
    find('.answer').replaceChildren();
    find('.wb-inference').classList.add('typing');
    find('.wb-inference').textContent = '';
    if (run.seen.has(index)) grade();
    controls();
    if (reviewing) return;

    // Simulate a streamed explanation. Reading a dialog suspends the replay.
    const words = item.reasoning.split(' ');
    const duration = words.length * 145 + 570;
    interval = setInterval(() => {
      if (paused || !shade.hidden || document.hidden || !root.clientWidth) return;
      elapsed += 50;
      if (graded) {
        if (elapsed >= 4200) advance();
      } else if (elapsed >= duration) {
        grade();
      } else {
        const end = reduceMotion.matches ? words.length : Math.ceil(elapsed / 145);
        find('.wb-inference').textContent = words.slice(0, end).join(' ');
      }
    }, 50);
  }

  function grade() {
    const item = run.results[index];
    graded = true;
    elapsed = 0;
    run.seen.add(index);
    find('.wb-inference').textContent = item.reasoning;
    find('.wb-inference').classList.remove('typing');
    find('.evidence').innerHTML = webbenchEvidence(item, true);
    find('.answer').innerHTML = '<div class="row"><strong></strong>' + status(item) + '</div><p></p>';
    find('.answer strong').textContent = item.answer;
    find('.answer p').textContent = item.proof + (item.correct ? '' : ' Expected ' + item.test.expected + '.');
    if (!reduceMotion.matches) {
      find('.answer').animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, easing: 'ease-out' });
    }
    controls();
  }

  function controls() {
    action('leave').lastElementChild.textContent = reviewing ? 'Results' : 'End run';
    action('pause').hidden = reviewing;
    action('pause').innerHTML = paused ? icon('play') + 'Resume' : icon('pause') + 'Pause';
    let label = 'Show answer';
    if (graded) {
      const done = reviewing ? index === run.results.length - 1 : run.seen.size === run.results.length;
      label = done ? 'View results' : 'Next test';
    }
    action('next').innerHTML = label + icon('right');
  }

  function advance() {
    if (!graded) return grade();
    if (reviewing) return index + 1 < run.results.length ? present(index + 1) : results();
    for (let offset = 1; offset < run.results.length; offset++) {
      const next = (index + offset) % run.results.length;
      if (!run.seen.has(next)) return present(next);
    }
    history = [{ model: run.modelIndex, selected: run.ids }, ...history].slice(0, 5);
    reviewing = true;
    results();
    save();
  }

  function results() {
    show('results');
    const count = run.results.filter(item => item.correct).length;
    find('.wb-finished').textContent = modelName(run.modelIndex);
    find('.wb-total').textContent = count + ' of ' + run.results.length + ' correct';
    find('.wb-scores').innerHTML = run.results.map((item, n) =>
      option('jump', n, item.test.name, status(item) + icon('open'))).join('');
  }

  function selectTests(ids) {
    selected = all.filter(id => ids.includes(id));
    closeSheet();
    updateSetup();
    save();
  }
  const commands = {
    home: () => show('home'),
    about, verify, models: showModels, tests: showTests, history: showHistory,
    theme() {
      theme = (theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark' ? 'light' : 'dark';
      updateSetup();
      save();
    },
    close: closeSheet,
    earlier: () => landing.turn(-1),
    later: () => landing.turn(1),
    model(n) {
      model = n;
      closeSheet();
      updateSetup();
      save();
    },
    all() {
      const on = checked().length !== tests.length;
      body.querySelectorAll('input').forEach(input => { input.checked = on; });
      checkCount();
    },
    apply: () => selectTests(checked()),
    restore(n) {
      model = history[n].model;
      selected = history[n].selected.slice();
      closeSheet();
      start(true);
      save();
    },
    start: () => start(),
    pause() {
      paused = !paused;
      controls();
    },
    leave: () => reviewing ? results() : show('home'),
    next: advance,
    list: listTests,
    jump(n) {
      closeSheet();
      paused = false;
      present(n);
    },
    trace() {
      const trace = find('.wb-inference');
      trace.hidden = !trace.hidden;
      action('trace').setAttribute('aria-expanded', String(!trace.hidden));
    },
  };
  find('.forms')?.addEventListener('change', event => {
    if (event.target.type === 'radio') commands.model(Number(event.target.value));
  });
  root.addEventListener('click', event => {
    if (event.target === shade) return closeSheet();
    const button = event.target.closest('button[data-action]');
    if (button) commands[button.dataset.action](Number(button.dataset.value));
  });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeSheet();
  });
  root.querySelectorAll('button').forEach(el => el.classList.add('cursor-interaction'));
  restore(window.openai?.widgetState);
  window.addEventListener('openai:set_globals', event => {
    const state = event.detail?.globals?.widgetState;
    if (state !== undefined && page === 'home' && shade.hidden) restore(state);
  });

  if (globalThis.Tweak) {
    const defaults = { gallery: 40, notebook: 46, knot: 48 };
    const design = { title: study?.title ?? defaults[layout], sculpture: 222, corner: 36, color: true };
    const tweaks = new Tweak({ container: root, onChange() {
      root.style.setProperty('--hero', design.title + 'px');
      root.style.setProperty('--art-height', design.sculpture + 'px');
      root.style.setProperty('--rounding', design.corner + 'px');
      root.classList.toggle('mono-marks', !design.color);
    } });
    tweaks.addToggle(design, 'color', { label: 'Color logos' });
    if (design.title) tweaks.addSlider(design, 'title', { label: 'Headline size', min: 28, max: 76, unit: 'px' });
    if (layout === 'knot') tweaks.addSlider(design, 'sculpture', { label: 'Sculpture height', min: 120, max: 255, unit: 'px' });
    tweaks.addSlider(design, 'corner', { label: 'Control corners', min: 10, max: 36, unit: 'px' });
  }
}

const standalone = document.getElementById('webbench');
if (standalone) {
  // Keep each setup and in-progress simulation intact while comparing layouts.
  const designs = ['gallery', ...Object.keys(webbenchStudies), 'knot', 'notebook'];
  const template = standalone.cloneNode(true);
  const views = new Map();
  function switchDesign() {
    const hash = location.hash.slice(1);
    const design = designs.includes(hash) ? hash : 'gallery';
    for (const [key, view] of views) view.hidden = key !== design;
    if (views.has(design)) return;
    const view = views.size ? template.cloneNode(true) : standalone;
    view.id = 'webbench-' + design;
    view.dataset.design = design;
    const picker = document.createElement('select');
    picker.className = 'design-switch';
    picker.setAttribute('aria-label', 'Landing page design');
    for (const key of designs) picker.add(new Option(key[0].toUpperCase() + key.slice(1), key));
    picker.value = design;
    picker.addEventListener('change', () => {
      location.hash = picker.value;
      picker.value = design;
    });
    view.querySelector('.brand').after(picker);
    views.set(design, view);
    if (!view.isConnected) standalone.parentElement.append(view);
    mountWebbench(view);
  }
  switchDesign();
  window.addEventListener('hashchange', switchDesign);
} else {
  document.getElementById('wb-landing-studies').querySelectorAll('.wb-app').forEach(mountWebbench);
}
