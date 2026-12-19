import { extra, product } from '@/data/menu'
import type { Config, Order, TicketSpec } from '@/types'
import { dmy, hhmm, money, sum, ymd } from './format'
import { mergeItems, subtotal, tipFor } from './orders'
import type { ItemInput } from '@/types'
import { dayStats } from './stats'

export interface Row {
  text: string
  size: 1 | 2
  bold: boolean
}

const MM = 72 / 25.4

/**
 * Geometría del papel térmico. Área imprimible estándar: 72 mm en papel de
 * 80 mm y 48 mm en papel de 58 mm, con 48 y 32 columnas (1,5 mm por carácter).
 */
export function geom(paper: number) {
  const W = paper * MM
  const printable = (paper === 80 ? 72 : 48) * MM
  const mg = (W - printable) / 2
  const cols = paper === 80 ? 48 : 32
  const fs = printable / (cols * 0.6)
  return { W, mg, cols, fs, lh: fs * 1.25, top: 3 * MM, bottom: 12 * MM }
}

/** Deja solo caracteres que la impresora (WinAnsi) entiende */
const clean = (s: string) =>
  String(s ?? '')
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/\t/g, ' ')
    .replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '?')

function wrap(s: string, w: number) {
  const out: string[] = []
  for (const para of clean(s).split('\n')) {
    let line = ''
    for (let word of para.split(' ').filter(Boolean)) {
      while (word.length > w) {
        if (line) {
          out.push(line)
          line = ''
        }
        out.push(word.slice(0, w))
        word = word.slice(w)
      }
      if (!word) continue
      if (!line) line = word
      else if (line.length + 1 + word.length <= w) line += ' ' + word
      else {
        out.push(line)
        line = word
      }
    }
    out.push(line)
  }
  return out
}

const activeExtras = (i: ItemInput) => (i.extras ?? []).filter((e) => e.q > 0)

type Opt = { size?: 1 | 2; bold?: boolean; align?: 'l' | 'c' | 'r' }

function writer(cols: number) {
  const rows: Row[] = []
  const t = {
    rows,
    add(text: string, o: Opt = {}) {
      const sz = o.size ?? 1
      const w = Math.floor(cols / sz)
      for (const p of wrap(text, w)) {
        const pad = o.align === 'c' ? Math.floor((w - p.length) / 2) : o.align === 'r' ? w - p.length : 0
        rows.push({ text: ' '.repeat(Math.max(0, pad)) + p, size: sz, bold: !!o.bold })
      }
    },
    lr(l: string, r: string, o: Opt = {}) {
      l = clean(l)
      r = clean(r)
      const sz = o.size ?? 1
      const w = Math.floor(cols / sz)
      if (l.length + r.length + 1 > w) {
        t.add(l, o)
        t.add(r, { ...o, align: 'r' })
      } else rows.push({ text: l + ' '.repeat(w - l.length - r.length) + r, size: sz, bold: !!o.bold })
    },
    item(prefix: string, name: string, right = '', o: Opt = {}) {
      const ind = prefix.length
      const avail = cols - ind - (right ? right.length + 1 : 0)
      wrap(name, Math.max(6, avail)).forEach((p, i) => {
        let s = (i ? ' '.repeat(ind) : prefix) + p
        if (i === 0 && right) s = s.padEnd(cols - right.length) + right
        rows.push({ text: s, size: 1, bold: !!o.bold })
      })
    },
    /** Fila ya armada, recortada al ancho del papel */
    raw(text: string, bold = false) {
      rows.push({ text: clean(text).slice(0, cols), size: 1, bold })
    },
    rule(ch = '-') {
      rows.push({ text: ch.repeat(cols), size: 1, bold: false })
    },
    blank() {
      rows.push({ text: '', size: 1, bold: false })
    },
  }
  return t
}

/**
 * Arma el ticket línea por línea con el ancho estándar de las impresoras POS:
 * 48 columnas en papel de 80 mm y 32 en 58 mm (fuente A, 12×24 puntos).
 * Las filas de tamaño 2 equivalen al modo doble alto/ancho (ESC ! 0x30).
 */
