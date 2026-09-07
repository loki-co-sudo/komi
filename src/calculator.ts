import Decimal from 'decimal.js'

export type Settings = {
  tax: string
  fee: string
  taxIncluded: boolean
  feeMode: 'add' | 'grossup'
  rounding: 'floor' | 'round' | 'ceil'
}
export const defaultSettings: Settings = {
  tax: '10',
  fee: '3.5',
  taxIncluded: false,
  feeMode: 'add',
  rounding: 'floor',
}
const roundingModes = {
  floor: Decimal.ROUND_FLOOR,
  round: Decimal.ROUND_HALF_UP,
  ceil: Decimal.ROUND_CEIL,
}

// Recursive descent avoids eval and preserves decimal arithmetic through each operation.
export function evaluate(expression: string): Decimal {
  const source = expression
    .replace(/\s/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
  if (!source || source.length > 200 || /[^\d.+\-*/()]/.test(source))
    throw new Error('金額や計算式を入力してください')
  const tokens = source.match(/\d*\.?\d+|[()+\-*/]/g) ?? []
  if (tokens.join('') !== source) throw new Error('計算式を確認してください')
  let index = 0
  function atom(): Decimal {
    const token = tokens[index++]
    if (token === '+' || token === '-')
      return atom().mul(token === '-' ? -1 : 1)
    if (token === '(') {
      const value = sum()
      if (tokens[index++] !== ')') throw new Error('括弧を閉じてください')
      return value
    }
    if (!token || !/^\d*\.?\d+$/.test(token))
      throw new Error('計算式を確認してください')
    return new Decimal(token)
  }
  function product(): Decimal {
    let value = atom()
    while (tokens[index] === '*' || tokens[index] === '/') {
      const op = tokens[index++]
      const next = atom()
      if (op === '/' && next.isZero()) throw new Error('0では割れません')
      value = op === '*' ? value.mul(next) : value.div(next)
    }
    return value
  }
  function sum(): Decimal {
    let value = product()
    while (tokens[index] === '+' || tokens[index] === '-') {
      const op = tokens[index++]
      const next = product()
      value = op === '+' ? value.add(next) : value.sub(next)
    }
    return value
  }
  const value = sum()
  if (index !== tokens.length || !value.isFinite())
    throw new Error('計算式を確認してください')
  if (value.isNegative()) throw new Error('金額は0円以上にしてください')
  if (value.gt('999999999999'))
    throw new Error('金額が大きすぎます（最大999,999,999,999円）')
  return value
}

function rate(raw: string, maximum: number): Decimal {
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(raw))
    throw new Error('率は小数点以下2桁までの数値にしてください')
  const value = new Decimal(raw)
  if (value.gt(maximum)) throw new Error(`率は0〜${maximum}%で指定してください`)
  return value.div(100)
}

export function calculate(expression: string, settings: Settings) {
  const input = evaluate(expression)
  const taxRate = rate(settings.tax, 100)
  const feeRate = rate(settings.fee, 99.99)
  const mode = roundingModes[settings.rounding]
  const amount = input.toDecimalPlaces(0, mode)
  const tax = (
    settings.taxIncluded
      ? amount.sub(amount.div(taxRate.add(1)))
      : amount.mul(taxRate)
  ).toDecimalPlaces(0, mode)
  const subtotal = settings.taxIncluded ? amount : amount.add(tax)
  const fee = (
    settings.feeMode === 'add'
      ? subtotal.mul(feeRate)
      : subtotal.div(new Decimal(1).sub(feeRate)).sub(subtotal)
  ).toDecimalPlaces(
    0,
    settings.feeMode === 'grossup' ? Decimal.ROUND_CEIL : mode,
  )
  const total = subtotal.add(fee)
  if (total.gt(Number.MAX_SAFE_INTEGER))
    throw new Error(
      '計算結果が大きすぎます。金額または手数料率を小さくしてください',
    )
  return {
    amount: amount.toNumber(),
    base: (settings.taxIncluded ? amount.sub(tax) : amount).toNumber(),
    tax: tax.toNumber(),
    subtotal: subtotal.toNumber(),
    fee: fee.toNumber(),
    total: total.toNumber(),
  }
}
export type Calculation = ReturnType<typeof calculate>
