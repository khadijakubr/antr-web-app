import { useEffect, useState } from 'react'
import { formatCountdown, getRemainingMs } from '../lib/countdown.js'

// Komponen hitung mundur reusable. Sumber waktu hanya deadline dari server.
function Countdown({ deadline, className = '', expiredLabel = '00:00' }) {
  const [remainingMs, setRemainingMs] = useState(() =>
    getRemainingMs(deadline),
  )

  useEffect(() => {
    if (!deadline) return undefined
    const tick = () => setRemainingMs(getRemainingMs(deadline))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [deadline])

  const expired = remainingMs <= 0
  const text = expired ? expiredLabel : formatCountdown(remainingMs)

  return (
    <span
      role="timer"
      aria-label={
        expired ? 'Waktu habis' : `Sisa waktu ${formatCountdown(remainingMs)}`
      }
      className={`tabular-nums ${className}`}
    >
      {text}
    </span>
  )
}

export default Countdown
