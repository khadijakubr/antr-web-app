import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getStaffSession,
  isStaffAuthSession,
  signInStaff,
  signOutStaff,
} from '../src/lib/staffAuth.js'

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

test('getStaffSession mengembalikan sesi staf atau null', async () => {
  const withSession = {
    auth: {
      async getSession() {
        return {
          data: {
            session: {
              access_token: 'token',
              user: { email: 'staf@salted.test', is_anonymous: false },
            },
          },
          error: null,
        }
      },
    },
  }
  assert.equal((await getStaffSession(withSession)).access_token, 'token')

  const guest = {
    auth: {
      async getSession() {
        return { data: { session: null }, error: null }
      },
    },
  }
  assert.equal(await getStaffSession(guest), null)

  const anonymous = {
    auth: {
      async getSession() {
        return {
          data: {
            session: {
              access_token: 'anon-token',
              user: { id: 'anon-1', is_anonymous: true },
            },
          },
          error: null,
        }
      },
    },
  }
  assert.equal(await getStaffSession(anonymous), null)

  const broken = {
    auth: {
      async getSession() {
        return { data: { session: null }, error: { message: 'Sesi rusak' } }
      },
    },
  }
  await assert.rejects(() => getStaffSession(broken), /Sesi rusak/)
  await assert.rejects(() => getStaffSession(null), /Supabase belum dikonfigurasi/)
})

test('isStaffAuthSession menolak sesi kosong dan anonim', () => {
  assert.equal(isStaffAuthSession(null), false)
  assert.equal(isStaffAuthSession({}), false)
  assert.equal(
    isStaffAuthSession({ user: { is_anonymous: true, email: 'anon@x.test' } }),
    false,
  )
  assert.equal(
    isStaffAuthSession({ user: { email: 'staf@salted.test', is_anonymous: false } }),
    true,
  )
})

test('signOutStaff memanggil signOut dan meneruskan error', async () => {
  let called = 0
  const okClient = {
    auth: {
      async signOut() {
        called += 1
        return { error: null }
      },
    },
  }
  await signOutStaff(okClient)
  assert.equal(called, 1)

  const errorClient = {
    auth: {
      async signOut() {
        return { error: { message: 'Jaringan putus' } }
      },
    },
  }
  await assert.rejects(() => signOutStaff(errorClient), /Jaringan putus/)
  await assert.rejects(() => signOutStaff(null), /Supabase belum dikonfigurasi/)
})
