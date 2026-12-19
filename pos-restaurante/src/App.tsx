import { useEffect } from 'react'
import { Toaster } from 'sonner'
import { BottomNav } from '@/components/bottom-nav'
import { Header } from '@/components/header'
import { ModalHost } from '@/components/modals/modal-host'
import { ReadyAlert } from '@/components/ready-alert'
import { Toolbar } from '@/components/toolbar'
import { BoardView } from '@/components/views/board-view'
import { NewOrderModal } from '@/components/modals/new-order-modal'
import { TablesView } from '@/components/views/tables-view'
import { notify } from '@/lib/actions'
import { simStep } from '@/lib/simulation'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'

export default function App() {
  const view = useUi((s) => s.view)
  const newKey = useUi((s) => s.newKey)
  const newTable = useUi((s) => s.newTable)
  const sim = useUi((s) => s.sim)
  const config = usePos((s) => s.config)

  // Reloj: refresca temporizadores y cambia de día a medianoche
  useEffect(() => {
    const id = setInterval(() => {
      useUi.getState().tick()
      usePos.getState().ensureToday()
    }, 10_000)
    return () => clearInterval(id)
  }, [])

  // Simulación de hora pico
  useEffect(() => {
    if (!sim) return
    notify('Simulación de hora pico activada: llegan pedidos y avanzan solos')
    simStep()
    const id = setInterval(simStep, 3500)
    return () => {
      clearInterval(id)
      notify('Simulación detenida')
    }
  }, [sim])

  // ?r=Nombre en la dirección muestra la app con el nombre de otro restaurante
  useEffect(() => {
    const r = new URLSearchParams(location.search).get('r')
    if (r) usePos.getState().updateConfig({ name: r.slice(0, 40) })
  }, [])

  useEffect(() => {
    document.title = `${config.name} · Comandas`
  }, [config.name])

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1580px] px-3.5 pb-28 md:px-8 md:pb-7">
        <ReadyAlert />
        <Toolbar />
        {view === 'new' && <NewOrderModal page key={newKey} table={newTable} />}
        {view === 'board' && <BoardView />}
        {view === 'tables' && <TablesView />}
        <footer className="mt-[30px] flex flex-wrap justify-between gap-2.5 border-t border-line pt-3.5 text-[11px] text-muted-foreground">
          <span>MVP sistema de pedidos</span>
          <span>Gestión de comandas</span>
        </footer>
      </main>
      <BottomNav />
      <ModalHost />
      <Toaster
        // En celular arriba, para no tapar los botones de las ventanas
        position={window.matchMedia('(max-width: 640px)').matches ? 'top-center' : 'bottom-center'}
        toastOptions={{
          className: '!bg-ink !text-cream !border-0 !rounded-[4px] !font-semibold',
        }}
      />
    </>
  )
}
