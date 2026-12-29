// The question supplies the data. Reveal the check only after the answer lands.
function webbenchEvidence(result, graded) {
  const { test, correct } = result;
  const ink = 'var(--ink)', muted = 'var(--muted)', faint = 'var(--line)';
  const soft = 'var(--soft)', paper = 'var(--paper)';
  const good = 'var(--good)', bad = 'var(--bad)';
  const verdict = correct ? good : bad;
  const tint = color => `color-mix(in srgb, ${color} 10%, ${paper})`;
  let art = '';
  function label(x, y, value, color = ink, align = 'middle', size = 13) {
    art += `<text x="${x}" y="${y}" text-anchor="${align}" font-size="${size}" fill="${color}">${value}</text>`;
  }
  function box(x, y, w, h, color = soft, border = 'none', r = 5) {
    art += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" stroke="${border}"/>`;
  }
  function line(d, color = faint, width = 1) {
    art += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
  }
  function dot(x, y, color, r = 4) {
    art += `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  }
  function rowColor(right, wrong) {
    if (graded && right) return good;
    if (graded && !correct && wrong) return bad;
    return ink;
  }

  switch (test.id) {
    case 'spatial': {
      box(66, 22, 96, 96, paper, faint);
      for (let i = 0; i < 4; i++) {
        label(78 + i * 24, 15, 'ABCD'[i], muted, 'middle', 12);
        label(53, 38 + i * 24, i + 1, muted, 'middle', 12);
        if (i) line(`M${66 + i * 24} 22v96 M66 ${22 + i * 24}h96`);
      }
      if (graded) {
        line('M102 82V34H126', good, 2);
        dot(126, 34, good);
        if (!correct) line('M122 54l8 8m0-8-8 8', bad, 2);
      }
      dot(102, 82, ink, 5);
      break;
    }
    case 'arithmetic':
      label(19, 29, '3 notebooks', ink, 'start');
      label(191, 29, '3 × $4', ink, 'end');
      label(19, 55, 'Coupon', muted, 'start');
      label(191, 55, '−$2', muted, 'end');
      line('M19 72H191');
      label(19, 100, 'Total', ink, 'start');
      label(191, 100, graded ? '$10' : '?', graded ? good : muted, 'end', 14);
      if (graded && !correct) {
        label(140, 100, '$6', bad);
        line('M129 96h22', bad);
      }
      break;
    case 'ordering': {
      const pairs = [['Bo', 'Ada'], ['Cy', 'Bo']];
      pairs.forEach(([first, last], i) => {
        const y = 14 + 32 * i;
        box(27, y, 55, 25);
        box(128, y, 55, 25);
        label(55, y + 17, first);
        label(155, y + 17, last);
        line(`M91 ${y + 12}h28m-4-4 4 4-4 4`, graded ? (i ? good : verdict) : muted, 1.4);
      });
      label(105, 102, graded ? 'Cy   →   Bo   →   Ada' : 'First   →   Last', graded ? good : muted);
      break;
    }
    case 'extraction':
      [['Order', '4721'], ['Shipped', 'May 8'], ['Tracking', 'ZX-804'], ['Arrival', 'May 12']].forEach(([key, value], i) => {
        const color = rowColor(i === 2, i === 0);
        const y = 27 + i * 26;
        if (color !== ink) box(12, y - 17, 186, 24, tint(color));
        label(21, y, key, color === ink ? muted : color, 'start');
        label(189, y, value, color, 'end');
      });
      break;
    case 'scheduling': {
      // One quarter hour occupies twelve pixels, starting at 9 AM.
      for (let i = 0; i < 4; i++) {
        const x = 48 + i * 48;
        label(x, 20, 9 + i, muted, 'middle', 12);
        line(`M${x} 29v62`);
      }
      label(4, 49, 'Maya', muted, 'start', 12);
      label(4, 80, 'Leo', muted, 'start', 12);
      box(48, 34, 36, 22, faint);
      box(96, 34, 36, 22, faint);
      box(72, 65, 48, 22, faint);
      box(168, 65, 24, 22, faint);
      if (graded) {
        const x = correct ? 132 : 120;
        box(x, 30, 24, 61, 'none', verdict, 4);
        if (!correct) line('M121 39l4-4m-4 11 10-10m-10 17 10-10m-5 12 5-5', bad, 1.5);
        label(x + 12, 111, correct ? '10:45' : '10:30', verdict);
      }
      break;
    }
    case 'code':
      [3, 8, 2, 5].forEach((n, i) => {
        const x = 42 + i * 42;
        const color = rowColor(i % 2 === 0, i % 2 === 1);
        label(x, 26, i, muted, 'middle', 12);
        box(x - 18, 36, 36, 35, graded && i % 2 === 0 ? tint(good) : soft);
        label(x, 58, n, color, 'middle', 14);
      });
      label(105, 101, graded ? '3 + 2 = 5' : '[ ::2 ]', graded ? good : muted);
      break;
    case 'instructions':
      ['pear', 'plum', 'kiwi', 'peach', 'lime'].forEach((word, i) => {
        const x = i < 3 ? 43 + i * 62 : 74 + (i - 3) * 62;
        const y = i < 3 ? 22 : 67;
        const color = rowColor(i < 2, i === 3);
        box(x - 29, y, 58, 34, color === ink ? soft : tint(color));
        label(x, y + 22, word, color);
        if (color === bad) line(`M${x - 17} ${y + 26}h34`, bad);
      });
      break;
    case 'analysis':
      [['Oslo', 20, 30], ['Rome', 50, 65]].forEach(([city, start, end], i) => {
        const y = 22 + i * 53;
        const color = rowColor(i === 0, i === 1);
        label(11, y, city, color, 'start');
        label(199, y, graded ? (i ? '+30%' : '+50%') : `${start} → ${end}`, color, 'end');
        box(11, y + 8, start * 2.8, 6, faint, 'none', 3);
        box(11, y + 18, end * 2.8, 6, color, 'none', 3);
      });
      break;
    case 'memory':
      line('M24 27v70');
      [['Gate', 'B12'], ['Gate change', 'C8'], ['Seat', '14A']].forEach(([key, value], i) => {
        const y = 27 + i * 35;
        const color = rowColor(i === 1, i === 0);
        dot(24, y, color === ink ? muted : color, 3);
        label(41, y + 4, key, muted, 'start');
        label(185, y + 4, value, color, 'end');
        if (graded && !i) line('M158 27h30', color);
      });
      break;
    case 'tool':
      ['list_events', 'create_event', 'move_event'].forEach((tool, i) => {
        const y = 27 + i * 35;
        const color = rowColor(i === 0, i === 1);
        box(18, y - 14, 174, 28, color === ink ? soft : tint(color));
        label(32, y + 4, tool, color, 'start');
        if (color === good) line(`M164 ${y}l4 4 8-9`, good, 1.6);
        else if (color === bad) line(`M166 ${y - 4}l8 8m0-8-8 8`, bad, 1.6);
        else line(`M165 ${y}h10m-4-4 4 4-4 4`, muted);
      });
      break;
    case 'pattern':
      [3, 7, 15, 31, graded ? '63' : '?'].forEach((value, i) => {
        const x = 25 + i * 40;
        box(x - 16, 35, 32, 33, graded && i === 4 ? tint(good) : soft);
        label(x, 56, value, graded && i === 4 ? good : ink, 'middle', 14);
      });
      label(105, 94, graded ? '31 × 2 + 1 = 63' : '× 2 then + 1', graded ? good : muted);
      break;
    case 'format':
      label(35, 25, '{', muted, 'start');
      label(52, 50, '"item":', ink, 'start');
      label(52, 76, '"qty":', ink, 'start');
      label(116, 50, graded ? '"pen",' : 'string,', graded ? good : muted, 'start');
      label(116, 76, graded ? (correct ? '3' : '"3"') : 'number', graded ? verdict : muted, 'start');
      label(35, 101, '}', muted, 'start');
      if (graded && !correct) line('M116 81h19', bad);
      break;
  }
  return `<svg viewBox="0 0 210 124" width="210" height="124" aria-hidden="true" fill="none" stroke="none" stroke-linecap="round" stroke-linejoin="round" style="font-variant-numeric:tabular-nums">${art}</svg>`;
}

if (typeof module !== 'undefined') module.exports = webbenchEvidence;
