import { useEffect } from 'react'
import { Header } from '@/components/header'
import { CashView } from '@/components/views/cash-view'
import { usePos } from '@/store/pos'

/** Vista de caja: cobra lo que entregan los meseros y lleva las cuentas del día */
export function CashPage() {
  const name = usePos((s) => s.config.name)

  useEffect(() => {
    document.title = `${name} · Caja`
  }, [name])

  return (
    <>
      <Header station="caja" />
      <main className="mx-auto max-w-[1580px] px-3.5 pb-10 md:px-8 md:pb-7">
        <div className="mt-4 mb-3 md:mt-5">
          <h1 className="text-[22px] font-bold tracking-[-.04em] md:text-[26px]">Caja</h1>
          <p className="text-[13px] text-muted-foreground">Sigue los pedidos que registran los meseros, cóbralos al entregarse y revisa las cuentas del día.</p>
        </div>
        <CashView />
        <footer className="mt-[30px] flex flex-wrap justify-between gap-2.5 border-t border-line pt-3.5 text-[11px] text-muted-foreground">
          <span>MVP sistema de pedidos</span>
          <span>Caja</span>
        </footer>
      </main>
    </>
  )
}
