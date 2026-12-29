import type { VariantFactory } from '../suite'

const muted = 'var(--muted)'
const line = 'var(--line)'
const good = 'var(--good)'

const columns = 'ABCDE'
type Point = [number, number]
const square = ([x, y]: Point) => columns[x] + (y + 1)
const center = ([x, y]: Point) => [80 + 21 * x, 31 + 21 * y]

const spatial: VariantFactory = n => {
  // Visit each destination four times, changing both the approach and the starting column.
  const target = (7 * n) % 25
  const x = target % 5, y = Math.floor(target / 5)
  const a = (x + 1 + n % 4) % 5, b = (y + 1 + Math.floor(n / 4) % 4) % 5
  const path: Point[] = [[a, b]]
  if (n % 3 === 0 && Math.abs(x - a) > 1) {
    const mid = Math.floor((a + x) / 2)
    path.push([mid, b], [mid, y])
  } else path.push(n % 2 ? [x, b] : [a, y])
  path.push([x, y])
  const moves = path.slice(1).map(([u, v], i) => {
    const dx = u - path[i][0], dy = v - path[i][1]
    const distance = Math.abs(dx || dy)
    const direction = dx ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down')
    return `${distance} square${distance === 1 ? '' : 's'} ${direction}`
  })
  const piece = ['rover', 'token', 'robot', 'marker'][n % 4]
  const expected = square([x, y])
  const [cx, cy] = center(path[0])
  const [endX, endY] = center([x, y])
  return {
    question: `Where does the ${piece} from ${square(path[0])} finish?`,
    context: `Columns run A to E from left to right. Rows run 1 to 5 from top to bottom. Start at ${square(path[0])}. Move ${moves.join(', then ')}.`,
    expected,
    proof: `The stops in order are ${path.map(square).join(' → ')}.`,
    demo: { answer: expected, explanation: `From ${square(path.at(-2)!)}, I move ${moves.at(-1)} to finish at ${expected}.` },
    diagram: revealed => <>
      <rect x="69.5" y="20.5" width="105" height="105" rx="4" fill="none" stroke={line} />
      {[...columns].map((letter, i) => (
        <g key={letter} fontSize="11" fill={muted}>
          <text x={80 + 21 * i} y="14">{letter}</text>
          <text x="57" y={35 + 21 * i}>{i + 1}</text>
          {i > 0 && <path d={`M${69.5 + 21 * i} 20.5v105 M69.5 ${20.5 + 21 * i}h105`} stroke={line} />}
        </g>
      ))}
      {revealed && <>
        <polyline points={path.map(p => center(p).join(',')).join(' ')} fill="none" stroke={good}
          strokeWidth="2" className="ev-trace" pathLength="1" />
        <circle cx={endX} cy={endY} r="4.5" fill={good} className="ev-arrival" />
      </>}
      <circle cx={cx} cy={cy} r="4.5" />
    </>,
  }
}

const goods = [
  'posters', 'mugs', 'pencils', 'towels', 'candles', 'plants', 'tickets', 'books', 'bowls', 'badges',
  'maps', 'cards', 'frames', 'pens', 'cups', 'brushes', 'flasks', 'bags', 'baskets', 'plates',
  'caps', 'shirts', 'folders', 'puzzles', 'pins',
]

const arithmetic: VariantFactory = n => {
  const item = goods[(n - 1) % goods.length]
  const people = 2 + n % 3
  const quantity = (2 + Math.floor(n / 4) % 5) * (n % 4 === 0 ? people : 1)
  const price = 3 + (n * 5) % 11
  const subtotal = quantity * price
  const fee = 1 + n % 5
  const cash = Math.ceil((subtotal + 4) / 10) * 10
  const scenarios = [
    ['People', people, `${people} people split the total equally.`,
      `What does each person pay for the ${item}?`, subtotal / people, `$${subtotal} ÷ ${people}`],
    ['Coupon', `−$${fee}`, `One $${fee} coupon applies to the order.`,
      `What do the ${item} cost after the discount?`, subtotal - fee, `$${subtotal} − $${fee}`],
    ['Delivery', `+$${fee}`, `Delivery costs $${fee} for the whole order.`,
      `What do the ${item} cost with delivery?`, subtotal + fee, `$${subtotal} + $${fee}`],
    ['Cash paid', `$${cash}`, `You hand the cashier $${cash}.`,
      `How much change do you get after buying the ${item}?`, cash - subtotal, `$${cash} − $${subtotal}`],
  ] as const
  const [label, adjustment, context, question, total, formula] = scenarios[n % 4]
  const expected = `$${total}`
  return {
    question,
    context: `Buy ${quantity} ${item} at $${price} each. ${context} There is no tax.`,
    expected,
    proof: `${quantity} × $${price} = $${subtotal}. ${formula} = ${expected}.`,
    demo: { answer: expected, explanation: `The ${item} cost $${subtotal}, so I calculate ${formula}.` },
    diagram: revealed => <>
      <g textAnchor="start" fill={muted}>
        <text x="18" y="31">{quantity} {item}</text>
        <text x="18" y="58">{label}</text>
        <text x="18" y="104" fill="var(--ink)">{['Per person', 'Total', 'Total', 'Change'][n % 4]}</text>
      </g>
      <path d="M18 78H202" stroke={line} />
      <g textAnchor="end">
        <text x="202" y="31">{quantity} × ${price}</text>
        <text x="202" y="58">{adjustment}</text>
        <text x="202" y="104" fontSize="15" className={revealed ? 'ev-answer' : undefined}>{revealed ? expected : '?'}</text>
      </g>
    </>,
  }
}

