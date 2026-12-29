import { ChevronLeft, ChevronRight } from 'lucide-react'
import { recommended, sizeText } from '../../components/ModelName'
import { Sculpture } from '../../components/Sculpture'
import { models } from '../../inference'
import { ModelPicker, type LandingProps } from '../controls'
import './focus.css'

export function Focus({ model, selectModel, openModels }: LandingProps) {
  const index = models.findIndex(item => item.id === model.id)
  function move(step: number) {
    selectModel(models[(index + step + models.length) % models.length])
  }

  return (
    <div className="studio-focus" role="group" aria-label="Local models" onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        move(event.key === 'ArrowLeft' ? -1 : 1)
      }
    }}>
      <div className="focus-stage">
        <button className="round" aria-label="Previous model" onClick={() => move(-1)}><ChevronLeft /></button>
        <Sculpture key={model.id} index={index} active />
        <button className="round" aria-label="Next model" onClick={() => move(1)}><ChevronRight /></button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <ModelPicker model={model} openModels={openModels} />
        <div className="focus-info">
          {recommended(model) && <span className="recommended">Recommended</span>}
          <span>{sizeText(model.downloadMB)} first download</span>
        </div>
      </div>
    </div>
  )
}