export function ticketRows(spec: TicketSpec, orders: Order[], c: Config): Row[] {
  const g = geom(c.paper)
  const W = g.cols
  const wide = W >= 42
  const t = writer(W)
  const at = spec.at
  const o = spec.id != null ? orders.find((x) => x.id === spec.id) : undefined

  /** Encabezado del negocio, centrado */
  const header = (full: boolean) => {
    t.add(c.name.toUpperCase(), { align: 'c', bold: true, size: c.name.length <= W / 2 ? 2 : 1 })
    if (full) {
      if (c.nit) t.add('NIT ' + c.nit, { align: 'c' })
      if (c.address) t.add(c.address, { align: 'c' })
      if (c.phone) t.add('Tel. ' + c.phone, { align: 'c' })
    }
  }
  const where = (x: Order) => (x.type === 'Mesa' ? x.table! : x.type)

  if ((spec.doc === 'comanda' || spec.doc === 'adicion' || spec.doc === 'modificacion' || spec.doc === 'anulacion') && o) {
    // ---------- COMANDA DE COCINA ----------
    header(false)
    const kitchenTitle = { comanda: 'COMANDA DE COCINA', adicion: 'ADICION A COMANDA', modificacion: 'COMANDA DE COCINA', anulacion: 'ANULACION DE COMANDA' }
    t.add(kitchenTitle[spec.doc], {
      align: 'c',
      bold: true,
    })
    if (spec.reprint) t.add('** REIMPRESION **', { align: 'c' })
    t.rule('=')
    t.add(where(o).toUpperCase(), { size: 2, bold: true, align: 'c' })
    if (spec.doc === 'adicion') t.add('>>> ADICION <<<', { size: 2, bold: true, align: 'c' })
    if (spec.doc === 'anulacion') t.add('>>> NO PREPARAR <<<', { size: 2, bold: true, align: 'c' })
    // Pedido cambiado: cocina debe reemplazar la comanda anterior por esta
    if (spec.doc === 'modificacion') {
      t.add('PEDIDO MODIFICADO', { size: 2, bold: true, align: 'c' })
      t.add('Reemplaza la comanda anterior', { align: 'c' })
    } else if (spec.doc === 'comanda' && o.modified) t.add('(PEDIDO MODIFICADO)', { align: 'c', bold: true })
    t.rule('-')
    t.lr('Pedido: #' + o.id, dmy(at) + ' ' + hhmm(at))
    t.lr('Mesero: ' + o.waiter, wide ? 'Tipo: ' + o.type : '')
    if (o.customer && o.type !== 'Mesa') {
      t.add('Cliente: ' + o.customer.name)
      if (o.customer.phone) t.add('Tel: ' + o.customer.phone)
      if (o.customer.address) t.add('Dir: ' + o.customer.address)
    }
    t.rule('=')
    t.add('CANT  PRODUCTO', { bold: true })
    t.rule('-')
    const its = mergeItems(spec.doc === 'adicion' ? o.items.filter((i) => i.round === spec.round) : o.items)
    its.forEach((i, k) => {
      if (k > 0) t.rule('.')
      t.item(String(i.q).padStart(3) + '   ', product(i.pid).name.toUpperCase(), '', { bold: true })
      activeExtras(i).forEach((e) => t.item('        ', `+ ${e.q} ${extra(e.id).name.toUpperCase()}`))
      if (i.note?.trim()) t.item('        ', `* ${i.note.trim().toUpperCase()}`)
    })
    t.rule('-')
    t.lr('TOTAL PRODUCTOS', String(sum(its, (i) => i.q)), { bold: true })
    const notes = spec.doc === 'adicion' ? o.roundNotes[spec.round!] : o.notes
    if (spec.doc === 'anulacion') {
      t.rule('=')
      t.add('MOTIVO DE ANULACION:', { bold: true })
      t.add(o.cancelReason.toUpperCase())
    } else if (notes) {
      t.rule('=')
      t.add('OBSERVACIONES:', { bold: true })
      t.add(notes.toUpperCase())
    }
    t.rule('=')
    t.add('Impreso ' + dmy(at) + ' ' + hhmm(at), { align: 'c' })
  } else if ((spec.doc === 'recibo' || spec.doc === 'precuenta') && o) {
    // ---------- RECIBO / PRE-CUENTA ----------
    const pay = spec.doc === 'recibo' ? o.payment : null
    const sub = subtotal(o)
    const chosen = spec.tipAmount != null
    const pct = pay ? pay.tipPct : chosen ? spec.tipPct : c.tipPct
    const tip = pay ? pay.tip : chosen ? spec.tipAmount! : tipFor(sub, c.tipPct)
    const total = sub + tip

    header(true)
    t.rule('=')
    t.add(spec.doc === 'recibo' ? 'RECIBO DE PAGO' : 'PRE-CUENTA', { align: 'c', bold: true })
    if (o.modified) t.add('(PEDIDO MODIFICADO)', { align: 'c', bold: true })
    if (spec.reprint) t.add('** COPIA **', { align: 'c' })
    t.rule('-')
    t.lr('Pedido: #' + o.id, dmy(at) + ' ' + hhmm(at))
    t.lr(o.type === 'Mesa' ? 'Mesa: ' + o.table : o.type, 'Mesero: ' + o.waiter)
    if (o.customer && o.type !== 'Mesa') t.add('Cliente: ' + o.customer.name)
    t.rule('=')

    // Tabla de productos: 4 columnas en 80 mm, 2 líneas por producto en 58 mm
    const [QW, UW, TW] = [5, 10, 11]
    const DW = W - QW - UW - TW
    if (wide) t.raw('CANT'.padEnd(QW) + 'DESCRIPCION'.padEnd(DW) + 'V.UNIT'.padStart(UW) + 'TOTAL'.padStart(TW), true)
    else t.lr('DESCRIPCION', 'TOTAL', { bold: true })
    t.rule('-')
    const line = (q: string, desc: string, unit: number, tot: number) => {
      if (wide) {
        const parts = wrap(desc, DW - 1)
        parts.forEach((p, k) =>
          t.raw(k === 0 ? q.padEnd(QW) + p.padEnd(DW) + money(unit).padStart(UW) + money(tot).padStart(TW) : ' '.repeat(QW) + p),
        )
      } else if (q) {
        t.item('', desc)
        t.lr(`  ${q} x ${money(unit)}`, money(tot))
      } else t.lr(desc, money(tot))
    }
    mergeItems(o.items).forEach((i) => {
      const p = product(i.pid)
      line(String(i.q), p.name, p.price, p.price * i.q)
      activeExtras(i).forEach((e) => {
        const ex = extra(e.id)
        // Adicional con sangría bajo su plato
        if (ex.price) line('', `  + ${e.q * i.q} ${ex.name}`, ex.price, ex.price * e.q * i.q)
      })
    })
    t.rule('-')
    const right = (l: string, v: string, o2: Opt = {}) => t.lr(wide ? ' '.repeat(W - 30) + l : l, v, o2)
    right('SUBTOTAL', money(sub))
    if (tip) right(`PROPINA ${pay || chosen ? 'VOLUNTARIA' : 'SUGERIDA'}${pct ? ` ${pct}%` : ''}`, money(tip))
    t.rule('=')
    t.lr('TOTAL', money(total), { size: 2, bold: true })
    t.rule('=')
    if (pay) {
      t.lr('Forma de pago:', pay.method)
      if (pay.received) {
        t.lr('Recibido:', money(pay.received))
        t.lr('Cambio:', money(pay.change))
      }
      if (pay.split > 1) t.lr(`Dividido entre ${pay.split}:`, money(Math.ceil(total / pay.split)) + ' c/u')
      t.rule('-')
    } else if (tip) {
      t.lr('Total sin propina:', money(sub))
      t.rule('-')
    }
    t.add('¡Gracias por su visita!', { align: 'c', bold: true })
    t.add('La propina es voluntaria.', { align: 'c' })
    t.add('Documento no valido como factura electronica.', { align: 'c' })
  } else if (spec.doc === 'cierre') {
    // ---------- CIERRE DE CAJA ----------
    const d = dayStats(orders, c)
    header(true)
    t.rule('=')
    t.add('CIERRE DE CAJA', { align: 'c', bold: true })
    t.lr('Fecha: ' + dmy(at), 'Hora: ' + hhmm(at))
    t.rule('=')
    t.lr('Pedidos cobrados', String(d.n))
    t.lr('Ventas (sin propina)', money(d.sales))
    t.lr('Propinas', money(d.tips))
    t.rule('-')
    t.lr('RECAUDADO', money(d.sales + d.tips), { bold: true, size: 2 })
    t.rule('=')
    t.add('POR MEDIO DE PAGO', { bold: true })
    d.methods.forEach((m) => t.lr(`  ${m.name} (${m.n})`, money(m.value)))
    t.rule('-')
    t.add('POR MESERO (SIN PROPINA)', { bold: true })
    d.waiters.forEach((w) => t.lr(`  ${w.name} (${w.n})`, money(w.value)))
    t.rule('-')
    t.lr('Ticket promedio', money(d.avg))
    t.lr('Tiempo prom. preparacion', d.avgPrep.toFixed(1).replace('.', ',') + ' min')
    t.lr('Pedidos cancelados', String(d.cancelled))
    t.lr('Pedidos abiertos', `${d.open} (${money(d.openValue)})`)
    t.rule('=')
    t.blank()
    t.blank()
    t.add('Firma cajero: ' + '_'.repeat(Math.max(10, W - 18)), { align: 'c' })
  }
  return t.rows
}

