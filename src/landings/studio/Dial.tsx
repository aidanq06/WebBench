import { useRef, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { modelDescription, ModelName, recommended, sizeText } from '../../components/ModelName'
import { models } from '../../inference'
import type { LandingProps } from '../controls'
import './dial.css'

const count = models.length
const half = Math.floor(count / 2)

function offset(index: number, center: number) {
  return (index - center + count + half) % count - half
}

export function Dial({ model, selectModel }: LandingProps) {
  const current = models.findIndex(item => item.id === model.id)
  const [previous, setPrevious] = useState(current)
  const startY = useRef<number | null>(null)

  function move(steps: number) {
    setPrevious(current)
    selectModel(models[(current + steps + count) % count])
  }

  return (
    <div className="studio-dial">
      <button className="round" aria-label="Previous model" onClick={() => move(-1)}>
        <ChevronUp />
      </button>
      <div className="dial-track" role="radiogroup" aria-label="Local models"
        onPointerDown={event => {
          if (event.pointerType !== 'touch' || !event.isPrimary) return
          if (!(event.target as Element).closest('[data-distance="0"]')) return
          startY.current = event.clientY
          // Capture on the track so lifting a finger won't click the old selection.
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerCancel={() => { startY.current = null }}
        onPointerUp={event => {
          if (startY.current === null || !event.isPrimary || event.pointerType !== 'touch') return
          const travel = startY.current - event.clientY
          startY.current = null
          if (Math.abs(travel) > 22) move(Math.sign(travel))
        }}>
        {models.map((item, index) => {
          const steps = offset(index, current)
          // Reposition rows crossing the back of the wheel without sliding through the center.
          const wrapped = Math.abs(steps - offset(index, previous)) > half
          return (
            <label key={item.id} data-distance={Math.abs(steps)}
              style={{
                transform: `translateY(calc(${steps} * var(--step) + ${Math.sign(steps)} * var(--space)))`,
                transition: wrapped ? 'none' : undefined,
              }}>
              <input type="radio" name="model" value={item.id} checked={steps === 0}
                aria-label={modelDescription(item)} onChange={() => move(steps)} />
              <span className="dial-title"><ModelName model={item} /></span>
            </label>
          )
        })}
      </div>
      <span className="dial-announcement" aria-live="polite" aria-atomic="true">
        {modelDescription(model)}
      </span>
      <div className="dial-detail" key={model.id} aria-hidden="true">
        {recommended(model) && <span className="recommended">Recommended</span>}
        <span>{sizeText(model.downloadMB)} download</span>
      </div>
      <button className="round" aria-label="Next model" onClick={() => move(1)}>
        <ChevronDown />
      </button>
    </div>
  )
}
