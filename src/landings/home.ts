import { Notebook } from './walkthrough/Walkthrough'

// Keep the public entry independent of the private prototype registry.
export const homeLayout = { key: 'notebook', label: 'Notebook', Component: Notebook } as const
