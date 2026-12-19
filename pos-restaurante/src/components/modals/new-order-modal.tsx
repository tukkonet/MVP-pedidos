import { useRef, useState } from 'react'
import { Icon } from '@/components/icon'
import { Empty, FoodImage, ItemMods } from '@/components/order-bits'
import { SearchBox } from '@/components/toolbar'
import { Button } from '@/components/ui/button'
import { CATEGORIES, CATEGORY_EXTRAS, EXTRAS, MENU, ORDER_TYPES, product, QUICK_NOTES } from '@/data/menu'
import { notify, showTicket } from '@/lib/actions'
import { money, sum } from '@/lib/format'
import { isModified, lineTotal, occupiedBy, orderTitle } from '@/lib/orders'
import { cn } from '@/lib/utils'
import { usePos } from '@/store/pos'
import { useUi } from '@/store/ui'
import type { ItemExtra, ItemInput, OrderType } from '@/types'
import { Actions, Chip, ErrorText, FieldLabel, InfoBox, inputCls, ModalHead, Segmented, Stepper, TotalBar } from './modal-parts'

/** Un plato en la comanda en borrador, con su modificación */
type DraftLine = { key: number; pid: number; q: number; extras: ItemExtra[]; note: string; editing: boolean; round?: number }

const toItem = (l: DraftLine): ItemInput => {
  const extras = l.extras.filter((e) => e.q > 0)
  return { pid: l.pid, q: l.q, ...(extras.length ? { extras } : {}), ...(l.note.trim() ? { note: l.note.trim() } : {}) }
}

/**
 * Nuevo pedido, adición de productos a uno existente (`editId`) o
 * modificación de los platos de un pedido abierto (`modifyId`).
 * Con `page` se muestra como pestaña principal en vez de ventana.
 */
