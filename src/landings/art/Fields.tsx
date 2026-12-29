import type { ArtProps } from './types'

const ink = 'currentColor'
const paper = 'var(--paper)'
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const { sin, cos, PI, sqrt, exp } = Math

// Each print is a family of curves swept through a different volume.
export function Orbit({ group }: ArtProps) {
  if (group === 'Reasoning') return (
    <g className="art-spin" strokeWidth={1.15}>
      {range(44).map(i => {
        const angle = 2 * PI * i / 44
        const x = 75 + 26 * cos(angle)
        const y = 60 + 26 * sin(angle)
        return <ellipse key={i} cx={x} cy={y} rx={26} ry={13} transform={`rotate(${i * 360 / 44 + 39} ${x} ${y})`} />
      })}
    </g>
  )
  if (group === 'Language') return (
    <g strokeWidth={1.25} transform="rotate(-10 75 60)">
      {range(18).map(i => {
        const f = i / 17
        return <path key={i} d={`M17 ${47 + 26 * f} C42 ${47 + 39 * f} 48 ${-33 + 91 * f} 75 ${42 + 36 * f}
          S108 ${34 + 39 * f} 133 ${47 + 26 * f}`} />
      })}
    </g>
  )
  if (group === 'Quantitative') return (
    <g fill={paper}>
      {range(19).map(i => {
        const y = 47 + i * 3.2
        const ridge = range(45).map(j => {
          const x = j / 22 - 1
          const z = 57 * exp(-10 * (x - 0.15 * sin(i / 3)) ** 2 - ((i - 8) ** 2 / 23))
          return (75 + x * 47 + (i - 9) * 1.25).toFixed(1) + ' ' + (y - z).toFixed(1)
        })
        return <polyline key={i} points={ridge.join(' ')} />
      })}
    </g>
  )
  return (
    <g className="art-spin" strokeWidth={1.25}>
      {range(18).map(i => <rect key={i} x="41" y="26" width="68" height="68" rx="7" transform={`rotate(${i * 5} 75 60)`} />)}
      <circle cx="75" cy="60" r="25" />
      {range(8).map(i => <path key={i} transform={`rotate(${i * 45} 75 60)`} d="M75 44V40" />)}
      <path d="M75 44V60L87 64" strokeWidth="2.6" />
    </g>
  )
}

export function Lumen({ group, id }: ArtProps) {
  const wash = `url(#${id}wash)`
  const light = `url(#${id}light)`
  return (
    <g stroke="none" fill={wash}>
      <defs>
        <linearGradient id={id + 'wash'} x1=".15" y1=".04" x2=".74" y2="1">
          <stop stopColor={ink} /><stop offset=".52" stopColor={ink} stopOpacity=".51" />
          <stop offset="1" stopColor={ink} stopOpacity=".025" />
        </linearGradient>
        <radialGradient id={id + 'light'} cx=".89" cy=".82" r=".91">
          <stop stopColor={paper} /><stop offset=".45" stopColor={paper} />
          <stop offset=".82" stopColor={ink} stopOpacity=".62" /><stop offset="1" stopColor={ink} />
        </radialGradient>
      </defs>
      {group === 'Reasoning' && <>
        <circle cx="69" cy="54" r="40" fill={light} />
        <circle cx="88" cy="70" r="34" fill={light} transform="rotate(180 88 70)" />
        <circle className="art-lift" cx="51" cy="87" r="12" fill={ink} />
      </>}
      {group === 'Language' && <>
        <path d="M33 67A35 32 0 1 1 50 78L25 84Q34 73 33 67" />
        <path d="M117 87A35 32 0 1 0 100 98L125 104Q116 93 117 87" fill={paper} />
        <path d="M117 87A35 32 0 1 0 100 98L125 104Q116 93 117 87" />
        <g className="art-lift" fill={paper}>{range(3).map(i => <circle key={i} cx={80 + 11 * i} cy="67" r="3" />)}</g>
      </>}
      {group === 'Quantitative' && <g transform="translate(2 0)">
        {range(4).map(i => <g key={i} transform={`translate(${i * 24} ${-i * 15})`}>
          <rect x="27" y="68" width="21" height={32 + i * 15} />
          <ellipse cx="37.5" cy="68" rx="10.5" ry="6" fill={ink} />
          <ellipse cx="37.5" cy={100 + i * 15} rx="10.5" ry="6" fill={ink} opacity=".06" />
        </g>)}
      </g>}
      {group === 'Practical' && <g className="art-spin">
        {range(9).map(i => <path key={i} transform={`rotate(${i * 40} 75 60)`}
          d="M75 51C65 42 59 29 62 19Q68 9 91 14Q81 22 83 53Z" />)}
        <circle cx="75" cy="60" r="10" fill={light} />
      </g>}
    </g>
  )
}

