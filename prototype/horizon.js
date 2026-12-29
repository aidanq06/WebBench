// Cache the grain and the small diffusion surface for each preview canvas.
const horizonSurfaces = new WeakMap();

function paintHorizon(ctx, width, height, time, model, dark, pointer) {
  if (!width || !height) return;
  const { sin, cos, exp } = Math;
  const paper = dark ? '#171717' : '#fefefd';
  const cols = 260, rows = 112;
  let cache = horizonSurfaces.get(ctx.canvas);
  if (!cache || cache.dark !== dark) {
    const field = new OffscreenCanvas(cols, rows);
    const paint = field.getContext('2d');
    // Sample horizontal ramps once. During the animation the changing height
    // of each ridge determines how much light reaches the surface below it.
    const ramps = dark ? [
      ['#696ca3', '#cd816b', '#ae9f9c', '#69c6d2', '#4773bf'],
      ['#697dda', '#f8ae96', '#9be0e2', '#30acdc', '#3462d6'],
      ['#1d4891', '#5d68bd', '#2376cb', '#144ca4', '#152875'],
      ['#0c1d54', '#132870', '#102053', '#081343', '#080f2f'],
    ] : [
      ['#c6d5ff', '#ffbd9f', '#ffdbbd', '#b4f0ef', '#9dc8ff'],
      ['#94acfe', '#ffc4ad', '#a0ecf4', '#48c3ed', '#6198ff'],
      ['#4576df', '#8594f7', '#3e92ef', '#2366df', '#324acc'],
      ['#233d9f', '#3a5de0', '#1c58c8', '#142f90', '#141e72'],
    ];
    ramps.forEach((colors, row) => {
      const ramp = paint.createLinearGradient(0, 0, cols, 0);
      colors.forEach((color, i) => ramp.addColorStop([0, 0.28, 0.48, 0.72, 1][i], color));
      paint.fillStyle = ramp;
      paint.fillRect(0, row, cols, 1);
    });
    const tile = new OffscreenCanvas(211, 211);
    const noise = tile.getContext('2d');
    const film = noise.createImageData(tile.width, tile.height);
    let seed = 13;
    for (let i = 0; i < film.data.length; i += 4) {
      seed = Math.imul(1664525, seed) + 1013904223 | 0;
      const level = seed < 0 ? 255 : 0;
      film.data[i] = film.data[i + 1] = film.data[i + 2] = level;
      film.data[i + 3] = (seed >>> 24) & 15;
    }
    noise.putImageData(film, 0, 0);
    cache = {
      dark, field, paint, pixels: paint.createImageData(cols, rows),
      colors: paint.getImageData(0, 0, cols, ramps.length).data,
      grain: ctx.createPattern(tile, 'repeat'),
      ridges: ramps.slice(1).map(() => new Float32Array(cols)),
    };
    horizonSurfaces.set(ctx.canvas, cache);
  }

  const { pixels, colors, ridges } = cache;
  const [far, middle, near] = ridges;
  const t = time * 0.28, phase = model * 1.52;
  const dx = 0.03 * pointer.x + 0.027 * sin(t + phase);
  const dy = 0.022 * pointer.y + 0.012 * cos(t * 0.8);
  const smooth = n => n <= 0 ? 0 : n >= 1 ? 1 : n * n * (3 - 2 * n);
  const bell = (u, spread) => exp(-spread * u * u);
  const stride = cols * 4;
  for (let i = 0; i < cols; i++) {
    const x = i / (cols - 1), u = x - dx;
    const swell = sin(u * 8.7 - t + phase);
    far[i] = 0.736 - 0.204 * bell(u - 0.91, 23) + 0.045 * swell
      + 0.018 * sin(19 * x + t * 1.4) + dy;
    middle[i] = 0.825 - 0.186 * bell(u - 0.79, 21)
      + 0.065 * sin(10.3 * u - 2.2 + t + phase) - 0.029 * sin(16 * x - t) + dy * 0.65;
    near[i] = 0.964 - 0.135 * bell(x - 0.09 - dx, 22) - 0.161 * bell(x - 1.02, 28)
      + 0.046 * sin(9 * u + t * 1.6 - phase) + dy * 1.5;
    const haze = 0.52 - 0.14 * smooth(x);
    for (let j = 0; j < rows; j++) {
      const y = 0.33 + 0.67 * j / (rows - 1);
      const sky = smooth((y - haze) / 0.31);
      const a = smooth((y - far[i] + 0.046) / 0.15);
      const b = smooth((y - middle[i] + 0.032) / 0.16);
      const c = smooth((y - near[i] + 0.045) / 0.19);
      const pos = j * stride + i * 4;
      for (let k = 0; k < 3; k++) {
        const p = i * 4 + k;
        const mist = colors[p] * (1 - a) + colors[p + stride] * a;
        const wave = mist * (1 - b) + colors[p + 2 * stride] * b;
        pixels.data[pos + k] = wave * (1 - c) + colors[p + 3 * stride] * c;
      }
      pixels.data[pos + 3] = 255 * sky;
    }
  }
  cache.paint.putImageData(pixels, 0, 0);
  ctx.save();
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(cache.field, 0, height * 0.33, width, height * 0.67);

  // A sampled sheet folds over each crest. Quadratic depth compresses points
  // at the horizon, while the near rows spread out and drift in perspective.
  const count = Math.min(226, Math.ceil(width / 4.6));
  for (let layer = 0; layer < ridges.length; layer++) {
    const ridge = ridges[layer];
    const depth = [0.19, 0.34, 0.23][layer];
    const horizontal = t * (1.2 + layer / 2) - phase;
    ctx.fillStyle = ['#ffffff', '#e3ffff', '#aac9ff'][layer];
    for (let row = 0; row < 22; row++) {
      const v = row / 21;
      const shift = 0.02 * sin(horizontal + 2.5 * v) + dx * v;
      const size = (0.96 + 0.2 * layer + v * 0.42) * Math.min(1.1, width / 600 + 0.25);
      ctx.globalAlpha = (0.84 - 0.2 * layer) * (1 - v * v);
      for (let i = -10; i <= count + 10; i++) {
        const x = (i / count - 0.5) * (1 + 0.12 * v) + 0.5 + shift;
        if (x < 0 || x >= 1) continue;
        const f = x * (cols - 1), index = Math.floor(f);
        const y0 = ridge[index] + (ridge[index + 1] - ridge[index]) * (f - index);
        const ripple = 0.065 * sin(10 * x + 4 * v - horizontal) + 0.035 * cos(17 * x - 2 * v + t);
        const y = y0 + v * (v * depth + ripple);
        if (y > 1 || (layer < 2 && y > near[index]) || (!layer && y > middle[index])) continue;
        ctx.fillRect(width * x, height * y, size, size);
      }
    }
  }
  ctx.globalAlpha = 0.74;
  ctx.fillStyle = cache.grain;
  ctx.fillRect(0, height * 0.33, width, height * 0.67);
  const veil = ctx.createLinearGradient(0, height * 0.34, 0, height * 0.60);
  veil.addColorStop(0, paper);
  veil.addColorStop(1, paper + '00');
  ctx.globalAlpha = 1;
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, width, height * 0.61);
  ctx.restore();
}
