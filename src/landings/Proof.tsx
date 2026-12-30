import { groups, tests, type TestCase } from '../bench/suite'
import { Launch, ModelPicker, SampleLink, TestPicker, type LandingProps } from './controls'
import { Illustration } from './art'
import { FacetTurn } from './art/FacetTurn'
import { ProofHeading } from './ProofHeading'
import { useGesture } from './motion/sequence'
import './proof.css'

type SkillProps = Pick<LandingProps, 'selection' | 'selectTests' | 'art' | 'motion' | 'motionPaused'> & {
  onPreview?: (group: TestCase['group']) => void
}

export function ProofSkill({ group, art, selection, selectTests, onPreview, motion, motionPaused, turnOnce }: SkillProps & {
  group: TestCase['group']
  turnOnce?: boolean
}) {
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
        {group === 'Quantitative' && (turnOnce || motion === 'turn' || motion === 'drift')
          ? <FacetTurn once={turnOnce} continuous={motion === 'drift'} paused={motionPaused} />
          : null}
      </Illustration>
      {group}
      <span>{count} of {total}</span>
    </button>
  )
}

export function ProofSkills(props: SkillProps) {
  const gesture = useGesture(props.motion, props.selection, props.motionPaused)
  return (
    <div className="skills" data-gesture={gesture}>
      {groups.map(group => <ProofSkill key={group} group={group} {...props} turnOnce={gesture === 'Quantitative'} />)}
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
      <ProofHeading />
      <ProofSkills {...props} />
      <ProofLaunch {...props} />
    </div>
  )
}
