import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import CustomerHeader from '../../components/CustomerHeader.jsx'
import AddToCartSheet from '../../components/customer/AddToCartSheet.jsx'
import MenuBanner from '../../components/customer/MenuBanner.jsx'
import MenuCategoryFilter from '../../components/customer/MenuCategoryFilter.jsx'
import { useCart } from '../../hooks/useCart.js'
import { createCartLine } from '../../lib/cart.js'
import {
  DEFAULT_MENU_FILTER,
  MENU_FILTERS,
  canAddMenuItem,
  fetchMenuItems,
  filterMenuItems,
  formatRupiah,
  groupMenuItems,
} from '../../lib/menu.js'
import { getQueueStatusMeta } from '../../lib/queueStatus.js'
import { supabase } from '../../lib/supabase.js'
import { formatEstimateMinutes } from '../../lib/summary.js'

const THUMBNAIL_STYLES = {
  pastry: 'from-amber-100 to-orange-50 text-amber-800',
  dessert: 'from-rose-100 to-pink-50 text-rose-800',
  minuman: 'from-sky-100 to-cyan-50 text-sky-800',
}

function QueueCard({ info }) {
  const meta = getQueueStatusMeta(info.status)

  return (
    <section
      aria-label="Status antrean"
      className="mt-5 rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(27,37,89,0.06)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wide uppercase"
          style={{ backgroundColor: `${meta.color}1A`, color: meta.color }}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: meta.color }}
          />
          {meta.label}
        </span>
        <span className="text-sm text-brand-muted">
          Estimasi {formatEstimateMinutes(info.estimateMinutes)}
        </span>
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-brand-muted">Nomor antreanmu</p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight text-brand-navy">
            #{info.displayNumber}
          </p>
        </div>
        <p className="pb-1 text-right text-sm font-medium text-brand-muted">
          {info.groupsInFront === 0
            ? 'Kamu di urutan terdepan'
            : `${info.groupsInFront} antrean di depan`}
        </p>
      </div>
    </section>
  )
}

