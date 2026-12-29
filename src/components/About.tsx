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
        <p>I started WebBench to show off a chatbot with no message limit. With WebGPU, the model runs in your browser on your own computer, so you can chat as much as you like.</p>
        <p>I first learned about benchmarking while working with a startup that builds reinforcement learning environments. That inspired me to build the benchmark you see here. You can give different models the same questions and compare their speed and accuracy.</p>
        <a href="https://aidanquach.dev/" target="_blank" rel="noopener noreferrer" aria-label="Aidan Quach’s portfolio">
          Aidan Quach <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      <LocalIllustration />
    </article>
  )
}
