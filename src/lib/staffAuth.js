function isInvalidCredentials(error) {
  const code = String(error?.code ?? '').toLowerCase()
  const message = String(error?.message ?? '').toLowerCase()
  return code === 'invalid_credentials' || message.includes('invalid login credentials')
}

// Login staf dengan Supabase Auth (email + kata sandi).
export async function signInStaff(client, values) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }

  const email = String(values?.email ?? '').trim()
  const password = String(values?.password ?? '')

  if (!email) throw new Error('Email wajib diisi.')
  if (!password) throw new Error('Kata sandi wajib diisi.')

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    if (isInvalidCredentials(error)) {
      throw new Error('Email atau kata sandi salah.')
    }
    if (String(error.message ?? '').toLowerCase().includes('email not confirmed')) {
      throw new Error('Email akun staf belum dikonfirmasi.')
    }
    throw new Error(error.message || 'Gagal masuk. Coba lagi.')
  }

  if (!data?.session) {
    throw new Error('Sesi login tidak tersedia.')
  }
  return data
}

// Sesi pelanggan anonim bukan sesi staf; staf selalu punya email.
export function isStaffAuthSession(session) {
  const user = session?.user
  return Boolean(user?.email) && user?.is_anonymous !== true
}

export async function getStaffSession(client) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  const { data, error } = await client.auth.getSession()
  if (error) {
    throw new Error(error.message || 'Gagal memeriksa sesi staf.')
  }
  return isStaffAuthSession(data?.session) ? data.session : null
}

export async function signOutStaff(client) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  const { error } = await client.auth.signOut()
  if (error) {
    throw new Error(error.message || 'Gagal keluar.')
  }
}
