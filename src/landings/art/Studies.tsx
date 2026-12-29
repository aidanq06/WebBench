import type { ArtProps } from './types'

const ink = 'currentColor'
const paper = 'var(--paper)'
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

export function Blueprint({ group }: ArtProps) {
  return (
    <g strokeWidth={1.45}>
      <g strokeWidth={.9} opacity={.56}>
        <path d="M24 17h8m-4-4v8m90-4h8m-4-4v8m-98 82h8m-4-4v8m90-4h8m-4-4v8" />
        <path d="M75 11v98M21 60h108" strokeDasharray="7 3 1 3" />
      </g>
      {group === 'Reasoning' && <>
        <path d="M27 78Q75 103 123 78M35 35Q75 9 115 35" strokeDasharray="3 3" strokeWidth={1} />
        <path d="M38 68H112M38 71H112M73 64h4v11h-4z" fill={paper} />
        {[false, true].map(reverse => (
          <g key={+reverse} transform={reverse ? 'translate(150) scale(-1 1)' : undefined}>
            <path fill={paper} d="M68 31 40 91l6 3 29-59M40 91l-4 15 10-12M45 80l7 3M50 60l10 4-6 13-10-4z" />
            <path d="M63 51l-4 8M70 15h5v16h-5z" />
            <circle cx={52} cy={68} r={2.3} fill={ink} />
          </g>
        ))}
        <path d="M73 16v10m4 0V16" strokeWidth={1} />
        <circle cx={75} cy={35} r={10} fill={paper} />
        <circle cx={75} cy={35} r={5} />
        <path className="art-spin" d="M72 38l6-6" strokeWidth={2.5} />
      </>}
      {group === 'Language' && <>
        <path d="M58 104v-4l13-4V79h8v17l13 4v4ZM57 104h36M71 89h8" fill={paper} />
        <path d="M43 43h-6v15h6m64-15h6v15h-6M43 41h5v9a27 27 0 0 0 54 0v-9h5v9a32 32 0 0 1-64 0Z" fill={paper} />
        <path d="M48 49h54m-54 4h54" />
        <rect x={54} y={15} width={42} height={55} rx={19} fill={paper} />
        <path d="M70 20v6m5-7v7m5-6v6M70 59v6m5-6v7m5-7v6" strokeWidth={2.7} />
        {range(6).map(i => <path key={i} d={`M59 ${30 + 5 * i}h12m8 0h12`} strokeWidth={2.6} />)}
        <path d="M31 42v17M25 46v9m94-13v17m6-13v9" />
      </>}
      {group === 'Quantitative' && <>
        <rect x={26} y={23} width={98} height={74} rx={5} fill={paper} />
        <path d="M34 49Q75 10 116 49V69H34Z" />
        {range(35).map(i => <path key={i} d={`M75 36v${i % 5 === 2 ? 8 : 4}`} transform={`rotate(${(i - 17) * 2.5} 75 88)`} strokeWidth={i % 5 === 2 ? 1.8 : .95} />)}
        <path d="M45 58A42 42 0 0 1 105 58M29 75h92M42 83h18m30 0h18m-66 5h18m30 0h18" />
        <path d="M74 69 97 44 78 69Z" fill={ink} />
        <circle cx={75} cy={85} r={7.5} />
        <path className="art-spin" d="M72 88l6-6" strokeWidth={3} />
        <path d="M33 30h2m80 0h2M33 90h2m80 0h2" strokeWidth={3.5} />
      </>}
      {group === 'Practical' && <g transform="translate(0 -3) rotate(-32 75 60)">
        <circle cx={54} cy={77} r={16} />
        <path d="M48 77h12m-6-6v12" strokeWidth={1} />
        <path d="M38 65v21l-7-9V63h-5V49l5-1V29l5 10v9h89v13H42Z" fill={paper} />
        {range(29).map(i => <path key={i} d={`M${38 + 3 * i} 48v${i % 5 ? 4 : 8}`} strokeWidth={1} />)}
        <path d="M70 86V65h-5V46h7v-8l5-9v17h12v19H77v12ZM89 51h5v10h-5" fill={paper} />
        <path d="M69 60h16m-14-7v7m4-4v4m4-4v4m4-4v4m-2-11h4" />
        <path d="M38 98h32m-4-2 4 2-4 2m-24-4-4 2 4 2" strokeWidth={1} />
      </g>}
    </g>
  )
}

