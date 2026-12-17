import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { CoverArt } from '../components/CoverArt'
import { EmptyState, FeedSkeleton } from '../components/ConfirmDialog'
import { PostCard } from '../components/PostCard'
import { Icon } from '../components/Icon'
import { SECTION_MAP, isValidSection } from '../data/sections'
import { useAuth } from '../lib/auth'
import { getBackend } from '../lib/backend'
import type { Post, SectionId } from '../types'

type TypeFilter = 'all' | 'article' | 'video'
type SortKey = 'new' | 'hot'

export function FeedPage() {
  const { sectionId } = useParams()
  if (!isValidSection(sectionId)) return <Navigate to="/section/cases" replace />
  return <SectionFeed key={sectionId} sectionId={sectionId} />
}

function SectionFeed({ sectionId }: { sectionId: SectionId }) {
  const meta = SECTION_MAP[sectionId]
  const { isAdmin } = useAuth()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [sort, setSort] = useState<SortKey>('new')
  const aliveRef = useRef(true)

  const load = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true)
        const all = await getBackend().listPosts()
        if (!aliveRef.current) return
        setPosts(all.filter((p) => p.status === 'published'))
        setError('')
      } catch (e) {
        if (!aliveRef.current) return
        const msg = (e as Error)?.message || '内容加载失败'
        if (!silent) setError(msg)
      } finally {
        if (aliveRef.current) setLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    aliveRef.current = true
    load()
    const off = getBackend().subscribe(() => load(true))
    return () => {
      aliveRef.current = false
      off()
    }
  }, [load])

  const sectionPosts = useMemo(() => posts.filter((p) => p.section === sectionId), [posts, sectionId])
  const counts = useMemo(
    () => ({
      total: sectionPosts.length,
      article: sectionPosts.filter((p) => p.type === 'article').length,
      video: sectionPosts.filter((p) => p.type === 'video').length,
    }),
    [sectionPosts],
  )

  const q = query.trim().toLowerCase()
  const isFiltering = q.length > 0 || typeFilter !== 'all' || sort !== 'new'

  const visible = useMemo(() => {
    const filtered = sectionPosts.filter((p) => {
      if (typeFilter !== 'all' && p.type !== typeFilter) return false
      if (!q) return true
      const haystack = [p.title, p.summary, p.tags.join(' '), p.content].join(' ').toLowerCase()
      return haystack.includes(q)
    })
    return [...filtered].sort((a, b) => {
      if (sort === 'hot') return b.views - a.views
      return +new Date(b.created_at) - +new Date(a.created_at)
    })
  }, [sectionPosts, typeFilter, sort, q])

  const useDefaultView = !q && typeFilter === 'all' && sort === 'new'
  const featured = useDefaultView ? visible.find((p) => p.featured) : undefined
  const rest = featured ? visible.filter((p) => p.id !== featured.id) : visible

  return (
    <div
      className="page feed-page"
      style={{
        ['--accent' as string]: meta.accent,
        ['--accent-deep' as string]: meta.accentDeep,
        ['--accent-soft' as string]: meta.accentSoft,
      }}
    >
      <section className="section-hero">
        <span className="section-hero-glyph" aria-hidden="true">
          {meta.glyph}
        </span>
        <div className="section-hero-inner">
          <div className="section-hero-copy">
            <span className="section-hero-kicker">
              {meta.index}
              <i />
              {meta.en}
            </span>
            <h1 className="section-hero-title">{meta.name}</h1>
            <p className="section-hero-tagline">{meta.tagline}</p>
            <p className="section-hero-desc">{meta.description}</p>
            <div className="section-hero-stats">
              <span>
                <b>{counts.total}</b> 篇内容
              </span>
              <span>图文 {counts.article}</span>
              <span>视频 {counts.video}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="feed-toolbar">
        <label className="search-box">
          <Icon name="search" size={18} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`在「${meta.name}」中搜索标题、标签`}
            aria-label="搜索本版块内容"
          />
          {query && (
            <button type="button" className="search-clear" aria-label="清空搜索" onClick={() => setQuery('')}>
              <Icon name="close" size={15} />
            </button>
          )}
        </label>

        <div className="feed-filters">
          <div className="chip-group" role="group" aria-label="按类型筛选">
            {(
              [
                ['all', '全部', counts.total],
                ['article', '图文', counts.article],
                ['video', '视频', counts.video],
              ] as Array<[TypeFilter, string, number]>
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                className={`chip ${typeFilter === key ? 'is-on' : ''}`}
                onClick={() => setTypeFilter(key)}
              >
                {label}
                <em>{count}</em>
              </button>
            ))}
          </div>
          <div className="sort-toggle" role="group" aria-label="排序方式">
            <button
              type="button"
              className={sort === 'new' ? 'is-on' : ''}
              onClick={() => setSort('new')}
            >
              最新
            </button>
            <button
              type="button"
              className={sort === 'hot' ? 'is-on' : ''}
              onClick={() => setSort('hot')}
            >
              最热
            </button>
          </div>
        </div>
      </div>

      <div className="feed-body">
        {loading ? (
          <FeedSkeleton />
        ) : error ? (
          <EmptyState
            icon="alert"
            title="内容加载失败"
            description={error}
            action={
              <button type="button" className="btn btn--primary" onClick={() => load()}>
                重新加载
              </button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={isFiltering ? 'search' : 'book'}
            title={isFiltering ? '没有找到相关内容' : `「${meta.name}」还没有内容`}
            description={
              isFiltering
                ? '换个关键词，或把筛选条件切回「全部」再试试。'
                : `管理员发布内容后会实时出现在这里。${isAdmin ? meta.publishTip : ''}`
            }
            action={
              isFiltering ? (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    setQuery('')
                    setTypeFilter('all')
                    setSort('new')
                  }}
                >
                  重置筛选
                </button>
              ) : isAdmin ? (
                <Link to={`/admin/new?section=${sectionId}`} className="btn btn--primary">
                  <Icon name="plus" size={17} />
                  发布第一篇内容
                </Link>
              ) : undefined
            }
          />
        ) : (
          <>
            {useDefaultView && visible.length > 0 && (
              <div className="feed-count">
                共 <b>{visible.length}</b> 篇实战内容 · 持续更新中
              </div>
            )}
            {isFiltering && (
              <div className="feed-count">
                找到 <b>{visible.length}</b> 篇相关内容
              </div>
            )}

            {featured && (
              <div className="feed-featured">
                <PostCard post={featured} variant="featured" />
              </div>
            )}

            {rest.length > 0 && (
              <div className="post-grid">
                {rest.map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </div>
            )}

            {rest.length === 0 && featured && (
              <div className="feed-end-note">
                <CoverArt section={sectionId} variant={1} showBrand={false} />
              </div>
            )}

            <div className="feed-footer">
              <span>— 已展示全部内容 —</span>
            </div>
          </>
        )}
      </div>

      {isAdmin && (
        <Link to={`/admin/new?section=${sectionId}`} className="fab">
          <Icon name="plus" size={20} strokeWidth={2.2} />
          <span>发布</span>
        </Link>
      )}
    </div>
  )
}
