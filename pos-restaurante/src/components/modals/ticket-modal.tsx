import { Icon } from '@/components/icon'
import { Button } from '@/components/ui/button'
import { dmy } from '@/lib/format'
import { orderTitle } from '@/lib/orders'
import { downloadPDF, openPDF, printTicket, ticketFileName, ticketRows } from '@/lib/ticket'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'
import type { TicketDoc, TicketSpec } from '@/types'
import { Actions, FieldLabel, ModalHead, Segmented } from './modal-parts'

const TITLE: Record<TicketDoc, string> = {
  comanda: 'Comanda enviada a cocina',
  adicion: 'Adición enviada a cocina',
  modificacion: 'Pedido modificado',
  anulacion: 'Anulación enviada a cocina',
  recibo: 'Recibo de pago',
  precuenta: 'Pre-cuenta',
  cierre: 'Cierre de caja',
}

const DESC: Record<TicketDoc, string> = {
  comanda: 'Así sale impresa en la comandera de cocina. Incluye mesa, mesero, hora y observaciones.',
  adicion: 'Solo se imprimen los productos nuevos, marcados como adición del mismo pedido.',
  modificacion: 'Cocina recibe el pedido completo con los cambios, marcado como PEDIDO MODIFICADO para reemplazar la comanda anterior.',
  anulacion: 'Cocina recibe la orden de no preparar el pedido, con el motivo.',
  recibo: 'Comprobante para el cliente con el detalle del pago.',
  precuenta: 'Cuenta para revisar en la mesa antes de pagar. La propina aparece como sugerida.',
  cierre: 'Resumen del día para el cierre de caja.',
}

export function TicketModal({ spec, canGoBack }: { spec: TicketSpec; canGoBack: boolean }) {
  const orders = usePos((s) => s.orders)
  const config = usePos((s) => s.config)
  const updateConfig = usePos((s) => s.updateConfig)
  const back = useUi((s) => s.back)

  const rows = ticketRows(spec, orders, config)
  const o = spec.id != null ? orders.find((x) => x.id === spec.id) : undefined
  const file = ticketFileName(spec)
  const what = spec.doc === 'cierre' ? 'cierre' : spec.doc === 'recibo' || spec.doc === 'precuenta' ? 'cuenta' : 'comanda'

  return (
    <>
      <ModalHead icon="printer" title={TITLE[spec.doc]} sub={o ? `${orderTitle(o)} · Pedido #${o.id}` : dmy(spec.at)} />
      <div className="grid items-start gap-[26px] md:grid-cols-[auto_1fr]">
        {/* Vista del papel térmico */}
        <div className="flex max-h-[60vh] items-start justify-center overflow-auto rounded-[4px] border border-line bg-white p-1 md:max-h-[72vh] md:p-1.5">
          <div className="w-max flex-none bg-white px-3.5 pt-4 pb-[18px] font-mono text-[11px] text-[#151515] sm:text-xs">
            {rows.map((r, i) => (
              <div
                key={i}
                className={cn(
                  'min-h-[1.25em] leading-[1.25] whitespace-pre',
                  r.size === 2 && 'min-h-[1.15em] text-[2em] leading-[1.15]',
                  r.bold && 'font-bold',
                )}
              >
                {r.text}
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-1.5 text-xl font-bold tracking-[-.03em]">Vista del ticket · {config.paper} mm</h3>
          <p className="mb-3 text-[13px] leading-relaxed text-muted-foreground">{DESC[spec.doc]}</p>
          <div className="my-3 flex items-center gap-2.5 rounded-[4px] border border-line bg-card px-3 py-2.5 text-[13px]">
            <Icon name="download" className="text-brick" />
            <div className="min-w-0">
              <b className="break-all">{file}</b>
              <br />
              <small>{spec.auto ? 'Generado y descargado automáticamente' : 'PDF listo para imprimir o descargar'}</small>
            </div>
          </div>
          <FieldLabel>Ancho del papel</FieldLabel>
          <Segmented
            cols={2}
            value={config.paper}
            onChange={(p) => updateConfig({ paper: p })}
            options={[80, 58].map((p) => ({ value: p as 58 | 80, label: `${p} mm` }))}
          />
          <div className="mt-3.5 grid gap-2">
            <Button variant="olive" size="touch" autoFocus onClick={() => printTicket(rows, config.paper)}>
              <Icon name="printer" />
              Imprimir {what}
            </Button>
            <Button variant="paper" size="touch" onClick={() => downloadPDF(rows, config.paper, file)}>
              <Icon name="download" />
              Descargar PDF
            </Button>
            <Button variant="paper" size="touch" onClick={() => openPDF(rows, config.paper, file)}>
              <Icon name="open" />
              Abrir PDF en otra pestaña
            </Button>
          </div>
          <p className="mt-2 text-xs leading-normal text-muted-foreground">
            En la impresora térmica, elige papel de {config.paper} mm y márgenes «Ninguno». Para imprimir sin ver el
            diálogo, el navegador puede abrirse en modo quiosco con impresión directa.
          </p>
          <Actions>
            <Button variant="paper" size="touch" onClick={back}>
              {canGoBack ? 'Volver' : 'Listo'}
            </Button>
          </Actions>
        </div>
      </div>
    </>
  )
}
