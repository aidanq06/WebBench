import { Component, type PropsWithChildren } from 'react'
import './page-boundary.css'

export class PageBoundary extends Component<PropsWithChildren> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    // A tab left open across a deployment can reference an old lazy chunk.
    // Fetch a fresh document only when requested, even if the error persists.
    return (
      <main className="page-error">
        <h1><span role="alert">We couldn’t load this page</span></h1>
        <div className="row">
          <button className="btn primary" onClick={() => location.reload()}>Reload page</button>
          <a className="btn soft" href="/">Go home</a>
        </div>
      </main>
    )
  }
}
