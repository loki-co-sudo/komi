import type { Calculation, Settings } from './calculator'
export type ShareableCalculation = {
  note: string
  expression: string
  settings: Settings
  result: Calculation
}
export function receiptText(entry: ShareableCalculation): string {
  const yen = (value: number) =>
    `¥${new Intl.NumberFormat('ja-JP').format(value)}`
  const { result: r, settings: s } = entry
  return [
    entry.note || '計算の明細',
    `計算式: ${entry.expression}`,
    `計算結果: ${yen(r.amount)}（${s.taxIncluded ? '税込み入力' : '税抜き入力'}）`,
    '',
    `税抜き金額: ${yen(r.base)}`,
    `税金（${s.tax}%）: ${yen(r.tax)}`,
    `税込み金額: ${yen(r.subtotal)}`,
    `カード手数料（${s.fee}%・${s.feeMode === 'add' ? '上乗せ' : '逆算'}）: ${yen(r.fee)}`,
    `カード払い: ${yen(r.total)}`,
    '',
    `端数処理: ${{ floor: '切り捨て', round: '四捨五入', ceil: '切り上げ' }[s.rounding]}${s.feeMode === 'grossup' ? '（逆算手数料は切り上げ）' : ''}`,
  ].join('\n')
}
