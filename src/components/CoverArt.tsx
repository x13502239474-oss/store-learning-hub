import { useState } from 'react'
import { SECTION_MAP } from '../data/sections'
import { useResolvedUrl } from '../lib/hooks'
import type { SectionId } from '../types'

/**
 * 封面渲染：有封面图时显示图片；没有封面或加载失败时，
 * 用版块主色生成一张带版块字样的编辑感封面，保证列表永远不出现破图。
 */
export function CoverArt({
  section,
  variant = 0,
  coverUrl,
  className = '',
  showBrand = true,
}: {
  section: SectionId
  variant?: number
  coverUrl?: string | null
  className?: string
  showBrand?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const resolved = useResolvedUrl(coverUrl)
  const meta = SECTION_MAP[section]

  if (resolved && !failed) {
    return (
      <div className={`cover ${className}`}>
        <img
          className="cover-img"
          src={resolved}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      </div>
    )
  }

  const v = ((variant % 4) + 4) % 4

  return (
    <div className={`cover cover-art cover-art--${section} cover-art--v${v} ${className}`} aria-hidden="true">
      <span className="cover-art-lines" />
      <span className="cover-art-ring" />
      {showBrand && <span className="cover-art-brand">老赖不赖 / 美百年</span>}
      <span className="cover-art-glyph">{meta.glyph}</span>
      <span className="cover-art-foot">
        <i />
        {meta.en}
      </span>
    </div>
  )
}
