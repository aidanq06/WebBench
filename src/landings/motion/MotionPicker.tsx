import { useRef, useState } from 'react'
import { Aperture, Check, ChevronDown, ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'
import { motionKeys, stepMotion, studies, type Motion } from './studies'
import './picker.css'

type Props = {
  motion: Motion
  select: (next?: Motion) => void
  paused: boolean
  toggle: () => void
}

export function MotionPicker({ motion, select, paused, toggle }: Props) {
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const { name, detail } = studies[motion]
  const playLabel = paused ? 'Resume motion' : 'Pause motion'
  function step(by: 1 | -1) {
    select(stepMotion(motion, by))
  }

  return (
    <div className="motion-picker" role="group" aria-label="Motion preview">
      <div className="motion-controls" onKeyDown={event => {
        if (event.metaKey || event.altKey || event.ctrlKey) return
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          step(event.key === 'ArrowLeft' ? -1 : 1)
        }
        if (event.key === 'Escape' && !open) select()
      }}>
        <button aria-label="Previous motion" title="Previous motion" onClick={() => step(-1)}><ChevronLeft /></button>
        <button className="motion-name" popoverTarget="motion-list" aria-expanded={open} title={detail}
          aria-label={'Choose motion, ' + name}>
          <Aperture /><span aria-live="polite">{name}</span><ChevronDown />
        </button>
        <button aria-label="Next motion" title="Next motion" onClick={() => step(1)}><ChevronRight /></button>
        <button className="motion-play" aria-label={playLabel} title={playLabel} onClick={toggle} disabled={motion === 'still'}>
          {paused ? <Play /> : <Pause />}
        </button>
        <button aria-label="Exit motion preview" title="Exit motion preview" onClick={() => select()}><X /></button>
      </div>
      <div className="layout-menu motion-menu" popover="auto" id="motion-list" ref={menu}
        onToggle={e => setOpen(e.newState === 'open')}>
        <span>Fold motion</span>
        <p className="motion-reduced">Your device has reduced motion turned on.</p>
        {motionKeys.map(key => (
          <button key={key} className="option" aria-pressed={key === motion} onClick={() => {
            menu.current?.hidePopover()
            select(key)
          }}>
            <span>{studies[key].name}<small>{studies[key].detail}</small></span>
            {key === motion && <Check />}
          </button>
        ))}
      </div>
    </div>
  )
}
