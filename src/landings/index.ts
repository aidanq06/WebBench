import type { ComponentType } from 'react'
import type { LandingProps } from './controls'
import { Gallery } from './Gallery'
import { Proof } from './Proof'
import { ProofList } from './ProofList'
import { ProofPreview } from './ProofPreview'
import { ProofStudio } from './ProofStudio'
import { Sentence } from './Sentence'
import { Letter } from './Letter'
import { Composer } from './Composer'
import { Atlas } from './Atlas'
import { Deck } from './Deck'
import './landings.css'

// Add a component here to make it available in the layout menu and by URL.
export const layouts = {
  gallery: { label: 'Gallery', Component: Gallery },
  proof: { label: 'Proof', Component: Proof },
  'proof-list': { label: 'Proof List', Component: ProofList },
  'proof-preview': { label: 'Proof Preview', Component: ProofPreview },
  'proof-studio': { label: 'Proof Studio', Component: ProofStudio },
  sentence: { label: 'Sentence', Component: Sentence },
  letter: { label: 'Letter', Component: Letter },
  composer: { label: 'Composer', Component: Composer },
  atlas: { label: 'Atlas', Component: Atlas },
  deck: { label: 'Deck', Component: Deck },
} satisfies Record<string, { label: string; Component: ComponentType<LandingProps> }>

export type Layout = keyof typeof layouts
export const defaultLayout: Layout = 'proof-studio'
export const showLayoutMenu = true

export function resolveLayout(query: string | null, saved: string | null): Layout {
  for (const key of [query, showLayoutMenu ? saved : null]) {
    if (key && Object.hasOwn(layouts, key)) return key as Layout
  }
  return defaultLayout
}
