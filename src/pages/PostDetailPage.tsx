import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ConfirmDialog, EmptyState } from '../components/ConfirmDialog'
import { Icon } from '../components/Icon'
import { Lightbox } from '../components/Lightbox'
import { MarkdownLite } from '../components/MarkdownLite'
import { PostCard, PostMeta, TypeBadge } from '../components/PostCard'
import { useToast } from '../components/Toast'
import { SECTION_MAP } from '../data/sections'
import { useAuth } from '../lib/auth'
import { getBackend } from '../lib/backend'
import { useResolvedUrl, useResolvedUrls } from '../lib/hooks'
import { copyText } from '../lib/utils'
import type { MediaItem, Post } from '../types'

function VideoBlock({ item }: { item: MediaItem }) {
  const src = useResolvedUrl(item.url)
  const poster = useResolvedUrl(item.poster)
  return (
    <figure className="video-figure">
      <div className="video-frame">
        {src ? (
          <video
            className="video-player"
            controls
            playsInline
            preload="metadata"
            poster={poster || undefined}
            src={src}
          />
        ) : (
          <div className="skeleton video-placeholder" />
        )}
      </div>
      {item.name && <figcaption>{item.name}</figcaption>}
    </figure>
  )
}

function ImageGallery({ urls }: { urls: string[] }) {
  const resolved = useResolvedUrls(urls)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const allReady = urls.length > 0 && urls.every((_, i) => Boolean(resolved[i]))
  const images = resolved.filter(Boolean).map((src, i) => ({ src, alt: `内容图片 ${i + 1}` }))

  return (
    <>
      <div className={`gallery-grid gallery-grid--${Math.min(urls.length, 3)}`}>
        {urls.map((_, i) => (
          <button
            key={i}
            type="button"
            className="gallery-item"
            onClick={() => allReady && setOpenIndex(i)}
            aria-label={`查看图片 ${i + 1}`}
          >
            {resolved[i] ? (
              <img src={resolved[i]} alt={`内容图片 ${i + 1}`} loading="lazy" />
            ) : (
              <span className="skeleton gallery-skeleton" />
            )}
          </button>
        ))}
      </div>
      {openIndex !== null && images[openIndex] && (
        <Lightbox
          images={images}
          index={openIndex}
          onClose={() => setOpenIndex(null)}
          onIndex={setOpenIndex}
        />
      )}
    </>
  )
}

