import { useState } from 'react'
import { Icon } from '@/components/icon'
import { Button } from '@/components/ui/button'
import { PAY_METHODS } from '@/data/menu'
import { notify, showTicket } from '@/lib/actions'
import { digits, money } from '@/lib/format'
import { itemCount, orderTitle, subtotal, tipFor } from '@/lib/orders'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'
import type { PayMethod } from '@/types'
import { Actions, Chip, ErrorText, FieldLabel, inputCls, ModalHead, Segmented, Stepper, TotalBar } from './modal-parts'

type TipMode = 'none' | 'sug' | 'otro'

/** Campo de dinero: muestra "$12.000" y guarda solo el número */
function MoneyInput({
  id,
  value,
  onChange,
  placeholder,
  autoFocus,
}: {
  id: string
  value: number | ''
  onChange: (v: number | '') => void
  placeholder: string
  autoFocus?: boolean
}) {
  const [focused, setFocused] = useState(false)
  return (
    <input
      id={id}
      className={inputCls}
      inputMode="numeric"
      autoFocus={autoFocus}
      placeholder={placeholder}
      value={value === '' ? '' : focused ? String(value) : money(value)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onChange={(e) => onChange(digits(e.target.value))}
    />
  )
}

export function PayModal({ id }: { id: number }) {
  const o = usePos((s) => s.orders.find((x) => x.id === id))
  const tipPct = usePos((s) => s.config.tipPct)
  const back = useUi((s) => s.back)

  const [tipMode, setTipMode] = useState<TipMode>(o?.type === 'Mesa' ? 'sug' : 'none')
  const [tipCustom, setTipCustom] = useState<number | ''>('')
  const [method, setMethod] = useState<PayMethod>('Efectivo')
  const [received, setReceived] = useState<number | ''>('')
  const [split, setSplit] = useState(1)
  const [error, setError] = useState('')
  if (!o) return null

  const sub = subtotal(o)
  const sug = tipFor(sub, tipPct)
  const tip = tipMode === 'sug' ? sug : tipMode === 'otro' ? Number(tipCustom || 0) : 0
  const total = sub + tip
  const rec = method === 'Efectivo' && received !== '' ? received : null
  const short = rec !== null && rec < total
  const cashOptions = [total, ...[20000, 50000, 100000].filter((v) => v > total)].slice(0, 4)

  function confirm() {
    if (short) return setError(`El efectivo recibido no alcanza: faltan ${money(total - rec!)}.`)
    const got = method === 'Efectivo' ? (rec ?? total) : null
    usePos.getState().pay(o!.id, {
      method,
      tip,
      tipPct: tipMode === 'sug' ? tipPct : null,
      received: got,
      change: got ? got - total : 0,
      split,
    })
    showTicket({ doc: 'recibo', id: o!.id })
    notify(`Pago registrado · ${money(total)} · ${orderTitle(o!)} liberada`)
  }

  return (
    <>
      <ModalHead icon="cash" title="Cobrar" sub={`${orderTitle(o)} · Pedido #${o.id}`} />
      <div className="grid gap-1.5 py-1.5 [&>div]:flex [&>div]:justify-between">
        <div>
          <span>Subtotal ({itemCount(o)} productos)</span>
          <b>{money(sub)}</b>
        </div>
        {tip > 0 && (
          <div>
            <span>Propina voluntaria{tipMode === 'sug' ? ` (${tipPct}%)` : ''}</span>
            <b>{money(tip)}</b>
          </div>
        )}
      </div>

      <FieldLabel>Propina voluntaria</FieldLabel>
      <Segmented
        value={tipMode}
        onChange={(m) => {
          setTipMode(m)
          setError('')
        }}
        options={[
          { value: 'none', label: 'Sin propina' },
          { value: 'sug', label: `Sugerida ${tipPct}% · ${money(sug)}` },
          { value: 'otro', label: 'Otro valor' },
        ]}
      />
      {tipMode === 'otro' && (
        <>
          <FieldLabel htmlFor="f-tip">Propina que elige el cliente</FieldLabel>
          <MoneyInput id="f-tip" value={tipCustom} onChange={setTipCustom} placeholder="Ej. $5.000" autoFocus />
        </>
      )}
      <p className="mt-2 text-xs leading-normal text-muted-foreground">
        La propina es voluntaria: pregúntale al cliente si desea incluirla y cuánto.
      </p>

      <TotalBar label="Total a pagar" value={money(total)} />

      <FieldLabel>Medio de pago</FieldLabel>
      <Segmented
        value={method}
        onChange={(m) => {
          setMethod(m)
          setError('')
        }}
        options={PAY_METHODS.map(([m, icon]) => ({ value: m, icon, label: m === 'Transferencia' ? 'Nequi / transf.' : m }))}
      />

      {method === 'Efectivo' && (
        <>
          <FieldLabel htmlFor="f-received">Efectivo recibido</FieldLabel>
          <MoneyInput
            id="f-received"
            value={received}
            onChange={(v) => {
              setReceived(v)
              setError('')
            }}
            placeholder={money(total)}
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {cashOptions.map((v, i) => (
              <Chip key={v} onClick={() => setReceived(v)}>
                {i === 0 ? 'Exacto' : money(v)}
              </Chip>
            ))}
          </div>
          <div className={cn('mt-2.5 flex items-baseline justify-between font-semibold', short && 'text-late')}>
            <span>{short ? 'Falta' : 'Cambio'}</span>
            <b className="text-xl">{rec === null ? '—' : money(Math.abs(rec - total))}</b>
          </div>
        </>
      )}

      <FieldLabel>Dividir la cuenta</FieldLabel>
      <div className="flex items-center gap-3.5">
        <Stepper value={split} min={1} onChange={(d) => setSplit((s) => Math.max(1, s + d))} label="personas" />
        <span>
          {split > 1 ? (
            <>
              {split} personas · <b>{money(Math.ceil(total / split))}</b> c/u
            </>
          ) : (
            'Una sola cuenta'
          )}
        </span>
      </div>

      <ErrorText>{error}</ErrorText>
      <Actions
        left={
          <Button
            variant="paper"
            size="touch-sm"
            onClick={() =>
              showTicket(
                { doc: 'precuenta', id: o.id, tipAmount: tip, tipPct: tipMode === 'sug' ? tipPct : null },
                { stack: true },
              )
            }
          >
            <Icon name="printer" />
            Imprimir pre-cuenta
          </Button>
        }
      >
        <Button variant="paper" size="touch" onClick={back}>
          Cancelar
        </Button>
        <Button variant="olive" size="touch" onClick={confirm}>
          <Icon name="check" />
          Registrar pago
        </Button>
      </Actions>
    </>
  )
}
