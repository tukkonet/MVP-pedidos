import { brandOf, only, type CardDraft } from '@/lib/card'
import { cn } from '@/lib/utils'
import { FieldLabel, inputCls } from './modal-parts'

export function CardForm({ value, onChange }: { value: CardDraft; onChange: (c: CardDraft) => void }) {
  const set = (patch: Partial<CardDraft>) => onChange({ ...value, ...patch })
  const brand = brandOf(value.number)
  const groups = value.number.replace(/(\d{4})(?=\d)/g, '$1 ')
  const expiry = value.expiry.length > 2 ? `${value.expiry.slice(0, 2)}/${value.expiry.slice(2)}` : value.expiry

  return (
    <div className="mt-3 grid items-start gap-4 rounded-[4px] border border-line bg-card p-4 sm:grid-cols-[210px_1fr]">
      {/* La tarjeta se va llenando con lo que se escribe */}
      <div className="mx-auto flex aspect-[1.6] w-full max-w-[230px] flex-col justify-between rounded-[10px] bg-mast p-3.5 text-mast-text shadow-md" aria-hidden>
        <div className="flex items-center justify-between">
          <span className="h-6 w-8 rounded-[4px] bg-amber" />
          <b className="text-sm italic">{brand}</b>
        </div>
        <span className="font-mono text-[14px] whitespace-nowrap">{groups || '•••• •••• •••• ••••'}</span>
        <div className="flex items-end justify-between gap-2 text-[11px]">
          <span className="truncate uppercase">{value.holder || 'Nombre del titular'}</span>
          <span>{expiry || 'MM/AA'}</span>
        </div>
      </div>

      <div className="min-w-0 [&>:first-child]:mt-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">Demo: no uses una tarjeta real.</span>
          <button
            type="button"
            className="flex-none text-xs font-semibold text-brick underline underline-offset-2"
            onClick={() =>
              onChange({
                number: '4242424242424242',
                holder: 'Cliente Demo',
                expiry: '12' + String((new Date().getFullYear() + 2) % 100).padStart(2, '0'),
                cvv: '123',
                installments: 1,
              })
            }
          >
            Usar datos de prueba
          </button>
        </div>
        <FieldLabel htmlFor="card-number">Número de tarjeta</FieldLabel>
        <input
          id="card-number"
          className={inputCls}
          inputMode="numeric"
          autoComplete="off"
          placeholder="4242 4242 4242 4242"
          value={groups}
          onChange={(e) => set({ number: only(e.target.value, 16) })}
        />
        <FieldLabel htmlFor="card-holder">Nombre del titular</FieldLabel>
        <input
          id="card-holder"
          className={inputCls}
          autoComplete="off"
          maxLength={40}
          placeholder="Como aparece en la tarjeta"
          value={value.holder}
          onChange={(e) => set({ holder: e.target.value })}
        />
        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <FieldLabel htmlFor="card-expiry">Vence</FieldLabel>
            <input
              id="card-expiry"
              className={inputCls}
              inputMode="numeric"
              autoComplete="off"
              placeholder="MM/AA"
              value={expiry}
              onChange={(e) => set({ expiry: only(e.target.value, 4) })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="card-cvv">CVV</FieldLabel>
            <input
              id="card-cvv"
              type="password"
              className={inputCls}
              inputMode="numeric"
              autoComplete="off"
              placeholder="123"
              value={value.cvv}
              onChange={(e) => set({ cvv: only(e.target.value, 4) })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="card-installments">Cuotas</FieldLabel>
            <select
              id="card-installments"
              className={cn(inputCls, 'px-2')}
              value={value.installments}
              onChange={(e) => set({ installments: Number(e.target.value) })}
            >
              {[1, 2, 3, 6, 12, 24, 36].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}