// Vary the dot size rather than the color. One path keeps the screen cheap to redraw.
function dots(value: (x: number, y: number) => number) {
  let path = ''
  for (let y = -48; y <= 48; y += 4) {
    for (let x = -56; x <= 56; x += 4) {
      const r = Math.round(value(x, y) * 20) / 10
      if (r < .25) continue
      path += `M${75 + x - r} ${60 + y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
    }
  }
  return <path fill={ink} stroke="none" d={path} />
}

const prints = {
  Reasoning: dots((x, y) => {
    const z = sqrt(46 ** 2 - x * x - y * y)
    return Number.isNaN(z) ? 0 : .82 + .009 * (x + y - z)
  }),
  Language: dots((x, y) => {
    const dx = x < 0 ? x + 26 : x - 26
    const bulb = dx * dx + (y + 15) ** 2 <= 450
    const tail = y >= -15 && y <= 36 && Math.abs(dx + 16 - sqrt(36 ** 2 - ((y + 16) / 1.5) ** 2)) < 8
    return bulb || tail ? .8 - .008 * y + .009 * dx : 0
  }),
  Quantitative: dots((x, y) => {
    const z = (x + 32) ** 2 / 310
    return Math.abs(x) <= 48 && y > 20 - z - 64 * exp(-((x - 8) ** 2) / 550) && y <= 40 ? .75 - y / 75 : 0
  }),
  Practical: dots((x, y) => {
    if (Math.abs(y) === 44 && Math.abs(x) <= 36) return 1
    if (y >= -36 && y < 0 && Math.abs(x) <= -y) return .65 + (x - y) / 150
    if (x === 0 && y < 25 && y >= 0) return .8
    return y >= 20 + Math.abs(x) * .55 && y <= 36 ? .98 - y / 63 + x / 85 : 0
  }),
}

export function Halftone({ group }: ArtProps) {
  return prints[group]
}

const lenses = {
  Reasoning: 'M21 60 Q75 -15 129 60 Q75 135 21 60Z',
  Language: 'M25 47 Q25 18 55 18H95 Q125 18 125 47V62Q125 89 95 89H73L45 106V88Q25 84 25 62Z',
  Quantitative: 'M75 11 130 104H20Z',
  Practical: 'M34 36H116V99H34Z M55 36V22Q55 16 62 16H88Q95 16 95 22V36H87V24H63V36Z',
}

export function Refraction({ group, id }: ArtProps) {
  const stripes = range(25).map(i => <path key={i} d={`M${15 + 5 * i} 6v108`} />)
  return (
    <g strokeWidth={2.6} strokeLinecap="butt">
      <defs>
        <clipPath id={id + 'lens'}><path d={lenses[group]} /></clipPath>
      </defs>
      <circle cx="75" cy="60" r="42" fill={ink} />
      <g stroke={paper} clipPath={`url(#${id}lens)`}>
        <path d={lenses[group]} fill={ink} stroke="none" />
        <g transform="rotate(50 75 60)">{stripes}</g>
        {group === 'Reasoning' && <><circle cx="75" cy="60" r="23" fill={paper} /><circle cx="75" cy="60" r="14" fill={ink} /></>}
        {group === 'Language' && range(3).map(i => <circle key={i} cx={56 + 19 * i} cy="54" r="7" fill={paper} stroke={ink} />)}
        {group === 'Quantitative' && <circle className="art-lift" cx="75" cy="71" r="18" fill={paper} stroke={ink} />}
        {group === 'Practical' && <path d="M22 61H128M68 59H82V71H68Z" strokeWidth="6" stroke={ink} fill={paper} />}
      </g>
    </g>
  )
}
