import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { Empty, Timer } from '@/components/order-bits'
import { SearchBox } from '@/components/toolbar'
import { Button } from '@/components/ui/button'
import { payIcon, product, TONE, typeIcon } from '@/data/menu'
import { notify, showTicket } from '@/lib/actions'
import { downloadCierreExcel } from '@/lib/cierre-excel'
import { hhmm, MIN, money, sum } from '@/lib/format'
import {
  extraLabels,
  isActive,
  isPartial,
  itemCount,
  lineTotal,
  matchesQuery,
  mergeItems,
  methodTotals,
  orderTitle,
  paidSoFar,
  payMethods,
  payParts,
  remaining,
  statusLabel,
  subtotal,
} from '@/lib/orders'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'
import type { Order } from '@/types'
import { DaySummary } from './day-summary'

type Tab = 'pending' | 'history' | 'summary'
type HistoryFilter = 'all' | 'open' | 'pending' | 'paid' | 'cancelled'

const isPaid = (o: Order) => o.status === 4 && !o.cancelled
const isPending = (o: Order) => isActive(o) && o.status === 3
/** Registrado por el mesero y aún sin entregar: caja lo ve desde que se crea */
const isOpen = (o: Order) => isActive(o) && o.status < 3

/** Minutos que lleva el cliente esperando para pagar */
const waiting = (o: Order, now: number) => Math.max(0, Math.floor((now - (o.deliveredAt ?? now)) / MIN))

/** Avisa en caja cada vez que un mesero registra un pedido */
function useNewOrderAlert(orders: Order[]) {
  const lastId = orders.reduce((m, o) => Math.max(m, o.id), 0)
  const seen = useRef(lastId)
  useEffect(() => {
    // La simulación ya muestra su propio aviso
    if (lastId > seen.current && !useUi.getState().sim) {
      orders
        .filter((o) => o.id > seen.current)
        .forEach((o) => notify(`Nuevo pedido #${o.id} · ${orderTitle(o)} · ${o.waiter} · ${money(subtotal(o))}`))
    }
    seen.current = lastId
  }, [lastId, orders])
}

export function CashView() {
  const orders = usePos((s) => s.orders)
  useNewOrderAlert(orders)
  const query = useUi((s) => s.query)
  const setQuery = useUi((s) => s.setQuery)
  const [tab, setTab] = useState<Tab>('pending')

  const pending = orders.filter(isPending).sort((a, b) => (a.deliveredAt ?? 0) - (b.deliveredAt ?? 0))
  // Lo último que registraron los meseros, primero
  const inProgress = orders.filter(isOpen).sort((a, b) => b.id - a.id)

  const tabs: [Tab, string, IconName, number | null][] = [
    ['pending', 'Pedidos', 'cash', pending.length + inProgress.length],
    ['history', 'Historial', 'list', orders.length],
    ['summary', 'Resumen del día', 'chart', null],
  ]
  const match = (o: Order) => matchesQuery(o, query)

  async function exportCierre() {
    const { orders, config } = usePos.getState()
    try {
      await downloadCierreExcel(orders, config)
      notify('Cierre de caja descargado en Excel')
    } catch {
      notify('No se pudo generar el Excel del cierre')
    }
  }

  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Sección de caja" className="grid w-full grid-cols-3 gap-1 rounded-[5px] border border-line bg-sand/50 p-1 md:flex md:w-auto">
          {tabs.map(([v, label, icon, n]) => {
            const on = tab === v
            return (
              <button
                key={v}
                role="tab"
                aria-selected={on}
                onClick={() => setTab(v)}
                className={cn(
                  'flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-[3px] px-1 py-1.5 text-center text-[11px] leading-tight font-semibold text-muted-foreground hover:text-ink md:flex-row md:gap-2 md:px-4 md:text-[13px]',
                  on && 'bg-card text-ink shadow-sm',
                )}
              >
                <Icon name={icon} className={cn('size-4 md:size-[17px]', on && 'text-olive')} />
                <span>
                  {label}
                  {n !== null && (
                    <b className={cn('ml-1 font-bold', v === 'pending' && n > 0 && 'text-brick')}>{n}</b>
                  )}
                </span>
              </button>
            )
          })}
        </div>
        {tab === 'summary' ? (
          <Button variant="paper" size="touch" className="w-full md:ml-auto md:w-auto" onClick={exportCierre}>
            <Icon name="download" />
            Descargar cierre de caja (Excel)
          </Button>
        ) : (
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder="Buscar pedido, mesa, cliente o mesero…"
            label="Buscar en caja"
            className="w-full md:ml-auto md:w-auto md:max-w-[340px] md:min-w-[280px] md:flex-1"
          />
        )}
      </div>

      {tab === 'pending' && (
        <PendingList orders={pending.filter(match)} inProgress={inProgress.filter(match)} searching={!!query.trim()} />
      )}
      {tab === 'history' && <History orders={orders.filter(match)} searching={!!query.trim()} />}
      {tab === 'summary' && <DaySummary />}
    </>
  )
}

