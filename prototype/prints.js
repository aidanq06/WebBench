// One static plate for the stippled relief. Grain stays fixed as the sun moves.
const mountainPlates = new Map();
function mountainPlate(ink) {
  if (mountainPlates.has(ink)) return mountainPlates.get(ink);
  const plate = document.createElement('canvas');
  plate.width = 380;
  plate.height = 324;
  const ctx = plate.getContext('2d');
  let seed = 934;
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  const ridges = [
    [87, 96, 103, 82, 75, 60, 44, 62, 80],
    [58, 77, 84, 98, 109, 96, 90, 79, 62],
    [88, 78, 93, 105, 121, 112, 115, 106, 90],
    [97, 105, 122, 128, 116, 109, 93, 88, 72],
    [103, 123, 131, 143, 152, 140, 144, 153, 161],
  ];
  const image = ctx.createImageData(plate.width, plate.height);
  ridges.forEach((points, i) => {
    // Subdivide the silhouette, reducing the roughness at each octave.
    let edge = points;
    for (let amplitude = 12; amplitude > 0.5; amplitude *= .63) {
      const line = [];
      for (let j = 1; j < edge.length; j++) {
        const middle = (edge[j - 1] + edge[j]) / 2;
        line.push(edge[j - 1], middle + (random() - .5) * amplitude);
      }
      edge = [...line, edge.at(-1)];
    }
    for (let x = 0; x < plate.width; x++) {
      const top = Math.floor(edge[Math.floor(x * (edge.length - 1) / plate.width)] * 2);
      for (let y = top; y < plate.height; y++) {
        const haze = Math.min(1, (y - top) / 75);
        const density = .32 + i * .185 - haze * (.31 - i * .075);
        image.data[4 * (y * plate.width + x) + 3] = (density + (random() - .5) * .5) * 255;
      }
    }
  });
  ctx.putImageData(image, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, plate.width, plate.height);
  mountainPlates.set(ink, plate);
  return plate;
}

function paintPrint(ctx, width, height, time, model, dark, pointer) {
  if (!width || !height) return;
  const { sin, cos, PI } = Math;
  const paper = dark ? '#242424' : '#f6f6f4';
  const ink = dark ? '#f6f6f4' : '#151515';
  const drift = sin(time * .46) + pointer.x;
  const lift = sin(time * .35) + pointer.y;
  ctx.save();
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = ctx.strokeStyle = ink;
  ctx.scale(width / 190, height / 162);
  const aspect = width / height * 162 / 190;
  if (model < 2) {
    const r = 23 / Math.max(1, aspect);
    ctx.beginPath();
    ctx.ellipse(63 + drift * 4, 46 + lift * 4, r, r * aspect, 0, 0, 2 * PI);
    ctx.fill();
    ctx.drawImage(mountainPlate(ink), 0, 0, 190, 162);
  } else if (model < 4) {
    // Two opposing bends pinch a sheet of evenly spaced horizontal bands.
    function curve(x, y) {
      const t = x / 190;
      const offset = 30 * cos(PI * t + drift * .13) * cos(PI * y / 194);
      return y + offset + 28 * sin(t * 6 - 2.5 + lift * .21);
    }
    for (let y = -60; y < 230; y += 9) {
      const thickness = 4.3 + 2.8 * sin(y * .038 + drift * .22);
      ctx.beginPath();
      for (let x = 0; x <= 190; x += 2) ctx.lineTo(x, curve(x, y));
      for (let x = 190; x >= 0; x -= 2) ctx.lineTo(x, curve(x, y + thickness));
      ctx.fill();
    }
  } else {
    // Scale uniformly so circles stay round on wider and narrower paper.
    const scale = Math.sqrt(aspect);
    ctx.translate(95, 81);
    ctx.scale(1 / scale, scale);
    ctx.beginPath();
    ctx.arc(26 + drift * 3, -38 + lift * 3, 32, 0, 2 * PI);
    ctx.fill();
    for (let i = -20; i <= 20; i++) {
      const radius = Math.sqrt(64 ** 2 - (3.15 * i) ** 2);
      ctx.fillRect(-36 - radius, 17 + i * 3.15, 2 * radius, 1.55);
    }
    ctx.lineWidth = 1.45;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(51 - drift * 4, 57 - lift * 4, 8 + i * 3.4, 0, 2 * PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}
