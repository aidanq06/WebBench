import type { ReactNode } from 'react'
import { Launch, SampleLink, TestPicker, type LandingProps } from './controls'
import { ProofHeading } from './ProofHeading'
import { Skills } from './Skills'
import { Dial } from './studio/Dial'
import './motion/flight.css'
import './motion/gestures.css'
import './proof-studio.css'

type ShellProps = LandingProps & { skills: ReactNode; children: ReactNode }

export function StudioShell({ skills, children, ...props }: ShellProps) {
  return (
    <div className="landing proof proof-studio proof-compact">
      <ProofHeading />
      <div className="studio-setup" data-motion={props.motion} data-paused={props.motionPaused || undefined}>
        {skills}
        <div className="studio-panel">{children}</div>
      </div>
      <div className="launch studio-launch">
        <TestPicker {...props} />
        <Launch {...props} />
      </div>
      <SampleLink {...props} />
    </div>
  )
}

export function PublicStudio(props: LandingProps) {
  const setup = { ...props, motion: 'shuffle' as const }
  return (
    <StudioShell {...setup} skills={<Skills {...setup} />}>
      <Dial {...props} />
    </StudioShell>
  )
}
