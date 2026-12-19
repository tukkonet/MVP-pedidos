import arepaHuevo from '@/assets/food/arepa-huevo.webp'
import arepaQueso from '@/assets/food/arepa-queso.webp'
import cafe from '@/assets/food/cafe.webp'
import desayunoTipico from '@/assets/food/desayuno-tipico.webp'
import empanada from '@/assets/food/empanada.webp'
import jugoNatural from '@/assets/food/jugo-natural.webp'
import type { IconName } from '@/components/icon'
import type { Category, Extra, OrderType, PayMethod, Product } from '@/types'

export const MENU: Product[] = [
  { id: 1, name: 'Desayuno típico', price: 15000, category: 'Desayunos', img: desayunoTipico },
  { id: 2, name: 'Calentado paisa', price: 16000, category: 'Desayunos' },
  { id: 3, name: 'Huevos pericos', price: 9000, category: 'Desayunos' },
  { id: 4, name: 'Changua', price: 8500, category: 'Desayunos' },
  { id: 5, name: 'Arepa de huevo', price: 8000, category: 'Arepas', img: arepaHuevo },
  { id: 6, name: 'Arepa con queso', price: 7000, category: 'Arepas', img: arepaQueso },
  { id: 7, name: 'Arepa rellena de pollo', price: 11000, category: 'Arepas' },
  { id: 8, name: 'Arepa de choclo', price: 9000, category: 'Arepas' },
  { id: 9, name: 'Empanada', price: 4000, category: 'Fritos', img: empanada },
  { id: 10, name: 'Papa rellena', price: 4500, category: 'Fritos' },
  { id: 11, name: 'Buñuelo', price: 2500, category: 'Fritos' },
  { id: 12, name: 'Pastel de pollo', price: 5000, category: 'Fritos' },
  { id: 13, name: 'Café', price: 3000, category: 'Bebidas', img: cafe },
  { id: 14, name: 'Café con leche', price: 3500, category: 'Bebidas' },
  { id: 15, name: 'Chocolate santafereño', price: 5000, category: 'Bebidas' },
  { id: 16, name: 'Jugo natural', price: 4000, category: 'Bebidas', img: jugoNatural },
  { id: 17, name: 'Limonada de coco', price: 7000, category: 'Bebidas' },
  { id: 18, name: 'Aguapanela con queso', price: 4500, category: 'Bebidas' },
]

const BY_ID = new Map(MENU.map((p) => [p.id, p]))
export const product = (id: number) => BY_ID.get(id)!

/** Adicionales que cobra la cocina */
export const EXTRAS: Extra[] = [
  { id: 'huevo', name: 'Huevo', price: 2000 },
  { id: 'arepa', name: 'Arepa', price: 2000 },
  { id: 'queso', name: 'Queso', price: 2500 },
  { id: 'chorizo', name: 'Chorizo', price: 4000 },
  { id: 'mantequilla', name: 'Mantequilla', price: 1000 },
  { id: 'pollo', name: 'Pollo', price: 3500 },
  { id: 'suero', name: 'Suero', price: 1500 },
  { id: 'aji', name: 'Ají', price: 0 },
  { id: 'leche', name: 'Leche', price: 1000 },
]
const EXTRA_BY_ID = new Map(EXTRAS.map((e) => [e.id, e]))
export const extra = (id: string) => EXTRA_BY_ID.get(id) ?? { id, name: id, price: 0 }

/** Adicionales que se ofrecen en cada categoría */
export const CATEGORY_EXTRAS: Record<Category, string[]> = {
  Desayunos: ['huevo', 'arepa', 'queso', 'chorizo'],
  Arepas: ['huevo', 'queso', 'pollo', 'mantequilla'],
  Fritos: ['aji', 'suero'],
  Bebidas: ['leche', 'queso'],
}

/** Observaciones frecuentes, para tocar en vez de escribir */
export const QUICK_NOTES: Record<Category, string[]> = {
  Desayunos: ['Huevo sin sal', 'Huevo bien cocido', 'Sin cebolla', 'Sin hogao'],
  Arepas: ['No frita', 'Bien tostada', 'Sin sal', 'Partida en dos'],
  Fritos: ['Bien caliente', 'Sin ají', 'Para llevar aparte'],
  Bebidas: ['Sin azúcar', 'Sin hielo', 'Bien caliente', 'Leche deslactosada'],
}

export const CATEGORIES:('Todos' | Category)[] = ['Todos', 'Desayunos', 'Arepas', 'Fritos', 'Bebidas']
export const CATEGORY_ICON: Record<Category, IconName> = {
  Desayunos: 'cloche',
  Arepas: 'pot',
  Fritos: 'fry',
  Bebidas: 'cup',
}

export const ORDER_TYPES: [OrderType, IconName][] = [
  ['Mesa', 'table'],
  ['Para llevar', 'bag'],
  ['Domicilio', 'moto'],
]
export const typeIcon = (t: OrderType): IconName => (t === 'Mesa' ? 'table' : t === 'Para llevar' ? 'bag' : 'moto')

export const PAY_METHODS: [PayMethod, IconName][] = [
  ['Efectivo', 'cash'],
  ['Tarjeta', 'card'],
  ['Transferencia', 'phone'],
]
export const payIcon = (m: PayMethod): IconName => (m === 'Efectivo' ? 'cash' : m === 'Tarjeta' ? 'card' : 'phone')

/** Mesas con las que arranca un restaurante nuevo (se pueden agregar más) */
export const DEFAULT_TABLES = Array.from({ length: 12 }, (_, i) => `Mesa ${i + 1}`)

/** Minutos para pasar a "demorado" y "atrasado" */
export const SLA = { warn: 10, late: 15 }

export const STATUS_LABEL = ['Pendiente', 'En preparación', 'Listo para servir', 'Pago pendiente en caja', 'Pagado'] as const

export const CANCEL_REASONS = ['El cliente se retiró', 'Error al tomar el pedido', 'Producto agotado', 'Otro']

/** Color de cada etapa (se usa como --tone) */
export const TONE = {
  prep: '#85601b',
  ready: '#4b5a38',
  bill: '#554f45',
  billTable: '#974633',
} as const
