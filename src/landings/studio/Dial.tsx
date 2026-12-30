import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { modelDescription, ModelName, recommended, sizeText } from '../../components/ModelName'
import { models } from '../../inference'
import type { LandingProps } from '../controls'
import { swipeStep } from './swipe'
import './dial.css'

const count = models.length
const half = Math.floor(count / 2)

function offset(index: number, center: number) {
  return (index - center + count + half) % count - half
}

export function Dial({ model, selectModel, horizontal: alwaysHorizontal = false }: LandingProps & { horizontal?: boolean }) {
  const current = models.findIndex(item => item.id === model.id)
  const [previous, setPrevious] = useState(current)
  const start = useRef<{ id: number; x: number; y: number; horizontal: boolean } | null>(null)

  function move(steps: number) {
    setPrevious(current)
    selectModel(models[(current + steps + count) % count])
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return
    const horizontal = alwaysHorizontal || matchMedia('(max-width: 760px)').matches
    const target = event.target as Element
    if (!horizontal && (event.pointerType !== 'touch' || !target.closest('[data-distance="0"]'))) return
    start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, horizontal }
    // Preserve taps on the arrow buttons and neighboring model names until a drag starts.
    if (!target.closest('button, [data-distance="1"]')) event.currentTarget.setPointerCapture(event.pointerId)
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const origin = start.current
    if (!origin || origin.id !== event.pointerId || !event.buttons) return
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    if (Math.abs(origin.horizontal ? dx : dy) < 8) return
    // Once dragging, release on the dial so a swipe can't also tap a model or arrow.
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId)
    if (origin.horizontal) {
      event.currentTarget.style.setProperty('--drag', Math.max(-36, Math.min(dx * .6, 36)) + 'px')
    }
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    const origin = start.current
    if (!origin || origin.id !== event.pointerId) return
    start.current = null
    event.currentTarget.style.removeProperty('--drag')
    if (event.type === 'pointercancel') return
    const step = swipeStep(event.clientX - origin.x, event.clientY - origin.y, origin.horizontal)
    if (step) move(step)
  }

  return (
    <div className="studio-dial" data-horizontal={alwaysHorizontal || undefined} onPointerDown={begin} onPointerMove={drag}
      onPointerUp={finish} onPointerCancel={finish}>
      <button className="round" aria-label="Previous model" onClick={() => move(-1)}>
        <ChevronUp />
      </button>
      <div className="dial-track" role="radiogroup" aria-label="Local models">
        {models.map((item, index) => {
          const steps = offset(index, current)
          // Reposition rows crossing the back of the wheel without sliding through the center.
          const wrapped = Math.abs(steps - offset(index, previous)) > half
          return (
            <label key={item.id} data-distance={Math.abs(steps)}
              style={{
                '--dial-position': steps,
                transition: wrapped ? 'none' : undefined,
              } as CSSProperties}>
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
