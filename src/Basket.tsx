import { useRef, useState } from 'react'
import { Check, Plus, Trash2, X } from 'lucide-react'
import type { Calculation, Settings } from './calculator'
import { basketTotal } from './basket'
import type { BasketDraft } from './basket'
const yen = (amount: number) =>
  `¥${new Intl.NumberFormat('ja-JP').format(amount)}`
type Props = {
  draft: BasketDraft
  onChange: (draft: BasketDraft) => void
  result: Calculation | null
  expression: string
  note: string
  settings: Settings
  onAdded: () => void
}
export default function Basket({
  draft,
  onChange,
  result,
  expression,
  note,
  settings,
  onAdded,
}: Props) {
  const addDialog = useRef<HTMLDialogElement>(null)
  const listDialog = useRef<HTMLDialogElement>(null)
  const [kind, setKind] = useState<'plain' | 'taxed'>('plain')
  const [label, setLabel] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  let total: Calculation | null = null
  let error = ''
  try {
    total = basketTotal(draft)
  } catch (e) {
    error = (e as Error).message
  }
  function add() {
    if (!result || !expression.trim() || draft.items.length >= 50) return
    onChange({
      ...draft,
      ...(draft.items.length === 0
        ? {
            fee: settings.fee,
            feeMode: settings.feeMode,
            rounding: settings.rounding,
          }
        : {}),
      items: [
        ...draft.items,
        {
          id: crypto.randomUUID(),
          label: label.trim() || `料金 ${draft.items.length + 1}`,
          expression,
          kind,
          amount: kind === 'plain' ? result.amount : result.subtotal,
          taxRate: settings.tax,
        },
      ],
    })
    addDialog.current?.close()
    onAdded()
  }
  return (
    <div className="basket-tools">
      <button
        className="text-button"
        disabled={!result || !expression.trim() || draft.items.length >= 50}
        onClick={() => {
          setLabel(note)
          setKind('plain')
          addDialog.current?.showModal()
        }}
      >
        <Plus size={16} />
        一時保存に追加
      </button>
      <button
        className="basket-open"
        onClick={() => {
          setConfirmClear(false)
          listDialog.current?.showModal()
        }}
      >
        合算を見る <span>{draft.items.length}</span>
      </button>
      <dialog ref={addDialog} aria-label="一時保存に追加">
        <div className="dialog-heading">
          <h2>どちらの金額を置いておく？</h2>
          <button
            className="icon-button"
            aria-label="追加を閉じる"
            onClick={() => addDialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <p className="muted">
          選んだ金額をそのまま合算します。カード手数料は合算したあとに付けられます。
        </p>
        <fieldset className="basket-choices">
          <legend>保存する金額</legend>
          <label>
            <input
              type="radio"
              name="basket-kind"
              value="plain"
              checked={kind === 'plain'}
              onChange={() => setKind('plain')}
            />
            <span>
              {settings.taxIncluded ? '入力金額のまま' : '税を足さない'}
              <strong>{result ? yen(result.amount) : '—'}</strong>
            </span>
          </label>
          <label>
            <input
              type="radio"
              name="basket-kind"
              value="taxed"
              checked={kind === 'taxed'}
              onChange={() => setKind('taxed')}
            />
            <span>
              税込みで<strong>{result ? yen(result.subtotal) : '—'}</strong>
            </span>
          </label>
        </fieldset>
        <label className="basket-label">
          料金の名前（任意）
          <input
            maxLength={80}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="席料、ドリンクなど"
          />
        </label>
        <button className="save-button" onClick={add}>
          追加して次の金額へ <Plus size={17} />
        </button>
      </dialog>
      <dialog
        ref={listDialog}
        className="basket-dialog"
        aria-label="一時保存の合算"
      >
        <div className="dialog-heading">
          <div>
            <h2>一時保存の合算</h2>
            <p className="muted">このタブで使う、料金の置き場。</p>
          </div>
          <button
            className="icon-button"
            aria-label="合算を閉じる"
            onClick={() => listDialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        {draft.items.length ? (
          <>
            <ul className="basket-items">
              {draft.items.map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>{item.label}</strong>
                    <small>
                      {item.kind === 'plain'
                        ? '入力金額のまま・税を追加しない'
                        : `税込み ${item.taxRate}%`}{' '}
                      · {item.expression}
                    </small>
                  </div>
                  <b>{yen(item.amount)}</b>
                  <button
                    className="icon-button"
                    aria-label={`${item.label}を一時保存から削除`}
                    onClick={() =>
                      onChange({
                        ...draft,
                        items: draft.items.filter((i) => i.id !== item.id),
                      })
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
            <fieldset className="basket-payment">
              <legend>まとめて支払う方法</legend>
              {(['cash', 'card'] as const).map((payment) => (
                <label key={payment}>
                  <input
                    type="radio"
                    name="basket-payment"
                    checked={draft.payment === payment}
                    onChange={() => onChange({ ...draft, payment })}
                  />
                  {payment === 'cash' ? '現金・手数料なし' : 'カード払い'}
                </label>
              ))}
            </fieldset>
            {draft.payment === 'card' && (
              <div className="basket-fee">
                <label className="basket-label">
                  合算のカード手数料率（%）
                  <input
                    inputMode="decimal"
                    maxLength={6}
                    value={draft.fee}
                    onChange={(e) =>
                      onChange({ ...draft, fee: e.target.value })
                    }
                  />
                </label>
                <div className="select-wrap">
                  <label htmlFor="basket-mode">計算方法</label>
                  <select
                    id="basket-mode"
                    value={draft.feeMode}
                    onChange={(e) =>
                      onChange({
                        ...draft,
                        feeMode: e.target.value as Settings['feeMode'],
                      })
                    }
                  >
                    <option value="add">上乗せ</option>
                    <option value="grossup">受取額から逆算</option>
                  </select>
                </div>
                <div className="select-wrap">
                  <label htmlFor="basket-round">端数処理</label>
                  <select
                    id="basket-round"
                    value={draft.rounding}
                    onChange={(e) =>
                      onChange({
                        ...draft,
                        rounding: e.target.value as Settings['rounding'],
                      })
                    }
                  >
                    <option value="floor">切り捨て</option>
                    <option value="round">四捨五入</option>
                    <option value="ceil">切り上げ</option>
                  </select>
                </div>
              </div>
            )}
            <div className="basket-totals" aria-live="polite">
              <p>
                置いておいた金額の合計{' '}
                <b data-testid="basket-subtotal">
                  {total ? yen(total.subtotal) : '—'}
                </b>
              </p>
              <p>
                カード手数料 <b>{total ? yen(total.fee) : '—'}</b>
              </p>
              <p className="basket-grand">
                お支払い{' '}
                <strong data-testid="basket-total">
                  {total ? yen(total.total) : '—'}
                </strong>
              </p>
            </div>
            {error && <p role="alert">{error}</p>}
            <p className="muted">
              税は追加しません。カード手数料は合計に一度だけ適用します。
              {draft.payment === 'card' &&
                draft.feeMode === 'grossup' &&
                '逆算手数料は1円未満を切り上げます。'}
            </p>
            {confirmClear ? (
              <div className="basket-clear">
                <p>一時保存をすべて削除しますか？</p>
                <button
                  className="text-button"
                  onClick={() => setConfirmClear(false)}
                >
                  キャンセル
                </button>
                <button
                  className="text-button"
                  onClick={() => {
                    onChange({ ...draft, items: [] })
                    setConfirmClear(false)
                  }}
                >
                  一時保存をすべて削除
                </button>
              </div>
            ) : (
              <button
                className="text-button"
                onClick={() => setConfirmClear(true)}
              >
                <Trash2 size={16} />
                一時保存を空にする
              </button>
            )}
          </>
        ) : (
          <p className="basket-empty">
            金額を計算して「一時保存に追加」から
            <br />
            税なし・税込みを選んで置いておけます。
          </p>
        )}
        <button
          className="save-button"
          onClick={() => listDialog.current?.close()}
        >
          計算に戻る <Check size={17} />
        </button>
      </dialog>
    </div>
  )
}
