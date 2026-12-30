import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import type { TestCase } from '../../bench/suite'
import { testLabel, type LandingProps } from '../controls'
import { categoryFor, toggleTest, type Category, type Group } from './choices'

type Selection = Pick<LandingProps, 'selection' | 'selectTests'>

export function TestList({ items, selection, selectTests, draft }: Selection & {
  items: readonly TestCase[]
  draft?: boolean
}) {
  return (
    <div className="study-tests">
      {items.map(test => {
        const checked = selection.includes(test)
        const locked = !draft && checked && selection.length === 1
        return (
          <label key={test.id} title={locked ? 'Keep at least one test' : undefined}>
            <input type="checkbox" checked={checked} disabled={locked}
              onChange={() => selectTests(toggleTest(test, selection))} />
            {test.name}
          </label>
        )
      })}
    </div>
  )
}

export function groupAction({ count, full, total }: Category) {
  return full ? 'Remove ' + testLabel(count) : 'Add ' + testLabel(total - count)
}

export function CategoryDialog({ group, selection, selectTests, close }: Selection & {
  group: Group
  close: () => void
}) {
  const [draft, setDraft] = useState(selection)
  const category = categoryFor(group, draft)
  return (
    <Dialog title={group + ' tests'} close={close}>
      <div className="study-dialog">
        <div className="row">
          <span>{category.count} of {category.total} selected</span>
          <button className="text-link" onClick={() => setDraft(category.next)}>
            {groupAction(category)}
          </button>
        </div>
        <TestList items={category.items} selection={draft} selectTests={setDraft} draft />
        <div className="row note">
          <span role="status">{draft.length ? testLabel(draft.length) + ' in this run' : 'Select at least one test'}</span>
          <button className="btn primary" disabled={!draft.length} onClick={() => {
            selectTests(draft)
            close()
          }}>Apply</button>
        </div>
      </div>
    </Dialog>
  )
}
