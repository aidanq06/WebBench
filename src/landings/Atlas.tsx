import { ModelChoice, recommended, sizeText } from '../components/ModelName'
import { models, type Model } from '../inference'
import { Launch, SampleLink, TestPicker, type LandingProps } from './controls'
import './atlas.css'

const maxMemory = Math.max(...models.map(model => model.vramMB))
const maxDownload = Math.max(...models.map(model => model.downloadMB))
const layers = Array.from({ length: 37 }, (_, i) => i / 36)

function MemoryPlate({ model }: { model: Model }) {
  // Height uses a common scale across models. Twist gives each stack its silhouette.
  const height = 228 * model.vramMB / maxMemory
  const twist = 80 + 105 * model.downloadMB / maxDownload
  return (
    <figure className="atlas-plate">
      <svg viewBox="0 0 480 400" aria-hidden="true" stroke="currentColor" fill="none">
        <g transform="translate(226 200)">
          <g opacity=".35" strokeDasharray="3 4">
            <path d="M0 -190V190" />
            {[-1, 1].map(sign => (
              <path key={sign} className="atlas-plane" style={{ transform: `translateY(${sign * height / 2}px)` }}
                d="M-204 0H210" />
            ))}
          </g>
          {layers.map(t => (
            <g key={t} className="atlas-plane" style={{ transform: `translateY(${(.5 - t) * height}px)` }}>
              <g transform="scale(1 .44)">
                <g className="atlas-plane" style={{ transform: `rotate(${23 + t * twist}deg)` }}>
                  <rect x="-110" y="-110" width="220" height="220" rx="6" fill="var(--paper)"
                    vectorEffect="non-scaling-stroke" />
                  {t === 1 && <g opacity=".55">
                    {layers.map(u => (
                      <path key={u} d={`M${204 * u - 102} -102v204`} strokeWidth=".8" />
                    ))}
                  </g>}
                </g>
              </g>
            </g>
          ))}
          <path d="M201 -1v2" className="atlas-plane" style={{ transform: `scaleY(${height / 2})` }} />
          {[-1, 1].map(sign => (
            <path key={sign} className="atlas-plane" style={{ transform: `translateY(${sign * height / 2}px)` }}
              d="M196 5l10 -10" />
          ))}
        </g>
      </svg>
      <figcaption role="status">
        <span>Estimated GPU memory</span>
        <strong>{sizeText(model.vramMB)}</strong>
      </figcaption>
    </figure>
  )
}

export function Atlas(props: LandingProps) {
  return (
    <div className="landing atlas">
      <div className="atlas-grid">
        <h1>Choose a model</h1>
        <MemoryPlate model={props.model} />
        <div className="atlas-list" role="radiogroup" aria-label="Local models">
          <div className="atlas-columns" aria-hidden="true"><span>Model</span><span>Download</span></div>
          {models.map((model, i) => (
            <label key={model.id}>
              <span className="atlas-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <ModelChoice model={model} />
              <span className="atlas-size">{sizeText(model.downloadMB)}</span>
              <input type="radio" name="model" value={model.id} checked={props.model === model}
                aria-label={`${model.name} ${model.size}, ${sizeText(model.downloadMB)} download${recommended(model) ? ', Recommended' : ''}`}
                onChange={() => props.selectModel(model)} />
            </label>
          ))}
        </div>
        <div className="launch">
          <TestPicker {...props} />
          <Launch {...props} />
        </div>
        <SampleLink {...props} />
      </div>
    </div>
  )
}
