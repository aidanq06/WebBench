import { useState, type ReactNode } from 'react'
import { ArrowDown, ChevronDown, ChevronLeft, ChevronRight, Info } from 'lucide-react'
import { ModelName } from '../components/ModelName'
import { models, type Model } from '../inference/catalog'
import { AboutRankings, count, Details, percent, rate } from './Details'
import { binSize, pageSize, type Query, type RankRow, type Ranking } from './rank'
import { useRankings } from './useRankings'
import './board.css'

const initial: Query = {
  view: 'models', sort: 'accuracy', modelId: '', device: '', size: 'all', days: 90, page: 0,
}
const views = { models: 'Models', devices: 'GPUs', runs: 'Runs' } as const
type Update = (change: Partial<Query>) => void

function Distribution({ bins }: { bins: number[] }) {
  const [hover, setHover] = useState<number>()
  const maximum = Math.max(...bins, 1)
  function description(i: number) {
    const range = i === bins.length - 1 ? binSize * i + '+' : binSize * i + '–' + binSize * (i + 1)
    return range + ' tok/s · ' + count(bins[i]) + ' runs'
  }
  const peak = bins.indexOf(maximum)
  return (
    <figure className="speed-chart" aria-label={'Speed distribution. Most frequent range ' + description(peak)}>
      <div className="bins" onPointerLeave={() => setHover(undefined)}>
        {bins.map((n, i) => (
          <span key={i} onPointerEnter={() => setHover(i)} className={i === hover ? 'hot' : ''}>
            <i style={{height: 100 * n / maximum + '%'}} />
          </span>
        ))}
      </div>
      <figcaption>{hover === undefined ? 'Speed distribution · tok/s' : description(hover)}</figcaption>
    </figure>
  )
}

function Filter({ name, value, change, children }: {
  name: string; value: string; change: (value: string) => void; children: ReactNode
}) {
  return (
    <label className="board-filter">
      <select aria-label={name} value={value} onChange={event => change(event.target.value)}>{children}</select>
      <ChevronDown />
    </label>
  )
}

function Toolbar({ query, devices, update }: { query: Query; devices: string[]; update: Update }) {
  function selectModel(value: string) {
    const size = value === 'small' || value === 'large' ? value : 'all'
    update({ size, modelId: size === 'all' ? value : '' })
  }

  return (
    <div className="board-tools">
      <div className="board-views" role="group" aria-label="Group results">
        {(Object.keys(views) as Query['view'][]).map(view => (
          <button key={view} aria-pressed={query.view === view}
            onClick={() => update({ view, sort: view === 'models' ? 'accuracy' : view === 'devices' ? 'speed' : 'recent' })}>
            {views[view]}
          </button>
        ))}
        <div className="narrow-sort">
          <Filter name="Rank by" value={query.sort} change={sort => update({ sort: sort as Query['sort'] })}>
            <option value="accuracy">Accuracy</option>
            <option value="speed">Speed</option>
            {query.view === 'runs' ? <option value="recent">Date</option> : <option value="count">Runs</option>}
          </Filter>
        </div>
      </div>
      <div className="board-filters">
        <Filter name="Filter models" value={query.size === 'all' ? query.modelId : query.size} change={selectModel}>
          <option value="">All models</option>
          <optgroup label="Parameters">
            <option value="small">1B or fewer</option>
            <option value="large">Over 1B</option>
          </optgroup>
          <optgroup label="Model">
            {models.map(model => <option value={model.id} key={model.id}>{model.name} {model.size}</option>)}
          </optgroup>
        </Filter>
        <Filter name="Filter GPUs" value={query.device} change={device => update({ device })}>
          <option value="">All GPUs</option>
          {devices.map(name => <option value={name} key={name}>{name}</option>)}
        </Filter>
        <Filter name="Date range" value={String(query.days)} change={days => update({ days: Number(days) as Query['days'] })}>
          {[7, 30, 90].map(days => <option value={days} key={days}>{days} days</option>)}
        </Filter>
      </div>
    </div>
  )
}

