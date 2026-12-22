import { extra, PAY_METHODS, product, SLA, STATUS_LABEL } from '@/data/menu'
import type { IconName } from '@/components/icon'
import type { CardInfo, ItemInput, Order, OrderItem, PayMethod } from '@/types'
import { MIN, sum } from './format'

export const isActive = (o: Order) => !o.cancelled && o.status < 4
/** Precio de una unidad con sus adicionales */
export const unitPrice = (i: ItemInput) =>
  product(i.pid).price + sum(i.extras ?? [], (e) => extra(e.id).price * e.q)
export const lineTotal = (i: ItemInput) => unitPrice(i) * i.q
export const subtotal = (o: { items: ItemInput[] }) => sum(o.items, lineTotal)

/** "+1 Huevo", "+2 Queso"… */
export const extraLabels = (i: ItemInput) => (i.extras ?? []).filter((e) => e.q > 0).map((e) => `+${e.q} ${extra(e.id).name}`)
export const isModified = (i: ItemInput) => !!(i.note?.trim() || (i.extras ?? []).some((e) => e.q > 0))
/* ---------- Pagos (una cuenta o dividida entre varias personas) ---------- */

export const payParts = (o: Order) => o.payment?.parts ?? []
/** Lo que ya se abonó al pedido */
export const paidSoFar = (o: Order) => sum(payParts(o), (p) => p.amount)
/** Lo que falta por cobrar */
export const remaining = (o: Order) => Math.max(0, subtotal(o) - paidSoFar(o))
/** Entregado y con parte de la cuenta ya pagada */
export const isPartial = (o: Order) => !o.cancelled && o.status === 3 && payParts(o).length > 0
/** "Visa **** 4242 · 3 cuotas" */
export const cardLabel = (c: CardInfo) => `${c.brand} **** ${c.last4}${c.installments > 1 ? ` · ${c.installments} cuotas` : ''}`
/** Medios usados: "Efectivo", "Efectivo + Tarjeta"… */
export const payMethods = (o: Order): PayMethod[] => [...new Set(payParts(o).map((p) => p.method))]
/**
 * Cuota de la siguiente persona: partes iguales de lo que falta, redondeadas a $100;
 * la última paga el resto exacto para que todo sume el total.
 */
export const nextShare = (rest: number, people: number) =>
  people <= 1 ? rest : Math.min(rest, Math.ceil(rest / people / 100) * 100)
/** Total y número de pagos por medio de pago (cuenta cada persona por separado) */
export const methodTotals = (orders: Order[]) =>
  PAY_METHODS.map(([name, icon]) => {
    const ps = orders.flatMap(payParts).filter((p) => p.method === name)
    return { name, icon, value: sum(ps, (p) => p.amount), n: ps.length }
  })

export const itemCount = (o: { items: OrderItem[] }) => sum(o.items, (i) => i.q)

export const orderTitle = (o: Order) =>
  o.type === 'Mesa' ? o.table! : o.type + (o.customer?.name ? ' · ' + o.customer.name : '')

/** Minutos desde que la comanda llegó a cocina (se congela cuando queda lista) */
export const elapsed = (o: Order, now: number) =>
  Math.max(0, Math.floor(((o.status >= 2 && o.readyAt ? o.readyAt : now) - o.firedAt) / MIN))

export type Sla = 'ok' | 'warn' | 'late'
export const sla = (o: Order, now: number): Sla => {
  const m = elapsed(o, now)
  return m >= SLA.late ? 'late' : m >= SLA.warn ? 'warn' : 'ok'
}


export const statusLabel = (o: Order) => (o.cancelled ? 'Cancelado' : STATUS_LABEL[o.status])

export const occupiedBy = (orders: Order[], table: string) =>
  orders.find((o) => isActive(o) && o.type === 'Mesa' && o.table === table)

/** Botón rápido de cada etapa: etiqueta corta + ícono */
export const QUICK: Record<1 | 2 | 3, [string, IconName]> = {
  1: ['Listo', 'check'],
  2: ['Entregar', 'cloche'],
  3: ['Ver cuenta', 'list'],
}

export const actionLabel = (o: Order) =>
  o.status === 1
    ? 'Marcar como listo'
    : o.status === 2
      ? o.type === 'Mesa'
        ? 'Servido en mesa'
        : o.type === 'Domicilio'
          ? 'Despachar domicilio'
          : 'Entregar al cliente'
      : 'Ver cuenta'

export const searchText = (o: Order) =>
  `${o.id} ${orderTitle(o)} ${o.waiter} ${o.customer?.phone ?? ''} ${o.items.map((i) => product(i.pid).name).join(' ')}`.toLowerCase()

export const matchesQuery = (o: Order, query: string) => {
  const q = query.trim().toLowerCase()
  return !q || searchText(o).includes(q)
}

/** Une las líneas repetidas de un mismo plato con la misma modificación (para tickets) */
export const mergeItems = (items: OrderItem[]): ItemInput[] => {
  const m = new Map<string, ItemInput>()
  items.forEach((i) => {
    const key = JSON.stringify([i.pid, extraLabels(i), i.note?.trim() ?? ''])
    const prev = m.get(key)
    if (prev) prev.q += i.q
    else m.set(key, { pid: i.pid, q: i.q, extras: i.extras, note: i.note })
  })
  return [...m.values()]
}