/* ---------------- Pedidos: por cobrar y en curso ---------------- */

const cardGrid = 'grid gap-3 sm:grid-cols-[repeat(auto-fill,minmax(290px,1fr))] sm:gap-3.5'

function PendingList({ orders, inProgress, searching }: { orders: Order[]; inProgress: Order[]; searching: boolean }) {
  if (!orders.length && !inProgress.length)
    return (
      <Empty>{searching ? 'Sin resultados.' : 'No hay pedidos abiertos. Cuando un mesero registre uno, aparecerá aquí.'}</Empty>
    )
  return (
    <div className="flex flex-col gap-6">
      {orders.length > 0 && (
        <section>
          <SectionBar title="Por cobrar" sub="entregados, esperando pago" orders={orders} tone={TONE.billTable} />
          <div className={cardGrid}>
            {orders.map((o) => (
              <PendingCard key={o.id} o={o} />
            ))}
          </div>
        </section>
      )}
      {inProgress.length > 0 && (
        <section>
          <SectionBar title="En curso" sub="registrados por los meseros, aún sin entregar" orders={inProgress} tone={TONE.prep} />
          <div className={cardGrid}>
            {inProgress.map((o) => (
              <PendingCard key={o.id} o={o} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

/** Encabezado de cada grupo: cuántos pedidos son y cuánto suman */
function SectionBar({ title, sub, orders, tone }: { title: string; sub: string; orders: Order[]; tone: string }) {
  return (
    <div
      style={{ '--tone': tone } as CSSProperties}
      className="mb-3 flex items-baseline justify-between gap-3 rounded-[3px] border border-l-[5px] border-card-line border-l-[var(--tone)] bg-card px-4 py-2.5"
    >
      <h2 className="text-[13px] text-muted-foreground">
        <b className="text-[15px] text-ink">
          {title} ({orders.length})
        </b>
        <span className="max-sm:hidden"> · {sub}</span>
      </h2>
      <b className="text-xl tracking-[-.03em] text-[var(--tone)]">{money(sum(orders, remaining))}</b>
    </div>
  )
}

function PendingCard({ o }: { o: Order }) {
  const now = useUi((s) => s.now)
  const open = useUi((s) => s.open)
  const wait = waiting(o, now)
  const delivered = o.status === 3
  const partial = payParts(o).length > 0
  const stop = (f: () => void) => (e: MouseEvent) => {
    e.stopPropagation()
    f()
  }

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Pedido ${o.id}, ${orderTitle(o)}`}
      style={{ '--tone': delivered ? TONE.billTable : o.status === 2 ? TONE.ready : TONE.prep } as CSSProperties}
      onClick={() => open({ kind: 'detail', id: o.id })}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          open({ kind: 'detail', id: o.id })
        }
      }}
      className="flex cursor-pointer flex-col rounded-[4px] border border-t-[5px] border-card-line border-t-[var(--tone)] bg-card px-4 py-3.5 hover:border-ink hover:border-t-[var(--tone)]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-[20px] leading-tight font-bold tracking-[-.04em] [overflow-wrap:anywhere]">{orderTitle(o)}</h4>
          <span className="text-xs text-muted-foreground">
            #{o.id} · {o.waiter} · {itemCount(o)} prod.
          </span>
        </div>
        <Icon name={typeIcon(o.type)} className="size-[22px] flex-none text-muted-foreground" />
      </div>

      {delivered ? (
        <div
          className={cn(
            'mt-2 inline-flex items-center gap-1 self-start rounded-[2px] px-[7px] py-[3px] text-[11.5px] font-bold',
            wait >= 10 ? 'bg-[#fbeccd] text-warn' : 'bg-sand text-bill',
          )}
        >
          <Icon name="clock" className="size-[13px]" />
          Entregado {hhmm(o.deliveredAt!)} · {wait < 1 ? 'recién' : `espera ${wait} min`}
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--tone)]">
          {statusLabel(o)}
          <Timer o={o} />
        </div>
      )}

      <ul className="mt-3 flex flex-1 flex-col gap-1 border-t border-dashed border-line pt-2.5 text-[13px]">
        {mergeItems(o.items).map((i, k) => {
          const extras = extraLabels(i)
          return (
            <li key={k}>
              <div className="flex items-baseline gap-1.5">
                <b className="w-6 flex-none text-right">{i.q}×</b>
                <span className="leader flex min-w-0 flex-1 items-baseline gap-1.5">
                  <span className="truncate">{product(i.pid).name}</span>
                </span>
                <span className="flex-none">{money(lineTotal(i))}</span>
              </div>
              {extras.length > 0 && <div className="pl-[30px] text-xs font-semibold text-brick">{extras.join(' · ')}</div>}
            </li>
          )
        })}
      </ul>

      <div className="mt-3 flex items-baseline justify-between border-t-2 border-ink pt-2">
        <span className="text-[11px] font-bold tracking-widest text-muted-foreground uppercase">Total</span>
        <b className="text-[22px] tracking-[-.03em]">{money(subtotal(o))}</b>
      </div>
      {/* Cuenta dividida a medio cobrar */}
      {partial && (
        <div className="mt-1.5 rounded-[3px] bg-olive/10 px-2.5 py-1.5 text-[12.5px]">
          <div className="flex justify-between text-olive-dark">
            <span>
              Abonado · {payParts(o).length} de {o.payment!.split} {o.payment!.split === 1 ? 'persona' : 'personas'}
            </span>
            <b>{money(paidSoFar(o))}</b>
          </div>
          <div className="flex justify-between font-bold text-brick">
            <span>Falta</span>
            <span>{money(remaining(o))}</span>
          </div>
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <Button variant="paper" size="touch" onClick={stop(() => showTicket({ doc: 'precuenta', id: o.id }))}>
          <Icon name="list" />
          Pre-cuenta
        </Button>
        {delivered && (
          <Button variant="olive" size="touch" className="flex-1" onClick={stop(() => open({ kind: 'pay', id: o.id }))}>
            <Icon name="cash" />
            {partial ? 'Seguir cobrando' : 'Cobrar'}
          </Button>
        )}
      </div>
    </article>
  )
}

/* ---------------- Tablas (pagados e historial) ---------------- */

interface Col {
  head: string
  num?: boolean
  cell: (o: Order) => ReactNode
  foot?: ReactNode
}

/**
 * En pantalla grande, tabla; en celular, una fila compacta por pedido.
 * Tocar un pedido abre su detalle (desde ahí se reimprime el recibo).
 */
function OrderTable({
  rows,
  cols,
  time,
  mobileRight,
  foot,
}: {
  rows: Order[]
  cols: Col[]
  /** Hora que se muestra en la fila del celular */
  time: (o: Order) => number
  mobileRight: (o: Order) => ReactNode
  foot?: boolean
}) {
  const open = useUi((s) => s.open)
  const detail = (o: Order) => open({ kind: 'detail', id: o.id })
  const th = 'px-3.5 py-3 text-left text-[10.5px] font-bold tracking-widest whitespace-nowrap text-muted-foreground uppercase'

  return (
    <>
      <div className="hidden overflow-x-auto rounded-[3px] border border-card-line bg-card md:block">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b-2 border-ink">
              {cols.map((c) => (
                <th key={c.head} className={cn(th, c.num && 'text-right')}>
                  {c.head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr
                key={o.id}
                tabIndex={0}
                onClick={() => detail(o)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), detail(o))}
                className="cursor-pointer border-b border-line hover:bg-[#f8f1e4]"
              >
                {cols.map((c) => (
                  <td key={c.head} className={cn('px-3.5 py-[11px] whitespace-nowrap', c.num && 'text-right')}>
                    {c.cell(o)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {foot && (
            <tfoot>
              <tr className="border-t-2 border-ink bg-kraft/50">
                {cols.map((c) => (
                  <td key={c.head} className={cn('px-3.5 py-3 font-bold whitespace-nowrap', c.num && 'text-right')}>
                    {c.foot}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <ul className="overflow-hidden rounded-[3px] border border-card-line bg-card md:hidden">
        {rows.map((o) => (
          <li key={o.id} className="border-b border-line last:border-0">
            <button onClick={() => detail(o)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left active:bg-[#f8f1e4]">
              <Icon name={typeIcon(o.type)} className="size-5 flex-none text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <b className="block truncate">{orderTitle(o)}</b>
                <small className="block truncate text-xs text-muted-foreground">
                  #{o.id} · {hhmm(time(o))} · {o.waiter}
                </small>
              </span>
              <span className="flex-none text-right">{mobileRight(o)}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Medio de pago y hora en que se cobró */
const PayMethodCell = ({ o }: { o: Order }) =>
  o.status === 4 && o.payment ? (
    <span className="inline-flex items-center gap-1.5">
      <Icon name={payMethods(o).length === 1 ? payIcon(payMethods(o)[0]) : 'coins'} className="size-4 text-muted-foreground" />
      {payMethods(o).join(' + ')}
      {payParts(o).length > 1 && <span className="text-muted-foreground">({payParts(o).length} personas)</span>} · {hhmm(o.paidAt!)}
    </span>
  ) : (
    <span className="text-muted-foreground">—</span>
  )

/* ---------------- Historial ---------------- */

/** Cuadre por medio de pago (se muestra con el filtro "Pagados") */
function PayMethodTotals({ orders }: { orders: Order[] }) {
  return (
    <div className="mb-3.5 grid grid-cols-3 gap-2.5 sm:gap-3.5">
      {methodTotals(orders).map(({ name: m, icon, value, n }) => {
        return (
          <div key={m} className="flex min-w-0 items-center gap-2.5 rounded-[3px] border border-card-line bg-card px-3 py-2.5 sm:px-4">
            <Icon name={icon} className="size-[22px] flex-none text-olive max-sm:hidden" />
            <div className="min-w-0">
              <small className="block truncate text-[10.5px] font-semibold tracking-widest text-muted-foreground uppercase">{m}</small>
              <b className="block truncate text-[15px] tracking-tight sm:text-lg">{money(value)}</b>
              <span className="text-[11px] text-muted-foreground">
                {n} {n === 1 ? 'pago' : 'pagos'}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function StateBadge({ o }: { o: Order }) {
  const [label, cls] = o.cancelled
    ? ['Cancelado', 'text-late']
    : o.status === 4
      ? ['Pagado', 'border-ok bg-ok text-cream']
      : isPartial(o)
        ? ['Pago parcial', 'text-brick']
        : o.status === 3
          ? ['Por cobrar', 'text-brick']
          : [statusLabel(o), o.status === 2 ? 'text-ok' : 'text-prep']
  return (
    <span className={cn('inline-block rounded-[2px] border-[1.5px] border-current px-1.5 py-[3px] text-[10px] font-bold tracking-[.08em] whitespace-nowrap uppercase', cls)}>
      {label}
    </span>
  )
}

const FILTERS: [HistoryFilter, string, (o: Order) => boolean][] = [
  ['all', 'Todos', () => true],
  ['open', 'En curso', isOpen],
  ['pending', 'Por cobrar', isPending],
  ['paid', 'Pagados', isPaid],
  ['cancelled', 'Cancelados', (o) => o.cancelled],
]

/** Momento que define cada fila: cuándo se pagó, se canceló o se entregó */
const lastAt = (o: Order) => (o.cancelled ? o.cancelledAt : o.status === 4 ? o.paidAt : o.deliveredAt) ?? o.createdAt

function History({ orders, searching }: { orders: Order[]; searching: boolean }) {
  const [filter, setFilter] = useState<HistoryFilter>('all')
  const test = FILTERS.find((f) => f[0] === filter)![2]
  const rows = orders.filter(test).sort((a, b) => b.createdAt - a.createdAt)
  const onlyPaid = filter === 'paid'

  const cols: Col[] = [
    { head: 'Pedido', cell: (o) => <b>#{o.id}</b>, foot: onlyPaid && `${rows.length} ${rows.length === 1 ? 'pago' : 'pagos'}` },
    { head: 'Creado', cell: (o) => hhmm(o.createdAt) },
    { head: 'Mesa / cliente', cell: (o) => orderTitle(o) },
    { head: 'Mesero', cell: (o) => o.waiter },
    { head: 'Productos', num: true, cell: (o) => itemCount(o) },
    { head: 'Estado', cell: (o) => <StateBadge o={o} /> },
    { head: 'Pago', cell: (o) => <PayMethodCell o={o} /> },
    {
      head: 'Total',
      num: true,
      cell: (o) => <b className={cn(o.cancelled && 'text-muted-foreground line-through')}>{money(subtotal(o))}</b>,
      foot: onlyPaid && money(sum(rows, subtotal)),
    },
  ]

  return (
    <>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {FILTERS.map(([v, label, f]) => (
          <button
            key={v}
            aria-pressed={filter === v}
            onClick={() => setFilter(v)}
            className={cn(
              'rounded-[4px] border border-line bg-card px-[11px] py-[7px] text-[12.5px] font-semibold',
              filter === v && 'border-ink bg-ink text-cream',
            )}
          >
            {label} <span className="opacity-70">{orders.filter(f).length}</span>
          </button>
        ))}
      </div>
      {onlyPaid && rows.length > 0 && <PayMethodTotals orders={rows} />}
      {rows.length ? (
        <>
          <OrderTable
            rows={rows}
            cols={cols}
            time={lastAt}
            foot={onlyPaid}
            mobileRight={(o) => (
              <>
                <b className={cn('mb-1 block', o.cancelled && 'text-muted-foreground line-through')}>{money(subtotal(o))}</b>
                <StateBadge o={o} />
              </>
            )}
          />
          {/* Total recaudado en celular (en pantalla grande va en el pie de la tabla) */}
          {onlyPaid && (
            <div className="mt-3 flex items-baseline justify-between rounded-[3px] bg-ink px-4 py-3 text-cream md:hidden">
              <span className="text-[11px] font-bold tracking-widest uppercase">Total recaudado</span>
              <b className="text-xl">{money(sum(rows, subtotal))}</b>
            </div>
          )}
        </>
      ) : (
        <Empty>{searching ? 'Sin resultados.' : 'No hay pedidos en este filtro.'}</Empty>
      )}
    </>
  )
}
