import { useId, type ComponentType } from 'react'
import { questionKey } from '../../bench/bank'
import type { TestCase } from '../../bench/suite'
import './diagram.css'

type Frame = { step: number; answer: string }
const line = 'var(--line)'
const muted = 'var(--muted)'
const good = 'var(--good)'

function Route({ step, answer }: Frame) {
  const [column, row, distance] = [[0, 0, 0], [1, 0, 1], [1, 2, 3], [3, 2, 5]][step]
  const square = ['A1', 'B1', 'B3', answer][step]
  return (
    <>
      <g transform="translate(39 21)">
        <rect width="105" height="105" rx="5" fill="none" stroke={line} />
        {[...'ABCDE'].map((letter, i) => (
          <g key={letter} fill={muted} fontSize="12">
            <text x={10.5 + 21 * i} y="-7">{letter}</text>
            <text x="-14" y={15 + 21 * i}>{i + 1}</text>
            {i > 0 && <path d={`M${21 * i} 0v105 M0 ${21 * i}h105`} stroke={line} />}
          </g>
        ))}
        <g transform="translate(10.5 10.5)">
          <path d="M0 0h21v42h42" pathLength="5" fill="none" stroke="currentColor" strokeWidth="1.8"
            className="qd-trace" strokeDasharray="5" strokeDashoffset={5 - distance} />
          <circle r="3" fill="var(--paper)" stroke="currentColor" strokeWidth="1.5" />
          <g className="qd-token" style={{ transform: `translate(${column * 21}px, ${row * 21}px)` }}
            fill={step === 3 ? good : 'currentColor'}>
            <circle r="9" opacity=".14" /><circle r="5" />
          </g>
        </g>
      </g>
      <text key={step} x="234" y="59" className="qd-reveal" fontSize="29" fontWeight="520"
        letterSpacing="-1" fill={step === 3 ? good : 'currentColor'}>{square}</text>
      {[1, 2, 2].map((amount, i) => (
        <g key={i} transform={`translate(${169 + 45 * i} 77)`} className="qd-fade" opacity={i < step ? 1 : .55}>
          <rect width="40" height="27" rx="7" fill={i < step ? 'var(--soft)' : 'none'} stroke={line} />
          <path d="M8 13.5h11m-4-4 4 4-4 4" transform={i === 1 ? 'rotate(90 13.5 13.5)' : undefined}
            fill="none" stroke="currentColor" strokeWidth="1.5" />
          <text x="29" y="18">{amount}</text>
        </g>
      ))}
    </>
  )
}

function Parcel({ step, answer }: Frame) {
  const fields = [['Pickup code', 'NN-832'], ['Order ID', 'VP-959'], ['Tracking ID', answer], ['Depot code', 'KR-313']]
  return (
    <>
      <rect x="18" y="9" width="284" height="112" rx="10" stroke={line} fill="none" />
      <path d="M88 9v112" stroke={line} strokeDasharray="3 4" />
      <g fill="none" stroke="currentColor" strokeWidth="1.3">
        <path d="M36 35l17-9 17 9v19l-17 9-17-9z M36 35l17 9 17-9 M53 44v19 M44 31l17 9v7" />
        <path d="M41 49l5 2.5" />
      </g>
      <path d="M30 89h46" stroke="currentColor" strokeWidth="21" strokeLinecap="butt"
        strokeDasharray="1 2 1 1 3 2 1 3 2 1 1 1 2 3 3 2 1 2 2 2 1 3 2 1 1 1" />
      {fields.map(([label, value], i) => {
        const match = value === answer
        return (
          <g key={label} transform={`translate(0 ${29 + i * 24})`} className="qd-fade" opacity={step > 0 && !match ? .42 : 1}>
            {match && step >= 2 && <rect className="qd-sweep" x="98" y="-12" width="194" height="24" rx="5"
              fill={step === 3 ? good : 'currentColor'} fillOpacity=".1" />}
            <text x="106" y="5" textAnchor="start" fill={match && step >= 2 ? 'currentColor' : muted}>{label}</text>
            <text x="265" y="5" textAnchor="end" fontWeight="520" letterSpacing=".25"
              fill={match && step === 3 ? good : 'currentColor'}>{value}</text>
            {match && step === 3 && <path d="M273 0l3 3 6-7" stroke={good} strokeWidth="1.8" fill="none"
              className="qd-check" pathLength="1" />}
          </g>
        )
      })}
    </>
  )
}

