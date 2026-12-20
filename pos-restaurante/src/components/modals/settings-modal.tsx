import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Icon } from '@/components/icon'
import { Button } from '@/components/ui/button'
import { notify } from '@/lib/actions'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'
import { Actions, FieldLabel, inputCls, ModalHead, Segmented } from './modal-parts'

export function SettingsModal() {
  const config = usePos((s) => s.config)
  const back = useUi((s) => s.back)
  const sim = useUi((s) => s.sim)
  const atCash = useLocation().pathname === '/caja'
  const [form, setForm] = useState({
    name: config.name,
    nit: config.nit,
    address: config.address,
    phone: config.phone,
    waiters: config.waiters.join(', '),
    paper: config.paper,
    autoDownload: config.autoDownload,
  })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))

  function save() {
    const waiters = form.waiters.split(',').map((s) => s.trim()).filter(Boolean)
    usePos.getState().updateConfig({
      name: form.name.trim() || config.name,
      nit: form.nit.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      waiters: waiters.length ? waiters : config.waiters,
      paper: form.paper,
      autoDownload: form.autoDownload,
    })
    back()
    notify('Configuración guardada')
  }

  function reset() {
    if (!confirm('¿Restablecer los pedidos de ejemplo? Se borrarán los pedidos de hoy.')) return
    usePos.getState().resetDemo()
    useUi.getState().closeAll()
    notify('Datos de ejemplo restablecidos')
  }

  const field = (id: keyof typeof form, label: string, wide = false) => (
    <div className={cn(wide && 'sm:col-span-2')}>
      <FieldLabel htmlFor={`c-${id}`}>{label}</FieldLabel>
      <input id={`c-${id}`} className={inputCls} value={String(form[id])} onChange={(e) => set(id, e.target.value as never)} />
    </div>
  )

  return (
    <>
      <ModalHead icon="settings" title="Configuración" sub="Datos que aparecen en la pantalla y en los tickets impresos" />
      <div className="grid gap-x-3 sm:grid-cols-2">
        {field('name', 'Nombre del restaurante')}
        {field('nit', 'NIT')}
        {field('address', 'Dirección')}
        {field('phone', 'Teléfono')}
        {field('waiters', 'Meseros (separados por coma)', true)}
      </div>
      <FieldLabel>Impresora de comandas</FieldLabel>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented
          cols={2}
          value={form.paper}
          onChange={(p) => set('paper', p)}
          options={[80, 58].map((p) => ({ value: p as 58 | 80, label: `Papel ${p} mm`, icon: 'printer' as const }))}
        />
        <button
          aria-pressed={form.autoDownload}
          onClick={() => set('autoDownload', !form.autoDownload)}
          className="flex w-full items-center gap-2.5 rounded-[4px] border border-line bg-card px-3 py-2.5 text-left font-semibold"
        >
          <span
            className={cn(
              'grid size-5 flex-none place-items-center rounded-[3px] border-[1.5px] border-ink text-[13px]',
              form.autoDownload && 'border-olive bg-olive text-white',
            )}
          >
            {form.autoDownload ? '✓' : ''}
          </span>
          Descargar el PDF de cada comanda automáticamente
        </button>
      </div>
      <FieldLabel>Pantallas</FieldLabel>
      {/* La caja es otra página: normalmente se deja abierta en el computador de caja */}
      <Link
        to={atCash ? '/' : '/caja'}
        onClick={() => useUi.getState().closeAll()}
        className="flex w-full items-center gap-3 rounded-[4px] border border-line bg-card px-3 py-2.5 text-left hover:border-ink"
      >
        <Icon name={atCash ? 'clipboard' : 'cash'} className="flex-none" />
        <span className="min-w-0 flex-1">
          <b className="block">{atCash ? 'Ir a la vista de meseros' : 'Ir a la caja'}</b>
          <small className="block text-xs text-muted-foreground">
            {atCash
              ? 'Tomar pedidos, comandas y mesas.'
              : 'Cobrar los pedidos entregados, ver los pagados, el historial y el resumen del día. También en la dirección /caja.'}
          </small>
        </span>
        <span aria-hidden className="text-muted-foreground">→</span>
      </Link>
      <FieldLabel>Modo demostración</FieldLabel>
      <button
        role="switch"
        aria-checked={sim}
        onClick={() => {
          useUi.getState().setSim(!sim)
          notify(sim ? 'Simulación detenida' : 'Simulación de hora pico activada')
        }}
        className="flex w-full items-center gap-3 rounded-[4px] border border-line bg-card px-3 py-2.5 text-left"
      >
        <Icon name={sim ? 'stop' : 'play'} className="flex-none" />
        <span className="min-w-0 flex-1">
          <b className="block">Simular hora pico</b>
          <small className="block text-xs text-muted-foreground">
            Crea pedidos de ejemplo, los avanza en cocina y los paga como caja. Solo para mostrar el sistema, no lo uses en servicio.
          </small>
        </span>
        <span className={cn('relative h-6 w-11 flex-none rounded-full transition-colors', sim ? 'bg-olive' : 'bg-line')}>
          <span className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', sim ? 'left-[22px]' : 'left-0.5')} />
        </span>
      </button>
      <Actions
        left={
          <Button variant="danger" size="touch-sm" onClick={reset}>
            Restablecer datos de ejemplo
          </Button>
        }
      >
        <Button variant="paper" size="touch" onClick={back}>
          Cancelar
        </Button>
        <Button variant="olive" size="touch" onClick={save}>
          <Icon name="check" />
          Guardar
        </Button>
      </Actions>
    </>
  )
}