// Plot the shell and its curved ribs on successive whorls of one spiral.
const turn = Math.PI * 2
function shell(t: number, scale = 1, offset = 0) {
  const r = 63 * Math.exp(-.172 * t) * scale
  const a = .62 - t + offset
  return `${(62 + r * 1.1 * Math.cos(a)).toFixed(1)} ${(59 + r * Math.sin(a)).toFixed(1)}`
}
const spiral = 'M' + range(136).map(i => shell(i * .12)).join('L')
const ribs = range(28).map(i => {
  const t = i * .32
  return `M${shell(t)}Q${shell(t, .68, .35)} ${shell(t + turn)}`
}).join('')
const ridges = range(20).map(i => {
  const t = i * .32
  return `M${shell(t, .97, -.04)}Q${shell(t, .81, .11)} ${shell(t, .64, .15)}M${shell(t, .96, -.1)}L${shell(t, .81, .02)}`
}).join('')

export function Naturalist({ group }: ArtProps) {
  if (group === 'Quantitative') return <>
    <path d={spiral} strokeWidth={1.9} />
    <path d={ribs} />
    <path d={ridges} strokeWidth={.9} />
    <path d="M118 96Q87 100 75 84Q81 80 81 71Q95 90 118 96Z" fill={ink} />
    <circle cx={62} cy={59} r={3.5} fill={ink} />
  </>

  if (group === 'Language') return <g>
    <path d="M40 89C37 75 39 52 57 37l-1 9 9-15 13-8-5 10Q88 14 119 12q0 26-16 42l-13 4 10 1-9 8-19 5 10 1Q63 84 44 87Z" strokeWidth={1.9} />
    <path d="M25 107Q59 57 111 19Q52 70 28 108Z" fill={ink} />
    <path d="M44 82q-2-11 3-22m1 16 4-23m1 18 5-21m0 15 8-25m-3 19 10-22m-5 18 10-20m-4 15 12-19m-5 13 13-17m-6 11 14-15
      M48 83l24-9m-20 5 13-8m-9 3 22-13m-18 8 24-14m-19 9 24-15m-19 10 24-16m-19 11 23-16m-15 9 22-15m-15 9 18-15" strokeWidth={1} />
    <path d="M48 100c5-5 12-4 19-4s8-4 16-4 9 3 14-1m5-2 3-1" strokeWidth={1.8} />
  </g>

  if (group === 'Reasoning') return <>
    {[false, true].map(reverse => <g key={+reverse} transform={reverse ? 'translate(150) scale(-1 1)' : undefined}>
      <path d="M75 23q-19 0-37-10l6 17-8-4 5 13q-11 14 1 34l-6 18 8-5-1 12 10-5q9 11 22 12" strokeWidth={1.9} />
      <path d="M75 51C65 33 41 29 41 54q0 16 27 22M72 42 47 23m23 13-12-9m14 5-4-4M45 42q9-9 23 7" />
      <circle cx={58} cy={55} r={12.5} />
      <circle cx={58} cy={55} r={8} fill={ink} />
      <circle cx={55} cy={52} r={2} fill={paper} stroke="none" />
      <path d="M41 68l7 11m-6-5 4 9m0-14 8 9m0-5 5 5m-11 5 2 5 2-4m4-4 3 6 3-4m2-4 3 5 2-4m-12 9 4 6 2-4m3-4 3 5 2-4m-5 7 4 5 2-4" />
    </g>)}
    <path d="m69 64 6-6 6 6-6 13Z" fill={ink} />
  </>

  return <>
    {[false, true].map(reverse => <g key={+reverse} transform={reverse ? 'translate(150) scale(-1 1)' : undefined}>
      <path d="M73 31q-2-14-14-16M61 46 48 35l-2-11m15 35-11 4-5 12-12 2m30-10L52 79l1 12-9 8" strokeWidth={2} />
      <circle cx={59} cy={15} r={2} fill={ink} />
      <path d="M67 48C39 40 17 53 24 65Q32 79 63 59Z" fill={paper} />
      <path d="m58 54-27 9m19-5-12 9m6-8-10-10" strokeWidth={1} />
      <path d="M66 50C40 15 15 32 24 46c8 12 26 8 42 9Z" fill={paper} strokeWidth={1.8} />
      <path d="M27 39q18 0 35 14L41 47l-9 4m9-4-2-6-7-8m7 8 6-6m-1 8 4 5 2 6m0-8 4-4m-18-2-7 4 6 5" strokeWidth={1.1} />
    </g>)}
    <ellipse cx={75} cy={35} rx={10} ry={8} fill={ink} />
    <path d="M70 32l-2 4m14 0-2-4" stroke={paper} strokeWidth={2} />
    <path d="M75 103C57 94 54 63 75 61C96 63 93 94 75 103Z" fill={ink} />
    <path d="M64 73q11-6 22 0M63 83q12-7 24 0M67 92q8-5 16 0" stroke={paper} strokeWidth={4.3} />
    <circle cx={75} cy={54} r={14} fill={paper} strokeWidth={2} />
    <path d="m64 55 4-8m-2 13 7-15m-4 19 9-20m-5 21 9-19m-4 18 7-14m-2 12 3-7" strokeWidth={2} />
  </>
}

