import { Check } from 'lucide-react'
import { ModelChoice, recommended, sizeText } from '../components/ModelName'
import { models } from '../inference'
import { Launch, SampleLink, TestPicker, type LandingProps } from './controls'
import { ProofSkills } from './Proof'
import './proof-studio.css'

const largestDownload = Math.max(...models.map(model => model.downloadMB))

export function ProofStudio(props: LandingProps) {
  return (
    <div className="landing proof proof-studio proof-compact">
      <h1>What should we test?</h1>
      <div className="studio-setup">
        <ProofSkills {...props} />
        <div className="studio-models" role="radiogroup" aria-label="Local models">
          <div className="studio-columns" aria-hidden="true">
            <span>Local model</span>
            <span>First download <strong>{sizeText(props.model.downloadMB)}</strong></span>
          </div>
          {models.map(model => (
            <label key={model.id}>
              <input type="radio" name="model" value={model.id} checked={props.model === model}
                aria-label={`${model.name} ${model.size}, ${sizeText(model.downloadMB)} download${recommended(model) ? ', Recommended' : ''}`}
                onChange={() => props.selectModel(model)} />
              <ModelChoice model={model} />
              <span className="studio-scale" aria-hidden="true">
                <span style={{ width: 100 * model.downloadMB / largestDownload + '%' }} />
              </span>
              <span className="studio-size">{sizeText(model.downloadMB)}</span>
              <Check aria-hidden="true" />
            </label>
          ))}
        </div>
      </div>
      <div className="launch studio-launch">
        <TestPicker {...props} />
        <Launch {...props} />
      </div>
      <SampleLink {...props} />
    </div>
  )
}
