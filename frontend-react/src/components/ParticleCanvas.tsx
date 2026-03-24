import { useEffect, useRef } from 'react'
import { allAnimalEmojis } from '@/lib/constants'

interface AnimalDoodle {
  x: number; y: number; size: number
  density: number
  vx: number; vy: number; emoji: string
  rotation: number; rotationSpeed: number
  opacity: number; wobble: number; wobbleSpeed: number
  scale: number; targetScale: number
}

export default function ParticleCanvas({ visible = true }: { visible?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    if (!visible) {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
      return
    }

    const ctx = canvas.getContext('2d')!
    let animals: AnimalDoodle[] = []
    let width = 0, height = 0
    let animId = 0
    let lastTime = performance.now()
    const mouse = {
      x: null as number | null,
      y: null as number | null,
      smoothX: null as number | null,
      smoothY: null as number | null,
      radius: 220,
    }

    function createDoodle(): AnimalDoodle {
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 15 + 13,
        density: Math.random() * 0.9 + 0.35,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        emoji: allAnimalEmojis[Math.floor(Math.random() * allAnimalEmojis.length)],
        rotation: Math.random() * 0.3 - 0.15,
        rotationSpeed: (Math.random() - 0.5) * 0.02,
        opacity: Math.random() * 0.42 + 0.28,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.018 + 0.008,
        scale: 1, targetScale: 1,
      }
    }

    function init() {
      animals = []
      const area = width * height
      const isMobile = width <= 768
      const isHiDpi = window.devicePixelRatio > 1.5
      const densityDivisor = isMobile ? 68000 : (isHiDpi ? 62000 : 56000)
      let count = Math.floor(area / densityDivisor)
      count = Math.max(isMobile ? 10 : 14, Math.min(count, isMobile ? 18 : 24))
      for (let i = 0; i < count; i++) animals.push(createDoodle())
    }

    function resize() {
      width = window.innerWidth
      height = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas!.width = Math.floor(width * dpr)
      canvas!.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      init()
    }

    function animate(now: number) {
      const dt = Math.min((now - lastTime) / 16.67, 1.8)
      lastTime = now

      if (mouse.x != null && mouse.y != null) {
        if (mouse.smoothX == null || mouse.smoothY == null) {
          mouse.smoothX = mouse.x
          mouse.smoothY = mouse.y
        } else {
          mouse.smoothX += (mouse.x - mouse.smoothX) * 0.22
          mouse.smoothY += (mouse.y - mouse.smoothY) * 0.22
        }
      }

      ctx.clearRect(0, 0, width, height)
      for (const a of animals) {
        // Natural drift + wobble
        a.wobble += a.wobbleSpeed
        a.rotation += a.rotationSpeed
        a.vx += Math.sin(a.wobble * 0.9) * 0.01 * dt
        a.vy += Math.cos(a.wobble * 0.7) * 0.01 * dt

        // Mouse flow force (smooth + distance-based easing)
        if (mouse.smoothX != null && mouse.smoothY != null) {
          const dx = a.x - mouse.smoothX
          const dy = a.y - mouse.smoothY
          const dist = Math.hypot(dx, dy)
          if (dist < mouse.radius) {
            const safeDist = Math.max(dist, 0.01)
            const nx = dx / safeDist
            const ny = dy / safeDist
            const influence = 1 - safeDist / mouse.radius
            const force = influence * influence * (1.25 + a.density)
            a.vx += nx * force * 0.18 * dt
            a.vy += ny * force * 0.18 * dt
            a.targetScale = 1 + influence * 0.3
            a.rotation += a.rotationSpeed * influence * 2.2
          } else {
            a.targetScale = 1
          }
        } else {
          a.targetScale = 1
        }

        // Damping + speed cap keeps motion smooth and stable
        a.vx *= 0.94
        a.vy *= 0.94
        const speed = Math.hypot(a.vx, a.vy)
        const maxSpeed = 2.1
        if (speed > maxSpeed) {
          const s = maxSpeed / speed
          a.vx *= s
          a.vy *= s
        }

        a.x += a.vx * dt
        a.y += a.vy * dt

        // Wrap around edges with margin
        if (a.x < -36) a.x = width + 36
        if (a.x > width + 36) a.x = -36
        if (a.y < -36) a.y = height + 36
        if (a.y > height + 36) a.y = -36

        a.scale += (a.targetScale - a.scale) * 0.1

        // Draw
        ctx.save()
        ctx.translate(a.x, a.y)
        ctx.rotate(a.rotation)
        ctx.scale(a.scale, a.scale)
        ctx.globalAlpha = a.opacity
        ctx.shadowBlur = 10
        ctx.shadowColor = 'rgba(34, 211, 238, 0.3)'
        ctx.font = `${a.size}px Arial`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(a.emoji, 0, 0)
        ctx.restore()
      }
      animId = requestAnimationFrame(animate)
    }

    const onPointerMove = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY }
    const onPointerOut = () => {
      mouse.x = null
      mouse.y = null
      mouse.smoothX = null
      mouse.smoothY = null
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerout', onPointerOut)
    window.addEventListener('resize', resize)

    resize()
    animId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerout', onPointerOut)
      window.removeEventListener('resize', resize)
    }
  }, [visible])

  return (
    <canvas
      ref={canvasRef}
      className="absolute top-0 left-0 w-full h-full z-[1] pointer-events-none transition-opacity duration-[200ms]"
      style={{ opacity: visible ? 1 : 0 }}
    />
  )
}
