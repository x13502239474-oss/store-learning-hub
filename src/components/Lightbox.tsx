import { useEffect, useRef } from 'react'
import { Icon } from './Icon'

export interface LightboxImage {
  src: string
  alt?: string
}

/** 图片灯箱：支持左右切换、键盘 Esc / 方向键、点击遮罩关闭 */
export function Lightbox({
  images,
  index,
  onClose,
  onIndex,
}: {
  images: LightboxImage[]
  index: number
  onClose: () => void
  onIndex: (i: number) => void
}) {
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onIndex((index + 1) % images.length)
      if (e.key === 'ArrowLeft') onIndex((index - 1 + images.length) % images.length)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [index, images.length, onClose, onIndex])

  const current = images[index]
  if (!current) return null

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="图片查看"
      onClick={onClose}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null
      }}
      onTouchEnd={(e) => {
        if (touchX.current == null) return
        const delta = (e.changedTouches[0]?.clientX ?? 0) - touchX.current
        if (Math.abs(delta) > 48 && images.length > 1) {
          onIndex(delta < 0 ? (index + 1) % images.length : (index - 1 + images.length) % images.length)
        }
        touchX.current = null
      }}
    >
      <div className="lightbox-top">
        <span className="lightbox-count">
          {index + 1} / {images.length}
        </span>
        <button type="button" className="lightbox-close" onClick={onClose} aria-label="关闭">
          <Icon name="close" size={22} />
        </button>
      </div>
      <div className="lightbox-stage">
        {images.length > 1 && (
          <button
            type="button"
            className="lightbox-nav lightbox-nav--prev"
            aria-label="上一张"
            onClick={(e) => {
              e.stopPropagation()
              onIndex((index - 1 + images.length) % images.length)
            }}
          >
            <Icon name="arrowLeft" size={22} />
          </button>
        )}
        <img
          key={current.src}
          className="lightbox-img"
          src={current.src}
          alt={current.alt || ''}
          onClick={(e) => e.stopPropagation()}
        />
        {images.length > 1 && (
          <button
            type="button"
            className="lightbox-nav lightbox-nav--next"
            aria-label="下一张"
            onClick={(e) => {
              e.stopPropagation()
              onIndex((index + 1) % images.length)
            }}
          >
            <Icon name="arrowLeft" size={22} />
          </button>
        )}
      </div>
    </div>
  )
}
