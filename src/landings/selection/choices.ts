import { tests, type TestCase } from '../../bench/suite'

export type Group = TestCase['group']
export type Category = ReturnType<typeof categoryFor>

export function categoryFor(group: Group, selection: readonly TestCase[]) {
  const items = tests.filter(test => test.group === group)
  const count = selection.filter(test => test.group === group).length
  const total = items.length
  const full = count === total
  const checked = full ? true : count ? 'mixed' as const : false
  // A partial group fills in the missing tests. Always keep the suite's run order.
  const next = tests.filter(test => test.group === group ? !full : selection.includes(test))
  return { group, items, count, total, full, checked, next, locked: !next.length }
}

export function toggleTest(test: TestCase, selection: readonly TestCase[]) {
  return tests.filter(item => item === test ? !selection.includes(item) : selection.includes(item))
}
