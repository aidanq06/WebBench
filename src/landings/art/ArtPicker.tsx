import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Grid2X2, Heart } from 'lucide-react'
import { groups } from '../../bench/suite'
import { Dialog } from '../../components/Dialog'
import { artKeys, Illustration, illustrations, isArt, type Art } from './index'
import './picker.css'

type Props = {
  art: Art
  select: (choice: Art) => void
  browsing: boolean
  open: () => void
  close: () => void
}

const favoritesKey = 'webbench.favoriteArt'

function loadFavorites(): Art[] {
  try {
    const list = JSON.parse(localStorage.getItem(favoritesKey) ?? '[]')
    if (Array.isArray(list)) return list.filter(isArt)
  } catch { /* Local preferences are optional. */ }
  return []
}

export function ArtPicker({ art, select, browsing, open, close }: Props) {
  const [favorites, setFavorites] = useState(loadFavorites)
  const [savedOnly, setSavedOnly] = useState(false)
  const choices = savedOnly && favorites.length ? artKeys.filter(key => favorites.includes(key)) : artKeys
  const compareSaved = savedOnly && choices.length > 1
  const label = illustrations[art].label
  const selected = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (browsing && art !== 'original') selected.current?.scrollIntoView({ block: 'nearest' })
  }, [browsing, art, savedOnly])

  function toggle(key: Art) {
    const next = favorites.includes(key) ? favorites.filter(item => item !== key) : [...favorites, key]
    setFavorites(next)
    if (!next.length) setSavedOnly(false)
    try { localStorage.setItem(favoritesKey, JSON.stringify(next)) } catch { /* In memory only */ }
  }

  function step(by: number) {
    const sequence = compareSaved ? choices : artKeys
    const index = sequence.indexOf(art)
    const start = index < 0 && by < 0 ? 0 : index
    select(sequence[(start + by + sequence.length) % sequence.length])
  }

  return (
    <>
      <div className="art-picker" role="group" aria-label="Illustrations" onKeyDown={e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          step(e.key === 'ArrowLeft' ? -1 : 1)
        }
      }}>
        <button aria-label="Previous illustration set" title="Previous illustration set" onClick={() => step(-1)}><ChevronLeft /></button>
        <button className="art-browse" onClick={open} aria-label={'Browse illustrations, ' + label} aria-haspopup="dialog"
          title={'Browse illustrations · ' + label}>
          <Grid2X2 /><span aria-live="polite">{art === 'original' ? 'Illustrations' : label}</span>
          {compareSaved && <Heart fill="currentColor" />}
        </button>
        <button aria-label="Next illustration set" title="Next illustration set" onClick={() => step(1)}><ChevronRight /></button>
      </div>
      {browsing && <Dialog title="Illustrations" close={close} actions={
        <div className="art-filters" role="group" aria-label="Filter illustrations">
          <button aria-pressed={!savedOnly} onClick={() => setSavedOnly(false)}>All <span>{artKeys.length}</span></button>
          <button aria-pressed={savedOnly} onClick={() => setSavedOnly(true)} disabled={!favorites.length}>
            Saved <span>{favorites.length}</span>
          </button>
        </div>
      }>
        <div className="art-gallery">
          {choices.map(key => {
            const name = illustrations[key].label
            const saved = favorites.includes(key)
            return (
              <div key={key} className="art-set" ref={art === key ? selected : undefined}>
                <button className="art-choose" aria-pressed={key === art} aria-label={'Use ' + name} onClick={() => select(key)}>
                  <span className="art-samples">
                    {groups.map(group => <Illustration key={group} group={group} art={key} />)}
                  </span>
                  <span className="art-caption">
                    <span>{String(artKeys.indexOf(key) + 1).padStart(2, '0')}</span>
                    {name}{key === art && <Check />}
                  </span>
                </button>
                <button className="art-save round" aria-pressed={saved} aria-label={'Save ' + name}
                  title={saved ? 'Remove from saved' : 'Save ' + name} onClick={() => toggle(key)}>
                  <Heart fill={saved ? 'currentColor' : 'none'} />
                </button>
              </div>
            )
          })}
        </div>
      </Dialog>}
    </>
  )
}
