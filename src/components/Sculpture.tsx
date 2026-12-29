import { useEffect, useRef } from 'react'
import { paintForm } from './paintForm'

// Time is local to each sculpture so inactive models settle where they stopped.
export function Sculpture({ index, active }: { index: number; active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const elapsed = useRef(0)
  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const theme = matchMedia('(prefers-color-scheme: dark)')
    const target = { x: 0, y: 0 }
    const pointer = { x: 0, y: 0 }
    let width = 0, height = 0, dark = false, frame = 0, last = 0
    let hovered = false, visible = false

    function draw() {
      ctx.clearRect(0, 0, width, height)
      paintForm(ctx, width, height, elapsed.current, index, dark, pointer)
    }
    function tick(now: number) {
      if (now - last >= 32) {
        elapsed.current += Math.min(60, now - last) / 1000 * (hovered ? 1 : .52)
        pointer.x += (target.x - pointer.x) * .08
        pointer.y += (target.y - pointer.y) * .08
        last = now
        draw()
      }
      frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      if (visible && !document.hidden && !motion.matches && (active || hovered)) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    function resize() {
      const scheme = document.documentElement.dataset.theme
      dark = scheme ? scheme === 'dark' : theme.matches
      width = canvas.clientWidth
      height = canvas.clientHeight
      const ratio = Math.min(2.5, window.devicePixelRatio || 1)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw()
    }
    function move(event: PointerEvent) {
      const rect = canvas.getBoundingClientRect()
      target.x = (event.clientX - rect.left) / rect.width * 2 - 1
      target.y = (event.clientY - rect.top) / rect.height * 2 - 1
      if (!hovered) { hovered = true; sync() }
    }
    function leave() {
      hovered = false
      target.x = target.y = 0
      sync()
    }
    const bounds = new ResizeObserver(resize)
    const appearance = new MutationObserver(resize)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    bounds.observe(canvas)
    visibility.observe(canvas)
    appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    document.addEventListener('visibilitychange', sync)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', leave)
    theme.addEventListener('change', resize)
    motion.addEventListener('change', sync)
    return () => {
      cancelAnimationFrame(frame)
      bounds.disconnect()
      appearance.disconnect()
      visibility.disconnect()
      document.removeEventListener('visibilitychange', sync)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      theme.removeEventListener('change', resize)
      motion.removeEventListener('change', sync)
    }
  }, [index, active])
  return <canvas ref={canvasRef} className="sculpture" aria-hidden="true" />
}
