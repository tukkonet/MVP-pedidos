import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { todayKey } from '@/lib/format'
import { isActive, paidSoFar, remaining, subtotal } from '@/lib/orders'
import { defaultConfig, seedOrders } from '@/lib/seed'
import type { Config, Customer, ItemInput, Order, OrderItem, OrderType, PayPart, Payment } from '@/types'

export interface NewOrderInput {
  type: OrderType
  table: string | null
  customer: Customer | null
  waiter: string
  items: ItemInput[]
  notes: string
}

interface PosState {
  day: string
  config: Config
  orders: Order[]
  nextId: number

  createOrder: (input: NewOrderInput, at?: number) => Order
  /** Agrega una ronda de productos; devuelve el número de ronda */
  addItems: (id: number, items: ItemInput[], notes: string) => number
  /** Avanza un paso: en preparación → listo → entregado */
  /** Reemplaza los platos de un pedido abierto y lo marca como modificado */
  modifyOrder: (id: number, items: OrderItem[], notes: string) => void
  step: (id: number) => void
  pay: (id: number, payment: Payment) => void
  /** Registra lo que paga una persona; cuando se completa el total, el pedido queda pagado */
  payPart: (id: number, part: Omit<PayPart, 'at'>, split: number) => void
  cancel: (id: number, reason: string) => void
  updateConfig: (patch: Partial<Config>) => void
  addTable: (name: string) => void
  removeTable: (name: string) => void
  resetDemo: () => void
  /** Si cambió el día, arranca con datos nuevos */
  ensureToday: () => void
}

const fresh = (config: Config) => ({ day: todayKey(), config, ...seedOrders(config) })

const patchOrder = (orders: Order[], id: number, f: (o: Order) => Partial<Order>) =>
  orders.map((o) => (o.id === id ? { ...o, ...f(o) } : o))

export const usePos = create<PosState>()(
  persist(
    (set, get) => ({
      ...fresh(defaultConfig()),

      createOrder: (input, at = Date.now()) => {
        const o: Order = {
          id: get().nextId,
          type: input.type,
          table: input.type === 'Mesa' ? input.table : null,
          customer: input.type === 'Mesa' ? null : input.customer,
          waiter: input.waiter,
          items: input.items.map((i): OrderItem => ({ ...i, round: 1 })),
          notes: input.notes.trim(),
          roundNotes: {},
          status: 1,
          cancelled: false,
          cancelReason: '',
          cancelledAt: null,
          createdAt: at,
          firedAt: at,
          readyAt: null,
          deliveredAt: null,
          paidAt: null,
          payment: null,
        }
        set((s) => ({ orders: [...s.orders, o], nextId: s.nextId + 1 }))
        return o
      },

      addItems: (id, items, notes) => {
        const o = get().orders.find((x) => x.id === id)!
        const round = Math.max(...o.items.map((i) => i.round)) + 1
        const now = Date.now()
        set((s) => ({
          orders: patchOrder(s.orders, id, (o) => ({
            items: [...o.items, ...items.map((i) => ({ ...i, round }))],
            roundNotes: notes.trim() ? { ...o.roundNotes, [round]: notes.trim() } : o.roundNotes,
            // Si ya había salido de cocina, vuelve a preparación
            ...(o.status >= 2 ? { status: 1 as const, firedAt: now, readyAt: null, deliveredAt: null } : {}),
          })),
        }))
        return round
      },

      modifyOrder: (id, items, notes) =>
        set((s) => ({
          orders: patchOrder(s.orders, id, () => ({ items, notes: notes.trim(), modified: true, modifiedAt: Date.now() })),
        })),

      step: (id) => {
        const now = Date.now()
        set((s) => ({
          orders: patchOrder(s.orders, id, (o) =>
            o.status === 1 ? { status: 2, readyAt: now } : o.status === 2 ? { status: 3, deliveredAt: now } : {},
          ),
        }))
      },

      pay: (id, payment) =>
        set((s) => ({ orders: patchOrder(s.orders, id, () => ({ status: 4, paidAt: Date.now(), payment })) })),

      payPart: (id, part, split) => {
        const now = Date.now()
        set((s) => ({
          orders: patchOrder(s.orders, id, (o) => {
            // Nunca se abona más de lo que falta
            const amount = Math.min(part.amount, remaining(o))
            const parts = [...(o.payment?.parts ?? []), { ...part, amount, at: now }]
            const done = paidSoFar({ ...o, payment: { split, parts } }) >= subtotal(o)
            return { payment: { split, parts }, ...(done ? { status: 4 as const, paidAt: now } : {}) }
          }),
        }))
      },

      cancel: (id, reason) =>
        set((s) => ({
          orders: patchOrder(s.orders, id, () => ({ cancelled: true, cancelReason: reason, cancelledAt: Date.now() })),
        })),

      updateConfig: (patch) => set((s) => ({ config: { ...s.config, ...patch } })),

      addTable: (name) => set((s) => ({ config: { ...s.config, tables: [...s.config.tables, name] } })),

      removeTable: (name) => set((s) => ({ config: { ...s.config, tables: s.config.tables.filter((t) => t !== name) } })),

      resetDemo: () => set(fresh(get().config)),

      ensureToday: () => {
        if (get().day !== todayKey()) set(fresh(get().config))
      },
    }),
    {
      name: 'pos-restaurante',
      // v3: los pagos se guardan por partes (cuenta dividida); los pedidos guardados antes se descartan
      version: 3,
      migrate: (persisted) => ({ ...(persisted as object), day: '' }),
      partialize: ({ day, config, orders, nextId }) => ({ day, config, orders, nextId }),
      // Los pedidos son del día: si lo guardado es de otro día, se reinicia conservando la configuración
      merge: (persisted, current) => {
        const p = persisted as Partial<PosState> | undefined
        const config = { ...defaultConfig(), ...p?.config }
        if (!p || p.day !== todayKey() || !p.orders) return { ...current, ...fresh(config) }
        return { ...current, ...p, config }
      },
    },
  ),
)

/** Cobro automático usado por la simulación */
export function autoPayment(o: Order, R: () => number): Payment {
  const sub = subtotal(o)
  const methods = ['Efectivo', 'Tarjeta', 'Transferencia'] as const
  const method = methods[Math.floor(R() * 3)]
  const received = method === 'Efectivo' ? Math.ceil(sub / 10000) * 10000 : null
  return { split: 1, parts: [{ method, amount: sub, received, change: received ? received - sub : 0, at: Date.now() }] }
}

export const activeOrders = (orders: Order[]) => orders.filter(isActive)
