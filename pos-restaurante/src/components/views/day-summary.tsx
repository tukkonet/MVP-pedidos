import { useState, type ReactNode } from 'react'
import { Empty } from '@/components/order-bits'
import { SLA } from '@/data/menu'
import { hourLabel, money } from '@/lib/format'
import { dayStats } from '@/lib/stats'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'

export const panel = 'min-w-0 rounded-[3px] border border-card-line bg-card px-4 py-4 sm:px-[18px]'

/** Tooltip que sigue al cursor (uno por gráfica) */
function useTip() {
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null)
  const bind = (text: string) => ({
    onMouseMove: (e: React.MouseEvent) => setTip({ text, x: e.clientX, y: e.clientY }),
    onMouseLeave: () => setTip(null),
  })
  const el = tip && (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 rounded-[3px] bg-ink px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-cream"
      style={{ left: tip.x + 12, top: tip.y + 14 }}
    >
      {tip.text}
    </div>
  )
  return [el, bind] as const
}

function Panel({ title, sub, children, className }: { title: string; sub: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn(panel, className)}>
      <h3 className="mb-0.5 text-[15px] font-bold tracking-[-.02em]">{title}</h3>
      <div className="mb-4 text-xs text-muted-foreground">{sub}</div>
      {children}
    </section>
  )
}

export function Kpi({ label, value, sub, className }: { label: string; value: string; sub: ReactNode; className?: string }) {
  return (
    <div className={cn(panel, className)}>
      <small className="block text-[10.5px] font-semibold tracking-widest text-muted-foreground uppercase">{label}</small>
      <b className="mt-2 mb-1 block text-2xl font-bold tracking-[-.04em] md:text-[30px]">{value}</b>
      <span className="text-xs text-muted-foreground">{sub}</span>
    </div>
  )
}

type Bar = { name: string; value: number; tip: string }

/** Barras horizontales: nombre · barra · valor (valor siempre visible) */
function HBars({ rows, fmt }: { rows: Bar[]; fmt: (v: number) => string }) {
  const [tipEl, bind] = useTip()
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (!rows.some((r) => r.value)) return <Empty>Aún no hay datos.</Empty>
  return (
    <div className="flex flex-col gap-[11px]">
      {rows.map((r) => (
        <div key={r.name} {...bind(r.tip)} className="group grid grid-cols-[minmax(80px,40%)_1fr_auto] items-center gap-2.5 text-[12.5px]">
          <span className="truncate">{r.name}</span>
          <div className="h-3">
            <i
              className="block h-full min-w-[2px] rounded-r-[4px] bg-olive group-hover:bg-olive-dark"
              style={{ width: `${Math.max(1, (r.value / max) * 100)}%` }}
            />
          </div>
          <b className="text-right font-bold">{fmt(r.value)}</b>
        </div>
      ))}
      {tipEl}
    </div>
  )
}

/** "$111.000" → "$111k" para las barras angostas del celular */
const compactMoney = (v: number) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : money(v))

/** Ventas por hora: barras verticales con el valor de cada hora encima; la más fuerte resaltada */
function HourBars({ hours }: { hours: [number, number][] }) {
  const [tipEl, bind] = useTip()
  const max = Math.max(1, ...hours.map((h) => h[1]))
  const peak = hours.reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0])
  if (!hours.some((h) => h[1])) return <Empty>Aún no hay ventas cobradas.</Empty>
  return (
    <>
      <div className="flex h-[190px] items-end gap-0.5 border-b border-ink pt-[22px]">
        {hours.map(([h, v]) => (
          <div key={h} {...bind(`${hourLabel(h)} · ${money(v)}`)} className="group flex h-full flex-1 flex-col items-center justify-end">
            {v > 0 && (
              <em
                className={cn(
                  'mb-1 text-[10px] whitespace-nowrap not-italic sm:text-[11px]',
                  h === peak[0] ? 'font-bold text-ink' : 'font-semibold text-muted-foreground',
                )}
              >
                <span className="max-sm:hidden">{money(v)}</span>
                <span className="sm:hidden">{compactMoney(v)}</span>
              </em>
            )}
            <i
              className="block w-[72%] max-w-[52px] rounded-t-[4px] bg-olive group-hover:bg-olive-dark"
              style={{ height: v ? `${Math.max(2, (v / max) * 100)}%` : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-0.5">
        {hours.map(([h], i) => (
          <span
            key={h}
            // En celular se muestra una hora sí y otra no para que no se encimen
            className={cn('flex-1 pt-1.5 text-center text-[10px] text-muted-foreground sm:text-[11px]', i % 2 === 1 && 'max-sm:invisible')}
          >
            {hourLabel(h)}
          </span>
        ))}
      </div>
      {tipEl}
    </>
  )
}

export function DaySummary() {
  const orders = usePos((s) => s.orders)
  const config = usePos((s) => s.config)
  const d = dayStats(orders, config)
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

  return (
    <>
      <div className="mb-3.5 grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <Kpi label="Ventas cobradas" value={money(d.sales)} sub={`${money(d.openValue)} aún sin cobrar`} />
        <Kpi label="Pedidos cobrados" value={String(d.n)} sub={`${d.open} ${d.open === 1 ? 'pedido abierto' : 'pedidos abiertos'}`} />
        <Kpi label="Ticket promedio" value={money(d.avg)} sub={`${plural(d.cancelled, 'pedido')} ${d.cancelled === 1 ? 'cancelado' : 'cancelados'}`} />
        <Kpi
          label="Tiempo de preparación"
          value={`${d.avgPrep.toFixed(1).replace('.', ',')} min`}
          sub={`${Math.round(d.onTime * 100)}% salió en menos de ${SLA.late} min`}
        />
      </div>

      <div className="grid gap-3.5 lg:grid-cols-[2fr_1fr]">
        <Panel title="Ventas por hora" sub="Ventas cobradas">
          <HourBars hours={d.hours} />
        </Panel>
        <Panel title="Productos más vendidos" sub="Unidades cobradas hoy">
          <HBars
            rows={d.top.map((t) => ({ name: t.name, value: t.q, tip: `${t.name} · ${t.q} unidades · ${money(t.value)}` }))}
            fmt={(v) => `${v} u.`}
          />
        </Panel>
      </div>

      <div className="mt-3.5 grid gap-3.5 lg:grid-cols-3">
        <Panel title="Ventas por mesero" sub="Total cobrado">
          <HBars
            rows={d.waiters.map((w) => ({ name: w.name, value: w.value, tip: `${w.name} · ${plural(w.n, 'pedido')}` }))}
            fmt={money}
          />
        </Panel>
        <Panel title="Medios de pago" sub="Total recaudado">
          <HBars rows={d.methods.map((m) => ({ name: m.name, value: m.value, tip: `${m.name} · ${plural(m.n, 'pago')}` }))} fmt={money} />
        </Panel>
        <Panel title="Por tipo de pedido" sub="Total cobrado">
          <HBars rows={d.types.map((t) => ({ name: t.name, value: t.value, tip: `${t.name} · ${plural(t.n, 'pedido')}` }))} fmt={money} />
        </Panel>
      </div>
    </>
  )
}
