import { DEFAULT_TABLES, MENU, product } from '@/data/menu'
import type { Config, Customer, ItemExtra, Order, OrderStatus, OrderType, PayMethod } from '@/types'
import { MIN, rng } from './format'
import { subtotal, tipFor } from './orders'

export const defaultConfig = (): Config => ({
  name: 'Sabor de la Casa',
  nit: '900.000.000-0',
  address: 'Calle 10 # 5-23, Medellín',
  phone: '(604) 444 0000',
  paper: 80,
  autoDownload: true,
  tipPct: 10,
  waiters: ['Carlos', 'Mariana', 'Laura'],
  tables: DEFAULT_TABLES,
})

/** [producto, cantidad, modificación opcional] */
type Line = [number, number, { extras?: ItemExtra[]; note?: string }?]

const cust = (name: string, phone = '', address = ''): Customer => ({ name, phone, address })

/** Pedidos de ejemplo del día: un historial cobrado y varios en curso */
export function seedOrders(config: Config): { orders: Order[]; nextId: number } {
  const now = Date.now()
  const ago = (m: number) => now - m * MIN
  const R = rng(20261216)
  const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)]
  const W = config.waiters
  const w = (i: number, fallback: string) => W[i] ?? fallback

  const mk = (
    id: number,
    type: OrderType,
    where: string | Customer,
    waiter: string,
    items: Line[],
    status: OrderStatus,
    fired: number,
    x: { notes?: string; ready?: number; deliv?: number } = {},
  ): Order => ({
    id,
    type,
    table: type === 'Mesa' ? (where as string) : null,
    customer: type === 'Mesa' ? null : (where as Customer),
    waiter,
    items: items.map(([pid, q, mod]) => ({ pid, q, round: 1, ...mod })),
    notes: x.notes ?? '',
    roundNotes: {},
    status,
    cancelled: false,
    cancelReason: '',
    cancelledAt: null,
    createdAt: ago(fired),
    firedAt: ago(fired),
    readyAt: x.ready != null ? ago(x.ready) : null,
    deliveredAt: x.deliv != null ? ago(x.deliv) : null,
    paidAt: null,
    payment: null,
  })

  const O: Order[] = []

  // Historial cobrado del día
  for (let i = 0; i < 14; i++) {
    const id = 1030 + i
    const fired = 290 - i * 18 - Math.floor(R() * 8)
    const prep = 7 + Math.floor(R() * 12)
    const r = R()
    const type: OrderType = r < 0.74 ? 'Mesa' : r < 0.88 ? 'Para llevar' : 'Domicilio'
    const where =
      type === 'Mesa'
        ? pick(config.tables.length ? config.tables : DEFAULT_TABLES)
        : type === 'Para llevar'
          ? cust(pick(['Andrea', 'Felipe', 'Diana', 'Julián']))
          : cust(
              pick(['Paola Gómez', 'Ricardo Mejía']),
              '310 555 ' + (1000 + Math.floor(R() * 8999)),
              pick(['Cl 33 # 70-12', 'Cra 80 # 45-31', 'Tv 39 # 72-05']),
            )
    const n = 1 + Math.floor(R() * 3)
    const used = new Set<number>()
    const items: Line[] = []
    while (items.length < n) {
      const p = 1 + Math.floor(R() * MENU.length)
      if (used.has(p)) continue
      used.add(p)
      items.push([p, 1 + Math.floor(R() * (product(p).category === 'Fritos' ? 3 : 2))])
    }
    if (!items.some(([p]) => product(p).category === 'Bebidas')) items.push([pick([13, 14, 16, 17]), 1 + Math.floor(R() * 2)])

    const o = mk(id, type, where, pick(W), items, 4, fired, { ready: fired - prep, deliv: fired - prep - 2 })
    if (i === 8) {
      Object.assign(o, {
        status: 1,
        readyAt: null,
        deliveredAt: null,
        cancelled: true,
        cancelReason: 'El cliente se retiró',
        cancelledAt: ago(fired - 3),
      })
      O.push(o)
      continue
    }
    const sub = subtotal(o)
    const pct = type === 'Mesa' && R() < 0.7 ? config.tipPct : 0
    const tip = tipFor(sub, pct)
    const m = R()
    const method: PayMethod = m < 0.45 ? 'Efectivo' : m < 0.8 ? 'Tarjeta' : 'Transferencia'
    const received = method === 'Efectivo' ? Math.ceil((sub + tip) / 10000) * 10000 : null
    o.paidAt = Math.min(now - 4 * MIN, ago(fired - prep - 22 - Math.floor(R() * 20)))
    o.payment = { method, tip, tipPct: pct, received, change: received ? received - sub - tip : 0, split: 1 }
    O.push(o)
  }

  // Pedidos en curso
  O.push(mk(1044, 'Mesa', 'Mesa 4', w(1, 'Mariana'), [[3, 2], [14, 2]], 3, 42, { ready: 31, deliv: 29 }))
  O.push(mk(1045, 'Mesa', 'Mesa 8', w(0, 'Carlos'), [[5, 2], [13, 2], [11, 2]], 3, 35, { ready: 22, deliv: 20 }))
  O.push(mk(1046, 'Mesa', 'Mesa 3', w(2, 'Laura'), [[6, 2], [13, 2]], 2, 16, { ready: 3 }))
  O.push(mk(1047, 'Mesa', 'Mesa 6', w(0, 'Carlos'), [[1, 2], [16, 2]], 2, 14, { ready: 1 }))
  O.push(mk(1049, 'Mesa', 'Mesa 1', w(2, 'Laura'), [[2, 1], [15, 1]], 1, 12))
  O.push(mk(1050, 'Domicilio', cust('Sofía Ramírez', '300 123 4567', 'Cra 45 # 23-10, apto 302'), w(1, 'Mariana'), [[7, 2], [17, 2]], 1, 17, { notes: 'Llamar al llegar a portería' }))
  O.push(mk(1052, 'Mesa', 'Mesa 2', w(0, 'Carlos'), [[5, 1, { note: 'No frita' }], [13, 1]], 1, 2))
  O.push(
    mk(1053, 'Mesa', 'Mesa 5', w(1, 'Mariana'), [[1, 1, { extras: [{ id: 'huevo', q: 1 }], note: 'Huevo sin sal' }], [16, 1]], 1, 4, {
      notes: 'Sin cebolla en el hogao',
    }),
  )
  O.push(mk(1054, 'Para llevar', cust('Andrés'), w(0, 'Carlos'), [[9, 3], [14, 1]], 1, 6, { notes: 'Empacar por separado' }))

  return { orders: O, nextId: 1055 }
}
