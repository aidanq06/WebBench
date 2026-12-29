import type { VariantFactory } from '../suite'

const muted = 'var(--muted)'
const good = 'var(--good)'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const scripted = (answer: string) => ({ answer, explanation: '' })
const label = (text: string) => text[0].toUpperCase() + text.slice(1)

function rotate<T>(items: T[], n: number) {
  const start = n % items.length
  return [...items.slice(start), ...items.slice(0, start)]
}

const people = 'Ivy Sam Luz Leo Ana Kai Sue Eli Kim Max Ali Ren Zoe Ben May Ari Uma Gus Lin Noa'.split(' ')
// Each pair of expressions describes the same comparison in opposite directions.
const comparisons = [
  ['finished before', 'finished after', 'Who finished the race first, second and third?', 'First → Last'],
  ['is taller than', 'is shorter than', 'What is the order from tallest to shortest?', 'Tall → Short'],
  ['is older than', 'is younger than', 'What is the order from oldest to youngest?', 'Old → Young'],
  ['scored more than', 'scored less than', 'How do the players rank from highest to lowest score?', 'High → Low'],
  ['arrived before', 'arrived after', 'In what order did the guests arrive?', 'Early → Late'],
  ['ran faster than', 'ran slower than', 'How do the runners rank from fastest to slowest?', 'Fast → Slow'],
  ['spoke before', 'spoke after', 'In what order did the speakers present?', 'First → Last'],
  ['read more books than', 'read fewer books than', 'Who read the most books, the second most and the fewest?', 'Most → Fewest'],
  ['sat to the left of', 'sat to the right of', 'Who sat in the row from left to right?', 'Left → Right'],
  ['spent less than', 'spent more than', 'Who spent the least, the second most and the most?', 'Least → Most'],
]

const ordering: VariantFactory = n => {
  const [forward, reverse, question, direction] = comparisons[(n - 1) % comparisons.length]
  const [a, b, c] = [0, 3 + Math.floor(n / 20), 10 + Math.floor((n - 1) / 10)]
    .map(offset => people[(n + offset) % people.length])
  const pairs = rotate([[a, b], [b, c]], n)
  const clues = pairs.map(([left, right], i) => (n >> (i + 1)) % 2
    ? `${right} ${reverse} ${left}.`
    : `${left} ${forward} ${right}.`)
  const expected = [a, b, c].join(', ')
  return {
    question, context: clues.join(' ') + ' Return the three names separated by commas.',
    expected, proof: `${a} ${forward} ${b}, and ${b} ${forward} ${c}.`, demo: scripted(expected),
    diagram: revealed => <>
      {pairs.map(([left, right], i) => (
        <g key={left} transform={`translate(0 ${12 + i * 35})`}>
          <rect x={28} width={56} height={27} rx={7} fill="var(--soft)" />
          <rect x={136} width={56} height={27} rx={7} fill="var(--soft)" />
          <text x={56} y={18}>{left}</text>
          <text x={164} y={18}>{right}</text>
          <path d="M94 13h32m-4-4 4 4-4 4" fill="none" stroke={revealed ? good : muted} strokeWidth={1.4} />
        </g>
      ))}
      <text x={110} y={104} fill={muted} className={revealed ? 'ev-answer' : undefined}>
        {revealed ? [a, b, c].join(' → ') : direction}
      </text>
    </>,
  }
}

const documents = [
  ['Library slip', 'loan ID', 'book ID', 'member ID', 'shelf code'],
  ['Delivery label', 'order ID', 'tracking ID', 'depot code', 'pickup code'],
  ['Festival pass', 'pass ID', 'stage code', 'wristband ID', 'entry code'],
  ['Repair ticket', 'ticket ID', 'part ID', 'shop code', 'device ID'],
  ['Museum receipt', 'tour code', 'ticket ID', 'gallery code', 'locker ID'],
  ['Course enrollment', 'class code', 'student ID', 'section ID', 'campus code'],
  ['Studio booking', 'booking ID', 'studio ID', 'session ID', 'access code'],
  ['Train ticket', 'ticket ID', 'route code', 'station code', 'fare code'],
  ['Equipment rental', 'rental ID', 'asset ID', 'customer ID', 'return code'],
  ['Stock record', 'batch ID', 'bin code', 'product ID', 'vendor ID'],
]

const extraction: VariantFactory = n => {
  const [title, ...fields] = documents[(n - 1) % documents.length]
  const target = fields[(n + Math.floor(n / documents.length)) % fields.length]
  const rows = rotate(fields, Math.floor(n / 4)).map((field, i) => {
    const prefix = alphabet[(n + 7 * i) % alphabet.length] + alphabet[(n * 3 + i) % alphabet.length]
    return { field, value: `${prefix}-${100 + (n * 61 + i * 127) % 900}` }
  })
  const expected = rows.find(row => row.field === target)!.value
  return {
    question: `What is the ${target}?`,
    context: `${title} — ${rows.map(row => row.field + ' ' + row.value).join(', ')}. Copy the code exactly.`,
    expected, proof: `The ${target} field contains ${expected}.`, demo: scripted(expected),
    diagram: revealed => <>
      {rows.map(({ field, value }, i) => (
        <g key={field} transform={`translate(0 ${24 + i * 28})`}>
          {revealed && field === target && <rect className="ev-answer" x={10} y={-13} width={200} height={26} rx={6} />}
          <text x={20} y={4} textAnchor="start" fill={muted}>{label(field)}</text>
          <text x={200} y={4} textAnchor="end" className={revealed && field === target ? 'ev-answer' : undefined}>
            {value}
          </text>
        </g>
      ))}
    </>,
  }
}

