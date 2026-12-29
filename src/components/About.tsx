import { useEffect, useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { LocalIllustration } from './LocalIllustration'
import './about.css'

export default function About() {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const previous = document.title
    document.title = 'About WebBench'
    heading.current?.focus({ preventScroll: true })
    return () => { document.title = previous }
  }, [])

  return (
    <article className="about-page">
      <div>
        <h1 ref={heading} tabIndex={-1}>About WebBench</h1>
        <p>WebBench uses WebGPU to run small language models in your browser so you can compare their speed and accuracy on your own computer.</p>
        <p>I built WebBench to see how small a model could be and still handle everyday tasks. I wanted to watch it work through each question and check every grade myself.</p>
        <a href="https://aidanquach.dev/" target="_blank" rel="noopener noreferrer" aria-label="Aidan Quach’s portfolio">
          Aidan Quach <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      <LocalIllustration />
    </article>
  )
}
