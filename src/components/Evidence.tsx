import type { ReactElement } from 'react'
import type { TestCase } from '../bench/suite'
import './evidence.css'

type EvidenceProps = { test: TestCase; revealed: boolean }

const ink = 'var(--ink)'
const muted = 'var(--muted)'
const line = 'var(--line)'
const good = 'var(--good)'

function Trace({ d }: { d: string }) {
  return <path className="ev-trace" d={d} fill="none" stroke={good} strokeWidth={2} pathLength={1} />
}

function Spatial({ revealed }: EvidenceProps) {
  return (
    <>
      <rect x={70} y={24} width={100} height={100} rx={5} fill="none" stroke={line} />
      {['A', 'B', 'C', 'D'].map((letter, i) => (
        <g key={letter} fontSize={12} fill={muted}>
          <text x={82.5 + i * 25} y={16}>{letter}</text>
          <text x={56} y={41 + i * 25}>{i + 1}</text>
          {i > 0 && <path d={`M${70 + i * 25} 24v100 M70 ${24 + i * 25}h100`} stroke={line} />}
        </g>
      ))}
      {revealed && (
        <>
          <Trace d="M107.5 86.5v-50h25" />
          <circle className="ev-arrival" cx={132.5} cy={36.5} r={5} fill={good} />
        </>
      )}
      <circle cx={107.5} cy={86.5} r={5} />
    </>
  )
}

function Arithmetic({ test, revealed }: EvidenceProps) {
  return (
    <>
      <g textAnchor="start">
        <text x={21} y={32}>3 notebooks</text>
        <text x={21} y={58} fill={muted}>Coupon</text>
        <text x={21} y={106}>Total</text>
      </g>
      <path d="M21 77h178" stroke={line} />
      <g textAnchor="end">
        <text x={199} y={32}>3 × $4</text>
        <text x={199} y={58} fill={muted}>−$2</text>
        <text x={199} y={106} className={revealed ? 'ev-answer' : undefined} fontSize={15}>
          {revealed ? test.expected : '?'}
        </text>
      </g>
    </>
  )
}

function Ordering({ test, revealed }: EvidenceProps) {
  return (
    <>
      {[['Bo', 'Ada'], ['Cy', 'Bo']].map(([first, next], i) => (
        <g key={first} transform={`translate(0 ${14 + i * 33})`}>
          <rect x={28} width={56} height={26} rx={6} fill="var(--soft)" />
          <rect x={136} width={56} height={26} rx={6} fill="var(--soft)" />
          <text x={56} y={18}>{first}</text>
          <text x={164} y={18}>{next}</text>
          <path d="M94 13h32m-4-4 4 4-4 4" stroke={revealed ? good : muted} strokeWidth={1.4} fill="none" />
        </g>
      ))}
      <text x={110} y={105} fill={muted} className={revealed ? 'ev-answer' : undefined}>
        {revealed ? test.expected.split(', ').join(' → ') : 'First → Last'}
      </text>
    </>
  )
}

function Extraction({ test, revealed }: EvidenceProps) {
  const shipment = [['Order', '4721'], ['Shipped', 'May 8'], ['Tracking', 'ZX-804'], ['Arrival', 'May 12']]
  return (
    <>
      {shipment.map(([field, value], i) => {
        const match = revealed && value === test.expected
        return (
          <g key={field} transform={`translate(0 ${24 + i * 28})`}>
            {match && <rect className="ev-answer" x={12} y={-13} width={196} height={26} rx={6} />}
            <text x={22} y={5} textAnchor="start" fill={match ? good : muted}>{field}</text>
            <text x={198} y={5} textAnchor="end" className={match ? 'ev-answer' : undefined}>{value}</text>
          </g>
        )
      })}
    </>
  )
}

function Scheduling({ test, revealed }: EvidenceProps) {
  // Each step is 15 minutes from 9 AM. The outline spans the first shared half hour.
  const at = (step: number) => 48 + step * 13
  return (
    <>
      {[9, 10, 11, 12].map((hour, i) => (
        <g key={hour} transform={`translate(${at(i * 4)} 0)`}>
          <text y={20} fontSize={12} fill={muted}>{hour}</text>
          <path d="M0 29v66" stroke={line} />
        </g>
      ))}
      <g textAnchor="start" fontSize={12} fill={muted}>
        <text x={3} y={50}>Maya</text>
        <text x={3} y={84}>Leo</text>
      </g>
      {[[0, 3, 34], [4, 7, 34], [2, 6, 68], [10, 12, 68]].map(([start, end, y]) => (
        <rect key={start} x={at(start)} y={y} width={at(end) - at(start)} height={22} rx={4} fill={line} />
      ))}
      {revealed && (
        <>
          <rect className="ev-answer" x={at(7)} y={29} width={at(9) - at(7)} height={66} rx={5} />
          <text x={at(8)} y={116} className="ev-answer">{test.expected}</text>
        </>
      )}
    </>
  )
}

function Tile({ x, y, w, value, picked }: {
  x: number; y: number; w: number; value: string | number; picked: boolean
}) {
  return (
    <g transform={`translate(${x} ${y})`} className={picked ? 'ev-answer' : undefined}>
      <rect x={-w / 2} width={w} height={35} rx={6} fill="var(--soft)" />
      <text y={22}>{value}</text>
    </g>
  )
}

