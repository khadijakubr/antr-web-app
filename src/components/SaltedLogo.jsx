function SaltedLogo({ size = 'sm', showDot = false }) {
  const isLarge = size === 'lg'

  return (
    <span
      aria-hidden="true"
      className={
        isLarge
          ? 'relative inline-flex h-28 w-28 flex-col items-center justify-center rounded-[22px] bg-brand-navy text-white shadow-[0_14px_30px_rgba(27,37,89,0.28)]'
          : 'inline-flex h-10 w-10 flex-col items-center justify-center rounded-xl bg-brand-navy text-white'
      }
    >
      <span
        className={
          isLarge
            ? 'font-serif text-2xl leading-none font-semibold italic'
            : 'font-serif text-[11px] leading-none font-semibold italic'
        }
      >
        salted
      </span>
      {isLarge && (
        <span className="mt-1 text-[6px] tracking-[0.3em] text-white/60 uppercase">
          bakery
        </span>
      )}
      {showDot && (
        <span className="absolute -right-0.5 -bottom-0.5 h-5 w-5 rounded-full border-[3px] border-white bg-emerald-500" />
      )}
    </span>
  )
}

export default SaltedLogo
