export type OrderType = 'Mesa' | 'Para llevar' | 'Domicilio'
export type PayMethod = 'Efectivo' | 'Tarjeta' | 'Transferencia'

/** 1 en preparación · 2 listo · 3 entregado (por cobrar) · 4 pagado */
export type OrderStatus = 1 | 2 | 3 | 4

export interface Product {
  id: number
  name: string
  price: number
  category: Category
  img?: string
}

export type Category = 'Desayunos' | 'Arepas' | 'Fritos' | 'Bebidas'

/** Adicional que se le puede sumar a un plato (ej. "Huevo" por $2.000) */
export interface Extra {
  id: string
  name: string
  price: number
}

export interface ItemExtra {
  id: string
  q: number
}

export interface OrderItem {
  pid: number
  q: number
  /** 1 = pedido original; 2+ = adiciones */
  round: number
  /** Modificación del plato: adicionales (+1 huevo) */
  extras?: ItemExtra[]
  /** Modificación del plato: observación para cocina (huevo sin sal) */
  note?: string
}

export type ItemInput = Omit<OrderItem, 'round'>

export interface Customer {
  name: string
  phone: string
  address: string
}

export interface Payment {
  method: PayMethod
  tip: number
  tipPct: number | null
  received: number | null
  change: number
  split: number
}

export interface Order {
  id: number
  type: OrderType
  table: string | null
  customer: Customer | null
  waiter: string
  items: OrderItem[]
  notes: string
  roundNotes: Record<number, string>
  status: OrderStatus
  cancelled: boolean
  cancelReason: string
  cancelledAt: number | null
  createdAt: number
  firedAt: number
  readyAt: number | null
  deliveredAt: number | null
  paidAt: number | null
  payment: Payment | null
  /** Se cambiaron los platos después de enviarlo a cocina */
  modified?: boolean
  modifiedAt?: number | null
}

export interface Config {
  name: string
  nit: string
  address: string
  phone: string
  paper: 58 | 80
  autoDownload: boolean
  tipPct: number
  waiters: string[]
  /** Mesas del local, en el orden en que se muestran */
  tables: string[]
}

export type TicketDoc = 'comanda' | 'adicion' | 'modificacion' | 'anulacion' | 'recibo' | 'precuenta' | 'cierre'

export interface TicketSpec {
  doc: TicketDoc
  id?: number
  round?: number
  reprint?: boolean
  /** propina elegida en la ventana de cobro (para la pre-cuenta) */
  tipAmount?: number
  tipPct?: number | null
  at: number
  auto?: boolean
}
