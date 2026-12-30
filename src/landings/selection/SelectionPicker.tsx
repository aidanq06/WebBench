import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { demoKeys, demoStudies, stepDemo, type Demo } from '../walkthrough/studies'
import { selectionKeys, selectionStudies, stepSelectionStudy, type SelectionStudy } from './studies'
import '../motion/picker.css'
import './picker.css'

type PickerProps<K extends string> = {
  title: string
  design: string
  study: K
  keys: readonly K[]
  studies: Record<K, { name: string; detail: string }>
  advance: (current: K, by: 1 | -1) => K
  select: (next?: K) => void
  onOpenChange?: (open: boolean) => void
}

export function SelectionPicker({ study, select }: { study: SelectionStudy; select: (next?: SelectionStudy) => void }) {
  return <StudyPicker title="Test selection" design="selection" study={study} select={select}
    keys={selectionKeys} studies={selectionStudies} advance={stepSelectionStudy} />
}

export function DemoPicker({ demo, select, onOpenChange }: {
  demo: Demo
  select: (next?: Demo) => void
  onOpenChange?: (open: boolean) => void
}) {
  return <StudyPicker title="Question demo" design="demo" study={demo} select={select}
    keys={demoKeys} studies={demoStudies} advance={stepDemo} onOpenChange={onOpenChange} />
}

function StudyPicker<K extends string>({ title, design, study, keys, studies, advance, select, onOpenChange }: PickerProps<K>) {
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const { name, detail } = studies[study]
  const index = keys.indexOf(study) + 1
  const step = (by: 1 | -1) => select(advance(study, by))
  const list = design + '-list'

  useEffect(() => {
    if (!open || !onOpenChange) return
    onOpenChange(true)
    return () => onOpenChange(false)
  }, [open, onOpenChange])

  return (
    <div className="motion-picker selection-picker" role="group" aria-label={title + ' preview'}>
      <div className="motion-controls" onKeyDown={event => {
        if (open || event.metaKey || event.altKey || event.ctrlKey) return
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          step(event.key === 'ArrowLeft' ? -1 : 1)
        }
        if (event.key === 'Escape') select()
      }}>
        <button aria-label={`Previous ${design} design`} onClick={() => step(-1)}><ChevronLeft /></button>
        <button className="motion-name" popoverTarget={list} aria-expanded={open} title={detail}
          aria-label={`Choose ${design} design, ${name}, ${index} of ${keys.length}`}>
          <small>{index} / {keys.length}</small>
          <span aria-live="polite">{name}</span><ChevronDown />
        </button>
        <button aria-label={`Next ${design} design`} onClick={() => step(1)}><ChevronRight /></button>
        <button aria-label={`Exit ${title.toLowerCase()} preview`} onClick={() => select()}><X /></button>
      </div>
      <div className="layout-menu motion-menu" popover="auto" id={list} ref={menu}
        onToggle={e => setOpen(e.newState === 'open')}>
        <span>{title}</span>
        {keys.map(key => (
          <button key={key} className="option" aria-pressed={key === study} onClick={() => {
            menu.current?.hidePopover()
            select(key)
          }}>
            <span>{studies[key].name}<small>{studies[key].detail}</small></span>
            {key === study && <Check />}
          </button>
        ))}
      </div>
    </div>
  )
}