export const ticketFileName = (s: TicketSpec) =>
  s.doc === 'cierre'
    ? `cierre-caja-${ymd(s.at)}.pdf`
    : `${s.doc}-${s.id}${s.doc === 'adicion' ? '-' + s.round : ''}.pdf`

const rowHeight = (r: Row, g: ReturnType<typeof geom>) => (r.size === 2 ? g.fs * 2 * 1.15 : g.lh)

/** PDF mínimo de una página con fuente Courier, al alto exacto del ticket */
export function pdfBlob(rows: Row[], paper: number) {
  const g = geom(paper)
  const f = (n: number) => n.toFixed(2)
  const hs = rows.map((r) => rowHeight(r, g))
  const H = g.top + sum(hs, (x) => x) + g.bottom
  let y = g.top
  const ops: string[] = []
  rows.forEach((r, i) => {
    const fz = g.fs * r.size
    const base = y + (hs[i] - fz) / 2 + fz * 0.76
    if (r.text.trim())
      ops.push(`BT /${r.bold ? 'F2' : 'F1'} ${f(fz)} Tf ${f(g.mg)} ${f(H - base)} Td (${r.text.replace(/[\\()]/g, '\\$&')}) Tj ET`)
    y += hs[i]
  })
  const content = ops.join('\n')
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(g.W)} ${f(H)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ]
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'
  const offs: number[] = []
  objs.forEach((o, i) => {
    offs.push(out.length)
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = out.length
  out +=
    `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` +
    offs.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('') +
    `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  const bytes = new Uint8Array(out.length)
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255
  return new Blob([bytes], { type: 'application/pdf' })
}

export function downloadPDF(rows: Row[], paper: number, fileName: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(pdfBlob(rows, paper))
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    URL.revokeObjectURL(a.href)
    a.remove()
  }, 5000)
}

export function openPDF(rows: Row[], paper: number, fileName: string) {
  const u = URL.createObjectURL(pdfBlob(rows, paper))
  if (!window.open(u, '_blank')) downloadPDF(rows, paper, fileName)
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Imprime el ticket al tamaño exacto del rollo térmico */
export function printTicket(rows: Row[], paper: number) {
  const g = geom(paper)
  const heightMm = Math.ceil((g.top + sum(rows, (r) => rowHeight(r, g)) + g.bottom) / MM)
  let area = document.getElementById('printarea')
  if (!area) {
    area = document.createElement('div')
    area.id = 'printarea'
    document.body.appendChild(area)
  }
  let style = document.getElementById('pagestyle')
  if (!style) {
    style = document.createElement('style')
    style.id = 'pagestyle'
    document.head.appendChild(style)
  }
  area.innerHTML =
    `<div style="font-family:'Courier New',Courier,monospace;color:#151515;font-size:${g.fs.toFixed(2)}pt;width:${paper}mm;padding:4mm ${(g.mg / MM).toFixed(1)}mm 10mm">` +
    rows
      .map(
        (r) =>
          `<div style="white-space:pre;line-height:${r.size === 2 ? 1.15 : 1.25};min-height:${r.size === 2 ? 1.15 : 1.25}em;${r.size === 2 ? 'font-size:2em;' : ''}${r.bold ? 'font-weight:700;' : ''}">${escapeHtml(r.text)}</div>`,
      )
      .join('') +
    '</div>'
  style.textContent = `@page{size:${paper}mm ${heightMm}mm;margin:0}`
  window.print()
}
