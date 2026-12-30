import { useRef, type CSSProperties, type ReactNode } from 'react'
import { Check, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { Launch, ModelPicker, SampleLink, TestPicker, type LandingProps } from '../controls'
import { Drawing } from '../Skills'
import { ProofHeading } from '../ProofHeading'
import { swipeStep } from '../studio/swipe'
import { examples } from './examples'
import { useWalkthrough } from './playback'
import { QuestionDiagram } from './QuestionDiagram'
import type { Demo } from './studies'
import '../motion/flight.css'
import '../motion/gestures.css'
import '../proof-studio.css'
import './walkthrough.css'

type Player = ReturnType<typeof useWalkthrough>
type Scene = { player: Player; demo: Demo }

function Categories({ player, demo }: Scene) {
  return (
    <div className="demo-categories" role="group" aria-label="Preview a category"
      style={{ '--active': player.index } as CSSProperties}>
      {examples.map(({ test }, index) => {
        const active = player.index === index
        return (
          <button key={test.id} aria-current={active ? 'true' : undefined}
            aria-label={`Preview ${test.group}, ${test.name}`}
            data-gesture={active ? test.group : undefined} data-after={index > player.index || undefined}
            onClick={() => player.choose(index)}>
            <Drawing group={test.group} motionPaused={!player.playing}
              turnOnce={active && test.group === 'Quantitative'} />
            <span>{test.group}{demo === 'stack' && <small>{test.name}</small>}</span>
            {demo === 'outline' && <span className="demo-topic">{test.name}</span>}
          </button>
        )
      })}
    </div>
  )
}

const stepNames = ['Question', 'First step', 'Second step', 'Answer']

function Playback({ player, demo }: Scene) {
  const Icon = player.playing ? Pause : Play
  return (
    <div className="demo-playback" role="group" aria-label="Example playback">
      <button className="round" aria-label={player.playing ? 'Pause examples' : 'Play examples'}
        onClick={player.toggle}><Icon /></button>
      <div className="demo-track">
        {stepNames.map((name, step) => (
          <button key={name} aria-label={`Show ${name.toLowerCase()}`}
            title={name} onClick={() => player.seek(step)}
            aria-current={player.step === step ? 'step' : undefined} data-complete={step < player.step || undefined}>
            <span>{player.step === step &&
              <i key={player.key} style={{ animationDuration: player.duration + 'ms' }} />}</span>
          </button>
        ))}
      </div>
      {demo === 'stack' && <>
        <button className="round" aria-label="Previous example" onClick={player.previous}><ChevronLeft /></button>
        <button className="round" aria-label="Next example" onClick={player.next}><ChevronRight /></button>
      </>}
    </div>
  )
}

function Caption({ step, text }: { step: number; text: string }) {
  return step === 3
    ? <span className="demo-answer"><Check /> Answer <strong>{text}</strong></span>
    : <span>{text}</span>
}

function Example({ player, demo }: Scene) {
  const { index, step } = player
  const { test, captions } = examples[index]
  const start = useRef<{ x: number; y: number } | null>(null)
  const notebook = demo === 'notebook'
  const stack = demo === 'stack'

  return (
    <section className="demo-example" aria-label="Question bank example"
      style={{ '--active': index } as CSSProperties}>
      <div className="demo-meta">
        <span>Example <span className="demo-name">· {stack ? test.group : test.name}</span></span>
        <Playback player={player} demo={demo} />
      </div>
      <div className="demo-page" key={test.id}
        style={step === 3 && player.playing
          ? { '--exit': `demo-out .23s ${player.duration - 230}ms ease-in` } as CSSProperties : undefined}
        onPointerDown={event => {
          if (!stack || !event.isPrimary || event.button !== 0) return
          start.current = { x: event.clientX, y: event.clientY }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerCancel={() => { start.current = null }}
        onPointerUp={event => {
          if (!start.current || !event.isPrimary) return
          const move = swipeStep(event.clientX - start.current.x, event.clientY - start.current.y, true)
          start.current = null
          if (move > 0) player.next()
          if (move < 0) player.previous()
        }}>
        <h2>{test.question}</h2>
        <span className="demo-context">{test.context}</span>
        <QuestionDiagram test={test} step={step} />
        {notebook
          ? <ol className="demo-notes">
              {captions.slice(0, step + 1).map((text, i) => (
                <li key={i} data-current={i === step || undefined}>
                  <Caption step={i} text={text} />
                </li>
              ))}
            </ol>
          : <p key={step} className="demo-caption"><Caption step={step} text={captions[step]} /></p>}
      </div>
    </section>
  )
}

export function Notebook(props: LandingProps) {
  return <Walkthrough {...props} demo="notebook" />
}

export function Walkthrough(props: LandingProps & { demo: Demo; dial?: ReactNode }) {
  const { demo, motionPaused } = props
  const player = useWalkthrough(!!motionPaused)
  const withDial = !!props.dial
  return (
    <div className="landing proof proof-studio walkthrough" data-demo={demo}>
      <ProofHeading />
      <div className="demo-setup">
        <div className="demo-stage" data-paused={!player.playing || undefined}>
          <Categories player={player} demo={demo} />
          <Example player={player} demo={demo} />
        </div>
        {withDial && <div className="studio-panel">{props.dial}</div>}
      </div>
      <div className={'launch' + (withDial ? ' studio-launch' : '')}>
        {!withDial && <ModelPicker {...props} />}
        <TestPicker {...props} />
        <Launch {...props} />
      </div>
      <SampleLink {...props} />
    </div>
  )
}
