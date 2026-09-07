import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Delete,
  History,
  Plus,
  Settings2,
  Trash2,
  X,
} from 'lucide-react'
import { calculate, defaultSettings } from './calculator'
import type { Calculation, Settings } from './calculator'
import { readStored, writeStored } from './storage'
import Basket from './Basket'
import Character from './Character'
import { loadBasket, storeBasket } from './basket'
import './App.css'

type Theme = 'normal' | 'cute' | 'weird'
type Entry = {
  id: string
  expression: string
  note: string
  date: string
  settings: Settings
  result: Calculation
}
const money = (value: number) => new Intl.NumberFormat('ja-JP').format(value)
const themes: { id: Theme; name: string; caption: string; face: string }[] = [
  {
    id: 'normal',
    name: 'ふつう',
    caption: 'すっきり、心地よく。',
    face: '− +',
  },
  { id: 'cute', name: 'かわいい', caption: 'きょうも、まるく。', face: 'ᴗ' },
  {
    id: 'weird',
    name: 'へんなやつ',
    caption: '計算する地球外生命体。',
    face: '◉',
  },
]
const isTheme = (value: unknown): value is Theme =>
  themes.some((theme) => theme.id === value)
function isSettings(value: unknown): value is Settings {
  if (!value || typeof value !== 'object') return false
  const s = value as Settings
  return (
    typeof s.tax === 'string' &&
    typeof s.fee === 'string' &&
    typeof s.taxIncluded === 'boolean' &&
    ['add', 'grossup'].includes(s.feeMode) &&
    ['floor', 'round', 'ceil'].includes(s.rounding)
  )
}
function isHistory(value: unknown): value is Entry[] {
  return (
    Array.isArray(value) &&
    value.length <= 50 &&
    value.every((entry) => {
      if (
        !entry ||
        typeof entry.id !== 'string' ||
        typeof entry.expression !== 'string' ||
        typeof entry.note !== 'string' ||
        typeof entry.date !== 'string' ||
        !isSettings(entry.settings)
      )
        return false
      try {
        return (
          JSON.stringify(calculate(entry.expression, entry.settings)) ===
          JSON.stringify(entry.result)
        )
      } catch {
        return false
      }
    })
  )
}
interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: string }>
}

