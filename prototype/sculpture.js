// Sample a tube around a closed curve. Each model has its own shape, with
// the same point spacing and lighting across the collection.
function knotRenderer() {
  const tau = 2 * Math.PI;
  const { sin, cos } = Math;
  const curves = [
    [2, 3, 0.87, 0.60, 0.53, 0.73],
    [2, 5, 0.66, 0.48, 0.54, 1.25],
    [1, 3, 0.49, 0.79, 0.73, 2.95],
    [1, 4, 0.43, 0.73, 0.57, 4.65],
    [1, 5, 0.66, 0.51, 0.48, 0.83],
    [3, 4, 0.82, 0.41, 0.39, 1.81],
  ];
  let cachedIndex = -1;
  let points;

  function surface([turns, waves, depth, radius]) {
    function center(t) {
      const r = 1.86 + depth * cos(waves * t);
      return [r * cos(turns * t), r * sin(turns * t), 1.12 * sin(waves * t)];
    }

    const dots = [];
    const samples = turns === 1 ? 154 : 232;
    for (let i = 0; i < samples; i++) {
      const t = tau * i / samples;
      const [x, y, z] = center(t);
      const [xx, yy, zz] = center(t + 0.001);
      const heading = Math.atan2(yy - y, xx - x);
      const slope = Math.atan2(zz - z, Math.hypot(xx - x, yy - y));
      const r = radius * (1 + 0.13 * sin(t * waves + 0.73));
      for (let j = 0; j < 36; j++) {
        const a = tau * j / 36 + t * 2;
        const dx = -sin(heading) * cos(a) - cos(heading) * sin(slope) * sin(a);
        const dy = cos(heading) * cos(a) - sin(heading) * sin(slope) * sin(a);
        const dz = cos(slope) * sin(a);
        dots.push([x + r * dx, y + r * dy, z + r * dz, dx, dy, dz]);
      }
    }
    return dots;
  }

  return function paintKnot(context, width, height, time, model, dark, pointer) {
    if (model !== cachedIndex) {
      points = surface(curves[model]);
      cachedIndex = model;
    }
    const phase = time * 0.38;
    const tilt = curves[model][4] + 0.14 * sin(phase) + pointer.y * 0.18;
    const turn = curves[model][5] + phase * 0.28 + pointer.x * 0.25;
    const ca = cos(tilt), sa = sin(tilt), cb = cos(turn), sb = sin(turn);
    const scale = Math.min(width / 7.3, height / 6.85);
    const size = Math.max(0.95, scale / 27);
    context.fillStyle = dark ? '#f6f6f5' : '#171717';
    for (const [x, y, z, nx, ny, nz] of points) {
      const u = x * cb - y * sb;
      const v = x * sb + y * cb;
      const d = v * sa + z * ca;
      const facing = (nx * sb + ny * cb) * sa + nz * ca;
      const depth = 0.72 + 0.1 * d;
      const px = width / 2 + (u + 0.08 * v) * scale;
      const py = height / 2 + (v * ca - z * sa) * scale;
      context.globalAlpha = depth * (0.52 + 0.44 * facing);
      context.beginPath();
      context.arc(px, py, size * depth * 0.73, 0, tau);
      context.fill();
    }
  };
}
