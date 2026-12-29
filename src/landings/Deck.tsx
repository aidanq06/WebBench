import { memo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ProviderMark, recommended, sizeText } from '../components/ModelName'
import { models } from '../inference'
import { Launch, SampleLink, TestPicker, type LandingProps } from './controls'
import './deck.css'

// Each engraving is one shape printed repeatedly around a common center.
const plates = [
  { copies: 62, shape: <ellipse cx="60" rx="35" ry="51" /> },
  { copies: 32, angle: 55, taper: .83, shape: <path d="M0-95 C30-95 95-55 95 0 S43 95 0 95 S-95 5-95 0 S-30-95 0-95Z" /> },
  { copies: 26, angle: 92, taper: .85, shape: <rect x="-68" y="-68" width="136" height="136" rx="11" /> },
  { copies: 38, shape: <path d="M24 0 Q72-154 91-18 Q92 51 24 0Z" /> },
  { copies: 60, shape: <ellipse cx="47" cy="12" rx="17" ry="73" transform="rotate(25 47 12)" /> },
  { copies: 27, angle: 64, taper: .74, shape: <path d="M0-97 Q6-26 84 49 Q0 19-84 49 Q-6-26 0-97Z" /> },
  { copies: 32, angle: 155, taper: .5, shape: <path d="M-90 0C-64-108 64 108 90 0C64-108-64 108-90 0Z" /> },
]

const Engraving = memo(function Engraving({ index }: { index: number }) {
  const { copies, angle = 360, taper = 0, shape } = plates[index % plates.length]
  return (
    <svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeWidth={1.5}>
      {Array.from({ length: copies }, (_, i) => (
        <g key={i} transform={`rotate(${angle * i / copies}) scale(${1 - taper * i / copies})`}>{shape}</g>
      ))}
    </svg>
  )
})

export function Deck(props: LandingProps) {
  const { model, selectModel } = props
  const selected = models.indexOf(model)

  function step(by: number) {
    selectModel(models[(selected + by + models.length) % models.length])
  }

  return (
    <div className="landing deck">
      <div className="deck-fan" role="radiogroup" aria-label="Local models">
        {models.map((item, i) => {
          const offset = (i - (models.length - 1) / 2) / Math.max(1, models.length - 1)
          const distance = i - selected
          return (
            <label key={item.id} className="deck-card" title={item.name + ' ' + item.size} style={{
              left: 50 + offset * 57 + '%',
              top: 19 + offset * offset * 52 + '%',
              rotate: offset * 40 + 'deg',
              zIndex: models.length - Math.abs(distance),
            }}>
              <input type="radio" name="model" value={item.id} aria-label={item.name + ' ' + item.size + (recommended(item) ? ', Recommended' : '')}
                checked={i === selected} onChange={() => selectModel(item)} />
              <span className="deck-face" aria-hidden="true">
                <span className="deck-corner" style={{ alignSelf: distance > 0 ? 'end' : 'start' }}>
                  <ProviderMark provider={item.provider} />{item.size}
                </span>
                <Engraving index={i} />
                <span className="deck-caption">{recommended(item) ? <span className="recommended">Recommended</span> : item.name}</span>
              </span>
            </label>
          )
        })}
      </div>
      <div className="deck-title">
        <button className="round" aria-label="Previous model" onClick={() => step(-1)}><ChevronLeft /></button>
        <h1 aria-live="polite">{model.name} <span>{model.size}</span></h1>
        <button className="round" aria-label="Next model" onClick={() => step(1)}><ChevronRight /></button>
      </div>
      <p>{sizeText(model.downloadMB)} download · {sizeText(model.vramMB)} GPU memory</p>
      <div className="launch">
        <TestPicker {...props} />
        <Launch {...props} />
      </div>
      <SampleLink {...props} />
    </div>
  )
}
