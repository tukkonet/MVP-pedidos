import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/icon'
import { Button } from '@/components/ui/button'
import { PAY_METHODS, payIcon } from '@/data/menu'
import { notify, showTicket } from '@/lib/actions'
import { cardError, cardInfo, emptyCard } from '@/lib/card'
import { digits, money } from '@/lib/format'
import { itemCount, nextShare, orderTitle, payParts, remaining, subtotal } from '@/lib/orders'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'
import type { Order, PayMethod } from '@/types'
import { CardForm } from './card-form'
import { Actions, Chip, ErrorText, FieldLabel, inputCls, ModalHead, Segmented, Stepper, TotalBar } from './modal-parts'
import { QrPayment } from './qr-payment'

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
  const back = useUi((s) => s.back)
  const done = o ? payParts(o).length : 0
  // Si ya se cobró a alguien, se sigue con la misma división
  const [split, setSplit] = useState(o?.payment?.split ?? 1)
  if (!o) return null

  const total = subtotal(o)
  const rest = remaining(o)
  const people = Math.max(split, done + 1)
  const left = people - done
  const share = nextShare(rest, left)
  const divided = people > 1

  /** Lo que le tocaría a cada persona que falta, si todas pagan su parte */
  const plan: number[] = []
  for (let r = rest, k = left; k > 0; k--) {
    const v = nextShare(r, k)
    plan.push(v)
    r -= v
  }

  return (
    <>
      <ModalHead icon="cash" title="Cobrar" sub={`${orderTitle(o)} · Pedido #${o.id}`} />
      <div className="flex justify-between py-1.5">
        <span>{itemCount(o)} productos</span>
        <b>{money(total)}</b>
      </div>

      <TotalBar label={done ? 'Falta por cobrar' : 'Total a pagar'} value={money(rest)} />

      <FieldLabel>Dividir la cuenta</FieldLabel>
      <div className="flex items-center gap-3.5">
        <Stepper
          value={people}
          min={Math.max(1, done + 1)}
          onChange={(d) => setSplit(Math.max(done + 1, people + d))}
          label="personas"
        />
        <span>{divided ? `${people} personas · cada una paga su parte` : 'Una sola cuenta'}</span>
      </div>

      {/* Quién ya pagó, a quién se le cobra ahora y quién falta */}
      {divided && (
        <ol className="mt-3 overflow-hidden rounded-[4px] border border-line bg-card text-[13px]">
          {payParts(o).map((p, k) => (
            <li key={`p${k}`} className="flex items-center gap-2 border-b border-line px-3 py-2 text-muted-foreground">
              <Icon name="check" className="size-4 text-ok" />
              <span>Persona {k + 1}</span>
              <span className="inline-flex items-center gap-1 text-xs">
                · <Icon name={payIcon(p.method)} className="size-3.5" /> {p.method}
              </span>
              <b className="ml-auto text-ink line-through decoration-ok/60">{money(p.amount)}</b>
            </li>
          ))}
          {plan.map((v, k) => (
            <li
              key={`f${k}`}
              className={cn(
                'flex items-center gap-2 border-b border-line px-3 py-2 last:border-0',
                k === 0 ? 'bg-olive/10 font-semibold text-olive-dark' : 'text-muted-foreground',
              )}
            >
              <span className={cn('size-2 rounded-full', k === 0 ? 'bg-olive' : 'border border-dash')} />
              <span>Persona {done + k + 1}</span>
              {k === 0 && <span className="text-xs">· cobrando ahora</span>}
              <b className={cn('ml-auto', k === 0 && 'text-ink')}>{money(v)}</b>
            </li>
          ))}
        </ol>
      )}

      {/* Formulario del pago actual: se reinicia después de cada persona */}
      <PartForm
        key={`${done}-${people}`}
        o={o}
        amountDefault={share}
        rest={rest}
        person={divided ? done + 1 : null}
        split={people}
        onCancel={back}
      />
    </>
  )
}

