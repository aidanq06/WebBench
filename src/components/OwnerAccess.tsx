import { useEffect, useRef, useState } from 'react'
import { LockKeyhole, LockKeyholeOpen } from 'lucide-react'
import { Dialog } from './Dialog'
import './owner.css'

type Session = { Tools: typeof import('../landings/PrototypeTools').default; expiresAt: number }

// This preference only shows the PIN prompt. The server still verifies every session.
const lockPreference = 'webbench.showOwnerLock'

function showLockByDefault() {
  if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return true
  try { return localStorage.getItem(lockPreference) === '1' } catch { return false }
}

async function session(method: 'GET' | 'POST' | 'DELETE', pin?: string): Promise<Session | undefined> {
  const response = await fetch('/api/owner', {
    method, cache: 'no-store',
    ...(pin && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) }),
  })
  if (!response.ok) {
    if (response.status === 401) throw new Error('That PIN didn’t match. Try again.')
    if (response.status === 429) throw new Error('Too many attempts. Try again in five minutes.')
    if (response.status === 503) throw new Error('Owner access isn’t configured on this site.')
    throw new Error('Owner access is unavailable. Please try again.')
  }
  const { unlocked, expiresAt } = await response.json()
  if (unlocked === true && expiresAt > Date.now()) {
    const { default: Tools } = await import('../landings/PrototypeTools')
    return { Tools, expiresAt }
  }
}

export function useOwner(route: string, leaveSection: () => void) {
  const [owner, setOwner] = useState<Session>()
  const [showLock, setShowLock] = useState(showLockByDefault)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const revision = useRef(0)

  useEffect(() => {
    if (open) input.current?.select()
  }, [open, error])

  useEffect(() => {
    // Another tab can end the session while this one is in the background.
    if (busy) return
    function refresh() {
      if (document.hidden) return
      const current = ++revision.current
      session('GET').catch(() => undefined).then(value => {
        if (current !== revision.current) return
        setOwner(value)
        if (!value) document.removeEventListener('visibilitychange', refresh)
      })
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      revision.current++
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [busy])
  useEffect(() => {
    if (!owner) return
    setShowLock(true)
    try { localStorage.setItem(lockPreference, '1') } catch { /* Keep the shortcut for this tab. */ }
    const timeout = window.setTimeout(() => setOwner(undefined), Math.max(0, owner.expiresAt - Date.now()))
    return () => window.clearTimeout(timeout)
  }, [owner])

  async function change(pin?: string) {
    revision.current++
    setBusy(true)
    setError('')
    try {
      const next = await session(pin ? 'POST' : 'DELETE', pin)
      if (pin && !next) throw new Error('Couldn’t start a session. Check your browser’s cookie settings.')
      if (!next) {
        const url = new URL(location.href)
        for (const key of ['layout', 'art', 'motion', 'selection', 'demo', 'line']) url.searchParams.delete(key)
        window.history.replaceState(null, '', url)
      }
      if (location.hash === '#owner' || (!next && location.hash === '#illustrations')) leaveSection()
      setOwner(next)
      setOpen(false)
    } catch (failure) {
      setError(failure instanceof Error && !(failure instanceof TypeError) ? failure.message : 'Couldn’t reach the server. Please try again.')
      setOpen(true)
    } finally {
      setBusy(false)
    }
  }

  const label = owner ? 'Lock prototypes' : 'Unlock prototypes'
  const lock = (owner || showLock || route === '#owner') && <>
    <button className="round owner-lock" aria-label={label} title={label} disabled={busy} onClick={() => {
      if (owner) void change()
      else { setError(''); setOpen(true) }
    }}>{owner ? <LockKeyholeOpen /> : <LockKeyhole />}</button>
    {open && <Dialog title="Prototype access" close={() => setOpen(false)}>
      <form className="owner-form" onSubmit={event => {
        event.preventDefault()
        if (!busy) void change(owner ? undefined : String(new FormData(event.currentTarget).get('pin')))
      }}>
        {!owner && <label>Enter your six-digit PIN
          <input ref={input} name="pin" type="password" inputMode="numeric" autoComplete="off" required
            pattern="[0-9]{6}" maxLength={6} readOnly={busy} />
        </label>}
        {error && <p role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{owner ? 'Lock prototypes' : 'Unlock'}</button>
      </form>
    </Dialog>}
  </>
  return { Tools: owner?.Tools, lock }
}
