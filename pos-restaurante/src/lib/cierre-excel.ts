import type { Workbook, Worksheet } from 'exceljs'
import { product } from '@/data/menu'
import type { Config, Order } from '@/types'
import { dmy, hhmm, hourLabel, sum, ymd } from './format'
import { extraLabels, itemCount, payMethods, payParts, orderTitle, subtotal } from './orders'
import { dayStats } from './stats'

const MONEY = '"$"#,##0'
const INK = 'FF30271E'
const OLIVE = 'FF536240'
const KRAFT = 'FFEFE6D6'

/**
 * Cierre de caja en Excel: los mismos datos del ticket de cierre
 * más el detalle de ventas por hora y de cada pedido cobrado.
 * exceljs es pesado, así que se carga solo al descargar.
 */
export async function downloadCierreExcel(orders: Order[], config: Config, at = Date.now()) {
  const mod = await import('exceljs')
  const ExcelJS = (mod as unknown as { default?: typeof mod }).default ?? mod
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Tukko'
  wb.created = new Date(at)

  const d = dayStats(orders, config)
  cierreSheet(wb, d, config, at)
  hoursSheet(wb, d)
  ordersSheet(wb, d.paid)

  const buf = await wb.xlsx.writeBuffer()
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `cierre-caja-${ymd(at)}.xlsx`
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    URL.revokeObjectURL(a.href)
    a.remove()
  }, 5000)
}

type Stats = ReturnType<typeof dayStats>

/** Fila de encabezado de una tabla: fondo oliva y letra clara */
function headRow(ws: Worksheet, values: string[]) {
  const r = ws.addRow(values)
  r.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFAF0' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: OLIVE } }
  })
  return r
}

/** Fila de total: negrita con línea arriba */
function totalRow(ws: Worksheet, values: (string | number)[]) {
  const r = ws.addRow(values)
  r.eachCell((c) => {
    c.font = { bold: true }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: KRAFT } }
    c.border = { top: { style: 'medium', color: { argb: INK } } }
  })
  return r
}

function section(ws: Worksheet, title: string) {
  ws.addRow([])
  ws.addRow([title]).font = { bold: true, size: 12, color: { argb: INK } }
}

function cierreSheet(wb: Workbook, d: Stats, c: Config, at: number) {
  const ws = wb.addWorksheet('Cierre de caja', { views: [{ showGridLines: false }] })
  ws.columns = [{ width: 30 }, { width: 14 }, { width: 18 }]

  ws.addRow([c.name]).font = { bold: true, size: 16 }
  ws.addRow([`NIT ${c.nit}`])
  ws.addRow([c.address])
  ws.addRow([`Tel. ${c.phone}`])
  ws.addRow([])
  ws.addRow(['CIERRE DE CAJA']).font = { bold: true, size: 14, color: { argb: OLIVE } }
  ws.addRow(['Fecha', dmy(at)])
  ws.addRow(['Hora', hhmm(at)])

  section(ws, 'Resumen')
  ws.addRow(['Pedidos cobrados', d.n])
  const rec = ws.addRow(['Recaudado', '', d.sales])
  rec.font = { bold: true, size: 13 }
  rec.getCell(3).numFmt = MONEY

  section(ws, 'Por medio de pago')
  headRow(ws, ['Medio de pago', 'Pedidos', 'Valor'])
  d.methods.forEach((m) => (ws.addRow([m.name, m.n, m.value]).getCell(3).numFmt = MONEY))
  totalRow(ws, ['Total', d.n, d.sales]).getCell(3).numFmt = MONEY

  section(ws, 'Por mesero')
  headRow(ws, ['Mesero', 'Pedidos', 'Valor'])
  d.waiters.forEach((w) => (ws.addRow([w.name, w.n, w.value]).getCell(3).numFmt = MONEY))
  totalRow(ws, ['Total', d.n, d.sales]).getCell(3).numFmt = MONEY

  section(ws, 'Por tipo de pedido')
  headRow(ws, ['Tipo', 'Pedidos', 'Valor'])
  d.types.forEach((t) => (ws.addRow([t.name, t.n, t.value]).getCell(3).numFmt = MONEY))
  totalRow(ws, ['Total', d.n, d.sales]).getCell(3).numFmt = MONEY

  section(ws, 'Indicadores')
  ws.addRow(['Ticket promedio', '', Math.round(d.avg)]).getCell(3).numFmt = MONEY
  ws.addRow(['Tiempo prom. preparación (min)', '', Math.round(d.avgPrep * 10) / 10]).getCell(3).numFmt = '0.0'
  ws.addRow(['Pedidos cancelados', d.cancelled])
  ws.addRow(['Pedidos abiertos', d.open, d.openValue]).getCell(3).numFmt = MONEY

  ws.addRow([])
  ws.addRow([])
  ws.addRow(['Firma cajero:', '______________________________'])
}

function hoursSheet(wb: Workbook, d: Stats) {
  const ws = wb.addWorksheet('Ventas por hora')
  ws.columns = [{ width: 14 }, { width: 12 }, { width: 16 }]
  headRow(ws, ['Hora', 'Pedidos', 'Ventas'])
  d.hours.forEach(([h, v]) => {
    const n = d.paid.filter((o) => new Date(o.paidAt!).getHours() === h).length
    ws.addRow([hourLabel(h), n, v]).getCell(3).numFmt = MONEY
  })
  totalRow(ws, ['Total', d.n, d.sales]).getCell(3).numFmt = MONEY
  ws.views = [{ state: 'frozen', ySplit: 1 }]
}

function ordersSheet(wb: Workbook, paid: Order[]) {
  const ws = wb.addWorksheet('Pedidos cobrados')
  ws.columns = [
    { width: 9 },
    { width: 9 },
    { width: 9 },
    { width: 28 },
    { width: 12 },
    { width: 12 },
    { width: 44 },
    { width: 10 },
    { width: 14 },
    { width: 13 },
    { width: 12 },
    { width: 14 },
  ]
  headRow(ws, ['Pedido', 'Creado', 'Pagado', 'Mesa / cliente', 'Tipo', 'Mesero', 'Detalle', 'Productos', 'Medio de pago', 'Recibido', 'Cambio', 'Total'])
  ;[...paid]
    .sort((a, b) => a.paidAt! - b.paidAt!)
    .forEach((o) => {
      const detail = o.items
        .map((i) => [`${i.q}× ${product(i.pid).name}`, ...extraLabels(i)].join(' '))
        .join(', ')
      const cash = payParts(o).filter((p) => p.received != null)
      const r = ws.addRow([
        o.id,
        hhmm(o.createdAt),
        hhmm(o.paidAt!),
        orderTitle(o),
        o.type,
        o.waiter,
        detail,
        itemCount(o),
        payMethods(o).join(' + ') + (payParts(o).length > 1 ? ` (${payParts(o).length} personas)` : ''),
        cash.length ? sum(cash, (p) => p.received!) : null,
        cash.length ? sum(cash, (p) => p.change) : null,
        subtotal(o),
      ])
      ;[10, 11, 12].forEach((k) => (r.getCell(k).numFmt = MONEY))
    })
  const t = totalRow(ws, ['Total', '', '', `${paid.length} pedidos`, '', '', '', paid.reduce((s, o) => s + itemCount(o), 0), '', '', '', paid.reduce((s, o) => s + subtotal(o), 0)])
  t.getCell(12).numFmt = MONEY
  ws.views = [{ state: 'frozen', ySplit: 1 }]
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 12 } }
}
