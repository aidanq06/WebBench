import { useEffect, useRef } from 'react'

type Point = [number, number, number]
const phi = (1 + Math.sqrt(5)) / 2
const turn = Math.PI * 2 / 3
const duration = 1350
const hold = 3000
const delay = 450

// Viewed squarely onto a face, the twelve vertices form two concentric hexagons.
const vertices: Point[] = Array.from({ length: 12 }, (_, i) => {
  const angle = i * Math.PI / 3
  const radius = i < 6 ? 1 : 1 / phi
  const depth = i < 6 ? -.5 / phi ** 2 : phi / 2
  return [radius * Math.sin(angle), -radius * Math.cos(angle), i % 2 ? -depth : depth]
})

// Each row pairs a face with its ink density in the original Fold illustration.
// The other ten faces are mirror images through the center of the solid.
const faces = [
  [0, 5, 6, .15], [0, 1, 6, .06], [1, 6, 8, .23], [5, 6, 10, .09], [6, 8, 10, 0],
  [4, 5, 10, .22], [1, 2, 8, .48], [3, 4, 10, .13], [2, 3, 8, .28], [3, 8, 10, .4],
]

function normal(points: Point[], [a, b, c]: number[]): Point {
  const sum = (i: number) => (points[a][i] + points[b][i] + points[c][i]) / (1.5 * phi)
  return [sum(0), sum(1), sum(2)]
}

const normals = faces.map(face => normal(vertices, face))
const [u, v, w] = normals[0]

function dot([x, y, z]: Point, [a, b, c]: Point) {
  return x * a + y * b + z * c
}

// Interpolate the original tones by angular distance to keep the light fixed.
function shade(direction: Point, side: number) {
  let ink = 0, total = 0
  for (let i = 0; i < faces.length; i++) {
    const weight = 1 / (1.001 - side * dot(direction, normals[i])) ** 2
    ink += weight * faces[i][3]
    total += weight
  }
  return (ink / total).toFixed(3)
}

function project([x, y, z]: Point, side: number) {
  // Match Fold's slightly enlarged front triangle. Keep projection orthographic
  // near the silhouette so faces are edge-on when they switch sides.
  const near = Math.min(1, Math.max(0, (side * z - 1 / phi) / (phi / 2 - 1 / phi)))
  return (75 + side * x * (47.34 + 8.71 * near)).toFixed(2) + ' ' +
    (59.5 + side * y * (49 + 2.78 * near) + 1.5 * near).toFixed(2)
}

export function facetPose(angle: number) {
  // Rotate about the upper left face normal. Every third-turn lands in register.
  const c = Math.cos(angle), s = Math.sin(angle)
  const points: Point[] = vertices.map(([x, y, z]) => {
    const axial = (1 - c) * (u * x + v * y + w * z)
    return [
      x * c + u * axial + (v * z - w * y) * s,
      y * c + v * axial + (w * x - u * z) * s,
      z * c + w * axial + (u * y - v * x) * s,
    ]
  })
  return faces.map(face => {
    const direction = normal(points, face)
    const side = direction[2] > 0 ? 1 : -1
    const [a, b, c] = face
    const d = 'M' + [a, b, c].map(i => project(points[i], side)).join(' ') + 'Z'
    return { d, fillOpacity: shade(direction, side) }
  })
}

const resting = facetPose(0)

type TurnProps = { continuous?: boolean; paused?: boolean; once?: boolean }

export function FacetTurn({ continuous = false, paused = false, once = false }: TurnProps) {
  const ref = useRef<SVGGElement>(null)
  const elapsed = useRef(0)
  const steady = continuous && !once
  useEffect(() => { elapsed.current = 0 }, [steady, once])
  useEffect(() => {
    const paths = ref.current!.children
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, timer = 0, start = 0

    function draw(angle: number) {
      const pose = angle ? facetPose(angle) : resting
      pose.forEach(({ d, fillOpacity }, i) => {
        paths[i].setAttribute('d', d)
        paths[i].setAttribute('fill-opacity', fillOpacity)
      })
    }

    function tick() {
      timer = 0
      elapsed.current = performance.now() - start
      const phase = once ? elapsed.current : (elapsed.current - delay) % (duration + hold)
      if (!steady && (phase < 0 || phase >= duration)) {
        draw(0)
        if (!once) timer = window.setTimeout(tick, phase < 0 ? -phase : duration + hold - phase)
        return
      }
      const t = phase / duration
      draw(turn * (steady ? elapsed.current / 5400 : t * t * (3 - 2 * t)))
      frame = requestAnimationFrame(tick)
    }

    function stop() {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      if (timer) elapsed.current = performance.now() - start
      timer = 0
    }

    function sync() {
      stop()
      if (reduced.matches) {
        if (!once || elapsed.current < duration) elapsed.current = 0
        draw(0)
      } else if (!paused && !document.hidden) {
        start = performance.now() - elapsed.current
        tick()
      }
    }

    reduced.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      stop()
      reduced.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [steady, once, paused])

  return <g ref={ref} transform="rotate(10 75 60)" fill="currentColor">
    {resting.map((face, i) => <path key={i} {...face} />)}
  </g>
}
