import type { VariantFactory } from '../suite'

const muted = 'var(--muted)'
const line = 'var(--line)'
const soft = 'var(--soft)'
const names = ['Maya', 'Leo', 'Iris', 'Kai', 'Luz', 'Omar', 'Sam', 'Tess', 'Jo', 'Ari']
const events = ['call', 'meeting', 'rehearsal', 'check-in', 'workshop', 'review']

const scheduling: VariantFactory = n => {
  // Each tick is a quarter hour. Leave a guaranteed opening between the early and late bookings.
  const i = n - 1
  const hour = 7 + i % 3
  const people = [names[i % 10], names[(i + 1 + Math.floor(i / 10) % 9) % 10]]
  const duration = 1 + Math.floor(i / 7) % 3
  const opening = 2 + i % 7
  const split = 1 + Math.floor(i / 3) % (opening - 1)
  const gap = Math.min(duration - 1, opening - split - 1, i % 4 - 1)
  const late = opening + duration + Math.floor(i / 6) % (12 - opening - duration)
  const busy = [[0, split], [split + gap, opening], [late, Math.min(12, late + 1 + i % 3)]]
  const rows = busy.map(([start, end], j) => ({ start, end, row: j === 2 ? Math.floor(i / 4) % 2 : j }))
  const time = (tick: number) => (hour + Math.floor(tick / 4)) + ':' + ['00', '15', '30', '45'][tick % 4]
  const schedule = people.map((person, row) => {
    const ranges = rows.filter(block => block.row === row).map(block => time(block.start) + '–' + time(block.end))
    return person + ' is busy ' + ranges.join(' and ') + '.'
  })
  const expected = time(opening) + ' AM'
  const x = (tick: number) => 47 + tick * 13
  return {
    question: `When can ${people.join(' and ')} first start a ${duration * 15}-minute ${events[i % events.length]}?`,
    context: `Use the window from ${hour} AM to ${hour === 9 ? 'noon' : hour + 3 + ' AM'}. ${schedule.join(' ')}`,
    expected,
    proof: `The first shared opening long enough runs from ${time(opening)} to ${time(late)} and lasts ${(late - opening) * 15} minutes.`,
    demo: { answer: expected, explanation: `Both schedules are clear for ${duration * 15} minutes starting at ${time(opening)}.` },
    diagram: revealed => <>
      {[0, 4, 8, 12].map(tick => <g key={tick}>
        <text x={x(tick)} y={18} fill={muted} fontSize={12}>{hour + tick / 4}</text>
        <path d={`M${x(tick)} 27v68`} stroke={line} />
      </g>)}
      {people.map((person, j) => <text key={person} x={3} y={48 + 34 * j} fontSize={12} fill={muted} textAnchor="start">{person}</text>)}
      {rows.map(({ start, end, row }, j) => <rect key={j} x={x(start)} y={33 + 34 * row}
        width={13 * (end - start)} height={22} rx={4} fill={line} />)}
      {revealed && <>
        <rect className="ev-answer" x={x(opening)} y={27} width={duration * 13} height={68} rx={5} />
        <text className="ev-answer" x={110} y={119}>{expected}</text>
      </>}
    </>,
  }
}

const slices: [string, number[]][] = [
  ['::2', [0, 2, 4]], ['1::2', [1, 3]], [':3', [0, 1, 2]], ['2:', [2, 3, 4]], ['1:4', [1, 2, 3]],
  ['1::3', [1, 4]], ['-2:', [3, 4]], ['::3', [0, 3]], [':4', [0, 1, 2, 3]], ['1:', [1, 2, 3, 4]],
]

