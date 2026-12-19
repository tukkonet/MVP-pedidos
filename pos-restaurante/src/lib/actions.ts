import { toast } from 'sonner'
import { STATUS_LABEL } from '@/data/menu'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'
import type { TicketSpec } from '@/types'
import { isActive, orderTitle } from './orders'
import { downloadPDF, ticketFileName, ticketRows } from './ticket'

export const notify = (msg: string) => toast(msg)

/**
 * Muestra la vista previa de un ticket.
 * - `kitchen`: es un documento para cocina; si está activado, el PDF se descarga solo.
 * - `stack`: se abre encima de la ventana actual (con botón "Volver").
 */
export function showTicket(spec: Omit<TicketSpec, 'at'>, opts: { kitchen?: boolean; stack?: boolean } = {}) {
  const { config, orders } = usePos.getState()
  const full: TicketSpec = { ...spec, at: Date.now(), auto: !!opts.kitchen && config.autoDownload }
  if (full.auto) downloadPDF(ticketRows(full, orders, config), config.paper, ticketFileName(full))
  const ui = useUi.getState()
  if (opts.stack) ui.push({ kind: 'ticket', spec: full })
  else ui.open({ kind: 'ticket', spec: full })
}

/** Botón principal de cada pedido: listo → entregado → ver cuenta (el cobro lo hace caja) */
export function advance(id: number) {
  const pos = usePos.getState()
  const o = pos.orders.find((x) => x.id === id)
  if (!o || !isActive(o)) return
  const ui = useUi.getState()
  if (o.status === 3) {
    // El mesero no cobra: solo muestra la cuenta al cliente; el pago queda pendiente en caja
    showTicket({ doc: 'precuenta', id }, { stack: true })
    return
  }
  pos.step(id)
  const top = ui.modals.at(-1)
  if (top?.kind === 'detail') ui.back()
  const next = usePos.getState().orders.find((x) => x.id === id)!
  notify(`#${o.id} · ${orderTitle(o)} → ${STATUS_LABEL[next.status]}`)
}
