import { memo, type ComponentType } from 'react'
import { groups, type TestCase } from '../bench/suite'
import type { LandingProps } from './controls'
import { DrawingFrame, type DrawingProps } from './art/DrawingFrame'
import { Fold } from './art/Fold'
import { FacetTurn } from './art/FacetTurn'
import { useGesture } from './motion/sequence'
import { categoryFor } from './selection/choices'
import './proof.css'

const FoldDrawing = memo(function FoldDrawing(props: DrawingProps) {
  return <DrawingFrame {...props} art="fold" Draw={Fold} />
})

type SkillProps = Pick<LandingProps, 'selection' | 'selectTests' | 'art' | 'motion' | 'motionPaused'> & {
  Illustration?: ComponentType<DrawingProps>
  onPreview?: (group: TestCase['group']) => void
}

type SkillDrawing = Pick<SkillProps, 'art' | 'motion' | 'motionPaused' | 'Illustration'> & {
  group: TestCase['group']
  turnOnce?: boolean
}

export function Drawing({ group, art, Illustration = FoldDrawing, motion, motionPaused, turnOnce }: SkillDrawing) {
  return (
    <Illustration group={group} art={art}>
      {group === 'Quantitative' && (turnOnce || motion === 'turn' || motion === 'drift')
        ? <FacetTurn once={turnOnce} continuous={motion === 'drift'} paused={motionPaused} />
        : null}
    </Illustration>
  )
}

export function Skill({ group, selection, selectTests, onPreview, ...drawing }: SkillProps & SkillDrawing) {
  const { count, total, checked, locked, next } = categoryFor(group, selection)

  return (
    <button aria-pressed={checked} disabled={locked} onClick={() => selectTests(next)}
      onFocus={() => onPreview?.(group)} onPointerMove={onPreview && (() => onPreview(group))}>
      <Drawing group={group} {...drawing} />
      {group}
      <span>{count} of {total}</span>
    </button>
  )
}

export function Skills(props: SkillProps) {
  const gesture = useGesture(props.motion, props.selection, props.motionPaused)
  return (
    <div className="skills" data-gesture={gesture}>
      {groups.map(group => <Skill key={group} group={group} {...props} turnOnce={gesture === 'Quantitative'} />)}
    </div>
  )
}
