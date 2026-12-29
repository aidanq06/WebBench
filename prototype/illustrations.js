// A stack of paper-thin sections. Project their two axes independently, so
// the interior of the loop is visible between the bends nearest the viewer.
function paintOrbit(ctx, width, height, time, model, dark, pointer) {
  const { sin, cos, PI } = Math;
  const scale = Math.min(width, height) * .45;
  const tilt = .85 + .22 * pointer.y + .17 * sin(time * .53);
  const phase = .28 * time + model * 1.3 + pointer.x * .44;
  const waves = [3, 5, 2, 4, 3, 6][model];
  const count = [132, 176, 108, 152, 112, 165][model];
  const folds = [];
  for (let i = 0; i < count; i++) {
    const t = i * 2 * PI / count;
    const a = waves * t + phase;
    const radius = .66 + .07 * sin(a);
    const depth = .23 * cos(a);
    const r = .29 + .069 * cos(2 * t - phase) + .024 * sin(a);
    const x = radius * cos(t), y = radius * sin(t);
    const z = y * sin(tilt) + depth * cos(tilt);
    folds.push({ t, a, x, y: y * cos(tilt) - depth * sin(tilt), z, r });
  }
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.rotate(-.62 + .18 * sin(time * .24) + .22 * pointer.x);
  for (const { t, a, x, y, z, r } of folds.sort((a, b) => a.z - b.z)) {
    const angle = t + .45 * cos(a);
    const tangent = .49 * sin(a);
    const light = .26 + .62 * (.5 - .5 * sin(t + .36)) + .1 * cos(a);
    ctx.save();
    ctx.transform(r * cos(angle), r * sin(angle) * cos(tilt),
      -r * sin(angle) * tangent, r * (cos(angle) * tangent * cos(tilt) - sin(tilt)), x, y);
    const gradient = ctx.createLinearGradient(-1, 0, 1, .25);
    const tone = value => {
      const c = Math.min(250, Math.max(10, Math.round(value)));
      return 'rgb(' + c + ',' + c + ',' + c + ')';
    };
    gradient.addColorStop(0, tone(15 + 75 * light));
    gradient.addColorStop(.58, tone(40 + 211 * light));
    gradient.addColorStop(1, tone(55 + 195 * light));
    ctx.fillStyle = gradient;
    ctx.strokeStyle = tone(16 + 25 * light + 19 * z);
    ctx.lineWidth = .024;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * PI);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = .009;
    ctx.strokeStyle = tone((dark ? 170 : 145) + light * 105);
    ctx.stroke();
    ctx.restore();
  }
}

// A continuous family of curves folded around two moving crests. The left
// bank stays low, leaving room for the model and test controls.
function paintTide(ctx, width, height, time, model, dark, pointer) {
  const { sin, cos, exp } = Math;
  const drift = .32 * time + .75 * model;
  const xShift = .022 * pointer.x + .03 * sin(drift);
  const yShift = .035 * pointer.y + .04 * cos(drift * .79);
  const compact = width <= 670;
  ctx.lineWidth = .8;
  ctx.strokeStyle = dark ? '#fafafa' : '#141414';
  const count = compact ? 44 : 75;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    ctx.globalAlpha = .33 + .56 * (1 - t);
    ctx.beginPath();
    for (let j = 0; j <= 288; j++) {
      const x = j / 288;
      const u = Math.min(1, Math.max(0, (x * width - 380) / (width * .23)));
      const weight = compact ? .86 : .3 + .66 * u * u * (3 - 2 * u);
      const crest = exp(-(((x - .82 - xShift + .09 * sin(t * 4)) / .139) ** 2));
      const lower = exp(-(((x - .26 + xShift - .27 * t) / .24) ** 2));
      const wave = .1 * sin(x * 8 + t * 5 + drift) + .05 * cos(x * 14 - t * 4 - drift * .7);
      const line = .86 + t * .19 - weight * ((.65 + yShift) * crest * (1 - t) +
        .16 * lower * sin(1.1 + t * 4.2) + wave * (.4 + x));
      ctx.lineTo(x * width, height * line);
    }
    ctx.stroke();
  }
}

// Ink studies for the four suites. All line work is drawn in a 150 x 120 field.
function studySketch(index) {
  const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
  const path = d => '<path d="' + d + '"/>';
  const fill = d => '<path d="' + d + '" fill="var(--paper)"/>';
  const circle = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
  const dot = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="currentColor"/>';
  let art;
  switch (index) {
    case 0:
      // An isometric staircase with parallel hatching on the risers.
      art = repeat(4, i => {
        const x = 29 + i * 16, y = 73 - i * 17;
        return '<g transform="translate(' + x + ' ' + y + ')">' +
          fill('M0 0l35-17 16 8-35 17ZM0 0v10l16 8V8M16 18l35-17V-9') +
          repeat(8, j => path('M' + (2*j) + ' ' + j + 'v10')) + '</g>';
      }) + dot(96, 10, 6);
      break;
    case 1:
      // Loose leaves of a book, with type on the top sheet.
      art = '<g transform="rotate(-12 75 60)">' +
        repeat(5, i => '<g transform="translate(' + (40 + i * 4) + ' ' + (31 - i * 5) + ')">' +
          fill('M0 0h56v76H0Z') + '</g>') +
        '<text x="64" y="49" fill="currentColor" stroke="none" font-family="Georgia,serif" font-size="39">Aa</text>' +
        repeat(4, i => path('M65 ' + (58 + i * 6) + 'h' + (i === 3 ? 21 : 39))) + '</g>';
      break;
    case 2:
      // A ruled surface passing through a three-dimensional coordinate frame.
      art = path('M19 88l112-55m-112 0 112 55M75 111V7m-3 5 3-5 3 5') +
        repeat(2, sign => '<g transform="' + (sign ? 'translate(150 0) scale(-1 1)' : '') + '">' +
          repeat(15, j => {
            const u = j / 7 - 1;
            const y = 63 + 23 * u;
            return path('M' + (47 + 28 * u) + ' ' + (y - 21) + 'q28 ' + (44 + 35 * u) + ' 56 0');
          }) + '</g>');
      break;
    case 3:
      // A mechanical timer, including its winding crown.
      art = '<g transform="rotate(13 75 65)">' +
        path('M68 14V7h14v7ZM73 14v8M77 14v8M102 31l5-6m-4-3 8 7') +
        circle(75, 64, 42) + circle(75, 64, 36) +
        repeat(60, i => '<path transform="rotate(' + i * 6 + ' 75 64)" d="M75 31v' + (i%5 ? 1 : 5) + '"/>') +
        '<path d="M75 36v28l18 11" stroke-width="2.5"/>' + dot(75,64,2.5) + '</g>';
  }
  return '<svg viewBox="0 0 150 120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round">' + art + '</svg>';
}
