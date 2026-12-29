import { groups, tests, type TestCase } from '../bench/suite'
import { Launch, ModelPicker, SampleLink, TestPicker, type LandingProps } from './controls'
import './proof.css'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

function Sketch({ group }: { group: TestCase['group'] }) {
  return (
    <svg viewBox="0 0 150 120" aria-hidden="true" stroke="currentColor" strokeWidth={1.15}
      strokeLinecap="round" strokeLinejoin="round" fill="none">
      {group === 'Reasoning' && <>
        {range(4).map(i => (
          <g key={i} transform={'translate(' + (29 + i * 16) + ' ' + (84 - i * 17) + ')'}>
            <path d="M0 0l35-17 16 8-35 17ZM0 0v10l16 8V8M16 18l35-17V-9" fill="var(--paper)" />
            {range(8).map(j => <path key={j} d={'M' + 2 * j + ' ' + j + 'v10'} />)}
          </g>
        ))}
        <circle className="ball" cx={99} cy={20} r={6} fill="currentColor" />
      </>}
      {group === 'Language' && <g transform="rotate(-12 75 60)">
        {range(5).map(i => <rect key={i} x={40 + i * 4} y={31 - i * 5} width={56} height={76} fill="var(--paper)" />)}
        <text x={64} y={49} fill="currentColor" stroke="none" fontFamily="Georgia,serif" fontSize={39}>Aa</text>
        {range(4).map(i => <path key={i} d={'M65 ' + (58 + i * 6) + 'h' + (i === 3 ? 21 : 39)} />)}
      </g>}
      {group === 'Quantitative' && <>
        <path d="M19 88l112-55m-112 0 112 55M75 111V7m-3 5 3-5 3 5" />
        {range(2).map(sign => <g key={sign} transform={sign ? 'translate(150 0) scale(-1 1)' : ''}>
          {range(15).map(i => {
            const u = i / 7 - 1
            return <path key={i} d={'M' + (47 + 28 * u) + ' ' + (42 + 23 * u) + 'q28 ' + (44 + 35 * u) + ' 56 0'} />
          })}
        </g>)}
      </>}
      {group === 'Practical' && <g transform="rotate(13 75 65)">
        <path d="M68 14V7h14v7ZM73 14v8M77 14v8M102 31l5-6m-4-3 8 7" />
        <circle cx={75} cy={64} r={42} /><circle cx={75} cy={64} r={36} />
        {range(60).map(i => <path key={i} transform={'rotate(' + i * 6 + ' 75 64)'} d={i % 5 ? 'M75 31v1' : 'M75 31v5'} />)}
        <path className="hand" d="M75 36v28l18 11" strokeWidth={2.5} /><circle cx={75} cy={64} r={2.5} fill="currentColor" />
      </g>}
    </svg>
  )
}

type SkillProps = Pick<LandingProps, 'selection' | 'selectTests'> & {
  onPreview?: (group: TestCase['group']) => void
}

export function ProofSkill({ group, selection, selectTests, onPreview }: SkillProps & { group: TestCase['group'] }) {
  const count = selection.filter(test => test.group === group).length
  const total = tests.filter(test => test.group === group).length
  const full = count === total
  function toggle() {
    selectTests(tests.filter(test => test.group === group ? !full : selection.includes(test)))
  }

  return (
    <button aria-pressed={full ? true : count ? 'mixed' : false}
      disabled={full && count === selection.length} onClick={toggle}
      onFocus={() => onPreview?.(group)} onPointerMove={onPreview && (() => onPreview(group))}>
      <Sketch group={group} />
      {group}
      <span>{count} of {total}</span>
    </button>
  )
}

export function ProofSkills(props: SkillProps) {
  return (
    <div className="skills">
      {groups.map(group => <ProofSkill key={group} group={group} {...props} />)}
    </div>
  )
}

export function ProofLaunch(props: LandingProps) {
  return (
    <>
      <div className="launch">
        <ModelPicker {...props} />
        <TestPicker {...props} />
        <Launch {...props} />
      </div>
      <SampleLink {...props} />
    </>
  )
}

export function Proof(props: LandingProps) {
  return (
    <div className="landing proof">
      <h1>What should we test?</h1>
      <ProofSkills {...props} />
      <ProofLaunch {...props} />
    </div>
  )
}
