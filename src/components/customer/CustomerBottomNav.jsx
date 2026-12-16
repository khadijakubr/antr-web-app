import { NavLink } from 'react-router'
import { useCart } from '../../hooks/useCart.js'
import { cartItemCount } from '../../lib/cart.js'

function MenuIcon() {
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
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
      <path d="M8 7h8" />
    </svg>
  )
}

function OrderIcon() {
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
      <path d="M6 3h12a1 1 0 0 1 1 1v17l-3-2-3 2-3-2-4 2V4a1 1 0 0 1 1-1Z" />
      <path d="M9 8h6" />
      <path d="M9 12h6" />
    </svg>
  )
}

const TABS = [
  { to: '/r/salted/menu', label: 'Menu', Icon: MenuIcon, showsCart: false },
  { to: '/r/salted/pesanan', label: 'Pesanan', Icon: OrderIcon, showsCart: true },
]

function CustomerBottomNav() {
  const { items } = useCart()
  const count = cartItemCount(items)
  const countLabel = count > 99 ? '99+' : String(count)

  return (
    <nav
      aria-label="Navigasi pelanggan"
      className="flex items-center gap-1 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-[0_12px_32px_rgba(27,37,89,0.14)]"
    >
      {TABS.map(({ to, label, Icon, showsCart }) => (
        <NavLink
          key={to}
          to={to}
          aria-label={
            showsCart && count > 0
              ? `${label}, ${count} item di keranjang`
              : label
          }
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              isActive
                ? 'bg-brand-navy text-white'
                : 'text-brand-muted hover:bg-slate-100 hover:text-brand-navy'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon />
              <span className="flex items-center gap-1.5">
                {label}
                {showsCart && count > 0 && (
                  <span
                    data-cart-count
                    aria-hidden="true"
                    className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums ${
                      isActive
                        ? 'bg-white text-brand-navy'
                        : 'bg-brand-navy text-white'
                    }`}
                  >
                    {countLabel}
                  </span>
                )}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export default CustomerBottomNav