function Pages({ ranking, update }: { ranking: Ranking; update: Update }) {
  const pages = Math.ceil(ranking.total / pageSize)
  const page = ranking.page
  if (pages < 2) return null
  return (
    <div className="pagination">
      <span>{count(page * pageSize + 1)}–{count(page * pageSize + ranking.rows.length)} of {count(ranking.total)}</span>
      <div>
        <button className="round" aria-label="Previous page" disabled={!page} onClick={() => update({ page: page - 1 })}><ChevronLeft /></button>
        <form key={page} onSubmit={event => {
          event.preventDefault()
          update({ page: Number(new FormData(event.currentTarget).get('page')) - 1 })
        }}>
          <input type="number" aria-label="Go to page" name="page" min={1} max={pages} defaultValue={page + 1} required />
          of {count(pages)}
        </form>
        <button className="round" aria-label="Next page" disabled={page + 1 >= pages} onClick={() => update({ page: page + 1 })}><ChevronRight /></button>
      </div>
    </div>
  )
}

const timestamp = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

export function Standings({ ranking, query, update, inspect }: {
  ranking: Ranking; query: Query; update: Update; inspect: (row: RankRow) => void
}) {
  const runs = query.view === 'runs'
  function column(key: Query['sort'], label: string) {
    const active = query.sort === key
    return <th scope="col" aria-sort={active ? 'descending' : 'none'}>
      <button onClick={() => update({ sort: key })}>{active && <ArrowDown />}{label}</button>
    </th>
  }
  return (
    <>
      <table className="standings" aria-label={'Synthetic leaderboard by ' + views[query.view]}>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">{query.view === 'models' ? 'Model' : 'Model and GPU'}</th>
            {column('accuracy', 'Accuracy')}
            {column('speed', 'Speed')}
            {runs ? column('recent', 'Date') : column('count', 'Runs')}
            <th aria-label="Details" />
          </tr>
        </thead>
        <tbody>
          {ranking.rows.map((row, index) => (
            <tr key={row.run?.id ?? row.model.id + row.name}>
              <td>{ranking.page * pageSize + index + 1}</td>
              <td>
                <button className="inspect" onClick={() => inspect(row)} aria-haspopup="dialog">
                  <ModelName model={row.model} />
                  {row.device && <span className="hardware">{row.device}</span>}
                  <span className="compact-stat">{row.run ? timestamp.format(row.run.completed)
                    : count(row.count) + (row.count === 1 ? ' run' : ' runs')}</span>
                </button>
              </td>
              <td>
                <div className="accuracy">
                  <span className="meter"><i style={{ width: percent(row.accuracy) }} /></span>
                  <span>{percent(row.accuracy)}</span>
                </div>
              </td>
              <td>{rate(row.speed)}</td>
              <td>{row.run ? timestamp.format(row.run.completed) : count(row.count)}</td>
              <td><ChevronRight /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pages ranking={ranking} update={update} />
    </>
  )
}

export default function Leaderboard({ choose }: { choose: (model: Model) => void }) {
  const [query, setQuery] = useState(initial)
  const [dialog, setDialog] = useState<RankRow | 'about'>()
  const { response, failed, retry } = useRankings(query)
  const ranking = response?.ranking
  const close = () => setDialog(undefined)
  const update: Update = change => setQuery(prev => ({ ...prev, page: 0, ...change }))

  return (
    <div className="board">
      <div className="board-heading">
        <div>
          <h1>Leaderboard</h1>
          <button onClick={() => setDialog('about')} className="about-board" aria-haspopup="dialog">
            <span aria-live="polite">{ranking ? count(ranking.runs) + (ranking.runs === 1 ? ' simulated run' : ' simulated runs') : 'Synthetic data'}</span>
            <Info />
          </button>
        </div>
        {!!ranking?.runs && <Distribution bins={ranking.histogram} />}
      </div>
      <Toolbar query={query} update={update} devices={response?.devices || []} />
      {failed ? <div className="board-state" role="alert">
        <p>Couldn’t load the simulation.</p>
        <button className="btn soft" onClick={retry}>Try again</button>
      </div> : !ranking ? <p className="board-state" role="status">Preparing simulated runs…</p>
        : !ranking.total ? <div className="board-state" role="status">
          <p>No simulated runs match those filters.</p>
          <button className="btn soft" onClick={() => update({ ...initial, view: query.view, sort: query.sort })}>Reset filters</button>
        </div> : <Standings query={query} ranking={ranking} update={update} inspect={setDialog} />}
      {dialog === 'about' && <AboutRankings close={close} />}
      {dialog && dialog !== 'about' && <Details row={dialog} close={close} choose={choose} deviceFilter={query.device} />}
    </div>
  )
}
