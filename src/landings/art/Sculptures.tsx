import type { ArtProps } from './types'

const paper = 'var(--paper)'
const ink = 'currentColor'
const range = (count: number) => Array.from({ length: count }, (_, i) => i)

function Facet({ d, tone = 0 }: { d: string; tone?: number }) {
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

// Contiguous solid faces, separated by a sliver of negative space.
function Block({ x, y, height, width = 20 }: { x: number; y: number; height: number; width?: number }) {
  const half = width / 2
  return <g transform={`translate(${x} ${y})`}>
    <path fill={paper} d={`M0 0l${width} ${half}v${height}l-${width} ${half} -${width} -${half}v-${height}Z`} />
    <Facet d={`M0 0l${width} ${half} -${width} ${half} -${width} -${half}Z`} tone={.38} />
    <Facet d={`M0 ${width}l-${width} -${half}v${height}l${width} ${half}Z`} tone={1} />
    <Facet d={`M0 ${width}l${width} -${half}v${height}l-${width} ${half}Z`} tone={.72} />
  </g>
}

export function Monolith({ group }: ArtProps) {
  switch (group) {
    case 'Reasoning':
      return <g stroke={paper} strokeWidth={1.6}>
        <Block x={50} y={58.5} height={20} />
        <Block x={92} y={58.5} height={20} />
        <Block x={71} y={69} height={20} />
        <Block x={71} y={27} height={20} />
        <Block x={50} y={37.5} height={20} />
        <Block x={71} y={48} height={20} />
        <g className="art-lift"><Block x={107} y={12} height={20} /></g>
      </g>
    case 'Language':
      return <g stroke="none" fill={ink} transform="rotate(-9 75 60)">
        {[26, 78].map(x => <g key={x} transform={`translate(${x} 0)`}>
          <path d="M0 36 16 26H50L34 36Z" opacity={.38} />
          <path d="M34 36 50 26V60L33 86 17 96 34 70Z" opacity={.72} />
          <path d="M0 36H34V70L17 96H0L13 70H0Z" />
        </g>)}
      </g>
    case 'Quantitative':
      return <g stroke={paper} strokeWidth={1.6}>
        {[62, 45, 34, 21].map((height, i) => (
          <Block key={i} x={108 - 22 * i} y={74 + 5 * i - height} height={height} width={21} />
        ))}
      </g>
    case 'Practical':
      return <g fill={ink} stroke="none">
        <path d="M29 36 65 18 121 46 85 64Z" opacity={.38} />
        <path d="M85 64 121 46V84L85 102Z" opacity={.72} />
        <path d="M29 36 85 64V102L29 74Z" />
        <path d="M60 35V17L90 32V50" stroke={ink} strokeWidth={8} fill="none" />
        <path d="M29 51 85 79 121 61" stroke={paper} fill="none" strokeWidth={2} />
        <path d="M50 56 64 63V77L50 70Z" fill={paper} />
      </g>
  }
}

export function Porcelain({ group, id }: ArtProps) {
  const pearl = `url(#${id}-pearl)`
  const glaze = `url(#${id}-glaze)`
  const rim = `url(#${id}-rim)`
  return <g stroke="none">
    <defs>
      <radialGradient id={id + '-pearl'} cx=".29" cy=".2" r=".84">
        <stop stopColor="#fff" />
        <stop offset=".5" stopColor="#dfdfde" />
        <stop offset=".83" stopColor="#90908f" />
        <stop offset=".95" stopColor="#6f6f6e" />
        <stop offset="1" stopColor="#90908f" />
      </radialGradient>
      <linearGradient id={id + '-glaze'} x1=".2" y1="0" x2=".75" y2="1">
        <stop stopColor="#fff" />
        <stop offset=".48" stopColor="#ebebea" />
        <stop offset="1" stopColor="#b0b0af" />
      </linearGradient>
      <linearGradient id={id + '-rim'}>
        <stop stopColor="#999998" />
        <stop offset=".19" stopColor="#dededd" />
        <stop offset=".42" stopColor="#afafae" />
        <stop offset=".91" stopColor="#535352" />
        <stop offset="1" stopColor="#80807f" />
      </linearGradient>
      <radialGradient id={id + '-shadow'}>
        <stop stopColor="#000" stopOpacity={.34} />
        <stop offset="1" stopColor="#000" stopOpacity={0} />
      </radialGradient>
    </defs>
    <ellipse cx={78} cy={102} rx={50} ry={6} fill={`url(#${id}-shadow)`} />
    {group === 'Reasoning' && <>
      <path d="M57 96 74 62H76L93 96C93 103 57 103 57 96Z" fill={rim} />
      <g transform="rotate(-12 75 60)">
        <path d="M23 53H127V60Q127 64 123 64H27Q23 64 23 60Z" fill={rim} />
        <rect x={23} y={51} width={104} height={5} rx={2.5} fill={glaze} />
        <circle cx={48} cy={29} r={22} fill={pearl} stroke="#aaa" strokeOpacity={.3} />
        <g className="art-lift">
          <path d="M88 26 96 21H121V45L113 51H88Z" fill={rim} />
          <path d="M88 26 96 21H121L113 26Z" fill={glaze} />
          <rect x={88} y={26} width={25} height={25} rx={2} fill={glaze} />
        </g>
      </g>
    </>}
    {group === 'Language' && <g transform="rotate(-8 75 60)">
      <path d="M63 86Q57 94 37 96Q47 86 46 76Z" fill={rim} />
      <ellipse cx={75} cy={52} rx={50} ry={38} fill={pearl} stroke="#aaa" strokeOpacity={.36} />
      {[-18, 0, 18].map(dx => <g key={dx}>
        <circle cx={75 + dx} cy={53.5} r={5.6} fill="#fff" opacity={.6} />
        <circle cx={75 + dx} cy={52} r={5.5} fill="#50504f" />
      </g>)}
    </g>}
    {group === 'Quantitative' && <>
      <path d="M32 40H79V58H32Z" fill="#565655" />
      <path d="M79 65A47 25 0 0 0 126 40V59A47 25 0 0 1 79 84Z" fill={rim} />
      <path d="M79 40V65A47 25 0 1 0 32 40Z" fill={glaze} stroke="#aaa" strokeOpacity={.32} />
      <g className="art-lift">
        <path d="M21 61V77A47 25 0 0 0 68 102V86A47 25 0 0 1 21 61Z" fill={rim} />
        <path d="M68 61H21A47 25 0 0 0 68 86Z" fill={glaze} />
      </g>
    </>}
    {group === 'Practical' && <>
      <circle cx={75} cy={56} r={45} fill={pearl} stroke="#aaa" strokeOpacity={.38} />
      <circle cx={75} cy={56} r={37} fill={glaze} stroke="#999" />
      {range(24).map(i => <path key={i} transform={`rotate(${i * 15} 75 56)`}
        d={i % 6 ? 'M75 23v2' : 'M75 23v5'} stroke="#676766" strokeWidth={i % 6 ? 1.2 : 2} />)}
      <g className="art-spin">
        <path d="M55 80 69 49 95 32 81 63Z" fill="#2d2d2c" opacity={.2} />
        <path d="M55 77 69 49 95 29 81 60Z" fill={rim} />
        <path d="M69 49 95 29 81 60Z" fill="#373736" />
        <circle cx={75} cy={54} r={4} fill={pearl} />
      </g>
    </>}
  </g>
}

function Disc({ x, y, r, height }: { x: number; y: number; r: number; height: number }) {
  const ry = r * .36
  return <g transform={`translate(${x} ${y})`} fill={paper}>
    <path d={`M-${r} 0v${height}a${r} ${ry} 0 0 0 ${r * 2} 0V0Z`} />
    <ellipse rx={r} ry={ry} />
  </g>
}

// Exploded assembly drawings use dashed axes to show registration.
export function Exploded({ group }: ArtProps) {
  switch (group) {
    case 'Reasoning':
      return <g fill={paper}>
        <path d="M27 26V90M123 26V90M75 7V113" strokeDasharray="3 4" strokeOpacity={.6} />
        {[84, 56, 28].map((y, i) => <g key={y} transform={`translate(75 ${y})`}>
          <g className={i === 2 ? 'art-lift' : undefined}>
            <path d="M-48 0V6L0 25 48 6V0Z" />
            <path d="M-48 0 0-19 48 0 0 19Z" />
            <path d="M0 19V25M4 18V23M8 16V21M12 15V20M16 13V18M20 12V17" />
            {i === 2 && <g transform="matrix(1 .4 -1 .4 0 0)">
              <path d="M-16-16H0V3H9M-16 16V-7H-8V10H7V16M16 16V-5H8V-16H16"
                strokeWidth={2.4} fill="none" />
              <circle cx={-16} cy={-16} r={2.5} fill={ink} />
              <circle cx={16} cy={16} r={2.5} fill={ink} />
            </g>}
          </g>
        </g>)}
      </g>
    case 'Language':
      return <g transform="rotate(45 75 60)" fill={paper}>
        <path d="M75 -1V121M62 6V88M88 6V88" strokeDasharray="3 4" strokeOpacity={.55} />
        <g className="art-lift">
          <Disc x={75} y={6} r={16} height={28} />
          <ellipse cx={75} cy={6} rx={10} ry={3.5} />
          <path d="M59 28a16 6 0 0 0 32 0M59 31a16 6 0 0 0 32 0M63 14V29M67 15V30" />
        </g>
        <Disc x={75} y={50} r={13} height={6} />
        <ellipse cx={75} cy={50} rx={8} ry={3} />
        <path d="M63 71Q64 84 56 91L75 116 94 91Q86 84 87 71Q75 77 63 71Z" />
        <path d="M62 91Q67 86 67 80M88 91Q83 86 83 80M75 91V116" />
        <circle cx={75} cy={88} r={3} fill={ink} />
      </g>
    case 'Quantitative':
      return <g fill={paper}>
        <path d="M22 80 46 68 128 90V97L104 109 22 87Z" />
        <path d="M22 80 104 102 128 90M104 102V109" />
        {[3, 1, 4].map((count, i) => {
          const x = 48 + 27 * i
          const y = 78 + 7 * i
          return <g key={x}>
            <path d={`M${x} ${y}V${y - 26}`} strokeWidth={4} />
            <path d={`M${x} ${y - 25}V${y - 70}`} strokeDasharray="3 3" />
            {range(count).map(n => <Disc key={n} x={x} y={y - 9 - n * 12} r={12} height={5} />)}
            <g className="art-lift">
              <Disc x={x} y={y - 63} r={12} height={5} />
              <ellipse cx={x} cy={y - 63} rx={3} ry={1.5} fill={ink} />
            </g>
          </g>
        })}
      </g>
    case 'Practical':
      return <g fill={paper} transform="rotate(24 75 60)">
        <path d="M75 4V116M61 35V100M89 35V100" strokeDasharray="3 4" strokeOpacity={.55} />
        <path d="M47 92 61 83H89L103 92V102L89 111H61L47 102Z" />
        <path d="M47 92 61 101H89L103 92M61 101V111M89 101V111" />
        <ellipse cx={75} cy={92} rx={14} ry={5} />
        <path d="M63 94Q75 87 87 94" />
        <Disc x={75} y={68} r={30} height={4} />
        <ellipse cx={75} cy={68} rx={14} ry={5} />
        <g className="art-lift">
          <path d="M62 22V47Q75 56 88 47V22Z" />
          {range(5).map(i => <path key={i} d={`M62 ${30 + 4 * i}q9 6 26-3`} />)}
          <Disc x={75} y={16} r={24} height={11} />
          <path d="M62 14 73 14 73 11H78V14H88V17H78V21H73V17H62Z" fill={ink} />
        </g>
      </g>
  }
}
