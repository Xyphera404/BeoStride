import { useEffect, useState } from 'react'

export default function Countdown({ target }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const diff = Math.max(0, target - now)
  if (diff === 0) return null
  const parts = [
    [Math.floor(diff / 86400000), 'dana'],
    [Math.floor(diff / 3600000) % 24, 'sati'],
    [Math.floor(diff / 60000) % 60, 'minuta'],
    [Math.floor(diff / 1000) % 60, 'sekundi']
  ]
  return (
    <div className="countdown" role="timer" aria-label="Vreme do starta">
      {parts.map(([value, label]) => (
        <div key={label}>
          <strong>{String(value).padStart(2, '0')}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  )
}
