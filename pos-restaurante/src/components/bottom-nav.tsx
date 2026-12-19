import { Icon } from '@/components/icon'
import { TABS } from '@/data/nav'
import { isActive } from '@/lib/orders'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'

/** Navegación del celular, al alcance del pulgar: mismas pestañas que arriba en pantalla grande */
export function BottomNav() {
  const view = useUi((s) => s.view)
  const { setView } = useUi.getState()
  const ready = usePos((s) => s.orders.filter((o) => isActive(o) && o.status === 2).length)

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="flex items-stretch">
        {TABS.map(([v, , short, icon]) => {
          const active = view === v
          const isNew = v === 'new'
          return (
            <button
              key={v}
              onClick={() => setView(v)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold',
                active ? 'text-ink' : 'text-muted-foreground',
              )}
            >
              <span
                className={cn(
                  'grid h-8 w-11 place-items-center rounded-full',
                  // "Nuevo" siempre resaltado: es la acción principal del mesero
                  isNew ? 'bg-brick text-cream' : active && 'bg-sand',
                  isNew && active && 'ring-2 ring-brick/30',
                )}
              >
                <Icon name={icon} className="size-[22px]" />
              </span>
              <span className={cn('truncate', isNew && 'text-brick')}>{short}</span>
              {/* Aviso de platos listos para llevar a la mesa */}
              {v === 'board' && ready > 0 && (
                <span className="absolute top-1 right-[calc(50%-24px)] grid h-[18px] min-w-[18px] place-items-center rounded-full bg-olive px-1 text-[10px] font-bold text-white">
                  {ready}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
