import { Icon } from '@/components/icon'
import { TABS } from '@/data/nav'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useUi, type View } from '@/store/ui'


export function Toolbar() {
  const view = useUi((s) => s.view)
  const query = useUi((s) => s.query)
  const { setView, setQuery } = useUi.getState()
  const searchable = view === 'board'

  const title = TABS.find((t) => t[0] === view)![1]
  return (
    <div className="my-3 flex flex-wrap items-center justify-between gap-3 md:my-4 md:gap-3.5">
      {/* En celular la navegación va abajo; aquí solo el título de la vista */}
      <h2 className="text-[22px] font-bold tracking-[-.04em] md:hidden">{title}</h2>
      <Tabs value={view} onValueChange={(v) => setView(v as View)} className="hidden max-w-full md:flex">
        <TabsList className="h-auto w-full max-w-full justify-start gap-1 overflow-x-auto overflow-y-hidden rounded-xl border border-line/70 bg-kraft p-1.5 [scrollbar-width:none] sm:w-fit [&::-webkit-scrollbar]:hidden">
          {TABS.map(([v, label, short, icon]) => (
            <TabsTrigger
              key={v}
              value={v}
              className="h-auto flex-1 gap-2 rounded-md border-0 px-2 py-2 text-[13px] font-semibold text-muted-foreground after:hidden hover:text-ink data-active:bg-white data-active:text-ink data-active:shadow-[0_1px_3px_#30271e1f] sm:flex-none sm:rounded-lg sm:px-5 sm:py-2.5 sm:text-[15px]"
            >
              <Icon name={icon} className="size-[18px] max-sm:hidden" />
              <span className="sm:hidden">{short}</span>
              <span className="max-sm:hidden">{label}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {searchable && <SearchBox value={query} onChange={setQuery} placeholder="Buscar mesa, cliente, mesero o producto…" label="Buscar pedidos" className="w-full md:w-auto md:max-w-[340px] md:min-w-[280px] md:flex-1" />}
    </div>
  )
}

export function SearchBox({
  value,
  onChange,
  placeholder,
  label,
  className,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  label: string
  className?: string
}) {
  return (
    <label
      className={`flex min-h-10 items-center gap-2 rounded-[4px] border border-line bg-card px-3 focus-within:border-ink ${className ?? ''}`}
    >
      <Icon name="search" className="size-[17px] text-muted-foreground" />
      <input
        aria-label={label}
        className="min-w-0 flex-1 bg-transparent py-2 outline-none"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