const cities = ['Oslo', 'Lima', 'Paris', 'Tokyo', 'Seoul', 'Rome', 'Cairo', 'Perth', 'Delhi', 'Dakar', 'Berlin', 'Lagos', 'Pune']

const analysis: VariantFactory = n => {
  const decrease = n % 4 >= 2
  const relative = n % 2 === 0
  const metric = ['Sales', 'Orders', 'Bookings', 'Visits', 'Rentals'][n % 5]
  const change = decrease ? 'decrease' : 'increase'
  const first = 20 + 10 * (n % 6)
  const second = 80 + 10 * (n % 7)
  const a = 10 + 10 * (Math.floor(n / 4) % 5)
  let b = 10 + 10 * (Math.floor(n / 5) % 5)
  // Both percentage and raw comparisons must have a unique winner.
  while (b === a || first * a === second * b) b = b % 50 + 10
  function row(city: string, start: number, rate: number) {
    const delta = start * rate / 100
    return { city, start, end: start + (decrease ? -delta : delta), score: relative ? rate : delta }
  }
  const rows = [row(cities[n % cities.length], first, a), row(cities[(n + 5) % cities.length], second, b)]
  if (Math.floor(n / 2) % 2) rows.reverse()
  const [left, right] = rows
  const expected = left.score > right.score ? left.city : right.city
  const unit = relative ? '%' : ''
  const scale = 192 / Math.max(...rows.flatMap(r => [r.start, r.end]))
  return {
    question: `Which city saw the larger ${relative ? 'percentage' : 'absolute'} ${change} in ${metric.toLowerCase()}?`,
    context: `${metric} ${decrease ? 'fell' : 'rose'} from ${left.start} to ${left.end} in ${left.city} and from ${right.start} to ${right.end} in ${right.city}. Return the city name.`,
    expected,
    proof: `${relative ? 'Divide each change by its starting value.' : 'Compare the two differences.'} The ${change} was ${left.score}${unit} in ${left.city} and ${right.score}${unit} in ${right.city}.`,
    demo: { answer: expected, explanation: '' },
    diagram: revealed => <>
      {rows.map(({ city, start, end, score }, i) => {
        const winner = revealed && city === expected
        return (
          <g key={city} transform={`translate(0 ${25 + 56 * i})`} fill={winner ? good : 'var(--ink)'}>
            <text x="14" textAnchor="start">{city}</text>
            <text x="206" textAnchor="end">{start} → {end}</text>
            {revealed && <text x="96" className={winner ? 'ev-answer' : undefined}>{decrease ? '−' : '+'}{score}{unit}</text>}
            <rect x="14" y="9" width={start * scale} height="6" rx="3" fill={line} />
            <rect x="14" y="19" width={end * scale} height="6" rx="3" />
          </g>
        )
      })}
    </>,
  }
}

const pattern: VariantFactory = n => {
  const seed = Math.ceil(n / 5)
  const step = 3 + seed % 7
  const rules = [
    { terms: [seed], rule: `Add ${step} each time`, next: (v: number) => v + step, formula: `+ ${step}` },
    { terms: [99 - seed], rule: `Subtract ${step} each time`, next: (v: number) => v - step, formula: `− ${step}` },
    { terms: [seed], rule: `Double, then add ${step}`, next: (v: number) => 2 * v + step, formula: `× 2 + ${step}` },
    { terms: [seed + 11], rule: `Double, then subtract ${step}`, next: (v: number) => 2 * v - step, formula: `× 2 − ${step}` },
    { terms: [seed, seed + step], rule: 'Add the previous two numbers', next: (v: number, prior: number) => v + prior },
  ]
  const { rule, terms, next, formula: operation } = rules[(n - 1) % rules.length]
  while (terms.length < 4) terms.push(next(terms.at(-1)!, terms.at(-2) ?? 0))
  const answer = String(next(terms[3], terms[2]))
  const formula = operation ? `${terms[3]} ${operation}` : `${terms[2]} + ${terms[3]}`
  const proof = `${formula} = ${answer}.`
  return {
    question: `Which number follows ${terms[3]}?`,
    context: `The sequence begins ${terms.join(', ')}. ${rule} to get the next term.`,
    expected: answer,
    proof,
    demo: { answer, explanation: proof },
    diagram: revealed => <>
      {[...terms, revealed ? answer : '?'].map((value, i) => (
        <g key={i} transform={`translate(${26 + 42 * i} 36)`} className={revealed && i === 4 ? 'ev-answer' : undefined}>
          <rect x="-18" width="36" height="36" rx="6" fill="var(--soft)" />
          <text y="23">{value}</text>
        </g>
      ))}
      <text x="110" y="101" fontSize="12" fill={muted} className={revealed ? 'ev-answer' : undefined}>
        {revealed ? proof : rule}
      </text>
    </>,
  }
}

export const numeric = { spatial, arithmetic, analysis, pattern }
