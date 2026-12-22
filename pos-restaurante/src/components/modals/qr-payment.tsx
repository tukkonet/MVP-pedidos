import { QRCodeSVG } from 'qrcode.react'
import { money } from '@/lib/format'

declare const __LAN_IP__: string

/** Enlace del QR: abre en el celular la pantalla de pago simulado, con el valor y la mesa */
function payUrl(amount: number, restaurant: string, title: string) {
  // En desarrollo el celular no puede abrir "localhost": se usa la IP de este computador
  const local = location.hostname === 'localhost' && __LAN_IP__
  const origin = local ? `${location.protocol}//${__LAN_IP__}:${location.port}` : location.origin
  return `${origin}/pagar?${new URLSearchParams({ v: String(amount), n: restaurant, t: title })}`
}

/** QR de transferencia (demo): el cliente ve el pago aprobado y caja lo confirma con el botón */
export function QrPayment({ amount, restaurant, title }: { amount: number; restaurant: string; title: string }) {
  return (
    <div className="mt-3 flex flex-col items-center gap-4 rounded-[4px] border border-line bg-card p-4 sm:flex-row">
      <div className="flex-none rounded-[4px] border border-line bg-white p-2.5">
        <QRCodeSVG value={payUrl(amount, restaurant, title)} size={170} level="L" title="Código QR de pago" />
      </div>
      <div className="min-w-0 max-sm:text-center">
        <b className="block text-base tracking-tight">Escanea para pagar {money(amount)}</b>
        <p className="mt-1 text-[13px] leading-normal text-muted-foreground">
          Cuando el cliente te muestre «Pago aprobado» en su celular, confirma el pago con el botón verde.
        </p>
        <small className="mt-1.5 block text-[11px] text-muted-foreground">Demostración: no mueve dinero real.</small>
      </div>
    </div>
  )
}
