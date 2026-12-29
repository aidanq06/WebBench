export const studies = {
  shuffle: { name: 'Shuffle', detail: 'One drawing moves at a time, in random order.' },
  turn: { name: 'Facet turn', detail: 'The solid turns one face, then rests.' },
  flight: { name: 'Flight', detail: 'The crane lifts, beats its wings and lands.' },
  letter: { name: 'Letter', detail: 'A note rises and its lines fill in.' },
  route: { name: 'Waypoint', detail: 'The route leads to a bouncing pin.' },
  iris: { name: 'Iris', detail: 'Paper blades open and turn on the divider.' },
  trail: { name: 'Paper trail', detail: 'One small gesture from each drawing.' },
  orbit: { name: 'Satellite', detail: 'A single orbit around a paper sphere.' },
  sand: { name: 'Hourglass', detail: 'The glass flips as the sand runs out.' },
  fan: { name: 'Fan', detail: 'Thin frames twist apart, then realign.' },
  drift: { name: 'Drift', detail: 'The solid turns slowly without stopping.' },
  still: { name: 'Still', detail: 'The original layout with no idle motion.' },
}

export type Motion = keyof typeof studies
export const motionKeys = Object.keys(studies) as Motion[]

export function resolveMotion(value: string | null): Motion | undefined {
  if (value && Object.hasOwn(studies, value)) return value as Motion
}

export function stepMotion(current: Motion, by: 1 | -1) {
  return motionKeys[(motionKeys.indexOf(current) + by + motionKeys.length) % motionKeys.length]
}
