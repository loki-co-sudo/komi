import { useRef, useState } from 'react'
import { Copy, Share2, X } from 'lucide-react'
import { receiptText } from './share'
import type { ShareableCalculation } from './share'

export default function ShareReceipt({
  entry,
}: {
  entry: ShareableCalculation
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const textArea = useRef<HTMLTextAreaElement>(null)
  const busy = useRef(false)
  const [message, setMessage] = useState('')
  const text = receiptText(entry)
  async function share() {
    if (busy.current) return
    busy.current = true
    setMessage('')
    try {
      const data = { title: entry.note || '計算の明細', text }
      if (
        navigator.share &&
        (!navigator.canShare || navigator.canShare(data))
      ) {
        await navigator.share(data)
        return
      }
      dialog.current?.showModal()
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setMessage('共有を開けませんでした。コピーして送れます。')
      dialog.current?.showModal()
    } finally {
      busy.current = false
    }
  }
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText)
        throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(text)
      setMessage('コピーしました')
    } catch {
      textArea.current?.focus()
      textArea.current?.select()
      setMessage(
        'コピーできませんでした。選択したテキストを手動でコピーしてください。',
      )
    }
  }
  return (
    <>
      <button className="text-button share-button" onClick={share}>
        <Share2 size={16} />
        共有
      </button>
      <dialog ref={dialog} className="share-dialog" aria-label="計算を共有">
        <div className="dialog-heading">
          <h2>計算を共有</h2>
          <button
            className="icon-button"
            aria-label="共有を閉じる"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <p>コピーしてLINEなどに貼り付けられます。</p>
        <textarea
          ref={textArea}
          aria-label="共有する明細"
          readOnly
          value={text}
          onFocus={(event) => event.currentTarget.select()}
        />
        <button className="save-button" onClick={copy}>
          <Copy size={17} />
          コピー
        </button>
        <p role="status">{message}</p>
      </dialog>
    </>
  )
}
