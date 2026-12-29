import type { Motion } from './studies'
import './divider.css'

const ink = 'currentColor'
const paper = 'var(--paper)'

function Iris() {
  return (
    <g className="iris-wheel">
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 45} 24 24)`}>
          <g className="iris-blade">
            <path d="M20 20 14 7 26 5 29 12 23 18Z" fill={paper} />
            <path d="M20 20 14 7 29 12Z" fill={ink} fillOpacity=".22" />
            <path d="M20 20 23 18 29 12 14 7Z" fill={ink} fillOpacity=".32" stroke="none" />
          </g>
        </g>
      ))}
    </g>
  )
}

function Satellite() {
  return (
    <g transform="rotate(-32 24 24)">
      <ellipse cx="24" cy="24" rx="22" ry="8" opacity=".65" />
      <circle cx="24" cy="24" r="13.5" fill={paper} />
      <path fill={ink} fillOpacity=".2" d="M24 10.5a13.5 13.5 0 0 1 0 27q16 -13.5 0 -27" />
      <path d="M2 24a22 8 0 0 0 44 0" />
      <circle className="orbit-dot" r="3.7" fill={ink} stroke={paper} />
    </g>
  )
}

function Hourglass() {
  return (
    <g className="sand-glass">
      <path strokeWidth="2.2" d="M9 5H39M9 43H39" />
      <path d="M12 5C12 23 36 25 36 43H12C12 25 36 23 36 5Z" />
      <g fill={ink} stroke="none">
        <path className="sand-top" d="M15.8 10H32.2C31 14.5 26 18.5 24 21C22 18.5 17 14.5 15.8 10Z" />
        <path className="sand-bottom" d="M15.8 38H32.2C31 33.5 26 29.5 24 27C22 29.5 17 33.5 15.8 38Z" />
      </g>
      <path className="sand-stream" d="M24 27V11" strokeDasharray="1 3" />
    </g>
  )
}

function Fan() {
  return (
    <g strokeWidth="1.15">
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} className="fan-leaf" x="9" y="9" rx="4" width="30" height="30"
          style={{ animationDelay: (i * .095).toFixed(3) + 's' }} />
      ))}
    </g>
  )
}

const ornaments = { iris: Iris, orbit: Satellite, sand: Hourglass, fan: Fan }

export function Divider({ motion }: { motion: Motion }) {
  if (!Object.hasOwn(ornaments, motion)) return null
  const Artwork = ornaments[motion as keyof typeof ornaments]
  return (
    <svg className="divider-art" aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor"
      strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
      <Artwork />
    </svg>
  )
}