function Code({ test, revealed }: EvidenceProps) {
  return (
    <>
      {[3, 8, 2, 5].map((number, i) => (
        <g key={number} transform={`translate(${44 + i * 44} 0)`}>
          <text y={28} fill={muted} fontSize={12}>{i}</text>
          <Tile x={0} y={38} w={38} value={number} picked={revealed && i % 2 === 0} />
        </g>
      ))}
      <text x={110} y={106} fill={muted} className={revealed ? 'ev-answer' : undefined}>
        {revealed ? `3 + 2 = ${test.expected}` : '[::2]'}
      </text>
    </>
  )
}

function Instructions({ test, revealed }: EvidenceProps) {
  const selected = test.expected.split(', ')
  return (
    <>
      {['pear', 'plum', 'kiwi', 'peach', 'lime'].map((word, i) => (
        <Tile key={word} x={i < 3 ? 44 + i * 66 : 77 + (i - 3) * 66} y={i < 3 ? 25 : 71}
          w={60} value={word} picked={revealed && selected.includes(word)} />
      ))}
    </>
  )
}

function Analysis({ test, revealed }: EvidenceProps) {
  const sales = [{ city: 'Oslo', start: 20, end: 30 }, { city: 'Rome', start: 50, end: 65 }]
  return (
    <>
      {sales.map(({ city, start, end }, i) => {
        const match = revealed && city === test.expected
        return (
          <g key={city} transform={`translate(0 ${26 + i * 55})`} fill={match ? good : ink}>
            <text x={13} textAnchor="start">{city}</text>
            <text x={207} textAnchor="end">{start} → {end}</text>
            {revealed && <text x={98} className={match ? 'ev-answer' : undefined}>+{100 * (end - start) / start}%</text>}
            <rect x={13} y={9} width={start * 2.9} height={6} rx={3} fill={line} />
            <rect x={13} y={19} width={end * 2.9} height={6} rx={3} />
          </g>
        )
      })}
    </>
  )
}

function Memory({ test, revealed }: EvidenceProps) {
  return (
    <>
      <path d="M24 30v72" stroke={line} />
      {[['Gate', 'B12'], ['Gate change', 'C8'], ['Seat', '14A']].map(([field, value], i) => {
        const match = revealed && value === test.expected
        return (
          <g key={field} transform={`translate(0 ${30 + i * 36})`} fill={match ? good : muted}>
            <circle cx={24} r={match ? 5 : 3} />
            <text x={42} y={4} textAnchor="start">{field}</text>
            <text x={196} y={4} textAnchor="end" className={match ? 'ev-answer' : undefined} fill={ink}>{value}</text>
            {revealed && i === 0 && <path className="ev-trace" d="M167 0h31" stroke={muted} pathLength={1} />}
          </g>
        )
      })}
    </>
  )
}

function Tool({ test, revealed }: EvidenceProps) {
  return (
    <>
      {['list_events', 'create_event', 'move_event'].map((tool, i) => {
        const match = revealed && tool === test.expected
        return (
          <g key={tool} className={match ? 'ev-answer' : undefined} transform={`translate(0 ${30 + i * 36})`}>
            <rect x={20} y={-14} width={180} height={28} rx={6} fill="var(--soft)" />
            <text x={34} y={4} textAnchor="start">{tool}</text>
            {match ? <Trace d="M173 0l4 4 8-9" /> : <path d="M174 0h10m-4-4 4 4-4 4" stroke={muted} fill="none" />}
          </g>
        )
      })}
    </>
  )
}

function Pattern({ test, revealed }: EvidenceProps) {
  return (
    <>
      {[3, 7, 15, 31, revealed ? test.expected : '?'].map((value, i) => (
        <Tile key={value} x={26 + i * 42} y={37} w={35} value={value} picked={revealed && i === 4} />
      ))}
      <text x={110} y={100} fill={muted} className={revealed ? 'ev-answer' : undefined}>
        {revealed ? `31 × 2 + 1 = ${test.expected}` : '× 2 then + 1'}
      </text>
    </>
  )
}

function Format({ test, revealed }: EvidenceProps) {
  const order = revealed ? JSON.parse(test.expected) : null
  return (
    <g fontFamily="ui-monospace, monospace" textAnchor="start">
      <text x={37} y={27} fill={muted}>{'{'}</text>
      <text x={53} y={53}>"item":</text>
      <text x={53} y={79}>"qty":</text>
      <g fill={muted} className={revealed ? 'ev-answer' : undefined}>
        <text x={116} y={53}>{order ? JSON.stringify(order.item) + ',' : 'string,'}</text>
        <text x={116} y={79}>{order ? JSON.stringify(order.qty) : 'number'}</text>
      </g>
      <text x={37} y={105} fill={muted}>{'}'}</text>
    </g>
  )
}

const diagrams: Record<TestCase['id'], (props: EvidenceProps) => ReactElement> = {
  spatial: Spatial, arithmetic: Arithmetic, ordering: Ordering, extraction: Extraction,
  scheduling: Scheduling, code: Code, instructions: Instructions, analysis: Analysis,
  memory: Memory, tool: Tool, pattern: Pattern, format: Format,
}

// Only the reference answer drives the illustration. The model's output is graded separately.
export function Evidence({ test, revealed }: EvidenceProps) {
  const Diagram = diagrams[test.id]
  return (
    <svg className="evidence-art" viewBox="0 0 220 132" width={220} height={132}
      role="img" aria-label={revealed ? `The reference answer is ${test.expected}. ${test.proof}` : test.context}
      fontSize={13} fill={ink} textAnchor="middle" strokeLinecap="round" strokeLinejoin="round">
      {test.diagram ? test.diagram(revealed) : <Diagram test={test} revealed={revealed} />}
    </svg>
  )
}
