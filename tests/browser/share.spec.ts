import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
async function savedReceipt(page: Page) {
  await page.goto('/')
  await page
    .getByRole('textbox', { name: '金額または計算式' })
    .fill('8000+2000')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await page.getByLabel('ちょっとメモ').fill('ランチ代')
  await page
    .getByRole('button', { name: 'この計算を保存', exact: true })
    .click()
  await page.getByRole('button', { name: '保存した計算' }).click()
}
test('native share receives saved receipt, not newly changed calculator settings', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => true,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => {
        sessionStorage.setItem('test-shared', JSON.stringify(data))
      },
    })
  })
  await savedReceipt(page)
  await page.getByRole('button', { name: '計算する', exact: true }).click()
  await page.getByRole('button', { name: '税率・手数料の条件を変更' }).click()
  await page.getByLabel('税率', { exact: true }).fill('8')
  await page.getByRole('button', { name: '条件を反映' }).click()
  await page.getByRole('button', { name: '保存した計算' }).click()
  await page.getByRole('button', { name: '共有', exact: true }).click()
  const data = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem('test-shared')!),
  )
  expect(data.title).toBe('ランチ代')
  expect(data.text).toContain('計算式: 8000+2000')
  expect(data.text).toContain('税金（10%）: ¥1,000')
  expect(data.text).toContain('税込み金額: ¥11,000')
  expect(data.text).toContain('カード手数料（3.5%・上乗せ）: ¥385')
  expect(data.text).toContain('カード払い: ¥11,385')
  expect(data.text).not.toContain('8%')
  await expect(
    page.getByRole('dialog', { name: '計算を共有' }),
  ).not.toBeVisible()
})

test('unsupported native share offers exact receipt text and copy', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: undefined,
    })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          sessionStorage.setItem('test-copied', text)
        },
      },
    })
  })
  await savedReceipt(page)
  await page.getByRole('button', { name: '共有', exact: true }).click()
  await expect(page.getByRole('dialog', { name: '計算を共有' })).toBeVisible()
  const text = await page
    .getByRole('textbox', { name: '共有する明細' })
    .inputValue()
  expect(text).toContain('計算結果: ¥10,000（税抜き入力）')
  await page.getByRole('button', { name: 'コピー', exact: true }).click()
  expect(await page.evaluate(() => sessionStorage.getItem('test-copied'))).toBe(
    text,
  )
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText(
    'コピーしました',
  )
  await page.screenshot({
    path: `test-results/${test.info().project.name}-share-copy.png`,
  })
})

test('native share cancellation does not copy or show an error', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => true,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async () => {
        throw new DOMException('cancelled', 'AbortError')
      },
    })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          sessionStorage.setItem('test-copied', 'unexpected')
        },
      },
    })
  })
  await savedReceipt(page)
  await page.getByRole('button', { name: '共有', exact: true }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()
  expect(
    await page.evaluate(() => sessionStorage.getItem('test-copied')),
  ).toBeNull()
  await expect(page.locator('.toast')).toHaveText('')
  await expect(page.locator('.share-dialog [role="status"]')).toHaveText('')
})

test('share failure and denied clipboard still allow manual text copying', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => true,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async () => {
        throw new DOMException('denied', 'NotAllowedError')
      },
    })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          throw new DOMException('denied', 'NotAllowedError')
        },
      },
    })
  })
  await savedReceipt(page)
  await page.getByRole('button', { name: '共有', exact: true }).click()
  await page.getByRole('button', { name: 'コピー', exact: true }).click()
  await expect(page.getByRole('dialog').getByRole('status')).toContainText(
    '手動でコピー',
  )
  expect(
    await page
      .getByRole('textbox', { name: '共有する明細' })
      .evaluate(
        (element: HTMLTextAreaElement) =>
          element.selectionStart === 0 &&
          element.selectionEnd === element.value.length,
      ),
  ).toBe(true)
})

test('calculator and theme choices omit decorative instructions', async ({
  page,
}) => {
  await page.goto('/')
  for (const text of [
    '＝で計算する',
    '四則演算・括弧もOK',
    'JPY / 日本円',
    'あなたの端末だけに保存',
    'A LITTLE EXTRA, ALL INCLUDED.',
  ])
    await expect(page.getByText(text, { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: '設定', exact: true }).click()
  await expect(page.locator('.theme-option small')).toHaveCount(0)
  await page.screenshot({
    path: `test-results/${test.info().project.name}-clean-settings.png`,
  })
})
