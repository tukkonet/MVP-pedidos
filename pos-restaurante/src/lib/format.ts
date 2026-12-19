export const MIN = 60_000

export const money = (n: number) => '$' + Math.round(n).toLocaleString('es-CO')
export const pad2 = (n: number) => String(n).padStart(2, '0')

export const hhmm = (t: number | Date) => {
  const d = new Date(t)
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes())
}
export const dmy = (t: number) => {
  const d = new Date(t)
  return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear()
}
export const ymd = (t: number) => {
  const d = new Date(t)
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate())
}
export const todayKey = () => new Date().toDateString()

export const sum = <T>(a: T[], f: (x: T) => number) => a.reduce((s, x) => s + f(x), 0)

/** Hora legible para gráficas: "9 a. m." */
export const hourLabel = (h: number) =>
  h === 0 ? '12 a. m.' : h < 12 ? `${h} a. m.` : h === 12 ? '12 p. m.' : `${h - 12} p. m.`

/** Solo dígitos de un texto como "$12.000" → 12000 ('' si está vacío) */
export const digits = (s: string): number | '' => {
  const d = s.replace(/\D/g, '')
  return d ? Number(d) : ''
}

/** Generador pseudoaleatorio determinista (para los datos de ejemplo) */
export function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
