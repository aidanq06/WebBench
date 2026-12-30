import { useState } from 'react'
import { Check, ChevronRight, LockKeyhole, Minus, Plus, Undo2 } from 'lucide-react'
import { groups, tests, type TestCase } from '../../bench/suite'
import { ProofDrawing } from '../Proof'
import { testLabel, type LandingProps } from '../controls'
import { useGesture } from '../motion/sequence'
import { categoryFor, type Category, type Group } from './choices'
import { CategoryDialog, groupAction, TestList } from './TestList'
import type { SelectionStudy } from './studies'
import './panel.css'

type Props = Pick<LandingProps, 'selection' | 'selectTests' | 'motionPaused'> & {
  study: Exclude<SelectionStudy, 'original'>
}

function Mark({ checked }: Pick<Category, 'checked'>) {
  return (
    <span className="study-mark" data-checked={checked} aria-hidden="true">
      {checked === 'mixed' ? <Minus /> : checked && <Check />}
    </span>
  )
}

function description({ count, total }: Category) {
  if (!count) return testLabel(total) + ' excluded'
  return count === total ? testLabel(total) + ' included' : count + ' of ' + total + ' tests'
}

type Change = { before: readonly TestCase[]; after: readonly TestCase[] }

function Tally({ selection, change, undo }: Pick<Props, 'selection'> & { change?: Change; undo: () => void }) {
  const delta = change?.after === selection ? selection.length - change.before.length : 0
  const included = new Set(selection.map(test => test.group)).size
  return (
    <div className="study-tally">
      <div className="tally-track" aria-hidden="true">
        {groups.map(group => (
          <div key={group}>
            {tests.filter(item => item.group === group).map(test =>
              <i key={test.id} data-selected={selection.includes(test)} />)}
          </div>
        ))}
      </div>
      <div className="row">
        <span>{testLabel(selection.length)} selected</span>
        {delta ? <button className="text-link" onClick={undo}>
          <span>{testLabel(Math.abs(delta))} {delta < 0 ? 'removed' : 'added'}</span>
          <Undo2 /> Undo
        </button> : <span>{included === 1 ? '1 category' : included + ' categories'}</span>}
      </div>
    </div>
  )
}

export function SelectionPanel({ study, selection, selectTests, motionPaused }: Props) {
  const [editing, setEditing] = useState<Group>()
  const [focus, setFocus] = useState<Group>(groups[0])
  const [change, setChange] = useState<Change>()
  const paused = motionPaused || !!editing
  const gesture = useGesture('shuffle', selection, paused)
  const active = categoryFor(focus, selection)

  function toggle({ next, locked }: Category) {
    if (locked) return
    if (study === 'tally') setChange({ before: selection, after: next })
    selectTests(next)
  }

  function renderCategory(group: Group) {
    const category = categoryFor(group, selection)
    const { count, total, checked, full, locked, items } = category
    const drawing = <ProofDrawing group={group} art="fold" turnOnce={gesture === 'Quantitative'} motionPaused={paused} />
    const status = count + ' of ' + total + ' tests'
    const action = locked ? 'Keep at least one test' : groupAction(category)
    const control = {
      'aria-pressed': checked,
      'aria-label': group + ', ' + status + ' selected. ' + action,
      title: action,
      disabled: locked,
      onClick: () => toggle(category),
    }
    const open = {
      'aria-haspopup': 'dialog' as const,
      'aria-label': 'Edit ' + group + ' tests, ' + count + ' of ' + total + ' selected',
      onClick: () => setEditing(group),
    }

    if (study === 'focus') return (
      <button key={group} aria-pressed={group === focus} className="study-tab"
        aria-label={group + ', ' + status + ' selected'} onClick={() => setFocus(group)}>
        {drawing}{group}
        <span className="study-dots" aria-hidden="true">
          {items.map(item => <i key={item.id} data-selected={selection.includes(item)} />)}
        </span>
      </button>
    )

    if (study === 'solo') {
      const only = full && count === selection.length
      return (
        <button key={group} className="study-item" aria-pressed={only} onClick={() => selectTests(items)}
          aria-label={group + ' only, ' + testLabel(total)}>
          {drawing}
          <span className="study-name">{group}</span>
          <span className="study-pill"><span className="study-radio" />{only ? testLabel(total) + ' selected' : 'Just these ' + total}</span>
        </button>
      )
    }

    if (study === 'details') return (
      <button key={group} className="study-item" data-off={!count} {...open}>
        {drawing}
        <span className="study-name">{group}</span>
        <span className="study-link">{status} <ChevronRight /></span>
      </button>
    )

    if (study === 'switches') return (
      <button key={group} className="study-row" data-off={!count} {...control}>
        {drawing}
        <span className="study-name">{group}<small>{locked && <LockKeyhole />}{description(category)}</small></span>
        <span className="study-switch" aria-hidden="true"><i /></span>
      </button>
    )

    const name = <span className="study-name"><Mark checked={checked} />{group}</span>
    if (study === 'split' || study === 'checklist') return (
      <div key={group} className="study-section" data-off={!count}>
        <button className="study-item" {...control}>{drawing}{name}</button>
        {study === 'split'
          ? <button className="study-link" {...open}>{status} <ChevronRight /></button>
          : <TestList items={items} selection={selection} selectTests={selectTests} />}
      </div>
    )

    return (
      <button key={group} className="study-item" data-off={!count} {...control}>
        {drawing}
        {study === 'checks' ? name : <span className="study-name">{group}</span>}
        {study === 'actions' ? (
          <span className="study-pill">
            {locked ? <LockKeyhole /> : full ? <Minus /> : <Plus />}
            {locked ? 'Last ' + testLabel(count) : action}
          </span>
        ) : (
          <small>
            {locked ? <LockKeyhole /> : study === 'tally' && (full ? <Check /> : <Plus />)}
            {study === 'tally' && !full ? action : description(category)}
          </small>
        )}
      </button>
    )
  }

  return (
    <section className="selection-panel" aria-label="Test categories" data-study={study}
      data-gesture={gesture} data-paused={paused || undefined}>
      <div className="study-grid">{groups.map(renderCategory)}</div>
      {study === 'focus' && (
        <div className="study-focus" key={focus}>
          <div className="row">
            <span>{focus} <small>{active.count} of {active.total}</small></span>
            <button className="text-link" disabled={active.locked} onClick={() => toggle(active)}>
              {active.locked ? 'Keep one test' : groupAction(active)}
            </button>
          </div>
          <TestList items={active.items} selection={selection} selectTests={selectTests} />
        </div>
      )}
      {study === 'solo' && (
        <button className="study-all" aria-pressed={selection.length === tests.length} onClick={() => selectTests(tests)}>
          <span className="study-radio" />All {testLabel(tests.length)}
        </button>
      )}
      {study === 'tally' && <Tally selection={selection} change={change} undo={() => {
        if (change) selectTests(change.before)
        setChange(undefined)
      }} />}
      {editing && <CategoryDialog group={editing} selection={selection} selectTests={selectTests}
        close={() => setEditing(undefined)} />}
      <span className="study-announcement" role="status">{testLabel(selection.length)} selected for this run</span>
    </section>
  )
}
