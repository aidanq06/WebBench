// Scripted examples for the prototype. Each response includes a separate grading note.
function webbenchCases() {
  return [
    {
      id: 'spatial',
      group: 'Reasoning',
      name: 'Spatial reasoning',
      question: 'Which square do you land on?',
      context: 'Columns run A to D from left to right. Rows run 1 to 4 from top to bottom. Start at B3, move up twice, then right once.',
      reasoning: ['Two steps up take me from B3 to B1.', 'One step right takes me to C1.'],
      answer: 'C1',
      alternative: {
        reasoning: ['Moving up takes me to B2.', 'One step right lands on C2.'],
        answer: 'C2',
        proof: 'C2 is one row short of the second upward move.'
      },
      expected: 'C1',
      proof: 'The three moves visit B2, B1 and C1 in order.'
    },
    {
      id: 'arithmetic',
      group: 'Quantitative',
      name: 'Arithmetic',
      question: 'How much do you pay?',
      context: 'Buy three notebooks at $4 each. A single $2 coupon applies to the whole order. There is no tax.',
      reasoning: ['Three notebooks cost $12.', 'The coupon takes $2 off that total.'],
      answer: '$10',
      alternative: {
        reasoning: ['The coupon brings each notebook down to $2.', 'Three at that price cost $6.'],
        answer: '$6',
        proof: 'The $2 coupon applies once to the $12 order, leaving $10 to pay.'
      },
      expected: '$10',
      proof: 'Three items at $4 total $12 before the single $2 discount.'
    },
    {
      id: 'ordering',
      group: 'Reasoning',
      name: 'Logical ordering',
      question: 'Who finished first, second and third?',
      context: 'Ada finished after Bo. Cy finished before Bo. List the three names in finish order, separated by commas.',
      reasoning: ['Cy finished ahead of Bo.', 'Ada came after Bo, putting Bo in the middle.'],
      answer: 'Cy, Bo, Ada',
      alternative: {
        reasoning: ['Cy finished before Bo, so I’ll put Cy first.', 'I’ll place Ada between Cy and Bo.'],
        answer: 'Cy, Ada, Bo',
        proof: 'This order puts Ada ahead of Bo, although Ada finished after Bo.'
      },
      expected: 'Cy, Bo, Ada',
      proof: 'Only this order places Cy before Bo and Ada after Bo.'
    },
    {
      id: 'extraction',
      group: 'Language',
      name: 'Data extraction',
      question: 'What is the tracking ID?',
      context: 'Order 4721 shipped May 8. Tracking ID ZX-804. Estimated arrival May 12. Return only the tracking ID.',
      reasoning: ['4721 identifies the order.', 'The tracking label gives ZX-804.'],
      answer: 'ZX-804',
      alternative: {
        reasoning: ['The shipping notice opens with order 4721.', 'I’ll use that number to track the package.'],
        answer: '4721',
        proof: '4721 is the order number and the tracking field contains ZX-804.'
      },
      expected: 'ZX-804',
      proof: 'ZX-804 matches the text immediately after “Tracking ID”.'
    },
    {
      id: 'scheduling',
      group: 'Practical',
      name: 'Scheduling',
      question: 'When can they first meet for 30 minutes?',
      context: 'Find a start time between 9 AM and noon. Maya is busy 9:00–9:45 and 10:00–10:45. Leo is busy 9:30–10:30 and 11:30–noon.',
      reasoning: ['Leo is free at 10:30, but Maya is still busy.', 'Both are free from 10:45 to 11:30.'],
      answer: '10:45 AM',
      alternative: {
        reasoning: ['Maya’s first meeting ends at 9:45.', 'Leo is free at 10:30, leaving time before his next meeting.'],
        answer: '10:30 AM',
        proof: 'The first 15 minutes overlap Maya’s meeting, which ends at 10:45 AM.'
      },
      expected: '10:45 AM',
      proof: 'Their combined meetings cover 9:00–10:45 AM, followed by 45 free minutes.'
    },
    {
      id: 'code',
      group: 'Reasoning',
      name: 'Code tracing',
      question: 'What does this Python code print?',
      context: 'print(sum([3, 8, 2, 5][::2]))',
      reasoning: ['The slice starts at index 0 and steps by two.', 'That picks 3 and 2, which add up to 5.'],
      answer: '5',
      alternative: {
        reasoning: ['I’ll take every second item, starting with the second.', 'That gives 8 plus 5.'],
        answer: '13',
        proof: 'The slice starts at index 0, so it selects 3 and 2.'
      },
      expected: '5',
      proof: 'The values at indices 0 and 2 sum to 5.'
    },
    {
      id: 'instructions',
      group: 'Language',
      name: 'Instruction following',
      question: 'Which words match both rules?',
      context: 'From pear, plum, kiwi, peach, lime, keep only four-letter words starting with p. Preserve the original order and separate the words with commas.',
      reasoning: ['Pear, plum and peach start with p.', 'Peach has five letters, leaving pear and plum.'],
      answer: 'pear, plum',
      alternative: {
        reasoning: ['I’ll keep words that start with p.', 'Pear, plum and peach appear in that order.'],
        answer: 'pear, plum, peach',
        proof: 'Peach has five letters and exceeds the four-letter limit.'
      },
      expected: 'pear, plum',
      proof: 'Exactly pear and plum satisfy both rules in the requested order.'
    },
    {
      id: 'analysis',
      group: 'Quantitative',
      name: 'Data analysis',
      question: 'Which city had higher percentage growth?',
      context: 'Sales rose from 20 to 30 in Oslo and from 50 to 65 in Rome. Return the city name.',
      reasoning: ['Oslo gained 10 on a base of 20, or 50%.', 'Rome gained 15 on a base of 50, or 30%.'],
      answer: 'Oslo',
      alternative: {
        reasoning: ['Oslo gained 10 sales.', 'Rome gained 15, the larger increase.'],
        answer: 'Rome',
        proof: 'Rome gained more sales, but its 30% growth trails Oslo’s 50%.'
      },
      expected: 'Oslo',
      proof: 'Dividing each gain by its starting value gives Oslo 50% and Rome 30%.'
    },
    {
      id: 'memory',
      group: 'Language',
      name: 'Recall',
      question: 'Which gate should I go to now?',
      context: 'First message — “My flight leaves from B12.” Second message — “They moved us to C8.” Third message — “My seat is still 14A.” Return only the gate.',
      reasoning: ['The gate changed from B12 to C8.', 'The last message only mentions a seat.'],
      answer: 'C8',
      alternative: {
        reasoning: ['The first message names gate B12.', 'The seat stayed the same, so I’ll keep the original gate.'],
        answer: 'B12',
        proof: 'The second message replaces gate B12 with C8.'
      },
      expected: 'C8',
      proof: 'C8 is the latest gate assignment and 14A is a seat.'
    },
    {
      id: 'tool',
      group: 'Practical',
      name: 'Tool selection',
      question: 'Which tool should the assistant call?',
      context: '“Check whether I’m free at 2 PM tomorrow. Leave my calendar unchanged.” Choose one tool from list_events, create_event and move_event.',
      reasoning: ['Checking availability requires reading existing events.', 'Listing events leaves the calendar unchanged.'],
      answer: 'list_events',
      alternative: {
        reasoning: ['The request specifies a time for tomorrow.', 'I’ll reserve that slot by creating an event.'],
        answer: 'create_event',
        proof: 'Creating an event changes the calendar and violates the read-only request.'
      },
      expected: 'list_events',
      proof: 'Only list_events reads the schedule without changing it.'
    },
    {
      id: 'pattern',
      group: 'Quantitative',
      name: 'Sequences',
      question: 'What number comes next?',
      context: 'The sequence begins 3, 7, 15, 31. Each term is twice the previous term plus one.',
      reasoning: ['Doubling 31 gives 62.', 'Adding one gives 63.'],
      answer: '63',
      alternative: {
        reasoning: ['Each number is roughly double the previous one.', 'Twice 31 gives 62.'],
        answer: '62',
        proof: '62 is the doubled value before the required addition of one.'
      },
      expected: '63',
      proof: 'The stated rule gives 2 × 31 + 1 = 63.'
    },
    {
      id: 'format',
      group: 'Practical',
      name: 'Structured output',
      question: 'Can you turn the order into JSON?',
      context: 'Order three pens. Return one JSON object with exactly two fields. Use item for the singular product name in lowercase and qty for the quantity as a number.',
      reasoning: ['The singular product name is pen.', 'I’ll use the number 3 for qty.'],
      answer: '{"item":"pen","qty":3}',
      alternative: {
        reasoning: ['The item is pen and the quantity is three.', 'I’ll put both values in quotes.'],
        answer: '{"item":"pen","qty":"3"}',
        proof: 'The quoted quantity is a string and the requested type is a number.'
      },
      expected: '{"item":"pen","qty":3}',
      proof: 'The object contains exactly two fields with the requested values and types.'
    }
  ];
}

if (typeof module !== 'undefined' && module.exports) module.exports = webbenchCases;
