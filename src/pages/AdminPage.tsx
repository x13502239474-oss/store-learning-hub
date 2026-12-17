import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ConfirmDialog, EmptyState } from '../components/ConfirmDialog'
import { CoverArt } from '../components/CoverArt'
import { Icon } from '../components/Icon'
import { TypeBadge } from '../components/PostCard'
import { useToast } from '../components/Toast'
import { SECTION_MAP, SECTIONS, type SectionMeta } from '../data/sections'
import { useAuth } from '../lib/auth'
import { getBackend } from '../lib/backend'
import { cx, formatDate, formatViews } from '../lib/utils'
import type { Post, SectionId } from '../types'

type SectionFilter = 'all' | SectionId
type StatusFilter = 'all' | 'published' | 'draft'

export function AdminPage() {
  const { ready, isAdmin, isCloud, email, signOut } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null)
  const [deleting, setDeleting] = useState(false)
  const aliveRef = useRef(true)

  const load = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const all = await getBackend().listPosts()
      if (!aliveRef.current) return
      setPosts(all)
      setError('')
    } catch (e) {
      if (!aliveRef.current) return
      if (!silent) setError((e as Error)?.message || '加载失败')
    } finally {
      if (aliveRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!ready || !isAdmin) return
    aliveRef.current = true
    load()
    const off = getBackend().subscribe(() => load(true))
    return () => {
      aliveRef.current = false
      off()
    }
  }, [ready, isAdmin, load])

  const stats = useMemo(
    () => ({
      total: posts.length,
      published: posts.filter((p) => p.status === 'published').length,
      draft: posts.filter((p) => p.status === 'draft').length,
      video: posts.filter((p) => p.type === 'video').length,
    }),
    [posts],
  )

  const visible = useMemo(
    () =>
      posts
        .filter((p) => (sectionFilter === 'all' ? true : p.section === sectionFilter))
        .filter((p) => (statusFilter === 'all' ? true : p.status === statusFilter))
        .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at)),
    [posts, sectionFilter, statusFilter],
  )

  if (!ready) {
    return (
      <div className="page admin-page">
        <div className="admin-loading">
          <span className="spinner" />
          正在确认管理员身份…
        </div>
      </div>
    )
  }

  if (!isAdmin) {
    return <Navigate to="/login" replace state={{ from: '/admin' }} />
  }

  async function handleLogout() {
    await signOut()
    toast('已退出管理端', 'default')
    navigate('/section/cases')
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await getBackend().deletePost(deleteTarget.id)
      toast('内容已删除', 'success')
      setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (e) {
      toast((e as Error)?.message || '删除失败，请稍后重试', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="page admin-page">
      <header className="admin-head">
        <div>
          <span className="kicker">CONTENT STUDIO</span>
          <h1 className="admin-title">内容管理</h1>
          <p className="admin-sub">
            {email || '管理员'} · {isCloud ? '云端实时同步已开启' : '本机演示模式'}
          </p>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn btn--ghost" onClick={handleLogout}>
            <Icon name="logout" size={17} />
            退出登录
          </button>
          <Link to="/admin/new" className="btn btn--primary">
            <Icon name="plus" size={17} strokeWidth={2.2} />
            新建内容
          </Link>
        </div>
      </header>

      {!isCloud && (
        <div className="notice notice--warn admin-notice">
          <Icon name="alert" size={17} />
          <div>
            <b>本机演示模式</b>
            <p>
              内容与上传的图片、视频只保存在当前浏览器（IndexedDB），换设备或清除浏览器数据后不会保留。把
              Supabase 的 Project URL 与 anon key 填入 <code>public/config.js</code>{' '}
              并重新部署，即可切换为多门店实时同步的云端模式，页面与操作方式完全一致。
            </p>
          </div>
        </div>
      )}

      <div className="admin-stats">
        <div className="stat-card">
          <span>全部内容</span>
          <b>{stats.total}</b>
        </div>
        <div className="stat-card stat-card--jade">
          <span>已发布</span>
          <b>{stats.published}</b>
        </div>
        <div className="stat-card stat-card--amber">
          <span>草稿</span>
          <b>{stats.draft}</b>
        </div>
        <div className="stat-card stat-card--blue">
          <span>视频内容</span>
          <b>{stats.video}</b>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-section-chips">
          <button
            type="button"
            className={cx('chip', sectionFilter === 'all' && 'is-on')}
            onClick={() => setSectionFilter('all')}
          >
            全部版块
          </button>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={cx('chip', sectionFilter === s.id && 'is-on')}
              style={{ ['--accent' as string]: s.accent }}
              onClick={() => setSectionFilter(s.id)}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="sort-toggle" role="group" aria-label="按状态筛选">
          {(
            [
              ['all', '全部状态'],
              ['published', '已发布'],
              ['draft', '草稿'],
            ] as Array<[StatusFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={statusFilter === key ? 'is-on' : ''}
              onClick={() => setStatusFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="admin-list">
          {[0, 1, 2].map((i) => (
            <div className="admin-row admin-row--skeleton" key={i}>
              <div className="skeleton admin-row-cover" />
              <div className="admin-row-main">
                <div className="skeleton skeleton-line" style={{ width: '66%' }} />
                <div className="skeleton skeleton-line" style={{ width: '40%' }} />
              </div>
            </div>
          ))}
        </div>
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
          icon="book"
          title={posts.length === 0 ? '还没有任何内容' : '当前筛选条件下没有内容'}
          description={
            posts.length === 0
              ? '点击「新建内容」，发布第一篇门店实战教程。'
              : '换一个版块或状态筛选看看。'
          }
          action={
            posts.length === 0 ? (
              <Link to="/admin/new" className="btn btn--primary">
                <Icon name="plus" size={17} />
                新建内容
              </Link>
            ) : (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setSectionFilter('all')
                  setStatusFilter('all')
                }}
              >
                重置筛选
              </button>
            )
          }
        />
      ) : (
        <div className="admin-list">
          {visible.map((p) => {
            const meta: SectionMeta = SECTION_MAP[p.section]
            return (
              <div className="admin-row" key={p.id}>
                <Link to={`/post/${p.id}`} className="admin-row-cover" aria-label={`预览 ${p.title}`}>
                  <CoverArt section={p.section} variant={p.cover_variant} coverUrl={p.cover_url} showBrand={false} />
                </Link>
                <div className="admin-row-main">
                  <div className="admin-row-badges">
                    <span
                      className="section-pill section-pill--sm"
                      style={{ ['--accent' as string]: meta.accent, ['--accent-soft' as string]: meta.accentSoft }}
                    >
                      {meta.name}
                    </span>
                    <TypeBadge type={p.type} />
                    {p.featured && <span className="flag flag--featured">精选</span>}
                    {p.status === 'draft' ? (
                      <span className="flag flag--draft">草稿</span>
                    ) : (
                      <span className="flag flag--live">已发布</span>
                    )}
                  </div>
                  <Link to={`/post/${p.id}`} className="admin-row-title">
                    {p.title}
                  </Link>
                  <div className="admin-row-meta">
                    <span>{formatDate(p.created_at)}</span>
                    <span>
                      <Icon name="eye" size={13} /> {formatViews(p.views)}
                    </span>
                    {p.author_name && <span>{p.author_name}</span>}
                  </div>
                </div>
                <div className="admin-row-actions">
                  <Link to={`/admin/edit/${p.id}`} className="icon-action" title="编辑">
                    <Icon name="edit" size={17} />
                    <span>编辑</span>
                  </Link>
                  <Link to={`/post/${p.id}`} className="icon-action" title="预览">
                    <Icon name="eye" size={17} />
                    <span>预览</span>
                  </Link>
                  <button
                    type="button"
                    className="icon-action icon-action--danger"
                    title="删除"
                    onClick={() => setDeleteTarget(p)}
                  >
                    <Icon name="trash" size={17} />
                    <span>删除</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="删除这篇内容？"
        message={
          deleteTarget
            ? `「${deleteTarget.title}」删除后无法恢复，门店同事将无法再看到它。`
            : ''
        }
        confirmText="确认删除"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