function MenuThumbnail({ item }) {
  if (item.imageUrl) {
    return (
      <img
        src={item.imageUrl}
        alt={item.name}
        className="h-20 w-20 shrink-0 rounded-2xl object-cover"
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl font-extrabold ${
        THUMBNAIL_STYLES[item.category] ?? 'from-slate-100 to-slate-50 text-brand-navy'
      }`}
    >
      {item.name.charAt(0).toUpperCase()}
    </div>
  )
}

function MenuItemCard({ item, onSelect }) {
  const addable = canAddMenuItem(item)

  return (
    <article
      data-menu-item={item.id}
      data-available={addable ? 'true' : 'false'}
      className={`flex gap-4 rounded-[22px] border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(27,37,89,0.05)] ${
        addable ? '' : 'opacity-70'
      }`}
    >
      <MenuThumbnail item={item} />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-bold leading-snug text-brand-navy">
            {item.name}
          </h3>
          {!addable && (
            <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-bold tracking-wide text-slate-600 uppercase">
              Habis
            </span>
          )}
        </div>

        {item.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-brand-muted">
            {item.description}
          </p>
        )}

        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-brand-ink tabular-nums">
            {formatRupiah(item.price)}
          </p>
          {addable ? (
            <button
              type="button"
              onClick={() => onSelect?.(item)}
              aria-label={`Tambah ${item.name} ke keranjang`}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-brand-navy px-3 text-xs font-semibold text-white transition hover:bg-brand-navy/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
            >
              Tambah
            </button>
          ) : (
            <button
              type="button"
              disabled
              aria-label={`${item.name} habis, tidak dapat ditambahkan`}
              className="inline-flex h-8 shrink-0 cursor-not-allowed items-center justify-center rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-500"
            >
              Habis
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

function MenuList({
  status,
  items,
  errorMessage,
  onRetry,
  onSelect,
  emptyTitle = 'Menu belum tersedia',
  emptyMessage = 'Silakan tanyakan ke staf untuk pilihan hari ini.',
}) {
  if (status === 'loading') {
    return (
      <div aria-label="Memuat menu" className="mt-4 space-y-3">
        {[0, 1, 2].map((key) => (
          <div
            key={key}
            className="h-28 animate-pulse rounded-[22px] border border-slate-200/80 bg-white"
          />
        ))}
      </div>
    )
  }

  if (status === 'error') {
    return (
      <section className="mt-4 rounded-[22px] border border-red-100 bg-red-50/70 p-5 text-sm text-red-700">
        <p role="alert">{errorMessage}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 font-semibold underline underline-offset-4"
        >
          Coba lagi
        </button>
      </section>
    )
  }

  if (status === 'ready' && items.length === 0) {
    return (
      <section className="mt-4 rounded-[22px] border border-dashed border-slate-300 bg-white/60 p-6 text-center">
        <p className="font-semibold text-brand-ink">{emptyTitle}</p>
        <p className="mt-1 text-sm text-brand-muted">{emptyMessage}</p>
      </section>
    )
  }

  const groups = groupMenuItems(items)

  return (
    <div className="mt-4 space-y-6">
      {groups.map((group) => (
        <section key={group.category} aria-label={`Menu ${group.label}`}>
          <h2 className="px-1 text-xs font-bold tracking-[0.14em] text-brand-muted uppercase">
            {group.label}
          </h2>
          <div className="mt-2.5 space-y-3">
            {group.items.map((item) => (
              <MenuItemCard key={item.id} item={item} onSelect={onSelect} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function MenuPage() {
  const { addItem } = useCart()
  const outletContext = useOutletContext()
  const queueState = outletContext?.queueState
  const info = queueState?.info
  const status =
    !queueState || ['idle', 'ended'].includes(queueState.status)
      ? 'empty'
      : queueState.status
  const errorMessage = queueState?.errorMessage || ''
  const [menuItems, setMenuItems] = useState([])
  const [menuStatus, setMenuStatus] = useState('loading')
  const [menuError, setMenuError] = useState('')
  const [menuReloadKey, setMenuReloadKey] = useState(0)
  const [selectedItem, setSelectedItem] = useState(null)
  const [cartNotice, setCartNotice] = useState('')
  const [categoryFilter, setCategoryFilter] = useState(DEFAULT_MENU_FILTER)

  const activeFilter =
    MENU_FILTERS.find((filter) => filter.value === categoryFilter) ??
    MENU_FILTERS[0]
  const visibleMenuItems = filterMenuItems(menuItems, categoryFilter)

  useEffect(() => {
    if (!cartNotice) return undefined
    const timer = setTimeout(() => setCartNotice(''), 2600)
    return () => clearTimeout(timer)
  }, [cartNotice])

  function handleAddToCart({ item, quantity, note }) {
    try {
      const line = createCartLine(item, quantity, note)
      addItem(line)
      setSelectedItem(null)
      setCartNotice(
        `${line.quantity} × ${line.name} ditambahkan ke keranjang`,
      )
    } catch (error) {
      setCartNotice(error.message || 'Gagal menambah ke keranjang')
    }
  }

  useEffect(() => {
    let ignore = false

    fetchMenuItems(supabase)
      .then((items) => {
        if (ignore) return
        setMenuItems(items)
        setMenuStatus('ready')
      })
      .catch((error) => {
        if (ignore) return
        setMenuError(error.message || 'Gagal memuat menu')
        setMenuStatus('error')
      })

    return () => {
      ignore = true
    }
  }, [menuReloadKey])

  return (
    <main className="min-h-screen bg-brand-bg px-4 pb-10 text-brand-ink">
      <div className="mx-auto min-h-screen w-full max-w-[430px] bg-brand-bg">
        <CustomerHeader />

        <div className="px-1">
          <MenuBanner />
        </div>

        <section className="px-1 pt-6">
          <p className="text-xs font-semibold tracking-[0.18em] text-brand-muted uppercase">
            Salted
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-navy">
            Menu
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted">
            Pilih pastry, dessert, dan minuman favoritmu sebelum dipanggil.
          </p>
        </section>

        {status === 'empty' && (
          <section className="mt-5 rounded-[26px] border border-slate-200/80 bg-white p-6 text-center shadow-[0_8px_30px_rgba(27,37,89,0.06)]">
            <p className="font-semibold text-brand-ink">
              Belum ada antrean tersimpan
            </p>
            <p className="mt-2 text-sm text-brand-muted">
              Daftar dulu dari halaman utama agar nomor antrean muncul di sini.
            </p>
            <Link
              to="/r/salted"
              className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-brand-navy px-5 text-sm font-semibold text-white"
            >
              Kembali ke beranda
            </Link>
          </section>
        )}

        {status === 'loading' && (
          <div
            aria-label="Memuat antrean"
            className="mt-5 h-52 animate-pulse rounded-[26px] border border-slate-200/80 bg-white"
          />
        )}

        {status === 'error' && (
          <section className="mt-5 rounded-[26px] border border-red-100 bg-red-50/70 p-5 text-sm text-red-700">
            <p role="alert">{errorMessage}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => queueState?.retry?.()}
                className="font-semibold underline underline-offset-4"
              >
                Coba lagi
              </button>
              <Link to="/r/salted" className="font-semibold underline underline-offset-4">
                Kembali ke beranda
              </Link>
            </div>
          </section>
        )}

        {status === 'ready' && info && <QueueCard info={info} />}

        {menuStatus === 'ready' && (
          <div className="mt-5">
            <MenuCategoryFilter
              value={categoryFilter}
              onChange={setCategoryFilter}
            />
          </div>
        )}

        <MenuList
          status={menuStatus}
          items={visibleMenuItems}
          errorMessage={menuError}
          onSelect={setSelectedItem}
          emptyTitle={
            categoryFilter === 'all'
              ? 'Menu belum tersedia'
              : `Belum ada menu ${activeFilter.label}`
          }
          emptyMessage={
            categoryFilter === 'all'
              ? 'Silakan tanyakan ke staf untuk pilihan hari ini.'
              : 'Coba pilih kategori lain.'
          }
          onRetry={() => {
            setMenuStatus('loading')
            setMenuError('')
            setMenuReloadKey((key) => key + 1)
          }}
        />

        {cartNotice && (
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-x-0 top-4 z-40 mx-auto w-fit max-w-[calc(100vw-2rem)] rounded-full bg-brand-navy px-4 py-2.5 text-center text-xs font-semibold text-white shadow-[0_10px_24px_rgba(27,37,89,0.28)]"
          >
            {cartNotice}
          </div>
        )}

        {selectedItem && (
          <AddToCartSheet
            key={selectedItem.id}
            item={selectedItem}
            onClose={() => setSelectedItem(null)}
            onAdd={handleAddToCart}
          />
        )}
      </div>
    </main>
  )
}

export default MenuPage
