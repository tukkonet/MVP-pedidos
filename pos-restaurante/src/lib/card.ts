import type { CardInfo } from '@/types'

export interface CardDraft {
  number: string
  holder: string
  expiry: string
  cvv: string
  installments: number
}

export const emptyCard: CardDraft = { number: '', holder: '', expiry: '', cvv: '', installments: 1 }

export const only = (s: string, max: number) => s.replace(/\D/g, '').slice(0, max)

export const brandOf = (n: string) =>
  /^4/.test(n) ? 'Visa' : /^(5[1-5]|2[2-7])/.test(n) ? 'Mastercard' : /^3[47]/.test(n) ? 'Amex' : 'Tarjeta'

/** Mensaje de error, o '' si los datos están completos */
export function cardError(c: CardDraft) {
  const amex = brandOf(c.number) === 'Amex'
  if (c.number.length !== (amex ? 15 : 16)) return 'Revisa el número de la tarjeta.'
  if (!c.holder.trim()) return 'Escribe el nombre del titular.'
  const month = Number(c.expiry.slice(0, 2))
  if (c.expiry.length !== 4 || month < 1 || month > 12) return 'Revisa la fecha de vencimiento (MM/AA).'
  // Vence al terminar el mes impreso en la tarjeta
  if (new Date(2000 + Number(c.expiry.slice(2)), month, 1) <= new Date()) return 'La tarjeta está vencida.'
  if (c.cvv.length !== (amex ? 4 : 3)) return 'Revisa el código de seguridad.'
  return ''
}

/** Lo único que se guarda del pago: nunca el número completo ni el CVV */
export const cardInfo = (c: CardDraft): CardInfo => ({
  brand: brandOf(c.number),
  last4: c.number.slice(-4),
  holder: c.holder.trim(),
  installments: c.installments,
})