const code: VariantFactory = n => {
  const i = n - 1
  const [slice, indices] = slices[i % slices.length]
  const operation = ['sum', 'min', 'max'][i % 3]
  const step = 2 + 3 * Math.floor(i / 19)
  const values = Array.from({ length: 5 }, (_, j) => 1 + (i * 8 + j * step) % 19)
  const picked = indices.map(j => values[j])
  const result = operation === 'min' ? Math.min(...picked) : operation === 'max' ? Math.max(...picked) : picked.reduce((a, b) => a + b)
  const equation = operation === 'sum' ? picked.join(' + ') : operation + '(' + picked.join(', ') + ')'
  return {
    question: `What does Python print with ${operation} and the slice [${slice}]?`,
    context: `print(${operation}([${values.join(', ')}][${slice}]))`,
    expected: String(result),
    proof: `The slice takes indices ${indices.join(', ')}. That gives ${equation} = ${result}.`,
    demo: { answer: String(result), explanation: `Applying ${operation} to the slice [${picked.join(', ')}] gives ${result}.` },
    diagram: revealed => <>
      {values.map((value, j) => <g key={j} transform={`translate(${26 + j * 42} 0)`}>
        <text y={26} fill={muted} fontSize={12}>{j}</text>
        <g className={revealed && indices.includes(j) ? 'ev-answer' : undefined}>
          <rect x={-18} y={36} width={36} height={36} rx={7} fill={soft} />
          <text y={59}>{value}</text>
        </g>
      </g>)}
      <text x={110} y={105} fill={muted} className={revealed ? 'ev-answer' : undefined}>
        {revealed ? equation + ' = ' + result : `${operation}(values[${slice}])`}
      </text>
    </>,
  }
}

type Scenario = {
  targets: string[]
  actions: [tool: string, request: string, purpose: string][]
}

const scenarios: Scenario[] = [
  {
    targets: ['violin lesson', 'design review', 'team lunch', 'weekly call'],
    actions: [
      ['list_events', 'When is my next @?', 'read the schedule'],
      ['create_event', 'Add a new @ on Monday at 3 PM.', 'add a calendar entry'],
      ['move_event', 'Reschedule my @ for Friday at 9 AM.', 'move an existing appointment'],
    ],
  },
  {
    targets: ['garden notes', 'trip ideas', 'book reviews', 'project plans'],
    actions: [
      ['open_note', 'Show me my @.', 'open a saved note'],
      ['share_note', 'Let Jo read my @.', 'share access to a note'],
      ['rename_note', 'Change the title of my @ to “Draft”.', 'change a note title'],
    ],
  },
  {
    targets: ['Mika', 'Nora', 'Luca', 'Ravi'],
    actions: [
      ['find_email', 'Find the last email from @.', 'search existing messages'],
      ['save_draft', 'Draft an email to @ and leave it unsent.', 'save an unsent message'],
      ['send_email', 'Email the approved agenda to @ now.', 'deliver the email'],
    ],
  },
  {
    targets: ['Lake Avenue', 'Oak Street', 'Main Station', 'Hill Road'],
    actions: [
      ['next_arrival', 'When does the next bus arrive at @?', 'look up arrival times'],
      ['plan_route', 'How do I get to @ from here by bus?', 'plan a trip'],
      ['save_stop', 'Add @ to my favorite bus stops.', 'save a stop'],
    ],
  },
  {
    targets: ['indie', 'jazz', 'piano', 'folk'],
    actions: [
      ['play_list', 'Start playing my @ playlist now.', 'start playback'],
      ['shuffle_list', 'Randomize the track order in my @ playlist.', 'shuffle the songs'],
      ['download_list', 'Make my @ playlist available offline.', 'store the tracks locally'],
    ],
  },
  {
    targets: ['reading', 'tea', 'stretching', 'study'],
    actions: [
      ['start_timer', 'Begin a 10-minute @ timer.', 'start a new timer'],
      ['pause_timer', 'Pause my @ countdown so I can resume it later.', 'suspend a timer'],
      ['read_timer', 'How long is left on the @ timer?', 'read the remaining time'],
    ],
  },
  {
    targets: ['sketch', 'map', 'poster', 'portrait'],
    actions: [
      ['rotate_image', 'Turn the @ 90 degrees clockwise.', 'rotate the image'],
      ['crop_image', 'Trim the edges of the @ to make it square.', 'crop the image'],
      ['resize_image', 'Scale the whole @ to 500 pixels wide.', 'resize the whole image'],
    ],
  },
  {
    targets: ['headphones', 'markers', 'books', 'towels'],
    actions: [
      ['search_store', 'Find @ for sale under $40.', 'search the catalog'],
      ['add_to_cart', 'Put the selected @ in my shopping cart.', 'add a product to the cart'],
      ['remove_from_cart', 'Take the @ out of my shopping cart.', 'remove a cart item'],
    ],
  },
  {
    targets: ['plant list', 'meal plan', 'itinerary', 'roster'],
    actions: [
      ['print_file', 'Make a paper copy of the @.', 'print a document'],
      ['copy_file', 'Save a duplicate of the @ in my folder.', 'duplicate a file'],
      ['zip_file', 'Compress the @ into a ZIP archive.', 'compress a file'],
    ],
  },
  {
    targets: ['lesson', 'recipe', 'interview', 'article'],
    actions: [
      ['translate_text', 'Write the @ in Spanish.', 'translate the text'],
      ['summarize_text', 'Give me the main points of the @.', 'summarize the text'],
      ['count_words', 'How many words are in the @?', 'count the words'],
    ],
  },
]

