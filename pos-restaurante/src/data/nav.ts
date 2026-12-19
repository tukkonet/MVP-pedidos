import type { IconName } from '@/components/icon'
import type { View } from '@/store/ui'

/** [vista, etiqueta, etiqueta corta para celular, ícono] */
export const TABS: [View, string, string, IconName][] = [
  ['new', 'Nuevo pedido', 'Nuevo', 'plus'],
  ['board', 'Comandas', 'Comandas', 'clipboard'],
  ['tables', 'Mesas', 'Mesas', 'grid'],
]
