import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import './dialog.css'

type Props = { title: string; close: () => void; wide?: boolean; actions?: ReactNode; children: ReactNode }

export function Dialog({ title, close, wide, actions, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} className={wide ? 'sheet wide' : 'sheet'} aria-labelledby={titleId}
      onCancel={close} onClick={e => { if (e.target === ref.current) close() }}>
      <div className="sheet-body">
        <div className="row sheet-head">
          <h2 id={titleId}>{title}</h2>
          {actions}
          <button className="round" aria-label="Close" onClick={close}><X /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