export default function App() {
  const [theme, setTheme] = useState(() =>
    readStored('komi-theme', 'normal' as Theme, isTheme),
  )
  const [settings, setSettings] = useState(() =>
    readStored('komi-settings', defaultSettings, isSettings),
  )
  const [history, setHistory] = useState(() =>
    readStored('komi-history', [] as Entry[], isHistory),
  )
  const [basket, setBasket] = useState(loadBasket)
  const [expression, setExpression] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [note, setNote] = useState('')
  const [tab, setTab] = useState<'calculator' | 'history'>('calculator')
  const [message, setMessage] = useState('')
  const [install, setInstall] = useState<InstallEvent | null>(null)
  const [offline, setOffline] = useState(!navigator.onLine)
  const [saved, setSaved] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const helpDialog = useRef<HTMLDialogElement>(null)
  const clearDialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const ratesDialog = useRef<HTMLDialogElement>(null)
  let result: Calculation | null = null
  let error = ''
  try {
    if (confirmed && expression.trim()) result = calculate(expression, settings)
  } catch (e) {
    error = (e as Error).message
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        'content',
        { normal: '#f5f4ef', cute: '#fff0f4', weird: '#e4edcc' }[theme],
      )
  }, [theme])
  useEffect(() => {
    const onInstall = (event: Event) => {
      event.preventDefault()
      setInstall(event as InstallEvent)
    }
    const installed = () => setInstall(null)
    const network = () => setOffline(!navigator.onLine)
    window.addEventListener('beforeinstallprompt', onInstall)
    window.addEventListener('appinstalled', installed)
    window.addEventListener('online', network)
    window.addEventListener('offline', network)
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstall)
      window.removeEventListener('appinstalled', installed)
      window.removeEventListener('online', network)
      window.removeEventListener('offline', network)
    }
  }, [])
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(''), 4000)
      return () => clearTimeout(timer)
    }
  }, [message])

  function changeTheme(value: Theme) {
    setTheme(value)
    if (!writeStored('komi-theme', value))
      setMessage('設定はこの画面を開いている間だけ保存されます')
  }
  function changeSettings(value: Settings) {
    setSettings(value)
    if (!writeStored('komi-settings', value))
      setMessage('設定はこの画面を開いている間だけ保存されます')
    setSaved(false)
  }
  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    changeSettings({ ...settings, [key]: value })
  }
  function persist(entries: Entry[]) {
    setHistory(entries)
    if (!writeStored('komi-history', entries))
      setMessage(
        '端末に保存できないため、履歴はこの画面を開いている間だけ残ります',
      )
  }
  function save() {
    if (!result || !expression.trim()) return
    const entry: Entry = {
      id: crypto.randomUUID(),
      expression,
      note: note.trim().slice(0, 80),
      date: new Date().toISOString(),
      settings: { ...settings },
      result,
    }
    persist([entry, ...history].slice(0, 50))
    setSaved(true)
  }
  function confirm() {
    if (expression.trim()) setConfirmed(true)
  }
  function edit(value: string) {
    setExpression(value)
    setConfirmed(false)
    setSaved(false)
  }
  function key(value: string) {
    if (value === '=') {
      confirm()
      return
    }
    if (value === 'AC') {
      edit('')
      return
    }
    if (confirmed && result) {
      const next = /^[+\-×÷*/]$/.test(value)
        ? String(result.amount) + value
        : value === 'back'
          ? String(result.amount).slice(0, -1)
          : value
      edit(next)
      requestAnimationFrame(() =>
        input.current?.setSelectionRange(next.length, next.length),
      )
      return
    }
    const start = input.current?.selectionStart ?? expression.length
    const end = input.current?.selectionEnd ?? expression.length
    const next =
      value === 'back'
        ? expression.slice(0, start === end ? Math.max(0, start - 1) : start) +
          expression.slice(end)
        : expression.slice(0, start) + value + expression.slice(end)
    if (next.length > 200) return
    edit(next)
    const caret =
      value === 'back'
        ? start === end
          ? Math.max(0, start - 1)
          : start
        : start + value.length
    requestAnimationFrame(() => input.current?.setSelectionRange(caret, caret))
  }
  return (
    <div className="app-shell">
      <header className="header">
        <a className="brand" href="./" aria-label="komi ホーム">
          <span className="brand-mark">
            k<span>＋</span>
          </span>
          <span>
            komi<span className="brand-dot">.</span>
          </span>
        </a>
        <div className="header-actions">
          <span className="local-badge">
            <i />
            {offline ? 'オフラインで利用中' : 'あなたの端末だけに保存'}
          </span>
          <button
            className="character-button"
            aria-label="設定"
            onClick={() => dialog.current?.showModal()}
          >
            <Character theme={theme} />
            <Settings2 className="character-gear" size={14} />
          </button>
        </div>
      </header>
      <main>
        <section className="intro">
          <div>
            <p className="eyebrow">A LITTLE EXTRA, ALL INCLUDED.</p>
            <h1>
              {theme === 'weird' ? (
                <>
                  地球の支払い、
                  <br className="mobile-break" />
                  ぜんぶ込み。
                </>
              ) : (
                <>
                  お支払い、
                  <br className="mobile-break" />
                  ぜんぶ込みで。
                </>
              )}
            </h1>
            <p className="intro-copy">
              税金も、カード手数料も。
              <br className="mobile-break" />
              最後に払う金額を、すっきり。
            </p>
          </div>
          <div className="intro-character">
            <Character theme={theme} />
          </div>
        </section>
        <nav className="tabs" aria-label="画面切り替え">
          <button
            className={tab === 'calculator' ? 'active' : ''}
            onClick={() => setTab('calculator')}
          >
            <Plus size={17} />
            計算する
          </button>
          <button
            className={tab === 'history' ? 'active' : ''}
            onClick={() => setTab('history')}
          >
            <History size={17} />
            保存した計算<span className="count">{history.length}</span>
          </button>
        </nav>
        {tab === 'calculator' ? (
          <div className="workspace">
            <section className="calculator-panel" aria-label="金額の入力">
              <div className="panel-heading">
                <h2>{result ? '計算結果' : '計算式'}</h2>
                <span className="unit-label">JPY / 日本円</span>
              </div>
              <div className={`amount-field ${error ? 'invalid' : ''}`}>
                <span>¥</span>
                <input
                  ref={input}
                  id="amount"
                  data-testid="amount-result"
                  aria-label="金額または計算式"
                  inputMode="none"
                  placeholder="0"
                  autoComplete="off"
                  maxLength={200}
                  value={result ? String(result.amount) : expression}
                  onChange={(event) => edit(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.nativeEvent.isComposing ||
                      event.ctrlKey ||
                      event.metaKey ||
                      event.altKey
                    )
                      return
                    if (event.key === 'Enter' || event.key === '=') {
                      event.preventDefault()
                      confirm()
                    } else if (event.key === 'Escape') {
                      event.preventDefault()
                      key('AC')
                    } else if (event.key === 'Backspace') {
                      event.preventDefault()
                      key('back')
                    } else if (/^[0-9.+\-*/()]$/.test(event.key)) {
                      event.preventDefault()
                      key(event.key)
                    }
                  }}
                />
              </div>
              <div className="amount-caption">
                {error ? (
                  <span role="alert">{error}</span>
                ) : (
                  <>
                    <span>
                      {result
                        ? settings.taxIncluded
                          ? '入力は税込み'
                          : '税・手数料なし'
                        : '＝で計算する'}
                    </span>
                    <span className="original-expression">
                      {result ? `${expression} =` : '四則演算・括弧もOK'}
                    </span>
                  </>
                )}
              </div>
              <section
                className="result-summary"
                aria-label="税込みとカード払いの金額"
                aria-live="polite"
                aria-atomic="true"
              >
                <div className="result-card">
                  <h2>
                    税込み <span>TAX</span>
                  </h2>
                  <p>
                    <span>¥</span>
                    <strong data-testid="tax-result">
                      {result ? money(result.subtotal) : '—'}
                    </strong>
                  </p>
                  <small>
                    {settings.taxIncluded ? '内税' : '税'} ¥
                    {result ? money(result.tax) : '—'}
                  </small>
                </div>
                <div className="result-card card-total">
                  <h2>カード払い</h2>
                  <p>
                    <span>¥</span>
                    <strong data-testid="total">
                      {result ? money(result.total) : '—'}
                    </strong>
                  </p>
                  <small>手数料 ¥{result ? money(result.fee) : '—'}</small>
                </div>
              </section>
              <button
                className="rate-summary"
                onClick={() => ratesDialog.current?.showModal()}
                aria-label="税率・手数料の条件を変更"
              >
                <span>
                  TAX <b>{settings.tax || '—'}%</b>
                </span>
                <span>
                  カード <b>{settings.fee || '—'}%</b>
                  {settings.feeMode === 'grossup' && <em>逆算</em>}
                </span>
                <span className="rate-edit">
                  変更 <Settings2 size={14} />
                </span>
              </button>
              <div className="keypad">
                {[
                  'AC',
                  '(',
                  ')',
                  '÷',
                  '7',
                  '8',
                  '9',
                  '×',
                  '4',
                  '5',
                  '6',
                  '−',
                  '1',
                  '2',
                  '3',
                  '+',
                  'back',
                  '0',
                  '.',
                  '=',
                ].map((value) => (
                  <button
                    key={value}
                    className={`${value === '=' ? 'equals' : ''} ${['÷', '×', '−', '+'].includes(value) ? 'operator' : ''} ${['AC', '(', ')', 'back'].includes(value) ? 'utility' : ''}`}
                    aria-label={
                      value === 'back'
                        ? '1文字削除'
                        : value === 'AC'
                          ? '入力をクリア'
                          : value
                    }
                    onClick={() => key(value === '−' ? '-' : value)}
                  >
                    {value === 'back' ? <Delete size={21} /> : value}
                  </button>
                ))}
              </div>
              <div className="save-row">
                <label className="note-label" htmlFor="note">
                  ちょっとメモ <span>任意</span>
                </label>
                <input
                  id="note"
                  className="note-input"
                  placeholder="メモを追加（任意）"
                  maxLength={80}
                  value={note}
                  onChange={(event) => {
                    setNote(event.target.value)
                    setSaved(false)
                  }}
                />
                <button
                  className="save-button"
                  disabled={!result || !expression.trim() || saved}
                  onClick={save}
                >
                  {saved ? <Check size={19} /> : <ArrowDownToLine size={19} />}
                  {saved ? '保存しました' : 'この計算を保存'}
                  {!saved && (
                    <span className="button-plus" aria-hidden="true">
                      ＋
                    </span>
                  )}
                </button>
              </div>
              <Basket
                draft={basket}
                onChange={(draft) => {
                  setBasket(draft)
                  if (!storeBasket(draft))
                    setMessage(
                      '一時保存はこの画面を開いている間だけ保持されます',
                    )
                }}
                result={result}
                expression={expression}
                note={note}
                settings={settings}
                onAdded={() => {
                  edit('')
                  setNote('')
                  setSaved(false)
                }}
              />
              <details id="receipt" className="receipt-details">
                <summary>
                  内訳と端数処理を見る <ChevronDown size={15} />
                </summary>
                <dl className="breakdown">
                  <div>
                    <dt>税抜き金額</dt>
                    <dd>¥{result ? money(result.base) : '—'}</dd>
                  </div>
                  <div>
                    <dt>
                      税金 <span>({settings.tax || '—'}%)</span>
                    </dt>
                    <dd>¥{result ? money(result.tax) : '—'}</dd>
                  </div>
                  <div className="subtotal">
                    <dt>税込み金額</dt>
                    <dd>¥{result ? money(result.subtotal) : '—'}</dd>
                  </div>
                  <div>
                    <dt>
                      カード手数料 <span>({settings.fee || '—'}%)</span>
                    </dt>
                    <dd>+ ¥{result ? money(result.fee) : '—'}</dd>
                  </div>
                </dl>
                <p className="rounding-note">
                  {settings.feeMode === 'grossup'
                    ? '逆算手数料は1円未満切り上げ'
                    : `1円未満は${{ floor: '切り捨て', round: '四捨五入', ceil: '切り上げ' }[settings.rounding]}`}
                </p>
              </details>
            </section>
          </div>
        ) : (
          <section className="history-panel">
            <div className="history-heading">
              <div>
                <h2>保存した計算</h2>
                <p>最近の50件を、この端末に。</p>
              </div>
              {history.length > 0 && (
                <button
                  className="text-button"
                  onClick={() => clearDialog.current?.showModal()}
                >
                  <Trash2 size={16} />
                  全件削除
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <div className="empty">
                <Clock3 size={40} strokeWidth={1} />
                <h3>あとで見返したい金額を、ここに。</h3>
                <p>
                  計算結果の「この計算を保存」を押すと
                  <br />
                  メモと明細を一緒に残せます。
                </p>
                <button
                  className="save-button"
                  onClick={() => setTab('calculator')}
                >
                  計算してみる <Plus size={17} />
                </button>
              </div>
            ) : (
              <div className="history-list">
                {history.map((entry) => (
                  <article className="history-item" key={entry.id}>
                    <div className="history-item-top">
                      <div>
                        <p className="history-date">
                          {new Date(entry.date).toLocaleString('ja-JP', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                        <h3>{entry.note || 'メモなしの計算'}</h3>
                      </div>
                      <button
                        className="icon-button"
                        aria-label={`${entry.note || '計算'}を削除`}
                        onClick={() =>
                          persist(
                            history.filter((item) => item.id !== entry.id),
                          )
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                    <div className="history-amount">
                      <p>{entry.expression}</p>
                      <strong>¥{money(entry.result.total)}</strong>
                    </div>
                    <details>
                      <summary>内訳を見る</summary>
                      <p>
                        税抜き ¥{money(entry.result.base)} ／ 税金 ¥
                        {money(entry.result.tax)} ({entry.settings.tax}%)
                        <br />
                        税込み ¥{money(entry.result.subtotal)} ／ 手数料 ¥
                        {money(entry.result.fee)} ({entry.settings.fee}%)
                        <br />
                        {entry.settings.taxIncluded
                          ? '税込み入力'
                          : '税抜き入力'}{' '}
                        ・{' '}
                        {entry.settings.feeMode === 'add' ? '上乗せ' : '逆算'}{' '}
                        ・{' '}
                        {
                          {
                            floor: '切り捨て',
                            round: '四捨五入',
                            ceil: '切り上げ',
                          }[entry.settings.rounding]
                        }
                      </p>
                    </details>
                    <button
                      className="text-button reuse"
                      onClick={() => {
                        edit(entry.expression)
                        changeSettings(entry.settings)
                        setNote(entry.note)
                        setSaved(false)
                        setTab('calculator')
                      }}
                    >
                      この条件でもう一度 <ArrowUpRight size={15} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
        <footer>
          <span>
            komi. <span className="footer-tag">暮らしに、ちいさな計算機。</span>
          </span>
          <button
            className="text-button"
            onClick={async () => {
              if (install) {
                await install.prompt()
                await install.userChoice
                setInstall(null)
              } else helpDialog.current?.showModal()
            }}
          >
            <Plus size={14} />
            ホーム画面に追加
          </button>
        </footer>
      </main>
      <dialog ref={ratesDialog} className="rates-dialog" aria-label="計算条件">
        <div className="dialog-heading">
          <h2>計算条件</h2>
          <button
            className="icon-button"
            aria-label="計算条件を閉じる"
            onClick={() => ratesDialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <div className="charges-heading">
          <h2>税金とカード手数料</h2>
          <button
            className="icon-button small"
            aria-label="計算方法について"
            onClick={() => helpDialog.current?.showModal()}
          >
            <CircleHelp size={17} />
          </button>
        </div>
        <div className="charge-row">
          <div>
            <label htmlFor="tax">
              税率 <span>TAX</span>
            </label>
            <div className="presets">
              {['0', '8', '10'].map((value) => (
                <button
                  key={value}
                  className={settings.tax === value ? 'selected' : ''}
                  onClick={() => update('tax', value)}
                >
                  {value}%
                </button>
              ))}
            </div>
          </div>
          <div className="rate-input">
            <input
              id="tax"
              aria-label="税率"
              type="text"
              inputMode="decimal"
              maxLength={6}
              value={settings.tax}
              onChange={(event) => update('tax', event.target.value)}
            />
            <span>%</span>
          </div>
        </div>
        <label className="switch-row">
          <span>入力金額はすでに税込み</span>
          <input
            type="checkbox"
            checked={settings.taxIncluded}
            onChange={(event) => update('taxIncluded', event.target.checked)}
          />
          <span className="switch" />
        </label>
        <div className="charge-row fee-row">
          <div>
            <label htmlFor="fee">
              カード手数料 <span>CARD FEE</span>
            </label>
            <p>税込み金額に対して計算</p>
          </div>
          <div className="rate-input">
            <input
              id="fee"
              aria-label="カード手数料率"
              type="text"
              inputMode="decimal"
              maxLength={6}
              value={settings.fee}
              onChange={(event) => update('fee', event.target.value)}
            />
            <span>%</span>
          </div>
        </div>
        <div className="select-wrap">
          <label htmlFor="fee-mode">計算方法</label>
          <select
            id="fee-mode"
            value={settings.feeMode}
            onChange={(event) =>
              update('feeMode', event.target.value as Settings['feeMode'])
            }
          >
            <option value="add">手数料を上乗せ</option>
            <option value="grossup">受取額から逆算</option>
          </select>
          <ChevronDown size={15} />
        </div>
        <button
          className="save-button"
          onClick={() => ratesDialog.current?.close()}
        >
          条件を反映 <Check size={17} />
        </button>
      </dialog>
      <dialog ref={dialog} className="settings-dialog">
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">MAKE IT YOURS</p>
            <h2>ちょうどいい、あなたのkomi。</h2>
          </div>
          <button
            className="icon-button"
            aria-label="設定を閉じる"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <h3>見た目の気分</h3>
        <div className="theme-options">
          {themes.map((item) => (
            <button
              key={item.id}
              data-preview={item.id}
              aria-pressed={theme === item.id}
              className={`theme-option ${theme === item.id ? 'selected' : ''}`}
              onClick={() => changeTheme(item.id)}
            >
              <strong>{item.name}</strong>
              <small>{item.caption}</small>
              {theme === item.id && <Check size={15} />}
            </button>
          ))}
        </div>
        <h3>端数の扱い</h3>
        <p className="muted">
          入力金額と、税・上乗せ手数料の1円未満を処理します。
        </p>
        <div className="select-wrap">
          <label htmlFor="rounding">丸め方</label>
          <select
            id="rounding"
            value={settings.rounding}
            onChange={(event) =>
              update('rounding', event.target.value as Settings['rounding'])
            }
          >
            <option value="floor">切り捨て</option>
            <option value="round">四捨五入</option>
            <option value="ceil">切り上げ</option>
          </select>
          <ChevronDown size={15} />
        </div>
        <p className="muted">
          逆算の手数料は、受取額が不足しないよう常に切り上げます。
        </p>
        <button className="save-button" onClick={() => dialog.current?.close()}>
          この気分でいこう <Check size={17} />
        </button>
      </dialog>
      <dialog ref={helpDialog}>
        <div className="dialog-heading">
          <h2>komiの使い方</h2>
          <button
            className="icon-button"
            aria-label="説明を閉じる"
            onClick={() => helpDialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <h3>税金とカード手数料</h3>
        <p>
          税抜き金額に税を加えたあと、税込み金額に手数料率をかけて上乗せします。税込み入力では、税を追加せず内訳だけを計算します。
        </p>
        <h3>受取額から逆算</h3>
        <p>
          税込み金額 ÷ (1 − 手数料率)
          で、手数料を差し引かれても必要な金額が残るよう計算します。上乗せとは結果が異なります。
        </p>
        <p className="muted">
          率は自由に設定できます。初期値は計算例です。実際の支払い先の端数処理・料金条件によって結果が異なる場合があります。通貨は日本円です。
        </p>
        <h3>ホーム画面に追加</h3>
        <p>
          iPhoneはSafariの共有メニュー
          →「ホーム画面に追加」。Androidはブラウザメニューの「アプリをインストール」または「ホーム画面に追加」を選びます。
        </p>
        <p>
          一度オンラインで読み込みが完了すると、オフラインでも使えます。履歴は端末のブラウザ内に保存され、外部へ送信されません。ブラウザのデータ削除で履歴も消えます。
        </p>
      </dialog>
      <dialog ref={clearDialog}>
        <h2>保存した計算をすべて削除？</h2>
        <p>この操作は取り消せません。</p>
        <div className="dialog-buttons">
          <button
            className="text-button"
            onClick={() => clearDialog.current?.close()}
          >
            キャンセル
          </button>
          <button
            className="save-button"
            onClick={() => {
              persist([])
              clearDialog.current?.close()
            }}
          >
            すべて削除する
          </button>
        </div>
      </dialog>
      <div className="toast" role="status">
        {message}
      </div>
    </div>
  )
}
