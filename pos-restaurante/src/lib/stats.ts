import { ORDER_TYPES, PAY_METHODS, product, SLA } from '@/data/menu'
import type { Config, Order } from '@/types'
import { MIN, sum } from './format'
import { isActive, subtotal } from './orders'


export function dayStats(orders: Order[], config: Config) {
  const paid = orders.filter((o) => o.status === 4 && !o.cancelled)
  const sales = sum(paid, subtotal)
  const tipOf = (o: Order) => o.payment?.tip ?? 0
  const tips = sum(paid, tipOf)

  const preps = orders.filter((o) => o.readyAt && !o.cancelled).map((o) => (o.readyAt! - o.firedAt) / MIN)
  const avgPrep = preps.length ? sum(preps, (x) => x) / preps.length : 0
  const onTime = preps.length ? preps.filter((x) => x < SLA.late).length / preps.length : 1

  const byHour = new Map<number, number>()
  paid.forEach((o) => {
    const h = new Date(o.paidAt!).getHours()
    byHour.set(h, (byHour.get(h) ?? 0) + subtotal(o))
  })
  const nowH = new Date().getHours()
  const h0 = Math.min(nowH, ...byHour.keys())
  const hours: [number, number][] = []
  for (let h = h0; h <= nowH; h++) hours.push([h, byHour.get(h) ?? 0])

  const pq = new Map<number, number>()
  paid.forEach((o) => o.items.forEach((i) => pq.set(i.pid, (pq.get(i.pid) ?? 0) + i.q)))
  const top = [...pq]
    .map(([pid, q]) => ({ name: product(pid).name, q, value: q * product(pid).price }))
    .sort((a, b) => b.q - a.q || b.value - a.value)
    .slice(0, 5)

  const names = [...new Set([...config.waiters, ...paid.map((o) => o.waiter)])]
  const waiters = names
    .map((w) => {
      const os = paid.filter((o) => o.waiter === w)
      return { name: w, value: sum(os, subtotal), n: os.length, tips: sum(os, tipOf) }
    })
    .sort((a, b) => b.value - a.value)

  const methods = PAY_METHODS.map(([m]) => {
    const os = paid.filter((o) => o.payment?.method === m)
    return { name: m, value: sum(os, (o) => subtotal(o) + tipOf(o)), n: os.length }
  })
  const types = ORDER_TYPES.map(([t]) => {
    const os = paid.filter((o) => o.type === t)
    return { name: t, value: sum(os, subtotal), n: os.length }
  })

  const open = orders.filter(isActive)
  return {
    paid,
    sales,
    tips,
    n: paid.length,
    avg: paid.length ? sales / paid.length : 0,
    avgPrep,
    onTime,
    hours,
    top,
    waiters,
    methods,
    types,
    cancelled: orders.filter((o) => o.cancelled).length,
    open: open.length,
    openValue: sum(open, subtotal),
  }
}

export type DayStats = ReturnType<typeof dayStats>