const tool: VariantFactory = n => {
  const i = n - 1
  const { targets, actions } = scenarios[i % scenarios.length]
  const round = Math.floor(i / scenarios.length)
  const [expected, request, purpose] = actions[round % actions.length]
  const target = targets[round % targets.length]
  const offset = (i * 2 + Math.floor(i / 3)) % 3
  const choices = [...actions.slice(offset), ...actions.slice(0, offset)].map(([name]) => name)
  return {
    question: 'Which tool fits this request?',
    context: `“${request.replace('@', target)}” Choose one tool from ${choices.join(', ')}.`,
    expected,
    proof: `Only ${expected} can ${purpose}.`,
    demo: { answer: expected, explanation: `I need a tool that can ${purpose}.` },
    diagram: revealed => <>
      {choices.map((name, j) => {
        const correct = revealed && name === expected
        return (
          <g key={name} transform={`translate(0 ${30 + j * 36})`} className={correct ? 'ev-answer' : undefined}>
            <rect x={13} y={-14} width={194} height={28} rx={7} fill={soft} />
            <text x={25} y={4} textAnchor="start" fontFamily="ui-monospace, monospace" fontSize={12}>{name}</text>
            {correct
              ? <path className="ev-trace" d="M180 0l4 4 8-9" pathLength={1} stroke="var(--good)" fill="none" strokeWidth={2} />
              : <path d="M179 0h12m-4-4 4 4-4 4" stroke={muted} strokeWidth={1.4} fill="none" />}
          </g>
        )
      })}
    </>,
  }
}

const products = ['mug', 'pen', 'book', 'lamp', 'ring', 'bag', 'hat', 'pencil', 'pin', 'pump',
  'fork', 'towel', 'bowl', 'plate', 'mat', 'ruler', 'folder', 'clip', 'card', 'kite']
const numberWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven']

const format: VariantFactory = n => {
  const i = n - 1
  const item = products[i % products.length]
  const round = Math.floor(i / products.length)
  const qty = 2 + (3 * i + round) % 10
  const order = [
    `Order ${numberWords[qty]} ${item}s.`,
    `Pack ${qty} ${item}s for pickup.`,
    `The quantity of ${item}s changed from ${qty + 2} to ${qty}.`,
    `The customer reserved ${numberWords[qty]} ${item}s for Friday.`,
    `A box holds ${qty} ${item}s. Record its contents.`,
  ][round]
  const expected = JSON.stringify({ item, qty })
  return {
    question: `How would you encode this order for ${item}s as JSON?`,
    context: `${order} Use exactly two fields. Set item to the lowercase singular product name and qty to its final quantity as a number.`,
    expected,
    proof: `The singular name is “${item}” and the numeric quantity is ${qty}.`,
    demo: { answer: n % 5 ? expected : JSON.stringify({ item, qty: String(qty) }), explanation: '' },
    diagram: revealed => <g fontFamily="ui-monospace, monospace" textAnchor="start">
      <text x={28} y={26} fill={muted}>{'{'}</text>
      {['item', 'qty'].map((key, j) => (
        <g key={key} transform={`translate(0 ${52 + 26 * j})`}>
          <text x={45}>"{key}":</text>
          <text x={108} fill={muted} className={revealed ? 'ev-answer' : undefined}>
            {revealed ? (j ? qty : `"${item}",`) : (j ? 'number' : 'string,')}
          </text>
        </g>
      ))}
      <text x={28} y={104} fill={muted}>{'}'}</text>
    </g>,
  }
}

export const practical = { scheduling, code, tool, format }
