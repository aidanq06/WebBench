import { models } from '../inference'
import { ModelChoice } from '../components/ModelName'
import { Launch, SampleLink, TestPicker, type LandingProps } from './controls'
import { Sculpture } from '../components/Sculpture'
import './gallery.css'

export function Gallery(props: LandingProps) {
  return (
    <div className="landing gallery">
      <h1>Choose a model</h1>
      <p className="subtitle">Watch it solve problems on your device.</p>
      <div className="exhibits" role="radiogroup" aria-label="Local models">
        {models.map((model, index) => (
          <label key={model.id}>
            <input type="radio" name="model" value={model.id} checked={props.model === model}
              onChange={() => props.selectModel(model)} />
            <Sculpture index={index} active={props.model === model} />
            <ModelChoice model={model} />
          </label>
        ))}
      </div>
      <div className="launch">
        <TestPicker {...props} />
        <Launch {...props} />
      </div>
      <SampleLink {...props} />
    </div>
  )
}