// Each pool provides five matches, plus a near miss with the wrong length.
const filters = [
  ['start with', 's', 'sand sail song seat star', 'stone'],
  ['end with', 't', 'boat foot heat salt coat', 'cat'],
  ['contain', 'e', 'melon stone berry peach lemon', 'red'],
  ['start with', 'b', 'bean bike bell bird book', 'bag'],
  ['end with', 'd', 'bird hand road wind wood', 'red'],
  ['contain', 'i', 'kite rain mint lime dish', 'light'],
  ['start with', 'p', 'peach plane plant point plate', 'pear'],
  ['end with', 'k', 'book milk rock desk fork', 'oak'],
  ['contain', 'u', 'cloud mouse fruit brush house', 'sun'],
  ['end with', 'n', 'train ocean cabin lemon melon', 'sun'],
]
const vocabulary = [...new Set(filters.flatMap(([, , pool]) => pool.split(' ')))]

const instructions: VariantFactory = n => {
  const [rule, letter, pool, nearMiss] = filters[(n - 1) % filters.length]
  const matches = pool.split(' ')
  const length = matches[0].length
  const others = vocabulary.filter(word => word.length === length && !word.includes(letter))
  // Five rotations at each of two distances enumerate all ten distinct pairs.
  const round = Math.floor((n - 1) / filters.length)
  const [a, b, c] = rotate(matches, round)
  const [x, y] = rotate(others, n + round)
  const words = rotate([a, x, round < 5 ? b : c, nearMiss, y], n + round)
  const selected = words.filter(word => matches.includes(word))
  const expected = selected.join(', ')
  return {
    question: `Which ${length}-letter words ${rule} “${letter}”?`,
    context: `The list is ${words.join(', ')}. Keep the original order and separate the matches with commas.`,
    expected, proof: `Only “${selected[0]}” and “${selected[1]}” have ${length} letters and ${rule} “${letter}”.`,
    demo: scripted(expected),
    diagram: revealed => <>
      {words.map((word, i) => (
        <g key={word} transform={`translate(${i < 3 ? 42 + i * 68 : 76 + (i - 3) * 68} ${i < 3 ? 24 : 72})`}
          className={revealed && matches.includes(word) ? 'ev-answer' : undefined}>
          <rect x={-31} width={62} height={36} rx={7} fill="var(--soft)" />
          <text y={23}>{word}</text>
        </g>
      ))}
    </>,
  }
}

const updates = [
  ['Airport', 'gate', 'seat'], ['Station', 'platform', 'car'], ['Hotel', 'room', 'locker'],
  ['Workshop', 'table', 'group'], ['Office', 'desk', 'zone'], ['Concert', 'section', 'row'],
  ['Campus', 'classroom', 'group'], ['Market', 'stall', 'aisle'], ['Garage', 'bay', 'level'],
  ['Conference', 'hall', 'booth'],
]
const locationCode = (i: number) => alphabet[i % alphabet.length] + (1 + i * 7 % 31)
// Interleave two revisions of each field. Neither the row order nor the wording identifies the answer.
const positions = [[0, 1], [1, 3], [0, 2], [2, 3], [1, 2], [0, 3]]

const memory: VariantFactory = n => {
  const [title, ...fields] = updates[(n - 1) % updates.length]
  const round = Math.floor((n - 1) / updates.length)
  const [item, other] = rotate(fields, round)
  const [initial, latest] = positions[(n + round) % positions.length]
  const rows = rotate([0, 1, 2, 3], n).map((offset, i) => [
    i === initial || i === latest ? item : other,
    locationCode(4 * n + offset),
  ])
  const original = rows[initial][1]
  const expected = rows[latest][1]
  const messages = rows.map(([field, code]) => `My ${field} is ${code}.`)
  return {
    question: `What is my current ${item}?`,
    context: `${title} updates, oldest first. ${messages.join(' ')} Return the code only.`,
    expected, proof: `The latest ${item} update replaces ${original} with ${expected}.`, demo: scripted(expected),
    diagram: revealed => <>
      <path d="M24 21v90" stroke="var(--line)" />
      {rows.map(([field, value], i) => (
        <g key={value} transform={`translate(0 ${21 + i * 30})`}>
          <circle cx={24} r={revealed && i === latest ? 5 : 3} fill={revealed && i === latest ? good : muted} />
          <text x={42} y={4} textAnchor="start" fill={muted}>{label(field)}</text>
          <text x={196} y={4} textAnchor="end" className={revealed && i === latest ? 'ev-answer' : undefined}>{value}</text>
          {revealed && i === initial && <path d="M164 0h34" className="ev-trace" stroke={muted} pathLength={1} />}
        </g>
      ))}
    </>,
  }
}

export const language = { ordering, extraction, instructions, memory }
