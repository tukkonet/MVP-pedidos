import { MENU } from '@/data/menu'
import { autoPayment, usePos } from '@/store/pos'
import type { Customer, ItemInput, OrderType } from '@/types'
import { notify } from './actions'
import { MIN, money } from './format'
import { isActive, occupiedBy, orderTitle, subtotal } from './orders'

/** Un paso de la hora pico: llega un pedido nuevo o uno existente avanza */
export function simStep() {
  const R = Math.random
  const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)]
  const pos = usePos.getState()
  const act = pos.orders.filter(isActive)
  const free = pos.config.tables.filter((t) => !occupiedBy(pos.orders, t))

  if (act.length < 5 || (R() < 0.42 && act.length < 16)) {
    const r = R()
    const type: OrderType = free.length && r < 0.7 ? 'Mesa' : r < 0.85 ? 'Para llevar' : 'Domicilio'
    const n = 1 + Math.floor(R() * 3)
    const used = new Set<number>()
    const items: ItemInput[] = []
    while (items.length < n) {
      const p = pick(MENU)
      if (used.has(p.id)) continue
      used.add(p.id)
      items.push({ pid: p.id, q: 1 + Math.floor(R() * 2) })
    }
    const customer: Customer =
      type === 'Para llevar'
        ? { name: pick(['Valentina', 'Mateo', 'Camila', 'Juan Pablo']), phone: '', address: '' }
        : {
            name: pick(['Laura Restrepo', 'Daniel Ochoa', 'Natalia Cruz']),
            phone: '31' + Math.floor(10000000 + R() * 89999999),
            address: pick(['Cl 50 # 40-12', 'Cra 70 # 1-25', 'Av. 33 # 65-40']),
          }
    const o = pos.createOrder(
      {
        type,
        table: type === 'Mesa' ? pick(free) : null,
        customer,
        waiter: pick(pos.config.waiters),
        items,
        notes: R() < 0.3 ? pick(['Sin sal', 'Bien caliente', 'Para compartir', 'Sin hielo']) : '',
      },
      Date.now() - Math.floor(R() * 3) * MIN,
    )
    notify(`Nueva comanda #${o.id} · ${orderTitle(o)} · impresa en cocina`)
    return
  }

  const o = [...act].sort((a, b) => a.firedAt - b.firedAt)[Math.floor(R() * Math.min(4, act.length))]
  if (o.status === 3) {
    const payment = autoPayment(o, pos.config.tipPct, R)
    pos.pay(o.id, payment)
    notify(`#${o.id} · ${orderTitle(o)} pagó ${money(subtotal(o) + payment.tip)}`)
  } else pos.step(o.id)
}