export function PostDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  const { toast } = useToast()
  // undefined 表示加载中，null 表示不存在
  const [post, setPost] = useState<Post | null | undefined>(undefined)
  const [related, setRelated] = useState<Post[]>([])
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const aliveRef = useRef(true)
  const postRef = useRef<Post | null | undefined>(undefined)
  postRef.current = post

  const load = useCallback(
    async (silent = false) => {
      if (!id) return
      try {
        const backend = getBackend()
        const found = await backend.getPost(id)
        if (!aliveRef.current) return
        setPost(found)
        if (found) {
          const all = await backend.listPosts()
          if (!aliveRef.current) return
          setRelated(
            all
              .filter((p) => p.status === 'published' && p.section === found.section && p.id !== found.id)
              .slice(0, 3),
          )
        }
      } catch (e) {
        if (aliveRef.current && !silent) {
          setPost(null)
          toast((e as Error)?.message || '内容加载失败', 'error')
        }
      }
    },
    [id, toast],
  )

  useEffect(() => {
    aliveRef.current = true
    setPost(undefined)
    setRelated([])
    load()
    const off = getBackend().subscribe(() => load(true))
    return () => {
      aliveRef.current = false
      off()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load])

  // 每个会话对同一篇内容只计一次浏览
  useEffect(() => {
    const current = post
    if (!current || current.status !== 'published') return
    const key = `sl-viewed-${current.id}`
    let seen = false
    try {
      seen = sessionStorage.getItem(key) === '1'
      if (!seen) sessionStorage.setItem(key, '1')
    } catch {
      /* ignore */
    }
    if (seen) return
    getBackend()
      .incrementViews(current.id)
      .then(() => {
        if (aliveRef.current) {
          setPost((p) => (p && p.id === current.id ? { ...p, views: p.views + 1 } : p))
        }
      })
      .catch(() => undefined)
  }, [post?.id, post?.status])

  async function handleShare() {
    const ok = await copyText(window.location.href)
    if (ok) toast('链接已复制，发给门店同事即可查看', 'success')
    else toast('复制失败，请长按地址栏手动复制', 'error')
  }

  async function handleDelete() {
    if (!post) return
    setDeleting(true)
    try {
      await getBackend().deletePost(post.id)
      toast('内容已删除', 'success')
      navigate(`/section/${post.section}`, { replace: true })
    } catch (e) {
      toast((e as Error)?.message || '删除失败', 'error')
      setDeleting(false)
      setConfirmOpen(false)
    }
  }

  if (post === undefined) {
    return (
      <div className="page detail-page">
        <div className="detail-skeleton">
          <div className="skeleton skeleton-line" style={{ width: '24%', height: 18 }} />
          <div className="skeleton skeleton-line" style={{ width: '86%', height: 34, marginTop: 22 }} />
          <div className="skeleton skeleton-line" style={{ width: '64%', height: 34, marginTop: 10 }} />
          <div className="skeleton skeleton-line" style={{ width: '40%', marginTop: 22 }} />
          <div className="skeleton skeleton-block" style={{ marginTop: 28 }} />
          <div className="skeleton skeleton-line" style={{ width: '100%', marginTop: 26 }} />
          <div className="skeleton skeleton-line" style={{ width: '94%', marginTop: 12 }} />
          <div className="skeleton skeleton-line" style={{ width: '72%', marginTop: 12 }} />
        </div>
      </div>
    )
  }

  if (post === null) {
    return (
      <div className="page detail-page">
        <div className="detail-missing">
          <EmptyState
            icon="alert"
            title="内容不存在或已被删除"
            description="可能是链接有误，或管理员已经删除了这篇内容。"
            action={
              <Link to="/section/cases" className="btn btn--primary">
                回到首页继续学习
              </Link>
            }
          />
        </div>
      </div>
    )
  }

  const meta = SECTION_MAP[post.section]
  const videos = post.media.filter((m) => m.type === 'video')
  const images = post.media.filter((m) => m.type === 'image').map((m) => m.url)

  return (
    <article
      className="page detail-page"
      key={post.id}
      style={{
        ['--accent' as string]: meta.accent,
        ['--accent-deep' as string]: meta.accentDeep,
        ['--accent-soft' as string]: meta.accentSoft,
      }}
    >
      <div className="detail-top">
        <Link to={`/section/${meta.id}`} className="back-link">
          <Icon name="arrowLeft" size={18} />
          返回{meta.name}
        </Link>
        {isAdmin && (
          <div className="detail-top-actions">
            <Link to={`/admin/edit/${post.id}`} className="btn btn--ghost btn--sm">
              <Icon name="edit" size={15} />
              编辑
            </Link>
            <button type="button" className="btn btn--ghost btn--sm btn--danger-ghost" onClick={() => setConfirmOpen(true)}>
              <Icon name="trash" size={15} />
              删除
            </button>
          </div>
        )}
      </div>

      <header className="detail-head">
        <div className="detail-badges">
          <span className="section-pill">
            {meta.index} · {meta.name}
          </span>
          <TypeBadge type={post.type} />
          {post.featured && (
            <span className="flag flag--featured">
              <Icon name="spark" size={12} />
              精选
            </span>
          )}
          {post.status === 'draft' && <span className="flag flag--draft">草稿 · 仅管理员可见</span>}
        </div>
        <h1 className="detail-title">{post.title}</h1>
        {post.summary && <p className="detail-lead">{post.summary}</p>}
        <div className="detail-meta">
          <PostMeta post={post} />
          <button type="button" className="share-btn" onClick={handleShare}>
            <Icon name="share" size={15} />
            分享
          </button>
        </div>
      </header>

      {videos.length > 0 && (
        <section className="detail-videos" aria-label="视频内容">
          {videos.map((item, i) => (
            <VideoBlock key={`${item.url}-${i}`} item={item} />
          ))}
        </section>
      )}

      {post.content.trim() && (
        <section className="detail-content" aria-label="正文">
          <MarkdownLite content={post.content} />
        </section>
      )}

      {images.length > 0 && (
        <section className="detail-gallery" aria-label="图片内容">
          <ImageGallery urls={images} />
        </section>
      )}

      {post.tags.length > 0 && (
        <div className="tag-row detail-tags">
          {post.tags.map((t) => (
            <span className="tag" key={t}>
              #{t}
            </span>
          ))}
        </div>
      )}

      <div className="detail-share">
        <div>
          <b>觉得有用？</b>
          <span>把这篇内容分享给门店同事，一起照着做。</span>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={handleShare}>
          <Icon name="link" size={15} />
          复制链接
        </button>
      </div>

      {related.length > 0 && (
        <section className="related" aria-label="同版块更多内容">
          <div className="related-head">
            <h2>继续看「{meta.name}」</h2>
            <Link to={`/section/${meta.id}`} className="read-more">
              全部内容
              <Icon name="chevronRight" size={15} />
            </Link>
          </div>
          <div className="post-grid post-grid--related">
            {related.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="删除这篇内容？"
        message={`「${post.title}」删除后无法恢复，门店同事将无法再看到它。`}
        confirmText="确认删除"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </article>
  )
}
