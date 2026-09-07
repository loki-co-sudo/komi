import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculate, defaultSettings, evaluate } from '../src/calculator.ts'

test('operator precedence, parentheses, unary signs, and exact decimals', () => {
  assert.equal(evaluate('100+200×3').toString(), '700')
  assert.equal(evaluate('(100+200)÷3').toString(), '100')
  assert.equal(evaluate('0.1+0.2').toString(), '0.3')
  assert.equal(evaluate('10×-2+30').toString(), '10')
})
test('tax and card fee are applied in order', () => {
  assert.deepEqual(calculate('10000', defaultSettings), {
    amount: 10000,
    base: 10000,
    tax: 1000,
    subtotal: 11000,
    fee: 385,
    total: 11385,
  })
})
test('included tax does not add tax twice', () => {
  assert.deepEqual(
    calculate('11000', { ...defaultSettings, taxIncluded: true }),
    {
      amount: 11000,
      base: 10000,
      tax: 1000,
      subtotal: 11000,
      fee: 385,
      total: 11385,
    },
  )
})
test('rounding applies to fractional yen and each charge', () => {
  assert.equal(calculate('105', { ...defaultSettings, fee: '0' }).tax, 10)
  assert.equal(
    calculate('105', { ...defaultSettings, fee: '0', rounding: 'round' }).tax,
    11,
  )
  assert.equal(
    calculate('100.1', {
      ...defaultSettings,
      fee: '0',
      tax: '0',
      rounding: 'ceil',
    }).total,
    101,
  )
})
test('gross-up guarantees net amount with minimum whole-yen total', () => {
  const result = calculate('10000', { ...defaultSettings, feeMode: 'grossup' })
  assert.equal(result.total, 11399)
  assert.ok(result.total * 0.965 >= result.subtotal)
  assert.ok((result.total - 1) * 0.965 < result.subtotal)
})
test('zero, decimal rates and large valid input', () => {
  assert.equal(calculate('0', defaultSettings).total, 0)
  assert.equal(
    calculate('10000', { ...defaultSettings, tax: '8', fee: '3.25' }).total,
    11151,
  )
  assert.ok(
    Number.isSafeInteger(
      calculate('99999999999', {
        ...defaultSettings,
        fee: '99.99',
        feeMode: 'grossup',
      }).total,
    ),
  )
  assert.throws(
    () =>
      calculate('999999999999', {
        ...defaultSettings,
        fee: '99.99',
        feeMode: 'grossup',
      }),
    /計算結果が大きすぎます/,
  )
})
test('rejects malformed expressions, negative amounts and invalid rates', () => {
  for (const value of [
    '1/0',
    '1..2',
    '1+',
    '(2+3',
    '1;alert(1)',
    '-1',
    '1000000000000',
    '2(3)',
    '',
  ])
    assert.throws(() => evaluate(value))
  for (const fee of ['100', '-1', '', '3.555', 'Infinity'])
    assert.throws(() => calculate('100', { ...defaultSettings, fee }))
})

test('temporary basket mixes chosen amounts and charges card fee once', async () => {
  const { basketTotal, emptyBasket } = await import('../src/basket.ts')
  const draft = {
    ...emptyBasket,
    items: [
      {
        id: 'a',
        label: '席料',
        expression: '1000',
        kind: 'plain' as const,
        amount: 1000,
        taxRate: '10',
      },
      {
        id: 'b',
        label: '飲食',
        expression: '2000',
        kind: 'taxed' as const,
        amount: 2200,
        taxRate: '10',
      },
    ],
  }
  assert.equal(basketTotal(draft).total, 3200)
  assert.equal(basketTotal({ ...draft, payment: 'card' }).total, 3312)
  assert.equal(
    basketTotal({ ...draft, payment: 'card', feeMode: 'grossup' }).total,
    3317,
  )
  assert.equal(basketTotal({ ...draft, fee: 'invalid' }).total, 3200)
  assert.throws(() => basketTotal({ ...draft, payment: 'card', fee: '100' }))
})

test('temporary basket validates stored data and rejects oversized sums', async () => {
  const { basketTotal, emptyBasket, validBasket } =
    await import('../src/basket.ts')
  assert.ok(validBasket(emptyBasket))
  assert.equal(validBasket({ ...emptyBasket, items: [{ amount: -1 }] }), false)
  const item = {
    id: 'a',
    label: '',
    expression: '999999999999',
    kind: 'plain' as const,
    amount: 999999999999,
    taxRate: '0',
  }
  assert.throws(
    () => basketTotal({ ...emptyBasket, items: [item, item] }),
    /金額が大きすぎます/,
  )
})

test('share text preserves included tax and gross-up rounding', async () => {
  const { receiptText } = await import('../src/share.ts')
  const settings = {
    ...defaultSettings,
    taxIncluded: true,
    feeMode: 'grossup' as const,
    rounding: 'floor' as const,
  }
  const text = receiptText({
    note: '',
    expression: '11000',
    settings,
    result: calculate('11000', settings),
  })
  assert.match(text, /^計算の明細\n/)
  assert.match(text, /計算結果: ¥11,000（税込み入力）/)
  assert.match(text, /税抜き金額: ¥10,000/)
  assert.match(text, /カード払い: ¥11,399/)
  assert.match(text, /逆算手数料は切り上げ/)
})
