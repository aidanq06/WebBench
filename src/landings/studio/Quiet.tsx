import { Check } from 'lucide-react'
import { ModelChoice, modelDescription, sizeText } from '../../components/ModelName'
import { models } from '../../inference'
import type { LandingProps } from '../controls'
import './quiet.css'

export function Quiet({ model, selectModel }: LandingProps) {
  return (
    <div className="studio-quiet" role="radiogroup" aria-label="Local models">
      {models.map(item => (
        <label key={item.id}>
          <input type="radio" name="model" value={item.id} checked={model.id === item.id}
            aria-label={modelDescription(item)} onChange={() => selectModel(item)} />
          <ModelChoice model={item} />
          <span className="quiet-size" title="First download">{sizeText(item.downloadMB)}</span>
          <Check aria-hidden="true" />
        </label>
      ))}
    </div>
  )
}
