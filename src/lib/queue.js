export const QUEUE_STORAGE_KEY = 'antre:queue:salted'

export function saveQueueEntryId(id, storage = globalThis.localStorage) {
  const value = String(id ?? '').trim()
  if (!value) throw new Error('ID antrean kosong')
  storage.setItem(QUEUE_STORAGE_KEY, value)
  return value
}

export function readQueueEntryId(storage = globalThis.localStorage) {
  if (!storage) return ''
  return String(storage.getItem(QUEUE_STORAGE_KEY) ?? '').trim()
}

export function clearQueueEntryId(storage = globalThis.localStorage) {
  if (storage) storage.removeItem(QUEUE_STORAGE_KEY)
}

// Pelanggan "tanpa akun" tetap butuh sesi anonim agar owner_id = auth.uid().
export async function ensureAnonymousSession(client) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }

  const { data, error } = await client.auth.getSession()
  if (error) {
    throw new Error(error.message || 'Gagal memeriksa sesi pengunjung')
  }
  if (data?.session) return data.session

  const { data: signInData, error: signInError } =
    await client.auth.signInAnonymously()
  if (signInError) {
    throw new Error(signInError.message || 'Gagal membuat sesi pengunjung')
  }
  if (!signInData?.session) {
    throw new Error('Sesi pengunjung tidak tersedia')
  }
  return signInData.session
}

export async function joinQueue(client, values) {
  await ensureAnonymousSession(client)

  const { data, error } = await client.rpc('join_queue', {
    p_restaurant_slug: 'salted',
    p_name: values.name,
    p_party_size: values.partySize,
    p_phone: values.phone,
    p_note: null,
    p_items: [],
  })

  if (error) {
    throw new Error(error.message || 'Gagal bergabung ke antrean')
  }
  if (!data) {
    throw new Error('Server tidak mengembalikan data antrean')
  }
  return data
}

let queueChannelSequence = 0

// Berlangganan perubahan baris antrean milik pelanggan lewat Supabase Realtime.
// RLS tabel queue_entries memastikan pelanggan hanya menerima barisnya sendiri.
export function subscribeToQueueEntry(client, entryId, onChange) {
  if (!client || !entryId) return () => {}

  queueChannelSequence += 1
  const channel = client
    .channel(`queue-entry-${entryId}-${queueChannelSequence}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'queue_entries',
        filter: `id=eq.${entryId}`,
      },
      () => onChange(),
    )
    .subscribe()

  return () => {
    client.removeChannel(channel)
  }
}

export async function fetchQueueGuest(client, entryId) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  if (!entryId) throw new Error('ID antrean tidak ditemukan')

  const { data, error } = await client
    .from('queue_entries')
    .select('name, party_size')
    .eq('id', entryId)
    .single()

  if (error) {
    throw new Error(error.message || 'Gagal memuat data tamu')
  }
  return {
    name: data?.name ?? '',
    partySize: Number(data?.party_size ?? 0),
  }
}

export function normalizeQueueInfo(data) {
  const row = Array.isArray(data) ? data[0] : data
  if (!row) return null

  return {
    id: row.entry_id,
    status: row.status,
    queueNumber: Number(row.queue_number ?? 0),
    displayNumber: row.display_number ?? '',
    groupsInFront: Number(row.groups_in_front ?? 0),
    positionNumber: Number(row.position_number ?? 0),
    estimateMinutes: Number(row.estimate_minutes ?? 0),
    confirmDeadlineAt: row.confirm_deadline_at ?? null,
    arriveDeadlineAt: row.arrive_deadline_at ?? null,
  }
}

export async function fetchQueueInfo(client, entryId) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  if (!entryId) throw new Error('ID antrean tidak ditemukan')

  const { data, error } = await client.rpc('get_queue_info', {
    p_entry_id: entryId,
  })
  if (error) {
    throw new Error(error.message || 'Gagal memuat antrean')
  }

  const info = normalizeQueueInfo(data)
  if (!info) throw new Error('Antrean tidak ditemukan')
  return info
}

// Konfirmasi kedatangan: server memvalidasi pemilik, status, dan tenggat.
// Batalkan antrean milik pelanggan (hanya dari MENUNGGU atau KONFIRMASI).
export async function cancelQueue(client, entryId) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  if (!entryId) throw new Error('ID antrean tidak ditemukan')

  const { data, error } = await client.rpc('cancel_queue', {
    p_queue_entry_id: entryId,
  })
  if (error) {
    throw new Error(error.message || 'Gagal membatalkan antrean')
  }
  return data
}

export async function confirmArrival(client, entryId) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  if (!entryId) throw new Error('ID antrean tidak ditemukan')

  const { data, error } = await client.rpc('confirm_arrival', {
    p_queue_entry_id: entryId,
  })
  if (error) {
    throw new Error(error.message || 'Gagal mengonfirmasi kedatangan')
  }
  if (!data) throw new Error('Server tidak mengembalikan data antrean')
  return data
}
