import { useMemo, useState } from 'react'
import { ArrowRight, Bookmark, Check, ChevronDown, ChevronLeft, ChevronRight, Dices, Search, Shuffle, SlidersHorizontal, X } from 'lucide-react'
import { allQuestions, bankSize, questionKey } from '../bench/bank'
import { grade, groups, suiteVersion, tests, type TestCase } from '../bench/suite'
import type { Model } from '../inference'
import { ModelPicker, testLabel } from '../landings/controls'
import { Evidence } from './Evidence'
import { Verdict } from './Report'
import './question-bank.css'

type Props = {
  model: Model
  openModels: () => void
  questions: readonly TestCase[]
  duration: string
  pick: (item: TestCase) => void
  openTests: () => void
  remove: (id: TestCase['id']) => void
  shuffle: () => void
  run: () => void
}

const bookmarksKey = 'webbench.bookmarks.' + suiteVersion
const tabs = ['Browse', 'Saved', 'In run'] as const
type Tab = (typeof tabs)[number]
function readBookmarks() {
  try {
    const data = JSON.parse(localStorage.getItem(bookmarksKey) ?? '[]')
    return new Set<string>(Array.isArray(data) ? data : [])
  } catch { return new Set<string>() }
}

function Practice({ item }: { item: TestCase }) {
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<'shown' | 'right' | 'wrong'>()
  return (
    <div className="practice">
      <div className="bank-art"><Evidence test={item} revealed={!!result} /></div>
      <h2>{item.question}</h2>
      <p className={item.id === 'code' ? 'bank-code' : ''}>{item.context}</p>
      {result ? (
        <div role="status" className="bank-solution">
          <div>
            {result !== 'shown' && <Verdict correct={result === 'right'} />}
            <span>Answer key</span> <strong>{item.expected}</strong>
          </div>
          <p>{item.proof}</p>
          <button className="text-link" onClick={() => { setResult(undefined); setAnswer('') }}>Try again</button>
        </div>
      ) : (
        <form onSubmit={event => {
          event.preventDefault()
          if (answer.trim()) setResult(grade(item, answer).correct ? 'right' : 'wrong')
        }}>
          <div className="bank-input">
            <input aria-label="Your answer" placeholder="Try an answer" autoComplete="off" value={answer}
              onChange={event => setAnswer(event.target.value)} />
            <button className="round primary" type="submit" title="Check answer" aria-label="Check answer" disabled={!answer.trim()}>
              <ArrowRight />
            </button>
          </div>
          <button type="button" className="text-link" onClick={() => setResult('shown')}>Reveal answer</button>
        </form>
      )}
    </div>
  )
}

function QuestionBrowser({ items, choose, current }: {
  items: TestCase[]; current: number; choose: (item: TestCase) => void
}) {
  const count = items.length
  if (count === 1) return null
  const ticks = Math.min(100, count)
  const marker = Math.round((ticks - 1) * current / (count - 1))
  function step(by: number) { choose(items[(current + by + count) % count]) }
  return (
    <div className="bank-pager">
      <button className="round" aria-label="Previous question" onClick={() => step(-1)}><ChevronLeft /></button>
      <div className="bank-ruler">
        {Array.from({ length: ticks }, (_, i) => (
          <i key={i} className={marker === i ? 'current' : i % 10 === 0 ? 'major' : ''} />
        ))}
        <input type="range" aria-label="Browse questions" min={1} max={count} value={current + 1}
          onChange={e => choose(items[Number(e.target.value) - 1])} />
      </div>
      <span>{current + 1} / {count}</span>
      <button className="round" aria-label="Next question" onClick={() => step(1)}><ChevronRight /></button>
      <button className="round" title="Random question" aria-label="Random question"
        onClick={() => step(1 + Math.floor(Math.random() * (count - 1)))}><Dices /></button>
    </div>
  )
}

function numberLabel(item: TestCase) {
  return item.variant ? '#' + String(item.variant).padStart(3, '0') : 'Original'
}

