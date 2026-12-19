import { useState } from 'react'
import { Icon } from '@/components/icon'
import { Button } from '@/components/ui/button'
import { notify } from '@/lib/actions'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'
import { Actions, Chip, ErrorText, FieldLabel, inputCls, ModalHead, Stepper } from './modal-parts'

const ZONES = ['Mesa', 'Terraza', 'Barra', 'Salón']

/** Siguiente número libre para una zona: "Mesa 13", "Terraza 1"… */
const nextNumber = (tables: string[], zone: string) => {
  const nums = tables
    .map((t) => t.match(new RegExp(`^${zone}\\s+(\\d+)$`, 'i'))?.[1])
    .filter(Boolean)
    .map(Number)
  return nums.length ? Math.max(...nums) + 1 : 1
}

export function AddTableModal() {
  const tables = usePos((s) => s.config.tables)
  const back = useUi((s) => s.back)
  const [zone, setZone] = useState('Mesa')
  const [count, setCount] = useState(1)
  const [custom, setCustom] = useState('')
  const [error, setError] = useState('')

  const start = nextNumber(tables, zone)
  const names = custom.trim() ? [custom.trim()] : Array.from({ length: count }, (_, i) => `${zone} ${start + i}`)

  function save() {
    const taken = names.find((n) => tables.some((t) => t.toLowerCase() === n.toLowerCase()))
    if (taken) return setError(`Ya existe una mesa llamada «${taken}».`)
    names.forEach((n) => usePos.getState().addTable(n))
    back()
    notify(names.length === 1 ? `${names[0]} agregada` : `${names.length} mesas agregadas`)
  }

  return (
    <>
      <ModalHead icon="table" title="Agregar mesas" sub={`Hoy tienes ${tables.length} mesas`} />
      <FieldLabel>Zona</FieldLabel>
      <div className="flex flex-wrap gap-1.5">
        {ZONES.map((z) => (
          <Chip
            key={z}
            active={!custom && zone === z}
            onClick={() => {
              setZone(z)
              setCustom('')
              setError('')
            }}
          >
            {z}
          </Chip>
        ))}
      </div>
      <FieldLabel>Cuántas</FieldLabel>
      <div className="flex items-center gap-3">
        <Stepper value={count} min={1} onChange={(d) => setCount((c) => Math.min(30, Math.max(1, c + d)))} label="mesa" />
        <span className="text-[13px] text-muted-foreground">{custom.trim() ? '—' : names.length === 1 ? names[0] : `${names[0]} a ${names.at(-1)}`}</span>
      </div>
      <FieldLabel htmlFor="t-name">O escribe un nombre propio</FieldLabel>
      <input
        id="t-name"
        className={inputCls}
        value={custom}
        onChange={(e) => {
          setCustom(e.target.value)
          setError('')
        }}
        placeholder="Ej. Mesa VIP, Ventana 2"
      />
      <ErrorText>{error}</ErrorText>
      <Actions>
        <Button variant="paper" size="touch" onClick={back}>
          Cancelar
        </Button>
        <Button variant="olive" size="touch" onClick={save}>
          <Icon name="plus" />
          {names.length === 1 ? `Agregar ${names[0]}` : `Agregar ${names.length} mesas`}
        </Button>
      </Actions>
    </>
  )
}
