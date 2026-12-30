import { question } from '../../bench/bank'
import { tests, type TestCase } from '../../bench/suite'

// Keep the walkthrough independent of the draw for the next benchmark.
// The diagram and short captions are timed to one fixed question per category.
function example(id: TestCase['id'], variant: number, captions: [string, string, string]) {
  const test = question(tests.find(skill => skill.id === id)!, variant)
  return { test, captions: [...captions, test.expected] }
}

export const examples = [
  example('spatial', 9, [
    'Start at A1 and follow the arrows.',
    'Move one square right to B1.',
    'Go down two squares to B3.',
  ]),
  example('extraction', 12, [
    'Read the four codes on the label.',
    'Look for the row marked “Tracking ID”.',
    'Copy the code, including the hyphen.',
  ]),
  example('arithmetic', 5, [
    'Each candle costs $6.',
    'Three candles cost $18.',
    'Subtract the $1 coupon once.',
  ]),
  example('scheduling', 12, [
    'Shaded times are already booked.',
    'The gap at 10 is only 15 minutes.',
    'At 10:30, both have 45 minutes free.',
  ]),
]
