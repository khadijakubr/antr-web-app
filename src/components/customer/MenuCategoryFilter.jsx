import { MENU_FILTERS, DEFAULT_MENU_FILTER } from '../../lib/menu.js'

function ChevronDownIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-brand-muted"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

// Dropdown filter kategori di halaman Menu pelanggan.
function MenuCategoryFilter({
  value = DEFAULT_MENU_FILTER,
  onChange,
}) {
  return (
    <div className="flex items-center gap-3 px-1">
      <label
        htmlFor="menu-category-filter"
        className="shrink-0 text-[11px] font-bold tracking-[0.12em] text-brand-muted uppercase"
      >
        Kategori
      </label>
      <div className="relative min-w-0 flex-1">
        <select
          id="menu-category-filter"
          data-menu-filter
          aria-label="Filter kategori menu"
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-slate-200/90 bg-white px-3 pr-9 text-sm font-semibold text-brand-navy shadow-[0_4px_14px_rgba(27,37,89,0.04)] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
        >
          {MENU_FILTERS.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon />
      </div>
    </div>
  )
}

export default MenuCategoryFilter
