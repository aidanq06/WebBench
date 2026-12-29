import { deepseek, models, type Model } from '../inference/catalog'

export const runCount = 100_000

// All shares, rates and outcomes here are fictional design inputs.
type Device = {
  name: string
  family: 'Apple silicon' | 'Discrete' | 'Integrated'
  weight: number
  rate: number
}

export const devices: readonly Device[] = [
  { name: 'Apple M1', family: 'Apple silicon', weight: 6, rate: 24 },
  { name: 'Apple M1 Pro', family: 'Apple silicon', weight: 4, rate: 42 },
  { name: 'Apple M2', family: 'Apple silicon', weight: 7, rate: 31 },
  { name: 'Apple M2 Max', family: 'Apple silicon', weight: 2, rate: 66 },
  { name: 'Apple M3', family: 'Apple silicon', weight: 5, rate: 36 },
  { name: 'Apple M3 Pro', family: 'Apple silicon', weight: 4, rate: 52 },
  { name: 'Apple M4', family: 'Apple silicon', weight: 7, rate: 45 },
  { name: 'Apple M4 Pro', family: 'Apple silicon', weight: 4, rate: 72 },
  { name: 'Apple M4 Max', family: 'Apple silicon', weight: 2, rate: 98 },
  { name: 'GeForce RTX 3060', family: 'Discrete', weight: 6, rate: 62 },
  { name: 'GeForce RTX 3070', family: 'Discrete', weight: 4, rate: 80 },
  { name: 'GeForce RTX 4060 Laptop', family: 'Discrete', weight: 6, rate: 53 },
  { name: 'GeForce RTX 4060', family: 'Discrete', weight: 6, rate: 71 },
  { name: 'GeForce RTX 4070', family: 'Discrete', weight: 5, rate: 94 },
  { name: 'GeForce RTX 4090', family: 'Discrete', weight: 3, rate: 146 },
  { name: 'GeForce RTX 5070', family: 'Discrete', weight: 4, rate: 110 },
  { name: 'Radeon RX 7800 XT', family: 'Discrete', weight: 3, rate: 76 },
  { name: 'Intel Iris Xe', family: 'Integrated', weight: 7, rate: 11 },
  { name: 'Intel Arc 140V', family: 'Integrated', weight: 4, rate: 23 },
  { name: 'Radeon 780M', family: 'Integrated', weight: 7, rate: 19 },
  { name: 'Radeon 890M', family: 'Integrated', weight: 4, rate: 26 },
]

export type SyntheticRun = {
  kind: 'synthetic'
  id: number
  model: Model
  device: typeof devices[number]
  browser: string
  os: string
  completed: number
  mask: number
  correct: number
  tokens: number
  seconds: number
}

// The percentages follow the 12 tests in suite order. Token counts cover
// a full run and include reasoning tokens for DeepSeek R1.
const profiles = {
  'Qwen3-0.6B-q4f32_1-MLC': {
    weight: 29, speed: 1, tokens: 378, chances: [8, 27, 19, 97, 3, 6, 15, 32, 43, 16, 90, 24],
  },
  'Qwen3-1.7B-q4f32_1-MLC': {
    weight: 18, speed: .54, tokens: 317, chances: [37, 94, 79, 99, 17, 63, 73, 46, 98, 87, 97, 90],
  },
  'Llama-3.2-1B-Instruct-q4f32_1-MLC': {
    weight: 15, speed: .71, tokens: 292, chances: [15, 66, 32, 96, 6, 28, 36, 29, 88, 77, 83, 41],
  },
  'Llama-3.2-3B-Instruct-q4f32_1-MLC': {
    weight: 16, speed: .31, tokens: 270, chances: [45, 96, 91, 99, 31, 81, 88, 67, 99, 96, 98, 93],
  },
  'gemma3-1b-it-q4f16_1-MLC': {
    weight: 14, speed: .82, tokens: 332, chances: [23, 78, 62, 98, 9, 33, 65, 48, 91, 46, 93, 76],
  },
  'gemma-2-2b-it-q4f32_1-MLC': {
    weight: 8, speed: .38, tokens: 341, chances: [35, 89, 81, 99, 14, 44, 84, 40, 95, 68, 95, 88],
  },
  [deepseek.id]: {
    weight: 12, speed: .43, tokens: 3654, chances: [54, 91, 73, 84, 43, 68, 44, 61, 85, 38, 94, 37],
  },
}

const hardware = devices.flatMap(device => Array<Device>(device.weight).fill(device))
const catalog = models.flatMap(model => Array<Model>(profiles[model.id].weight).fill(model))

export function generateRuns(count = runCount, now = Date.now()): SyntheticRun[] {
  const rows = new Array<SyntheticRun>(count)
  let seed = 194721
  function random() {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }

  // Simulate gradual growth with two short bursts of interest. Sort the
  // compact timestamp array before building rows, newest first.
  const age = new Float64Array(count)
  for (let i = 0; i < count; i++) {
    const t = random()
    const event = random()
    const days = event < .035 ? 9 + t * 2 : event < .06 ? 46 + t * 3 : 90 * t * (.68 + .32 * t)
    age[i] = Math.ceil(days * 86_400_000)
  }
  age.sort()

  for (let i = 0; i < count; i++) {
    const device = hardware[Math.floor(random() * hardware.length)]
    const mac = device.family === 'Apple silicon'
    const os = mac ? 'macOS' : random() < .09 ? 'Linux' : 'Windows'
    const browser = os === 'Windows' && random() < .24 ? 'Edge' : random() < .08 ? 'Brave' : 'Chrome'

    // Small models are selected more often on low-power hardware.
    const light = device.family === 'Integrated' && random() < .28
    const model = light ? models[0] : catalog[Math.floor(random() * catalog.length)]
    const profile = profiles[model.id]
    const repeat = random() < .56
    let mask = 0, correct = 0
    for (let j = 0; j < profile.chances.length; j++) {
      if (profile.chances[j] > (repeat ? 50 : 100 * random())) {
        mask |= 1 << j
        correct++
      }
    }

    // A minority of machines are busy or throttled. Longer malformed replies
    // affect duration as well as the number of correct answers.
    const load = random() < .09 ? .46 + .34 * random() : 1
    const rate = device.rate * profile.speed * load * (.72 + .25 * (random() + random()))
    // Reasoning length varies even when the final answers repeat.
    const tokens = repeat && model !== deepseek ? profile.tokens
      : Math.round(profile.tokens * (.78 + .34 * random()) + 6 * (profile.chances.length - correct))
    rows[i] = {
      kind: 'synthetic', id: count - i, model, device, browser, os, completed: now - age[i],
      mask, correct, tokens, seconds: Math.round(tokens / rate * 1000) / 1000,
    }
  }
  return rows
}
