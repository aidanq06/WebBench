import { models, type Model } from '../inference'
import qwen from '../assets/qwen.svg'
import meta from '../assets/meta.svg'
import google from '../assets/google.svg'

const marks = { qwen, meta, google }

export function ModelName({ model }: { model: Model }) {
  return (
    <span className="model-name">
      <img src={marks[model.provider]} alt="" width={17} height={17} className={model.provider} />
      {model.name} <span>{model.size}</span>
    </span>
  )
}

export function sizeText(mb: number) {
  return mb >= 1000 ? (mb / 1000).toFixed(1) + ' GB' : Math.round(mb) + ' MB'
}

export const defaultModel = models[0]
