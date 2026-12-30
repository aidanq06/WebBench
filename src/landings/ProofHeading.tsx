import { createContext, useContext, type ReactNode } from 'react'

export const subtitle = 'The model runs entirely on your device.'
export const SubtitlePreview = createContext<{ text: string; controls: ReactNode } | undefined>(undefined)

export function ProofHeading() {
  const preview = useContext(SubtitlePreview)
  return (
    <>
      {preview?.controls}
      <h1>What should we test?</h1>
      <p className="proof-subtitle" aria-live={preview && 'polite'}>{preview?.text ?? subtitle}</p>
    </>
  )
}
