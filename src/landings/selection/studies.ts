export const selectionStudies = {
  checks: { name: 'Checks', detail: 'One checkbox per category.' },
  split: { name: 'Split', detail: 'Tap the tile to toggle, the count to edit.' },
  switches: { name: 'Switches', detail: 'Turn groups of three on or off.' },
  actions: { name: 'Actions', detail: 'See how many tests a tap changes.' },
  details: { name: 'Details', detail: 'Review a group before applying edits.' },
  tally: { name: 'Tally', detail: 'Track the total and undo a change.' },
  checklist: { name: 'Checklist', detail: 'Show all twelve tests by name.' },
  focus: { name: 'Focus', detail: 'Edit one group at a time.' },
  solo: { name: 'Solo', detail: 'Choose one category or all twelve tests.' },
  original: { name: 'Original', detail: 'The current home page.' },
}

export type SelectionStudy = keyof typeof selectionStudies
export const selectionKeys = Object.keys(selectionStudies) as SelectionStudy[]

export function resolveSelectionStudy(value: string | null): SelectionStudy | undefined {
  if (value && Object.hasOwn(selectionStudies, value)) return value as SelectionStudy
}

export function stepSelectionStudy(current: SelectionStudy, by: 1 | -1) {
  return selectionKeys[(selectionKeys.indexOf(current) + by + selectionKeys.length) % selectionKeys.length]
}
