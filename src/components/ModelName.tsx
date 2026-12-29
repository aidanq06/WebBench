import { models, type Model } from '../inference'
import qwen from '../assets/qwen.svg'
import meta from '../assets/meta.svg'
import google from '../assets/google.svg'
import deepseek from '../assets/deepseek.svg'

const marks = { qwen, meta, google, deepseek }

export function ProviderMark({ provider }: Pick<Model, 'provider'>) {
  return <img src={marks[provider]} alt="" width={17} height={17} className={provider} />
}

export function ModelName({ model }: { model: Model }) {
  return (
    <span className="model-name">
      <ProviderMark provider={model.provider} />
      {model.name} <span>{model.size}</span>
    </span>
  )
}

export function sizeText(mb: number) {
  return mb >= 1000 ? (mb / 1000).toFixed(1) + ' GB' : Math.round(mb) + ' MB'
}

export const defaultModel = models[0]

export function recommended(model: Model) {
  return model.id === defaultModel.id
}

export function modelDescription(model: Model) {
  return `${model.name} ${model.size}, ${sizeText(model.downloadMB)} download${recommended(model) ? ', Recommended' : ''}`
}

export function ModelChoice({ model }: { model: Model }) {
  return (
    <span className="model-choice">
      <ModelName model={model} />
      {recommended(model) && <span className="recommended" title={'Smallest first download · ' + sizeText(model.downloadMB)}>Recommended</span>}
    </span>
  )
}
