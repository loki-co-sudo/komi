import Decimal from 'decimal.js'
import { calculate } from './calculator'
import type { Settings } from './calculator'
export type BasketItem = {
  id: string
  label: string
  expression: string
  kind: 'plain' | 'taxed'
  amount: number
  taxRate: string
}
export type BasketDraft = {
  items: BasketItem[]
  payment: 'cash' | 'card'
  fee: string
  feeMode: Settings['feeMode']
  rounding: Settings['rounding']
}
export const emptyBasket: BasketDraft = {
  items: [],
  payment: 'cash',
  fee: '3.5',
  feeMode: 'add',
  rounding: 'floor',
}
export function basketTotal(draft: BasketDraft) {
  const sum = draft.items.reduce(
    (value, item) => value.plus(item.amount),
    new Decimal(0),
  )
  return calculate(sum.toFixed(), {
    tax: '0',
    taxIncluded: true,
    fee: draft.payment === 'card' ? draft.fee : '0',
    feeMode: draft.feeMode,
    rounding: draft.rounding,
  })
}
export function validBasket(value: unknown): value is BasketDraft {
  if (!value || typeof value !== 'object') return false
  const d = value as BasketDraft
  return (
    Array.isArray(d.items) &&
    d.items.length <= 50 &&
    ['cash', 'card'].includes(d.payment) &&
    typeof d.fee === 'string' &&
    ['add', 'grossup'].includes(d.feeMode) &&
    ['floor', 'round', 'ceil'].includes(d.rounding) &&
    d.items.every(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.label === 'string' &&
        typeof item.expression === 'string' &&
        typeof item.taxRate === 'string' &&
        ['plain', 'taxed'].includes(item.kind) &&
        Number.isSafeInteger(item.amount) &&
        item.amount >= 0 &&
        item.amount <= Number.MAX_SAFE_INTEGER,
    )
  )
}
export function loadBasket(): BasketDraft {
  try {
    const d: unknown = JSON.parse(
      sessionStorage.getItem('komi-basket') ?? 'null',
    )
    return validBasket(d) ? d : emptyBasket
  } catch {
    return emptyBasket
  }
}
export function storeBasket(draft: BasketDraft) {
  try {
    sessionStorage.setItem('komi-basket', JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}
