import { groups, type TestCase } from '../bench/suite'
import { Launch, ModelPicker, SampleLink, TestPicker, type LandingProps } from './controls'
import { Illustration } from './art'
import { FacetTurn } from './art/FacetTurn'
import { ProofHeading } from './ProofHeading'
import { useGesture } from './motion/sequence'
import { categoryFor } from './selection/choices'
import './proof.css'

type SkillProps = Pick<LandingProps, 'selection' | 'selectTests' | 'art' | 'motion' | 'motionPaused'> & {
  onPreview?: (group: TestCase['group']) => void
}

type DrawingProps = Pick<SkillProps, 'art' | 'motion' | 'motionPaused'> & {
  group: TestCase['group']
  turnOnce?: boolean
}

export function ProofDrawing({ group, art, motion, motionPaused, turnOnce }: DrawingProps) {
  return (
    <Illustration group={group} art={art}>
      {group === 'Quantitative' && (turnOnce || motion === 'turn' || motion === 'drift')
        ? <FacetTurn once={turnOnce} continuous={motion === 'drift'} paused={motionPaused} />
        : null}
    </Illustration>
  )
}

export function ProofSkill({ group, selection, selectTests, onPreview, ...drawing }: SkillProps & DrawingProps) {
  const { count, total, checked, locked, next } = categoryFor(group, selection)

  return (
    <button aria-pressed={checked} disabled={locked} onClick={() => selectTests(next)}
      onFocus={() => onPreview?.(group)} onPointerMove={onPreview && (() => onPreview(group))}>
      <ProofDrawing group={group} {...drawing} />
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