function Receipt({ step, answer }: Frame) {
  return (
    <>
      {[31, 78, 125].map((x, i) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <g fill="none" stroke="currentColor" strokeWidth="1.25">
            <path d="M-15 49v31a15 5 0 0 0 30 0V49 M-10 58v18" />
            <ellipse cy="49" rx="15" ry="5" />
            <path d="M0 50v-8 M0 42C-9 39-2 30 1 24c0 7 10 13-1 18Z" />
          </g>
          <g className={step >= 1 ? 'qd-reveal' : undefined} style={{ animationDelay: i * 90 + 'ms' }}>
            {step >= 1 && <rect x="-16" y="93" width="32" height="22" rx="6" fill="var(--soft)" />}
            <text y="109">$6</text>
          </g>
        </g>
      ))}
      <path d={`M162 10h140v105${'l-5 4-5-4'.repeat(14)}Z`} stroke={line} fill="none" />
      <path d="M174 75h116" stroke={line} strokeDasharray="3 4" />
      {[['3 candles', step ? '$18' : '3 × $6'], ['Coupon', '−$1'], ['Total', step === 3 ? answer : '?']].map(([label, value], i) => (
        <g key={label} transform={`translate(0 ${[31, 57, 94][i]})`} fontWeight={step === i + 1 ? 540 : 400}>
          {step === i + 1 && <rect className="qd-sweep" x="169" y="-12" width="126" height="25" rx="6"
            fill={i === 2 ? good : 'currentColor'} fillOpacity=".09" />}
          <text x="176" y="5" textAnchor="start" fill={step === i + 1 ? 'currentColor' : muted}>{label}</text>
          <text x="288" y="5" textAnchor="end" fill={i === 2 && step === 3 ? good : 'currentColor'}>{value}</text>
        </g>
      ))}
    </>
  )
}

function Calendar({ step, answer }: Frame) {
  const [start, span] = [[4, 1], [4, 1], [6, 3], [6, 2]][step]
  const label = ['', '15 min', '45 min', answer.replace(' AM', '') + '–11:00'][step]
  return <ReviewCalendar start={start} span={span} label={label} color={step === 3 ? good : 'currentColor'} />
}

// The scheduling walkthrough and the interactive grader use the same bank question.
export function ReviewCalendar({ start, span, label, color }: {
  start: number; span: number; label: string; color: string
}) {
  const hatch = useId()
  // Each column spans fifteen minutes, starting at 9 AM.
  const x = (tick: number) => 56 + tick * 20
  return (
    <>
      <defs>
        <pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 5l5-5" stroke="currentColor" strokeOpacity=".25" />
        </pattern>
      </defs>
      {['9 AM', '10', '11', 'Noon'].map((hour, i) => (
        <g key={hour} transform={`translate(${x(i * 4)} 0)`}>
          <text y="19" fill={muted} fontSize="12">{hour}</text>
          <path d="M0 27v67" stroke={line} />
        </g>
      ))}
      {['Leo', 'Kai'].map((name, row) => (
        <g key={name} transform={`translate(0 ${34 + row * 32})`}>
          <text x="10" y="16" textAnchor="start">{name}</text>
          <rect x={x(0)} width="240" height="22" rx="4" fill="currentColor" fillOpacity=".04" />
        </g>
      ))}
      {[[0, 4, 34], [9, 12, 34], [5, 6, 66]].map(([a, b, y]) => (
        <rect key={a} x={x(a)} y={y} width={x(b) - x(a)} height="22" rx="4" fill={`url(#${hatch})`} stroke={muted} />
      ))}
      {label && <g color={color}>
        <rect className="qd-slot" x={x(start)} width={20 * span} y="28" height="66" rx="5"
          stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity=".1" />
        <g key={label} className="qd-reveal" fill="currentColor">
          <text x={x(start + span / 2)} y="117" fontWeight="510">{label}</text>
        </g>
      </g>}
    </>
  )
}

// Each sequence follows the values and intermediate steps of one bank variant.
const diagrams: Partial<Record<string, ComponentType<Frame>>> = {
  'spatial-9': Route,
  'extraction-12': Parcel,
  'arithmetic-5': Receipt,
  'scheduling-12': Calendar,
}

export function QuestionDiagram({ test, step }: { test: TestCase; step: number }) {
  const Diagram = diagrams[questionKey(test)]
  if (!Diagram) return null
  return (
    <svg className="question-diagram" viewBox="0 0 320 130" aria-hidden="true"
      textAnchor="middle" fill="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <Diagram step={step} answer={test.expected} />
    </svg>
  )
}
