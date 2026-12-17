#!/usr/bin/env node
// Uji transisi status antrean TS-03 (legal, ilegal, konkurensi nomor).
// Jalankan: npm run test:transitions
// Prasyarat:
//   1. Migrasi supabase/migrations/20261215000000_schema.sql sudah dijalankan di SQL Editor.
//   2. Anonymous sign-in aktif di Supabase (Authentication -> Sign In / Providers).
//   3. .env.test berisi kredensial staf TS03_STAFF_EMAIL/PASSWORD.
//      SUPABASE_SERVICE_ROLE_KEY opsional: hanya untuk simulasi transisi sistem
//      MENUNGGU -> KONFIRMASI. Jangan pernah dipakai di frontend.

import fs from 'node:fs'
import { createClient } from '@supabase/supabase-js'

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return {}
  const out = {}
  for (const rawLine of fs.readFileSync(file, 'utf8').split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const i = line.indexOf('=')
    if (i < 0) continue
    const key = line.slice(0, i).trim()
    let value = line.slice(i + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    out[key] = value
  }
  return out
}

const fileEnv = { ...loadEnvFile('.env'), ...loadEnvFile('.env.test') }
const env = (name) => process.env[name] ?? fileEnv[name] ?? ''

const SUPABASE_URL = env('VITE_SUPABASE_URL') || env('SUPABASE_URL')
const ANON_KEY = env('VITE_SUPABASE_ANON_KEY') || env('SUPABASE_ANON_KEY')
const STAFF_EMAIL = env('TS03_STAFF_EMAIL')
const STAFF_PASSWORD = env('TS03_STAFF_PASSWORD')
const SERVICE_ROLE_KEY = env('SUPABASE_SERVICE_ROLE_KEY')

const results = []
function record(status, name, detail = '') {
  results.push({ status, name, detail })
  console.log(`[${status}] ${name}${detail ? ` — ${detail}` : ''}`)
}
const pass = (name, detail) => record('PASS', name, detail)
const fail = (name, detail) => record('FAIL', name, detail)
const skip = (name, detail) => record('SKIP', name, detail)

function check(name, condition, failDetail = '', passDetail = '') {
  if (condition) pass(name, passDetail)
  else fail(name, failDetail)
  return condition
}

function errText(error) {
  if (!error) return ''
  return `${error.code ?? ''} ${error.message ?? error}`.trim()
}

function isRateLimit(error) {
  return /rate limit/i.test(errText(error) || String(error ?? ''))
}

async function expectRpcError(name, promise, messageIncludes = '') {
  const { error } = await promise
  if (!error) {
    fail(name, 'tidak ada error (seharusnya ditolak server)')
    return false
  }
  const text = errText(error)
  const ok = !messageIncludes || text.includes(messageIncludes)
  if (ok) pass(name, text)
  else fail(name, `error tidak sesuai harapan: ${text}`)
  return ok
}

function displayNumber(queueNumber) {
  return `A-${100 + queueNumber}`
}

function makeClient(key) {
  return createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}

async function rpcOk(client, fn, args) {
  const { data, error } = await client.rpc(fn, args)
  if (error) {
    const e = new Error(errText(error))
    e.code = error.code
    throw e
  }
  return data
}

async function anonSession(label) {
  const client = makeClient(ANON_KEY)
  const { data, error } = await client.auth.signInAnonymously()
  if (error) throw error
  return { client, user: data.user, label }
}

async function getEntry(client, id) {
  const { data, error } = await client
    .from('queue_entries')
    .select('id, queue_number, status, owner_id, confirm_deadline_at, arrive_deadline_at, called_at, seated_at, finished_at, dining_duration_seconds, end_reason')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
}