export function Draft({ group }: ArtProps) {
  return <g strokeWidth={3.2}>
    {group === 'Reasoning' && <>
      <path d="M24 81C4 40 76 24 67 65S21 58 47 32s53 19 19 43-26-41 14-32-3 56-19 44-1-74 25-59-31 79-38 55 64-37 74 6" />
      <path d="M106 82q8 4 17 10 1-12 5-17" strokeWidth={4.5} />
      <path d="M33 30l-6-6m14 1-2-10m-11 23-8-2m64 50q7-4 10-14" strokeWidth={2.2} />
    </>}
    {group === 'Language' && <g transform="rotate(-9 75 60)">
      <path d="M58 84C9 75 12 20 78 20s62 62-1 65Q64 100 39 101q13-8 15-18" />
      <path d="M36 32Q67 9 103 23M87 88q17-3 27-10" strokeWidth={1.7} />
      <path d="M58 38q-6 14-10 27m27-29q-8 19-10 32m-17-15 27-4m8 1q-12 24 7 10m13-23-6 19" strokeWidth={5} />
      <path className="art-lift" d="m85 40 .4-1m9 27 .4-1" strokeWidth={6} />
      <path d="M118 29l5-8m1 14 8-3" />
    </g>}
    {group === 'Quantitative' && <g transform="rotate(-6 75 60)">
      <path d="M34 22Q31 59 35 99M23 89q30-3 96 1M27 29l8-11 7 10m70 54 13 9-13 6" />
      <path d="M47 75C66 76 92 67 114 26" strokeWidth={4.5} />
      <path d="M98 30q11-4 18-10l-1 16" />
      <path d="M92 57q0 13-1 24M41 56l43-1" strokeDasharray="4 5" strokeWidth={2.3} />
      <path d="M90 50q12-4 6 7c-4 7-15-1-6-7Z" fill={ink} />
      <path d="M51 43q11-4 15-15m-13 1 13 13M40 94h30" strokeWidth={2.5} />
    </g>}
    {group === 'Practical' && <g transform="rotate(8 75 60)">
      <path d="M41 27q-2 36-6 74 21-2 60-3l3-73-58 3M57 29q-2-12 6-8c1-11 14-12 15-1l7-1-1 12-28 1Z" />
      <path d="M50 43l5 6 9-13m-14 24 4 6 9-13m-14 23 5 6 8-11" strokeWidth={4} />
      <path d="M70 44l17-1M68 62l15-1M67 80l10-1m-38 25 42-2" strokeWidth={2.3} />
      <path d="M85 79q13-33 26-52c2-5 14 0 10 6L97 84 84 93Z" fill={paper} />
      <path d="m85 79 11 5m11-48 10 5M91 80l20-40m-24 46 3 1" />
    </g>}
  </g>
}

