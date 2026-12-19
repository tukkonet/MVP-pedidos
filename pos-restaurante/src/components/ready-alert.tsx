import { Icon } from '@/components/icon'
import { isActive } from '@/lib/orders'
import { usePos } from '@/store/pos'
import { useUi, visibleFor } from '@/store/ui'

/**
 * Aviso para el mesero: solo aparece cuando hay pedidos listos para llevar a la mesa.
 * Respeta "Mis mesas" (si el mesero filtra sus pedidos, cuenta solo los suyos).
 * En la pestaña Comandas no se muestra: ahí ya está la columna "Listos para servir".
 */
export function ReadyAlert() {
  const view = useUi((s) => s.view)
  const me = useUi((s) => s.me)
  const onlyMine = useUi((s) => s.onlyMine)
  const ready = usePos((s) => s.orders.filter((o) => isActive(o) && o.status === 2 && visibleFor(o.waiter, me, onlyMine)).length)
  if (!ready || view === 'board') return null

  return (
    <button
      onClick={() => useUi.getState().setView('board')}
      className="mt-3 flex w-full items-center gap-3 rounded-[4px] border border-olive/40 bg-olive/10 px-3.5 py-2.5 text-left text-olive-dark hover:bg-olive/15"
    >
      <span className="grid size-8 flex-none animate-pulse-soft place-items-center rounded-full bg-olive text-cream">
        <Icon name="cloche" className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <b>
          {ready} {ready === 1 ? 'pedido listo' : 'pedidos listos'} para servir
        </b>
        <span className="hidden text-olive-dark/80 sm:inline"> · llévalos a la mesa</span>
      </span>
      <span className="flex-none text-xs font-bold tracking-wide uppercase">Ver comandas →</span>
    </button>
  )
}
