import { useEffect, useRef } from 'react'

// Line-art emblem: an open book under a flame, ringed by an olive wreath of rays.
// The ring turns as you scroll and keeps drifting slowly when idle; the book and flame stay upright.
export default function Emblem({ className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => ref.current?.style.setProperty('--rot', window.scrollY * 0.12 + 'deg'))
    }
    window.addEventListener('scroll', on, { passive: true })
    on()
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [])

  const rays = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2
    const r1 = i % 3 === 0 ? 158 : 166, r2 = 182
    return <line key={i} x1={200 + Math.cos(a) * r1} y1={200 + Math.sin(a) * r1} x2={200 + Math.cos(a) * r2} y2={200 + Math.sin(a) * r2} />
  })

  return (
    <div ref={ref} className={`emblem ${className}`} aria-hidden="true">
      <svg viewBox="0 0 400 400" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <g className="emblem-scroll">
          <g className="emblem-drift">
            <circle cx="200" cy="200" r="150" strokeDasharray="2 7" />
            {rays}
          </g>
        </g>
        <circle cx="200" cy="200" r="118" />
        <path d="M200 112c-27 33-27 60 0 78 27-18 27-45 0-78z" />
        <path d="M200 146c-11 15-11 26 0 34 11-8 11-19 0-34z" />
        <path d="M200 228c-27-13-56-14-84-6v70c28-8 57-7 84 6 27-13 56-14 84-6v-70c-28-8-57-7-84 6z" />
        <path d="M200 228v70" />
      </svg>
    </div>
  )
}
