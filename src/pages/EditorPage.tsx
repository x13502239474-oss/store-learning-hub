import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CoverArt } from '../components/CoverArt'
import { EmptyState } from '../components/ConfirmDialog'
import { Icon, SECTION_ICONS } from '../components/Icon'
import { useToast } from '../components/Toast'
import { MAX_IMAGE_MB, MAX_VIDEO_MB } from '../config'
import { SECTION_MAP, SECTIONS, isValidSection } from '../data/sections'
import { useAuth } from '../lib/auth'
import { getBackend } from '../lib/backend'
import { useResolvedUrl } from '../lib/hooks'
import { compressImage, cx, formatFileSize, parseTags, uid } from '../lib/utils'
import type { MediaItem, Post, PostInput, PostStatus, PostType, SectionId } from '../types'

interface UploadTask {
  key: string
  name: string
  kind: 'image' | 'video'
  progress: number
}

const MB = 1024 * 1024

function MediaThumb({ item, onRemove }: { item: MediaItem; onRemove: () => void }) {
  const src = useResolvedUrl(item.url)
  const poster = useResolvedUrl(item.poster)
  return (
    <div className={`media-thumb media-thumb--${item.type}`}>
      {item.type === 'image' ? (
        src ? (
          <img src={src} alt={item.name || '图片'} />
        ) : (
          <span className="skeleton media-thumb-skeleton" />
        )
      ) : src ? (
        <video src={src} poster={poster || undefined} muted playsInline preload="metadata" />
      ) : (
        <span className="skeleton media-thumb-skeleton" />
      )}
      <span className="media-thumb-tag">
        <Icon name={item.type === 'video' ? 'play' : 'image'} size={12} strokeWidth={2} />
      </span>
      <button type="button" className="media-thumb-remove" onClick={onRemove} aria-label="移除该素材">
        <Icon name="close" size={13} strokeWidth={2.4} />
      </button>
      {item.type === 'video' && <span className="media-thumb-name">{item.name || '视频'}</span>}
    </div>
  )
}

