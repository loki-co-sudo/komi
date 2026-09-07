import { test, expect } from '@playwright/test'

test('calculator, saved receipt and restoring conditions', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('button', { name: 'この計算を保存', exact: true }),
  ).toBeDisabled()
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('10000')
  await expect(page.getByTestId('total')).toHaveText('11,385')
  await page.getByLabel('ちょっとメモ').fill('週末の買いもの')
  await page
    .getByRole('button', { name: 'この計算を保存', exact: true })
    .click()
  await page.getByRole('button', { name: '保存した計算' }).click()
  await expect(
    page.getByRole('heading', { name: '週末の買いもの' }),
  ).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: '保存した計算' }).click()
  await expect(page.getByText('¥11,385', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'この条件でもう一度' }).click()
  await expect(
    page.getByRole('textbox', { name: '金額または計算式' }),
  ).toHaveValue('10000')
  await page.getByLabel('入力金額はすでに税込み').check()
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('11000')
  await expect(page.getByTestId('total')).toHaveText('11,385')
  await page.getByLabel('計算方法', { exact: true }).selectOption('grossup')
  await expect(page.getByTestId('total')).toHaveText('11,399')
})

test('keypad, error recovery, settings and all themes', async ({ page }) => {
  await page.goto('/')
  for (const key of ['1', '0', '0', '+', '2', '0', '0'])
    await page.getByRole('button', { name: key, exact: true }).click()
  await expect(
    page.getByRole('textbox', { name: '金額または計算式' }),
  ).toHaveValue('100+200')
  await expect(page.getByTestId('total')).toHaveText('341')
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('1/0')
  await expect(page.getByRole('alert')).toHaveText('0では割れません')
  await expect(
    page.getByRole('button', { name: 'この計算を保存', exact: true }),
  ).toBeDisabled()
  await page.getByRole('button', { name: '入力をクリア' }).click()
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('10000')
  for (const [name, theme] of [
    ['かわいい', 'cute'],
    ['へんなやつ', 'weird'],
    ['ふつう', 'normal'],
  ]) {
    await page.getByRole('button', { name: '設定', exact: true }).click()
    await page.getByRole('button', { name, exact: false }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await page.getByRole('button', { name: 'この気分でいこう' }).click()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
    await page.screenshot({
      path: `test-results/${test.info().project.name}-${theme}.png`,
      fullPage: true,
    })
  }
  await page.getByRole('button', { name: '設定', exact: true }).click()
  await page.getByLabel('丸め方').selectOption('ceil')
  await page.getByRole('button', { name: 'かわいい', exact: false }).click()
  await page.getByRole('button', { name: 'この気分でいこう' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'cute')
  await page.getByRole('button', { name: '設定', exact: true }).click()
  await expect(page.getByLabel('丸め方')).toHaveValue('ceil')
})

test('deletion with confirmation and empty history', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('50')
  await page
    .getByRole('button', { name: 'この計算を保存', exact: true })
    .click()
  await page.getByRole('button', { name: '保存した計算' }).click()
  await page.getByRole('button', { name: '全件削除', exact: true }).click()
  await page.getByRole('button', { name: 'キャンセル', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'メモなしの計算' }),
  ).toBeVisible()
  await page.getByRole('button', { name: '全件削除', exact: true }).click()
  await page
    .getByRole('button', { name: 'すべて削除する', exact: true })
    .click()
  await expect(
    page.getByRole('heading', { name: 'あとで見返したい金額を、ここに。' }),
  ).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: '保存した計算' }).click()
  await expect(
    page.getByRole('heading', { name: 'あとで見返したい金額を、ここに。' }),
  ).toBeVisible()
})

test('install assets and offline reload', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true)
  const response = await page.request.get('/manifest.webmanifest')
  const manifest = await response.json()
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons).toHaveLength(3)
  for (const icon of manifest.icons)
    expect((await page.request.get(icon.src)).ok()).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('10000')
  await expect(page.getByTestId('total')).toHaveText('11,385')
  await expect(page.getByText('オフラインで利用中')).toBeVisible()
})

test('corrupted and unavailable storage do not break calculation', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('komi-history', '[{"bad":true}]')
    localStorage.setItem('komi-settings', 'broken-json')
    localStorage.setItem('komi-theme', 'unknown')
    Storage.prototype.setItem = () => {
      throw new DOMException('quota exceeded', 'QuotaExceededError')
    }
  })
  await page.goto('/')
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('10000')
  await expect(page.getByTestId('total')).toHaveText('11,385')
  await page
    .getByRole('button', { name: 'この計算を保存', exact: true })
    .click()
  await expect(page.getByRole('status')).toContainText(
    '履歴はこの画面を開いている間だけ',
  )
  await page.getByRole('button', { name: '保存した計算' }).click()
  await expect(page.getByText('¥11,385', { exact: true })).toBeVisible()
})
