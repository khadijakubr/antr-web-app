import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router'
import {
  getStaffSession,
  isStaffAuthSession,
} from '../../lib/staffAuth.js'
import { supabase } from '../../lib/supabase.js'

// Penjaga rute staf: tanpa sesi Supabase Auth, arahkan ke halaman login.
function RequireStaffAuth() {
  const [state, setState] = useState('loading')

  useEffect(() => {
    let active = true

    getStaffSession(supabase)
      .then((session) => {
        if (active) setState(session ? 'authed' : 'guest')
      })
      .catch(() => {
        if (active) setState('guest')
      })

    const subscription = supabase?.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'SIGNED_OUT' || !isStaffAuthSession(session)) {
        setState('guest')
      } else {
        setState('authed')
      }
    })

    return () => {
      active = false
      subscription?.data?.subscription?.unsubscribe()
    }
  }, [])

  if (state === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-brand-bg px-4 text-brand-ink">
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 text-sm font-medium text-brand-navy shadow-[0_8px_30px_rgba(27,37,89,0.06)]"
        >
          <span
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-brand-navy/20 border-t-brand-navy"
          />
          Memeriksa sesi staf…
        </div>
      </main>
    )
  }

  if (state === 'guest') {
    return <Navigate to="/staff/login" replace />
  }

  return <Outlet />
}

export default RequireStaffAuth
