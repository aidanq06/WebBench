import { Fold } from '../landings/art/Sculptures'
import '../landings/motion/flight.css'

const paper = 'var(--paper)'
const ink = 'currentColor'

// Draw the keys on a flat deck before projecting it into the scene.
const rows = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
  [1, 1, 1, 1.25, 5.5, 1.25, 1, 1, 1],
]

function Keyboard() {
  return rows.map((row, i) => {
    let x = 17
    return (
      <g key={i} transform={`translate(0 ${15 + i * 13})`}>
        {row.map((units, j) => {
          const left = x
          x += 12 * units
          return <rect key={j} x={left} width={12 * units - 2.2} height={10} rx={1.8} />
        })}
      </g>
    )
  })
}

export function LocalIllustration() {
  return (
    <svg className="about-drawing" viewBox="0 0 366 280" aria-hidden="true"
      stroke={ink} strokeWidth={1.35} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <g transform="matrix(1 .23 -.78 .4 134 156)">
        <rect x={4} y={16} width={202} height={137} rx={9} stroke="none" fill={ink} opacity={.07} />
        <rect x={7} y={10} width={202} height={137} rx={8} fill={paper} />
        <rect x={7} y={10} width={202} height={137} rx={8} fill={ink} fillOpacity={.2} />
        <rect width={202} height={137} rx={8} fill={paper} />
        <rect width={202} height={137} rx={8} fill={ink} fillOpacity={.045} />
        <g fill={ink} fillOpacity={.12} strokeWidth={.95}><Keyboard /></g>
        <rect x={66} y={85} width={70} height={43} rx={4} strokeOpacity={.56} />
        <path d="M82 137h38l-3 3H85Z" fill={ink} />
      </g>
      <g transform="matrix(1 .23 -.13 1 151 24)">
        <rect x={3} y={-2} width={202} height={132} rx={7} fill={paper} />
        <rect x={3} y={-2} width={202} height={132} rx={7} fill={ink} fillOpacity={.26} />
        <rect width={202} height={132} rx={7} fill={paper} />
        <rect width={202} height={132} rx={7} fill={ink} fillOpacity={.12} />
        <rect x={6} y={6} width={190} height={118} rx={3} fill={paper} strokeWidth={1} />
        <g fill={ink} stroke="none">
          {[16, 22, 28].map(x => <circle key={x} cx={x} cy={13} r={1.45} />)}
        </g>
        <path d="M6 20H196" strokeWidth={.9} />
      </g>
      <path d="M277 143C234 162 203 123 222 109C246 92 252 148 210 142C172 136 177 71 129 68"
        strokeDasharray="3 5" strokeWidth={1.45} />
      <circle cx={277} cy={143} r={3} fill={ink} />
      <g transform="translate(-12 21) scale(1.08)" data-gesture="Reasoning">
        <Fold group="Reasoning" id="about-crane" />
      </g>
    </svg>
  )
}
