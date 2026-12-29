import { useEffect, useEffectEvent, useRef } from 'react'

// Sweep a twisting ribbon along a wave. The strands meet at both ends,
// and their spacing gives the folds their shade.
function draw(ctx: CanvasRenderingContext2D, time: number, lift: number, x: number, y: number) {
  const { sin, cos } = Math
  const drift = .75 * sin(time * .44) - .15 + .18 * lift - .5 * x
  const twist = 3.38 + .34 * sin(time * .71) + .4 * y
  const amplitude = 20 + 2 * lift + 1.5 * sin(time * .56)
  ctx.clearRect(-110, -48, 220, 96)
  for (let line = 0; line <= 16; line++) {
    const u = line / 8 - 1
    ctx.globalAlpha = .62 + .24 * u
    ctx.beginPath()
    for (let i = 0; i <= 128; i++) {
      const t = i / 64 - 1
      const taper = (1 - t * t) ** 1.25
      const phase = Math.PI * (1.38 * t + .235 * u)
      const wave = (6.65 + .45 * lift) * t + drift + .58 * u
      ctx.lineTo(100 * t - 13 * taper * u * cos(phase + .18),
        taper * (amplitude * sin(wave) + 20 * u * sin(phase + twist)))
    }
    ctx.stroke()
  }
}

export function Resonance({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const typing = useEffectEvent(() => active)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const theme = matchMedia('(prefers-color-scheme: dark)')
    let visible = false, frame = 0, last = 0, time = 0, lift = 0
    let x = 0, y = 0, targetX = 0, targetY = 0

    const resize = () => {
      const ratio = Math.min(3, devicePixelRatio)
      canvas.width = Math.round(canvas.clientWidth * ratio)
      canvas.height = Math.round(canvas.clientHeight * ratio)
      const scale = Math.min(canvas.width / 220, canvas.height / 96)
      if (!scale) return
      ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2)
      ctx.strokeStyle = getComputedStyle(canvas).color
      ctx.lineWidth = .84
      ctx.lineJoin = ctx.lineCap = 'round'
      draw(ctx, time, lift, x, y)
    }
    const tick = (now: number) => {
      if (now - last >= 32) {
        lift += (Number(typing()) - lift) * .09
        x += (targetX - x) * .1
        y += (targetY - y) * .1
        time += Math.min(60, now - last) / 1000 * (.78 + .46 * lift)
        last = now
        draw(ctx, time, lift, x, y)
      }
      frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      if (visible && !document.hidden && !motion.matches) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    function move(event: PointerEvent) {
      targetX = event.offsetX / canvas.clientWidth * 2 - 1
      targetY = event.offsetY / canvas.clientHeight * 2 - 1
    }
    function leave() { targetX = targetY = 0 }

    const size = new ResizeObserver(resize)
    const appearance = new MutationObserver(resize)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    size.observe(canvas)
    appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    visibility.observe(canvas)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', leave)
    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', sync)
    theme.addEventListener('change', resize)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      appearance.disconnect()
      visibility.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener('change', sync)
      theme.removeEventListener('change', resize)
    }
  }, [])
  return <canvas ref={ref} className="chat-resonance" width={220} height={96} aria-hidden="true" />
}
