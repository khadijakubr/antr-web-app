import test from 'node:test'
import assert from 'node:assert/strict'
import { signInStaff } from '../src/lib/staffAuth.js'

function clientWithSignIn(handler) {
  const calls = []
  return {
    calls,
    auth: {
      async signInWithPassword(credentials) {
        calls.push(credentials)
        return handler(credentials)
      },
    },
  }
}

test('signInStaff menolak Supabase kosong dan field wajib', async () => {
  await assert.rejects(
    () => signInStaff(null, { email: 'a@b.c', password: 'rahasia' }),
    /Supabase belum dikonfigurasi/,
  )
  await assert.rejects(
    () => signInStaff(clientWithSignIn(async () => ({})), { email: '  ', password: 'x' }),
    /Email wajib diisi/,
  )
  await assert.rejects(
    () => signInStaff(clientWithSignIn(async () => ({})), { email: 'a@b.c', password: '' }),
    /Kata sandi wajib diisi/,
  )
})

test('signInStaff memanggil Supabase Auth dengan email bersih dan mengembalikan data', async () => {
  const client = clientWithSignIn(async (credentials) => ({
    data: { session: { access_token: 'token', user: { id: 'user-1', email: credentials.email } } },
    error: null,
  }))

  const result = await signInStaff(client, {
    email: '  staf@salted.test  ',
    password: 'rahasia-demo',
  })

  assert.deepEqual(client.calls, [
    { email: 'staf@salted.test', password: 'rahasia-demo' },
  ])
  assert.equal(result.session.user.email, 'staf@salted.test')
})

test('signInStaff memberi pesan jelas saat kredensial salah', async () => {
  const client = clientWithSignIn(async () => ({
    data: { session: null, user: null },
    error: { code: 'invalid_credentials', message: 'Invalid login credentials' },
  }))

  await assert.rejects(
    () => signInStaff(client, { email: 'staf@salted.test', password: 'salah' }),
    /Email atau kata sandi salah/,
  )
})

test('signInStaff meneruskan error lain dan menolak sesi kosong', async () => {
  const networkClient = clientWithSignIn(async () => ({
    data: null,
    error: { code: 'network_error', message: 'Failed to fetch' },
  }))
  await assert.rejects(
    () => signInStaff(networkClient, { email: 'a@b.c', password: 'x' }),
    /Failed to fetch/,
  )

  const noSession = clientWithSignIn(async () => ({
    data: { session: null },
    error: null,
  }))
  await assert.rejects(
    () => signInStaff(noSession, { email: 'a@b.c', password: 'x' }),
    /Sesi login tidak tersedia/,
  )
})
