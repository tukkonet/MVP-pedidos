import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import tukko from '@/assets/tukko.svg'
import { Icon } from '@/components/icon'
import { money } from '@/lib/format'

/** Lo que ve el cliente en su celular al escanear el QR de caja: el pago simulado se aprueba solo */
export function QrPayPage() {
  const [params] = useSearchParams()
  const amount = Number(params.get('v')) || 0
  const [paid, setPaid] = useState(false)

  useEffect(() => {
    document.title = 'Pago de demostración'
    const t = setTimeout(() => setPaid(true), 1500)
    return () => clearTimeout(t)
  }, [])

  return (
    <main className="mx-auto flex min-h-dvh max-w-[420px] flex-col items-center justify-center gap-5 px-5 py-8 text-center">
      <img src={tukko} alt="Tukko" className="size-14 rounded-[11px]" />
      <section className="w-full rounded-[4px] border border-t-[5px] border-card-line border-t-olive bg-card px-5 py-7" aria-live="polite">
        <span
          className={`mx-auto grid size-16 place-items-center rounded-full text-cream ${paid ? 'bg-olive' : 'animate-pulse-soft bg-gold'}`}
        >
          <Icon name={paid ? 'check' : 'clock'} className="size-8" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-[-.04em]">{paid ? '¡Pago aprobado!' : 'Procesando pago…'}</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">{paid ? 'Muestra esta pantalla en caja.' : 'No cierres esta pantalla.'}</p>
        {amount > 0 && (
          <div className="mt-5 border-t border-dashed border-dash pt-4">
            <b className="block text-4xl tracking-[-.04em]">{money(amount)}</b>
            <p className="mt-2 text-sm font-semibold">{params.get('n')}</p>
            <p className="text-[13px] text-muted-foreground">{params.get('t')}</p>
          </div>
        )}
      </section>
      <p className="text-xs text-muted-foreground">Pago simulado de demostración: no se mueve dinero real.</p>
    </main>
  )
}
