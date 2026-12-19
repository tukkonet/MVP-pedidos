import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TicketSpec } from '@/types'

export type View = 'new' | 'board' | 'tables'

export type Modal =
  | { kind: 'add'; id: number }
  | { kind: 'modify'; id: number }
  | { kind: 'detail'; id: number }
  | { kind: 'pay'; id: number }
  | { kind: 'cancel'; id: number }
  | { kind: 'ticket'; spec: TicketSpec }
  | { kind: 'settings' }
  | { kind: 'addTable' }

type Entry = Modal & { key: number }

interface UiState {
  view: View
  query: string
  /** Pila de ventanas: la última es la visible; "Volver" regresa a la anterior */
  modals: Entry[]
  sim: boolean
  /** Reloj compartido para temporizadores (se actualiza cada 10 s) */
  now: number
  /** Mesero que usa este dispositivo ('' = sin elegir) */
  me: string
  /** Mostrar solo los pedidos del mesero de este dispositivo */
  onlyMine: boolean
  /** Modo de edición del plano de mesas (quitar mesas libres) */
  editTables: boolean
  /** Mesa preseleccionada en la pestaña Nuevo pedido */
  newTable?: string
  /** Cambia para empezar un pedido en blanco */
  newKey: number

  setView: (v: View) => void
  setQuery: (q: string) => void
  /** Reemplaza todas las ventanas abiertas por esta */
  open: (m: Modal) => void
  /** Abre una ventana encima de la actual */
  push: (m: Modal) => void
  /** Cierra la ventana visible y vuelve a la anterior */
  back: () => void
  closeAll: () => void
  setSim: (on: boolean) => void
  tick: () => void
  setMe: (name: string) => void
  setOnlyMine: (on: boolean) => void
  setEditTables: (on: boolean) => void
  /** Va a la pestaña Nuevo pedido con el formulario en blanco (y la mesa, si viene) */
  startOrder: (table?: string) => void
}

let key = 0

export const useUi = create<UiState>()(
  persist(
    (set) => ({
      view: 'new',
      query: '',
      modals: [],
      sim: false,
      now: Date.now(),
      me: '',
      onlyMine: false,
      editTables: false,
      newKey: 0,

      setView: (view) => set({ view, editTables: false }),
      setQuery: (query) => set({ query }),
      open: (m) => set({ modals: [{ ...m, key: ++key }] }),
      push: (m) => set((s) => ({ modals: [...s.modals, { ...m, key: ++key }] })),
      back: () => set((s) => ({ modals: s.modals.slice(0, -1) })),
      closeAll: () => set({ modals: [] }),
      setSim: (sim) => set({ sim }),
      tick: () => set({ now: Date.now() }),
      setMe: (me) => set((s) => ({ me, onlyMine: me ? s.onlyMine : false })),
      setOnlyMine: (onlyMine) => set({ onlyMine }),
      setEditTables: (editTables) => set({ editTables }),
      startOrder: (newTable) => set((s) => ({ view: 'new', newTable, newKey: s.newKey + 1, editTables: false })),
    }),
    {
      name: 'pos-restaurante-dispositivo',
      // Solo se recuerda quién usa este dispositivo y su filtro
      partialize: ({ me, onlyMine }) => ({ me, onlyMine }),
    },
  ),
)

/** ¿El pedido se muestra con el filtro "Mis mesas"? */
export const visibleFor = (waiter: string, me: string, onlyMine: boolean) => !onlyMine || !me || waiter === me
