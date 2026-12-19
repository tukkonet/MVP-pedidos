import { useState } from 'react'
import { Icon } from '@/components/icon'
import { Button } from '@/components/ui/button'
import { CANCEL_REASONS } from '@/data/menu'
import { notify, showTicket } from '@/lib/actions'
import { orderTitle } from '@/lib/orders'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'
import { Actions, Chip, ErrorText, FieldLabel, inputCls, ModalHead } from './modal-parts'

export function CancelModal({ id }: { id: number }) {
  const o = usePos((s) => s.orders.find((x) => x.id === id))
  const back = useUi((s) => s.back)
  const [reason, setReason] = useState('')
  const [other, setOther] = useState('')
  const [error, setError] = useState('')
  if (!o) return null

  const inKitchen = o.status <= 1

  function confirm() {
    const r = reason === 'Otro' ? other.trim() : reason
    if (!r) return setError('Elige o escribe un motivo.')
    usePos.getState().cancel(o!.id, r)
    if (inKitchen) showTicket({ doc: 'anulacion', id: o!.id }, { kitchen: true })
    else useUi.getState().closeAll()
    notify(`Pedido #${o!.id} cancelado`)
  }

  return (
    <>
      <ModalHead icon="trash" title="Cancelar pedido" sub={`${orderTitle(o)} · Pedido #${o.id}`} />
      <p className="text-xs leading-normal text-muted-foreground">
        {inKitchen ? (
          <>
            Se imprimirá una <b>anulación</b> en cocina para que no se prepare.
          </>
        ) : (
          'El pedido ya salió de cocina; quedará registrado como cancelado.'
        )}
      </p>
      <FieldLabel>Motivo</FieldLabel>
      <div className="flex flex-wrap gap-1.5">
        {CANCEL_REASONS.map((r) => (
          <Chip
            key={r}
            active={reason === r}
            onClick={() => {
              setReason(r)
              setError('')
            }}
          >
            {r}
          </Chip>
        ))}
      </div>
      {reason === 'Otro' && (
        <input
          className={`${inputCls} mt-2.5`}
          value={other}
          onChange={(e) => {
            setOther(e.target.value)
            setError('')
          }}
          placeholder="Describe el motivo"
          aria-label="Motivo de la cancelación"
          autoFocus
        />
      )}
      <ErrorText>{error}</ErrorText>
      <Actions>
        <Button variant="paper" size="touch" onClick={back}>
          Volver
        </Button>
        <Button variant="danger" size="touch" onClick={confirm}>
          <Icon name="trash" />
          Confirmar cancelación
        </Button>
      </Actions>
    </>
  )
}