export function EditorPage() {
  const { id: editId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { ready, isAdmin, isCloud } = useAuth()
  const { toast } = useToast()

  const [section, setSection] = useState<SectionId>(() => {
    const s = searchParams.get('section') || undefined
    return isValidSection(s) ? s : 'cases'
  })
  const [type, setType] = useState<PostType>('article')
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [content, setContent] = useState('')
  const [tagsRaw, setTagsRaw] = useState('')
  const [featured, setFeatured] = useState(false)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const [coverProgress, setCoverProgress] = useState<number | null>(null)
  const [media, setMedia] = useState<MediaItem[]>([])
  const [videoLink, setVideoLink] = useState('')
  const [uploads, setUploads] = useState<UploadTask[]>([])
  const [existing, setExisting] = useState<Post | null>(null)
  const [loading, setLoading] = useState(Boolean(editId))
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState<PostStatus | null>(null)

  const coverInputRef = useRef<HTMLInputElement>(null)
  const imagesInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)

  // 编辑模式：载入已有内容
  useEffect(() => {
    if (!editId) return
    let alive = true
    setLoading(true)
    getBackend()
      .getPost(editId)
      .then((p) => {
        if (!alive) return
        if (!p) {
          setLoadError('内容不存在或已被删除')
          setLoading(false)
          return
        }
        setExisting(p)
        setSection(p.section)
        setType(p.type)
        setTitle(p.title)
        setSummary(p.summary)
        setContent(p.content)
        setTagsRaw(p.tags.join('，'))
        setFeatured(p.featured)
        setCoverUrl(p.cover_url)
        setMedia(p.media || [])
        setLoading(false)
      })
      .catch((e) => {
        if (!alive) return
        setLoadError((e as Error)?.message || '内容加载失败')
        setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [editId])

  const meta = SECTION_MAP[section]
  const parsedTags = useMemo(() => parseTags(tagsRaw), [tagsRaw])
  const uploading = uploads.length > 0 || coverProgress !== null
  const imageCount = media.filter((m) => m.type === 'image').length
  const videoCount = media.filter((m) => m.type === 'video').length
  const busy = saving !== null || uploading

  const addTask = useCallback((task: UploadTask) => {
    setUploads((prev) => [...prev, task])
  }, [])
  const setTaskProgress = useCallback((key: string, p: number) => {
    setUploads((prev) => prev.map((t) => (t.key === key ? { ...t, progress: p } : t)))
  }, [])
  const removeTask = useCallback((key: string) => {
    setUploads((prev) => prev.filter((t) => t.key !== key))
  }, [])

  async function handleCoverSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast('封面请选择图片文件（JPG / PNG / WebP）', 'error')
      return
    }
    if (file.size > MAX_IMAGE_MB * MB) {
      toast(`封面图片不能超过 ${MAX_IMAGE_MB}MB`, 'error')
      return
    }
    setCoverProgress(0)
    try {
      const { blob, name } = await compressImage(file, 1280, 0.85)
      const url = await getBackend().uploadFile(blob, name, 'images', (p) => {
        setCoverProgress(Math.max(1, Math.min(99, p)))
      })
      setCoverUrl(url)
      toast('封面已上传', 'success')
    } catch (err) {
      toast((err as Error)?.message || '封面上传失败', 'error')
    } finally {
      setCoverProgress(null)
    }
  }

  async function handleImagesSelect(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    let remaining = 12 - imageCount
    for (const file of files) {
      if (remaining <= 0) {
        toast('最多上传 12 张图片，可通过视频或正文补充内容', 'error')
        break
      }
      if (!file.type.startsWith('image/')) {
        toast(`${file.name} 不是图片文件，已跳过`, 'error')
        continue
      }
      if (file.size > MAX_IMAGE_MB * MB) {
        toast(`${file.name} 超过 ${MAX_IMAGE_MB}MB，已跳过`, 'error')
        continue
      }
      remaining -= 1
      const key = uid()
      addTask({ key, name: file.name, kind: 'image', progress: 0 })
      try {
        const { blob, name } = await compressImage(file, 1920, 0.85)
        const url = await getBackend().uploadFile(blob, name, 'images', (p) =>
          setTaskProgress(key, Math.max(1, Math.min(99, p))),
        )
        setMedia((prev) => [...prev, { type: 'image', url, name: file.name }])
      } catch (err) {
        toast(`${file.name}：${(err as Error)?.message || '上传失败'}`, 'error')
      } finally {
        removeTask(key)
      }
    }
  }

  async function handleVideoSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('video/')) {
      toast('请选择视频文件（MP4 / MOV / WebM）', 'error')
      return
    }
    if (file.size > MAX_VIDEO_MB * MB) {
      toast(
        `视频大小 ${formatFileSize(file.size)} 超过 ${MAX_VIDEO_MB}MB 上限，请压缩后上传，或改用「视频链接」`,
        'error',
      )
      return
    }
    const key = uid()
    addTask({ key, name: file.name, kind: 'video', progress: 0 })
    try {
      const url = await getBackend().uploadFile(file, file.name, 'videos', (p) =>
        setTaskProgress(key, Math.max(1, Math.min(99, p))),
      )
      setMedia((prev) => [...prev, { type: 'video', url, name: file.name }])
      setType('video')
      toast('视频已上传', 'success')
    } catch (err) {
      toast((err as Error)?.message || '视频上传失败', 'error')
    } finally {
      removeTask(key)
    }
  }

  function addVideoLink() {
    const raw = videoLink.trim()
    if (!raw) return
    if (!/^https?:\/\/\S+$/i.test(raw)) {
      toast('请输入以 http:// 或 https:// 开头的视频地址', 'error')
      return
    }
    if (media.some((m) => m.type === 'video' && m.url === raw)) {
      toast('这个视频链接已经添加过了', 'error')
      return
    }
    setMedia((prev) => [...prev, { type: 'video', url: raw, name: '视频链接' }])
    setVideoLink('')
    setType('video')
    toast('视频链接已添加', 'success')
  }

  function removeMedia(index: number) {
    setMedia((prev) => prev.filter((_, i) => i !== index))
  }

  function handleTypeChange(next: PostType) {
    setType(next)
  }

  async function handleSave(status: PostStatus) {
    if (busy) return
    const cleanTitle = title.trim()
    if (!cleanTitle) {
      toast('请先填写标题', 'error')
      titleRef.current?.focus()
      return
    }
    if (cleanTitle.length > 60) {
      toast('标题请控制在 60 个字以内', 'error')
      titleRef.current?.focus()
      return
    }
    const hasVideo = media.some((m) => m.type === 'video')
    const hasImage = media.some((m) => m.type === 'image')
    if (type === 'video' && !hasVideo) {
      toast('「视频」类型需要至少上传 1 个视频或添加 1 个视频链接；如果只发图文，请把类型切回「图文」', 'error')
      return
    }
    if (status === 'published' && type === 'article' && !content.trim() && !hasImage) {
      toast('图文内容请填写正文，或至少上传 1 张图片', 'error')
      return
    }

    const input: PostInput = {
      section,
      type,
      title: cleanTitle,
      summary: summary.trim(),
      content,
      cover_url: coverUrl,
      cover_variant: existing?.cover_variant ?? Math.floor(Math.random() * 4),
      media,
      tags: parsedTags,
      featured,
      status,
    }

    setSaving(status)
    try {
      const backend = getBackend()
      const saved = editId
        ? await backend.updatePost(editId, input)
        : await backend.createPost(input)
      if (status === 'draft') {
        toast(editId ? '已保存为草稿' : '已存为草稿，可稍后继续编辑', 'success')
        navigate('/admin', { replace: true })
      } else {
        toast(
          editId ? '内容已更新，门店端实时同步' : isCloud ? '发布成功，门店端实时可见' : '发布成功，已实时显示在版块中',
          'success',
        )
        navigate(`/post/${saved.id}`, { replace: true })
      }
    } catch (err) {
      toast((err as Error)?.message || '保存失败，请稍后重试', 'error')
      setSaving(null)
    }
  }

  if (!ready) {
    return (
      <div className="page editor-page">
        <div className="admin-loading">
          <span className="spinner" />
          正在确认管理员身份…
        </div>
      </div>
    )
  }

  if (!isAdmin) {
    return <Navigate to="/login" replace state={{ from: editId ? `/admin/edit/${editId}` : '/admin/new' }} />
  }

  if (loading) {
    return (
      <div className="page editor-page">
        <div className="admin-loading">
          <span className="spinner" />
          正在载入内容…
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="page editor-page">
        <EmptyState
          icon="alert"
          title="无法编辑这篇内容"
          description={loadError}
          action={
            <Link to="/admin" className="btn btn--primary">
              返回内容管理
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div
      className="page editor-page"
      style={{
        ['--accent' as string]: meta.accent,
        ['--accent-deep' as string]: meta.accentDeep,
        ['--accent-soft' as string]: meta.accentSoft,
      }}
    >
      <div className="editor-head">
        <Link to="/admin" className="back-link">
          <Icon name="arrowLeft" size={18} />
          内容管理
        </Link>
        <h1 className="editor-title">{editId ? '编辑内容' : '发布新内容'}</h1>
        <p className="editor-sub">
          {editId
            ? '修改保存后，门店端会实时更新为最新内容。'
            : `发布后会立即出现在「${meta.name}」版块，门店同事无需刷新即可看到。`}
        </p>
      </div>

      <div className="editor-layout">
        <div className="editor-main">
          {/* 基本信息 */}
          <section className="form-card">
            <div className="form-card-head">
              <span className="form-step">01</span>
              <h2>基本信息</h2>
            </div>

            <div className="field">
              <span className="field-label">
                发布版块 <em>必选</em>
              </span>
              <div className="section-picker">
                {SECTIONS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={cx('section-option', section === s.id && 'is-on')}
                    style={{ ['--accent' as string]: s.accent, ['--accent-soft' as string]: s.accentSoft }}
                    onClick={() => setSection(s.id)}
                  >
                    <span className="section-option-icon">
                      <Icon name={SECTION_ICONS[s.id]} size={18} />
                    </span>
                    <span className="section-option-name">{s.name}</span>
                    <span className="section-option-index">{s.index}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">
                内容类型 <em>必选</em>
              </span>
              <div className="segmented" role="group" aria-label="内容类型">
                <button
                  type="button"
                  className={cx('segmented-btn', type === 'article' && 'is-on')}
                  onClick={() => handleTypeChange('article')}
                >
                  <Icon name="image" size={17} />
                  图文
                </button>
                <button
                  type="button"
                  className={cx('segmented-btn', type === 'video' && 'is-on')}
                  onClick={() => handleTypeChange('video')}
                >
                  <Icon name="video" size={17} />
                  视频
                </button>
              </div>
              {type === 'video' && videoCount === 0 && (
                <p className="field-hint field-hint--warn">
                  <Icon name="alert" size={14} />
                  视频类型需要至少 1 个视频：在下方「视频素材」上传文件或添加视频链接。
                </p>
              )}
              {type === 'article' && videoCount > 0 && (
                <p className="field-hint">
                  <Icon name="alert" size={14} />
                  已添加视频素材，建议把类型切换为「视频」，列表里会显示播放标识。
                </p>
              )}
            </div>

            <label className="field">
              <span className="field-label">
                标题 <em>必填</em>
                <i className="counter">{title.length}/60</i>
              </span>
              <input
                ref={titleRef}
                className="text-input text-input--lg"
                type="text"
                value={title}
                maxLength={60}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例：小区团购直播，3 小时锁定 27 组到店量尺"
              />
            </label>

            <label className="field">
              <span className="field-label">
                摘要
                <i className="counter">{summary.length}/100</i>
              </span>
              <textarea
                className="text-input"
                rows={2}
                maxLength={100}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="一两句话说清这篇内容讲什么、对门店有什么用（显示在列表卡片上）"
              />
            </label>

            <label className="field">
              <span className="field-label">
                正文
                <i className="counter">{content.trim().length} 字</i>
              </span>
              <textarea
                className="text-input text-area"
                rows={14}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={'用「## 」写小标题，用「- 」写要点，用「1. 」写步骤，用 **文字** 加粗重点。\n\n例如：\n## 开拍前清单\n1. **机位**：手机与眼睛齐平\n2. **光线**：面朝门口或窗边\n\n## 常见错误\n- 镜头仰拍\n- 背景凌乱'}
              />
              <p className="field-hint">
                <Icon name="spark" size={14} />
                {meta.publishTip}
              </p>
            </label>
          </section>

          {/* 媒体素材 */}
          <section className="form-card">
            <div className="form-card-head">
              <span className="form-step">02</span>
              <h2>封面与媒体素材</h2>
            </div>

            <div className="field">
              <span className="field-label">
                封面图
                <i className="counter">可选 · 建议 16:10 横图</i>
              </span>
              <div className="cover-editor">
                <div className="cover-editor-preview">
                  <CoverArt
                    section={section}
                    variant={existing?.cover_variant ?? 0}
                    coverUrl={coverUrl}
                  />
                </div>
                <div className="cover-editor-side">
                  <p className="field-hint">
                    {coverUrl
                      ? '已使用上传的封面图。'
                      : '未上传封面时，会自动用版块主色生成一张带版块字样的封面，列表不会出现破图。'}
                  </p>
                  <div className="cover-editor-actions">
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={coverProgress !== null || saving !== null}
                    >
                      <Icon name="upload" size={15} />
                      {coverUrl ? '更换封面' : '上传封面'}
                    </button>
                    {coverUrl && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm btn--danger-ghost"
                        onClick={() => setCoverUrl(null)}
                        disabled={coverProgress !== null || saving !== null}
                      >
                        移除封面
                      </button>
                    )}
                  </div>
                  {coverProgress !== null && (
                    <div className="upload-task">
                      <div className="upload-task-top">
                        <span className="upload-task-name">封面上传中</span>
                        <span className="upload-task-pct">{coverProgress}%</span>
                      </div>
                      <div className="progress">
                        <i style={{ width: `${coverProgress}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleCoverSelect}
              />
            </div>

            <div className="field">
              <span className="field-label">
                图片素材
                <i className="counter">{imageCount}/12 · 已自动压缩到 1920px 内</i>
              </span>
              <div className="upload-drop">
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => imagesInputRef.current?.click()}
                  disabled={saving !== null || imageCount >= 12}
                >
                  <Icon name="image" size={17} />
                  添加图片（可多选）
                </button>
                <span className="upload-drop-hint">支持 JPG / PNG / WebP / GIF，单张不超过 {MAX_IMAGE_MB}MB</span>
                <input
                  ref={imagesInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={handleImagesSelect}
                />
              </div>
              {imageCount > 0 && (
                <div className="media-grid">
                  {media.map((m, i) =>
                    m.type === 'image' ? (
                      <MediaThumb key={`${m.url}-${i}`} item={m} onRemove={() => removeMedia(i)} />
                    ) : null,
                  )}
                </div>
              )}
            </div>

            <div className="field">
              <span className="field-label">
                视频素材
                <i className="counter">
                  {videoCount} 个 · 单个不超过 {MAX_VIDEO_MB}MB
                </i>
              </span>
              <div className="upload-drop">
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => videoInputRef.current?.click()}
                  disabled={saving !== null}
                >
                  <Icon name="video" size={17} />
                  上传视频文件
                </button>
                <span className="upload-drop-hint">
                  支持 MP4 / MOV / WebM；更大的视频请先压缩，或使用下方「视频链接」
                </span>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  hidden
                  onChange={handleVideoSelect}
                />
              </div>
              <div className="video-link-row">
                <div className="input-wrap">
                  <Icon name="link" size={16} />
                  <input
                    type="url"
                    inputMode="url"
                    value={videoLink}
                    onChange={(e) => setVideoLink(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addVideoLink()
                      }
                    }}
                    placeholder="粘贴可直接播放的视频地址（https://...mp4）"
                  />
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={addVideoLink}
                  disabled={!videoLink.trim() || saving !== null}
                >
                  添加链接
                </button>
              </div>
              <p className="field-hint">
                <Icon name="alert" size={14} />
                视频链接需是可直接播放的视频文件地址（.mp4 / .webm 等）；抖音、视频号等页面链接无法直接播放，请上传文件。
              </p>
            </div>

            {uploads.length > 0 && (
              <div className="upload-queue" aria-live="polite">
                {uploads.map((t) => (
                  <div className="upload-task" key={t.key}>
                    <div className="upload-task-top">
                      <Icon name={t.kind === 'video' ? 'video' : 'image'} size={15} />
                      <span className="upload-task-name">{t.name}</span>
                      <span className="upload-task-pct">{t.progress}%</span>
                    </div>
                    <div className="progress">
                      <i style={{ width: `${t.progress}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {videoCount > 0 && (
              <div className="media-grid media-grid--videos">
                {media.map((m, i) =>
                  m.type === 'video' ? (
                    <MediaThumb key={`${m.url}-${i}`} item={m} onRemove={() => removeMedia(i)} />
                  ) : null,
                )}
              </div>
            )}
          </section>
        </div>

        {/* 侧栏：发布设置 + 保存 */}
        <aside className="editor-side">
          <section className="form-card">
            <div className="form-card-head">
              <span className="form-step">03</span>
              <h2>标签与推荐</h2>
            </div>
            <label className="field">
              <span className="field-label">标签</span>
              <input
                className="text-input"
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="用空格或逗号分隔，如：口播 手机拍摄 新人必看"
              />
              {parsedTags.length > 0 ? (
                <div className="tag-row tag-row--preview">
                  {parsedTags.map((t) => (
                    <span className="tag" key={t}>
                      #{t}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="field-hint">最多 8 个标签，方便门店同事按关键词搜索。</p>
              )}
            </label>

            <label className="switch-row">
              <div>
                <b>设为本版块精选</b>
                <span>展示在版块顶部的大卡片推荐位</span>
              </div>
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                disabled={saving !== null}
              />
              <i className="switch-ui" aria-hidden="true" />
            </label>
          </section>

          <section className="form-card editor-publish-card">
            <div className="form-card-head">
              <span className="form-step">04</span>
              <h2>保存与发布</h2>
            </div>
            <ul className="publish-checklist">
              <li className={title.trim() ? 'is-ok' : ''}>
                <Icon name={title.trim() ? 'check' : 'clock'} size={15} />
                已填写标题
              </li>
              <li className={type === 'article' ? (content.trim() || imageCount > 0 ? 'is-ok' : '') : videoCount > 0 ? 'is-ok' : ''}>
                <Icon
                  name={
                    (type === 'article' && (content.trim() || imageCount > 0)) || (type === 'video' && videoCount > 0)
                      ? 'check'
                      : 'clock'
                  }
                  size={15}
                />
                {type === 'article' ? '正文或图片至少有一项' : '已添加视频素材'}
              </li>
              <li className={uploading ? '' : 'is-ok'}>
                <Icon name={uploading ? 'clock' : 'check'} size={15} />
                {uploading ? '媒体上传中，请稍候…' : '媒体素材上传完成'}
              </li>
            </ul>

            <div className="publish-actions">
              <button
                type="button"
                className="btn btn--primary btn--lg btn--block"
                onClick={() => handleSave('published')}
                disabled={busy}
              >
                {saving === 'published' ? '发布中…' : editId ? '保存并发布' : '立即发布'}
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--block"
                onClick={() => handleSave('draft')}
                disabled={busy}
              >
                {saving === 'draft' ? '保存中…' : '存为草稿'}
              </button>
            </div>
            <p className="publish-note">
              <Icon name="spark" size={14} />
              {isCloud
                ? '发布后通过 Realtime 实时推送到所有正在浏览的门店设备。'
                : '本机演示模式：发布后立即显示在当前浏览器，同一浏览器的其他标签页也会实时刷新。'}
            </p>
          </section>
        </aside>
      </div>

      {/* 移动端底部操作条 */}
      <div className="editor-bar">
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => handleSave('draft')}
          disabled={busy}
        >
          {saving === 'draft' ? '保存中…' : '存为草稿'}
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => handleSave('published')}
          disabled={busy}
        >
          {saving === 'published' ? '发布中…' : editId ? '保存并发布' : '立即发布'}
        </button>
      </div>
    </div>
  )
}
