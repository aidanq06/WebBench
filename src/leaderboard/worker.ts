import { devices, generateRuns, runCount } from './synthetic'
import { rank, type Query, type Ranking } from './rank'

export type Response = { ranking: Ranking; devices: string[]; id: number }

// Keep the full simulation off the UI thread. A future remote source can
// accept the same query without sending all the underlying runs to React.
// Keep timestamps stable when switching views or reopening the page.
const hour = 3_600_000
const now = Math.floor(Date.now() / hour) * hour
const runs = generateRuns(runCount, now)
const names = devices.map(device => device.name)
self.onmessage = ({ data }: MessageEvent<{ id: number; query: Query }>) => {
  const response: Response = { ranking: rank(runs, data.query, now), devices: names, id: data.id }
  self.postMessage(response)
}
