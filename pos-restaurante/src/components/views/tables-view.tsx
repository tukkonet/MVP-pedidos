import type { CSSProperties } from 'react'
import { Icon } from '@/components/icon'
import { Empty, QuickButton, Timer } from '@/components/order-bits'
import { Button } from '@/components/ui/button'
import { TONE } from '@/data/menu'
import { notify } from '@/lib/actions'
import { money } from '@/lib/format'
import { isActive, itemCount, occupiedBy, subtotal } from '@/lib/orders'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'
import { useUi, visibleFor } from '@/store/ui'
import type { Order } from '@/types'

const tileState = (o: Order): [string, string] =>
  o.status < 2 ? [TONE.prep, 'En cocina'] : o.status === 2 ? [TONE.ready, 'Listo para servir'] : [TONE.billTable, 'Pide la cuenta']

const floor = 'grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] sm:gap-3.5'
const tileBase = 'flex min-h-[132px] flex-col gap-1 rounded-[4px] px-3.5 py-3 text-left sm:min-h-[158px] sm:gap-1.5 sm:px-4 sm:py-3.5'

export function TablesView() {
  const orders = usePos((s) => s.orders)
  const tables = usePos((s) => s.config.tables)
  const { open, setOnlyMine, setEditTables, startOrder } = useUi.getState()
  const me = useUi((s) => s.me)
  const onlyMine = useUi((s) => s.onlyMine)
  const editing = useUi((s) => s.editTables)

  const shown = (o: Order) => visibleFor(o.waiter, me, onlyMine)
  const others = orders.filter((o) => isActive(o) && o.type !== 'Mesa' && shown(o))
  const busy = tables.filter((t) => occupiedBy(orders, t)).length

  const legend: [string, string | null][] = [
    [`Libres ${tables.length - busy}`, null],
    ['En cocina', TONE.prep],
    ['Listo', TONE.ready],
    ['Pide la cuenta', TONE.billTable],
  ]

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-muted-foreground">
          {legend.map(([label, color]) => (
            <span key={label} className="inline-flex items-center gap-1.5">
              <i
                className="inline-block size-[11px] rounded-[2px]"
                style={color ? { background: color } : { border: '1px dashed #776c5e' }}
              />
              {label}
            </span>
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          {me && (
            <Button variant={onlyMine ? 'olive' : 'paper'} size="touch-sm" aria-pressed={onlyMine} onClick={() => setOnlyMine(!onlyMine)}>
              <Icon name="user" />
              Mis mesas
            </Button>
          )}
          <Button variant={editing ? 'olive' : 'paper'} size="touch-sm" aria-pressed={editing} onClick={() => setEditTables(!editing)}>
            <Icon name={editing ? 'check' : 'settings'} />
            {editing ? 'Listo' : 'Editar mesas'}
          </Button>
        </div>
      </div>

      <div className={floor}>
        {tables.map((t) => {
          const o = occupiedBy(orders, t)
          if (o) return shown(o) ? <Tile key={t} o={o} title={t} /> : <OtherWaiterTile key={t} title={t} waiter={o.waiter} />
          return editing ? (
            <div key={t} className={cn(tileBase, 'border border-dashed border-dash')}>
              <h4 className="text-[22px] font-bold tracking-[-.04em]">{t}</h4>
              <span className="text-xs text-muted-foreground">Mesa libre</span>
              <Button
                variant="danger"
                size="touch-sm"
                className="mt-auto"
                onClick={() => {
                  usePos.getState().removeTable(t)
                  notify(`${t} quitada`)
                }}
              >
                <Icon name="trash" />
                Quitar
              </Button>
            </div>
          ) : (
            <button
              key={t}
              onClick={() => startOrder(t)}
              className={cn(tileBase, 'border border-dashed border-dash text-muted-foreground hover:bg-card hover:text-ink active:bg-card')}
            >
              <h4 className="text-[22px] font-bold tracking-[-.04em]">{t}</h4>
              <span className="text-[10.5px] font-bold tracking-widest uppercase">Libre</span>
              <span className="mt-auto inline-flex items-center gap-1.5 self-start rounded-[4px] bg-ink/5 px-2.5 py-1.5 text-xs font-semibold text-ink">
                <Icon name="plus" className="size-4" />
                Tomar pedido
              </span>
            </button>
          )
        })}

        {/* Agregar una mesa nueva */}
        <button
          onClick={() => open({ kind: 'addTable' })}
          className={cn(
            tileBase,
            'items-center justify-center border-2 border-dashed border-olive/50 text-center font-semibold text-olive hover:border-olive hover:bg-card',
          )}
        >
          <Icon name="plus" className="size-7" />
          Agregar mesa
        </button>
      </div>

      <div className="mt-[26px] mb-3 text-[13px] font-bold tracking-widest text-muted-foreground uppercase">
        Para llevar y domicilios ({others.length})
      </div>
      {others.length ? (
        <div className={floor}>
          {others.map((o) => (
            <Tile key={o.id} o={o} title={o.type + (o.customer ? ' · ' + o.customer.name : '')} />
          ))}
        </div>
      ) : (
        <Empty>No hay pedidos para llevar ni domicilios en curso.</Empty>
      )}
    </>
  )
}

/** Mesa ocupada por otro mesero (con el filtro "Mis mesas") */
function OtherWaiterTile({ title, waiter }: { title: string; waiter: string }) {
  return (
    <div className={cn(tileBase, 'border border-card-line bg-kraft/60 text-muted-foreground')}>
      <h4 className="text-[22px] font-bold tracking-[-.04em]">{title}</h4>
      <span className="text-[10.5px] font-bold tracking-widest uppercase">Ocupada</span>
      <span className="mt-auto text-xs">Atiende {waiter}</span>
    </div>
  )
}

function Tile({ o, title }: { o: Order; title: string }) {
  const open = useUi((s) => s.open)
  const [tone, label] = tileState(o)
  return (
    <div
      role="button"
      tabIndex={0}
      style={{ '--tone': tone } as CSSProperties}
      onClick={() => open({ kind: 'detail', id: o.id })}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          open({ kind: 'detail', id: o.id })
        }
      }}
      className={cn(
        tileBase,
        'cursor-pointer border border-t-[5px] border-card-line border-t-[var(--tone)] bg-card hover:border-ink hover:border-t-[var(--tone)]',
      )}
    >
      <h4 className="text-[22px] leading-tight font-bold tracking-[-.04em] [overflow-wrap:anywhere]">{title}</h4>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[10.5px] font-bold tracking-widest text-[var(--tone)] uppercase">{label}</span>
        {o.status < 2 && <Timer o={o} />}
      </div>
      <span className="text-xs text-muted-foreground">
        #{o.id} · {o.waiter} · {itemCount(o)} prod.
      </span>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-1.5 pt-1">
        <b className="text-[17px] tracking-tight">{money(subtotal(o))}</b>
        <QuickButton o={o} />
      </div>
    </div>
  )
}
