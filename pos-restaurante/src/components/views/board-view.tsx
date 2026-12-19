import { useState, type CSSProperties } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { Empty, ItemMods, QuickButton, Timer } from '@/components/order-bits'
import { product, TONE, typeIcon } from '@/data/menu'
import { money, pad2 } from '@/lib/format'
import { isActive, itemCount, matchesQuery, orderTitle, sla, subtotal } from '@/lib/orders'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'
import { useUi, visibleFor } from '@/store/ui'
import type { Order, OrderStatus } from '@/types'

const COLUMNS: { status: OrderStatus; title: string; short: string; sub: string; icon: IconName; tone: string }[] = [
  { status: 1, title: 'En preparación', short: 'En preparación', sub: 'En proceso de cocina', icon: 'pot', tone: TONE.prep },
  { status: 2, title: 'Listos para servir', short: 'Listos para servir', sub: 'Pendientes de entrega', icon: 'cloche', tone: TONE.ready },
  { status: 3, title: 'Pago pendiente', short: 'Pago pendiente', sub: 'Entregados · se cobran en caja', icon: 'cash', tone: TONE.bill },
]

export function BoardView() {
  const orders = usePos((s) => s.orders)
  const query = useUi((s) => s.query)
  const me = useUi((s) => s.me)
  const onlyMine = useUi((s) => s.onlyMine)
  // En celular se ve una etapa a la vez; por defecto lo que el mesero debe llevar a la mesa
  const [stage, setStage] = useState<OrderStatus>(2)

  const lists = COLUMNS.map((c) =>
    orders
      .filter((o) => isActive(o) && o.status === c.status && matchesQuery(o, query) && visibleFor(o.waiter, me, onlyMine))
      .sort((a, b) => a.firedAt - b.firedAt),
  )

  return (
    <>
      {/* Filtro de etapas, solo en celular */}
      <div role="tablist" aria-label="Etapa" className="mb-3 grid grid-cols-3 gap-1 rounded-[5px] border border-line bg-sand/50 p-1 md:hidden">
        {COLUMNS.map((c, i) => {
          const on = stage === c.status
          return (
            <button
              key={c.status}
              role="tab"
              aria-selected={on}
              onClick={() => setStage(c.status)}
              style={{ '--tone': c.tone } as CSSProperties}
              className={cn(
                'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[3px] px-1 py-1.5 text-center text-[11.5px] leading-tight font-semibold text-muted-foreground',
                on && 'bg-card text-ink shadow-sm',
              )}
            >
              <span className="flex items-center gap-1">
                <Icon name={c.icon} className={cn('size-4', on && 'text-[var(--tone)]')} />
                <b className={cn('text-[15px] font-bold', on && 'text-[var(--tone)]')}>{lists[i].length}</b>
              </span>
              {c.short}
            </button>
          )
        })}
      </div>

      <div className="md:grid md:grid-cols-3">
      {COLUMNS.map((c, i) => {
        const list = lists[i]
        return (
          <section
            key={c.status}
            style={{ '--tone': c.tone } as CSSProperties}
            className={cn(
              'md:block md:min-w-0 md:px-[18px]',
              stage !== c.status && 'hidden',
              i > 0 && 'md:border-l md:border-line',
              i === 0 && 'md:pl-0',
              i === 2 && 'md:pr-0',
            )}
          >
            <div className="hidden items-end gap-2.5 border-b-2 border-ink pb-2.5 md:flex">
              <Icon name={c.icon} className="size-[22px] self-center text-[var(--tone)]" />
              <div>
                <h3 className="mb-0.5 text-[17px] font-bold tracking-tight">{c.title}</h3>
                <small className="text-[11.5px] text-muted-foreground">{c.sub}</small>
              </div>
              <span className="ml-auto text-4xl leading-[.8] font-bold tracking-[-.06em] text-[var(--tone)]">
                {pad2(list.length)}
              </span>
            </div>
            <div className="flex min-h-[300px] flex-col gap-3 pb-1 md:pt-3.5">
              {list.length ? (
                list.map((o) => <OrderCard key={o.id} o={o} />)
              ) : (
                <Empty>{query ? 'Sin resultados.' : 'No hay pedidos en esta etapa.'}</Empty>
              )}
            </div>
          </section>
        )
      })}
      </div>
    </>
  )
}

function OrderCard({ o }: { o: Order }) {
  const now = useUi((s) => s.now)
  const open = useUi((s) => s.open)
  const s = o.status < 2 ? sla(o, now) : 'ok'

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Pedido ${o.id}, ${orderTitle(o)}`}
      onClick={() => open({ kind: 'detail', id: o.id })}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          open({ kind: 'detail', id: o.id })
        }
      }}
      className={cn(
        'relative cursor-pointer rounded-[2px] border border-card-line bg-card px-4 pt-3.5 pb-3 shadow-[0_1px_0_#e4d9c7] transition-colors hover:border-ink',
        s === 'warn' && 'shadow-[inset_4px_0_0_#d9a13b]',
        s === 'late' && 'shadow-[inset_4px_0_0_#b42318]',
      )}
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-[.12em] text-[#8a7c69] uppercase">
        <span className="inline-flex items-center gap-1.5 font-bold text-ink">
          <Icon name={typeIcon(o.type)} className="size-[15px]" />#{o.id}
        </span>
        <Timer o={o} />
      </div>
      <h4 className="mt-2 mb-0.5 text-2xl leading-tight font-bold tracking-[-.04em] [overflow-wrap:anywhere]">{orderTitle(o)}</h4>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon name="user" className="size-3.5" />
        {o.waiter} · {itemCount(o)} productos
      </div>
      <div className="mt-3 mb-2.5 flex flex-col gap-1.5 border-t border-dashed border-dash pt-2.5">
        {o.items.map((i, k) => (
          <div key={k}>
            <div className="flex items-baseline gap-2 text-[13.5px]">
              <span className="leader flex min-w-0 flex-1 items-baseline gap-1.5">
                {product(i.pid).name}
                {i.round > 1 && (
                  <span className="rounded-[2px] border border-current px-1 py-px text-[9px] font-bold tracking-[.08em] whitespace-nowrap text-brick uppercase">
                    Adición
                  </span>
                )}
              </span>
              <span className="font-bold">{i.q}×</span>
            </div>
            <ItemMods item={i} className="mt-0.5 pl-3" />
          </div>
        ))}
      </div>
      {o.notes && <Note>{o.notes}</Note>}
      <div className="flex items-center justify-between gap-2 border-t-[3px] border-double border-ink pt-2.5">
        <b className="text-[17px] font-bold tracking-tight">{money(subtotal(o))}</b>
        <QuickButton o={o} />
      </div>
    </article>
  )
}

export function Note({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('mb-2.5 border-l-[3px] border-gold bg-[#fbf3dc] px-2 py-1.5 text-xs [overflow-wrap:anywhere]', className)}>
      {children}
    </div>
  )
}
