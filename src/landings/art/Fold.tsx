import type { ArtProps } from './types'

const paper = 'var(--paper)'
const ink = 'currentColor'

export function Facet({ d, tone = 0 }: { d: string; tone?: number }) {
  return <path d={d} fill={ink} fillOpacity={tone} />
}

// Folded paper, with each plane shaded according to its inclination.
export function Fold({ group }: ArtProps) {
  switch (group) {
    case 'Reasoning': // Crane
      return <g className="fold-crane" strokeWidth={1.25}>
        <Facet d="M54 77 38 29 47 36 76 73Z" tone={.23} />
        <Facet d="M38 29 20 43 43 38Z" />
        <Facet d="M47 36 54 77 38 29Z" tone={.34} />
        <g className="fold-trail-far">
          <Facet d="M64 73 55 16 89 67Z" tone={.1} />
        </g>
        <Facet d="M80 64 130 34 99 77Z" tone={.12} />
        <Facet d="M130 34 91 82 79 77Z" tone={.35} />
        <path d="M54 77 69 58 88 59 99 77 75 96Z" fill={paper} />
        <path className="fold-trail-near" d="M54 77 113 14 88 66Z" fill={paper} />
        <Facet d="M54 77 88 66 99 77Z" tone={.36} />
        <path d="M54 77 99 77 39 105Z" fill={paper} />
        <Facet d="M39 105 78 77 99 77Z" tone={.18} />
      </g>
    case 'Language': // Correspondence
      return <g transform="rotate(-10 75 60)">
        <Facet d="M29 47 75 14 121 47 121 96 29 96Z" tone={.19} />
        <g className="art-lift">
          <g className="fold-trail-letter">
            <path d="M43 29H107V85H43Z" fill={paper} />
            <path className="fold-writing" d="M54 40H72M54 49H95M54 55H93M54 61H81" />
            <path d="M43 29V85H107V29L101 79H49Z" fill={ink} opacity={.08} stroke="none" />
          </g>
        </g>
        <path d="M29 47 75 76 121 47V96H29Z" fill={paper} />
        <Facet d="M29 47 75 76 121 47V96H29Z" tone={.09} />
        <Facet d="M29 96 67 71 83 71 121 96 75 80Z" tone={.24} />
        <path d="M29 96 75 68 121 96Z" fill={paper} />
      </g>
    case 'Quantitative': // Icosahedron
      return <g className="fold-trail-turn">
        <g transform="rotate(10 75 60)">
          <Facet d="M75 11 116 35 116 84 75 109 34 84 34 35Z" />
          <Facet d="M34 35 75 11 75 29Z" tone={.15} />
          <Facet d="M75 29 116 35 75 11Z" tone={.06} />
          <Facet d="M116 35 105 77 75 29Z" tone={.23} />
          <Facet d="M75 29 45 77 34 35Z" tone={.09} />
          <Facet d="M45 77 105 77 75 29Z" />
          <Facet d="M34 35 45 77 34 84Z" tone={.22} />
          <Facet d="M116 35 105 77 116 84Z" tone={.48} />
          <Facet d="M34 84 45 77 75 109Z" tone={.13} />
          <Facet d="M75 109 105 77 116 84Z" tone={.28} />
          <Facet d="M45 77 75 109 105 77Z" tone={.4} />
        </g>
      </g>
    case 'Practical': // A route across a concertina map
      return <g transform="rotate(6 75 60)">
        <Facet d="M25 38 58 24V85L25 99Z" tone={.04} />
        <Facet d="M58 24 92 38V99L58 85Z" tone={.19} />
        <Facet d="M92 38 125 24V85L92 99Z" />
        <path d="M25 64 58 49 92 63 125 48M25 84 58 69 92 83 125 68M42 31V92M108 31V92"
          strokeOpacity={.25} />
        <path className="fold-trail-route" d="M37 78 52 57 76 77 101 55" strokeDasharray="3 4" strokeWidth={2} />
        <path className="fold-route-ink" d="M37 78 52 57 76 77 101 55" pathLength="100" strokeDasharray="100" strokeWidth={3} />
        <ellipse className="fold-route-pulse" cx="103" cy="55" rx="19" ry="9" strokeWidth="2" />
        <circle cx={37} cy={78} r={3.5} fill={ink} />
        <g className="art-lift">
          <g className="fold-trail-pin">
            <path d="M103 55 89 31A16 16 0 1 1 117 31Z" fill={paper} />
            <Facet d="M103 55V7A16 16 0 0 1 117 31Z" tone={.23} />
            <circle cx={103} cy={23} r={6} fill={ink} />
          </g>
        </g>
      </g>
  }
}
