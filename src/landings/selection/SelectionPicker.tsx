import { useRef, useState } from 'react'
import { Check, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { selectionKeys, selectionStudies, stepSelectionStudy, type SelectionStudy } from './studies'
import '../motion/picker.css'
import './picker.css'

type Props = {
  study: SelectionStudy
  select: (next?: SelectionStudy) => void
}

export function SelectionPicker({ study, select }: Props) {
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const { name, detail } = selectionStudies[study]
  const index = selectionKeys.indexOf(study) + 1
  const step = (by: 1 | -1) => select(stepSelectionStudy(study, by))

  return (
    <div className="motion-picker selection-picker" role="group" aria-label="Test selection preview">
      <div className="motion-controls" onKeyDown={event => {
        if (open || event.metaKey || event.altKey || event.ctrlKey) return
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          step(event.key === 'ArrowLeft' ? -1 : 1)
        }
        if (event.key === 'Escape') select()
      }}>
        <button aria-label="Previous selection design" onClick={() => step(-1)}><ChevronLeft /></button>
        <button className="motion-name" popoverTarget="selection-list" aria-expanded={open} title={detail}
          aria-label={`Choose selection design, ${name}, ${index} of ${selectionKeys.length}`}>
          <small>{index} / {selectionKeys.length}</small>
          <span aria-live="polite">{name}</span><ChevronDown />
        </button>
        <button aria-label="Next selection design" onClick={() => step(1)}><ChevronRight /></button>
        <button aria-label="Exit test selection preview" onClick={() => select()}><X /></button>
      </div>
      <div className="layout-menu motion-menu" popover="auto" id="selection-list" ref={menu}
        onToggle={e => setOpen(e.newState === 'open')}>
        <span>Test selection</span>
        {selectionKeys.map(key => (
          <button key={key} className="option" aria-pressed={key === study} onClick={() => {
            menu.current?.hidePopover()
            select(key)
          }}>
            <span>{selectionStudies[key].name}<small>{selectionStudies[key].detail}</small></span>
            {key === study && <Check />}
          </button>
        ))}
      </div>
    </div>
  )
}
