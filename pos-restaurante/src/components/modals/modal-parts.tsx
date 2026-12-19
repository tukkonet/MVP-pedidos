import type { ReactNode } from 'react'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { Icon, type IconName } from '@/components/icon'
import { cn } from '@/lib/utils'
import { useUi } from '@/store/ui'

export function ModalHead({ icon, title, sub }: { icon: IconName; title: string; sub?: string }) {
  const back = useUi((s) => s.back)
  return (
    <div className="mb-3 flex items-center gap-3">
      <span className="grid size-[42px] flex-none place-items-center rounded-[4px] bg-sand text-brick">
        <Icon name={icon} />
      </span>
      <div className="min-w-0">
        <DialogPrimitive.Title className="text-xl leading-tight font-bold tracking-[-.04em] md:text-2xl">
          {title}
        </DialogPrimitive.Title>
        {sub && <small className="mt-0.5 block text-[12.5px] text-muted-foreground">{sub}</small>}
      </div>
      <button
        onClick={back}
        aria-label="Cerrar"
        className="-mr-2 ml-auto self-start px-2 py-0.5 text-3xl leading-none text-muted-foreground hover:text-ink"
      >
        ×
      </button>
    </div>
  )
}

export function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  const cls = 'mt-3.5 mb-[7px] block text-[11px] font-bold tracking-widest text-muted-foreground uppercase'
  return htmlFor ? (
    <label htmlFor={htmlFor} className={cls}>
      {children}
    </label>
  ) : (
    <span className={cls}>{children}</span>
  )
}

export const inputCls =
  'w-full min-h-[42px] rounded-[4px] border border-line bg-card px-3 py-2.5 outline-none focus:border-ink'

/** Grupo de botones donde solo uno queda activo */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  cols = 3,
}: {
  options: { value: T; label: ReactNode; icon?: IconName }[]
  value: T
  onChange: (v: T) => void
  cols?: 2 | 3
}) {
  return (
    <div className={cn('grid gap-2', cols === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex min-h-11 items-center justify-center gap-1.5 rounded-[4px] border border-line bg-card px-1 py-2 text-xs font-semibold sm:gap-2 sm:p-2.5 sm:text-sm',
            value === o.value && 'border-ink bg-ink text-cream',
          )}
        >
          {o.icon && <Icon name={o.icon} className="max-sm:size-4" />}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={!!active}
      className={cn(
        'rounded-[4px] border border-line bg-card px-[11px] py-[7px] text-[12.5px] font-semibold',
        active && 'border-ink bg-ink text-cream',
      )}
    >
      {children}
    </button>
  )
}

export function Stepper({ value, onChange, min = 0, label }: { value: number; onChange: (d: number) => void; min?: number; label: string }) {
  const btn = 'grid size-8 place-items-center rounded-[4px] border border-line bg-white leading-none disabled:opacity-40'
  return (
    <span className="inline-flex items-center gap-1.5">
      <button className={btn} onClick={() => onChange(-1)} disabled={value <= min} aria-label={`Quitar ${label}`}>
        −
      </button>
      <span className="min-w-[18px] text-center font-bold">{value}</span>
      <button className={btn} onClick={() => onChange(1)} aria-label={`Agregar ${label}`}>
        +
      </button>
    </span>
  )
}

export function TotalBar({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-3.5 flex items-baseline justify-between border-t-[3px] border-b border-double border-ink py-2.5 font-semibold">
      {label} <b className="text-2xl font-[750] tracking-[-.04em]">{value}</b>
    </div>
  )
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null
  return <div className="mt-2.5 text-[12.5px] font-semibold text-late" role="alert">{children}</div>
}

export function InfoBox({ children, warn }: { children: ReactNode; warn?: boolean }) {
  return (
    <div
      className={cn(
        'mt-2.5 grid gap-1.5 rounded-[4px] border border-line bg-card px-3 py-2.5 text-[13px] [&>div]:flex [&>div]:flex-wrap [&>div]:items-center [&>div]:gap-2 [&_.ico]:size-4 [&_.ico]:text-muted-foreground',
        warn && 'border-[#e6c4bb] bg-[#fff6f3] text-[#7a2a1c]',
      )}
    >
      {children}
    </div>
  )
}

export function Actions({ left, children }: { left?: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-4 flex flex-wrap justify-end gap-2.5">
      {left && <div className="mr-auto flex flex-wrap gap-2">{left}</div>}
      {children}
    </div>
  )
}
