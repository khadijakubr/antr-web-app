import { useState } from 'react'
import {
  PARTY_SIZE_MAX,
  PARTY_SIZE_MIN,
  stepPartySize,
  validateName,
  validateRegistration,
  validateWhatsApp,
} from '../lib/validation.js'

function IdCardIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="9" cy="11" r="1.8" />
      <path d="M6.5 16a2.7 2.7 0 0 1 5 0" />
      <path d="M14.5 10h3.5" />
      <path d="M14.5 13.5h3.5" />
    </svg>
  )
}

function PhoneIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </svg>
  )
}

function MinusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="h-5 w-5"
    >
      <path d="M6 12h12" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="h-5 w-5"
    >
      <path d="M12 6v12M6 12h12" />
    </svg>
  )
}

function ShieldCheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M12 3 5 6v5.2c0 4.3 2.8 7.9 7 9.8 4.2-1.9 7-5.5 7-9.8V6l-7-3Z" />
      <path d="m9 12 2 2 4-4.5" />
    </svg>
  )
}

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-red-600">
      {message}
    </p>
  )
}

const inputBaseClass =
  'h-12 w-full rounded-xl border bg-white pl-11 pr-4 text-base text-brand-ink placeholder:text-slate-400 focus:outline-none focus:ring-2'

function RegistrationForm({
  formId = 'registration-form',
  onSubmit = () => {},
  disabled = false,
}) {
  const [values, setValues] = useState({
    name: '',
    partySize: 1,
    phone: '',
  })
  const [errors, setErrors] = useState({
    name: '',
    partySize: '',
    phone: '',
  })
  const [touched, setTouched] = useState({
    name: false,
    phone: false,
  })

  function handleChange(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }))
    if (touched[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: field === 'name' ? validateName(value) : validateWhatsApp(value),
      }))
    }
  }

  function handleBlur(field) {
    setTouched((prev) => ({ ...prev, [field]: true }))
    setErrors((prev) => ({
      ...prev,
      [field]:
        field === 'name' ? validateName(values.name) : validateWhatsApp(values.phone),
    }))
  }

  function handlePartyStep(delta) {
    setValues((prev) => ({
      ...prev,
      partySize: stepPartySize(prev.partySize, delta),
    }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (disabled) return
    const result = validateRegistration(values)
    setErrors(result.errors)
    setTouched({ name: true, phone: true })
    if (!result.valid) return
    onSubmit(result.values)
  }

  return (
    <form
      id={formId}
      noValidate
      onSubmit={handleSubmit}
      className="mt-5 space-y-5 rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(27,37,89,0.06)]"
    >
      <div>
        <label
          htmlFor="guest-name"
          className="text-[15px] font-semibold text-brand-ink"
        >
          Nama Tamu
        </label>
        <div className="relative mt-2">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
            <IdCardIcon />
          </span>
          <input
            id="guest-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Contoh: Raka"
            value={values.name}
            disabled={disabled}
            onChange={(event) => handleChange('name', event.target.value)}
            onBlur={() => handleBlur('name')}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'guest-name-error' : undefined}
            className={`${inputBaseClass} ${
              errors.name
                ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                : 'border-slate-300 focus:border-brand-navy focus:ring-brand-navy/10'
            }`}
          />
        </div>
        <FieldError id="guest-name-error" message={errors.name} />
      </div>

      <div>
        <span
          id="party-size-label"
          className="text-[15px] font-semibold text-brand-ink"
        >
          Jumlah Orang
        </span>
        <div
          role="group"
          aria-labelledby="party-size-label"
          className="mt-2 flex items-center justify-between rounded-2xl bg-slate-100 p-2"
        >
          <button
            type="button"
            aria-label="Kurangi jumlah orang"
            onClick={() => handlePartyStep(-1)}
            disabled={disabled || values.partySize <= PARTY_SIZE_MIN}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-navy shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <MinusIcon />
          </button>
          <output
            aria-live="polite"
            className="flex items-baseline gap-1.5 text-brand-ink"
          >
            <strong className="text-2xl font-extrabold">
              {values.partySize}
            </strong>
            <span className="text-[15px] font-medium">Orang</span>
          </output>
          <button
            type="button"
            aria-label="Tambah jumlah orang"
            onClick={() => handlePartyStep(1)}
            disabled={disabled || values.partySize >= PARTY_SIZE_MAX}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-navy shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <PlusIcon />
          </button>
        </div>
        <FieldError id="party-size-error" message={errors.partySize} />
      </div>

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <label
            htmlFor="guest-phone"
            className="text-[15px] font-semibold text-brand-ink"
          >
            Nomor WhatsApp / HP
          </label>
          <span className="text-xs text-slate-400">Notifikasi SMS/WA</span>
        </div>
        <div className="relative mt-2">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
            <PhoneIcon />
          </span>
          <input
            id="guest-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0812-3456-7890 atau +62"
            value={values.phone}
            disabled={disabled}
            onChange={(event) => handleChange('phone', event.target.value)}
            onBlur={() => handleBlur('phone')}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'guest-phone-error' : undefined}
            className={`${inputBaseClass} ${
              errors.phone
                ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                : 'border-slate-300 focus:border-brand-navy focus:ring-brand-navy/10'
            }`}
          />
        </div>
        <FieldError id="guest-phone-error" message={errors.phone} />
      </div>

      <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-brand-muted">
        <span className="mt-0.5 shrink-0 text-emerald-700">
          <ShieldCheckIcon />
        </span>
        <span>
          Kami hanya memakai nomor ini untuk memberi tahu giliranmu tiba. Tanpa
          pesan spam.
        </span>
      </p>
    </form>
  )
}

export default RegistrationForm
