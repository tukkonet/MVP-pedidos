import type { MouseEvent } from 'react'
import { Icon } from '@/components/icon'
import { CATEGORY_ICON } from '@/data/menu'
import { advance } from '@/lib/actions'
import { hhmm } from '@/lib/format'
import { actionLabel, elapsed, extraLabels, QUICK, sla } from '@/lib/orders'
import { cn } from '@/lib/utils'
import { useUi } from '@/store/ui'
import type { ItemInput, Order, Product } from '@/types'

const stamp =
  'inline-flex -rotate-3 items-center whitespace-nowrap rounded-[2px] border-[1.5px] border-current px-[7px] py-[3px] text-[9.5px] font-bold tracking-[.08em] uppercase text-[var(--tone,#4b5a38)]'

/** Tiempo en cocina con semáforo; cuando sale de cocina se vuelve un sello */
export function Timer({ o }: { o: Order }) {
  const now = useUi((s) => s.now)
  if (o.cancelled) return <span className={cn(stamp, 'text-late')}>Cancelado</span>
  if (o.status === 1) {
    const m = elapsed(o, now)
    const s = sla(o, now)
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-[2px] px-[7px] py-[3px] text-[11.5px] font-bold whitespace-nowrap normal-case tracking-normal',
          s === 'ok' && 'bg-[#e6ecdc] text-ok',
          s === 'warn' && 'bg-[#fbeccd] text-warn',
          s === 'late' && 'animate-pulse-soft bg-[#fbe1dc] text-late',
        )}
      >
        <Icon name="clock" className="size-[13px]" />
        {m < 1 ? 'Recién' : `${m} min`}
      </span>
    )
  }
  if (o.status === 2) return <span className={stamp}>Listo · {elapsed(o, now)} min</span>
  if (o.status === 3) return <span className={stamp}>Entregado {hhmm(o.deliveredAt!)}</span>
  return <span className={stamp}>Pagado {hhmm(o.paidAt!)}</span>
}

/** Botón rápido para pasar el pedido a la siguiente etapa */
export function QuickButton({ o }: { o: Order }) {
  if (o.status > 3 || o.cancelled) return null
  const [label, icon] = QUICK[o.status as 1 | 2 | 3]
  return (
    <button
      className="inline-flex min-h-9 items-center gap-1.5 rounded-[3px] bg-[var(--tone,#536240)] px-3 py-1.5 text-xs font-bold text-cream hover:brightness-90"
      title={actionLabel(o)}
      onClick={(e: MouseEvent) => {
        e.stopPropagation()
        advance(o.id)
      }}
    >
      <Icon name={icon} className="size-[15px]" />
      {label}
    </button>
  )
}

export function FoodImage({ p, className }: { p: Product; className?: string }) {
  return p.img ? (
    <img src={p.img} alt="" className={cn('aspect-[4/3] w-full rounded-[3px] bg-sand object-cover', className)} />
  ) : (
    <div className={cn('grid aspect-[4/3] w-full place-items-center rounded-[3px] bg-sand text-[#b39f80]', className)}>
      <Icon name={CATEGORY_ICON[p.category]} className="size-8" />
    </div>
  )
}

/** Modificación de un plato: "+1 Huevo" y "Obs: huevo sin sal" */
export function ItemMods({ item, className }: { item: ItemInput; className?: string }) {
  const extras = extraLabels(item)
  if (!extras.length && !item.note?.trim()) return null
  return (
    <div className={cn('flex flex-col gap-0.5 text-xs leading-snug font-semibold text-brick', className)}>
      {extras.map((l) => (
        <span key={l}>{l}</span>
      ))}
      {item.note?.trim() && <span className="font-medium text-ink/80 italic">Obs: {item.note.trim()}</span>}
    </div>
  )
}

export function Empty({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-[2px] border border-dashed border-card-line px-3 py-7 text-center text-[13px] text-muted-foreground', className)}>
      {children}
    </div>
  )
}
