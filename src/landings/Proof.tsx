import { groups, tests, type TestCase } from '../bench/suite'
import { Launch, ModelPicker, SampleLink, TestPicker, type LandingProps } from './controls'
import { Illustration } from './art'
import { FacetTurn } from './art/FacetTurn'
import './proof.css'

type SkillProps = Pick<LandingProps, 'selection' | 'selectTests' | 'art' | 'motion' | 'motionPaused'> & {
  onPreview?: (group: TestCase['group']) => void
}

export function ProofSkill({ group, art, selection, selectTests, onPreview, motion, motionPaused }: SkillProps & { group: TestCase['group'] }) {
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
      <Illustration group={group} art={art}>
        {group === 'Quantitative' && (motion === 'turn' || motion === 'drift')
          ? <FacetTurn continuous={motion === 'drift'} paused={motionPaused} />
          : null}
      </Illustration>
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
