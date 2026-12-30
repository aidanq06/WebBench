export const demoStudies = {
  studio: { name: 'Studio', detail: 'Follow the four drawings beside a worked example.' },
  ribbon: { name: 'Ribbon', detail: 'Choose a category above the question, beside the model dial.' },
  notebook: { name: 'Notebook', detail: 'Read each step as the diagram changes.' },
  stack: { name: 'Stack', detail: 'Flip through a set of illustrated question cards.' },
  outline: { name: 'Outline', detail: 'Open a question under its category.' },
}

export type Demo = keyof typeof demoStudies
export const demoKeys = Object.keys(demoStudies) as Demo[]

export function resolveDemo(value: string | null): Demo | undefined {
  if (value && Object.hasOwn(demoStudies, value)) return value as Demo
}

export function stepDemo(current: Demo, by: 1 | -1) {
  return demoKeys[(demoKeys.indexOf(current) + by + demoKeys.length) % demoKeys.length]
}
