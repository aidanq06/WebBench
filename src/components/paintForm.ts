// Every sculpture is drawn in a 150-unit square.
export function paintForm(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, model: number, dark: boolean, pointer: { x: number; y: number }) {
  const { sin, cos, PI } = Math;
  const turn = 2 * PI;
  const scale = Math.min(width, height) / 150;
  if (scale <= 0) return;
  const ink = dark ? '249,249,247' : '17,17,18';
  const tone = (a: number) => 'rgba(' + ink + ',' + a + ')';
  const { x, y } = pointer;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.lineWidth = Math.max(0.85, 0.74 / scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = ctx.fillStyle = tone(1);

  if (model === 0) {
    // Parallel square sections, progressively rotated about the vertical.
    const tilt = 0.42 + y * 0.08 + 0.03 * sin(time * 0.45);
    const twist = 0.62 + 0.28 * sin(time * 0.4);
    for (let i = 0; i <= 24; i++) {
      const h = 1 - i / 12;
      const angle = h * twist + 0.12 * time + x * 0.5;
      const fade = ctx.createLinearGradient(0, h * 34 - 20, 0, h * 34 + 20);
      fade.addColorStop(0, tone(i === 24 ? 0.86 : 0.18));
      fade.addColorStop(1, tone(0.94));
      ctx.strokeStyle = fade;
      ctx.beginPath();
      for (let j = 0; j < 4; j++) {
        const a = angle + j * PI / 2;
        ctx.lineTo(59 * cos(a), h * 34 + 59 * tilt * sin(a));
      }
      ctx.closePath();
      ctx.stroke();
    }
  } else if (model === 1) {
    // Offset seven-lobed curves form a rosette with a moving envelope.
    ctx.rotate(0.09 * time + 0.24 * x);
    const twist = 0.15 + 0.035 * sin(0.55 * time) + y * 0.04;
    for (let i = 0; i <= 21; i++) {
      const u = 2 * i / 21 - 1;
      ctx.globalAlpha = 0.58 + 0.29 * u;
      ctx.beginPath();
      for (let j = 0; j < 280; j++) {
        const a = turn * j / 280;
        const r = 37 + 10 * u + (16 + 3 * u) * cos(7 * a);
        ctx.lineTo(r * cos(a + twist * u), r * sin(a + twist * u));
      }
      ctx.closePath();
      ctx.stroke();
    }
  } else if (model === 2) {
    // Equal spacing along each latitude keeps the poles from darkening.
    const tilt = 0.29 + 0.34 * y;
    const sa = sin(tilt), ca = cos(tilt);
    ctx.rotate(-0.31 + 0.12 * x);
    for (let i = 0; i < 32; i++) {
      const lat = PI * ((i + 0.5) / 32 - 0.5);
      const count = Math.round(96 * cos(lat));
      for (let j = 0; j < count; j++) {
        const lon = turn * j / count + lat * 0.57;
        const b = lon + 0.17 * time + 0.55 * x;
        const a = lat + 0.14 * cos(lat) * sin(2 * lon + 4 * lat + 0.48 * time);
        const r = 57 + 5 * sin(6 * lat + 2 * cos(lon) * cos(lat) + 0.51 * time);
        const v = sin(a), d = cos(a) * sin(b);
        const z = v * sa + d * ca;
        ctx.globalAlpha = 0.56 + z * 0.43;
        ctx.beginPath();
        ctx.arc(r * cos(a) * cos(b), r * (v * ca - d * sa), 0.84 + z * 0.47, 0, turn);
        ctx.fill();
      }
    }
  } else if (model === 3) {
    // A ruled ribbon. Vary the light along the fold as it rolls.
    ctx.rotate(-0.67 + 0.18 * x);
    const phase = 0.38 * sin(time * 0.53) + 0.4 * y;
    for (let i = 0; i <= 39; i++) {
      const u = 2 * i / 39 - 1;
      const light = ctx.createLinearGradient(-52, 0, 52, 0);
      for (let j = 0; j <= 8; j++) {
        light.addColorStop(j / 8, tone(0.62 + 0.34 * u * sin(j * PI / 4 + phase)));
      }
      ctx.strokeStyle = light;
      ctx.beginPath();
      for (let j = 0; j <= 100; j++) {
        const t = j / 50 - 1;
        const a = PI * t + phase;
        ctx.lineTo(52 * t + 7 * u * sin(a), 18 * sin(PI * t) + 32 * u * cos(a));
      }
      ctx.stroke();
    }
  } else if (model === 4) {
    // An inclined ring of elliptical cross sections with a rolling twist.
    ctx.rotate(-0.64 + x * 0.2);
    for (let i = 0; i < 80; i++) {
      const a = turn * i / 80;
      const b = 1.5 * a + 0.42 * time + y * 0.48;
      ctx.globalAlpha = 0.65 + 0.32 * sin(a);
      ctx.beginPath();
      ctx.ellipse(40 * cos(a), 31 * sin(a), 24, 10, b, 0, turn);
      ctx.stroke();
    }
  } else if (model === 6) {
    // A wave travels across a stack of horizontal sections.
    ctx.rotate(-0.25 + 0.18 * x);
    for (let i = 0; i <= 36; i++) {
      const u = i / 18 - 1;
      ctx.globalAlpha = .8 - .2 * u;
      ctx.beginPath();
      for (let j = 0; j <= 100; j++) {
        const t = j / 50 - 1;
        const phase = 4 * t + 1.6 * u + .9 * time + y;
        const height = 26 * sin(phase) * (1 - t * t);
        ctx.lineTo(49 * t + 10 * u, height + u * 35);
      }
      ctx.stroke();
    }
  } else {
    // A folded fan of rounded outlines.
    ctx.rotate(0.27 * x + time * 0.08);
    for (let i = 0; i < 42; i++) {
      const a = turn * i / 42;
      ctx.rotate(turn / 42);
      const r = 15 + 9 * sin(3 * a + 0.53 * time + y);
      ctx.beginPath();
      ctx.roundRect(-r, -55, 2 * r, 54, 9);
      ctx.stroke();
    }
  }
  ctx.restore();
}
