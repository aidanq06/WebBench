import { useId, type ComponentType, type ReactNode } from 'react'
import type { ArtProps } from './types'
import type { Art } from '.'

export type DrawingProps = Pick<ArtProps, 'group'> & { art?: Art; children?: ReactNode }

export function DrawingFrame({ art, group, Draw, children }: DrawingProps & { Draw: ComponentType<ArtProps> }) {
  const id = useId()
  return (
    <svg viewBox="0 0 150 120" aria-hidden="true" stroke="currentColor" strokeWidth="1.35"
      strokeLinecap="round" strokeLinejoin="round" fill="none" data-art={art}>
      <g key={art} className="art-print">{children ?? <Draw group={group} id={id} />}</g>
    </svg>
  )
}
