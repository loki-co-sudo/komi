import { test, expect } from '@playwright/test'

test('calculator, saved receipt and restoring conditions', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('button', { name: 'この計算を保存', exact: true }),
  ).toBeDisabled()
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('10000')
  await page.getByRole('button', { name: '=', exact: true }).click()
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
  await page.getByRole('button', { name: '税率・手数料の条件を変更' }).click()
  await page.getByLabel('入力金額はすでに税込み').check()
  await page.getByRole('button', { name: '条件を反映' }).click()
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('11000')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await expect(page.getByTestId('total')).toHaveText('11,385')
  await page.getByRole('button', { name: '税率・手数料の条件を変更' }).click()
  await page.getByLabel('計算方法', { exact: true }).selectOption('grossup')
  await page.getByRole('button', { name: '条件を反映' }).click()
  await expect(page.getByTestId('total')).toHaveText('11,399')
})

test('keypad, error recovery, settings and all themes', async ({ page }) => {
  await page.goto('/')
  for (const key of ['1', '0', '0', '+', '2', '0', '0'])
    await page.getByRole('button', { name: key, exact: true }).click()
  await expect(
    page.getByRole('textbox', { name: '金額または計算式' }),
  ).toHaveValue('100+200')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await expect(page.getByTestId('total')).toHaveText('341')
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('1/0')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('0では割れません')
  await expect(
    page.getByRole('button', { name: 'この計算を保存', exact: true }),
  ).toBeDisabled()
  await page.getByRole('button', { name: '入力をクリア' }).click()
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('10000')
  await page.getByRole('button', { name: '=', exact: true }).click()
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
  await page.getByRole('button', { name: '=', exact: true }).click()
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
  await page.getByRole('button', { name: '=', exact: true }).click()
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
  await page.getByRole('button', { name: '=', exact: true }).click()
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

test('three amounts update together, including tax-inclusive and fee-free input', async ({
  page,
}) => {
  await page.goto('/')
  await page
    .getByRole('textbox', { name: '金額または計算式' })
    .fill('8000+2000')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await expect(page.getByTestId('amount-result')).toHaveValue('10000')
  await expect(page.getByTestId('tax-result')).toHaveText('11,000')
  await expect(page.getByTestId('total')).toHaveText('11,385')
  await page.getByRole('button', { name: '税率・手数料の条件を変更' }).click()
  await page.getByLabel('入力金額はすでに税込み').check()
  await page.getByLabel('カード手数料率').fill('0')
  await page.getByRole('button', { name: '条件を反映' }).click()
  await expect(page.getByTestId('amount-result')).toHaveValue('10000')
  await expect(page.getByTestId('tax-result')).toHaveText('10,000')
  await expect(page.getByTestId('total')).toHaveText('10,000')
  await expect(page.getByText('入力は税込み', { exact: true })).toBeVisible()
  await page.getByText('内訳と端数処理を見る', { exact: false }).click()
  await expect(page.locator('.breakdown')).toBeVisible()
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('1/0')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await expect(page.getByTestId('amount-result')).toHaveValue('1/0')
  for (const id of ['tax-result', 'total'])
    await expect(page.getByTestId(id)).toHaveText('—')
})

test('phone layout keeps results and keypad together with touch-sized keys', async ({
  page,
}) => {
  for (const viewport of [
    { width: 375, height: 667 },
    { width: 320, height: 568 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await page.getByRole('textbox', { name: '金額または計算式' }).fill('10000')
    await page.getByRole('button', { name: '=', exact: true }).click()
    await expect(
      page.getByRole('textbox', { name: '金額または計算式' }),
    ).toHaveAttribute('inputmode', 'none')
    for (const id of ['amount-result', 'tax-result', 'total'])
      await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 })
    const keys = page.locator('.keypad button')
    for (const bounds of await keys.evaluateAll((elements) =>
      elements.map((element) => {
        const { width, height } = element.getBoundingClientRect()
        return { width, height }
      }),
    )) {
      expect(bounds.width).toBeGreaterThanOrEqual(44)
      expect(bounds.height).toBeGreaterThanOrEqual(44)
    }
    if (viewport.height >= 667) {
      await expect(
        page.getByRole('button', { name: 'この計算を保存', exact: true }),
      ).toBeInViewport({ ratio: 1 })
      await expect(
        page.getByRole('button', { name: '+', exact: true }),
      ).toBeInViewport({ ratio: 1 })
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    await page.screenshot({
      path: `test-results/${test.info().project.name}-compact-${viewport.width}.png`,
    })
    await page
      .getByRole('textbox', { name: '金額または計算式' })
      .fill('999999999999')
    await page.getByRole('button', { name: '=', exact: true }).click()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    await expect(page.getByTestId('amount-result')).toHaveValue('999999999999')
    for (const id of ['tax-result', 'total']) {
      expect(
        await page
          .getByTestId(id)
          .evaluate((element) => element.scrollWidth <= element.clientWidth),
      ).toBe(true)
    }
  }
})

test('temporary basket mixes untaxed and taxed amounts then switches to card', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('1000')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await page
    .getByRole('button', { name: '一時保存に追加', exact: true })
    .click()
  await page.getByLabel('料金の名前（任意）').fill('席料')
  await page.getByRole('radio', { name: '税を足さない' }).check()
  await page.getByRole('button', { name: '追加して次の金額へ' }).click()
  await expect(
    page.getByRole('textbox', { name: '金額または計算式' }),
  ).toHaveValue('')
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('2000')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await page
    .getByRole('button', { name: '一時保存に追加', exact: true })
    .click()
  await page.getByLabel('料金の名前（任意）').fill('飲食')
  await page.getByRole('radio', { name: '税込みで' }).check()
  await page.getByRole('button', { name: '追加して次の金額へ' }).click()
  await page.getByRole('button', { name: '合算を見る' }).click()
  await expect(page.getByTestId('basket-total')).toHaveText('¥3,200')
  await page.getByRole('radio', { name: 'カード払い', exact: true }).check()
  await expect(page.getByTestId('basket-total')).toHaveText('¥3,312')
  await page.getByLabel('合算のカード手数料率（%）').fill('5')
  await expect(page.getByTestId('basket-total')).toHaveText('¥3,360')
  await page.getByRole('button', { name: '計算に戻る', exact: true }).click()
  await page.reload()
  await page.getByRole('button', { name: '合算を見る' }).click()
  await expect(page.getByTestId('basket-total')).toHaveText('¥3,360')
  await page.getByRole('radio', { name: '現金・手数料なし' }).check()
  await expect(page.getByTestId('basket-total')).toHaveText('¥3,200')
  await page.getByRole('button', { name: '席料を一時保存から削除' }).click()
  await expect(page.getByTestId('basket-total')).toHaveText('¥2,200')
  await page.getByRole('button', { name: '一時保存を空にする' }).click()
  await page
    .getByRole('button', { name: '一時保存をすべて削除', exact: true })
    .click()
  await expect(
    page.getByText('金額を計算して「一時保存に追加」から'),
  ).toBeVisible()
})

test('theme characters stay in the header and are absent from theme choices', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/')
  for (const [theme, name] of [
    ['normal', 'ふつう'],
    ['cute', 'かわいい'],
    ['weird', 'へんなやつ'],
  ]) {
    await page.getByRole('button', { name: '設定', exact: true }).click()
    await expect(page.locator('.theme-options [data-character]')).toHaveCount(0)
    await page.getByRole('button', { name, exact: false }).click()
    await page.getByRole('button', { name: 'この気分でいこう' }).click()
    await expect(
      page.locator(`.header [data-character="${theme}"]`),
    ).toBeInViewport({ ratio: 1 })
    await page.screenshot({
      path: `test-results/${test.info().project.name}-character-${theme}.png`,
    })
  }
})

test('temporary storage failure preserves items in memory and displays notice', async ({
  page,
}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('komi-basket', 'invalid-json')
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (this === sessionStorage)
        throw new DOMException('quota exceeded', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.goto('/')
  await page.getByRole('textbox', { name: '金額または計算式' }).fill('1000')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await page
    .getByRole('button', { name: '一時保存に追加', exact: true })
    .click()
  await page.getByRole('button', { name: '追加して次の金額へ' }).click()
  await expect(page.getByRole('status')).toHaveText(
    '一時保存はこの画面を開いている間だけ保持されます',
  )
  await page.getByRole('button', { name: '合算を見る' }).click()
  await expect(page.getByTestId('basket-total')).toHaveText('¥1,000')
})

test('equals confirms the formula, digits restart and operators continue from the result', async ({
  page,
}) => {
  await page.goto('/')
  const display = page.getByRole('textbox', { name: '金額または計算式' })
  await display.fill('100+200')
  await expect(display).toHaveValue('100+200')
  await expect(page.getByTestId('total')).toHaveText('—')
  await expect(
    page.getByRole('button', { name: 'この計算を保存', exact: true }),
  ).toBeDisabled()
  await expect(
    page.getByRole('button', { name: '一時保存に追加', exact: true }),
  ).toBeDisabled()
  await page.getByRole('button', { name: '=', exact: true }).click()
  await expect(display).toHaveValue('300')
  await expect(page.getByTestId('tax-result')).toHaveText('330')
  await expect(page.getByTestId('total')).toHaveText('341')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await expect(display).toHaveValue('300')
  await page.getByRole('button', { name: '×', exact: true }).click()
  await page.getByRole('button', { name: '2', exact: true }).click()
  await expect(display).toHaveValue('300×2')
  await expect(page.getByTestId('tax-result')).toHaveText('—')
  await page.getByRole('button', { name: '=', exact: true }).click()
  await expect(display).toHaveValue('600')
  await page.getByRole('button', { name: '7', exact: true }).click()
  await expect(display).toHaveValue('7')
  await display.press('Enter')
  await expect(page.getByTestId('total')).toHaveText('7')
  await display.press('+')
  await display.press('3')
  await display.press('=')
  await expect(display).toHaveValue('10')
  await display.press('2')
  await expect(display).toHaveValue('2')
  await display.press('Escape')
  await expect(display).toHaveValue('')
  await expect(page.getByTestId('total')).toHaveText('—')
})

test('saving a confirmed calculation preserves its original formula', async ({
  page,
}) => {
  await page.goto('/')
  const display = page.getByRole('textbox', { name: '金額または計算式' })
  await display.fill('(100+200)*2')
  await display.press('Enter')
  await expect(display).toHaveValue('600')
  await page
    .getByRole('button', { name: 'この計算を保存', exact: true })
    .click()
  await page.getByRole('button', { name: '保存した計算' }).click()
  await expect(page.getByText('(100+200)*2', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'この条件でもう一度' }).click()
  await expect(display).toHaveValue('(100+200)*2')
  await expect(page.getByTestId('total')).toHaveText('—')
  await display.press('Enter')
  await expect(display).toHaveValue('600')
})
