import type { ArtProps } from './types'

const paper = 'var(--paper)'
const ink = 'currentColor'
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

// A single heavy stroke folds back over itself, leaving a sliver of paper at the crossings.
export function Loop({ group }: ArtProps) {
  const paths = {
    Reasoning: ['M75 86C3 86 23 48 53 48C91 48 117 103 75 103C33 103 59 48 97 48C127 48 147 86 75 86Z',
      'M56 58C48 5 102 5 94 58'],
    Language: ['M55 33H88A28 28 0 0 1 88 89H71L48 103V88Q24 83 24 61Q24 33 55 33Z',
      'M52 63C52 43 72 42 72 62C72 83 52 80 52 60V37C52 10 97 10 97 37V61'],
    Quantitative: ['M75 59C48 4 14 78 42 89Q57 95 75 59C102 4 136 78 108 89Q93 95 75 59Z',
      'M53 98 96 22'],
  }
  if (group === 'Practical') return (
    <g strokeWidth="11" className="art-spin">
      {range(4).map(i => <g key={i} transform={`rotate(${i * 90} 75 60)`}>
        <path d="M62 47V33A15 15 0 1 1 77 48H42" />
      </g>)}
    </g>
  )
  const [first, last] = paths[group]
  return (
    <g strokeWidth="12">
      <path d={first} />
      <path d={last} stroke={paper} strokeWidth="19" />
      <path d={last} />
    </g>
  )
}

const glyphs = {
  Reasoning: 'M75 23 111 94H39Z M75 41 54 85H95Z',
  Language: 'M74 58C79 26 115 30 116 57H83C83 79 103 87 116 69L119 71Q112 88 96 88Q82 88 75 78Q64 88 53 88C28 88 32 63 51 59L67 54Q69 37 57 38Q49 38 50 44A6 6 0 1 1 39 44C42 32 69 29 74 43Z M67 58Q45 64 48 75Q52 90 70 75Q67 68 67 58Z M83 53H104C104 33 87 31 83 53Z',
  Quantitative: 'M49 24H102L105 43H102Q99 32 90 32H63L86 57L59 82H91Q101 82 105 70H108L104 94H44V91L76 61L49 27Z',
  Practical: 'M65 22V25C51 26 51 32 51 45Q51 57 39 59Q51 61 51 73C51 86 51 92 65 93V96Q40 96 40 79C40 69 42 61 30 61V57C42 57 40 49 40 39Q40 22 65 22Z',
}

export function Type({ group }: ArtProps) {
  return (
    <g>
      <path opacity=".45" strokeWidth="1" d="M18 23H132M18 94H132M75 10V110" />
      <path opacity=".55" strokeDasharray="2 4" d="M18 58H132M33 10V110M117 10V110" />
      <g fill={ink} stroke="none" fillRule="evenodd">
        <path d={glyphs[group]} />
        {group === 'Practical' && <path d={glyphs[group]} transform="translate(150) scale(-1 1)" />}
      </g>
      {[[33, 23], [117, 23], [33, 94], [117, 94]].map(([x, y], i) =>
        <rect key={i} x={x - 2.5} y={y - 2.5} width="5" height="5" fill={paper} />)}
    </g>
  )
}

function Keycap({ x, y, symbol }: { x: number; y: number; symbol: string }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeWidth={1.6}>
      <rect width="45" height="45" rx="8" fill={paper} />
      <rect width="45" height="45" rx="8" fill={ink} fillOpacity=".18" />
      <path d="M6 29 1 41M39 29 44 41" opacity=".52" />
      <rect width="35" height="32" x="5" y="2" rx="6" fill={paper} />
      <path d={symbol} strokeWidth="2.8" />
    </g>
  )
}

export function Keys({ group }: ArtProps) {
  const arrow = 'M15 18H30M23 11L30 18 23 25'
  return (
    <g transform="rotate(-12 75 60)">
      {group === 'Reasoning' && <>
        <Keycap x={28} y={13} symbol="M14 22 22 14 30 22" />
        <Keycap x={28} y={62} symbol="M14 14 22 22 30 14" />
        <g className="art-lift"><Keycap x={77} y={62} symbol={arrow} /></g>
      </>}
      {group === 'Language' && <>
        <Keycap x={28} y={28} symbol="M14 27 22 9 30 27M18 21H27" />
        <g className="art-lift"><Keycap x={77} y={46} symbol="M17 9V27H24C35 27 32 18 24 18H17 24C31 18 33 9 24 9H17" /></g>
      </>}
      {group === 'Quantitative' && <>
        <Keycap x={28} y={13} symbol="M15 18H30M22.5 10.5V25.5" />
        <Keycap x={77} y={13} symbol="M15 18H30" />
        <Keycap x={28} y={62} symbol="M17 12 28 23M17 23 28 12" />
        <g className="art-lift"><Keycap x={77} y={62} symbol="M16 15H29M16 21H29" /></g>
      </>}
      {group === 'Practical' && <g transform="translate(4 -2)">
        <path d="M75 23H114Q121 23 121 30V94Q121 101 114 101H28Q21 101 21 94V63Q21 56 28 56H68V30Q68 23 75 23Z" fill={ink} fillOpacity=".18" />
        <path d="M81 25H108Q115 25 115 32V83Q115 90 108 90H34Q27 90 27 83V65Q27 58 34 58H74V32Q74 25 81 25Z" fill={paper} />
        <path d="M28 88 23 99M114 87 119 99M74 58 68 56" />
        <path d="M94 43V73H49L58 64M49 73L58 82" strokeWidth="3.5" />
      </g>}
    </g>
  )
}

const maps = {
  Reasoning: {
    lines: 'M27 60L59 28 75 60 59 92ZM59 28 91 12 123 60 91 108 59 92M75 60H123M91 12 75 60 91 108M27 60H75',
    points: [[27, 60], [59, 28], [59, 92], [91, 12], [91, 108], [123, 60], [75, 60]],
  },
  Language: {
    lines: 'M27 28H107L123 44V76H91L59 108V76H27ZM43 44H91L107 60H43',
    points: [[27, 28], [107, 28], [123, 76], [27, 76], [43, 44], [43, 60], [59, 108]],
  },
  Quantitative: {
    lines: 'M27 28V92H123M27 76 59 44 75 60 107 28H123',
    points: [[27, 28], [27, 92], [123, 92], [27, 76], [59, 44], [75, 60], [107, 28]],
  },
  Practical: {
    lines: 'M59 12V44H27V76H59V108H91V76H123V44H91V12ZM59 44 91 76M59 76 91 44',
    points: [[59, 12], [91, 12], [123, 44], [123, 76], [91, 108], [59, 108], [27, 76], [27, 44], [75, 60]],
  },
}

export function Constellation({ group }: ArtProps) {
  const { points, lines } = maps[group]
  return (
    <>
      <path d={range(7).map(i => `M27 ${12 + i * 16}h97`).join(' ')} opacity=".28" strokeWidth="2.6" strokeDasharray="0 16" />
      <path d={lines} strokeWidth="2.4" />
      {points.map(([x, y], i) => i === points.length - 1
        ? <g key={i} transform={`translate(${x} ${y})`}><path className="art-spin" d="M0 -12Q1 -1 12 0Q1 1 0 12Q-1 1 -12 0Q-1 -1 0 -12" fill={ink} /></g>
        : <circle key={i} cx={x} cy={y} r={4} strokeWidth="2.4" fill={i % 3 ? paper : ink} />)}
    </>
  )
}