export function NewOrderModal({
  table,
  editId,
  modifyId,
  page,
}: {
  table?: string
  editId?: number
  modifyId?: number
  page?: boolean
}) {
  const orders = usePos((s) => s.orders)
  const config = usePos((s) => s.config)
  const modifying = modifyId != null
  const edit = orders.find((o) => o.id === (editId ?? modifyId))
  const back = useUi((s) => s.back)

  const tables = config.tables
  const freeTables = tables.filter((t) => !occupiedBy(orders, t))
  const [type, setType] = useState<OrderType>(edit?.type ?? 'Mesa')
  const [tableSel, setTable] = useState(table ?? freeTables[0] ?? tables[0] ?? '')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [waiter, setWaiter] = useState(edit?.waiter ?? (config.waiters.includes(useUi.getState().me) ? useUi.getState().me : config.waiters[0]) ?? '')
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('Todos')
  const [search, setSearch] = useState('')
  // Al modificar, la comanda arranca con los platos que ya tiene el pedido
  const [lines, setLines] = useState<DraftLine[]>(() =>
    modifying && edit
      ? edit.items.map((i, k) => ({
          key: 10_000 + k,
          pid: i.pid,
          q: i.q,
          extras: i.extras ?? [],
          note: i.note ?? '',
          editing: false,
          round: i.round,
        }))
      : [],
  )
  const nextKey = useRef(1)
  const [notes, setNotes] = useState(modifying ? (edit?.notes ?? '') : '')
  const [error, setError] = useState('')

  const items = lines.map(toItem)
  const total = sum(items, lineTotal)
  const countOf = (pid: number) => sum(lines.filter((l) => l.pid === pid), (l) => l.q)
  const plain = (l: DraftLine) => !l.editing && !isModified(toItem(l))
  const newLine = (pid: number, q = 1): DraftLine => ({ key: nextKey.current++, pid, q, extras: [], note: '', editing: false })

  /** Tocar un plato suma 1 a su línea sin modificar, o abre una línea nueva */
  const addProduct = (pid: number) => {
    setError('')
    setLines((ls) => {
      const i = ls.findIndex((l) => l.pid === pid && plain(l))
      return i >= 0 ? ls.map((l, k) => (k === i ? { ...l, q: l.q + 1 } : l)) : [...ls, newLine(pid)]
    })
  }
  /** Quitar desde la tarjeta: primero de la línea sin modificar */
  const removeProduct = (pid: number) => {
    setLines((ls) => {
      const own = ls.filter((l) => l.pid === pid)
      const target = own.findLast(plain) ?? own.at(-1)
      if (!target) return ls
      return stepIn(ls, target.key, -1)
    })
  }
  const stepIn = (ls: DraftLine[], key: number, d: number) =>
    ls.flatMap((l) => (l.key !== key ? [l] : l.q + d > 0 ? [{ ...l, q: l.q + d }] : []))
  const stepLine = (key: number, d: number) => setLines((ls) => stepIn(ls, key, d))
  const patchLine = (key: number, patch: Partial<DraftLine>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)))
  /** Deja la modificación solo en 1 unidad y separa el resto como plato normal */
  const splitOne = (key: number) =>
    setLines((ls) =>
      ls.flatMap((l) => (l.key !== key ? [l] : [newLine(l.pid, l.q - 1), { ...l, q: 1 }])),
    )

  const q = search.trim().toLowerCase()
  const visible = MENU.filter((p) => (cat === 'Todos' || p.category === cat) && p.name.toLowerCase().includes(q))

  function submit() {
    if (!items.length) return setError('Agrega al menos un producto.')
    const pos = usePos.getState()
    if (edit && modifying) {
      // Los platos nuevos quedan en la última ronda del pedido
      const lastRound = Math.max(1, ...edit.items.map((i) => i.round))
      pos.modifyOrder(
        edit.id,
        lines.map((l) => ({ ...toItem(l), round: l.round ?? lastRound })),
        notes,
      )
      showTicket({ doc: 'modificacion', id: edit.id }, { kitchen: true })
      notify(`Pedido #${edit.id} modificado · comanda enviada a cocina`)
      return
    }
    if (edit) {
      const round = pos.addItems(edit.id, items, notes)
      showTicket({ doc: 'adicion', id: edit.id, round }, { kitchen: true })
      notify(`Adición al pedido #${edit.id} enviada a cocina`)
      return
    }
    if (type === 'Mesa' && !tableSel) return setError('No hay mesas: agrégalas en la pestaña Mesas.')
    if (type === 'Mesa' && occupiedBy(pos.orders, tableSel))
      return setError(`${tableSel} ya tiene un pedido abierto. Ábrelo y usa «Agregar productos».`)
    if (type === 'Domicilio') {
      if (!name.trim()) return setError('Escribe el nombre del cliente.')
      if (phone.replace(/\D/g, '').length < 7) return setError('Escribe un teléfono válido.')
      if (!address.trim()) return setError('Escribe la dirección de entrega.')
    }
    const o = pos.createOrder({
      type,
      table: tableSel,
      customer: { name: name.trim() || 'Cliente', phone: phone.trim(), address: address.trim() },
      waiter,
      items,
      notes,
    })
    useUi.getState().setQuery('')
    showTicket({ doc: 'comanda', id: o.id }, { kitchen: true })
    notify(`Pedido #${o.id} creado · comanda enviada a cocina`)
    // En la pestaña, deja el formulario listo para el siguiente pedido
    if (page) useUi.getState().startOrder()
  }

  const waiterField = (
    <div>
      <FieldLabel htmlFor="f-waiter">Mesero</FieldLabel>
      <select id="f-waiter" className={inputCls} value={waiter} onChange={(e) => setWaiter(e.target.value)}>
        {config.waiters.map((w) => (
          <option key={w}>{w}</option>
        ))}
      </select>
    </div>
  )
  const grid2 = 'grid gap-x-3 sm:grid-cols-2'

  return (
    <>
      {page ? (
        <p className="-mt-1 mb-1 text-[13px] text-muted-foreground">Elige la mesa y los platos; la comanda se imprime en cocina al crearlo.</p>
      ) : (
        <ModalHead
          icon={modifying ? 'edit' : edit ? 'plus' : 'cloche'}
          title={modifying ? 'Modificar pedido' : edit ? 'Agregar productos' : 'Nuevo pedido'}
          sub={edit ? `${orderTitle(edit)} · Pedido #${edit.id}` : 'La comanda se imprime en cocina al crear el pedido'}
        />
      )}
      <div className={cn('grid gap-[22px]', page ? 'lg:grid-cols-[1fr_380px]' : 'lg:grid-cols-[1fr_340px]')}>
        <div className="min-w-0">
          {edit ? (
            <InfoBox>
              <div>
                <Icon name="printer" />
                <span>
                  {modifying ? (
                    <>
                      Cambia cantidades, quita o agrega platos. Al guardar se imprime en cocina la comanda completa como{' '}
                      <b>PEDIDO MODIFICADO</b>.
                    </>
                  ) : (
                    <>
                      Los productos que agregues se imprimirán en cocina como <b>ADICIÓN</b> del pedido #{edit.id}.
                    </>
                  )}
                </span>
              </div>
            </InfoBox>
          ) : (
            <>
              <FieldLabel>Tipo de pedido</FieldLabel>
              <Segmented
                value={type}
                onChange={(t) => {
                  setType(t)
                  setError('')
                }}
                options={ORDER_TYPES.map(([t, icon]) => ({ value: t, label: t, icon }))}
              />
              {type === 'Mesa' && (
                <div className={grid2}>
                  <div>
                    <FieldLabel htmlFor="f-table">Mesa</FieldLabel>
                    <select id="f-table" className={inputCls} value={tableSel} onChange={(e) => setTable(e.target.value)}>
                      {tables.map((t) => {
                        const o = occupiedBy(orders, t)
                        return (
                          <option key={t} value={t} disabled={!!o}>
                            {t}
                            {o ? ` · ocupada (#${o.id})` : ''}
                          </option>
                        )
                      })}
                    </select>
                  </div>
                  {waiterField}
                </div>
              )}
              {type === 'Para llevar' && (
                <div className={grid2}>
                  <div>
                    <FieldLabel htmlFor="f-name">Nombre del cliente</FieldLabel>
                    <input id="f-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Andrés" />
                  </div>
                  {waiterField}
                </div>
              )}
              {type === 'Domicilio' && (
                <>
                  <div className={grid2}>
                    <div>
                      <FieldLabel htmlFor="f-name">Nombre del cliente *</FieldLabel>
                      <input id="f-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Sofía Ramírez" />
                    </div>
                    <div>
                      <FieldLabel htmlFor="f-phone">Teléfono *</FieldLabel>
                      <input id="f-phone" className={inputCls} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="300 123 4567" />
                    </div>
                  </div>
                  <div className={grid2}>
                    <div>
                      <FieldLabel htmlFor="f-address">Dirección de entrega *</FieldLabel>
                      <input id="f-address" className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Cra 45 # 23-10, apto 302" />
                    </div>
                    {waiterField}
                  </div>
                </>
              )}
            </>
          )}

          <FieldLabel>Productos</FieldLabel>
          <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
            <SearchBox value={search} onChange={setSearch} placeholder="Buscar producto…" label="Buscar producto" className="min-h-[38px] min-w-[180px] flex-1" />
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
                  {c}
                </Chip>
              ))}
            </div>
          </div>
          {/* En celular la lista crece con la ventana (un solo scroll); en pantalla grande tiene el suyo */}
          <div
            className={cn(
              'grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2.5 p-0.5',
              !page && 'lg:max-h-[440px] lg:overflow-auto',
            )}
          >
            {visible.length ? (
              visible.map((p) => {
                const n = countOf(p.id)
                return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Agregar ${p.name}`}
                    onClick={() => addProduct(p.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        addProduct(p.id)
                      }
                    }}
                    className={cn(
                      'relative flex cursor-pointer flex-col gap-1.5 rounded-[4px] border border-line bg-card p-2 select-none hover:border-ink',
                      n && 'border-olive shadow-[inset_0_0_0_1px_#536240]',
                    )}
                  >
                    <FoodImage p={p} />
                    {n > 0 && (
                      <span className="absolute top-[5px] right-[5px] grid h-[26px] min-w-[26px] place-items-center rounded-full bg-olive px-1.5 text-[13px] font-bold text-white shadow-[0_0_0_2px_#fffdf8]">
                        {n}
                      </span>
                    )}
                    <strong className="text-[13px] leading-tight font-semibold">{p.name}</strong>
                    <div className="mt-auto flex min-h-7 items-center justify-between">
                      <b className="text-[13px]">{money(p.price)}</b>
                      {n > 0 && (
                        <button
                          aria-label={`Quitar ${p.name}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            removeProduct(p.id)
                          }}
                          className="grid size-7 place-items-center rounded-[4px] border border-line bg-white text-[17px] leading-none"
                        >
                          −
                        </button>
                      )}
                    </div>
                  </div>
                )
              })
            ) : (
              <Empty className="col-span-full">No hay productos con ese nombre.</Empty>
            )}
          </div>
        </div>

        <aside
          id="comanda-side"
          className={cn(
            'flex scroll-mt-4 flex-col self-start rounded-[3px] border border-card-line bg-card px-4 py-3.5',
            // En la pestaña, la comanda acompaña el scroll en pantalla grande
            page && 'scroll-mt-20 lg:sticky lg:top-[84px]',
          )}
        >
          <h3 className="text-base font-bold tracking-tight">{modifying ? 'Pedido modificado' : edit ? 'Adición' : 'Comanda'}</h3>
          <div className="mb-2.5 text-xs text-muted-foreground">{edit ? orderTitle(edit) : type === 'Mesa' ? tableSel : type}</div>
          <div className="flex flex-col gap-2.5 border-t border-dashed border-dash py-2.5 lg:max-h-[460px] lg:overflow-x-hidden lg:overflow-y-auto lg:pr-1">
            {lines.length ? (
              lines.map((l) => (
                <DraftLineRow
                  key={l.key}
                  line={l}
                  onStep={(d) => stepLine(l.key, d)}
                  onPatch={(patch) => patchLine(l.key, patch)}
                  onSplit={() => splitOne(l.key)}
                />
              ))
            ) : (
              <Empty className="py-[18px]">Toca un producto para agregarlo.</Empty>
            )}
          </div>
          <FieldLabel htmlFor="f-notes">Observaciones generales</FieldLabel>
          <textarea
            id="f-notes"
            className={cn(inputCls, 'min-h-16 resize-y')}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Sacar todo junto, cliente con afán…"
          />
          <TotalBar label="Total" value={money(total)} />
          <ErrorText>{error}</ErrorText>
          <Actions>
            <Button variant="paper" size="touch" onClick={page ? () => useUi.getState().startOrder() : back}>
              {page ? 'Limpiar' : 'Cancelar'}
            </Button>
            <Button variant="olive" size="touch" disabled={!items.length} onClick={submit}>
              <Icon name="printer" />
              {modifying ? 'Guardar e imprimir' : edit ? 'Agregar e imprimir' : 'Crear e imprimir'}
            </Button>
          </Actions>
        </aside>
      </div>

      {/* Barra fija en celular: total y atajo a la comanda */}
      {items.length > 0 && (
        <div
          className={cn(
            'sticky z-10 mt-3 flex items-center justify-between gap-3 border-t border-line bg-cream py-3 lg:hidden',
            page
              ? 'bottom-[calc(68px+env(safe-area-inset-bottom))] -mx-3.5 px-3.5 md:bottom-0 md:-mx-8 md:px-8'
              : '-bottom-4 -mx-4 px-4 sm:-bottom-6 sm:-mx-6 sm:px-6',
          )}
        >
          <div className="leading-tight">
            <small className="block text-xs text-muted-foreground">{sum(items, (i) => i.q)} productos</small>
            <b className="text-lg tracking-tight">{money(total)}</b>
          </div>
          <Button
            variant="olive"
            size="touch"
            onClick={() => document.getElementById('comanda-side')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Revisar comanda
          </Button>
        </div>
      )}
    </>
  )
}

