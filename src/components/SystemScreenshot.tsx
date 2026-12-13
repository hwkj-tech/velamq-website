import { useRef, useState } from 'react'
import { Maximize2, X } from 'lucide-react'
import type { Locale } from '../content'
import './SystemScreenshot.css'

type Props = {
  src: string
  caption: string
  locale: Locale
}

export function SystemScreenshot({ src, caption, locale }: Props) {
  const viewer = useRef<HTMLDialogElement>(null)
  const [actualSize, setActualSize] = useState(false)
  const zh = locale === 'zh'
  const enlarge = zh ? '放大查看' : 'Enlarge'
  const zoom = actualSize ? (zh ? '适应窗口' : 'Fit to window') : (zh ? '查看原图' : 'Actual size')

  return (
    <figure className="system-shot">
      <button
        className="system-shot__open"
        aria-label={`${enlarge}: ${caption}`}
        aria-haspopup="dialog"
        onClick={() => viewer.current?.showModal()}
      >
        <img src={src} alt={caption} loading="lazy" />
      </button>
      <figcaption>
        {caption}
        <span aria-hidden="true"><Maximize2 size={14} />{enlarge}</span>
      </figcaption>
      <dialog
        ref={viewer}
        className="system-shot__viewer"
        aria-label={caption}
        onClose={() => setActualSize(false)}
        onClick={event => {
          if (event.target === event.currentTarget) viewer.current?.close()
        }}
      >
        <div className="system-shot__toolbar">
          <span>{caption}</span>
          <button onClick={() => setActualSize(!actualSize)}>{zoom}</button>
          <button aria-label={zh ? '关闭大图' : 'Close image'} onClick={() => viewer.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="system-shot__viewport" tabIndex={0}>
          <img src={src} alt="" loading="lazy" className={actualSize ? 'is-original' : undefined} />
        </div>
      </dialog>
    </figure>
  )
}
