import { useLocation } from 'react-router-dom'
import { Icon } from '@/components/icon'
import { FoodImage, ItemMods, Timer } from '@/components/order-bits'
import { Button, buttonVariants } from '@/components/ui/button'
import { Note } from '@/components/views/board-view'
import { payIcon, product, typeIcon } from '@/data/menu'
import { advance, showTicket } from '@/lib/actions'
import { hhmm, money } from '@/lib/format'
import { actionLabel, cardLabel, isPartial, itemCount, lineTotal, orderTitle, payParts, QUICK, remaining, statusLabel, subtotal, unitPrice } from '@/lib/orders'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'
import type { Order, TicketDoc } from '@/types'
import { Actions, FieldLabel, InfoBox, ModalHead, TotalBar } from './modal-parts'

const pillColor = (o: Order) =>
  o.cancelled ? 'text-late' : o.status === 1 ? 'text-prep' : o.status === 3 ? 'text-bill' : 'text-ok'

export function DetailModal({ id }: { id: number }) {
  const o = usePos((s) => s.orders.find((x) => x.id === id))
  const config = usePos((s) => s.config)
  const { push, back, open } = useUi.getState()
  // Abierto desde Caja: el pedido entregado se cobra aquí mismo
  const atCash = useLocation().pathname === '/caja'
  if (!o) return null
  const charge = atCash && o.status === 3 && !o.cancelled

  const closed = o.status === 4 || o.cancelled
  const rounds = [...new Set(o.items.map((i) => i.round))]
  const reprint = (doc: TicketDoc) => showTicket({ doc, id: o.id, reprint: doc !== 'precuenta' }, { stack: true })
  const phoneDigits = o.customer?.phone.replace(/\D/g, '') ?? ''
  const whatsapp = `https://wa.me/57${phoneDigits}?text=${encodeURIComponent(
    `Hola ${o.customer?.name}, tu pedido #${o.id} de ${config.name} ya va en camino. ¡Gracias por tu compra!`,
  )}`

  return (
    <>
      <ModalHead
        icon={typeIcon(o.type)}
        title={orderTitle(o)}
        sub={`Pedido #${o.id} · ${o.waiter} · creado a las ${hhmm(o.createdAt)}`}
      />
      <div className="mb-1 flex items-center justify-between gap-2.5 border-y border-line py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
        <span className={cn('rounded-[2px] border-[1.5px] border-current px-2 py-1 text-[10px] font-bold tracking-widest uppercase', pillColor(o))}>
          {statusLabel(o)}
        </span>
        {o.modified && (
          <span className="inline-flex items-center gap-1 rounded-[2px] bg-gold/15 px-2 py-1 text-[10px] font-bold tracking-widest text-brick uppercase">
            <Icon name="edit" className="size-3.5" />
            Modificado{o.modifiedAt ? ` ${hhmm(o.modifiedAt)}` : ''}
          </span>
        )}
        </div>
        <Timer o={o} />
      </div>

      {o.customer && (
        <InfoBox>
          <div>
            <Icon name="user" />
            <b>{o.customer.name}</b>
            {o.customer.phone && (
              <span className="ml-auto inline-flex items-center gap-1">
                <Icon name="phone" /> {o.customer.phone}
              </span>
            )}
          </div>
          {o.customer.address && (
            <div>
              <Icon name="pin" />
              {o.customer.address}
            </div>
          )}
          {o.type === 'Domicilio' && phoneDigits && !closed && (
            <div>
              <a className={buttonVariants({ variant: 'paper', size: 'touch-sm' })} target="_blank" rel="noopener" href={whatsapp}>
                <Icon name="phone" />
                Avisar por WhatsApp
              </a>
            </div>
          )}
        </InfoBox>
      )}

      {o.cancelled && (
        <InfoBox warn>
          <div>
            <Icon name="alert" />
            <span>
              <b>Cancelado</b> a las {hhmm(o.cancelledAt!)}: {o.cancelReason}
            </span>
          </div>
        </InfoBox>
      )}

      <FieldLabel>Productos ({itemCount(o)})</FieldLabel>
      {rounds.map((r) => (
        <div key={r}>
          {r > 1 && (
            <div className="mt-3 mb-0.5 flex items-center gap-2 text-[11px] font-bold tracking-[.08em] text-brick uppercase">
              <Icon name="plus" className="size-4" />
              Adición {r - 1}
            </div>
          )}
          {o.items
            .filter((i) => i.round === r)
            .map((i, k) => {
              const p = product(i.pid)
              return (
                <div key={k} className="grid grid-cols-[50px_1fr_auto] items-center gap-3 border-b border-dashed border-line py-2">
                  <FoodImage p={p} className="aspect-auto h-[42px] w-[50px] [&_.ico]:size-[22px]" />
                  <div>
                    <strong>{p.name}</strong>
                    <small className="block text-xs text-muted-foreground">
                      {i.q} × {money(unitPrice(i))}
                    </small>
                    <ItemMods item={i} className="mt-0.5" />
                  </div>
                  <b>{money(lineTotal(i))}</b>
                </div>
              )
            })}
          {o.roundNotes[r] && <Note className="mt-2">{o.roundNotes[r]}</Note>}
        </div>
      ))}

      {o.notes && (
        <>
          <FieldLabel>Observaciones</FieldLabel>
          <Note>{o.notes}</Note>
        </>
      )}

      {o.status === 3 && !o.cancelled && (
        <InfoBox>
          <div>
            <Icon name="cash" />
            <span>
              {charge ? (
                <>
                  <b>Entregado por {o.waiter}</b> a las {hhmm(o.deliveredAt!)}. Registra el pago cuando el cliente pague.
                </>
              ) : (
                <>
                  <b>Pago pendiente en caja.</b> El cobro lo hace caja; puedes mostrarle la cuenta al cliente.
                </>
              )}
            </span>
          </div>
        </InfoBox>
      )}

      {o.payment && payParts(o).length > 0 && (
        <InfoBox>
          <div>
            <Icon name={o.status === 4 ? 'check' : 'coins'} />
            <b>
              {o.status === 4 ? 'Pagado' : 'Pago parcial'}
              {o.payment.split > 1 && ` · cuenta dividida entre ${o.payment.split}`}
            </b>
            {o.paidAt && <span className="ml-auto">{hhmm(o.paidAt)}</span>}
          </div>
          {payParts(o).map((p, k) => (
            <div key={k}>
              <Icon name={payIcon(p.method)} />
              <span>
                {payParts(o).length > 1 || o.payment!.split > 1 ? `Persona ${k + 1} · ` : ''}
                {p.method}
                {p.card && (
                  <span className="text-muted-foreground">
                    {' '}
                    · {cardLabel(p.card)} · {p.card.holder}
                  </span>
                )}
                {p.received != null && (
                  <span className="text-muted-foreground">
                    {' '}
                    · recibido {money(p.received)} · cambio {money(p.change)}
                  </span>
                )}
              </span>
              <b className="ml-auto">{money(p.amount)}</b>
            </div>
          ))}
          {o.status !== 4 && (
            <div className="font-bold text-brick">
              Falta por cobrar <span className="ml-auto">{money(remaining(o))}</span>
            </div>
          )}
        </InfoBox>
      )}

      <TotalBar label={o.payment ? 'Total pagado' : 'Total'} value={money(subtotal(o))} />

      <Actions
        left={
          o.cancelled ? null : closed ? (
            <Button variant="paper" size="touch-sm" onClick={() => reprint('recibo')}>
              <Icon name="printer" />
              Reimprimir recibo
            </Button>
          ) : (
            <>
              <Button variant="paper" size="touch-sm" onClick={() => reprint('comanda')}>
                <Icon name="printer" />
                Reimprimir comanda
              </Button>
              {/* Con parte de la cuenta ya pagada no se cambian los platos (sí se pueden agregar) */}
              {!isPartial(o) && (
                <Button variant="paper" size="touch-sm" onClick={() => push({ kind: 'modify', id: o.id })}>
                  <Icon name="edit" />
                  Modificar pedido
                </Button>
              )}
              <Button variant="paper" size="touch-sm" onClick={() => open({ kind: 'add', id: o.id })}>
                <Icon name="plus" />
                Agregar productos
              </Button>
              {o.status === 2 && (
                <Button variant="paper" size="touch-sm" onClick={() => reprint('precuenta')}>
                  <Icon name="list" />
                  Pre-cuenta
                </Button>
              )}
              {o.status < 3 && (
                <Button variant="danger" size="touch-sm" onClick={() => push({ kind: 'cancel', id: o.id })}>
                  <Icon name="trash" />
                  Cancelar pedido
                </Button>
              )}
            </>
          )
        }
      >
        {closed ? (
          <Button variant="paper" size="touch" onClick={back}>
            Cerrar
          </Button>
        ) : charge ? (
          <Button variant="olive" size="touch" onClick={() => push({ kind: 'pay', id: o.id })}>
            <Icon name="cash" />
            {isPartial(o) ? 'Seguir cobrando' : 'Cobrar'}
          </Button>
        ) : (
          <Button variant="olive" size="touch" onClick={() => advance(o.id)}>
            <Icon name={QUICK[o.status as 1 | 2 | 3][1]} />
            {actionLabel(o)}
          </Button>
        )}
      </Actions>
    </>
  )
}
