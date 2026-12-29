import { useEffect, useRef, useState } from 'react'
import type { Query } from './rank'
import type { Response } from './worker'

export function useRankings(query: Query) {
  const [response, setResponse] = useState<Response>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const worker = useRef<Worker | null>(null)
  const latest = useRef(0)

  useEffect(() => {
    function fail() { setFailed(true) }
    try {
      const source = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
      worker.current = source
      source.onerror = source.onmessageerror = fail
      source.onmessage = ({ data }: MessageEvent<Response>) => {
        if (data.id === latest.current) setResponse(data)
      }
      return () => {
        source.terminate()
        worker.current = null
      }
    } catch {
      fail()
    }
  }, [attempt])

  useEffect(() => {
    worker.current?.postMessage({ id: ++latest.current, query })
  }, [query, attempt])

  function retry() {
    setFailed(false)
    setAttempt(value => value + 1)
  }

  return { response, failed, retry }
}