/** Cobro a una persona (o a toda la cuenta): cuánto, con qué y el cambio */
function PartForm({
  o,
  amountDefault,
  rest,
  person,
  split,
  onCancel,
}: {
  o: Order
  amountDefault: number
  rest: number
  /** Número de la persona a la que se le cobra (null = una sola cuenta) */
  person: number | null
  split: number
  onCancel: () => void
}) {
  const [method, setMethod] = useState<PayMethod>('Efectivo')
  const [amountIn, setAmountIn] = useState<number | ''>('')
  const [received, setReceived] = useState<number | ''>('')
  const [error, setError] = useState('')
  const [card, setCard] = useState(emptyCard)
  const [processing, setProcessing] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const restaurant = usePos((s) => s.config.name)
  // Si se cierra la ventana mientras procesa la tarjeta, no se cobra
  useEffect(() => () => clearTimeout(timer.current), [])

  // En una cuenta dividida se puede ajustar lo que paga cada uno ("yo pongo $20.000")
  const amount = person && amountIn !== '' ? amountIn : amountDefault
  const rec = method === 'Efectivo' && received !== '' ? received : null
  const short = rec !== null && rec < amount
  const cashOptions = [amount, ...[10000, 20000, 50000, 100000].filter((v) => v > amount)].slice(0, 4)
  const closes = amount >= rest

  function submit() {
    if (method !== 'Tarjeta' || amount <= 0 || amount > rest) return confirm()
    const bad = cardError(card)
    if (bad) return setError(bad)
    // Simula la respuesta del datáfono
    setError('')
    setProcessing(true)
    timer.current = setTimeout(confirm, 1400)
  }

  function confirm() {
    if (amount <= 0) return setError('Escribe cuánto paga esta persona.')
    if (amount > rest) return setError(`No puede pagar más de lo que falta (${money(rest)}).`)
    if (short) return setError(`El efectivo recibido no alcanza: faltan ${money(amount - rec!)}.`)
    const got = method === 'Efectivo' ? (rec ?? amount) : null
    usePos.getState().payPart(o.id, { method, amount, received: got, change: got ? got - amount : 0, ...(method === 'Tarjeta' ? { card: cardInfo(card) } : {}) }, split)
    if (closes) {
      showTicket({ doc: 'recibo', id: o.id })
      notify(`Pago completo · ${money(subtotal(o))} · ${orderTitle(o)} liberada`)
    } else {
      notify(`Persona ${person} pagó ${money(amount)} · faltan ${money(rest - amount)}`)
    }
  }

  return (
    <>
      <fieldset disabled={processing} className="min-w-0">
      {person && (
        <>
          <FieldLabel htmlFor="f-amount">Paga la persona {person}</FieldLabel>
          <MoneyInput
            id="f-amount"
            value={amountIn}
            onChange={(v) => {
              setAmountIn(v)
              setError('')
            }}
            placeholder={money(amountDefault)}
          />
        </>
      )}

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
            placeholder={money(amount)}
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
            <b className="text-xl">{rec === null ? '—' : money(Math.abs(rec - amount))}</b>
          </div>
        </>
      )}

      {method === 'Tarjeta' && (
        <CardForm
          value={card}
          onChange={(c) => {
            setCard(c)
            setError('')
          }}
        />
      )}

      {method === 'Transferencia' && amount > 0 && amount <= rest && (
        <QrPayment
          amount={amount}
          restaurant={restaurant}
          title={`${orderTitle(o)} · Pedido #${o.id}${person ? ` · Persona ${person}` : ''}`}
        />
      )}
      </fieldset>

      <ErrorText>{error}</ErrorText>
      <Actions
        left={
          <Button variant="paper" size="touch-sm" onClick={() => showTicket({ doc: 'precuenta', id: o.id }, { stack: true })}>
            <Icon name="printer" />
            Imprimir pre-cuenta
          </Button>
        }
      >
        <Button variant="paper" size="touch" onClick={onCancel}>
          {payParts(o).length ? 'Cerrar' : 'Cancelar'}
        </Button>
        <Button variant="olive" size="touch" disabled={processing} onClick={submit}>
          <Icon name={processing ? 'clock' : 'check'} />
          {processing ? 'Procesando pago…' : !person ? (method === 'Transferencia' ? 'Confirmar pago recibido' : 'Registrar pago') : closes ? `Cobrar ${money(amount)} y cerrar` : `Cobrar ${money(amount)} a persona ${person}`}
        </Button>
      </Actions>
    </>
  )
}
