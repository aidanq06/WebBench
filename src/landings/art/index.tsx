import { memo, type ComponentType } from 'react'
import type { ArtProps } from './types'
import { DrawingFrame, type DrawingProps } from './DrawingFrame'
import { Original } from './Original'
import { Orbit, Lumen, Halftone, Refraction } from './Fields'
import { Bauhaus, Pixel, Stickers, Stencil } from './Graphics'
import { Loop, Type, Keys, Constellation } from './Marks'
import { Fold } from './Fold'
import { Monolith, Porcelain, Exploded } from './Sculptures'
import { Blueprint, Naturalist, Draft, Kinetics } from './Studies'

// Stable URL keys also determine the order of the illustration picker.
export const illustrations = {
  fold: { label: 'Fold', Draw: Fold },
  orbit: { label: 'Orbit', Draw: Orbit },
  bauhaus: { label: 'Bauhaus', Draw: Bauhaus },
  naturalist: { label: 'Naturalist', Draw: Naturalist },
  porcelain: { label: 'Porcelain', Draw: Porcelain },
  pixel: { label: 'Pixel', Draw: Pixel },
  exploded: { label: 'Exploded', Draw: Exploded },
  lumen: { label: 'Lumen', Draw: Lumen },
  kinetics: { label: 'Kinetics', Draw: Kinetics },
  draft: { label: 'Draft', Draw: Draft },
  monolith: { label: 'Monolith', Draw: Monolith },
  halftone: { label: 'Halftone', Draw: Halftone },
  keys: { label: 'Keys', Draw: Keys },
  constellation: { label: 'Constellation', Draw: Constellation },
  stickers: { label: 'Stickers', Draw: Stickers },
  refraction: { label: 'Refraction', Draw: Refraction },
  type: { label: 'Type', Draw: Type },
  stencil: { label: 'Stencil', Draw: Stencil },
  loop: { label: 'Loop', Draw: Loop },
  blueprint: { label: 'Blueprint', Draw: Blueprint },
  original: { label: 'Original', Draw: Original },
} satisfies Record<string, { label: string; Draw: ComponentType<ArtProps> }>

export type Art = keyof typeof illustrations
export const artKeys = Object.keys(illustrations) as Art[]
export const defaultArt: Art = 'fold'

export function isArt(value: unknown): value is Art {
  return typeof value === 'string' && Object.hasOwn(illustrations, value)
}

export function resolveArt(query: string | null, saved: string | null): Art {
  return isArt(query) ? query : isArt(saved) ? saved : defaultArt
}

export const Illustration = memo(function Illustration({ art = defaultArt, ...props }: DrawingProps) {
  return <DrawingFrame {...props} art={art} Draw={illustrations[art].Draw} />
})
