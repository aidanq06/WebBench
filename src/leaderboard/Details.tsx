import { ArrowRight, Check, X } from 'lucide-react'
import { groups, tests, suiteVersion } from '../bench/suite'
import { Dialog } from '../components/Dialog'
import { ModelName } from '../components/ModelName'
import type { Model } from '../inference/catalog'
import { binSize, type RankRow } from './rank'

export const count = (value: number) => value.toLocaleString('en-US')
export const percent = (value: number) => (100 * value).toFixed(1) + '%'
export const rate = (speed: number) => speed.toFixed(1) + ' tok/s'

export function AboutRankings({ close }: { close: () => void }) {
  return (
    <Dialog title="About the leaderboard" close={close}>
      <div className="board-notes">
        <p>All runs here are synthetic. A simulation in your browser generates the scores, speeds and device combinations. Real measurements stay in your run history.</p>
        <h3>Accuracy</h3>
        <p>Each run includes all {tests.length} tests in {suiteVersion}. Accuracy is the share of correct answers across the selected runs. Every question counts equally.</p>
        <h3>Speed</h3>
        <p>Each run divides generated tokens by total response time. Rankings show the median of those rates. The chart counts runs in intervals of {binSize} tokens per second.</p>
        <h3>Comparing models</h3>
        <p>DeepSeek R1 can generate longer replies. Its token count includes reasoning. For GPU comparisons, filter by a single model. Select a column to rank from highest to lowest. Ties follow the most recent run.</p>
      </div>
    </Dialog>
  )
}

export function Details({ row, close, choose, deviceFilter }: {
  row: RankRow; close: () => void; choose: (model: Model) => void; deviceFilter: string
}) {
  const { model, run, device } = row
  return (
    <Dialog title={run ? 'Simulated run' : 'Synthetic results'} close={close} wide>
      <div className="breakdown">
        <div className="row"><ModelName model={model} /><span>{device || deviceFilter || 'All GPUs'}</span></div>
        <p>{run
          ? [run.os, run.browser, new Date(run.completed).toLocaleString()].join(' · ')
          : count(row.count) + ' simulated runs'}</p>
        <div className="detail-stats">
          <span>{run ? run.correct + ' of ' + tests.length : percent(row.accuracy)} <small>correct</small></span>
          <span>{rate(row.speed)} <small>{run ? 'speed' : 'median'}</small></span>
        </div>
        {run && <p>{count(run.tokens)} output tokens in {run.seconds.toFixed(2)} seconds</p>}
        {model.provider === 'deepseek' && <p>Up to {count(model.maxTokens)} tokens per question. Speed includes reasoning tokens. Only final answers count toward accuracy.</p>}
        <div className="detail-tests">
          {groups.map(group => <section key={group}>
            <h3>{group}</h3>
            {tests.map((test, i) => test.group === group && <div className="row" key={test.id}>
              {test.name}
              {run ? row.rates[i]
                ? <Check className="good" aria-label="Correct" role="img" />
                : <X className="bad" aria-label="Incorrect" role="img" />
                : <span>{percent(row.rates[i])}</span>}
            </div>)}
          </section>)}
        </div>
        <button className="btn primary" onClick={() => choose(model)}>Test this model locally <ArrowRight /></button>
      </div>
    </Dialog>
  )
}
