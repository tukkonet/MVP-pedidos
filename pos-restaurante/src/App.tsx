import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ModalHost } from '@/components/modals/modal-host'
import { notify } from '@/lib/actions'
import { simStep } from '@/lib/simulation'
import { CashPage } from '@/pages/cash-page'
import { QrPayPage } from '@/pages/qr-pay-page'
import { WaiterPage } from '@/pages/waiter-page'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'

/**
 * Dos pantallas sobre los mismos datos:
 * - `/`      vista del mesero (tomar pedidos, comandas, mesas)
 * - `/caja`  vista de caja (cobrar lo entregado, pagados, historial, resumen del día)
 * - `/pagar`  lo que abre el celular del cliente al escanear el QR de caja
 */
export default function App() {
  const sim = useUi((s) => s.sim)

  // Reloj: refresca temporizadores y cambia de día a medianoche
  useEffect(() => {
    const id = setInterval(() => {
      useUi.getState().tick()
      usePos.getState().ensureToday()
    }, 10_000)
    return () => clearInterval(id)
  }, [])

  // Mesero y caja abiertos en pestañas distintas: lo que una guarda, la otra lo lee al instante
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === usePos.persist.getOptions().name) usePos.persist.rehydrate()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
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

  return (
    <>
      <Routes>
        <Route path="/" element={<WaiterPage />} />
        <Route path="/caja" element={<CashPage />} />
        <Route path="/pagar" element={<QrPayPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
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
