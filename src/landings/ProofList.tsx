import { groups, tests } from '../bench/suite'
import type { LandingProps } from './controls'
import { ProofLaunch, ProofSkill } from './Proof'
import { ProofHeading } from './ProofHeading'
import './proof-list.css'

export function ProofList(props: LandingProps) {
  const { selection, selectTests } = props
  return (
    <div className="landing proof proof-list">
      <ProofHeading />
      <div className="skills">
        {groups.map(group => (
          <div key={group} role="group" aria-label={group}>
            <ProofSkill group={group} {...props} />
            <div className="proof-checks">
              {tests.filter(test => test.group === group).map(test => {
                const checked = selection.includes(test)
                return (
                  <label key={test.id}>
                    <input type="checkbox" checked={checked} disabled={checked && selection.length === 1}
                      onChange={() => selectTests(tests.filter(item => item === test ? !checked : selection.includes(item)))} />
                    {test.name}
                  </label>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <ProofLaunch {...props} />
    </div>
  )
}