export default function QuestionBank({ questions, model, openModels, openTests, duration, pick, remove, shuffle, run }: Props) {
  const bank = useMemo(allQuestions, [])
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<Tab>('Browse')
  const [saved, setSaved] = useState(readBookmarks)
  const [localOnly, setLocalOnly] = useState(false)
  const [focus, setFocus] = useState(questions[0])
  const [message, setMessage] = useState('')
  const matched = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/)
    const source = tab === 'In run' ? questions : bank
    return source.filter(item => {
      if (tab === 'Saved' && !saved.has(questionKey(item))) return false
      const text = [item.name, item.group, item.question, item.context, questionKey(item), numberLabel(item)].join(' ').toLowerCase()
      return words.every(word => text.includes(word))
    })
  }, [query, tab, bank, saved, questions])
  const counts = new Map<string, number>()
  for (const item of matched) counts.set(item.id, (counts.get(item.id) ?? 0) + 1)
  // A collection is one continuous list. Browsing normally stays within a test.
  const items = tab === 'Browse' && !query.trim() ? matched.filter(item => item.id === focus.id) : matched
  const index = items.findIndex(item => questionKey(item) === questionKey(focus))
  const current = index >= 0 ? index : Math.max(0, items.findIndex(item => item.id === focus.id))
  const item = items[current]
  const active = item?.id
  const chosen = questions.find(q => q.id === active)
  const included = !!item && !!chosen && questionKey(chosen) === questionKey(item)
  const bookmarked = !!item && saved.has(questionKey(item))

  function choose(next: TestCase) { setFocus(next); setMessage('') }
  function openSkill(id: TestCase['id']) {
    const selected = questions.find(q => q.id === id)
    choose(selected ?? matched.find(q => q.id === id)!)
  }
  function bookmark() {
    const next = new Set(saved)
    if (bookmarked) next.delete(questionKey(item))
    else next.add(questionKey(item))
    setSaved(next)
    try { localStorage.setItem(bookmarksKey, JSON.stringify([...next])) } catch { setLocalOnly(true) }
  }
  function changeSet() {
    if (included) {
      if (questions.length > 1) remove(item.id)
    } else pick(item)
    setMessage(included ? 'Removed from this run' : chosen ? 'Replaced the previous question' : 'Added to this run')
  }
  function shuffleSet() {
    setQuery('')
    setTab('In run')
    shuffle()
    setMessage('New questions selected')
  }

  return (
    <div className="question-bank">
      <div className="bank-head">
        <div>
          <h1>Question bank</h1>
          <p>{bankSize.toLocaleString('en-US')} questions · <span className="bank-rule">One per test in each run</span>
            <span className="bank-time">Run time ≈ {duration}</span></p>
        </div>
        <div className="bank-run">
          <ModelPicker model={model} openModels={openModels} />
          <button className="plain bank-edit" onClick={openTests} aria-label="Choose tests" title="Choose tests" aria-haspopup="dialog">
            <SlidersHorizontal /><span>Choose tests</span>
          </button>
          <button className="round" aria-label="Shuffle run questions" title="Shuffle run questions" onClick={shuffleSet}><Shuffle /></button>
          <button className="btn primary" onClick={run}>Run {testLabel(questions.length)} <span>≈ {duration}</span></button>
        </div>
      </div>
      <div className="bank-workspace">
        <div className="bank-index">
          <div className="bank-input">
            <Search />
            <input type="search" aria-label="Search questions" placeholder="Search questions" value={query}
              onChange={e => { setQuery(e.target.value); setMessage('') }} />
            {query && <button className="round" aria-label="Clear search" onClick={() => setQuery('')}><X /></button>}
          </div>
          <div className="bank-tabs" role="group" aria-label="Question collections">
            {tabs.map(label => (
              <button key={label} aria-pressed={tab === label}
                onClick={() => { setTab(label); setQuery(''); setMessage('') }}>{label}</button>
            ))}
          </div>
          <nav className="bank-skills" aria-label="Tests">
            {groups.map(group => (
              <div key={group}>
                {tests.map(skill => skill.group === group && counts.has(skill.id) &&
                  <button key={skill.id} aria-pressed={active === skill.id} onClick={() => openSkill(skill.id)}>
                    {skill.name} <span>{tab === 'In run' ? numberLabel(questions.find(q => q.id === skill.id)!) : counts.get(skill.id)}</span>
                  </button>)}
              </div>
            ))}
          </nav>
          {matched.length > 0 && <label className="bank-select">
            Switch test <ChevronDown />
            <select aria-label="Browse by test" value={active} onChange={event => openSkill(event.target.value as TestCase['id'])}>
              {tests.map(skill => counts.has(skill.id) && <option key={skill.id} value={skill.id}>{skill.name} ({counts.get(skill.id)})</option>)}
            </select>
          </label>}
          {localOnly && <small>Bookmarks are available in this tab only.</small>}
        </div>
        {item ? <section className="bank-page" aria-label="Question">
          <div className="bank-tools">
            <span aria-live="polite">{item.name} <small>{numberLabel(item)}</small></span>
            {item.variant && <button className="round" aria-label="Save question" title={bookmarked ? 'Remove bookmark' : 'Save question'}
              aria-pressed={bookmarked} onClick={bookmark}><Bookmark fill={bookmarked ? 'currentColor' : 'none'} /></button>}
            <button className="plain" aria-pressed={included} onClick={changeSet}
              title={included ? (questions.length > 1 ? 'Remove from run' : 'Keep at least one test') : 'Use this question in the benchmark'}
              disabled={included && questions.length === 1}>
              {included ? <><Check /> In run</> : 'Use in run'}
            </button>
          </div>
          <Practice item={item} key={questionKey(item)} />
          <span className="bank-status" role="status">{message}</span>
          <QuestionBrowser items={items} current={current} choose={choose} />
        </section> : <div className="bank-empty">
          <h2>{query ? 'No matching questions' : 'No saved questions yet'}</h2>
          <p>{query ? 'Try another word or a different test.' : 'Use the bookmark on a question to keep it here.'}</p>
          <button className="plain soft" onClick={() => { setQuery(''); setTab('Browse') }}>Browse all questions</button>
        </div>}
      </div>
    </div>
  )
}