function summaryAndExit() {
  const passed = results.filter((r) => r.status === 'PASS').length
  const failed = results.filter((r) => r.status === 'FAIL').length
  const skipped = results.filter((r) => r.status === 'SKIP').length
  console.log(`\nRingkasan: PASS ${passed} | FAIL ${failed} | SKIP ${skipped}`)
  if (failed > 0) {
    console.log('Hasil: GAGAL. Perbaiki FAIL di atas, lalu jalankan ulang.')
    process.exit(1)
  }
  if (skipped > 0) {
    console.log('Hasil: BELUM LENGKAP (ada SKIP). Lengkapi prasyarat .env.test / migrasi DB, lalu jalankan ulang.')
    process.exit(2)
  }
  console.log('Hasil: SEMUA UJI LULUS.')
  process.exit(0)
}

async function main() {
  console.log('=== Uji transisi status antrean (TS-03) ===\n')

  if (!SUPABASE_URL || !ANON_KEY) {
    fail('Prasyarat env', 'VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY kosong di .env atau .env.test')
    summaryAndExit()
  }

  const probe = makeClient(ANON_KEY)

  // Prasyarat data + fungsi TS-03 harus sudah terpasang di database.
  const { data: restaurant, error: restaurantError } = await probe
    .from('restaurants')
    .select('id, slug, name')
    .eq('slug', 'salted')
    .maybeSingle()

  if (restaurantError || !restaurant) {
    fail('Prasyarat data', `restoran salted tidak ditemukan: ${errText(restaurantError)}`)
    skip('Semua uji utama/ilegal/konkurensi', 'prasyarat data gagal')
    summaryAndExit()
  }
  pass('Prasyarat data', `${restaurant.name} (${restaurant.slug})`)

  // Konfigurasi menit kedatangan dipakai untuk memverifikasi tenggat call_customer.
  const { data: appConfig, error: appConfigError } = await probe
    .from('app_config')
    .select('arrive_minutes')
    .eq('restaurant_id', restaurant.id)
    .maybeSingle()
  const arriveMinutes = Number(appConfig?.arrive_minutes ?? 15)
  check(
    'Prasyarat konfigurasi tenggat kedatangan',
    !appConfigError && Number.isFinite(arriveMinutes) && arriveMinutes > 0,
    `error=${errText(appConfigError)} arrive_minutes=${appConfig?.arrive_minutes}`,
    `arrive_minutes=${arriveMinutes}`,
  )

  const { error: probeError } = await probe.rpc('join_queue', {
    p_restaurant_slug: 'salted',
    p_name: 'Probe',
    p_party_size: 1,
    p_phone: '080000000000',
    p_items: [],
  })
  if (probeError && String(probeError.code) === 'PGRST202') {
    fail(
      'Prasyarat fungsi TS-03',
      'PGRST202: fungsi join_queue belum ada di database. Jalankan seluruh supabase/migrations/20261215000000_schema.sql di SQL Editor, lalu tunggu schema cache, lalu jalankan ulang.',
    )
    skip('Uji 1 jalur utama', 'fungsi TS-03 belum terpasang')
    skip('Uji 2 jalur ilegal', 'fungsi TS-03 belum terpasang')
    skip('Uji 3 konkurensi nomor', 'fungsi TS-03 belum terpasang')
    summaryAndExit()
  }
  pass('Prasyarat fungsi TS-03', probeError ? errText(probeError) : 'join_queue dapat dipanggil')

  let sessionA
  let sessionB
  try {
    sessionA = await anonSession('A')
    sessionB = await anonSession('B')
    pass('Setup sesi anonim A/B', `A=${sessionA.user.id.slice(0, 8)} B=${sessionB.user.id.slice(0, 8)}`)
  } catch (error) {
    if (isRateLimit(error)) {
      skip('Setup sesi anonim A/B', `${errText(error)} — tunggu cooldown rate limit, lalu jalankan ulang`)
    } else {
      fail('Setup sesi anonim A/B', errText(error) || String(error))
    }
    skip('Uji 1 jalur utama', 'sesi anonim gagal dibuat')
    skip('Uji 2 jalur ilegal', 'sesi anonim gagal dibuat')
    skip('Uji 3 konkurensi nomor', 'sesi anonim gagal dibuat')
    summaryAndExit()
  }

  // Sesi staf dari .env.test ( TS03_STAFF_EMAIL / TS03_STAFF_PASSWORD ).
  let staff = null
  let staffReady = false
  if (STAFF_EMAIL && STAFF_PASSWORD) {
    const client = makeClient(ANON_KEY)
    const { data, error } = await client.auth.signInWithPassword({
      email: STAFF_EMAIL,
      password: STAFF_PASSWORD,
    })
    if (error) {
      fail('Setup sesi staf', errText(error))
    } else {
      const { data: member } = await client
        .from('staff_members')
        .select('id, restaurant_id')
        .eq('id', data.user.id)
        .maybeSingle()
      if (member) {
        staff = { client, user: data.user }
        staffReady = true
        pass('Setup sesi staf', `login staf OK, staff_members=${member.id.slice(0, 8)}`)
      } else {
        fail('Setup sesi staf', 'login berhasil, tetapi user tidak punya baris staff_members')
      }
    }
  } else {
    skip('Setup sesi staf', 'isi TS03_STAFF_EMAIL dan TS03_STAFF_PASSWORD di .env.test (lihat .env.test.example)')
  }

  // Klien sistem opsional: hanya untuk mensimulasikan job MENUNGGU -> KONFIRMASI.
  let system = null
  if (SERVICE_ROLE_KEY) {
    system = makeClient(SERVICE_ROLE_KEY)
    pass('Setup sesi sistem', 'SUPABASE_SERVICE_ROLE_KEY ditemukan di env lokal')
  } else {
    skip('Setup sesi sistem', 'SUPABASE_SERVICE_ROLE_KEY kosong; langkah sistem akan di-SKIP')
  }

  // ---------------------------------------------------------------------------
  // UJI 1: Jalur utama legal
  // MENUNGGU -(sistem)-> KONFIRMASI -(pelanggan)-> TERKONFIRMASI
  //        -(staf)-> DIPANGGIL -(staf)-> SEDANG_MAKAN -(staf)-> SELESAI
  // ---------------------------------------------------------------------------
  let entryA = null
  try {
    entryA = await rpcOk(sessionA.client, 'join_queue', {
      p_restaurant_slug: 'salted',
      p_name: 'Uji Legal A',
      p_party_size: 2,
      p_phone: '081234567890',
      p_note: 'uji TS-03',
      p_items: [],
    })
    check(
      '1A join_queue membuat antrean MENUNGGU',
      entryA?.status === 'MENUNGGU' && Number.isInteger(entryA?.queue_number),
      `status=${entryA?.status} queue_number=${entryA?.queue_number}`,
      `nomor simpan=${entryA?.queue_number}, tampil=${displayNumber(entryA?.queue_number)}, status=${entryA?.status}`,
    )
  } catch (error) {
    fail('1A join_queue membuat antrean MENUNGGU', errText(error) || error.message)
  }

  // Uji ilegal 2B dijalankan saat entry masih MENUNGGU.
  if (entryA) {
    await expectRpcError(
      '2B confirm_arrival dari MENUNGGU ditolak',
      sessionA.client.rpc('confirm_arrival', { p_queue_entry_id: entryA.id }),
      'KONFIRMASI',
    )
  } else {
    skip('2B confirm_arrival dari MENUNGGU ditolak', 'entry A tidak dibuat')
  }

  // Panggil hanya legal dari TERKONFIRMASI; MENUNGGU harus ditolak server.
  if (entryA && staffReady) {
    await expectRpcError(
      '2B call_customer dari MENUNGGU ditolak',
      staff.client.rpc('call_customer', { p_queue_entry_id: entryA.id }),
      'hanya dari status TERKONFIRMASI',
    )
    await expectRpcError(
      '2I seat_customer dari MENUNGGU ditolak',
      staff.client.rpc('seat_customer', { p_queue_entry_id: entryA.id }),
      'hanya dari status DIPANGGIL',
    )
  } else {
    skip(
      '2B call_customer dari MENUNGGU ditolak',
      staffReady ? 'entry A tidak dibuat' : 'sesi staf belum siap',
    )
    skip('2I seat_customer dari MENUNGGU ditolak', 'entry A / sesi staf belum siap')
  }

  let systemOk = false
  if (entryA && system) {
    const { data, error } = await system
      .from('queue_entries')
      .update({ status: 'KONFIRMASI' })
      .eq('id', entryA.id)
      .select()
      .single()
    systemOk = check(
      '1B sistem: MENUNGGU -> KONFIRMASI',
      !error && data?.status === 'KONFIRMASI' && Boolean(data?.confirm_deadline_at),
      `error=${errText(error)} status=${data?.status}`,
      `confirm_deadline_at=${data?.confirm_deadline_at}`,
    )
    if (systemOk) entryA = data
  } else {
    skip('1B sistem: MENUNGGU -> KONFIRMASI', entryA ? 'butuh SUPABASE_SERVICE_ROLE_KEY lokal' : 'entry A tidak dibuat')
  }

  // Panggil dari KONFIRMASI juga harus ditolak server.
  if (entryA && systemOk && staffReady) {
    await expectRpcError(
      '2F call_customer dari KONFIRMASI ditolak',
      staff.client.rpc('call_customer', { p_queue_entry_id: entryA.id }),
      'hanya dari status TERKONFIRMASI',
    )
  } else {
    skip(
      '2F call_customer dari KONFIRMASI ditolak',
      staffReady ? 'status KONFIRMASI belum tercapai' : 'sesi staf belum siap',
    )
  }

  let confirmOk = false
  if (entryA && systemOk) {
    try {
      const data = await rpcOk(sessionA.client, 'confirm_arrival', { p_queue_entry_id: entryA.id })
      confirmOk = check(
        '1C pelanggan: KONFIRMASI -> TERKONFIRMASI',
        data?.status === 'TERKONFIRMASI',
        `status=${data?.status}`,
        `status=${data?.status}`,
      )
      if (confirmOk) entryA = data
    } catch (error) {
      fail('1C pelanggan: KONFIRMASI -> TERKONFIRMASI', errText(error) || error.message)
    }
  } else {
    skip('1C pelanggan: KONFIRMASI -> TERKONFIRMASI', 'status KONFIRMASI belum tercapai')
  }

  // Uji ilegal 2A: batal setelah TERKONFIRMASI (setelah 1C, sebelum dipanggil staf).
  if (entryA && confirmOk) {
    await expectRpcError(
      '2A batal setelah TERKONFIRMASI ditolak',
      sessionA.client.rpc('cancel_queue', { p_queue_entry_id: entryA.id }),
      'Tidak dapat membatalkan',
    )
  } else {
    skip('2A batal setelah TERKONFIRMASI ditolak', 'status TERKONFIRMASI belum tercapai')
  }

  // Sudah duduk hanya legal dari DIPANGGIL; TERKONFIRMASI harus ditolak.
  if (entryA && confirmOk && staffReady) {
    await expectRpcError(
      '2J seat_customer dari TERKONFIRMASI ditolak',
      staff.client.rpc('seat_customer', { p_queue_entry_id: entryA.id }),
      'hanya dari status DIPANGGIL',
    )
  } else {
    skip(
      '2J seat_customer dari TERKONFIRMASI ditolak',
      staffReady ? 'status TERKONFIRMASI belum tercapai' : 'sesi staf belum siap',
    )
  }

  let callOk = false
  if (entryA && confirmOk && staffReady) {
    try {
      const data = await rpcOk(staff.client, 'call_customer', { p_queue_entry_id: entryA.id })
      const calledMs = Date.parse(data?.called_at)
      const deadlineMs = Date.parse(data?.arrive_deadline_at)
      const diffMinutes = (deadlineMs - calledMs) / 60000
      callOk = check(
        '1D staf: TERKONFIRMASI -> DIPANGGIL',
        data?.status === 'DIPANGGIL' &&
          Boolean(data?.called_at) &&
          Boolean(data?.arrive_deadline_at) &&
          Math.abs(diffMinutes - arriveMinutes) < 0.01,
        `status=${data?.status} called_at=${data?.called_at} arrive_deadline_at=${data?.arrive_deadline_at} selisih=${diffMinutes} menit`,
        `called_at=${data?.called_at} arrive_deadline_at=${data?.arrive_deadline_at} (${diffMinutes} menit, app_config=${arriveMinutes})`,
      )
      if (callOk) entryA = data

      // Sumber data sticky pelanggan harus melihat DIPANGGIL + tenggat yang sama.
      const { data: infoRows, error: infoError } = await sessionA.client.rpc(
        'get_queue_info',
        { p_entry_id: entryA.id },
      )
      const info = Array.isArray(infoRows) ? infoRows[0] : infoRows
      check(
        '1D pelanggan melihat DIPANGGIL + arrive_deadline_at untuk sticky',
        !infoError &&
          info?.status === 'DIPANGGIL' &&
          info?.arrive_deadline_at === data?.arrive_deadline_at,
        `error=${errText(infoError)} status=${info?.status} arrive_deadline_at=${info?.arrive_deadline_at}`,
        `status=${info?.status} arrive_deadline_at=${info?.arrive_deadline_at}`,
      )
    } catch (error) {
      fail('1D staf: TERKONFIRMASI -> DIPANGGIL', errText(error) || error.message)
    }
  } else {
    skip('1D staf: TERKONFIRMASI -> DIPANGGIL', staffReady ? 'status TERKONFIRMASI belum tercapai' : 'sesi staf belum siap')
  }

  // Panggil ulang dari DIPANGGIL ditolak; pelanggan (bukan staf) juga ditolak.
  if (entryA && callOk && staffReady) {
    await expectRpcError(
      '2G call_customer dari DIPANGGIL ditolak',
      staff.client.rpc('call_customer', { p_queue_entry_id: entryA.id }),
      'hanya dari status TERKONFIRMASI',
    )
    await expectRpcError(
      '2H pelanggan tidak boleh call_customer',
      sessionA.client.rpc('call_customer', { p_queue_entry_id: entryA.id }),
      'bukan staf restoran ini',
    )
  } else {
    skip(
      '2G call_customer dari DIPANGGIL ditolak',
      staffReady ? 'status DIPANGGIL belum tercapai' : 'sesi staf belum siap',
    )
    skip('2H pelanggan tidak boleh call_customer', 'status DIPANGGIL belum tercapai')
  }

  // Uji ilegal 2C: skip sebelum tenggat kedatangan (setelah 1D).
  if (entryA && callOk && staffReady) {
    await expectRpcError(
      '2C skip_customer sebelum tenggat ditolak',
      staff.client.rpc('skip_customer', { p_queue_entry_id: entryA.id }),
      'Belum melewati tenggat kedatangan',
    )
  } else {
    skip('2C skip_customer sebelum tenggat ditolak', 'status DIPANGGIL / sesi staf belum tercapai')
  }

  let seatOk = false
  if (entryA && callOk && staffReady) {
    try {
      const data = await rpcOk(staff.client, 'seat_customer', { p_queue_entry_id: entryA.id })
      const calledMs = Date.parse(data?.called_at)
      const seatedMs = Date.parse(data?.seated_at)
      seatOk = check(
        '1E staf: DIPANGGIL -> SEDANG_MAKAN',
        data?.status === 'SEDANG_MAKAN' &&
          Boolean(data?.seated_at) &&
          Number.isFinite(seatedMs) &&
          seatedMs >= calledMs,
        `status=${data?.status} called_at=${data?.called_at} seated_at=${data?.seated_at}`,
        `called_at=${data?.called_at} seated_at=${data?.seated_at}`,
      )
      if (seatOk) entryA = data

      // Sticky pelanggan membaca status terbaru; timer kedatangan tidak lagi relevan.
      const { data: infoRows, error: infoError } = await sessionA.client.rpc(
        'get_queue_info',
        { p_entry_id: entryA.id },
      )
      const info = Array.isArray(infoRows) ? infoRows[0] : infoRows
      check(
        '1E pelanggan melihat SEDANG_MAKAN untuk sticky',
        !infoError && info?.status === 'SEDANG_MAKAN',
        `error=${errText(infoError)} status=${info?.status}`,
        `status=${info?.status}`,
      )
    } catch (error) {
      fail('1E staf: DIPANGGIL -> SEDANG_MAKAN', errText(error) || error.message)
    }
  } else {
    skip('1E staf: DIPANGGIL -> SEDANG_MAKAN', 'status DIPANGGIL / sesi staf belum tercapai')
  }

  // Sudah duduk tidak boleh diulang atau dilakukan pelanggan biasa.
  if (entryA && seatOk && staffReady) {
    await expectRpcError(
      '2K seat_customer ulang dari SEDANG_MAKAN ditolak',
      staff.client.rpc('seat_customer', { p_queue_entry_id: entryA.id }),
      'hanya dari status DIPANGGIL',
    )
    await expectRpcError(
      '2L pelanggan tidak boleh seat_customer',
      sessionA.client.rpc('seat_customer', { p_queue_entry_id: entryA.id }),
      'bukan staf restoran ini',
    )
  } else {
    skip('2K seat_customer ulang dari SEDANG_MAKAN ditolak', 'status SEDANG_MAKAN belum tercapai')
    skip('2L pelanggan tidak boleh seat_customer', 'status SEDANG_MAKAN belum tercapai')
  }

  if (entryA && seatOk && staffReady) {
    try {
      const data = await rpcOk(staff.client, 'finish_customer', { p_queue_entry_id: entryA.id })
      const seatedMs = Date.parse(entryA?.seated_at)
      const finishedMs = Date.parse(data?.finished_at)
      const expectedDuration = (finishedMs - seatedMs) / 1000
      const storedDuration = data?.dining_duration_seconds
      const durationMatch =
        Number.isInteger(storedDuration) &&
        storedDuration >= 0 &&
        Math.abs(storedDuration - expectedDuration) < 1.01
      check(
        '1F staf: SEDANG_MAKAN -> SELESAI',
        data?.status === 'SELESAI' &&
          Boolean(data?.finished_at) &&
          data?.end_reason === 'selesai' &&
          finishedMs >= seatedMs &&
          durationMatch,
        `status=${data?.status} finished_at=${data?.finished_at} end_reason=${data?.end_reason} durasi=${storedDuration} dtk`,
        `finished_at=${data?.finished_at} end_reason=${data?.end_reason} durasi=${storedDuration} dtk (expected ±${expectedDuration.toFixed(3)} dtk)`,
      )
    } catch (error) {
      fail('1F staf: SEDANG_MAKAN -> SELESAI', errText(error) || error.message)
    }
  } else {
    skip('1F staf: SEDANG_MAKAN -> SELESAI', 'status SEDANG_MAKAN / sesi staf belum tercapai')
  }

  // ---------------------------------------------------------------------------
  // UJI 2D/2E: isolasi pelanggan lain (RLS)
  // ---------------------------------------------------------------------------
  if (entryA) {
    const { data: seenByB, error: seenError } = await sessionB.client
      .from('queue_entries')
      .select('id')
      .eq('id', entryA.id)
    check(
      '2D B tidak dapat melihat antrean A',
      !seenError && Array.isArray(seenByB) && seenByB.length === 0,
      `error=${errText(seenError)} rows=${seenByB?.length}`,
      '0 baris terlihat oleh B',
    )

    const { data: updatedByB, error: updateError } = await sessionB.client
      .from('queue_entries')
      .update({ name: 'Diretas B' })
      .eq('id', entryA.id)
      .select('id')
    check(
      '2D B tidak dapat mengubah antrean A',
      !updateError && Array.isArray(updatedByB) && updatedByB.length === 0,
      `error=${errText(updateError)} rows=${updatedByB?.length}`,
      '0 baris berubah oleh B',
    )
  } else {
    skip('2D B tidak dapat melihat/mengubah antrean A', 'entry A tidak dibuat')
  }

  {
    const { data: inserted, error } = await sessionB.client
      .from('queue_entries')
      .insert({
        restaurant_id: entryA?.restaurant_id ?? restaurant.id,
        queue_number: 999999,
        queue_date: new Date().toISOString().slice(0, 10),
        name: 'Insert Langsung B',
        phone: '081234567891',
        party_size: 1,
        owner_id: sessionB.user.id,
        status: 'MENUNGGU',
      })
      .select('id')
    if (error) {
      pass('2E B insert langsung ke queue_entries ditolak', errText(error))
    } else {
      fail('2E B insert langsung ke queue_entries ditolak', `insert berhasil rows=${inserted?.length}`)
      if (system && inserted?.[0]?.id) {
        await system.from('queue_entries').delete().eq('id', inserted[0].id)
      }
    }
  }

  // ---------------------------------------------------------------------------
  // UJI 3: konkurensi nomor antrean (4 pendaftaran paralel: pakai ulang sesi B
  // agar tidak cepat kena rate limit anonymous sign-in).
  // ---------------------------------------------------------------------------
  try {
    const sessions = [sessionB]
    for (let i = 0; i < 3; i += 1) {
      sessions.push(await anonSession(`U${i + 1}`))
    }

    const settled = await Promise.all(
      sessions.map((session, i) =>
        session.client.rpc('join_queue', {
          p_restaurant_slug: 'salted',
          p_name: `Uji Paralel ${i + 1}`,
          p_party_size: 2,
          p_phone: `0812000000${String(i).padStart(2, '0')}`,
          p_note: 'uji konkurensi TS-03',
          p_items: [],
        }),
      ),
    )

    const errors = settled.filter((r) => r.error)
    if (errors.length > 0) {
      const detail = errors.map((r) => errText(r.error)).join(' | ')
      if (errors.some((r) => isRateLimit(r.error))) {
        skip('3 nomor antrean unik saat daftar bersamaan', `${detail} — tunggu cooldown rate limit, lalu jalankan ulang`)
      } else {
        fail('3 nomor antrean unik saat daftar bersamaan', detail)
      }
    } else {
      const rows = settled.map((r) => r.data)
      const numbers = rows.map((r) => r.queue_number)
      const displays = numbers.map(displayNumber)
      const uniqueNumbers = new Set(numbers).size === numbers.length
      const uniqueDisplays = new Set(displays).size === displays.length
      const formatOk = numbers.every((n) => /^A-\d{3}$/.test(displayNumber(n)))
      check(
        '3 nomor antrean unik saat daftar bersamaan',
        uniqueNumbers && uniqueDisplays && formatOk,
        `numbers=${numbers.join(',')}`,
        `${rows.length} nomor unik, contoh ${displays.slice(0, 3).join(', ')} ... ${displays.slice(-1)[0]}`,
      )
    }

    // Pembersihan best-effort: batalkan antrean paralel yang masih MENUNGGU/KONFIRMASI.
    for (let i = 0; i < sessions.length; i += 1) {
      if (settled[i]?.data?.id) {
        await sessions[i].client.rpc('cancel_queue', { p_queue_entry_id: settled[i].data.id })
      }
    }
  } catch (error) {
    if (isRateLimit(error)) {
      skip('3 nomor antrean unik saat daftar bersamaan', `${errText(error)} — tunggu cooldown rate limit, lalu jalankan ulang`)
    } else {
      fail('3 nomor antrean unik saat daftar bersamaan', errText(error) || String(error))
    }
  }

  // Pembersihan entry utama bila belum terminal (best-effort, sebagai pemilik A).
  if (entryA) {
    const latest = await getEntry(sessionA.client, entryA.id).catch(() => null)
    if (latest && ['MENUNGGU', 'KONFIRMASI'].includes(latest.status)) {
      await sessionA.client.rpc('cancel_queue', { p_queue_entry_id: entryA.id })
    }
  }

  console.log('\nCatatan: jalankan supabase/seed/reset-demo.sql setelah uji bila ingin data demo bersih kembali.')
  summaryAndExit()
}

main().catch((error) => {
  fail('Fatal', errText(error) || String(error))
  summaryAndExit()
})
