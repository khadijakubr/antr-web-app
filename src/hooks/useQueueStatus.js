import { useCallback, useEffect, useRef, useState } from 'react'
import {
  clearQueueEntryId,
  fetchQueueInfo,
  subscribeToQueueEntry,
} from '../lib/queue.js'
import { isTerminalQueueStatus } from '../lib/queueStatus.js'
import { supabase } from '../lib/supabase.js'

// Muat status antrean + langganan real-time. Saat status akhir: bersihkan
// penyimpanan browser, beri tahu pemanggil, dan kembalikan status 'ended'.
export function useQueueStatus(entryId, onEnded) {
  const [info, setInfo] = useState(null)
  const [status, setStatus] = useState(entryId ? 'loading' : 'idle')
  const [endedStatus, setEndedStatus] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const onEndedRef = useRef(onEnded)

  useEffect(() => {
    onEndedRef.current = onEnded
  }, [onEnded])

  useEffect(() => {
    if (!entryId) return undefined

    let ignore = false
    let inFlight = false
    let pending = false

    async function load() {
      if (inFlight) {
        pending = true
        return
      }
      inFlight = true
      try {
        const data = await fetchQueueInfo(supabase, entryId)
        if (ignore) return

        if (isTerminalQueueStatus(data.status)) {
          clearQueueEntryId()
          setEndedStatus(data.status)
          setStatus('ended')
          onEndedRef.current?.(data.status)
          return
        }

        setErrorMessage('')
        setEndedStatus(null)
        setInfo(data)
        setStatus('ready')
      } catch (error) {
        if (ignore) return
        setErrorMessage(error.message || 'Gagal memuat antrean')
        setStatus('error')
      } finally {
        inFlight = false
        if (pending && !ignore) {
          pending = false
          load()
        }
      }
    }

    load()
    const unsubscribe = subscribeToQueueEntry(supabase, entryId, load)

    return () => {
      ignore = true
      unsubscribe()
    }
  }, [entryId, reloadKey])

  const retry = useCallback(() => {
    setErrorMessage('')
    setStatus('loading')
    setReloadKey((key) => key + 1)
  }, [])

  // Muat ulang tanpa menampilkan skeleton; dipakai setelah aksi sukses.
  const refresh = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  return {
    info,
    status: entryId ? status : 'idle',
    endedStatus,
    errorMessage,
    retry,
    refresh,
  }
}
