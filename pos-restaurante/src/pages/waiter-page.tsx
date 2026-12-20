import { useEffect } from 'react'
import { BottomNav } from '@/components/bottom-nav'
import { Header } from '@/components/header'
import { NewOrderModal } from '@/components/modals/new-order-modal'
import { ReadyAlert } from '@/components/ready-alert'
import { Toolbar } from '@/components/toolbar'
import { BoardView } from '@/components/views/board-view'
import { TablesView } from '@/components/views/tables-view'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'

/** Vista del mesero: tomar pedidos, seguir las comandas y ver las mesas */
export function WaiterPage() {
  const view = useUi((s) => s.view)
  const newKey = useUi((s) => s.newKey)
  const newTable = useUi((s) => s.newTable)
  const name = usePos((s) => s.config.name)

  useEffect(() => {
    document.title = `${name} · Comandas`
  }, [name])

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
    </>
  )
}