/** Una línea de la comanda: cantidad, precio y su sección "Modificar" */
function DraftLineRow({
  line,
  onStep,
  onPatch,
  onSplit,
}: {
  line: DraftLine
  onStep: (d: number) => void
  onPatch: (patch: Partial<DraftLine>) => void
  onSplit: () => void
}) {
  const p = product(line.pid)
  const item = toItem(line)
  const modified = isModified(item)
  const qtyOf = (id: string) => line.extras.find((e) => e.id === id)?.q ?? 0
  const [extraQuery, setExtraQuery] = useState('')
  const [extraFilter, setExtraFilter] = useState<'todos' | 'sugeridos' | 'elegidos'>('todos')

  // Todos los adicionales: primero los sugeridos para la categoría del plato
  const suggested = CATEGORY_EXTRAS[p.category]
  const chosenCount = line.extras.filter((e) => e.q > 0).length
  const eq = extraQuery.trim().toLowerCase()
  const extrasShown = [...EXTRAS]
    .sort((a, b) => Number(suggested.includes(b.id)) - Number(suggested.includes(a.id)))
    .filter((ex) => !eq || ex.name.toLowerCase().includes(eq))
    .filter((ex) =>
      extraFilter === 'sugeridos' ? suggested.includes(ex.id) : extraFilter === 'elegidos' ? qtyOf(ex.id) > 0 : true,
    )
  const setExtra = (id: string, d: number) => {
    const q = Math.max(0, qtyOf(id) + d)
    const rest = line.extras.filter((e) => e.id !== id)
    onPatch({ extras: q ? [...rest, { id, q }] : rest })
  }
  const toggleQuick = (n: string) => {
    const parts = line.note.split(',').map((s) => s.trim()).filter(Boolean)
    const has = parts.some((x) => x.toLowerCase() === n.toLowerCase())
    onPatch({ note: (has ? parts.filter((x) => x.toLowerCase() !== n.toLowerCase()) : [...parts, n]).join(', ') })
  }
  const removeMods = () => onPatch({ extras: [], note: '', editing: false })

  return (
    <div className={cn('rounded-[3px] text-[13px]', line.editing && 'border border-line bg-cream p-2')}>
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
        <Stepper value={line.q} onChange={onStep} label={p.name} />
        <span className="font-semibold">{p.name}</span>
        <b>{money(lineTotal(item))}</b>
      </div>

      {/* Resumen de la modificación, como saldrá en el papel */}
      {modified && !line.editing && <ItemMods item={item} className="mt-1.5 text-[13px] sm:pl-[86px]" />}

      {!line.editing ? (
        <div className="mt-2 flex flex-wrap gap-2 sm:pl-[86px]">
          <Button
            variant="paper"
            size="touch-sm"
            className="border-brick/40 text-brick"
            onClick={() => onPatch({ editing: true })}
          >
            <Icon name="edit" />
            {modified ? 'Editar modificación' : 'Modificar'}
          </Button>
          {modified && (
            <Button variant="danger" size="touch-sm" onClick={removeMods}>
              <Icon name="trash" />
              Quitar
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-2.5 border-t border-dashed border-dash pt-2">
          <div className="mb-1.5 text-[10.5px] font-bold tracking-widest text-muted-foreground uppercase">Modificar · adicionales</div>
          <SearchBox
            value={extraQuery}
            onChange={setExtraQuery}
            placeholder="Buscar adicional…"
            label={`Buscar adicional para ${p.name}`}
            className="min-h-[38px]"
          />
          <div className="mt-1.5 mb-2 flex flex-wrap gap-1.5">
            <Chip active={extraFilter === 'todos'} onClick={() => setExtraFilter('todos')}>
              Todos ({EXTRAS.length})
            </Chip>
            <Chip active={extraFilter === 'sugeridos'} onClick={() => setExtraFilter('sugeridos')}>
              Sugeridos
            </Chip>
            <Chip active={extraFilter === 'elegidos'} onClick={() => setExtraFilter('elegidos')}>
              Elegidos ({chosenCount})
            </Chip>
          </div>
          <div className="grid gap-1.5 lg:max-h-[240px] lg:overflow-y-auto lg:pr-1">
            {extrasShown.length ? (
              extrasShown.map((ex) => (
                <div
                  key={ex.id}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-[3px] px-1.5 py-0.5',
                    qtyOf(ex.id) > 0 && 'bg-olive/10',
                  )}
                >
                  <span className="min-w-0">
                    + {ex.name} <small className="text-muted-foreground">{ex.price ? money(ex.price) : 'sin costo'}</small>
                    {suggested.includes(ex.id) && (
                      <span className="ml-1.5 rounded-[2px] border border-current px-1 text-[9px] font-bold tracking-[.08em] text-olive uppercase">
                        Sugerido
                      </span>
                    )}
                  </span>
                  <Stepper value={qtyOf(ex.id)} onChange={(d) => setExtra(ex.id, d)} label={ex.name} />
                </div>
              ))
            ) : (
              <p className="py-2 text-center text-xs text-muted-foreground">
                {extraFilter === 'elegidos' && !eq ? 'Aún no has elegido adicionales.' : 'No hay adicionales con ese nombre.'}
              </p>
            )}
          </div>
          <div className="mt-2.5 mb-1.5 text-[10.5px] font-bold tracking-widest text-muted-foreground uppercase">Observación</div>
          <input
            className={cn(inputCls, 'min-h-[38px] py-2')}
            value={line.note}
            onChange={(e) => onPatch({ note: e.target.value })}
            placeholder={`Ej. ${QUICK_NOTES[p.category][0].toLowerCase()}`}
            aria-label={`Observación para ${p.name}`}
          />
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {QUICK_NOTES[p.category].map((n) => (
              <Chip key={n} active={line.note.toLowerCase().includes(n.toLowerCase())} onClick={() => toggleQuick(n)}>
                {n}
              </Chip>
            ))}
          </div>
          {line.q > 1 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Esta modificación aplica a los {line.q}.{' '}
              <button className="font-semibold text-brick underline underline-offset-2" onClick={onSplit}>
                Aplicar solo a 1
              </button>
            </p>
          )}
          <div className="mt-2.5 flex justify-end gap-2">
            <Button variant="danger" size="touch-sm" onClick={removeMods}>
              Quitar modificación
            </Button>
            <Button variant="olive" size="touch-sm" onClick={() => onPatch({ editing: false })}>
              <Icon name="check" />
              Listo
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
