import type { ComponentType } from 'react'
import type { LandingProps } from './controls'
import { homeLayout } from './home'
import { Gallery } from './Gallery'
import { Proof } from './Proof'
import { ProofList } from './ProofList'
import { ProofPreview } from './ProofPreview'
import { ProofStudio, studioWith } from './ProofStudio'
import { Quiet } from './studio/Quiet'
import { Families } from './studio/Families'
import { Dial } from './studio/Dial'
import { Focus } from './studio/Focus'
import { Sentence } from './Sentence'
import { Letter } from './Letter'
import { Composer } from './Composer'
import { Atlas } from './Atlas'
import { Deck } from './Deck'
import './landings.css'

export const studioSelectors = {
  'studio-quiet': { label: 'Quiet', Component: studioWith(Quiet) },
  'studio-families': { label: 'Families', Component: studioWith(Families) },
  'studio-dial': { label: 'Dial', Component: studioWith(Dial) },
  'studio-focus': { label: 'Focus', Component: studioWith(Focus) },
}

// Add a component here to make it available in the layout menu and by URL.
export const layouts = {
  [homeLayout.key]: homeLayout,
  ...studioSelectors,
  'proof-studio': { label: 'Proof Studio', Component: ProofStudio },
  gallery: { label: 'Gallery', Component: Gallery },
  proof: { label: 'Proof', Component: Proof },
  'proof-list': { label: 'Proof List', Component: ProofList },
  'proof-preview': { label: 'Proof Preview', Component: ProofPreview },
  sentence: { label: 'Sentence', Component: Sentence },
  letter: { label: 'Letter', Component: Letter },
  composer: { label: 'Composer', Component: Composer },
  atlas: { label: 'Atlas', Component: Atlas },
  deck: { label: 'Deck', Component: Deck },
} satisfies Record<string, { label: string; Component: ComponentType<LandingProps> }>

export type Layout = keyof typeof layouts
export const defaultLayout: Layout = homeLayout.key

export function resolveLayout(query: string | null, saved: string | null): Layout {
  for (const key of [query, saved]) {
    if (key && Object.hasOwn(layouts, key)) return key as Layout
  }
  return defaultLayout
}
