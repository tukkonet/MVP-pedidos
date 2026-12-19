import { Dialog, DialogContent } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { useUi, type Modal } from '@/store/ui'
import { AddTableModal } from './add-table-modal'
import { CancelModal } from './cancel-modal'
import { DetailModal } from './detail-modal'
import { NewOrderModal } from './new-order-modal'
import { PayModal } from './pay-modal'
import { SettingsModal } from './settings-modal'
import { TicketModal } from './ticket-modal'

const WIDTH: Record<Modal['kind'], string> = {
  add: 'sm:max-w-[1060px]',
  modify: 'sm:max-w-[1060px]',
  ticket: 'sm:max-w-[820px]',
  settings: 'sm:max-w-[820px]',
  detail: 'sm:max-w-[620px]',
  pay: 'sm:max-w-[620px]',
  cancel: 'sm:max-w-[620px]',
  addTable: 'sm:max-w-[480px]',
}

function render(m: Modal, canGoBack: boolean) {
  switch (m.kind) {
    case 'add':
      return <NewOrderModal editId={m.id} />
    case 'modify':
      return <NewOrderModal modifyId={m.id} />
    case 'detail':
      return <DetailModal id={m.id} />
    case 'pay':
      return <PayModal id={m.id} />
    case 'cancel':
      return <CancelModal id={m.id} />
    case 'ticket':
      return <TicketModal spec={m.spec} canGoBack={canGoBack} />
    case 'settings':
      return <SettingsModal />
    case 'addTable':
      return <AddTableModal />
  }
}

/**
 * Una sola ventana de diálogo para la pila de ventanas. Las de abajo siguen
 * montadas (ocultas), así al "Volver" conservan lo que se había escrito.
 */
export function ModalHost() {
  const modals = useUi((s) => s.modals)
  const back = useUi((s) => s.back)
  const top = modals.at(-1)

  return (
    <Dialog open={!!top} onOpenChange={(open) => !open && back()}>
      {top && (
        <DialogContent
          showCloseButton={false}
          className={cn(
            'max-h-[calc(100dvh-1.5rem)] max-w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-md bg-cream p-4 text-[14px] shadow-[0_30px_80px_#0000004d] ring-0 sm:p-6',
            WIDTH[top.kind],
          )}
        >
          {modals.map((m, i) => (
            <div key={m.key} hidden={i !== modals.length - 1}>
              {render(m, i > 0)}
            </div>
          ))}
        </DialogContent>
      )}
    </Dialog>
  )
}