export function Kinetics({ group }: ArtProps) {
  if (group === 'Reasoning') return <>
    <path d="M39 99h90M46 99V21h78v78" strokeWidth={2.5} />
    <path d="M57 21 31 66m44-45v52m18-52v52m18-52v52" />
    <path d="M31 66q12 7 26 7" strokeDasharray="2 4" opacity={.6} />
    <circle cx={31} cy={66} r={8.5} fill={ink} />
    <circle cx={75} cy={73} r={8.5} fill={ink} />
    <circle cx={93} cy={73} r={8.5} fill={ink} />
    <circle cx={111} cy={73} r={8.5} fill={paper} />
    <path d="M19 58q3-6 9-9m-4 10 5-5" />
  </>
  if (group === 'Language') return <>
    <path d="M79 11v20M29 47Q65 23 118 32M47 37v20m60-26v23" />
    <circle cx={79} cy={31} r={3} fill={paper} />
    <circle cx={29} cy={47} r={4} fill={ink} />
    <circle cx={118} cy={32} r={4} fill={paper} />
    <path d="M26 80Q47 106 71 94M98 90q16-5 22-19" strokeDasharray="2 4" />
    {[false, true].map(reverse => <g key={+reverse} transform={reverse ? 'translate(107 54) rotate(-10)' : 'translate(47 56) rotate(10)'}>
      <path d="M0 0C21 0 15 32-10 38Q2 29-1 24C-17 24-17 0 0 0Z" fill={reverse ? paper : ink} strokeWidth={2.4} />
    </g>)}
  </>
  if (group === 'Quantitative') return <>
    <path d="M75 67 54 98h42Z" fill={ink} />
    <path d="M21 75 128 55" strokeWidth={2.5} />
    <circle cx={75} cy={65} r={3} fill={paper} />
    <circle cx={43} cy={51} r={19} fill={ink} />
    <path d="M33 23q15-6 29 5M25 28l3-2M27 86l97-18" strokeDasharray="2 4" />
    <g transform="rotate(-10 106 58)">
      {range(3).map(i => <rect key={i} x={90} y={49 - i * 13} width={32} height={9} rx={4.5} fill={i === 0 ? ink : paper} strokeWidth={2} />)}
    </g>
  </>
  return <>
    <path d="M75 11v12m-46 8 83-15M42 29v37m59-48v26M79 55l46-19M87 52v35m29-47v22" />
    <circle cx={75} cy={23} r={3} fill={ink} />
    <circle cx={101} cy={46} r={3} fill={ink} />
    <circle cx={42} cy={66} r={19} strokeWidth={2} />
    <g className="art-spin">
      <circle cx={42} cy={66} r={14} stroke="none" />
      <path d="M42 52v14l10 5" strokeWidth={3} />
    </g>
    <circle cx={42} cy={66} r={3} fill={ink} />
    <path d="M68 82 104 94Q96 109 81 104T68 82Z" fill={ink} />
    <path d="M107 71l9-13 10 13Z" fill={ink} />
    <path d="M24 86q13 12 32 5m55-15q9 6 18 1" strokeDasharray="2 4" />
  </>
}
