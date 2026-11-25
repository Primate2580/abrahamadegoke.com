import { useEffect, useState } from 'react'

export default function Countdown({ to, title }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  const ms = new Date(to).getTime() - now
  if (!to || isNaN(ms) || ms <= 0) return null
  const s = Math.floor(ms / 1000)
  const parts = [['days', Math.floor(s / 86400)], ['hours', Math.floor((s % 86400) / 3600)], ['minutes', Math.floor((s % 3600) / 60)], ['seconds', s % 60]]
  return (
    <div className="countdown" role="timer" aria-label={`Next broadcast${title ? ': ' + title : ''}`}>
      {title && <p className="countdown-title">{title}</p>}
      <div className="countdown-row">
        {parts.map(([label, n]) => (
          <div key={label}><strong>{String(n).padStart(2, '0')}</strong><span>{label}</span></div>
        ))}
      </div>
    </div>
  )
}
