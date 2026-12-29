import { Download } from 'lucide-react'
import { modelDescription, ProviderMark, recommended, sizeText } from '../../components/ModelName'
import { models } from '../../inference'
import type { LandingProps } from '../controls'
import './families.css'

const families = Array.from(new Set(models.map(model => model.provider)), provider => {
  const variants = models.filter(model => model.provider === provider)
  const first = variants[0].name
  const name = variants.every(model => model.name === first) ? first : first.split(' ')[0]
  return { provider, name, variants }
})

export function Families({ model, selectModel }: LandingProps) {
  return (
    <div className="studio-families" role="radiogroup" aria-label="Local models">
      {families.map(({ provider, name, variants }) => (
        <div className="family-row" key={provider}>
          <span className="family-name"><ProviderMark provider={provider} />{name}</span>
          {variants.map(variant => {
            const generation = variant.name.slice(name.length).trim()
            const description = modelDescription(variant)
            return (
              <label key={variant.id} title={description}>
                {recommended(variant) && <span className="recommended">Recommended</span>}
                <input type="radio" name="model" value={variant.id} checked={model.id === variant.id}
                  aria-label={description} onChange={() => selectModel(variant)} />
                <span className="family-size">{generation && `v${generation} · `}{variant.size}</span>
              </label>
            )
          })}
        </div>
      ))}
      <div className="family-summary">
        <span>{model.name} {model.size}</span>
        <span><Download aria-hidden="true" />{sizeText(model.downloadMB)} first download</span>
      </div>
    </div>
  )
}
